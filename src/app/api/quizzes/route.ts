import { NextResponse } from "next/server";
import questionsData from "../../../../data/questions.json";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  buildQuiz,
  type BankQuestion,
  type ProjectPromptInput,
} from "@/lib/quiz";
import { createQuizSchema } from "@/lib/validators/quiz";
import { decodeClaimText } from "@/lib/validators/resume";

const QUESTION_BANK = questionsData as BankQuestion[];

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const quizzes = await prisma.quiz.findMany({
    where: { userId: session.user.id },
    include: {
      _count: { select: { questions: true } },
      attempts: {
        orderBy: { startedAt: "desc" },
        take: 1,
      },
    },
    orderBy: { createdAt: "desc" },
    take: 25,
  });

  return NextResponse.json({ quizzes });
}

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = createQuizSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid quiz configuration" },
        { status: 400 }
      );
    }

    const { scopeType, scopeId, skillIds, difficulty, count } = parsed.data;
    const userId = session.user.id;

    let targetSkills: string[] = [];
    let projectInput: ProjectPromptInput | undefined;

    if (scopeType === "SKILL") {
      if (!scopeId) {
        return NextResponse.json(
          { error: "Please choose a skill for a single-skill quiz." },
          { status: 400 }
        );
      }
      const userSkill = await prisma.userSkill.findFirst({
        where: { userId, skillId: scopeId },
        include: { skill: true },
      });
      if (!userSkill) {
        return NextResponse.json(
          { error: "Selected skill was not found on your profile." },
          { status: 404 }
        );
      }
      targetSkills = [userSkill.skill.name];
    } else if (scopeType === "PROJECT") {
      if (!scopeId) {
        return NextResponse.json(
          { error: "Please choose a project or internship." },
          { status: 400 }
        );
      }

      // Check ResumeClaim first, then Experience
      const claim = await prisma.resumeClaim.findFirst({
        where: {
          id: scopeId,
          resume: { userId },
          claimType: { in: ["PROJECT", "INTERNSHIP"] },
        },
      });

      if (claim) {
        const decoded = decodeClaimText(claim.text);
        projectInput = {
          id: claim.id,
          claimType: claim.claimType === "INTERNSHIP" ? "INTERNSHIP" : "PROJECT",
          title: decoded.title,
          techSkills: decoded.techSkills,
        };
        targetSkills = decoded.techSkills;
      } else {
        const exp = await prisma.experience.findFirst({
          where: { id: scopeId, userId },
          include: { experienceSkills: { include: { skill: true } } },
        });
        if (!exp) {
          return NextResponse.json(
            { error: "Selected project or experience was not found." },
            { status: 404 }
          );
        }
        const expSkills = exp.experienceSkills.map((es) => es.skill.name);
        projectInput = {
          claimType: exp.type === "INTERNSHIP" ? "INTERNSHIP" : "PROJECT",
          title: exp.title,
          techSkills: expSkills,
        };
        targetSkills = expSkills;
      }
    } else {
      // RESUME scope: all UserSkills (or filtered by skillIds for Retry weak areas)
      const userSkills = await prisma.userSkill.findMany({
        where: {
          userId,
          ...(skillIds && skillIds.length > 0 ? { skillId: { in: skillIds } } : {}),
        },
        include: { skill: true },
      });
      targetSkills = userSkills.map((us) => us.skill.name);
    }

    const builtQuestions = buildQuiz({
      scopeType,
      difficulty,
      count,
      userSkills: targetSkills,
      questionBank: QUESTION_BANK,
      projectInput,
    });

    if (builtQuestions.length === 0) {
      return NextResponse.json(
        {
          error:
            "None of your selected skills are covered in the question bank yet. Confirm skills from your resume or add covered skills first.",
        },
        { status: 400 }
      );
    }

    const allSkills = await prisma.skill.findMany();
    const skillIdByLower = new Map(allSkills.map((s) => [s.name.toLowerCase(), s.id]));

    const quiz = await prisma.quiz.create({
      data: {
        userId,
        scopeType,
        scopeId: scopeId ?? null,
        difficulty,
        questions: {
          create: builtQuestions.map((q) => ({
            format: q.format,
            prompt: q.prompt,
            optionsJson: q.options ?? undefined,
            correctIndex: q.correctIndex,
            explanation: q.explanation,
            skillId: skillIdByLower.get(q.skillName.toLowerCase()) ?? null,
            sourceClaimId: q.sourceClaimId ?? null,
          })),
        },
      },
      include: {
        questions: {
          include: { skill: true },
          orderBy: { id: "asc" },
        },
      },
    });

    return NextResponse.json({ quiz }, { status: 201 });
  } catch (error) {
    console.error("Create quiz error:", error);
    return NextResponse.json({ error: "Unable to create quiz." }, { status: 500 });
  }
}
