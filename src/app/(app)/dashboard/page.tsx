import Link from "next/link";
import {
  ArrowRight,
  Award,
  Briefcase,
  CheckCircle2,
  Circle,
  FileText,
  FolderCheck,
  Sparkles,
  User,
} from "lucide-react";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EvidenceStrengthBadge } from "@/components/evidence-strength-badge";
import { EXPERIENCE_TYPE_LABELS } from "@/lib/validators/experience";
import { cn } from "@/lib/utils";

export default async function DashboardPage() {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return null;

  const [resumes, experiences, userSkills] = await Promise.all([
    prisma.resume.findMany({
      where: { userId },
      include: { _count: { select: { claims: true } } },
      orderBy: { uploadedAt: "desc" },
    }),
    prisma.experience.findMany({
      where: { userId },
      include: {
        evidence: { select: { id: true, kind: true } },
        experienceSkills: { include: { skill: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.userSkill.findMany({
      where: { userId },
      include: { skill: true },
      take: 12,
    }),
  ]);

  const totalResumes = resumes.length;
  const totalClaims = resumes.reduce((sum, r) => sum + r._count.claims, 0);
  const hasConfirmedResume = resumes.some((r) => r.status === "CONFIRMED");

  const totalExperiences = experiences.length;
  const totalEvidence = experiences.reduce((sum, e) => sum + e.evidence.length, 0);
  const evidencedCount = experiences.filter((e) => e.evidence.length > 0).length;

  const steps = [
    {
      title: "Upload your resume (PDF or DOCX)",
      done: totalResumes > 0,
      href: "/resume",
      cta: totalResumes > 0 ? "View resume" : "Upload resume",
    },
    {
      title: "Review & confirm extracted resume claims",
      done: hasConfirmedResume,
      href: "/resume",
      cta: hasConfirmedResume ? "Reviewed" : "Review claims",
    },
    {
      title: "Log at least one experience with your contribution",
      done: totalExperiences > 0,
      href: "/experiences",
      cta: totalExperiences > 0 ? "Manage experiences" : "Add experience",
    },
    {
      title: "Attach verifiable evidence (link or file)",
      done: totalEvidence > 0,
      href: "/experiences",
      cta: totalEvidence > 0 ? "View evidence" : "Attach evidence",
    },
  ];

  const completedSteps = steps.filter((s) => s.done).length;
  const progressPct = Math.round((completedSteps / steps.length) * 100);

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome, ${session?.user?.name || "Student"}`}
        description="Follow your checklist below to verify resume claims and organize project evidence."
        actionLabel={totalResumes === 0 ? "Upload resume" : "Add experience"}
        actionHref={totalResumes === 0 ? "/resume" : "/experiences"}
      />

      {/* Live Stats Row */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="transition-all hover:-translate-y-0.5 hover:shadow-md">
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center justify-between">
              <span>Resumes</span>
              <FileText className="h-4 w-4 text-primary" />
            </CardDescription>
            <CardTitle className="text-2xl">{totalResumes}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted">
              {totalClaims} extracted claim{totalClaims === 1 ? "" : "s"}
            </p>
          </CardContent>
        </Card>

        <Card className="transition-all hover:-translate-y-0.5 hover:shadow-md">
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center justify-between">
              <span>Experiences</span>
              <Briefcase className="h-4 w-4 text-primary" />
            </CardDescription>
            <CardTitle className="text-2xl">{totalExperiences}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted">
              {evidencedCount} backed by evidence
            </p>
          </CardContent>
        </Card>

        <Card className="transition-all hover:-translate-y-0.5 hover:shadow-md">
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center justify-between">
              <span>Evidence Items</span>
              <FolderCheck className="h-4 w-4 text-success" />
            </CardDescription>
            <CardTitle className="text-2xl">{totalEvidence}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted">Links &amp; private files</p>
          </CardContent>
        </Card>

        <Card className="transition-all hover:-translate-y-0.5 hover:shadow-md">
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center justify-between">
              <span>Skills Tracked</span>
              <Award className="h-4 w-4 text-warning" />
            </CardDescription>
            <CardTitle className="text-2xl">{userSkills.length}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted">From resume &amp; experiences</p>
          </CardContent>
        </Card>
      </div>

      {/* Onboarding / Next Steps Checklist + Quick Actions */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Sparkles className="h-5 w-5 text-primary" />
                  Your Setup Checklist
                </CardTitle>
                <CardDescription>
                  Complete these steps to build your evidence-backed profile.
                </CardDescription>
              </div>
              <Badge variant={completedSteps === steps.length ? "success" : "default"}>
                {completedSteps} of {steps.length} done
              </Badge>
            </div>
            <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-surface-muted">
              <div
                className="h-full bg-primary transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {steps.map((step) => (
              <div
                key={step.title}
                className={cn(
                  "flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm transition-colors",
                  step.done
                    ? "border-success/30 bg-success-soft/30"
                    : "border-border bg-surface-muted/40"
                )}
              >
                <div className="flex items-center gap-3">
                  {step.done ? (
                    <CheckCircle2 className="h-5 w-5 shrink-0 text-success" />
                  ) : (
                    <Circle className="h-5 w-5 shrink-0 text-muted" />
                  )}
                  <span
                    className={cn(
                      "font-medium",
                      step.done ? "text-foreground" : "text-foreground"
                    )}
                  >
                    {step.title}
                  </span>
                </div>
                <Link href={step.href}>
                  <Button
                    variant={step.done ? "ghost" : "outline"}
                    size="sm"
                    className="min-h-[36px] gap-1"
                  >
                    {step.cta}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                </Link>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Quick Navigation */}
        <Card>
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
            <CardDescription>Jump directly to any workspace tool</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5">
            <Link href="/resume" className="block">
              <Button variant="outline" className="min-h-[44px] w-full justify-between">
                <span className="flex items-center gap-2">
                  <FileText className="h-4 w-4 text-primary" />
                  Resume Parser &amp; Review
                </span>
                <ArrowRight className="h-4 w-4 text-muted" />
              </Button>
            </Link>

            <Link href="/experiences" className="block">
              <Button variant="outline" className="min-h-[44px] w-full justify-between">
                <span className="flex items-center gap-2">
                  <Briefcase className="h-4 w-4 text-primary" />
                  Experiences &amp; Evidence
                </span>
                <ArrowRight className="h-4 w-4 text-muted" />
              </Button>
            </Link>

            <Link href="/profile" className="block">
              <Button variant="outline" className="min-h-[44px] w-full justify-between">
                <span className="flex items-center gap-2">
                  <User className="h-4 w-4 text-primary" />
                  View Evidence Profile
                </span>
                <ArrowRight className="h-4 w-4 text-muted" />
              </Button>
            </Link>

            <div className="mt-4 rounded-xl border border-border bg-surface-muted/50 p-3 text-xs text-muted space-y-1">
              <p className="font-semibold text-foreground">Coming in Phases 3 &amp; 4</p>
              <p>
                Knowledge Check quizzes (<code>/check</code>) and Gap &amp; Readiness Analytics (
                <code>/skills</code>, <code>/gaps</code>) will unlock once enabled.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent Experiences Preview */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-4">
          <div>
            <CardTitle>Recent Experiences</CardTitle>
            <CardDescription>
              Your latest documented projects, internships, and activities
            </CardDescription>
          </div>
          <Link href="/experiences">
            <Button variant="outline" size="sm">
              View all
            </Button>
          </Link>
        </CardHeader>
        <CardContent>
          {experiences.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-center space-y-3">
              <p className="text-sm text-muted">
                No experiences logged yet. Add one manually or promote a project from your
                uploaded resume.
              </p>
              <div className="flex flex-wrap gap-2">
                <Link href="/experiences">
                  <Button size="sm">Add experience</Button>
                </Link>
                <Link href="/resume">
                  <Button variant="outline" size="sm">
                    Upload resume
                  </Button>
                </Link>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {experiences.slice(0, 3).map((exp) => (
                <div
                  key={exp.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface-muted/30 p-3.5"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="neutral">{EXPERIENCE_TYPE_LABELS[exp.type]}</Badge>
                      <span className="font-semibold text-foreground truncate">{exp.title}</span>
                    </div>
                    <p className="text-xs text-muted line-clamp-1">{exp.contribution}</p>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="text-xs text-muted">
                      {exp.evidence.length} evidence
                    </span>
                    <EvidenceStrengthBadge
                      contribution={exp.contribution}
                      evidenceItems={exp.evidence.map((e) => ({ kind: e.kind }))}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
