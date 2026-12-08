"use client";

import * as React from "react";
import { CheckCircle2, FileText, FolderCheck, HelpCircle, XCircle } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

type PreviewTab = "claim" | "quiz" | "evidence";

const sampleQuestion = {
  prompt: "Why would you add a composite index on (userId, createdAt) in PostgreSQL?",
  options: [
    "To speed up queries filtering by userId and sorting by createdAt",
    "To encrypt the userId column automatically",
    "To prevent duplicate rows across all columns",
    "To convert JSON columns into relational tables",
  ],
  correctIndex: 0,
  explanation:
    "A composite B-tree index on (userId, createdAt) lets PostgreSQL locate a user's rows and read them in date order without a full sort.",
};

export function InteractiveLandingPreview() {
  const [tab, setTab] = React.useState<PreviewTab>("claim");
  const [selectedOption, setSelectedOption] = React.useState<number | null>(null);

  return (
    <Card className="p-6 shadow-md transition-shadow hover:shadow-lg">
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-4">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-muted">
              Interactive Preview
            </p>
            <p className="text-xl font-bold text-foreground">74% Interview Ready</p>
          </div>
          <Badge variant="success">Strong Evidence</Badge>
        </div>

        {/* Interactive Mode Switcher */}
        <div
          role="tablist"
          aria-label="Preview stages"
          className="grid grid-cols-3 gap-1.5 rounded-xl bg-surface-muted p-1"
        >
          {(
            [
              { id: "claim", label: "1. Claim", icon: FileText },
              { id: "quiz", label: "2. Quiz", icon: HelpCircle },
              { id: "evidence", label: "3. Proof", icon: FolderCheck },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(item.id)}
                className={cn(
                  "flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
                  active
                    ? "bg-surface text-primary shadow-sm"
                    : "text-muted hover:text-foreground"
                )}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {tab === "claim" && (
          <div className="space-y-2.5">
            <p className="text-xs text-muted">
              Extracted from a sample resume with section &amp; frequency:
            </p>
            <div className="flex items-center justify-between rounded-lg bg-surface-muted p-3 transition-colors hover:bg-primary-soft/60">
              <span className="text-sm font-medium">React &amp; TypeScript</span>
              <Badge variant="success">Strong · 85%</Badge>
            </div>
            <div className="flex items-center justify-between rounded-lg bg-surface-muted p-3 transition-colors hover:bg-warning-soft/60">
              <span className="text-sm font-medium">PostgreSQL &amp; Indexing</span>
              <Badge variant="warning">Developing · 58%</Badge>
            </div>
            <div className="flex items-center justify-between rounded-lg bg-surface-muted p-3 transition-colors hover:bg-danger-soft/60">
              <span className="text-sm font-medium">Docker &amp; CI/CD</span>
              <Badge variant="danger">Weak · 30%</Badge>
            </div>
          </div>
        )}

        {tab === "quiz" && (
          <div className="space-y-3">
            <p className="text-xs font-medium text-primary">
              Try a sample question (From your skill: PostgreSQL)
            </p>
            <p className="text-sm font-semibold text-foreground">{sampleQuestion.prompt}</p>
            <div className="space-y-1.5">
              {sampleQuestion.options.map((opt, idx) => {
                const chosen = selectedOption === idx;
                const isCorrect = idx === sampleQuestion.correctIndex;
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setSelectedOption(idx)}
                    className={cn(
                      "flex w-full items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left text-xs transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
                      selectedOption === null &&
                        "border-border bg-surface hover:border-primary/50 hover:bg-surface-muted",
                      selectedOption !== null &&
                        isCorrect &&
                        "border-success bg-success-soft text-foreground",
                      chosen &&
                        !isCorrect &&
                        "border-danger bg-danger-soft text-foreground",
                      selectedOption !== null &&
                        !chosen &&
                        !isCorrect &&
                        "border-border bg-surface opacity-60"
                    )}
                  >
                    <span>{opt}</span>
                    {selectedOption !== null && isCorrect && (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-success" />
                    )}
                    {chosen && !isCorrect && (
                      <XCircle className="h-4 w-4 shrink-0 text-danger" />
                    )}
                  </button>
                );
              })}
            </div>
            {selectedOption !== null && (
              <p className="rounded-lg bg-surface-muted p-2.5 text-xs text-muted">
                {sampleQuestion.explanation}
              </p>
            )}
          </div>
        )}

        {tab === "evidence" && (
          <div className="space-y-2.5">
            <div className="rounded-lg border border-border bg-surface-muted p-3 space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-foreground">
                  Campus Queue System
                </span>
                <Badge variant="success">Strong</Badge>
              </div>
              <p className="text-xs text-muted">
                “I designed the PostgreSQL schema and built conflict-free booking APIs.”
              </p>
              <div className="flex flex-wrap gap-1.5 pt-1">
                <Badge variant="neutral">GitHub Link</Badge>
                <Badge variant="neutral">Architecture PDF</Badge>
              </div>
            </div>
            <p className="text-xs text-muted">
              Combining a link + a private uploaded file upgrades evidence strength to{" "}
              <span className="font-semibold text-success">Strong</span>.
            </p>
          </div>
        )}

        <p className="text-xs text-muted">
          Transparent, rule-based scoring with zero black-box AI.
        </p>
      </div>
    </Card>
  );
}
