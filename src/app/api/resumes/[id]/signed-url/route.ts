import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createSignedStorageUrl, getResumeBucket } from "@/lib/supabase";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;

  const resume = await prisma.resume.findFirst({
    where: { id, userId: session.user.id },
    select: { id: true, fileUrl: true },
  });

  if (!resume) {
    return NextResponse.json({ error: "Resume not found" }, { status: 404 });
  }

  try {
    const signedUrl = await createSignedStorageUrl(resume.fileUrl, 60, getResumeBucket());
    return NextResponse.json({ url: signedUrl });
  } catch (error) {
    console.error("Resume signed URL error:", error);
    const message =
      error instanceof Error ? error.message : "Unable to generate signed URL.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
