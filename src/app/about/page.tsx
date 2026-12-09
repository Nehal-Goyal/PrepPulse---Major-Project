import type { Metadata } from "next";
import Link from "next/link";
import { CheckCircle2, FileSearch, FolderCheck, Calculator } from "lucide-react";
import { AdaptiveLayout } from "@/components/layout/adaptive-layout";
import { auth } from "@/lib/auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "PrepPulse — About",
  description:
    "Learn how PrepPulse helps students close the gap between resume claims and real interview readiness using transparent, rule-based checks.",
};

export default async function AboutPage() {
  const session = await auth();

  return (
    <AdaptiveLayout>
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 sm:py-16 space-y-10">
        <div className="space-y-4">
          <Badge variant="default">About PrepPulse</Badge>
          <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            A rule-based, evidence-first career-readiness platform
          </h1>
          <p className="text-base text-muted sm:text-lg">
            PrepPulse is built for college students and fresh graduates. Instead of acting as a
            job board or resume builder, it closes the gap between what your resume{" "}
            <span className="font-semibold text-foreground">claims</span> and what you can{" "}
            <span className="font-semibold text-foreground">explain and prove</span>.
          </p>
        </div>

        {/* Core Loop */}
        <Card>
          <CardHeader>
            <CardTitle>Our Core Loop: Claim &rarr; Understand &rarr; Demonstrate</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-lg bg-surface-muted p-4 space-y-1">
              <p className="font-semibold text-foreground">1. Claim</p>
              <p className="text-sm text-muted">
                Extract skills, projects, internships, and certifications directly from your
                resume.
              </p>
            </div>
            <div className="rounded-lg bg-surface-muted p-4 space-y-1">
              <p className="font-semibold text-foreground">2. Understand</p>
              <p className="text-sm text-muted">
                Test your conceptual grasp on the exact skills and project choices you listed.
              </p>
            </div>
            <div className="rounded-lg bg-surface-muted p-4 space-y-1">
              <p className="font-semibold text-foreground">3. Demonstrate</p>
              <p className="text-sm text-muted">
                Back up every experience with your personal contribution and verifiable links or
                files.
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Two Modules */}
        <div className="grid gap-6 md:grid-cols-2">
          <Card>
            <CardHeader>
              <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-lg bg-primary-soft text-primary">
                <FileSearch className="h-5 w-5" />
              </div>
              <CardTitle>Module 1: Resume Knowledge Check</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted space-y-2">
              <p>
                Upload a PDF or DOCX resume. Deterministic pattern matching and a curated skills
                dictionary identify your claimed skills and sections.
              </p>
              <p>
                PrepPulse then builds targeted quizzes from a reviewed question bank and self-rated
                project prompts so you can spot weak areas before interviews.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-lg bg-success-soft text-success">
                <FolderCheck className="h-5 w-5" />
              </div>
              <CardTitle>Module 2: Experience &amp; Evidence</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted space-y-2">
              <p>
                Log projects, internships, hackathons, certifications, and activities with your
                first-person contribution and skills used.
              </p>
              <p>
                Attach GitHub repositories, live demos, or private PDF/image files to build a
                structured, evidence-backed student profile.
              </p>
            </CardContent>
          </Card>
        </div>

        {/* How scores work */}
        <Card>
          <CardHeader>
            <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-lg bg-warning-soft text-warning">
              <Calculator className="h-5 w-5" />
            </div>
            <CardTitle>How the scores work</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-muted">
            <p>
              PrepPulse uses transparent, deterministic formulas—no black-box AI or hidden
              heuristics:
            </p>
            <ul className="space-y-2">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                <span>
                  <strong className="text-foreground">Evidence strength</strong> is classified
                  directly from your attached proof: None, Self-described (contribution only),
                  Evidenced (link or file), or Strong (both a link and a file).
                </span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                <span>
                  <strong className="text-foreground">Skill confidence</strong> is calculated from
                  your recent quiz accuracy and self-rated project explanations.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                <span>
                  <strong className="text-foreground">Readiness score</strong> combines quiz
                  confidence, resume claims backed by evidence, and skills linked to logged
                  experiences, with every component shown openly.
                </span>
              </li>
            </ul>
          </CardContent>
        </Card>

        <div className="flex flex-wrap gap-3">
          <Link href={session?.user ? "/dashboard" : "/signup"}>
            <Button size="lg" className="min-h-[44px]">
              {session?.user ? "Back to Dashboard" : "Get started"}
            </Button>
          </Link>
          <Link href="/contact">
            <Button variant="outline" size="lg" className="min-h-[44px]">
              Contact the team
            </Button>
          </Link>
        </div>
      </div>
    </AdaptiveLayout>
  );
}
