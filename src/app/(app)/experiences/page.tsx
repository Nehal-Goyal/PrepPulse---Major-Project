import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ExperiencesClient } from "@/components/experiences/experiences-client";
import type { ExperienceItem } from "@/components/experiences/types";

export default async function ExperiencesPage() {
  const session = await auth();
  const userId = session?.user?.id;

  if (!userId) {
    return null;
  }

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

  return <ExperiencesClient initialExperiences={initialExperiences} />;
}
