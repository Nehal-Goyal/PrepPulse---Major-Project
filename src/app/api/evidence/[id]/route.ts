import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { deleteUserStorageFiles } from "@/lib/supabase";

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;

  const evidence = await prisma.evidence.findFirst({
    where: {
      id,
      experience: {
        userId: session.user.id,
      },
    },
    select: {
      id: true,
      kind: true,
      url: true,
    },
  });

  if (!evidence) {
    return NextResponse.json({ error: "Evidence not found" }, { status: 404 });
  }

  try {
    if (evidence.kind === "FILE") {
      await deleteUserStorageFiles([evidence.url]);
    }

    await prisma.evidence.delete({
      where: { id: evidence.id },
    });

    return NextResponse.json({ deleted: true });
  } catch (error) {
    console.error("Delete evidence error:", error);
    return NextResponse.json({ error: "Unable to delete evidence" }, { status: 500 });
  }
}
