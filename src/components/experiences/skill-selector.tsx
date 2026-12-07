"use client";

import * as React from "react";
import { Plus, Search, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { SkillItem } from "./types";

interface SkillSelectorProps {
  selectedSkills: SkillItem[];
  onChange: (skills: SkillItem[]) => void;
}

export function SkillSelector({ selectedSkills, onChange }: SkillSelectorProps) {
  const [query, setQuery] = React.useState("");
  const [results, setResults] = React.useState<SkillItem[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [creating, setCreating] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [dropdownOpen, setDropdownOpen] = React.useState(false);

  React.useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/skills?q=${encodeURIComponent(query.trim())}`, {
          signal: controller.signal,
        });
        if (res.ok) {
          const data = await res.json();
          setResults(data.skills ?? []);
        }
      } catch (err) {
        if ((err as Error).name !== "AbortError") {
          setError("Could not search skills.");
        }
      } finally {
        setLoading(false);
      }
    }, 180);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  const selectedIds = new Set(selectedSkills.map((s) => s.id));
  const availableResults = results.filter((s) => !selectedIds.has(s.id));

  const trimmedQuery = query.trim();
  const exactMatchExists =
    results.some((s) => s.name.toLowerCase() === trimmedQuery.toLowerCase()) ||
    selectedSkills.some((s) => s.name.toLowerCase() === trimmedQuery.toLowerCase());

  const handleSelect = (skill: SkillItem) => {
    if (!selectedIds.has(skill.id)) {
      onChange([...selectedSkills, skill]);
    }
    setQuery("");
  };

  const handleRemove = (skillId: string) => {
    onChange(selectedSkills.filter((s) => s.id !== skillId));
  };

  const handleCreateSkill = async () => {
    if (!trimmedQuery) return;
    setError(null);
    setCreating(true);
    try {
      const res = await fetch("/api/skills", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: trimmedQuery, category: "Other" }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not add skill.");
        return;
      }
      handleSelect(data.skill);
    } catch {
      setError("Network error while adding skill.");
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="space-y-2">
      {selectedSkills.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {selectedSkills.map((skill) => (
            <Badge key={skill.id} variant="default" className="gap-1 pr-1.5">
              <span>{skill.name}</span>
              <button
                type="button"
                onClick={() => handleRemove(skill.id)}
                className="rounded-full p-0.5 hover:bg-primary/20 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary"
                aria-label={`Remove ${skill.name}`}
              >
                <X className="h-3 w-3" />
              </button>
            </Badge>
          ))}
        </div>
      )}

      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-muted" />
        <Input
          type="text"
          value={query}
          onFocus={() => setDropdownOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            setDropdownOpen(true);
          }}
          placeholder="Search skills (e.g. React, Python, PostgreSQL)..."
          className="pl-9"
          aria-label="Search skills"
        />

        {dropdownOpen && (
          <div className="mt-1 max-h-48 w-full overflow-y-auto rounded-lg border border-border bg-surface p-1 shadow-md">
            {loading && <p className="px-3 py-2 text-xs text-muted">Searching skills...</p>}

            {!loading && availableResults.length === 0 && !trimmedQuery && (
              <p className="px-3 py-2 text-xs text-muted">No more matching skills.</p>
            )}

            {!loading &&
              availableResults.map((skill) => (
                <button
                  key={skill.id}
                  type="button"
                  onClick={() => handleSelect(skill)}
                  className="flex w-full items-center justify-between rounded-md px-3 py-1.5 text-left text-sm hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <span className="font-medium text-foreground">{skill.name}</span>
                  <span className="text-xs text-muted">{skill.category}</span>
                </button>
              ))}

            {!loading && trimmedQuery.length > 0 && !exactMatchExists && (
              <div className="border-t border-border mt-1 pt-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="w-full justify-start gap-1.5 text-primary"
                  onClick={handleCreateSkill}
                  disabled={creating}
                >
                  <Plus className="h-4 w-4" />
                  {creating ? "Adding..." : `Add new skill "${trimmedQuery}"`}
                </Button>
              </div>
            )}

            <div className="border-t border-border mt-1 pt-1 flex justify-end">
              <button
                type="button"
                onClick={() => setDropdownOpen(false)}
                className="px-2 py-1 text-xs text-muted hover:text-foreground"
              >
                Done
              </button>
            </div>
          </div>
        )}
      </div>

      {error && <p className="text-xs text-danger">{error}</p>}
    </div>
  );
}
