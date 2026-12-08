export type ConfidenceLabel = "Weak" | "Developing" | "Strong";

export interface AttemptSkillInput {
  attemptDate: Date | string;
  pointsEarned: number;
  attemptedCount: number;
}

export interface SkillConfidenceResult {
  score: number;
  label: ConfidenceLabel;
  attemptedCount: number;
  lastAttemptDate: string | null;
}

export interface ReadinessInput {
  averageSkillConfidence: number;
  totalResumeClaims: number;
  evidencedResumeClaims: number;
  totalUserSkills: number;
  skillsWithExperience: number;
}

export interface ReadinessScoreResult {
  score: number;
  parts: {
    confidencePoints: number;
    claimsPoints: number;
    experiencePoints: number;
    averageSkillConfidence: number;
    evidencedClaimsPct: number;
    skillsWithExperiencePct: number;
  };
}

export function getConfidenceLabel(score: number): ConfidenceLabel {
  if (score < 40) return "Weak";
  if (score < 70) return "Developing";
  return "Strong";
}

/**
 * Computes skill confidence (0-100) using the latest 2 attempts weighted
 * 60% latest and 40% previous.
 */
export function skillConfidence(
  attempts: ReadonlyArray<AttemptSkillInput>
): SkillConfidenceResult {
  const valid = attempts
    .filter((a) => a.attemptedCount > 0)
    .map((a) => ({
      dateMs: new Date(a.attemptDate).getTime(),
      iso: new Date(a.attemptDate).toISOString(),
      pct: Math.min(100, Math.max(0, (a.pointsEarned / a.attemptedCount) * 100)),
      attemptedCount: a.attemptedCount,
    }))
    .sort((a, b) => b.dateMs - a.dateMs);

  if (valid.length === 0) {
    return {
      score: 0,
      label: "Weak",
      attemptedCount: 0,
      lastAttemptDate: null,
    };
  }

  const totalAttempted = valid.reduce((sum, item) => sum + item.attemptedCount, 0);
  const latest = valid[0];
  const previous = valid[1];

  const rawScore = previous
    ? latest.pct * 0.6 + previous.pct * 0.4
    : latest.pct;

  const score = Math.round(Math.min(100, Math.max(0, rawScore)));

  return {
    score,
    label: getConfidenceLabel(score),
    attemptedCount: totalAttempted,
    lastAttemptDate: latest.iso,
  };
}

/**
 * Computes transparent Readiness Score (0-100):
 * - 50% average skill confidence
 * - 30% share of resume claims that have evidence
 * - 20% share of skills with at least one logged experience
 */
export function readinessScore(input: ReadinessInput): ReadinessScoreResult {
  const clampedConfidence = Math.min(100, Math.max(0, input.averageSkillConfidence));
  const evidencedClaimsPct =
    input.totalResumeClaims > 0
      ? Math.min(100, (input.evidencedResumeClaims / input.totalResumeClaims) * 100)
      : 0;
  const skillsWithExperiencePct =
    input.totalUserSkills > 0
      ? Math.min(100, (input.skillsWithExperience / input.totalUserSkills) * 100)
      : 0;

  const confidencePoints = clampedConfidence * 0.5;
  const claimsPoints = evidencedClaimsPct * 0.3;
  const experiencePoints = skillsWithExperiencePct * 0.2;

  const score = Math.round(confidencePoints + claimsPoints + experiencePoints);

  return {
    score,
    parts: {
      confidencePoints: Math.round(confidencePoints * 10) / 10,
      claimsPoints: Math.round(claimsPoints * 10) / 10,
      experiencePoints: Math.round(experiencePoints * 10) / 10,
      averageSkillConfidence: Math.round(clampedConfidence),
      evidencedClaimsPct: Math.round(evidencedClaimsPct),
      skillsWithExperiencePct: Math.round(skillsWithExperiencePct),
    },
  };
}

/**
 * Suggests next retest date:
 * - Weak (<40): +2 days
 * - Developing (40-69): +5 days
 * - Strong (70+): +14 days
 */
export function suggestRetestDate(
  confidenceOrLabel: number | ConfidenceLabel,
  lastAttemptDate: Date | string
): Date {
  const label =
    typeof confidenceOrLabel === "number"
      ? getConfidenceLabel(confidenceOrLabel)
      : confidenceOrLabel;

  const days = label === "Weak" ? 2 : label === "Developing" ? 5 : 14;
  const base = new Date(lastAttemptDate);
  const next = new Date(base.getTime());
  next.setUTCDate(next.getUTCDate() + days);
  return next;
}
