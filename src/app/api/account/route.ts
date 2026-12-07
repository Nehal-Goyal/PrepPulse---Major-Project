import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  deleteUserStorageFiles,
  getEvidenceBucket,
  getResumeBucket,
} from "@/lib/supabase";

export async function DELETE() {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userId = session.user.id;

    const [resumes, fileEvidence] = await Promise.all([
      prisma.resume.findMany({
        where: { userId },
        select: { fileUrl: true },
      }),
      prisma.evidence.findMany({
        where: {
          kind: "FILE",
          experience: { userId },
        },
        select: { url: true },
      }),
    ]);

    const resumePaths = resumes.map((r) => r.fileUrl).filter((path) => path.length > 0);
    const evidencePaths = fileEvidence
      .map((e) => e.url)
      .filter((path) => path.length > 0);

    await Promise.all([
      deleteUserStorageFiles(resumePaths, getResumeBucket()),
      deleteUserStorageFiles(evidencePaths, getEvidenceBucket()),
    ]);

    await prisma.user.delete({
      where: { id: userId },
    });

    return NextResponse.json({ deleted: true });
  } catch (error) {
    console.error("Account deletion error:", error);
    return NextResponse.json(
      { error: "Failed to delete account and associated data." },
      { status: 500 }
    );
  }
}
