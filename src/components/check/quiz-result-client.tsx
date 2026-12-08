"use client";

import * as React from "react";
import Link from "next/link";
import confetti from "canvas-confetti";
import { CheckCircle2, Flag, RotateCcw, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export interface ResultQuestionItem {
  id: string;
  format: "MCQ" | "SELF_RATED";
  skillName: string;
  skillId: string | null;
  prompt: string;
  options: string[] | null;
  correctIndex: number | null;
  explanation: string | null;
  userAnswerIndex: number | null;
  selfRating: number | null;
  isCorrect: boolean;
  flagged: boolean;
}

export interface PerSkillSummary {
  skillName: string;
  skillId: string | null;
  percent: number;
  correctPoints: number;
  total: number;
}

interface QuizResultClientProps {
  quizId: string;
  score: number;
  perSkill: PerSkillSummary[];
  questions: ResultQuestionItem[];
}

export function QuizResultClient({
  quizId,
  score,
  perSkill,
  questions,
}: QuizResultClientProps) {
  const [flaggedIds, setFlaggedIds] = React.useState<Set<string>>(
    () => new Set(questions.filter((q) => q.flagged).map((q) => q.id))
  );
  const [flaggingId, setFlaggingId] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (score < 70) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    void confetti({
      particleCount: 70,
      spread: 65,
      origin: { y: 0.6 },
    });
  }, [score]);

  const handleFlag = async (questionId: string) => {
    setFlaggingId(questionId);
    try {
      const res = await fetch(`/api/questions/${questionId}/flag`, { method: "POST" });
      if (res.ok) {
        setFlaggedIds((prev) => new Set(prev).add(questionId));
      }
    } finally {
      setFlaggingId(null);
    }
  };

  const weakestSkill = [...perSkill].sort((a, b) => a.percent - b.percent)[0];
  const roundedScore = Math.round(score);
  const circumference = 2 * Math.PI * 44;
  const strokeDashoffset = circumference - (roundedScore / 100) * circumference;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Knowledge Check Results
          </h1>
          <p className="mt-1 text-sm text-muted">
            Review every question, explanation, and your per-skill breakdown.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {weakestSkill?.skillId && (
            <Link href={`/check?skillId=${weakestSkill.skillId}`}>
              <Button variant="outline" className="gap-1.5">
                <RotateCcw className="h-4 w-4" />
                Retry weak skills ({weakestSkill.skillName})
              </Button>
            </Link>
          )}
          <Link href={`/check/${quizId}`}>
            <Button variant="outline">Retake quiz</Button>
          </Link>
          <Link href="/check">
            <Button>New quiz</Button>
          </Link>
        </div>
      </div>

      {/* Score Ring + Per-Skill Breakdown */}
      <div className="grid gap-6 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Total Score</CardTitle>
            <CardDescription>
              {roundedScore >= 70
                ? "Strong grasp of these claims!"
                : roundedScore >= 40
                  ? "Developing—review the explanations below."
                  : "Weak—practice these concepts and retry."}
            </CardDescription>
          </CardHeader>
          <CardContent className="flex items-center justify-center py-4">
            <div className="relative flex h-32 w-32 items-center justify-center">
              <svg className="h-32 w-32 -rotate-90" viewBox="0 0 100 100">
                <circle
                  cx="50"
                  cy="50"
                  r="44"
                  stroke="currentColor"
                  strokeWidth="10"
                  fill="none"
                  className="text-surface-muted"
                />
                <circle
                  cx="50"
                  cy="50"
                  r="44"
                  stroke="currentColor"
                  strokeWidth="10"
                  fill="none"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  className={
                    roundedScore >= 70
                      ? "text-success"
                      : roundedScore >= 40
                        ? "text-warning"
                        : "text-danger"
                  }
                />
              </svg>
              <span className="absolute text-2xl font-bold text-foreground">
                {roundedScore}%
              </span>
            </div>
          </CardContent>
        </Card>

        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle>Per-Skill Breakdown</CardTitle>
            <CardDescription>Accuracy across the skills tested in this attempt</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {perSkill.map((sk) => (
              <div key={sk.skillName} className="space-y-1">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium text-foreground">{sk.skillName}</span>
                  <span className="text-xs text-muted">
                    {sk.correctPoints}/{sk.total} ({Math.round(sk.percent)}%)
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-surface-muted">
                  <div
                    className={cn(
                      "h-full transition-all",
                      sk.percent >= 70
                        ? "bg-success"
                        : sk.percent >= 40
                          ? "bg-warning"
                          : "bg-danger"
                    )}
                    style={{ width: `${Math.round(sk.percent)}%` }}
                  />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Question-by-Question Review */}
      <div className="space-y-4">
        <h2 className="text-lg font-semibold text-foreground">Question Review</h2>

        {questions.map((q, idx) => {
          const isFlagged = flaggedIds.has(q.id);
          return (
            <Card key={q.id}>
              <CardHeader className="pb-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="default">{q.skillName}</Badge>
                      <Badge variant={q.isCorrect ? "success" : "danger"}>
                        {q.format === "MCQ"
                          ? q.isCorrect
                            ? "Correct"
                            : "Incorrect"
                          : `Self-rated: ${q.selfRating ?? 0} pt`}
                      </Badge>
                    </div>
                    <CardTitle className="text-base">
                      Q{idx + 1}. {q.prompt}
                    </CardTitle>
                  </div>

                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => handleFlag(q.id)}
                    disabled={isFlagged || flaggingId === q.id}
                    className="gap-1 text-xs text-muted hover:text-danger"
                  >
                    <Flag className="h-3.5 w-3.5" />
                    {isFlagged ? "Reported" : "Report a bad question"}
                  </Button>
                </div>
              </CardHeader>

              <CardContent className="space-y-3 text-sm">
                {q.format === "MCQ" && q.options && (
                  <div className="space-y-1.5">
                    {q.options.map((opt, optIdx) => {
                      const isCorrectOpt = optIdx === q.correctIndex;
                      const isUserChoice = optIdx === q.userAnswerIndex;
                      return (
                        <div
                          key={`${q.id}-${optIdx}`}
                          className={cn(
                            "flex items-center justify-between gap-2 rounded-lg border px-3 py-2",
                            isCorrectOpt && "border-success bg-success-soft/60 font-medium",
                            isUserChoice &&
                              !isCorrectOpt &&
                              "border-danger bg-danger-soft/60",
                            !isCorrectOpt && !isUserChoice && "border-border bg-surface"
                          )}
                        >
                          <span>{opt}</span>
                          {isCorrectOpt && (
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-success" />
                          )}
                          {isUserChoice && !isCorrectOpt && (
                            <XCircle className="h-4 w-4 shrink-0 text-danger" />
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                {q.explanation && (
                  <div className="rounded-lg bg-surface-muted p-3 text-xs text-muted">
                    <span className="font-semibold text-foreground">Explanation: </span>
                    {q.explanation}
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
