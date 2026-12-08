"use client";

import * as React from "react";
import { HelpCircle } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { ReadinessScoreResult } from "@/lib/scoring/confidence";

export function ReadinessRingCard({
  readiness,
}: {
  readiness: ReadinessScoreResult;
}) {
  const [open, setOpen] = React.useState(false);

  const score = readiness.score;
  const circumference = 2 * Math.PI * 44;
  const strokeDashoffset = circumference - (score / 100) * circumference;

  return (
    <>
      <Card>
        <CardHeader className="pb-2">
          <div className="flex items-start justify-between gap-2">
            <div>
              <CardTitle>Readiness Score</CardTitle>
              <CardDescription>Explainable 50 / 30 / 20 formula</CardDescription>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setOpen(true)}
              className="gap-1 text-xs text-primary"
            >
              <HelpCircle className="h-3.5 w-3.5" />
              How is this calculated?
            </Button>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          <div className="flex items-center justify-center py-2">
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
                    score >= 70
                      ? "text-success"
                      : score >= 40
                        ? "text-warning"
                        : "text-danger"
                  }
                />
              </svg>
              <span className="absolute text-2xl font-bold text-foreground">
                {score}%
              </span>
            </div>
          </div>

          <div className="space-y-2 text-xs">
            <div className="flex items-center justify-between rounded-lg bg-surface-muted px-3 py-2">
              <span className="text-muted">Quiz confidence (50%)</span>
              <span className="font-semibold text-foreground">
                {readiness.parts.confidencePoints} / 50
              </span>
            </div>
            <div className="flex items-center justify-between rounded-lg bg-surface-muted px-3 py-2">
              <span className="text-muted">Evidenced claims (30%)</span>
              <span className="font-semibold text-foreground">
                {readiness.parts.claimsPoints} / 30
              </span>
            </div>
            <div className="flex items-center justify-between rounded-lg bg-surface-muted px-3 py-2">
              <span className="text-muted">Skills with experience (20%)</span>
              <span className="font-semibold text-foreground">
                {readiness.parts.experiencePoints} / 20
              </span>
            </div>
          </div>
        </CardContent>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogHeader>
          <DialogTitle>How Readiness Score is Calculated</DialogTitle>
          <DialogDescription>
            Every point comes from transparent arithmetic—no black-box AI.
          </DialogDescription>
        </DialogHeader>
        <div className="mt-4 space-y-3 text-sm text-muted">
          <div className="rounded-lg bg-surface-muted p-3">
            <p className="font-semibold text-foreground">
              1. Average Skill Confidence (50% weight)
            </p>
            <p className="mt-0.5 text-xs">
              Your average quiz confidence across tested skills ({readiness.parts.averageSkillConfidence}%)
              × 0.50 = <strong>{readiness.parts.confidencePoints} pts</strong>.
            </p>
          </div>
          <div className="rounded-lg bg-surface-muted p-3">
            <p className="font-semibold text-foreground">
              2. Evidenced Resume Claims (30% weight)
            </p>
            <p className="mt-0.5 text-xs">
              Share of your resume claims backed by logged evidence ({readiness.parts.evidencedClaimsPct}%)
              × 0.30 = <strong>{readiness.parts.claimsPoints} pts</strong>.
            </p>
          </div>
          <div className="rounded-lg bg-surface-muted p-3">
            <p className="font-semibold text-foreground">
              3. Skills with Experience (20% weight)
            </p>
            <p className="mt-0.5 text-xs">
              Share of your tracked skills used in at least one experience ({readiness.parts.skillsWithExperiencePct}%)
              × 0.20 = <strong>{readiness.parts.experiencePoints} pts</strong>.
            </p>
          </div>
        </div>
        <DialogFooter>
          <Button type="button" onClick={() => setOpen(false)}>
            Got it
          </Button>
        </DialogFooter>
      </Dialog>
    </>
  );
}
