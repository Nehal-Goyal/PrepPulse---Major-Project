import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id: questionId } = await context.params;

  const question = await prisma.question.findFirst({
    where: {
      id: questionId,
      quiz: {
        userId: session.user.id,
      },
    },
    select: { id: true },
  });

  if (!question) {
    return NextResponse.json({ error: "Question not found" }, { status: 404 });
  }

  await prisma.question.update({
    where: { id: question.id },
    data: { flagged: true },
  });

  return NextResponse.json({ flagged: true });
}
