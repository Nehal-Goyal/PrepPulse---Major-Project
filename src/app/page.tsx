import Link from "next/link";
import {
  CheckCircle2,
  FileSearch,
  FolderCheck,
  BarChart3,
  ArrowRight,
  GraduationCap,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default function LandingPage() {
  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      {/* Top Bar */}
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2 font-semibold text-lg">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <GraduationCap className="h-5 w-5" />
            </span>
            <span>PrepPilot</span>
          </Link>
          <div className="flex items-center gap-3">
            <Link href="/login">
              <Button variant="ghost" size="sm">
                Log in
              </Button>
            </Link>
            <Link href="/signup">
              <Button size="sm">Get started</Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
          <div className="grid gap-10 lg:grid-cols-2 lg:items-center">
            <div className="space-y-6">
              <Badge variant="default">For College Students & Fresh Graduates</Badge>
              <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-5xl">
                Prove what your resume claims before the interview does.
              </h1>
              <p className="text-base text-muted sm:text-lg max-w-xl">
                PrepPilot closes the gap between what your resume lists and what you can actually
                explain and back up with evidence—through rule-based skill checks and structured
                experience logs.
              </p>
              <div className="flex flex-wrap items-center gap-3">
                <Link href="/signup">
                  <Button size="lg" className="gap-2">
                    Get started
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
                <Link href="/login">
                  <Button variant="outline" size="lg">
                    I already have an account
                  </Button>
                </Link>
              </div>
            </div>

            {/* Clean Product Illustration */}
            <Card className="p-6 shadow-md">
              <div className="space-y-5">
                <div className="flex items-center justify-between border-b border-border pb-4">
                  <div>
                    <p className="text-xs font-medium uppercase tracking-wider text-muted">
                      Sample Readiness Preview
                    </p>
                    <p className="text-xl font-bold text-foreground">74% Interview Ready</p>
                  </div>
                  <Badge variant="success">Strong Evidence</Badge>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center justify-between rounded-lg bg-surface-muted p-3">
                    <span className="text-sm font-medium">React & TypeScript</span>
                    <Badge variant="success">Strong · 85%</Badge>
                  </div>
                  <div className="flex items-center justify-between rounded-lg bg-surface-muted p-3">
                    <span className="text-sm font-medium">SQL & Indexing</span>
                    <Badge variant="warning">Developing · 58%</Badge>
                  </div>
                  <div className="flex items-center justify-between rounded-lg bg-surface-muted p-3">
                    <span className="text-sm font-medium">Docker & CI/CD</span>
                    <Badge variant="danger">Weak · 30%</Badge>
                  </div>
                </div>

                <p className="text-xs text-muted">
                  Transparent, rule-based scoring with zero black-box AI.
                </p>
              </div>
            </Card>
          </div>
        </section>

        {/* Feature Cards */}
        <section className="border-t border-border bg-surface py-14 sm:py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="mb-10 max-w-2xl">
              <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                Built to verify skills and organize proof
              </h2>
              <p className="mt-2 text-muted">
                Every score is explainable and tied directly to your resume claims and evidence.
              </p>
            </div>

            <div className="grid gap-6 md:grid-cols-3">
              <Card>
                <CardHeader>
                  <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-lg bg-primary-soft text-primary">
                    <FileSearch className="h-5 w-5" />
                  </div>
                  <CardTitle>Resume Knowledge Check</CardTitle>
                </CardHeader>
                <CardContent className="text-sm text-muted">
                  Upload your PDF or DOCX resume. PrepPilot extracts your claimed skills, projects,
                  and internships, then quizzes you on what you actually listed.
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-lg bg-success-soft text-success">
                    <FolderCheck className="h-5 w-5" />
                  </div>
                  <CardTitle>Experience &amp; Evidence</CardTitle>
                </CardHeader>
                <CardContent className="text-sm text-muted">
                  Log projects, internships, hackathons, and certifications with your personal
                  contribution and attach links or private files as verifiable proof.
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-lg bg-warning-soft text-warning">
                    <BarChart3 className="h-5 w-5" />
                  </div>
                  <CardTitle>Gap Report</CardTitle>
                </CardHeader>
                <CardContent className="text-sm text-muted">
                  Spot weak skills and undocumented resume claims at a glance, review clear
                  explanations, and follow scheduled retest targets.
                </CardContent>
              </Card>
            </div>
          </div>
        </section>

        {/* How it works */}
        <section className="py-14 sm:py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              How it works
            </h2>
            <div className="mt-8 grid gap-6 md:grid-cols-3">
              {[
                {
                  step: "1",
                  title: "Upload & Log",
                  desc: "Upload your resume for deterministic parsing and log your real projects with links or files.",
                },
                {
                  step: "2",
                  title: "Test Your Claims",
                  desc: "Take targeted quizzes built from your claimed skills and project choices.",
                },
                {
                  step: "3",
                  title: "Close the Gaps",
                  desc: "Review weak areas, attach missing evidence, and track your readiness score over time.",
                },
              ].map((item) => (
                <Card key={item.step}>
                  <CardContent className="pt-6 space-y-2">
                    <div className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">
                      {item.step}
                    </div>
                    <h3 className="text-lg font-semibold text-foreground">{item.title}</h3>
                    <p className="text-sm text-muted">{item.desc}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-border bg-surface py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 text-sm text-muted sm:flex-row sm:px-6">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-primary" />
            <span>PrepPilot — Evidence-first interview readiness</span>
          </div>
          <p>Rule-based, transparent, and student-owned.</p>
        </div>
      </footer>
    </div>
  );
}
