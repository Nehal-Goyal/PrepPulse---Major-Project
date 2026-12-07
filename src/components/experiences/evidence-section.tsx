"use client";

import * as React from "react";
import { ExternalLink, FileText, Link2, Plus, Trash2, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  ALLOWED_EVIDENCE_MIME_TYPES,
  MAX_EVIDENCE_FILE_BYTES,
  linkEvidenceSchema,
} from "@/lib/validators/experience";
import type { EvidenceItem } from "./types";

interface EvidenceSectionProps {
  experienceId: string;
  evidence: EvidenceItem[];
  onEvidenceAdded: (item: EvidenceItem) => void;
  onEvidenceDeleted: (evidenceId: string) => void;
}

export function EvidenceSection({
  experienceId,
  evidence,
  onEvidenceAdded,
  onEvidenceDeleted,
}: EvidenceSectionProps) {
  const [mode, setMode] = React.useState<"none" | "link" | "file">("none");
  const [linkLabel, setLinkLabel] = React.useState("");
  const [linkUrl, setLinkUrl] = React.useState("");
  const [fileLabel, setFileLabel] = React.useState("");
  const [selectedFile, setSelectedFile] = React.useState<File | null>(null);
  const [submitting, setSubmitting] = React.useState(false);
  const [deletingId, setDeletingId] = React.useState<string | null>(null);
  const [openingId, setOpeningId] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  const resetForm = () => {
    setMode("none");
    setLinkLabel("");
    setLinkUrl("");
    setFileLabel("");
    setSelectedFile(null);
    setError(null);
  };

  const handleAddLink = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const parsed = linkEvidenceSchema.safeParse({ label: linkLabel, url: linkUrl });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Invalid link");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`/api/experiences/${experienceId}/evidence`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not add link.");
        return;
      }
      onEvidenceAdded(data.evidence);
      resetForm();
    } catch {
      setError("Network error while saving link.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleUploadFile = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!selectedFile) {
      setError("Please select a PDF, PNG, or JPG file.");
      return;
    }

    if (!ALLOWED_EVIDENCE_MIME_TYPES.has(selectedFile.type)) {
      setError("Only PDF, PNG, or JPG files are allowed.");
      return;
    }

    if (selectedFile.size > MAX_EVIDENCE_FILE_BYTES) {
      setError("File size must be 4 MB or smaller.");
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append("file", selectedFile);
      if (fileLabel.trim()) {
        formData.append("label", fileLabel.trim());
      }

      const res = await fetch(`/api/experiences/${experienceId}/evidence`, {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not upload file.");
        return;
      }
      onEvidenceAdded(data.evidence);
      resetForm();
    } catch {
      setError("Network error while uploading file.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenFile = async (item: EvidenceItem) => {
    setError(null);
    setOpeningId(item.id);
    try {
      const res = await fetch(`/api/evidence/${item.id}/signed-url`);
      const data = await res.json();
      if (!res.ok || !data.url) {
        setError(data.error || "Could not open file.");
        return;
      }
      window.open(data.url, "_blank", "noopener,noreferrer");
    } catch {
      setError("Network error while opening file.");
    } finally {
      setOpeningId(null);
    }
  };

  const handleDelete = async (evidenceId: string) => {
    setError(null);
    setDeletingId(evidenceId);
    try {
      const res = await fetch(`/api/evidence/${evidenceId}`, { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error || "Could not delete evidence.");
        return;
      }
      onEvidenceDeleted(evidenceId);
    } catch {
      setError("Network error while deleting evidence.");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="mt-4 border-t border-border pt-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted">
          Evidence ({evidence.length})
        </p>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant={mode === "link" ? "secondary" : "outline"}
            size="sm"
            onClick={() => {
              setError(null);
              setMode(mode === "link" ? "none" : "link");
            }}
            className="gap-1.5"
          >
            <Plus className="h-3.5 w-3.5" />
            Add link
          </Button>
          <Button
            type="button"
            variant={mode === "file" ? "secondary" : "outline"}
            size="sm"
            onClick={() => {
              setError(null);
              setMode(mode === "file" ? "none" : "file");
            }}
            className="gap-1.5"
          >
            <Upload className="h-3.5 w-3.5" />
            Upload file
          </Button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-danger/30 bg-danger-soft px-3 py-2 text-xs text-danger"
        >
          {error}
        </div>
      )}

      {evidence.length === 0 ? (
        <p className="text-xs text-muted">
          No evidence attached yet. Add a link (GitHub, demo, video, Drive) or upload a PDF/image.
        </p>
      ) : (
        <ul className="space-y-2">
          {evidence.map((item) => (
            <li
              key={item.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-surface-muted px-3 py-2 text-sm"
            >
              <div className="flex min-w-0 items-center gap-2">
                {item.kind === "LINK" ? (
                  <Link2 className="h-4 w-4 shrink-0 text-primary" />
                ) : (
                  <FileText className="h-4 w-4 shrink-0 text-success" />
                )}
                <span className="truncate font-medium text-foreground">{item.label}</span>
                <span className="text-xs text-muted">({item.kind === "LINK" ? "Link" : "Private file"})</span>
              </div>

              <div className="flex items-center gap-2">
                {item.kind === "LINK" ? (
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                  >
                    Open
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                ) : (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => handleOpenFile(item)}
                    disabled={openingId === item.id}
                    className="h-7 px-2 text-xs text-primary"
                  >
                    {openingId === item.id ? "Opening..." : "Open file"}
                  </Button>
                )}

                <button
                  type="button"
                  onClick={() => handleDelete(item.id)}
                  disabled={deletingId === item.id}
                  className="rounded-md p-1 text-muted hover:bg-danger-soft hover:text-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-50"
                  aria-label={`Delete ${item.label}`}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {mode === "link" && (
        <form onSubmit={handleAddLink} className="rounded-lg border border-border bg-background p-3 space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <Label htmlFor={`link-label-${experienceId}`}>Label</Label>
              <Input
                id={`link-label-${experienceId}`}
                value={linkLabel}
                onChange={(e) => setLinkLabel(e.target.value)}
                placeholder="GitHub Repo, Live Demo..."
                required
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor={`link-url-${experienceId}`}>URL</Label>
              <Input
                id={`link-url-${experienceId}`}
                type="url"
                value={linkUrl}
                onChange={(e) => setLinkUrl(e.target.value)}
                placeholder="https://github.com/..."
                required
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" size="sm" onClick={resetForm}>
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={submitting}>
              {submitting ? "Saving..." : "Save link"}
            </Button>
          </div>
        </form>
      )}

      {mode === "file" && (
        <form onSubmit={handleUploadFile} className="rounded-lg border border-border bg-background p-3 space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <Label htmlFor={`file-label-${experienceId}`}>Label (optional)</Label>
              <Input
                id={`file-label-${experienceId}`}
                value={fileLabel}
                onChange={(e) => setFileLabel(e.target.value)}
                placeholder="Certificate PDF, Architecture diagram..."
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor={`file-input-${experienceId}`}>File (PDF, PNG, JPG · max 4 MB)</Label>
              <Input
                id={`file-input-${experienceId}`}
                type="file"
                accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg"
                onChange={(e) => setSelectedFile(e.target.files?.[0] ?? null)}
                required
                className="cursor-pointer py-1.5 text-sm"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" size="sm" onClick={resetForm}>
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={submitting}>
              {submitting ? "Uploading..." : "Upload file"}
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
