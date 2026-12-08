import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Award,
  Briefcase,
  CheckCircle2,
  Circle,
  FileText,
  FolderCheck,
  Sparkles,
  TrendingDown,
} from "lucide-react";
import { auth } from "@/lib/auth";
import { getUserAnalytics } from "@/lib/scoring/user-analytics";
import { PageHeader } from "@/components/layout/page-header";
import { ReadinessRingCard } from "@/components/dashboard/readiness-ring-card";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default async function DashboardPage() {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return null;

  const data = await getUserAnalytics(userId);
  const { counts, readiness, weakSkills, attemptTrend, unmatchedClaims } = data;

  const checklist = [
    {
      title: "Upload your resume",
      done: counts.resumes > 0,
      href: "/resume",
      cta: counts.resumes > 0 ? "Uploaded" : "Upload",
    },
    {
      title: "Review & confirm resume claims",
      done: counts.hasConfirmedResume,
      href: "/resume",
      cta: counts.hasConfirmedResume ? "Confirmed" : "Review",
    },
    {
      title: "Take a Knowledge Check quiz",
      done: counts.attempts > 0,
      href: "/check",
      cta: counts.attempts > 0 ? "Completed" : "Start quiz",
    },
    {
      title: "Add an experience with your contribution",
      done: counts.experiences > 0,
      href: "/experiences",
      cta: counts.experiences > 0 ? "Logged" : "Add experience",
    },
    {
      title: "Attach verifiable evidence (link or file)",
      done: counts.evidenceItems > 0,
      href: "/experiences",
      cta: counts.evidenceItems > 0 ? "Attached" : "Add evidence",
    },
  ];

  const completedCount = checklist.filter((c) => c.done).length;
  const progressPct = Math.round((completedCount / checklist.length) * 100);

  // Rule-based Next Best Actions
  const nextActions: Array<{ label: string; href: string; cta: string }> = [];
  if (counts.resumes === 0) {
    nextActions.push({
      label: "Upload your PDF or DOCX resume to extract your claimed skills.",
      href: "/resume",
      cta: "Upload resume",
    });
  } else if (!counts.hasConfirmedResume) {
    nextActions.push({
      label: "Review and confirm your extracted resume claims.",
      href: "/resume",
      cta: "Review claims",
    });
  }
  if (unmatchedClaims.length > 0) {
    nextActions.push({
      label: `Document ${unmatchedClaims.length} claimed project/internship${unmatchedClaims.length === 1 ? "" : "s"} with evidence.`,
      href: "/experiences",
      cta: "Add experience",
    });
  }
  if (weakSkills.length > 0) {
    nextActions.push({
      label: `Review and retry ${weakSkills.length} weak skill${weakSkills.length === 1 ? "" : "s"} below 70%.`,
      href: "/gaps",
      cta: "Open Gap Analysis",
    });
  } else if (counts.attempts === 0 && data.skills.length > 0) {
    nextActions.push({
      label: "Take your first Knowledge Check to measure skill confidence.",
      href: "/check",
      cta: "Start quiz",
    });
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome, ${session?.user?.name || "Student"}`}
        description="Your evidence-backed readiness overview, weak skills, and next actions."
        actionLabel={counts.attempts === 0 ? "Start Knowledge Check" : "View Gap Analysis"}
        actionHref={counts.attempts === 0 ? "/check" : "/gaps"}
      />

      {/* Stat Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center justify-between">
              <span>Resume Claims</span>
              <FileText className="h-4 w-4 text-primary" />
            </CardDescription>
            <CardTitle className="text-2xl">{counts.claims}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted">{counts.evidencedClaims} evidenced</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center justify-between">
              <span>Experiences</span>
              <Briefcase className="h-4 w-4 text-primary" />
            </CardDescription>
            <CardTitle className="text-2xl">{counts.experiences}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted">{counts.evidenceItems} evidence items</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center justify-between">
              <span>Tracked Skills</span>
              <Award className="h-4 w-4 text-warning" />
            </CardDescription>
            <CardTitle className="text-2xl">{data.skills.length}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted">
              <Link href="/skills" className="text-primary hover:underline">
                View skill map &rarr;
              </Link>
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center justify-between">
              <span>Quiz Attempts</span>
              <FolderCheck className="h-4 w-4 text-success" />
            </CardDescription>
            <CardTitle className="text-2xl">{counts.attempts}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted">
              <Link href="/check" className="text-primary hover:underline">
                Take a quiz &rarr;
              </Link>
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Readiness Ring + Weakest 3 Skills + Recent Attempts */}
      <div className="grid gap-6 lg:grid-cols-3">
        <ReadinessRingCard readiness={readiness} />

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <div>
              <CardTitle className="flex items-center gap-2">
                <TrendingDown className="h-4 w-4 text-danger" />
                Weakest 3 Skills
              </CardTitle>
              <CardDescription>Lowest quiz confidence</CardDescription>
            </div>
            <Link href="/gaps">
              <Button variant="ghost" size="sm">
                All gaps
              </Button>
            </Link>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {weakSkills.length === 0 ? (
              <p className="text-sm text-muted">
                {counts.attempts === 0
                  ? "Complete a quiz to see your weakest skills."
                  : "No weak skills below 70% right now."}
              </p>
            ) : (
              weakSkills.slice(0, 3).map((sk) => (
                <div
                  key={sk.skillId}
                  className="flex items-center justify-between gap-2 rounded-lg bg-surface-muted px-3 py-2.5 text-sm"
                >
                  <span className="font-medium text-foreground">{sk.skillName}</span>
                  <div className="flex items-center gap-2">
                    <Badge
                      variant={sk.confidenceLabel === "Weak" ? "danger" : "warning"}
                    >
                      {sk.confidence}%
                    </Badge>
                    <Link href={`/check?skillId=${sk.skillId}`}>
                      <Button variant="outline" size="sm" className="h-7 px-2 text-xs">
                        Retry
                      </Button>
                    </Link>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <div>
              <CardTitle>Recent Attempts</CardTitle>
              <CardDescription>Latest quiz scores</CardDescription>
            </div>
            <Link href="/check">
              <Button variant="ghost" size="sm">
                New quiz
              </Button>
            </Link>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {attemptTrend.length === 0 ? (
              <p className="text-sm text-muted">No quiz attempts yet.</p>
            ) : (
              [...attemptTrend]
                .reverse()
                .slice(0, 4)
                .map((att) => (
                  <div
                    key={att.attemptId}
                    className="flex items-center justify-between rounded-lg bg-surface-muted px-3 py-2.5 text-sm"
                  >
                    <div>
                      <p className="font-medium text-foreground">{att.scopeType}</p>
                      <p className="text-xs text-muted">{att.dateLabel}</p>
                    </div>
                    <Badge
                      variant={
                        att.score >= 70
                          ? "success"
                          : att.score >= 40
                            ? "warning"
                            : "danger"
                      }
                    >
                      {att.score}%
                    </Badge>
                  </div>
                ))
            )}
          </CardContent>
        </Card>
      </div>

      {/* Next Best Actions + Onboarding Checklist */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-primary" />
              Next Best Actions
            </CardTitle>
            <CardDescription>Rule-based suggestions from your current data</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {nextActions.length === 0 ? (
              <p className="text-sm text-success font-medium">
                You are in great shape—keep practicing periodically and adding new project
                evidence.
              </p>
            ) : (
              nextActions.map((act) => (
                <div
                  key={act.label}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface-muted/40 px-4 py-3 text-sm"
                >
                  <span className="text-foreground">{act.label}</span>
                  <Link href={act.href}>
                    <Button variant="outline" size="sm" className="gap-1">
                      {act.cta}
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Button>
                  </Link>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Onboarding Checklist</CardTitle>
              <Badge variant={completedCount === checklist.length ? "success" : "default"}>
                {completedCount}/{checklist.length}
              </Badge>
            </div>
            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-surface-muted">
              <div
                className="h-full bg-primary transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </CardHeader>
          <CardContent className="space-y-2">
            {checklist.map((item) => (
              <div
                key={item.title}
                className={cn(
                  "flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-sm",
                  item.done
                    ? "border-success/30 bg-success-soft/30"
                    : "border-border bg-surface"
                )}
              >
                <span className="flex items-center gap-2 font-medium text-foreground">
                  {item.done ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-success" />
                  ) : (
                    <Circle className="h-4 w-4 shrink-0 text-muted" />
                  )}
                  {item.title}
                </span>
                <Link href={item.href}>
                  <Button variant="ghost" size="sm" className="h-7 px-2 text-xs">
                    {item.cta}
                  </Button>
                </Link>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Claimed but not documented */}
      {unmatchedClaims.length > 0 && (
        <Card className="border-warning/40">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-warning" />
              Claimed but not documented ({unmatchedClaims.length})
            </CardTitle>
            <CardDescription>
              These projects or internships on your resume do not match a logged experience yet.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {unmatchedClaims.map((claim) => {
              const expHref = `/experiences?fromType=${claim.claimType}&fromTitle=${encodeURIComponent(
                claim.title
              )}&fromDesc=${encodeURIComponent(
                claim.description
              )}&fromSkills=${encodeURIComponent(claim.techSkills.join(", "))}`;
              return (
                <div
                  key={claim.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface-muted/40 px-4 py-3 text-sm"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Badge variant="warning">Claimed only</Badge>
                      <span className="font-semibold text-foreground">{claim.title}</span>
                    </div>
                    {claim.techSkills.length > 0 && (
                      <p className="text-xs text-muted">
                        Skills: {claim.techSkills.join(", ")}
                      </p>
                    )}
                  </div>
                  <Link href={expHref}>
                    <Button size="sm" variant="outline">
                      Add experience
                    </Button>
                  </Link>
                </div>
              );
            })}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
