"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  FileText,
  Plus,
  Sparkles,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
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
  ALLOWED_RESUME_MIME_TYPES,
  MAX_RESUME_FILE_BYTES,
  decodeClaimText,
} from "@/lib/validators/resume";
import { cn } from "@/lib/utils";

export interface SerializedResumeClaim {
  id: string;
  claimType: "SKILL" | "PROJECT" | "INTERNSHIP" | "CERTIFICATION" | "ACHIEVEMENT";
  text: string;
  skillId: string | null;
  skill: { id: string; name: string; category: string } | null;
}

export interface SerializedResume {
  id: string;
  fileUrl: string;
  rawText: string;
  status: string;
  uploadedAt: string;
  claims: SerializedResumeClaim[];
}

interface ReviewSkill {
  name: string;
  category: string;
  section: string;
  count: number;
}

interface ReviewClaim {
  localId: string;
  claimType: "PROJECT" | "INTERNSHIP" | "CERTIFICATION" | "ACHIEVEMENT";
  title: string;
  description: string;
  techSkillsText: string;
}

type UploadStage = "idle" | "uploading" | "reading" | "matching" | "done";

const stageLabels: Record<Exclude<UploadStage, "idle">, string> = {
  uploading: "Uploading...",
  reading: "Reading resume text...",
  matching: "Finding skills & claims...",
  done: "Done!",
};

function buildReviewState(resume: SerializedResume | null): {
  skills: ReviewSkill[];
  claims: ReviewClaim[];
} {
  if (!resume) return { skills: [], claims: [] };

  const skills: ReviewSkill[] = [];
  const claims: ReviewClaim[] = [];

  resume.claims.forEach((c, idx) => {
    const decoded = decodeClaimText(c.text);
    if (c.claimType === "SKILL") {
      skills.push({
        name: c.skill?.name ?? decoded.title,
        category: c.skill?.category ?? (decoded.description || "Other"),
        section: decoded.section ?? "General",
        count: decoded.count ?? 1,
      });
    } else {
      claims.push({
        localId: c.id || `claim-${idx}`,
        claimType: c.claimType,
        title: decoded.title,
        description: decoded.description,
        techSkillsText: decoded.techSkills.join(", "),
      });
    }
  });

  return { skills, claims };
}

export function ResumeClient({
  initialResumes,
}: {
  initialResumes: SerializedResume[];
}) {
  const [resumes, setResumes] = React.useState<SerializedResume[]>(initialResumes);
  const [activeId, setActiveId] = React.useState<string | null>(
    initialResumes[0]?.id ?? null
  );

  const activeResume = React.useMemo(
    () => resumes.find((r) => r.id === activeId) ?? null,
    [resumes, activeId]
  );

  const initialReview = React.useMemo(
    () => buildReviewState(initialResumes[0] ?? null),
    [initialResumes]
  );

  const [reviewSkills, setReviewSkills] = React.useState<ReviewSkill[]>(initialReview.skills);
  const [reviewClaims, setReviewClaims] = React.useState<ReviewClaim[]>(initialReview.claims);
  const [newSkillName, setNewSkillName] = React.useState("");
  const [collapsedCategories, setCollapsedCategories] = React.useState<Set<string>>(
    () => new Set(["Soft Skills"])
  );

  const [dragActive, setDragActive] = React.useState(false);
  const [uploadStage, setUploadStage] = React.useState<UploadStage>("idle");
  const [uploadError, setUploadError] = React.useState<string | null>(null);
  const [isLowExtraction, setIsLowExtraction] = React.useState(false);

  const [savingReview, setSavingReview] = React.useState(false);
  const [reviewMessage, setReviewMessage] = React.useState<string | null>(null);
  const [reviewError, setReviewError] = React.useState<string | null>(null);

  const [deletingResume, setDeletingResume] = React.useState<SerializedResume | null>(null);
  const [deleting, setDeleting] = React.useState(false);
  const [openingId, setOpeningId] = React.useState<string | null>(null);

  const fileInputRef = React.useRef<HTMLInputElement | null>(null);

  const loadResumeIntoReview = (resume: SerializedResume | null) => {
    setActiveId(resume?.id ?? null);
    const next = buildReviewState(resume);
    setReviewSkills(next.skills);
    setReviewClaims(next.claims);
    setReviewMessage(null);
    setReviewError(null);
  };

  const handleFileUpload = async (file: File) => {
    setUploadError(null);
    setReviewMessage(null);

    if (!ALLOWED_RESUME_MIME_TYPES.has(file.type)) {
      setUploadError("Only PDF or DOCX files are supported.");
      return;
    }

    if (file.size === 0) {
      setUploadError("Uploaded file is empty.");
      return;
    }

    if (file.size > MAX_RESUME_FILE_BYTES) {
      setUploadError("Resume file must be 4 MB or smaller.");
      return;
    }

    setUploadStage("uploading");
    const t1 = setTimeout(() => setUploadStage("reading"), 450);
    const t2 = setTimeout(() => setUploadStage("matching"), 1100);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/resumes", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      clearTimeout(t1);
      clearTimeout(t2);

      if (!res.ok) {
        setUploadStage("idle");
        setUploadError(data.error || "Could not parse resume.");
        return;
      }

      setUploadStage("done");
      const created: SerializedResume = data.resume;
      setResumes((prev) => [created, ...prev]);
      loadResumeIntoReview(created);
      setIsLowExtraction(Boolean(data.isLowExtraction));

      setTimeout(() => setUploadStage("idle"), 1200);
    } catch {
      clearTimeout(t1);
      clearTimeout(t2);
      setUploadStage("idle");
      setUploadError("Network error while uploading resume.");
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void handleFileUpload(file);
    }
  };

  const handleAddSkill = () => {
    const trimmed = newSkillName.trim();
    if (!trimmed) return;
    if (reviewSkills.some((s) => s.name.toLowerCase() === trimmed.toLowerCase())) {
      setNewSkillName("");
      return;
    }
    setReviewSkills((prev) => [
      ...prev,
      { name: trimmed, category: "Other", section: "Manual", count: 1 },
    ]);
    setNewSkillName("");
  };

  const handleRemoveSkill = (name: string) => {
    setReviewSkills((prev) => prev.filter((s) => s.name !== name));
  };

  const handleClearCategory = (category: string) => {
    setReviewSkills((prev) => prev.filter((s) => s.category !== category));
  };

  const handleKeepSkillsSectionOnly = () => {
    setReviewSkills((prev) => prev.filter((s) => s.section === "Skills" || s.section === "Manual"));
  };

  const toggleCategory = (category: string) => {
    setCollapsedCategories((prev) => {
      const next = new Set(prev);
      if (next.has(category)) {
        next.delete(category);
      } else {
        next.add(category);
      }
      return next;
    });
  };

  const handleAddClaim = (
    claimType: "PROJECT" | "INTERNSHIP" | "CERTIFICATION" | "ACHIEVEMENT"
  ) => {
    setReviewClaims((prev) => [
      ...prev,
      {
        localId: `manual-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        claimType,
        title: "",
        description: "",
        techSkillsText: "",
      },
    ]);
  };

  const handleUpdateClaim = (
    localId: string,
    patch: Partial<Pick<ReviewClaim, "title" | "description" | "techSkillsText">>
  ) => {
    setReviewClaims((prev) =>
      prev.map((c) => (c.localId === localId ? { ...c, ...patch } : c))
    );
  };

  const handleRemoveClaim = (localId: string) => {
    setReviewClaims((prev) => prev.filter((c) => c.localId !== localId));
  };

  const handleConfirmReview = async () => {
    if (!activeResume) return;
    setReviewError(null);
    setReviewMessage(null);

    const cleanedClaims = reviewClaims
      .map((c) => ({
        claimType: c.claimType,
        title: c.title.trim(),
        description: c.description.trim(),
        techSkills: c.techSkillsText
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
      }))
      .filter((c) => c.title.length >= 2);

    setSavingReview(true);
    try {
      const res = await fetch(`/api/resumes/${activeResume.id}/claims`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          skills: reviewSkills.map((s) => ({
            name: s.name,
            section: s.section,
            count: s.count,
          })),
          claims: cleanedClaims,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setReviewError(data.error || "Could not save confirmed claims.");
        return;
      }

      const updated: SerializedResume = data.resume;
      setResumes((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
      loadResumeIntoReview(updated);
      setIsLowExtraction(false);
      setReviewMessage("Resume claims confirmed and saved to your skills profile.");
    } catch {
      setReviewError("Network error while saving claims.");
    } finally {
      setSavingReview(false);
    }
  };

  const handleOpenFile = async (resumeId: string) => {
    setOpeningId(resumeId);
    try {
      const res = await fetch(`/api/resumes/${resumeId}/signed-url`);
      const data = await res.json();
      if (res.ok && data.url) {
        window.open(data.url, "_blank", "noopener,noreferrer");
      }
    } finally {
      setOpeningId(null);
    }
  };

  const handleDeleteResume = async () => {
    if (!deletingResume) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/resumes/${deletingResume.id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        const remaining = resumes.filter((r) => r.id !== deletingResume.id);
        setResumes(remaining);
        if (activeId === deletingResume.id) {
          loadResumeIntoReview(remaining[0] ?? null);
        }
        setDeletingResume(null);
      }
    } finally {
      setDeleting(false);
    }
  };

  const groupedSkills = React.useMemo(() => {
    const map = new Map<string, ReviewSkill[]>();
    for (const sk of reviewSkills) {
      const list = map.get(sk.category) ?? [];
      list.push(sk);
      map.set(sk.category, list);
    }
    return Array.from(map.entries());
  }, [reviewSkills]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 border-b border-border pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Resume</h1>
          <p className="mt-1 text-sm text-muted">
            Upload your PDF or DOCX resume to extract skills, projects, and internships.
          </p>
        </div>
        <Button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={uploadStage !== "idle"}
          className="min-h-[44px] gap-2"
        >
          <Upload className="h-4 w-4" />
          Upload resume
        </Button>
      </div>

      {/* Drag and Drop Upload Zone */}
      <Card>
        <CardContent className="pt-6">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragActive(true);
            }}
            onDragLeave={() => setDragActive(false)}
            onDrop={handleDrop}
            className={cn(
              "flex flex-col items-center justify-center rounded-xl border-2 border-dashed p-8 text-center transition-colors",
              dragActive
                ? "border-primary bg-primary-soft/60"
                : "border-border bg-surface-muted/40 hover:border-primary/50"
            )}
          >
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-primary-soft text-primary">
              <Upload className="h-6 w-6" />
            </div>
            <p className="text-base font-semibold text-foreground">
              Drag and drop your resume here
            </p>
            <p className="mt-1 text-sm text-muted">
              Text-based PDF or DOCX · Max 4 MB · Contact info is redacted before saving
            </p>

            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  void handleFileUpload(file);
                }
                e.target.value = "";
              }}
            />

            <Button
              type="button"
              variant="outline"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploadStage !== "idle"}
              className="mt-4 min-h-[44px]"
            >
              Choose file
            </Button>

            {uploadStage !== "idle" && (
              <div className="mt-4 w-full max-w-sm space-y-2">
                <div className="flex items-center justify-center gap-2 text-sm font-medium text-primary">
                  <Sparkles className="h-4 w-4 animate-pulse" />
                  <span>{stageLabels[uploadStage]}</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-surface-muted">
                  <div
                    className={cn(
                      "h-full bg-primary transition-all duration-300",
                      uploadStage === "uploading" && "w-1/4",
                      uploadStage === "reading" && "w-2/4",
                      uploadStage === "matching" && "w-3/4",
                      uploadStage === "done" && "w-full bg-success"
                    )}
                  />
                </div>
              </div>
            )}

            {uploadError && (
              <div
                role="alert"
                className="mt-4 flex max-w-md items-start gap-2 rounded-lg border border-danger/30 bg-danger-soft px-3 py-2 text-left text-sm text-danger"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{uploadError}</span>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Review Screen (Active Resume) */}
      {activeResume && (
        <Card>
          <CardHeader className="border-b border-border">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <CardTitle>Review Extracted Claims</CardTitle>
                  <Badge variant={activeResume.status === "CONFIRMED" ? "success" : "warning"}>
                    {activeResume.status === "CONFIRMED" ? "Confirmed" : "Needs Review"}
                  </Badge>
                </div>
                <CardDescription className="mt-1">
                  Remove false positives, edit project details, and confirm to save your skills.
                </CardDescription>
              </div>
              <Button
                type="button"
                onClick={handleConfirmReview}
                disabled={savingReview}
                className="min-h-[44px] gap-2"
              >
                <CheckCircle2 className="h-4 w-4" />
                {savingReview ? "Saving..." : "Confirm & Save"}
              </Button>
            </div>
          </CardHeader>

          <CardContent className="space-y-6 pt-6">
            {isLowExtraction && (
              <div className="rounded-lg border border-warning/40 bg-warning-soft px-4 py-3 text-sm text-foreground">
                Very little structured text was detected in this layout. You can add skills,
                projects, internships, and certifications manually below.
              </div>
            )}

            {reviewMessage && (
              <div
                role="status"
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-success/30 bg-success-soft px-4 py-3 text-sm font-medium text-success"
              >
                <span>{reviewMessage}</span>
                <div className="flex flex-wrap gap-2">
                  <Link href="/experiences">
                    <Button size="sm" variant="outline">
                      Back up with Experiences
                    </Button>
                  </Link>
                  <Link href="/check">
                    <Button size="sm">Quiz my skills</Button>
                  </Link>
                </div>
              </div>
            )}

            {reviewError && (
              <div
                role="alert"
                className="rounded-lg border border-danger/30 bg-danger-soft px-4 py-3 text-sm text-danger"
              >
                {reviewError}
              </div>
            )}

            {/* Skills Grouped by Category */}
            <div className="space-y-3">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="text-base font-semibold text-foreground">
                    Extracted Skills ({reviewSkills.length})
                  </h2>
                  <p className="text-xs text-muted">
                    These skills power your Knowledge Check quizzes and Gap Report. Remove any
                    you do not want to be tested on.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {reviewSkills.some((s) => s.section === "Skills") &&
                    reviewSkills.some((s) => s.section !== "Skills" && s.section !== "Manual") && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={handleKeepSkillsSectionOnly}
                        className="min-h-[40px]"
                      >
                        Keep Skills section only
                      </Button>
                    )}
                  <Input
                    value={newSkillName}
                    onChange={(e) => setNewSkillName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleAddSkill();
                      }
                    }}
                    placeholder="Add skill (e.g. Docker)"
                    className="h-10 sm:w-48"
                    aria-label="Add skill"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleAddSkill}
                    className="min-h-[40px] gap-1"
                  >
                    <Plus className="h-4 w-4" />
                    Add
                  </Button>
                </div>
              </div>

              {groupedSkills.length === 0 ? (
                <p className="text-sm text-muted">
                  No skills matched yet. Use the input above to add your skills.
                </p>
              ) : (
                <div className="space-y-3">
                  {groupedSkills.map(([category, items]) => {
                    const isCollapsed = collapsedCategories.has(category);
                    return (
                      <div
                        key={category}
                        className="rounded-lg border border-border bg-surface-muted/30 p-3 space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => toggleCategory(category)}
                            className="text-xs font-semibold uppercase tracking-wider text-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded"
                          >
                            {category} ({items.length}) {isCollapsed ? "▸ Show" : "▾"}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleClearCategory(category)}
                            className="text-xs font-medium text-muted hover:text-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded"
                          >
                            Clear category
                          </button>
                        </div>

                        {!isCollapsed && (
                          <div className="flex flex-wrap gap-2">
                            {items.map((sk) => (
                              <Badge
                                key={sk.name}
                                variant="default"
                                className="gap-1.5 py-1 pl-3 pr-1.5 text-xs"
                              >
                                <span>{sk.name}</span>
                                <span className="text-[11px] opacity-75">
                                  ({sk.section} · {sk.count}×)
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleRemoveSkill(sk.name)}
                                  className="rounded-full p-0.5 hover:bg-primary/20 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary"
                                  aria-label={`Remove ${sk.name}`}
                                >
                                  <X className="h-3 w-3" />
                                </button>
                              </Badge>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Projects, Internships, Certifications, Achievements */}
            <div className="space-y-4 border-t border-border pt-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-semibold text-foreground">
                  Projects, Internships &amp; Certifications ({reviewClaims.length})
                </h2>
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => handleAddClaim("PROJECT")}
                    className="gap-1"
                  >
                    <Plus className="h-3.5 w-3.5" /> Project
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => handleAddClaim("INTERNSHIP")}
                    className="gap-1"
                  >
                    <Plus className="h-3.5 w-3.5" /> Internship
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => handleAddClaim("CERTIFICATION")}
                    className="gap-1"
                  >
                    <Plus className="h-3.5 w-3.5" /> Certification
                  </Button>
                </div>
              </div>

              {reviewClaims.length === 0 ? (
                <p className="text-sm text-muted">
                  No project, internship, or certification blocks extracted. Use the buttons above
                  to add them manually.
                </p>
              ) : (
                <div className="space-y-3">
                  {reviewClaims.map((claim) => {
                    const canPromote =
                      claim.claimType === "PROJECT" || claim.claimType === "INTERNSHIP";
                    const expHref = `/experiences?fromType=${claim.claimType}&fromTitle=${encodeURIComponent(
                      claim.title
                    )}&fromDesc=${encodeURIComponent(
                      claim.description
                    )}&fromSkills=${encodeURIComponent(claim.techSkillsText)}`;

                    return (
                      <div
                        key={claim.localId}
                        className="rounded-xl border border-border bg-surface-muted/40 p-4 space-y-3"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <Badge variant="neutral">{claim.claimType}</Badge>
                          <div className="flex items-center gap-2">
                            {canPromote && claim.title.trim().length >= 2 && (
                              <Link href={expHref}>
                                <Button type="button" variant="outline" size="sm">
                                  Add to my experiences
                                </Button>
                              </Link>
                            )}
                            <button
                              type="button"
                              onClick={() => handleRemoveClaim(claim.localId)}
                              className="rounded-md p-1.5 text-muted hover:bg-danger-soft hover:text-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                              aria-label="Remove claim"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </div>

                        <div className="space-y-1">
                          <Label htmlFor={`title-${claim.localId}`}>Title</Label>
                          <Input
                            id={`title-${claim.localId}`}
                            value={claim.title}
                            onChange={(e) =>
                              handleUpdateClaim(claim.localId, { title: e.target.value })
                            }
                            placeholder="Project, role, or certification title"
                          />
                        </div>

                        {claim.claimType !== "CERTIFICATION" &&
                          claim.claimType !== "ACHIEVEMENT" && (
                            <>
                              <div className="space-y-1">
                                <Label htmlFor={`desc-${claim.localId}`}>Description</Label>
                                <textarea
                                  id={`desc-${claim.localId}`}
                                  rows={2}
                                  value={claim.description}
                                  onChange={(e) =>
                                    handleUpdateClaim(claim.localId, {
                                      description: e.target.value,
                                    })
                                  }
                                  placeholder="Summary of what you built or worked on"
                                  className="flex w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                                />
                              </div>

                              <div className="space-y-1">
                                <Label htmlFor={`skills-${claim.localId}`}>
                                  Tech skills (comma-separated)
                                </Label>
                                <Input
                                  id={`skills-${claim.localId}`}
                                  value={claim.techSkillsText}
                                  onChange={(e) =>
                                    handleUpdateClaim(claim.localId, {
                                      techSkillsText: e.target.value,
                                    })
                                  }
                                  placeholder="React, TypeScript, PostgreSQL"
                                />
                              </div>
                            </>
                          )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Resume History List */}
      <Card>
        <CardHeader>
          <CardTitle>Uploaded Resumes ({resumes.length})</CardTitle>
          <CardDescription>
            Stored privately with server-signed access.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {resumes.length === 0 ? (
            <p className="text-sm text-muted">
              No resumes uploaded yet. Upload a PDF or DOCX above to get started.
            </p>
          ) : (
            <ul className="space-y-2">
              {resumes.map((r) => (
                <li
                  key={r.id}
                  className={cn(
                    "flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3 text-sm",
                    r.id === activeId
                      ? "border-primary/40 bg-primary-soft/30"
                      : "border-border bg-surface"
                  )}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <FileText className="h-5 w-5 shrink-0 text-primary" />
                    <div className="min-w-0">
                      <p className="font-medium text-foreground truncate">
                        Resume uploaded{" "}
                        {new Date(r.uploadedAt).toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })}
                      </p>
                      <p className="text-xs text-muted">
                        {r.claims.length} claims · Status:{" "}
                        {r.status === "CONFIRMED" ? "Confirmed" : "Needs review"}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      type="button"
                      variant={r.id === activeId ? "secondary" : "outline"}
                      size="sm"
                      onClick={() => loadResumeIntoReview(r)}
                    >
                      {r.id === activeId ? "Reviewing" : "Review"}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handleOpenFile(r.id)}
                      disabled={openingId === r.id}
                      className="gap-1"
                    >
                      {openingId === r.id ? "Opening..." : "Open file"}
                      <ExternalLink className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      Replace
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setDeletingResume(r)}
                      className="text-danger hover:bg-danger-soft hover:text-danger"
                      aria-label="Delete resume"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      {/* Delete Resume Dialog */}
      <Dialog
        open={Boolean(deletingResume)}
        onOpenChange={(open) => {
          if (!open) setDeletingResume(null);
        }}
      >
        <DialogHeader>
          <DialogTitle>Delete this resume?</DialogTitle>
          <DialogDescription>
            This will remove the uploaded file from private storage and delete its parsed
            resume claims.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => setDeletingResume(null)}
            disabled={deleting}
          >
            Cancel
          </Button>
          <Button
            variant="destructive"
            onClick={handleDeleteResume}
            disabled={deleting}
          >
            {deleting ? "Deleting..." : "Delete resume"}
          </Button>
        </DialogFooter>
      </Dialog>
    </div>
  );
}
