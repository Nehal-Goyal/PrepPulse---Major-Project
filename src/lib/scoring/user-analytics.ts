import { prisma } from "@/lib/prisma";
import { calculateEvidenceStrength } from "@/lib/scoring/evidence-strength";
import {
  readinessScore,
  skillConfidence,
  suggestRetestDate,
  type ConfidenceLabel,
  type ReadinessScoreResult,
} from "@/lib/scoring/confidence";
import {
  matchClaimsToExperiences,
  type MatchableClaim,
} from "@/lib/scoring/claim-matching";
import { decodeClaimText } from "@/lib/validators/resume";

export interface SkillAnalyticsRow {
  skillId: string;
  skillName: string;
  category: string;
  source: "RESUME" | "MANUAL";
  confidence: number;
  confidenceLabel: ConfidenceLabel;
  attemptedCount: number;
  lastAttemptDate: string | null;
  retestDate: string | null;
  experienceCount: number;
  evidenceCount: number;
  hasStrongEvidence: boolean;
  status: "Claimed only" | "Has experience" | "Evidenced" | "Evidenced and strong";
}

export interface AttemptTrendPoint {
  attemptId: string;
  dateLabel: string;
  isoDate: string;
  score: number;
  scopeType: string;
}

export interface MissedQuestionGroup {
  skillName: string;
  items: Array<{
    questionId: string;
    prompt: string;
    explanation: string;
  }>;
}

export interface UserAnalyticsData {
  skills: SkillAnalyticsRow[];
  weakSkills: SkillAnalyticsRow[];
  attemptTrend: AttemptTrendPoint[];
  missedBySkill: MissedQuestionGroup[];
  unmatchedClaims: MatchableClaim[];
  readiness: ReadinessScoreResult;
  counts: {
    resumes: number;
    hasConfirmedResume: boolean;
    claims: number;
    evidencedClaims: number;
    experiences: number;
    evidenceItems: number;
    attempts: number;
  };
}

export async function getUserAnalytics(userId: string): Promise<UserAnalyticsData> {
  const [userSkills, experiences, resumes, attempts] = await Promise.all([
    prisma.userSkill.findMany({
      where: { userId },
      include: { skill: true },
      orderBy: { skill: { name: "asc" } },
    }),
    prisma.experience.findMany({
      where: { userId },
      include: {
        experienceSkills: { include: { skill: true } },
        evidence: { select: { id: true, kind: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.resume.findMany({
      where: { userId },
      include: {
        claims: { include: { skill: true } },
      },
      orderBy: { uploadedAt: "desc" },
    }),
    prisma.attempt.findMany({
      where: { quiz: { userId } },
      include: {
        quiz: { select: { scopeType: true } },
        answers: {
          include: {
            question: {
              include: { skill: true },
            },
          },
        },
      },
      orderBy: { startedAt: "asc" },
    }),
  ]);

  // 1. Group quiz answers by skillId & attempt
  const skillAttemptsMap = new Map<
    string,
    Map<string, { attemptDate: Date; pointsEarned: number; attemptedCount: number }>
  >();

  const missedMap = new Map<
    string,
    Map<string, { questionId: string; prompt: string; explanation: string }>
  >();

  for (const attempt of attempts) {
    for (const ans of attempt.answers) {
      const q = ans.question;
      const sId = q.skillId;
      const sName = q.skill?.name ?? "General";

      const points =
        q.format === "MCQ" ? (ans.isCorrect ? 1 : 0) : (ans.selfRating ?? 0);

      if (sId) {
        let perAttempt = skillAttemptsMap.get(sId);
        if (!perAttempt) {
          perAttempt = new Map();
          skillAttemptsMap.set(sId, perAttempt);
        }
        const entry = perAttempt.get(attempt.id) ?? {
          attemptDate: attempt.startedAt,
          pointsEarned: 0,
          attemptedCount: 0,
        };
        entry.pointsEarned += points;
        entry.attemptedCount += 1;
        perAttempt.set(attempt.id, entry);
      }

      if (!ans.isCorrect && q.explanation) {
        let qMap = missedMap.get(sName);
        if (!qMap) {
          qMap = new Map();
          missedMap.set(sName, qMap);
        }
        if (!qMap.has(q.id)) {
          qMap.set(q.id, {
            questionId: q.id,
            prompt: q.prompt,
            explanation: q.explanation,
          });
        }
      }
    }
  }

  // 2. Map experiences & evidence per skillId
  const expCountBySkill = new Map<string, number>();
  const evCountBySkill = new Map<string, number>();
  const strongBySkill = new Map<string, boolean>();

  for (const exp of experiences) {
    const strength = calculateEvidenceStrength(exp.contribution, exp.evidence);
    for (const es of exp.experienceSkills) {
      expCountBySkill.set(es.skillId, (expCountBySkill.get(es.skillId) ?? 0) + 1);
      evCountBySkill.set(
        es.skillId,
        (evCountBySkill.get(es.skillId) ?? 0) + exp.evidence.length
      );
      if (strength.level === "STRONG") {
        strongBySkill.set(es.skillId, true);
      }
    }
  }

  // 3. Build SkillAnalyticsRow list
  const skills: SkillAnalyticsRow[] = userSkills.map((us) => {
    const attemptsForSkill = Array.from(
      skillAttemptsMap.get(us.skillId)?.values() ?? []
    );
    const conf = skillConfidence(attemptsForSkill);
    const retest =
      conf.lastAttemptDate !== null
        ? suggestRetestDate(conf.score, conf.lastAttemptDate).toISOString()
        : null;

    const expCount = expCountBySkill.get(us.skillId) ?? 0;
    const evCount = evCountBySkill.get(us.skillId) ?? 0;
    const hasStrong = strongBySkill.get(us.skillId) ?? false;

    let status: SkillAnalyticsRow["status"] = "Claimed only";
    if (hasStrong) {
      status = "Evidenced and strong";
    } else if (evCount > 0) {
      status = "Evidenced";
    } else if (expCount > 0) {
      status = "Has experience";
    }

    return {
      skillId: us.skillId,
      skillName: us.skill.name,
      category: us.skill.category,
      source: us.source,
      confidence: conf.score,
      confidenceLabel: conf.label,
      attemptedCount: conf.attemptedCount,
      lastAttemptDate: conf.lastAttemptDate,
      retestDate: retest,
      experienceCount: expCount,
      evidenceCount: evCount,
      hasStrongEvidence: hasStrong,
      status,
    };
  });

  // 4. Match project/internship resume claims to logged experiences
  const projectClaims: MatchableClaim[] = resumes.flatMap((r) =>
    r.claims
      .filter((c) => c.claimType === "PROJECT" || c.claimType === "INTERNSHIP")
      .map((c) => {
        const decoded = decodeClaimText(c.text);
        return {
          id: c.id,
          claimType: c.claimType,
          title: decoded.title,
          description: decoded.description,
          techSkills: decoded.techSkills,
        };
      })
  );

  const matchableExperiences = experiences.map((e) => ({
    id: e.id,
    type: e.type,
    title: e.title,
    skills: e.experienceSkills.map((es) => es.skill.name),
    hasEvidence: e.evidence.length > 0,
  }));

  const claimMatches = matchClaimsToExperiences(projectClaims, matchableExperiences);

  // Also count SKILL/CERTIFICATION claims with evidence:
  // A SKILL claim is evidenced if that skill has >=1 evidence item on an experience.
  const allClaims = resumes.flatMap((r) => r.claims);
  const matchedProjectClaimIds = new Set(
    claimMatches.matched.filter((m) => m.hasEvidence).map((m) => m.claim.id)
  );

  let evidencedClaimsCount = 0;
  for (const c of allClaims) {
    if (c.claimType === "SKILL" && c.skillId) {
      if ((evCountBySkill.get(c.skillId) ?? 0) > 0) {
        evidencedClaimsCount += 1;
      }
    } else if (matchedProjectClaimIds.has(c.id)) {
      evidencedClaimsCount += 1;
    }
  }

  // 5. Readiness Score
  const testedSkills = skills.filter((s) => s.attemptedCount > 0);
  const avgConfidence =
    testedSkills.length > 0
      ? testedSkills.reduce((sum, s) => sum + s.confidence, 0) / testedSkills.length
      : 0;

  const skillsWithExp = skills.filter((s) => s.experienceCount > 0).length;

  const readiness = readinessScore({
    averageSkillConfidence: avgConfidence,
    totalResumeClaims: allClaims.length,
    evidencedResumeClaims: evidencedClaimsCount,
    totalUserSkills: skills.length,
    skillsWithExperience: skillsWithExp,
  });

  const weakSkills = [...skills]
    .filter((s) => s.attemptedCount > 0 && s.confidence < 70)
    .sort((a, b) => a.confidence - b.confidence);

  const attemptTrend: AttemptTrendPoint[] = attempts.map((a) => ({
    attemptId: a.id,
    dateLabel: new Date(a.startedAt).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    }),
    isoDate: a.startedAt.toISOString(),
    score: Math.round(a.score ?? 0),
    scopeType: a.quiz.scopeType,
  }));

  const missedBySkill: MissedQuestionGroup[] = Array.from(missedMap.entries()).map(
    ([skillName, qMap]) => ({
      skillName,
      items: Array.from(qMap.values()),
    })
  );

  const totalEvidenceItems = experiences.reduce(
    (sum, e) => sum + e.evidence.length,
    0
  );

  return {
    skills,
    weakSkills,
    attemptTrend,
    missedBySkill,
    unmatchedClaims: claimMatches.unmatched,
    readiness,
    counts: {
      resumes: resumes.length,
      hasConfirmedResume: resumes.some((r) => r.status === "CONFIRMED"),
      claims: allClaims.length,
      evidencedClaims: evidencedClaimsCount,
      experiences: experiences.length,
      evidenceItems: totalEvidenceItems,
      attempts: attempts.length,
    },
  };
}
