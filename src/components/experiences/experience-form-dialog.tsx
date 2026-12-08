"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  EXPERIENCE_TYPES,
  EXPERIENCE_TYPE_LABELS,
  experienceInputSchema,
  type ExperienceTypeValue,
} from "@/lib/validators/experience";
import { SkillSelector } from "./skill-selector";
import type { ExperienceItem, SkillItem } from "./types";

export interface ExperiencePrefill {
  type: ExperienceTypeValue;
  title: string;
  description: string;
  skills: SkillItem[];
}

interface ExperienceFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialExperience: ExperienceItem | null;
  prefill?: ExperiencePrefill | null;
  onSaved: (experience: ExperienceItem, isEdit: boolean) => void;
}

function toDateInput(iso: string | null): string {
  if (!iso) return "";
  return iso.slice(0, 10);
}

export function ExperienceFormDialog({
  open,
  onOpenChange,
  initialExperience,
  prefill,
  onSaved,
}: ExperienceFormDialogProps) {
  const isEdit = Boolean(initialExperience);

  const [type, setType] = React.useState<ExperienceTypeValue>(
    () => initialExperience?.type ?? prefill?.type ?? "PROJECT"
  );
  const [title, setTitle] = React.useState(
    () => initialExperience?.title ?? prefill?.title ?? ""
  );
  const [organisation, setOrganisation] = React.useState(
    () => initialExperience?.organisation ?? ""
  );
  const [startDate, setStartDate] = React.useState(() =>
    toDateInput(initialExperience?.startDate ?? null)
  );
  const [endDate, setEndDate] = React.useState(() =>
    toDateInput(initialExperience?.endDate ?? null)
  );
  const [description, setDescription] = React.useState(
    () => initialExperience?.description ?? prefill?.description ?? ""
  );
  const [contribution, setContribution] = React.useState(
    () => initialExperience?.contribution ?? ""
  );
  const [outcome, setOutcome] = React.useState(() => initialExperience?.outcome ?? "");
  const [selectedSkills, setSelectedSkills] = React.useState<SkillItem[]>(
    () => initialExperience?.experienceSkills.map((es) => es.skill) ?? prefill?.skills ?? []
  );
  const [error, setError] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const payload = {
      type,
      title,
      organisation,
      startDate,
      endDate,
      description,
      contribution,
      outcome,
      skillIds: selectedSkills.map((s) => s.id),
    };

    const parsed = experienceInputSchema.safeParse(payload);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Please check the form fields.");
      return;
    }

    setSaving(true);
    try {
      const endpoint = initialExperience
        ? `/api/experiences/${initialExperience.id}`
        : "/api/experiences";
      const method = initialExperience ? "PATCH" : "POST";

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not save experience.");
        return;
      }

      onSaved(data.experience, isEdit);
      onOpenChange(false);
    } catch {
      setError("Network error while saving experience.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      className="max-w-2xl max-h-[90vh] overflow-y-auto"
    >
      <DialogHeader>
        <DialogTitle>{isEdit ? "Edit experience" : "Add experience"}</DialogTitle>
        <DialogDescription>
          Document what you built or contributed in first person, and tag the skills you used.
        </DialogDescription>
      </DialogHeader>

      <form onSubmit={handleSubmit} className="mt-4 space-y-4">
        {error && (
          <div
            role="alert"
            className="rounded-lg border border-danger/30 bg-danger-soft px-3 py-2 text-sm text-danger"
          >
            {error}
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="exp-type">Type</Label>
            <select
              id="exp-type"
              value={type}
              onChange={(e) => setType(e.target.value as ExperienceTypeValue)}
              className="flex h-10 w-full rounded-lg border border-border bg-surface px-3 py-2 text-base text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              {EXPERIENCE_TYPES.map((t) => (
                <option key={t} value={t}>
                  {EXPERIENCE_TYPE_LABELS[t]}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="exp-org">Organisation (optional)</Label>
            <Input
              id="exp-org"
              value={organisation}
              onChange={(e) => setOrganisation(e.target.value)}
              placeholder="College, company, or event"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="exp-title">Title</Label>
          <Input
            id="exp-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Campus Event Platform, Backend Intern"
            required
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="exp-start">Start date (optional)</Label>
            <Input
              id="exp-start"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="exp-end">End date (optional)</Label>
            <Input
              id="exp-end"
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="exp-description">Short description</Label>
          <textarea
            id="exp-description"
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="What was the project, internship, or activity about?"
            required
            className="flex w-full rounded-lg border border-border bg-surface px-3 py-2 text-base text-foreground placeholder:text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          />
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <Label htmlFor="exp-contribution">My contribution (first person, min 30 chars)</Label>
            <span className="text-xs text-muted">{contribution.trim().length} / 30+</span>
          </div>
          <textarea
            id="exp-contribution"
            rows={3}
            value={contribution}
            onChange={(e) => setContribution(e.target.value)}
            placeholder="I designed the database schema, built the REST APIs, and wrote unit tests..."
            required
            className="flex w-full rounded-lg border border-border bg-surface px-3 py-2 text-base text-foreground placeholder:text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="exp-outcome">Outcome or impact (optional)</Label>
          <textarea
            id="exp-outcome"
            rows={2}
            value={outcome}
            onChange={(e) => setOutcome(e.target.value)}
            placeholder="e.g. Reduced query latency by 40%, used by 200+ students..."
            className="flex w-full rounded-lg border border-border bg-surface px-3 py-2 text-base text-foreground placeholder:text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          />
        </div>

        <div className="space-y-1.5">
          <Label>Skills used</Label>
          <SkillSelector selectedSkills={selectedSkills} onChange={setSelectedSkills} />
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={saving}
          >
            Cancel
          </Button>
          <Button type="submit" disabled={saving}>
            {saving ? "Saving..." : isEdit ? "Save changes" : "Add experience"}
          </Button>
        </DialogFooter>
      </form>
    </Dialog>
  );
}
