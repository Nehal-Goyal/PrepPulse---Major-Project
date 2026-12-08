import Link from "next/link";
import { FileSearch, FolderCheck, BarChart3, ArrowRight } from "lucide-react";
import { PublicLayout } from "@/components/layout/public-layout";
import { InteractiveLandingPreview } from "@/components/landing/interactive-preview";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default function LandingPage() {
  return (
    <PublicLayout>
      {/* Hero Section */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
        <div className="grid gap-10 lg:grid-cols-2 lg:items-center">
          <div className="space-y-6">
            <Badge variant="default">For College Students &amp; Fresh Graduates</Badge>
            <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-5xl">
              Prove what your resume claims before the interview does.
            </h1>
            <p className="max-w-xl text-base text-muted sm:text-lg">
              PrepPulse closes the gap between what your resume lists and what you can actually
              explain and back up with evidence—through rule-based skill checks and structured
              experience logs.
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <Link href="/signup">
                <Button size="lg" className="min-h-[44px] gap-2 transition-transform hover:-translate-y-0.5">
                  Get started
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link href="/login">
                <Button variant="outline" size="lg" className="min-h-[44px] transition-transform hover:-translate-y-0.5">
                  I already have an account
                </Button>
              </Link>
            </div>
          </div>

          {/* Interactive Product Preview */}
          <InteractiveLandingPreview />
        </div>
      </section>

      {/* Feature Cards */}
      <section id="features" className="scroll-mt-16 border-t border-border bg-surface py-14 sm:py-16">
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
            <Card className="group transition-all duration-200 hover:-translate-y-1 hover:border-primary/40 hover:shadow-md">
              <CardHeader>
                <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-lg bg-primary-soft text-primary transition-transform duration-200 group-hover:scale-105">
                  <FileSearch className="h-5 w-5" />
                </div>
                <CardTitle>Resume Knowledge Check</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm text-muted">
                <p>
                  Upload your PDF or DOCX resume. PrepPulse extracts your claimed skills, projects,
                  and internships, then quizzes you on what you actually listed.
                </p>
                <Link
                  href="/about"
                  className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                >
                  Learn how parsing works <ArrowRight className="h-3 w-3" />
                </Link>
              </CardContent>
            </Card>

            <Card className="group transition-all duration-200 hover:-translate-y-1 hover:border-success/40 hover:shadow-md">
              <CardHeader>
                <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-lg bg-success-soft text-success transition-transform duration-200 group-hover:scale-105">
                  <FolderCheck className="h-5 w-5" />
                </div>
                <CardTitle>Experience &amp; Evidence</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm text-muted">
                <p>
                  Log projects, internships, hackathons, and certifications with your personal
                  contribution and attach links or private files as verifiable proof.
                </p>
                <Link
                  href="/signup"
                  className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                >
                  Start logging evidence <ArrowRight className="h-3 w-3" />
                </Link>
              </CardContent>
            </Card>

            <Card className="group transition-all duration-200 hover:-translate-y-1 hover:border-warning/40 hover:shadow-md">
              <CardHeader>
                <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-lg bg-warning-soft text-warning transition-transform duration-200 group-hover:scale-105">
                  <BarChart3 className="h-5 w-5" />
                </div>
                <CardTitle>Gap Report</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm text-muted">
                <p>
                  Spot weak skills and undocumented resume claims at a glance, review clear
                  explanations, and follow scheduled retest targets.
                </p>
                <Link
                  href="/about"
                  className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                >
                  See scoring formulas <ArrowRight className="h-3 w-3" />
                </Link>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="scroll-mt-16 py-14 sm:py-16">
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
              <Card
                key={item.step}
                className="transition-all duration-200 hover:-translate-y-1 hover:border-primary/40 hover:shadow-md"
              >
                <CardContent className="space-y-2 pt-6">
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
    </PublicLayout>
  );
}
