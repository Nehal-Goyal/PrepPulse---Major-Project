import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  confirmResumeClaimsSchema,
  encodeClaimText,
} from "@/lib/validators/resume";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;

  const existing = await prisma.resume.findFirst({
    where: { id, userId: session.user.id },
    select: { id: true },
  });

  if (!existing) {
    return NextResponse.json({ error: "Resume not found" }, { status: 404 });
  }

  try {
    const body = await request.json();
    const parsed = confirmResumeClaimsSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid review payload." },
        { status: 400 }
      );
    }

    const dbSkills = await prisma.skill.findMany();
    const skillByLower = new Map(dbSkills.map((s) => [s.name.toLowerCase(), s]));

    const skillClaimCreates: Array<{
      claimType: "SKILL";
      text: string;
      skillId: string;
    }> = [];
    const confirmedSkillIds: string[] = [];

    for (const sk of parsed.data.skills) {
      let skillRecord = skillByLower.get(sk.name.toLowerCase());
      if (!skillRecord) {
        skillRecord = await prisma.skill.create({
          data: { name: sk.name, category: "Other" },
        });
        skillByLower.set(skillRecord.name.toLowerCase(), skillRecord);
      }

      confirmedSkillIds.push(skillRecord.id);
      skillClaimCreates.push({
        claimType: "SKILL",
        text: encodeClaimText({
          title: skillRecord.name,
          description: skillRecord.category,
          techSkills: [],
          section: sk.section,
          count: sk.count,
        }),
        skillId: skillRecord.id,
      });
    }

    const itemClaimCreates = parsed.data.claims.map((item) => ({
      claimType: item.claimType,
      text: encodeClaimText({
        title: item.title,
        description: item.description,
        techSkills: item.techSkills,
      }),
    }));

    const updatedResume = await prisma.resume.update({
      where: { id },
      data: {
        status: "CONFIRMED",
        claims: {
          deleteMany: {},
          create: [...skillClaimCreates, ...itemClaimCreates],
        },
      },
      include: {
        claims: {
          include: { skill: true },
          orderBy: { id: "asc" },
        },
      },
    });

    if (confirmedSkillIds.length > 0) {
      await prisma.userSkill.createMany({
        data: Array.from(new Set(confirmedSkillIds)).map((skillId) => ({
          userId: session.user.id,
          skillId,
          source: "RESUME",
        })),
        skipDuplicates: true,
      });
    }

    return NextResponse.json({ resume: updatedResume });
  } catch (error) {
    console.error("Confirm resume claims error:", error);
    return NextResponse.json(
      { error: "Unable to save confirmed resume claims." },
      { status: 500 }
    );
  }
}
