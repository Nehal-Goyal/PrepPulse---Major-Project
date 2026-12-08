"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowUpDown, Award, Search, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import type { SkillAnalyticsRow } from "@/lib/scoring/user-analytics";

type StatusFilter =
  | "ALL"
  | "Claimed only"
  | "Has experience"
  | "Evidenced"
  | "Evidenced and strong";

type SortKey = "skillName" | "experienceCount" | "evidenceCount" | "confidence";

function getStatusBadgeVariant(
  status: SkillAnalyticsRow["status"]
): "danger" | "warning" | "success" {
  if (status === "Evidenced and strong" || status === "Evidenced") return "success";
  if (status === "Has experience") return "warning";
  return "danger";
}

export function SkillsClient({ skills }: { skills: SkillAnalyticsRow[] }) {
  const [search, setSearch] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState<StatusFilter>("ALL");
  const [sortKey, setSortKey] = React.useState<SortKey>("confidence");
  const [sortDir, setSortDir] = React.useState<"asc" | "desc">("desc");

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir(key === "skillName" ? "asc" : "desc");
    }
  };

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...skills]
      .filter((s) => {
        if (statusFilter !== "ALL" && s.status !== statusFilter) return false;
        if (q && !s.skillName.toLowerCase().includes(q)) return false;
        return true;
      })
      .sort((a, b) => {
        const mult = sortDir === "asc" ? 1 : -1;
        if (sortKey === "skillName") {
          return a.skillName.localeCompare(b.skillName) * mult;
        }
        return (a[sortKey] - b[sortKey]) * mult;
      });
  }, [skills, search, statusFilter, sortKey, sortDir]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 border-b border-border pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Skill-to-Evidence Map
          </h1>
          <p className="mt-1 text-sm text-muted">
            See which claimed skills are backed by experiences, evidence, and quiz confidence.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/experiences">
            <Button variant="outline">Add experience</Button>
          </Link>
          <Link href="/check">
            <Button>Quiz skills</Button>
          </Link>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-muted" />
          <Input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by skill name..."
            className="pl-9"
            aria-label="Filter by skill name"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
          aria-label="Filter by evidence status"
          className="flex h-10 rounded-lg border border-border bg-surface px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:w-56"
        >
          <option value="ALL">All statuses</option>
          <option value="Claimed only">Claimed only</option>
          <option value="Has experience">Has experience</option>
          <option value="Evidenced">Evidenced</option>
          <option value="Evidenced and strong">Evidenced and strong</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12 text-center space-y-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-surface-muted text-muted">
              <Award className="h-6 w-6" />
            </div>
            <div className="space-y-1">
              <h2 className="text-lg font-semibold text-foreground">
                {skills.length === 0 ? "No skills tracked yet" : "No matching skills"}
              </h2>
              <p className="max-w-md text-sm text-muted">
                {skills.length === 0
                  ? "Upload and confirm your resume or log an experience to populate your skill map."
                  : "Try clearing your search or status filter."}
              </p>
            </div>
            {skills.length === 0 ? (
              <Link href="/resume">
                <Button>Upload resume</Button>
              </Link>
            ) : (
              <Button
                variant="outline"
                onClick={() => {
                  setSearch("");
                  setStatusFilter("ALL");
                }}
              >
                Reset filters
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Desktop Table */}
          <Card className="hidden md:block overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border bg-surface-muted/60 text-xs font-semibold uppercase tracking-wider text-muted">
                  <tr>
                    <th className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => toggleSort("skillName")}
                        className="inline-flex items-center gap-1 hover:text-foreground"
                      >
                        Skill <ArrowUpDown className="h-3.5 w-3.5" />
                      </button>
                    </th>
                    <th className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => toggleSort("experienceCount")}
                        className="inline-flex items-center gap-1 hover:text-foreground"
                      >
                        Experiences using it <ArrowUpDown className="h-3.5 w-3.5" />
                      </button>
                    </th>
                    <th className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => toggleSort("evidenceCount")}
                        className="inline-flex items-center gap-1 hover:text-foreground"
                      >
                        Evidence count <ArrowUpDown className="h-3.5 w-3.5" />
                      </button>
                    </th>
                    <th className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => toggleSort("confidence")}
                        className="inline-flex items-center gap-1 hover:text-foreground"
                      >
                        Quiz confidence <ArrowUpDown className="h-3.5 w-3.5" />
                      </button>
                    </th>
                    <th className="px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filtered.map((sk) => (
                    <tr key={sk.skillId} className="hover:bg-surface-muted/30">
                      <td className="px-4 py-3 font-medium text-foreground">
                        {sk.skillName}
                        <span className="ml-2 text-xs text-muted">({sk.category})</span>
                      </td>
                      <td className="px-4 py-3 text-foreground">{sk.experienceCount}</td>
                      <td className="px-4 py-3 text-foreground">{sk.evidenceCount}</td>
                      <td className="px-4 py-3">
                        {sk.attemptedCount > 0 ? (
                          <Badge
                            variant={
                              sk.confidenceLabel === "Strong"
                                ? "success"
                                : sk.confidenceLabel === "Developing"
                                  ? "warning"
                                  : "danger"
                            }
                          >
                            {sk.confidence}% ({sk.confidenceLabel})
                          </Badge>
                        ) : (
                          <span className="text-xs text-muted">Not quizzed</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={getStatusBadgeVariant(sk.status)} className="gap-1">
                          {sk.status === "Evidenced and strong" && (
                            <Star className="h-3 w-3 fill-current" aria-hidden="true" />
                          )}
                          {sk.status}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          {/* Mobile Stacked Cards */}
          <div className="space-y-3 md:hidden">
            {filtered.map((sk) => (
              <Card key={sk.skillId}>
                <CardContent className="pt-4 space-y-2.5 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-foreground">{sk.skillName}</span>
                    <Badge variant={getStatusBadgeVariant(sk.status)} className="gap-1">
                      {sk.status === "Evidenced and strong" && (
                        <Star className="h-3 w-3 fill-current" aria-hidden="true" />
                      )}
                      {sk.status}
                    </Badge>
                  </div>
                  <div className="grid grid-cols-3 gap-2 rounded-lg bg-surface-muted p-2.5 text-xs">
                    <div>
                      <p className="text-muted">Experiences</p>
                      <p className="font-semibold text-foreground">{sk.experienceCount}</p>
                    </div>
                    <div>
                      <p className="text-muted">Evidence</p>
                      <p className="font-semibold text-foreground">{sk.evidenceCount}</p>
                    </div>
                    <div>
                      <p className="text-muted">Confidence</p>
                      <p className="font-semibold text-foreground">
                        {sk.attemptedCount > 0 ? `${sk.confidence}%` : "—"}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
