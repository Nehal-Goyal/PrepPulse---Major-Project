import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  EXPERIENCE_TYPES,
  experienceInputSchema,
  type ExperienceTypeValue,
} from "@/lib/validators/experience";

export async function GET(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const typeParam = searchParams.get("type")?.trim() ?? "";
  const query = searchParams.get("q")?.trim() ?? "";

  const validType = EXPERIENCE_TYPES.includes(typeParam as ExperienceTypeValue)
    ? (typeParam as ExperienceTypeValue)
    : undefined;

  const experiences = await prisma.experience.findMany({
    where: {
      userId: session.user.id,
      ...(validType ? { type: validType } : {}),
      ...(query
        ? {
            title: {
              contains: query,
              mode: "insensitive",
            },
          }
        : {}),
    },
    include: {
      experienceSkills: {
        include: {
          skill: true,
        },
      },
      evidence: {
        orderBy: { createdAt: "desc" },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ experiences });
}

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = experienceInputSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message ?? "Validation failed",
          issues: parsed.error.issues,
        },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const uniqueSkillIds = Array.from(new Set(data.skillIds));

    // Verify all requested skillIds exist
    if (uniqueSkillIds.length > 0) {
      const foundSkills = await prisma.skill.findMany({
        where: { id: { in: uniqueSkillIds } },
        select: { id: true },
      });
      if (foundSkills.length !== uniqueSkillIds.length) {
        return NextResponse.json(
          { error: "One or more selected skills do not exist" },
          { status: 400 }
        );
      }
    }

    const experience = await prisma.experience.create({
      data: {
        userId: session.user.id,
        type: data.type,
        title: data.title,
        organisation: data.organisation || null,
        startDate: data.startDate ? new Date(data.startDate) : null,
        endDate: data.endDate ? new Date(data.endDate) : null,
        description: data.description,
        contribution: data.contribution,
        outcome: data.outcome || null,
        experienceSkills: {
          create: uniqueSkillIds.map((skillId) => ({ skillId })),
        },
      },
      include: {
        experienceSkills: {
          include: { skill: true },
        },
        evidence: {
          orderBy: { createdAt: "desc" },
        },
      },
    });

    // Also ensure selected skills appear on UserSkill (without overwriting RESUME source)
    if (uniqueSkillIds.length > 0) {
      await prisma.userSkill.createMany({
        data: uniqueSkillIds.map((skillId) => ({
          userId: session.user.id,
          skillId,
          source: "MANUAL",
        })),
        skipDuplicates: true,
      });
    }

    return NextResponse.json({ experience }, { status: 201 });
  } catch (error) {
    console.error("Create experience error:", error);
    return NextResponse.json({ error: "Unable to create experience" }, { status: 500 });
  }
}
