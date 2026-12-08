import questionsData from "../../../../data/questions.json";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { resolveBankSkillName, type BankQuestion } from "@/lib/quiz";
import { decodeClaimText } from "@/lib/validators/resume";
import {
  CheckSetupClient,
  type AttemptHistoryItem,
  type ProjectOption,
  type UserSkillOption,
} from "@/components/check/check-setup-client";

const BANK_SKILLS = new Set((questionsData as BankQuestion[]).map((q) => q.skill));

export default async function CheckPage({
  searchParams,
}: {
  searchParams: Promise<{ skillId?: string }>;
}) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return null;

  const params = await searchParams;

  const [userSkillsRows, resumeClaims, experiences, attempts] = await Promise.all([
    prisma.userSkill.findMany({
      where: { userId },
      include: { skill: true },
      orderBy: { skill: { name: "asc" } },
    }),
    prisma.resumeClaim.findMany({
      where: {
        resume: { userId },
        claimType: { in: ["PROJECT", "INTERNSHIP"] },
      },
      orderBy: { id: "desc" },
    }),
    prisma.experience.findMany({
      where: { userId, type: { in: ["PROJECT", "INTERNSHIP"] } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.attempt.findMany({
      where: { quiz: { userId } },
      include: {
        quiz: {
          include: {
            _count: { select: { questions: true } },
          },
        },
      },
      orderBy: { startedAt: "desc" },
      take: 20,
    }),
  ]);

  const userSkills: UserSkillOption[] = userSkillsRows.map((us) => ({
    skillId: us.skillId,
    name: us.skill.name,
    covered: resolveBankSkillName(us.skill.name, BANK_SKILLS) !== null,
  }));

  const projects: ProjectOption[] = [
    ...resumeClaims.map((c) => ({
      id: c.id,
      title: decodeClaimText(c.text).title,
      kind: (c.claimType === "INTERNSHIP" ? "INTERNSHIP" : "PROJECT") as
        | "PROJECT"
        | "INTERNSHIP",
      source: "resume" as const,
    })),
    ...experiences.map((e) => ({
      id: e.id,
      title: e.title,
      kind: (e.type === "INTERNSHIP" ? "INTERNSHIP" : "PROJECT") as
        | "PROJECT"
        | "INTERNSHIP",
      source: "experience" as const,
    })),
  ];

  const history: AttemptHistoryItem[] = attempts.map((a) => ({
    attemptId: a.id,
    quizId: a.quizId,
    date: a.startedAt.toISOString(),
    scopeType: a.quiz.scopeType,
    difficulty: a.quiz.difficulty,
    score: a.score,
    questionCount: a.quiz._count.questions,
  }));

  return (
    <CheckSetupClient
      userSkills={userSkills}
      projects={projects}
      history={history}
      initialSkillId={params.skillId ?? null}
    />
  );
}
