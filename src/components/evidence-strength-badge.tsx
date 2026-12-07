"use client";

import * as React from "react";
import { Info, Star } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  calculateEvidenceStrength,
  type EvidenceKindType,
} from "@/lib/scoring/evidence-strength";

interface EvidenceStrengthBadgeProps {
  contribution: string | null | undefined;
  evidenceItems: ReadonlyArray<{ kind: EvidenceKindType }>;
}

export function EvidenceStrengthBadge({
  contribution,
  evidenceItems,
}: EvidenceStrengthBadgeProps) {
  const result = calculateEvidenceStrength(contribution, evidenceItems);
  const [open, setOpen] = React.useState(false);

  return (
    <div className="relative inline-flex items-center gap-1">
      <Badge variant={result.variant} title={result.rule}>
        {result.hasStar && <Star className="h-3 w-3 fill-current" aria-hidden="true" />}
        <span>{result.label}</span>
      </Badge>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => setOpen(false)}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        className="rounded-full p-0.5 text-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        aria-label={`Evidence rule: ${result.rule}`}
      >
        <Info className="h-3.5 w-3.5" />
      </button>

      {open && (
        <div
          role="tooltip"
          className="absolute bottom-full right-0 z-30 mb-2 w-64 rounded-lg border border-border bg-surface p-2.5 text-xs text-foreground shadow-md"
        >
          <p className="font-medium">{result.label}</p>
          <p className="mt-0.5 text-muted">{result.rule}</p>
        </div>
      )}
    </div>
  );
}
