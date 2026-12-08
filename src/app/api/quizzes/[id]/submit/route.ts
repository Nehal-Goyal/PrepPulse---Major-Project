import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { gradeMcq } from "@/lib/quiz";
import { submitQuizSchema } from "@/lib/validators/quiz";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id: quizId } = await context.params;

  const quiz = await prisma.quiz.findFirst({
    where: { id: quizId, userId: session.user.id },
    include: {
      questions: true,
    },
  });

  if (!quiz) {
    return NextResponse.json({ error: "Quiz not found" }, { status: 404 });
  }

  try {
    const body = await request.json();
    const parsed = submitQuizSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid submission" },
        { status: 400 }
      );
    }

    const answerByQuestionId = new Map(
      parsed.data.answers.map((a) => [a.questionId, a])
    );

    let earnedPoints = 0;
    const totalQuestions = quiz.questions.length;

    const answerCreates = quiz.questions.map((question) => {
      const submitted = answerByQuestionId.get(question.id);

      if (question.format === "MCQ") {
        const answerIdx = submitted?.answerIndex ?? -1;
        const graded = gradeMcq(question, answerIdx);
        earnedPoints += graded.points;
        return {
          questionId: question.id,
          response: answerIdx >= 0 ? String(answerIdx) : null,
          isCorrect: graded.isCorrect,
          selfRating: null,
        };
      }

      // SELF_RATED
      const rating = submitted?.selfRating ?? 0;
      earnedPoints += rating;
      return {
        questionId: question.id,
        response: String(rating),
        isCorrect: rating >= 0.5,
        selfRating: rating,
      };
    });

    const score =
      totalQuestions > 0
        ? Math.round((earnedPoints / totalQuestions) * 1000) / 10
        : 0;

    const attempt = await prisma.attempt.create({
      data: {
        quizId: quiz.id,
        finishedAt: new Date(),
        score,
        answers: {
          create: answerCreates,
        },
      },
    });

    return NextResponse.json(
      { attemptId: attempt.id, score },
      { status: 201 }
    );
  } catch (error) {
    console.error("Submit quiz error:", error);
    return NextResponse.json({ error: "Unable to submit quiz." }, { status: 500 });
  }
}
