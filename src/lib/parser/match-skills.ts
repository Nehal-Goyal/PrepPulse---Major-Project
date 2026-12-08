import Fuse from "fuse.js";
import type { MatchedSkill, SkillDefinition } from "./types";

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function buildBoundaryRegex(term: string): RegExp {
  const escaped = escapeRegex(term);
  return new RegExp(`(?<![A-Za-z0-9])${escaped}(?![A-Za-z0-9])`, "gi");
}

/**
 * Matches skills against a dictionary of names and aliases.
 * 1. Exact boundary-aware matching first.
 *    - Soft Skills and 1-letter skills (e.g. "C", "R") are only matched in the
 *      Skills/General sections to avoid prose false positives.
 * 2. Strict Fuse.js fuzzy matching only inside the Skills section for remaining skills.
 */
export function matchSkills(
  sectionsOrText: Record<string, string> | string,
  skillsList: SkillDefinition[]
): MatchedSkill[] {
  const sections: Record<string, string> =
    typeof sectionsOrText === "string"
      ? { General: sectionsOrText }
      : sectionsOrText;

  const hasExplicitSkillsSection = Boolean(sections.Skills);
  const matchedMap = new Map<string, MatchedSkill>();

  // 1. Exact matching
  for (const skill of skillsList) {
    const terms = [skill.name, ...skill.aliases].filter((t) => t.trim().length > 0);
    const restrictToSkills =
      hasExplicitSkillsSection &&
      (skill.category === "Soft Skills" || skill.name.length <= 1);

    let totalCount = 0;
    let foundSection = "";

    for (const [sectionName, sectionText] of Object.entries(sections)) {
      if (restrictToSkills && sectionName !== "Skills") {
        continue;
      }

      let sectionCount = 0;
      for (const term of terms) {
        const regex = buildBoundaryRegex(term);
        const matches = sectionText.match(regex);
        if (matches) {
          sectionCount += matches.length;
        }
      }

      if (sectionCount > 0) {
        totalCount += sectionCount;
        if (!foundSection || sectionName === "Skills") {
          foundSection = sectionName;
        }
      }
    }

    if (totalCount > 0) {
      matchedMap.set(skill.name, {
        name: skill.name,
        category: skill.category,
        section: foundSection,
        count: totalCount,
        matchType: "exact",
      });
    }
  }

  // 2. Strict Fuse.js fuzzy matching ONLY inside the Skills section (avoids prose noise)
  const skillsSectionText = sections.Skills ?? (!hasExplicitSkillsSection ? sections.General : "");
  const unmatchedSkills = skillsList.filter(
    (s) => !matchedMap.has(s.name) && s.category !== "Soft Skills" && s.name.length >= 4
  );

  if (skillsSectionText && unmatchedSkills.length > 0) {
    const searchable = unmatchedSkills.flatMap((skill) =>
      [skill.name, ...skill.aliases]
        .filter((term) => term.length >= 4)
        .map((term) => ({ term, skill }))
    );

    const fuse = new Fuse(searchable, {
      keys: ["term"],
      threshold: 0.12,
      ignoreLocation: true,
      minMatchCharLength: 4,
    });

    const tokens = skillsSectionText
      .split(/[\s,;|/()[\]{}]+/)
      .map((t) => t.replace(/^[.:•-]+|[.:•-]+$/g, "").trim())
      .filter((t) => t.length >= 4);

    for (const token of tokens) {
      const hits = fuse.search(token);
      const best = hits[0]?.item.skill;
      if (best && !matchedMap.has(best.name)) {
        matchedMap.set(best.name, {
          name: best.name,
          category: best.category,
          section: hasExplicitSkillsSection ? "Skills" : "General",
          count: 1,
          matchType: "fuzzy",
        });
      }
    }
  }

  return Array.from(matchedMap.values()).sort((a, b) => {
    if (b.count !== a.count) return b.count - a.count;
    return a.name.localeCompare(b.name);
  });
}
