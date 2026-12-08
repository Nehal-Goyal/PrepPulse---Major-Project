import { notFound, redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  QuizResultClient,
  type PerSkillSummary,
  type ResultQuestionItem,
} from "@/components/check/quiz-result-client";

export default async function QuizResultPage({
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
      attempts: {
        orderBy: { startedAt: "desc" },
        take: 1,
        include: {
          answers: true,
        },
      },
    },
  });

  if (!quiz) {
    notFound();
  }

  const latestAttempt = quiz.attempts[0];
  if (!latestAttempt) {
    redirect(`/check/${quiz.id}`);
  }

  const answerByQuestionId = new Map(
    latestAttempt.answers.map((a) => [a.questionId, a])
  );

  const skillMap = new Map<
    string,
    { skillId: string | null; correctPoints: number; total: number }
  >();

  const questions: ResultQuestionItem[] = quiz.questions.map((q) => {
    const ans = answerByQuestionId.get(q.id);
    const skillName = q.skill?.name ?? "Project / General";
    const userAnswerIndex =
      q.format === "MCQ" && ans?.response !== null && ans?.response !== undefined
        ? Number(ans.response)
        : null;
    const points =
      q.format === "MCQ" ? (ans?.isCorrect ? 1 : 0) : (ans?.selfRating ?? 0);

    const existing = skillMap.get(skillName) ?? {
      skillId: q.skillId,
      correctPoints: 0,
      total: 0,
    };
    existing.correctPoints += points;
    existing.total += 1;
    skillMap.set(skillName, existing);

    return {
      id: q.id,
      format: q.format,
      skillName,
      skillId: q.skillId,
      prompt: q.prompt,
      options: Array.isArray(q.optionsJson) ? (q.optionsJson as string[]) : null,
      correctIndex: q.correctIndex,
      explanation: q.explanation,
      userAnswerIndex:
        userAnswerIndex !== null && !Number.isNaN(userAnswerIndex)
          ? userAnswerIndex
          : null,
      selfRating: ans?.selfRating ?? null,
      isCorrect: Boolean(ans?.isCorrect),
      flagged: q.flagged,
    };
  });

  const perSkill: PerSkillSummary[] = Array.from(skillMap.entries()).map(
    ([skillName, stats]) => ({
      skillName,
      skillId: stats.skillId,
      correctPoints: stats.correctPoints,
      total: stats.total,
      percent: stats.total > 0 ? (stats.correctPoints / stats.total) * 100 : 0,
    })
  );

  return (
    <QuizResultClient
      quizId={quiz.id}
      score={latestAttempt.score ?? 0}
      perSkill={perSkill}
      questions={questions}
    />
  );
}
