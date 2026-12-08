import Fuse from "fuse.js";

export interface MatchableClaim {
  id: string;
  claimType: string;
  title: string;
  description: string;
  techSkills: string[];
}

export interface MatchableExperience {
  id: string;
  type: string;
  title: string;
  skills: string[];
  hasEvidence: boolean;
}

export interface ClaimMatchResult {
  matched: Array<{
    claim: MatchableClaim;
    experienceId: string;
    experienceTitle: string;
    hasEvidence: boolean;
    reason: "title" | "skills";
  }>;
  unmatched: MatchableClaim[];
}

/**
 * Matches resume project/internship claims to logged experiences using
 * Fuse.js title similarity and skill overlap.
 */
export function matchClaimsToExperiences(
  claims: ReadonlyArray<MatchableClaim>,
  experiences: ReadonlyArray<MatchableExperience>
): ClaimMatchResult {
  const matched: ClaimMatchResult["matched"] = [];
  const unmatched: MatchableClaim[] = [];

  if (experiences.length === 0) {
    return { matched: [], unmatched: [...claims] };
  }

  const fuse = new Fuse([...experiences], {
    keys: ["title"],
    includeScore: true,
    threshold: 0.55,
    ignoreLocation: true,
    minMatchCharLength: 3,
  });

  for (const claim of claims) {
    const claimTitleLower = claim.title.trim().toLowerCase();
    const claimWords = new Set(
      claimTitleLower.split(/[^a-z0-9]+/).filter((w) => w.length >= 3)
    );

    const directTitleMatch = experiences.find((exp) => {
      const expLower = exp.title.toLowerCase();
      if (
        claimTitleLower.length >= 4 &&
        (expLower.includes(claimTitleLower) || claimTitleLower.includes(expLower))
      ) {
        return true;
      }
      if (claimWords.size >= 2) {
        const expWords = new Set(
          expLower.split(/[^a-z0-9]+/).filter((w) => w.length >= 3)
        );
        let shared = 0;
        for (const w of claimWords) {
          if (expWords.has(w)) shared += 1;
        }
        return shared / Math.max(claimWords.size, expWords.size) >= 0.5;
      }
      return false;
    });

    if (directTitleMatch) {
      matched.push({
        claim,
        experienceId: directTitleMatch.id,
        experienceTitle: directTitleMatch.title,
        hasEvidence: directTitleMatch.hasEvidence,
        reason: "title",
      });
      continue;
    }

    // 1. Title similarity via Fuse.js
    const titleHits = fuse.search(claim.title.trim());
    const topTitleHit = titleHits[0];
    if (topTitleHit && (topTitleHit.score ?? 1) <= 0.55) {
      matched.push({
        claim,
        experienceId: topTitleHit.item.id,
        experienceTitle: topTitleHit.item.title,
        hasEvidence: topTitleHit.item.hasEvidence,
        reason: "title",
      });
      continue;
    }

    // 2. Skill overlap
    const claimSkillsLower = new Set(claim.techSkills.map((s) => s.toLowerCase()));
    let bestExp: MatchableExperience | null = null;
    let bestOverlap = 0;

    if (claimSkillsLower.size > 0) {
      for (const exp of experiences) {
        const expSkillsLower = new Set(exp.skills.map((s) => s.toLowerCase()));
        let overlap = 0;
        for (const sk of claimSkillsLower) {
          if (expSkillsLower.has(sk)) overlap += 1;
        }
        const ratio = overlap / claimSkillsLower.size;
        if (overlap >= 2 && ratio >= 0.4 && overlap > bestOverlap) {
          bestOverlap = overlap;
          bestExp = exp;
        }
      }
    }

    if (bestExp) {
      matched.push({
        claim,
        experienceId: bestExp.id,
        experienceTitle: bestExp.title,
        hasEvidence: bestExp.hasEvidence,
        reason: "skills",
      });
    } else {
      unmatched.push(claim);
    }
  }

  return { matched, unmatched };
}
