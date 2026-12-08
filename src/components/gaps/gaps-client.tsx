"use client";

import * as React from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { BookOpen, Calendar, RotateCcw, TrendingDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { UserAnalyticsData } from "@/lib/scoring/user-analytics";

const GapsCharts = dynamic(
  () => import("./gaps-charts").then((mod) => mod.GapsCharts),
  {
    ssr: false,
    loading: () => (
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="h-80 animate-pulse rounded-xl border border-border bg-surface-muted" />
        <div className="h-80 animate-pulse rounded-xl border border-border bg-surface-muted" />
      </div>
    ),
  }
);

export function GapsClient({ data }: { data: UserAnalyticsData }) {
  const router = useRouter();
  const [startingId, setStartingId] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  const testedSkills = data.skills.filter((s) => s.attemptedCount > 0);
  const weakSkills = data.weakSkills;

  const startRetryQuiz = async (
    key: string,
    payload: {
      scopeType: "SKILL" | "RESUME";
      scopeId?: string;
      skillIds?: string[];
    }
  ) => {
    setError(null);
    setStartingId(key);
    try {
      const res = await fetch("/api/quizzes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...payload,
          difficulty: "MIXED",
          count: 5,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Could not start retry quiz.");
        setStartingId(null);
        return;
      }
      router.push(`/check/${json.quiz.id}`);
    } catch {
      setError("Network error while starting retry quiz.");
      setStartingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 border-b border-border pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Gap Analysis</h1>
          <p className="mt-1 text-sm text-muted">
            Spot weak areas, review missed explanations, and schedule your next retests.
          </p>
        </div>

        {weakSkills.length > 0 && (
          <Button
            type="button"
            onClick={() =>
              startRetryQuiz("all-weak", {
                scopeType: "RESUME",
                skillIds: weakSkills.map((s) => s.skillId),
              })
            }
            disabled={startingId !== null}
            className="min-h-[44px] gap-2"
          >
            <RotateCcw className="h-4 w-4" />
            {startingId === "all-weak" ? "Starting..." : "Retry all weak areas"}
          </Button>
        )}
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-danger/30 bg-danger-soft px-4 py-3 text-sm text-danger"
        >
          {error}
        </div>
      )}

      {testedSkills.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12 text-center space-y-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-surface-muted text-muted">
              <TrendingDown className="h-6 w-6" />
            </div>
            <div className="space-y-1">
              <h2 className="text-lg font-semibold text-foreground">
                No quiz data yet
              </h2>
              <p className="max-w-md text-sm text-muted">
                Take your first Knowledge Check to see per-skill confidence, weak areas, and
                revision explanations.
              </p>
            </div>
            <Link href="/check">
              <Button>Start Knowledge Check</Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <>
          <GapsCharts testedSkills={testedSkills} attemptTrend={data.attemptTrend} />

          {/* Ranked Weak Skills */}
          <Card>
            <CardHeader>
              <CardTitle>Skills to Improve ({weakSkills.length})</CardTitle>
              <CardDescription>
                Skills below 70% confidence, ranked weakest first with suggested retest dates
              </CardDescription>
            </CardHeader>
            <CardContent>
              {weakSkills.length === 0 ? (
                <p className="text-sm text-success font-medium">
                  All tested skills are Strong (70%+). Keep practicing periodically!
                </p>
              ) : (
                <div className="space-y-3">
                  {weakSkills.map((sk) => {
                    const variant =
                      sk.confidenceLabel === "Weak" ? "danger" : "warning";
                    return (
                      <div
                        key={sk.skillId}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface-muted/30 p-4 text-sm"
                      >
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-semibold text-foreground">
                              {sk.skillName}
                            </span>
                            <Badge variant={variant}>
                              {sk.confidenceLabel} · {sk.confidence}%
                            </Badge>
                          </div>
                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
                            <span>{sk.attemptedCount} questions attempted</span>
                            {sk.retestDate && (
                              <span className="inline-flex items-center gap-1">
                                <Calendar className="h-3.5 w-3.5" />
                                Retest by{" "}
                                {new Date(sk.retestDate).toLocaleDateString("en-US", {
                                  month: "short",
                                  day: "numeric",
                                })}
                              </span>
                            )}
                          </div>
                        </div>

                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            startRetryQuiz(sk.skillId, {
                              scopeType: "SKILL",
                              scopeId: sk.skillId,
                            })
                          }
                          disabled={startingId !== null}
                          className="min-h-[40px] gap-1.5"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          {startingId === sk.skillId
                            ? "Starting..."
                            : "Retry this skill"}
                        </Button>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Revision Help (Stored Explanations Only) */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BookOpen className="h-5 w-5 text-primary" />
                Revision Notes from Missed Questions
              </CardTitle>
              <CardDescription>
                Stored explanations for questions you missed, grouped by skill
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {data.missedBySkill.length === 0 ? (
                <p className="text-sm text-muted">
                  No missed questions recorded yet.
                </p>
              ) : (
                data.missedBySkill.map((group) => (
                  <div key={group.skillName} className="space-y-2">
                    <h3 className="text-sm font-semibold text-foreground">
                      {group.skillName} ({group.items.length})
                    </h3>
                    <div className="space-y-2">
                      {group.items.map((item) => (
                        <div
                          key={item.questionId}
                          className="rounded-lg border border-border bg-surface-muted/40 p-3 text-sm space-y-1"
                        >
                          <p className="font-medium text-foreground">{item.prompt}</p>
                          <p className="text-xs text-muted">{item.explanation}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
