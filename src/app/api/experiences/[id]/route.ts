import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { deleteUserStorageFiles } from "@/lib/supabase";
import { experienceInputSchema } from "@/lib/validators/experience";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;

  const existing = await prisma.experience.findFirst({
    where: { id, userId: session.user.id },
    select: { id: true },
  });

  if (!existing) {
    return NextResponse.json({ error: "Experience not found" }, { status: 404 });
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

    const experience = await prisma.experience.update({
      where: { id },
      data: {
        type: data.type,
        title: data.title,
        organisation: data.organisation || null,
        startDate: data.startDate ? new Date(data.startDate) : null,
        endDate: data.endDate ? new Date(data.endDate) : null,
        description: data.description,
        contribution: data.contribution,
        outcome: data.outcome || null,
        experienceSkills: {
          deleteMany: {},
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

    return NextResponse.json({ experience });
  } catch (error) {
    console.error("Update experience error:", error);
    return NextResponse.json({ error: "Unable to update experience" }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;

  const existing = await prisma.experience.findFirst({
    where: { id, userId: session.user.id },
    include: {
      evidence: {
        where: { kind: "FILE" },
        select: { url: true },
      },
    },
  });

  if (!existing) {
    return NextResponse.json({ error: "Experience not found" }, { status: 404 });
  }

  try {
    const filePaths = existing.evidence.map((e) => e.url);
    await deleteUserStorageFiles(filePaths);

    await prisma.experience.delete({
      where: { id },
    });

    return NextResponse.json({ deleted: true });
  } catch (error) {
    console.error("Delete experience error:", error);
    return NextResponse.json({ error: "Unable to delete experience" }, { status: 500 });
  }
}
