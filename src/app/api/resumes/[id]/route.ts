import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { deleteUserStorageFiles, getResumeBucket } from "@/lib/supabase";

export async function DELETE(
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
    if (resume.fileUrl) {
      await deleteUserStorageFiles([resume.fileUrl], getResumeBucket());
    }

    await prisma.resume.delete({
      where: { id: resume.id },
    });

    return NextResponse.json({ deleted: true });
  } catch (error) {
    console.error("Delete resume error:", error);
    return NextResponse.json({ error: "Unable to delete resume." }, { status: 500 });
  }
}
