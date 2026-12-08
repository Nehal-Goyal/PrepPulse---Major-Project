import skillsData from "../../../data/skills.json";
import { detectScannedText, normalizeResumeText } from "./extract-text";
import { matchSkills } from "./match-skills";
import {
  parseAchievements,
  parseCertifications,
  parseExperience,
  parseProjects,
} from "./parse-items";
import { redactContactInfo } from "./redact";
import { splitSections } from "./split-sections";
import type { ParsedResumeResult, SkillDefinition } from "./types";

const DEFAULT_SKILLS = skillsData as SkillDefinition[];

export function parseResumeText(
  rawText: string,
  skillsList: SkillDefinition[] = DEFAULT_SKILLS
): ParsedResumeResult {
  const normalized = normalizeResumeText(rawText);
  const isScanned = detectScannedText(normalized);
  const redactedText = redactContactInfo(normalized);

  if (isScanned) {
    return {
      redactedText,
      isScanned: true,
      isLowExtraction: true,
      sections: {},
      skills: [],
      projects: [],
      internships: [],
      certifications: [],
      achievements: [],
    };
  }

  const sections = splitSections(redactedText);
  const skills = matchSkills(sections, skillsList);
  const projects = parseProjects(sections.Projects ?? "", skillsList);
  const internships = parseExperience(sections.Experience ?? "", skillsList);
  const certifications = parseCertifications(sections.Certifications ?? "");
  const achievements = parseAchievements(sections.Achievements ?? "");

  const totalExtracted =
    skills.length +
    projects.length +
    internships.length +
    certifications.length +
    achievements.length;

  return {
    redactedText,
    isScanned: false,
    isLowExtraction: totalExtracted < 3,
    sections,
    skills,
    projects,
    internships,
    certifications,
    achievements,
  };
}

export * from "./types";
export * from "./redact";
export * from "./split-sections";
export * from "./match-skills";
export * from "./parse-items";
