"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, CheckCircle2, History, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import type { QuizDifficultyFilter, QuizScopeType } from "@/lib/quiz";

export interface UserSkillOption {
  skillId: string;
  name: string;
  covered: boolean;
}

export interface ProjectOption {
  id: string;
  title: string;
  kind: "PROJECT" | "INTERNSHIP";
  source: "resume" | "experience";
}

export interface AttemptHistoryItem {
  attemptId: string;
  quizId: string;
  date: string;
  scopeType: string;
  difficulty: string;
  score: number | null;
  questionCount: number;
}

interface CheckSetupClientProps {
  userSkills: UserSkillOption[];
  projects: ProjectOption[];
  history: AttemptHistoryItem[];
  initialSkillId?: string | null;
}

export function CheckSetupClient({
  userSkills,
  projects,
  history,
  initialSkillId = null,
}: CheckSetupClientProps) {
  const router = useRouter();
  const [scopeType, setScopeType] = React.useState<QuizScopeType>(
    initialSkillId ? "SKILL" : "RESUME"
  );
  const [selectedSkillId, setSelectedSkillId] = React.useState<string>(
    initialSkillId ?? userSkills.find((s) => s.covered)?.skillId ?? ""
  );
  const [selectedProjectId, setSelectedProjectId] = React.useState<string>(
    projects[0]?.id ?? ""
  );
  const [difficulty, setDifficulty] = React.useState<QuizDifficultyFilter>("MIXED");
  const [count, setCount] = React.useState<5 | 10 | 15>(10);
  const [starting, setStarting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const coveredSkills = userSkills.filter((s) => s.covered);
  const uncoveredSkills = userSkills.filter((s) => !s.covered);

  const handleStartQuiz = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const scopeId =
      scopeType === "SKILL"
        ? selectedSkillId
        : scopeType === "PROJECT"
          ? selectedProjectId
          : null;

    setStarting(true);
    try {
      const res = await fetch("/api/quizzes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          scopeType,
          scopeId,
          difficulty,
          count,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not start quiz.");
        setStarting(false);
        return;
      }

      router.push(`/check/${data.quiz.id}`);
    } catch {
      setError("Network error while starting quiz.");
      setStarting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 border-b border-border pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Knowledge Check
          </h1>
          <p className="mt-1 text-sm text-muted">
            Quiz yourself on the skills, projects, and internships you actually claim.
          </p>
        </div>
        <Link href="/resume">
          <Button variant="outline">Manage Resume Skills</Button>
        </Link>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Quiz Setup Form */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Start a Knowledge Check</CardTitle>
            <CardDescription>
              Questions are drawn deterministically from your confirmed skills and projects.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {userSkills.length === 0 && projects.length === 0 ? (
              <div className="rounded-xl border border-border bg-surface-muted/40 p-6 text-center space-y-3">
                <p className="text-sm text-muted">
                  You have no claimed skills or projects yet. Upload your resume or log an
                  experience first.
                </p>
                <div className="flex flex-wrap justify-center gap-2">
                  <Link href="/resume">
                    <Button size="sm">Upload resume</Button>
                  </Link>
                  <Link href="/experiences">
                    <Button variant="outline" size="sm">
                      Add experience
                    </Button>
                  </Link>
                </div>
              </div>
            ) : (
              <form onSubmit={handleStartQuiz} className="space-y-5">
                {error && (
                  <div
                    role="alert"
                    className="rounded-lg border border-danger/30 bg-danger-soft px-3 py-2 text-sm text-danger"
                  >
                    {error}
                  </div>
                )}

                {/* Scope */}
                <div className="space-y-2">
                  <Label>1. Scope</Label>
                  <div className="grid gap-2 sm:grid-cols-3">
                    {(
                      [
                        { id: "RESUME", label: "Whole resume" },
                        { id: "SKILL", label: "One skill" },
                        { id: "PROJECT", label: "One project" },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setScopeType(opt.id)}
                        className={cn(
                          "min-h-[44px] rounded-xl border px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
                          scopeType === opt.id
                            ? "border-primary bg-primary-soft text-primary"
                            : "border-border bg-surface text-foreground hover:bg-surface-muted"
                        )}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {scopeType === "SKILL" && (
                  <div className="space-y-1.5">
                    <Label htmlFor="skill-select">Choose skill</Label>
                    <select
                      id="skill-select"
                      value={selectedSkillId}
                      onChange={(e) => setSelectedSkillId(e.target.value)}
                      className="flex h-11 w-full rounded-lg border border-border bg-surface px-3 py-2 text-base text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                    >
                      {userSkills.map((sk) => (
                        <option key={sk.skillId} value={sk.skillId} disabled={!sk.covered}>
                          {sk.name} {!sk.covered ? "(Not covered yet)" : ""}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {scopeType === "PROJECT" && (
                  <div className="space-y-1.5">
                    <Label htmlFor="project-select">Choose project or internship</Label>
                    {projects.length === 0 ? (
                      <p className="text-sm text-muted">
                        No projects or internships found yet. Add one on{" "}
                        <Link href="/resume" className="text-primary underline">
                          Resume
                        </Link>{" "}
                        or{" "}
                        <Link href="/experiences" className="text-primary underline">
                          Experiences
                        </Link>
                        .
                      </p>
                    ) : (
                      <select
                        id="project-select"
                        value={selectedProjectId}
                        onChange={(e) => setSelectedProjectId(e.target.value)}
                        className="flex h-11 w-full rounded-lg border border-border bg-surface px-3 py-2 text-base text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                      >
                        {projects.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.title} ({p.kind})
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                )}

                {/* Difficulty */}
                <div className="space-y-2">
                  <Label>2. Difficulty</Label>
                  <div className="grid gap-2 sm:grid-cols-3">
                    {(
                      [
                        { id: "BASIC", label: "Basic" },
                        { id: "INTERMEDIATE", label: "Intermediate" },
                        { id: "MIXED", label: "Mixed" },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setDifficulty(opt.id)}
                        className={cn(
                          "min-h-[44px] rounded-xl border px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
                          difficulty === opt.id
                            ? "border-primary bg-primary-soft text-primary"
                            : "border-border bg-surface text-foreground hover:bg-surface-muted"
                        )}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Question count */}
                <div className="space-y-2">
                  <Label>3. Number of questions</Label>
                  <div className="grid grid-cols-3 gap-2">
                    {([5, 10, 15] as const).map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setCount(n)}
                        className={cn(
                          "min-h-[44px] rounded-xl border px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
                          count === n
                            ? "border-primary bg-primary-soft text-primary"
                            : "border-border bg-surface text-foreground hover:bg-surface-muted"
                        )}
                      >
                        {n} questions
                      </button>
                    ))}
                  </div>
                </div>

                <Button
                  type="submit"
                  size="lg"
                  disabled={
                    starting ||
                    (scopeType === "PROJECT" && projects.length === 0) ||
                    (scopeType !== "PROJECT" && coveredSkills.length === 0)
                  }
                  className="min-h-[44px] w-full gap-2"
                >
                  <Play className="h-4 w-4" />
                  {starting ? "Building quiz..." : "Start quiz"}
                </Button>
              </form>
            )}
          </CardContent>
        </Card>

        {/* Skill Bank Coverage */}
        <Card>
          <CardHeader>
            <CardTitle>Your Question Coverage</CardTitle>
            <CardDescription>
              {coveredSkills.length} covered · {uncoveredSkills.length} not covered yet
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {coveredSkills.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                  Ready to quiz
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {coveredSkills.map((sk) => (
                    <Badge key={sk.skillId} variant="success" className="gap-1">
                      <CheckCircle2 className="h-3 w-3" />
                      {sk.name}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            {uncoveredSkills.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                  Not covered yet
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {uncoveredSkills.map((sk) => (
                    <Badge key={sk.skillId} variant="neutral">
                      {sk.name} · Not covered yet
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            {userSkills.length === 0 && (
              <p className="text-sm text-muted">
                No skills on your profile yet. Upload a resume or log experiences first.
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Attempt History */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <History className="h-5 w-5 text-primary" />
            Attempt History
          </CardTitle>
          <CardDescription>Your past Knowledge Check attempts</CardDescription>
        </CardHeader>
        <CardContent>
          {history.length === 0 ? (
            <p className="text-sm text-muted">
              No quiz attempts yet. Start your first Knowledge Check above!
            </p>
          ) : (
            <div className="space-y-2">
              {history.map((item) => {
                const scoreVal = item.score ?? 0;
                const badgeVariant =
                  scoreVal >= 70 ? "success" : scoreVal >= 40 ? "warning" : "danger";
                return (
                  <div
                    key={item.attemptId}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface-muted/30 px-4 py-3 text-sm"
                  >
                    <div className="space-y-0.5">
                      <p className="font-medium text-foreground">
                        {item.scopeType} · {item.difficulty} ({item.questionCount} questions)
                      </p>
                      <p className="text-xs text-muted">
                        {new Date(item.date).toLocaleString("en-US", {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                          hour: "numeric",
                          minute: "2-digit",
                        })}
                      </p>
                    </div>

                    <div className="flex items-center gap-3">
                      <Badge variant={badgeVariant}>{Math.round(scoreVal)}%</Badge>
                      <Link href={`/check/${item.quizId}/result`}>
                        <Button variant="outline" size="sm" className="gap-1">
                          View results
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Button>
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
