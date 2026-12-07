import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createSkillSchema } from "@/lib/validators/experience";

export async function GET(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const query = searchParams.get("q")?.trim() ?? "";

  const skills = await prisma.skill.findMany({
    where: query
      ? {
          name: {
            contains: query,
            mode: "insensitive",
          },
        }
      : undefined,
    orderBy: { name: "asc" },
    take: 40,
  });

  return NextResponse.json({ skills });
}

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = createSkillSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid skill input" },
        { status: 400 }
      );
    }

    const existing = await prisma.skill.findFirst({
      where: {
        name: {
          equals: parsed.data.name,
          mode: "insensitive",
        },
      },
    });

    if (existing) {
      return NextResponse.json({ skill: existing }, { status: 200 });
    }

    const skill = await prisma.skill.create({
      data: {
        name: parsed.data.name,
        category: parsed.data.category,
      },
    });

    return NextResponse.json({ skill }, { status: 201 });
  } catch (error) {
    console.error("Create skill error:", error);
    return NextResponse.json({ error: "Unable to create skill" }, { status: 500 });
  }
}
