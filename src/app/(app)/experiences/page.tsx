import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ExperiencesClient } from "@/components/experiences/experiences-client";
import type { ExperiencePrefill } from "@/components/experiences/experience-form-dialog";
import type { ExperienceItem } from "@/components/experiences/types";
import {
  EXPERIENCE_TYPES,
  type ExperienceTypeValue,
} from "@/lib/validators/experience";

export default async function ExperiencesPage({
  searchParams,
}: {
  searchParams: Promise<{
    fromType?: string;
    fromTitle?: string;
    fromDesc?: string;
    fromSkills?: string;
  }>;
}) {
  const session = await auth();
  const userId = session?.user?.id;

  if (!userId) {
    return null;
  }

  const params = await searchParams;

  const rows = await prisma.experience.findMany({
    where: { userId },
    include: {
      experienceSkills: {
        include: { skill: true },
      },
      evidence: {
        orderBy: { createdAt: "desc" },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  let initialPrefill: ExperiencePrefill | null = null;
  if (params.fromTitle) {
    const typeCandidate = params.fromType?.toUpperCase() ?? "PROJECT";
    const resolvedType: ExperienceTypeValue = EXPERIENCE_TYPES.includes(
      typeCandidate as ExperienceTypeValue
    )
      ? (typeCandidate as ExperienceTypeValue)
      : "PROJECT";

    const skillNames = (params.fromSkills ?? "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const matchedSkills =
      skillNames.length > 0
        ? await prisma.skill.findMany({
            where: {
              name: { in: skillNames, mode: "insensitive" },
            },
            select: { id: true, name: true, category: true },
          })
        : [];

    initialPrefill = {
      type: resolvedType,
      title: params.fromTitle.slice(0, 120),
      description: (params.fromDesc ?? "").slice(0, 1000),
      skills: matchedSkills,
    };
  }

  const initialExperiences: ExperienceItem[] = rows.map((row) => ({
    id: row.id,
    type: row.type,
    title: row.title,
    organisation: row.organisation,
    startDate: row.startDate ? row.startDate.toISOString() : null,
    endDate: row.endDate ? row.endDate.toISOString() : null,
    description: row.description,
    contribution: row.contribution,
    outcome: row.outcome,
    createdAt: row.createdAt.toISOString(),
    experienceSkills: row.experienceSkills.map((es) => ({
      skill: {
        id: es.skill.id,
        name: es.skill.name,
        category: es.skill.category,
      },
    })),
    evidence: row.evidence.map((ev) => ({
      id: ev.id,
      experienceId: ev.experienceId,
      kind: ev.kind,
      label: ev.label,
      url: ev.url,
      createdAt: ev.createdAt.toISOString(),
    })),
  }));

  return (
    <ExperiencesClient
      initialExperiences={initialExperiences}
      initialPrefill={initialPrefill}
    />
  );
}
