import Link from "next/link";
import {
  Building2,
  Calendar,
  ExternalLink,
  FileText,
  GraduationCap,
  Link2,
} from "lucide-react";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EvidenceStrengthBadge } from "@/components/evidence-strength-badge";
import { OpenPrivateFileButton } from "@/components/profile/open-private-file-button";
import {
  EXPERIENCE_TYPES,
  EXPERIENCE_TYPE_LABELS,
  type ExperienceTypeValue,
} from "@/lib/validators/experience";

function formatDateRange(start: Date | null, end: Date | null): string | null {
  if (!start && !end) return null;
  const fmt = (d: Date) =>
    d.toLocaleDateString("en-US", { month: "short", year: "numeric" });
  if (start && end) return `${fmt(start)} – ${fmt(end)}`;
  if (start) return `${fmt(start)} – Present`;
  return fmt(end!);
}

export default async function ProfilePage() {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return null;

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      name: true,
      email: true,
      college: true,
      degree: true,
      branch: true,
      gradYear: true,
      experiences: {
        include: {
          experienceSkills: { include: { skill: true } },
          evidence: { orderBy: { createdAt: "desc" } },
        },
        orderBy: { createdAt: "desc" },
      },
    },
  });

  if (!user) return null;

  const uniqueSkills = Array.from(
    new Map(
      user.experiences.flatMap((exp) =>
        exp.experienceSkills.map((es) => [es.skill.id, es.skill] as const)
      )
    ).values()
  );

  const totalEvidence = user.experiences.reduce(
    (sum, exp) => sum + exp.evidence.length,
    0
  );

  const grouped = EXPERIENCE_TYPES.reduce<
    Record<ExperienceTypeValue, typeof user.experiences>
  >(
    (acc, type) => {
      acc[type] = user.experiences.filter((exp) => exp.type === type);
      return acc;
    },
    {
      PROJECT: [],
      INTERNSHIP: [],
      HACKATHON: [],
      CERTIFICATION: [],
      EXTRACURRICULAR: [],
      OTHER: [],
    }
  );

  const academicParts = [user.degree, user.branch, user.gradYear ? `Class of ${user.gradYear}` : null]
    .filter(Boolean)
    .join(" · ");

  return (
    <div className="space-y-6">
      <PageHeader
        title="Profile"
        description="Your read-only, evidence-based student profile."
        actionLabel="Manage Experiences"
        actionHref="/experiences"
      />

      {/* User Summary Card */}
      <Card>
        <CardHeader>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <CardTitle className="text-xl">{user.name}</CardTitle>
              <CardDescription>{user.email}</CardDescription>
              {(user.college || academicParts) && (
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-1 text-sm text-muted">
                  {user.college && (
                    <span className="inline-flex items-center gap-1.5">
                      <GraduationCap className="h-4 w-4 text-primary" />
                      {user.college}
                    </span>
                  )}
                  {academicParts && <span>{academicParts}</span>}
                </div>
              )}
            </div>

            <div className="flex flex-wrap gap-3">
              <div className="rounded-lg bg-surface-muted px-3 py-2 text-center">
                <p className="text-lg font-bold text-foreground">{user.experiences.length}</p>
                <p className="text-xs text-muted">Experiences</p>
              </div>
              <div className="rounded-lg bg-surface-muted px-3 py-2 text-center">
                <p className="text-lg font-bold text-foreground">{totalEvidence}</p>
                <p className="text-xs text-muted">Evidence items</p>
              </div>
              <div className="rounded-lg bg-surface-muted px-3 py-2 text-center">
                <p className="text-lg font-bold text-foreground">{uniqueSkills.length}</p>
                <p className="text-xs text-muted">Skills used</p>
              </div>
            </div>
          </div>
        </CardHeader>

        {uniqueSkills.length > 0 && (
          <CardContent className="border-t border-border pt-4">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted">
              Skills backed by logged experiences
            </p>
            <div className="flex flex-wrap gap-1.5">
              {uniqueSkills.map((skill) => (
                <Badge key={skill.id} variant="default">
                  {skill.name}
                </Badge>
              ))}
            </div>
          </CardContent>
        )}
      </Card>

      {/* Experiences Grouped by Type */}
      {user.experiences.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-10 text-center space-y-3">
            <p className="text-sm text-muted">
              You have not logged any experiences yet.
            </p>
            <Link href="/experiences">
              <Button>Add your first experience</Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          {EXPERIENCE_TYPES.map((type) => {
            const items = grouped[type];
            if (items.length === 0) return null;

            return (
              <section key={type} className="space-y-3">
                <h2 className="text-lg font-semibold text-foreground">
                  {EXPERIENCE_TYPE_LABELS[type]} ({items.length})
                </h2>

                <div className="space-y-3">
                  {items.map((exp) => {
                    const dateRange = formatDateRange(exp.startDate, exp.endDate);
                    return (
                      <Card key={exp.id}>
                        <CardHeader className="pb-3">
                          <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                            <div>
                              <CardTitle className="text-lg">{exp.title}</CardTitle>
                              {(exp.organisation || dateRange) && (
                                <CardDescription className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1">
                                  {exp.organisation && (
                                    <span className="inline-flex items-center gap-1">
                                      <Building2 className="h-3.5 w-3.5" />
                                      {exp.organisation}
                                    </span>
                                  )}
                                  {dateRange && (
                                    <span className="inline-flex items-center gap-1">
                                      <Calendar className="h-3.5 w-3.5" />
                                      {dateRange}
                                    </span>
                                  )}
                                </CardDescription>
                              )}
                            </div>

                            <EvidenceStrengthBadge
                              contribution={exp.contribution}
                              evidenceItems={exp.evidence.map((e) => ({ kind: e.kind }))}
                            />
                          </div>
                        </CardHeader>

                        <CardContent className="space-y-3">
                          <p className="text-sm text-foreground">{exp.description}</p>

                          <div className="rounded-lg bg-surface-muted p-3 space-y-1">
                            <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                              My contribution
                            </p>
                            <p className="text-sm text-foreground">{exp.contribution}</p>
                          </div>

                          {exp.outcome && (
                            <p className="text-sm text-muted">
                              <span className="font-medium text-foreground">Outcome: </span>
                              {exp.outcome}
                            </p>
                          )}

                          {exp.experienceSkills.length > 0 && (
                            <div className="flex flex-wrap gap-1.5">
                              {exp.experienceSkills.map(({ skill }) => (
                                <Badge key={skill.id} variant="neutral">
                                  {skill.name}
                                </Badge>
                              ))}
                            </div>
                          )}

                          {exp.evidence.length > 0 && (
                            <div className="border-t border-border pt-3 space-y-1.5">
                              <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                                Evidence
                              </p>
                              <ul className="space-y-1.5">
                                {exp.evidence.map((ev) => (
                                  <li
                                    key={ev.id}
                                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-surface-muted px-3 py-1.5 text-sm"
                                  >
                                    <span className="inline-flex items-center gap-2 min-w-0">
                                      {ev.kind === "LINK" ? (
                                        <Link2 className="h-4 w-4 shrink-0 text-primary" />
                                      ) : (
                                        <FileText className="h-4 w-4 shrink-0 text-success" />
                                      )}
                                      <span className="truncate font-medium text-foreground">
                                        {ev.label}
                                      </span>
                                    </span>

                                    {ev.kind === "LINK" ? (
                                      <a
                                        href={ev.url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                                      >
                                        Open
                                        <ExternalLink className="h-3 w-3" />
                                      </a>
                                    ) : (
                                      <OpenPrivateFileButton
                                        evidenceId={ev.id}
                                        label={ev.label}
                                      />
                                    )}
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
