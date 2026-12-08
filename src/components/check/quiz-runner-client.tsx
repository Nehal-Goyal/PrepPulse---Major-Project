"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, CheckCircle2, ClipboardList } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export interface RunnerQuestion {
  id: string;
  format: "MCQ" | "SELF_RATED";
  prompt: string;
  options: string[] | null;
  sourceLabel: string;
}

interface QuizRunnerClientProps {
  quizId: string;
  questions: RunnerQuestion[];
}

type SavedAnswers = Record<
  string,
  { answerIndex?: number; selfRating?: 0 | 0.5 | 1 }
>;

export function QuizRunnerClient({ quizId, questions }: QuizRunnerClientProps) {
  const router = useRouter();
  const storageKey = `preppulse-quiz-draft-${quizId}`;

  const [currentIndex, setCurrentIndex] = React.useState(0);
  const [reviewMode, setReviewMode] = React.useState(false);
  const [answers, setAnswers] = React.useState<SavedAnswers>(() => {
    if (typeof window === "undefined") return {};
    try {
      const raw = window.localStorage.getItem(storageKey);
      return raw ? (JSON.parse(raw) as SavedAnswers) : {};
    } catch {
      return {};
    }
  });
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(answers));
    } catch {
      // Ignore storage quota errors
    }
  }, [answers, storageKey]);

  const currentQuestion = questions[currentIndex];
  const answeredCount = questions.filter((q) => {
    const a = answers[q.id];
    return a && (a.answerIndex !== undefined || a.selfRating !== undefined);
  }).length;

  const selectMcq = React.useCallback((questionId: string, optionIndex: number) => {
    setAnswers((prev) => ({
      ...prev,
      [questionId]: { answerIndex: optionIndex },
    }));
  }, []);

  const selectSelfRating = React.useCallback((questionId: string, rating: 0 | 0.5 | 1) => {
    setAnswers((prev) => ({
      ...prev,
      [questionId]: { selfRating: rating },
    }));
  }, []);

  // Keyboard shortcuts: 1-4 for options, Enter for Next / Review
  React.useEffect(() => {
    if (reviewMode || !currentQuestion) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }

      if (currentQuestion.format === "MCQ" && currentQuestion.options) {
        if (["1", "2", "3", "4"].includes(e.key)) {
          const idx = Number(e.key) - 1;
          if (idx < currentQuestion.options.length) {
            selectMcq(currentQuestion.id, idx);
          }
        }
      } else if (currentQuestion.format === "SELF_RATED") {
        if (e.key === "1") selectSelfRating(currentQuestion.id, 1);
        if (e.key === "2") selectSelfRating(currentQuestion.id, 0.5);
        if (e.key === "3") selectSelfRating(currentQuestion.id, 0);
      }

      if (e.key === "Enter") {
        e.preventDefault();
        if (currentIndex < questions.length - 1) {
          setCurrentIndex((prev) => prev + 1);
        } else {
          setReviewMode(true);
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    currentQuestion,
    currentIndex,
    questions.length,
    reviewMode,
    selectMcq,
    selectSelfRating,
  ]);

  const handleSubmit = async () => {
    setError(null);
    setSubmitting(true);

    try {
      const payload = {
        answers: questions.map((q) => ({
          questionId: q.id,
          answerIndex: answers[q.id]?.answerIndex,
          selfRating: answers[q.id]?.selfRating,
        })),
      };

      const res = await fetch(`/api/quizzes/${quizId}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not submit quiz.");
        setSubmitting(false);
        return;
      }

      try {
        window.localStorage.removeItem(storageKey);
      } catch {
        // Ignore
      }

      router.push(`/check/${quizId}/result`);
    } catch {
      setError("Network error while submitting quiz.");
      setSubmitting(false);
    }
  };

  if (reviewMode) {
    return (
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Review Before Submit</h1>
            <p className="text-sm text-muted">
              {answeredCount} of {questions.length} questions answered
            </p>
          </div>
          <Button variant="outline" onClick={() => setReviewMode(false)}>
            Back to questions
          </Button>
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-lg border border-danger/30 bg-danger-soft px-4 py-3 text-sm text-danger"
          >
            {error}
          </div>
        )}

        <Card>
          <CardContent className="pt-6 space-y-2">
            {questions.map((q, idx) => {
              const a = answers[q.id];
              const isAnswered =
                a !== undefined &&
                (a.answerIndex !== undefined || a.selfRating !== undefined);
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => {
                    setCurrentIndex(idx);
                    setReviewMode(false);
                  }}
                  className="flex w-full items-center justify-between gap-3 rounded-xl border border-border bg-surface-muted/40 px-4 py-3 text-left text-sm hover:border-primary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <span className="truncate font-medium text-foreground">
                    Q{idx + 1}. {q.prompt}
                  </span>
                  <Badge variant={isAnswered ? "success" : "warning"}>
                    {isAnswered ? "Answered" : "Unanswered"}
                  </Badge>
                </button>
              );
            })}
          </CardContent>
        </Card>

        <div className="flex justify-end gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={() => setReviewMode(false)}
            disabled={submitting}
          >
            Keep editing
          </Button>
          <Button
            type="button"
            onClick={handleSubmit}
            disabled={submitting || answeredCount === 0}
            className="min-h-[44px] gap-2"
          >
            <CheckCircle2 className="h-4 w-4" />
            {submitting ? "Submitting..." : "Submit quiz"}
          </Button>
        </div>
      </div>
    );
  }

  const progressPct = Math.round(((currentIndex + 1) / questions.length) * 100);
  const currentAnswer = answers[currentQuestion.id];

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      {/* Progress Bar */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
          <span className="font-semibold text-foreground">
            Question {currentIndex + 1} of {questions.length}
          </span>
          <span className="text-muted">
            {answeredCount} answered · Shortcuts: 1–4 &amp; Enter
          </span>
        </div>
        <div className="h-2.5 w-full overflow-hidden rounded-full bg-surface-muted">
          <div
            className="h-full bg-primary transition-all duration-200"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {/* Question Card */}
      <Card>
        <CardHeader className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Badge variant="default">{currentQuestion.sourceLabel}</Badge>
            <Badge variant="neutral">
              {currentQuestion.format === "MCQ" ? "Multiple Choice" : "Self-Rated Explanation"}
            </Badge>
          </div>
          <CardTitle className="text-xl leading-snug">{currentQuestion.prompt}</CardTitle>
        </CardHeader>

        <CardContent className="space-y-3">
          {currentQuestion.format === "MCQ" && currentQuestion.options ? (
            <div className="space-y-2.5">
              {currentQuestion.options.map((opt, idx) => {
                const selected = currentAnswer?.answerIndex === idx;
                return (
                  <button
                    key={`${currentQuestion.id}-${idx}`}
                    type="button"
                    onClick={() => selectMcq(currentQuestion.id, idx)}
                    className={cn(
                      "flex min-h-[48px] w-full items-center gap-3 rounded-xl border px-4 py-3 text-left text-sm transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
                      selected
                        ? "border-primary bg-primary-soft font-medium text-foreground shadow-sm"
                        : "border-border bg-surface text-foreground hover:bg-surface-muted"
                    )}
                  >
                    <span
                      className={cn(
                        "flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border text-xs font-bold",
                        selected
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border bg-surface-muted text-muted"
                      )}
                    >
                      {idx + 1}
                    </span>
                    <span>{opt}</span>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-3 pt-2">
              {(
                [
                  {
                    rating: 1 as const,
                    title: "I can explain this",
                    sub: "1.0 pt",
                    activeClass: "border-success bg-success-soft text-success",
                  },
                  {
                    rating: 0.5 as const,
                    title: "Partly",
                    sub: "0.5 pt",
                    activeClass: "border-warning bg-warning-soft text-warning",
                  },
                  {
                    rating: 0 as const,
                    title: "Not yet",
                    sub: "0 pts",
                    activeClass: "border-danger bg-danger-soft text-danger",
                  },
                ] as const
              ).map((btn) => {
                const selected = currentAnswer?.selfRating === btn.rating;
                return (
                  <button
                    key={btn.title}
                    type="button"
                    onClick={() => selectSelfRating(currentQuestion.id, btn.rating)}
                    className={cn(
                      "flex min-h-[64px] flex-col items-center justify-center rounded-xl border p-3 text-center transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
                      selected
                        ? `${btn.activeClass} font-semibold shadow-sm`
                        : "border-border bg-surface text-foreground hover:bg-surface-muted"
                    )}
                  >
                    <span className="text-sm font-semibold">{btn.title}</span>
                    <span className="text-xs opacity-80">{btn.sub}</span>
                  </button>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button
          type="button"
          variant="outline"
          onClick={() => setCurrentIndex((prev) => Math.max(0, prev - 1))}
          disabled={currentIndex === 0}
          className="min-h-[44px] gap-1.5"
        >
          <ArrowLeft className="h-4 w-4" />
          Previous
        </Button>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => setReviewMode(true)}
            className="min-h-[44px] gap-1.5"
          >
            <ClipboardList className="h-4 w-4" />
            Review
          </Button>

          {currentIndex < questions.length - 1 ? (
            <Button
              type="button"
              onClick={() => setCurrentIndex((prev) => prev + 1)}
              className="min-h-[44px] gap-1.5"
            >
              Next
              <ArrowRight className="h-4 w-4" />
            </Button>
          ) : (
            <Button
              type="button"
              onClick={() => setReviewMode(true)}
              className="min-h-[44px] gap-1.5"
            >
              Review &amp; Submit
              <ArrowRight className="h-4 w-4" />
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
