import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { parseResumeText } from "@/lib/parser";
import { extractTextFromBuffer } from "@/lib/parser/extract-text";
import { getResumeBucket, uploadUserStorageFile } from "@/lib/supabase";
import { checkRateLimit } from "@/lib/rate-limit";
import {
  ALLOWED_RESUME_MIME_TYPES,
  MAX_RESUME_FILE_BYTES,
  encodeClaimText,
} from "@/lib/validators/resume";

function sanitizeFilename(name: string): string {
  return name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 80) || "resume";
}

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rl = checkRateLimit(`resume-upload:${session.user.id}`, 15, 15 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many resume uploads. Please wait a few minutes." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
    );
  }

  const resumes = await prisma.resume.findMany({
    where: { userId: session.user.id },
    include: {
      claims: {
        include: { skill: true },
        orderBy: { id: "asc" },
      },
    },
    orderBy: { uploadedAt: "desc" },
  });

  return NextResponse.json({ resumes });
}

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rl = checkRateLimit(`resume-upload:${session.user.id}`, 15, 15 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many resume uploads. Please wait a few minutes." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
    );
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Please select a PDF or DOCX resume." }, { status: 400 });
    }

    if (!ALLOWED_RESUME_MIME_TYPES.has(file.type)) {
      return NextResponse.json(
        { error: "Only PDF or DOCX files are supported." },
        { status: 400 }
      );
    }

    if (file.size === 0) {
      return NextResponse.json({ error: "Uploaded file is empty." }, { status: 400 });
    }

    if (file.size > MAX_RESUME_FILE_BYTES) {
      return NextResponse.json(
        { error: "Resume file must be 4 MB or smaller." },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const { text, isScanned } = await extractTextFromBuffer(buffer, file.type);

    if (isScanned) {
      return NextResponse.json(
        {
          error:
            "This PDF appears to be scanned or image-only. Scanned resumes are not supported—please upload a text-based PDF or DOCX.",
        },
        { status: 422 }
      );
    }

    const parsed = parseResumeText(text);

    if (!parsed.isValidResume) {
      return NextResponse.json(
        {
          error:
            parsed.rejectionReason ??
            "This file does not appear to be a resume. Please upload a valid resume.",
        },
        { status: 422 }
      );
    }

    const safeName = sanitizeFilename(file.name);
    const storagePath = `${session.user.id}/resumes/${crypto.randomUUID()}-${safeName}`;
    const storedKey = await uploadUserStorageFile(
      storagePath,
      buffer,
      file.type,
      getResumeBucket()
    );

    // Match extracted skills against Skill table (case-insensitive)
    const dbSkills = await prisma.skill.findMany();
    const dbSkillByLower = new Map(dbSkills.map((s) => [s.name.toLowerCase(), s]));

    const claimCreateData: Array<{
      claimType: "SKILL" | "PROJECT" | "INTERNSHIP" | "CERTIFICATION" | "ACHIEVEMENT";
      text: string;
      skillId?: string;
    }> = [];

    const userSkillIds: string[] = [];

    for (const sk of parsed.skills) {
      const dbSkill = dbSkillByLower.get(sk.name.toLowerCase());
      if (dbSkill) {
        userSkillIds.push(dbSkill.id);
      }
      claimCreateData.push({
        claimType: "SKILL",
        text: encodeClaimText({
          title: sk.name,
          description: sk.category,
          techSkills: [],
          section: sk.section,
          count: sk.count,
        }),
        skillId: dbSkill?.id,
      });
    }

    for (const proj of parsed.projects) {
      claimCreateData.push({
        claimType: "PROJECT",
        text: encodeClaimText({
          title: proj.title,
          description: proj.description,
          techSkills: proj.techSkills,
        }),
      });
    }

    for (const intern of parsed.internships) {
      claimCreateData.push({
        claimType: "INTERNSHIP",
        text: encodeClaimText({
          title: intern.title,
          description: intern.description,
          techSkills: intern.techSkills,
        }),
      });
    }

    for (const cert of parsed.certifications) {
      claimCreateData.push({
        claimType: "CERTIFICATION",
        text: encodeClaimText({
          title: cert,
          description: "",
          techSkills: [],
        }),
      });
    }

    for (const ach of parsed.achievements) {
      claimCreateData.push({
        claimType: "ACHIEVEMENT",
        text: encodeClaimText({
          title: ach,
          description: "",
          techSkills: [],
        }),
      });
    }

    const resume = await prisma.resume.create({
      data: {
        userId: session.user.id,
        fileUrl: storedKey,
        rawText: parsed.redactedText,
        status: "PARSED",
        claims: {
          create: claimCreateData,
        },
      },
      include: {
        claims: {
          include: { skill: true },
          orderBy: { id: "asc" },
        },
      },
    });

    if (userSkillIds.length > 0) {
      await prisma.userSkill.createMany({
        data: Array.from(new Set(userSkillIds)).map((skillId) => ({
          userId: session.user.id,
          skillId,
          source: "RESUME",
        })),
        skipDuplicates: true,
      });
    }

    return NextResponse.json(
      {
        resume,
        isLowExtraction: parsed.isLowExtraction,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Resume upload error:", error);
    const message =
      error instanceof Error ? error.message : "Unable to process resume upload.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
