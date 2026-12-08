import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { uploadUserStorageFile } from "@/lib/supabase";
import { checkRateLimit } from "@/lib/rate-limit";
import {
  ALLOWED_EVIDENCE_MIME_TYPES,
  MAX_EVIDENCE_FILE_BYTES,
  linkEvidenceSchema,
} from "@/lib/validators/experience";

function sanitizeFilename(name: string): string {
  return name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 80) || "evidence";
}

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rl = checkRateLimit(`evidence-upload:${session.user.id}`, 30, 15 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many evidence uploads. Please wait a few minutes." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
    );
  }

  const { id: experienceId } = await context.params;

  const experience = await prisma.experience.findFirst({
    where: { id: experienceId, userId: session.user.id },
    select: { id: true },
  });

  if (!experience) {
    return NextResponse.json({ error: "Experience not found" }, { status: 404 });
  }

  const contentType = request.headers.get("content-type") || "";

  // 1. JSON body -> LINK evidence
  if (contentType.includes("application/json")) {
    try {
      const body = await request.json();
      const parsed = linkEvidenceSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          { error: parsed.error.issues[0]?.message ?? "Invalid link evidence" },
          { status: 400 }
        );
      }

      const evidence = await prisma.evidence.create({
        data: {
          experienceId,
          kind: "LINK",
          label: parsed.data.label,
          url: parsed.data.url,
        },
      });

      return NextResponse.json({ evidence }, { status: 201 });
    } catch (error) {
      console.error("Add link evidence error:", error);
      return NextResponse.json({ error: "Unable to add link evidence" }, { status: 500 });
    }
  }

  // 2. Multipart form data -> FILE evidence
  if (contentType.includes("multipart/form-data")) {
    try {
      const formData = await request.formData();
      const file = formData.get("file");
      const rawLabel = formData.get("label");

      if (!(file instanceof File)) {
        return NextResponse.json({ error: "Please choose a file to upload" }, { status: 400 });
      }

      if (!ALLOWED_EVIDENCE_MIME_TYPES.has(file.type)) {
        return NextResponse.json(
          { error: "Only PDF, PNG, or JPG files are allowed" },
          { status: 400 }
        );
      }

      if (file.size === 0) {
        return NextResponse.json({ error: "Uploaded file is empty" }, { status: 400 });
      }

      if (file.size > MAX_EVIDENCE_FILE_BYTES) {
        return NextResponse.json(
          { error: "File size must be 4 MB or smaller" },
          { status: 400 }
        );
      }

      const label =
        typeof rawLabel === "string" && rawLabel.trim().length >= 2
          ? rawLabel.trim().slice(0, 80)
          : file.name.slice(0, 80);

      const safeName = sanitizeFilename(file.name);
      const storagePath = `${session.user.id}/${experienceId}/${crypto.randomUUID()}-${safeName}`;
      const buffer = Buffer.from(await file.arrayBuffer());

      const storedKey = await uploadUserStorageFile(storagePath, buffer, file.type);

      const evidence = await prisma.evidence.create({
        data: {
          experienceId,
          kind: "FILE",
          label,
          url: storedKey,
        },
      });

      return NextResponse.json({ evidence }, { status: 201 });
    } catch (error) {
      console.error("Upload file evidence error:", error);
      const message =
        error instanceof Error ? error.message : "Unable to upload file evidence";
      return NextResponse.json({ error: message }, { status: 500 });
    }
  }

  return NextResponse.json({ error: "Unsupported content type" }, { status: 415 });
}
