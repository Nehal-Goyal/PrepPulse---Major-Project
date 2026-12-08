"use client";

import * as React from "react";
import { Briefcase, Calendar, Building2, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { EvidenceStrengthBadge } from "@/components/evidence-strength-badge";
import {
  EXPERIENCE_TYPES,
  EXPERIENCE_TYPE_LABELS,
  type ExperienceTypeValue,
} from "@/lib/validators/experience";
import {
  ExperienceFormDialog,
  type ExperiencePrefill,
} from "./experience-form-dialog";
import { EvidenceSection } from "./evidence-section";
import type { EvidenceItem, ExperienceItem } from "./types";

interface ExperiencesClientProps {
  initialExperiences: ExperienceItem[];
  initialPrefill?: ExperiencePrefill | null;
}

function formatDateRange(start: string | null, end: string | null): string | null {
  if (!start && !end) return null;
  const fmt = (iso: string) =>
    new Date(iso).toLocaleDateString("en-US", { month: "short", year: "numeric" });
  if (start && end) return `${fmt(start)} – ${fmt(end)}`;
  if (start) return `${fmt(start)} – Present`;
  return fmt(end!);
}

export function ExperiencesClient({
  initialExperiences,
  initialPrefill = null,
}: ExperiencesClientProps) {
  const [experiences, setExperiences] = React.useState<ExperienceItem[]>(initialExperiences);
  const [typeFilter, setTypeFilter] = React.useState<"ALL" | ExperienceTypeValue>("ALL");
  const [searchQuery, setSearchQuery] = React.useState("");

  const [formOpen, setFormOpen] = React.useState(() => Boolean(initialPrefill));
  const [editingExp, setEditingExp] = React.useState<ExperienceItem | null>(null);
  const [activePrefill, setActivePrefill] = React.useState<ExperiencePrefill | null>(
    () => initialPrefill
  );

  const [deletingExp, setDeletingExp] = React.useState<ExperienceItem | null>(null);
  const [deleteLoading, setDeleteLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const filteredExperiences = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return experiences.filter((exp) => {
      if (typeFilter !== "ALL" && exp.type !== typeFilter) return false;
      if (q && !exp.title.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [experiences, typeFilter, searchQuery]);

  const handleOpenCreate = () => {
    setEditingExp(null);
    setActivePrefill(null);
    setFormOpen(true);
  };

  const handleOpenEdit = (exp: ExperienceItem) => {
    setEditingExp(exp);
    setActivePrefill(null);
    setFormOpen(true);
  };

  const handleSaved = (saved: ExperienceItem, isEdit: boolean) => {
    if (isEdit) {
      setExperiences((prev) => prev.map((item) => (item.id === saved.id ? saved : item)));
    } else {
      setExperiences((prev) => [saved, ...prev]);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingExp) return;
    setError(null);
    setDeleteLoading(true);
    try {
      const res = await fetch(`/api/experiences/${deletingExp.id}`, { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error || "Could not delete experience.");
        return;
      }
      setExperiences((prev) => prev.filter((e) => e.id !== deletingExp.id));
      setDeletingExp(null);
    } catch {
      setError("Network error while deleting experience.");
    } finally {
      setDeleteLoading(false);
    }
  };

  const handleEvidenceAdded = (experienceId: string, item: EvidenceItem) => {
    setExperiences((prev) =>
      prev.map((exp) =>
        exp.id === experienceId ? { ...exp, evidence: [item, ...exp.evidence] } : exp
      )
    );
  };

  const handleEvidenceDeleted = (experienceId: string, evidenceId: string) => {
    setExperiences((prev) =>
      prev.map((exp) =>
        exp.id === experienceId
          ? { ...exp, evidence: exp.evidence.filter((e) => e.id !== evidenceId) }
          : exp
      )
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 border-b border-border pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Experiences</h1>
          <p className="mt-1 text-sm text-muted">
            Log projects, internships, hackathons, and certifications with verifiable evidence.
          </p>
        </div>
        <Button onClick={handleOpenCreate} className="gap-2">
          <Plus className="h-4 w-4" />
          Add experience
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-muted" />
          <Input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search experiences by title..."
            className="pl-9"
            aria-label="Search experiences by title"
          />
        </div>

        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value as "ALL" | ExperienceTypeValue)}
          aria-label="Filter by experience type"
          className="flex h-10 rounded-lg border border-border bg-surface px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:w-48"
        >
          <option value="ALL">All types</option>
          {EXPERIENCE_TYPES.map((t) => (
            <option key={t} value={t}>
              {EXPERIENCE_TYPE_LABELS[t]}
            </option>
          ))}
        </select>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-danger/30 bg-danger-soft px-4 py-3 text-sm text-danger"
        >
          {error}
        </div>
      )}

      {/* Empty State */}
      {filteredExperiences.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12 text-center space-y-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-surface-muted text-muted">
              <Briefcase className="h-6 w-6" />
            </div>
            <div className="space-y-1">
              <h2 className="text-lg font-semibold text-foreground">
                {experiences.length === 0
                  ? "No experiences logged yet"
                  : "No matching experiences"}
              </h2>
              <p className="max-w-md text-sm text-muted">
                {experiences.length === 0
                  ? "Start by adding a project, internship, hackathon, or certification with your personal contribution and proof."
                  : "Try clearing your search or switching the type filter."}
              </p>
            </div>
            {experiences.length === 0 ? (
              <Button onClick={handleOpenCreate} className="gap-2">
                <Plus className="h-4 w-4" />
                Add your first experience
              </Button>
            ) : (
              <Button
                variant="outline"
                onClick={() => {
                  setSearchQuery("");
                  setTypeFilter("ALL");
                }}
              >
                Reset filters
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {filteredExperiences.map((exp) => {
            const dateRange = formatDateRange(exp.startDate, exp.endDate);
            return (
              <Card key={exp.id}>
                <CardHeader className="pb-3">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="neutral">{EXPERIENCE_TYPE_LABELS[exp.type]}</Badge>
                        <EvidenceStrengthBadge
                          contribution={exp.contribution}
                          evidenceItems={exp.evidence}
                        />
                      </div>
                      <CardTitle className="text-xl">{exp.title}</CardTitle>
                      {(exp.organisation || dateRange) && (
                        <CardDescription className="flex flex-wrap items-center gap-x-4 gap-y-1">
                          {exp.organisation && (
                            <span className="inline-flex items-center gap-1">
                              <Building2 className="h-3.5 w-3.5" />
                              {exp.organisation}
                            </span>
                          )}
                          {dateRange && (
                            <span className="inline-flex items-center gap-1">
                              <Calendar className="h-3.5 w-3.5" />
                              {dateRange}
                            </span>
                          )}
                        </CardDescription>
                      )}
                    </div>

                    <div className="flex items-center gap-2 self-start">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => handleOpenEdit(exp)}
                        className="gap-1.5"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Edit
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setDeletingExp(exp)}
                        className="gap-1.5 text-danger hover:bg-danger-soft hover:text-danger"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete
                      </Button>
                    </div>
                  </div>
                </CardHeader>

                <CardContent className="space-y-3">
                  <p className="text-sm text-foreground">{exp.description}</p>

                  <div className="rounded-lg bg-surface-muted p-3 space-y-1">
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                      My contribution
                    </p>
                    <p className="text-sm text-foreground">{exp.contribution}</p>
                  </div>

                  {exp.outcome && (
                    <div className="space-y-1">
                      <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                        Outcome / impact
                      </p>
                      <p className="text-sm text-muted">{exp.outcome}</p>
                    </div>
                  )}

                  {exp.experienceSkills.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {exp.experienceSkills.map(({ skill }) => (
                        <Badge key={skill.id} variant="default">
                          {skill.name}
                        </Badge>
                      ))}
                    </div>
                  )}

                  <EvidenceSection
                    experienceId={exp.id}
                    evidence={exp.evidence}
                    onEvidenceAdded={(item) => handleEvidenceAdded(exp.id, item)}
                    onEvidenceDeleted={(evId) => handleEvidenceDeleted(exp.id, evId)}
                  />
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Create / Edit Modal */}
      {formOpen && (
        <ExperienceFormDialog
          key={editingExp?.id ?? (activePrefill ? `prefill-${activePrefill.title}` : "new")}
          open={formOpen}
          onOpenChange={(open) => {
            setFormOpen(open);
            if (!open) setActivePrefill(null);
          }}
          initialExperience={editingExp}
          prefill={activePrefill}
          onSaved={handleSaved}
        />
      )}

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={Boolean(deletingExp)}
        onOpenChange={(open) => {
          if (!open) setDeletingExp(null);
        }}
      >
        <DialogHeader>
          <DialogTitle>Delete experience?</DialogTitle>
          <DialogDescription>
            This will permanently delete{" "}
            <span className="font-medium text-foreground">{deletingExp?.title}</span> and all
            attached evidence links and uploaded files.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => setDeletingExp(null)}
            disabled={deleteLoading}
          >
            Cancel
          </Button>
          <Button
            variant="destructive"
            onClick={handleConfirmDelete}
            disabled={deleteLoading}
          >
            {deleteLoading ? "Deleting..." : "Delete experience"}
          </Button>
        </DialogFooter>
      </Dialog>
    </div>
  );
}
