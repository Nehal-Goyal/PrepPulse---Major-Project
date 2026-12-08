"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { AttemptTrendPoint, SkillAnalyticsRow } from "@/lib/scoring/user-analytics";

interface GapsChartsProps {
  testedSkills: SkillAnalyticsRow[];
  attemptTrend: AttemptTrendPoint[];
}

function getBarColor(label: SkillAnalyticsRow["confidenceLabel"]): string {
  if (label === "Strong") return "var(--success)";
  if (label === "Developing") return "var(--warning)";
  return "var(--danger)";
}

export function GapsCharts({ testedSkills, attemptTrend }: GapsChartsProps) {
  const barData = [...testedSkills]
    .sort((a, b) => a.confidence - b.confidence)
    .map((s) => ({
      name: s.skillName,
      confidence: s.confidence,
      label: s.confidenceLabel,
    }));

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>Skill Confidence (Weakest First)</CardTitle>
          <CardDescription>
            Weighted 60% latest attempt + 40% previous attempt
          </CardDescription>
        </CardHeader>
        <CardContent className="h-72">
          {barData.length === 0 ? (
            <div className="flex h-full items-center justify-center text-sm text-muted">
              Complete a quiz to see skill confidence bars.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={barData} margin={{ top: 8, right: 16, left: 0, bottom: 24 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 12, fill: "var(--muted)" }}
                  interval={0}
                  angle={-20}
                  textAnchor="end"
                  height={55}
                />
                <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: "var(--muted)" }} />
                <Tooltip
                  formatter={(value) => [`${value}%`, "Confidence"]}
                  contentStyle={{
                    borderRadius: "0.75rem",
                    borderColor: "var(--border)",
                    backgroundColor: "var(--surface)",
                  }}
                />
                <Bar dataKey="confidence" radius={[6, 6, 0, 0]}>
                  {barData.map((entry) => (
                    <Cell key={entry.name} fill={getBarColor(entry.label)} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Quiz Score Trend</CardTitle>
          <CardDescription>Your score progression across attempts</CardDescription>
        </CardHeader>
        <CardContent className="h-72">
          {attemptTrend.length === 0 ? (
            <div className="flex h-full items-center justify-center text-sm text-muted">
              Complete a quiz to see your score trend.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={attemptTrend}
                margin={{ top: 8, right: 16, left: 0, bottom: 16 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="dateLabel" tick={{ fontSize: 12, fill: "var(--muted)" }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: "var(--muted)" }} />
                <Tooltip
                  formatter={(value) => [`${value}%`, "Score"]}
                  contentStyle={{
                    borderRadius: "0.75rem",
                    borderColor: "var(--border)",
                    backgroundColor: "var(--surface)",
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="score"
                  stroke="var(--primary)"
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: "var(--primary)" }}
                />
              </LineChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
