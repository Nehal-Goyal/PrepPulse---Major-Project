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
 * 1. Exact boundary-aware matching first across all sections.
 * 2. Strict Fuse.js fuzzy matching on candidate tokens for skills not already matched.
 */
export function matchSkills(
  sectionsOrText: Record<string, string> | string,
  skillsList: SkillDefinition[]
): MatchedSkill[] {
  const sections: Record<string, string> =
    typeof sectionsOrText === "string"
      ? { General: sectionsOrText }
      : sectionsOrText;

  const matchedMap = new Map<string, MatchedSkill>();

  // 1. Exact matching
  for (const skill of skillsList) {
    const terms = [skill.name, ...skill.aliases].filter((t) => t.trim().length > 0);
    let totalCount = 0;
    let foundSection = "";

    for (const [sectionName, sectionText] of Object.entries(sections)) {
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

  // 2. Strict Fuse.js fuzzy matching for remaining skills
  const unmatchedSkills = skillsList.filter((s) => !matchedMap.has(s.name));
  if (unmatchedSkills.length > 0) {
    const searchable = unmatchedSkills.flatMap((skill) =>
      [skill.name, ...skill.aliases]
        .filter((term) => term.length >= 4)
        .map((term) => ({ term, skill }))
    );

    const fuse = new Fuse(searchable, {
      keys: ["term"],
      threshold: 0.15,
      ignoreLocation: true,
      minMatchCharLength: 4,
    });

    const targetSections = ["Skills", "Projects", "Experience", "General"];
    for (const sectionName of Object.keys(sections)) {
      if (!targetSections.includes(sectionName)) continue;
      const tokens = sections[sectionName]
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
            section: sectionName,
            count: 1,
            matchType: "fuzzy",
          });
        }
      }
    }
  }

  return Array.from(matchedMap.values()).sort((a, b) => {
    if (b.count !== a.count) return b.count - a.count;
    return a.name.localeCompare(b.name);
  });
}
