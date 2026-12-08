import { notFound } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  QuizRunnerClient,
  type RunnerQuestion,
} from "@/components/check/quiz-runner-client";

export default async function QuizRunnerPage({
  params,
}: {
  params: Promise<{ quizId: string }>;
}) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return null;

  const { quizId } = await params;

  const quiz = await prisma.quiz.findFirst({
    where: { id: quizId, userId },
    include: {
      questions: {
        include: { skill: true },
        orderBy: { id: "asc" },
      },
    },
  });

  if (!quiz) {
    notFound();
  }

  const questions: RunnerQuestion[] = quiz.questions.map((q) => ({
    id: q.id,
    format: q.format,
    prompt: q.prompt,
    options: Array.isArray(q.optionsJson) ? (q.optionsJson as string[]) : null,
    sourceLabel: q.sourceClaimId
      ? "From your project / internship"
      : q.skill
        ? `From your skill: ${q.skill.name}`
        : "From your resume",
  }));

  return <QuizRunnerClient quizId={quiz.id} questions={questions} />;
}
