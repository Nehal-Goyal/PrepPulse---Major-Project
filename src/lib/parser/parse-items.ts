import { matchSkills } from "./match-skills";
import type { ParsedProjectOrExperience, SkillDefinition } from "./types";

const DATE_PATTERN =
  /\b(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)[a-z]*\s+\d{4}\b|\b\d{4}\s*[-–—]\s*(?:\d{4}|Present|Current)\b/i;

const BULLET_PREFIX = /^[•\-*▪◦‣]\s*/;

function cleanLine(line: string): string {
  return line.replace(BULLET_PREFIX, "").trim();
}

function splitIntoItemBlocks(block: string): string[] {
  if (!block || !block.trim()) return [];

  // First split on blank lines
  const paragraphs = block
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  if (paragraphs.length > 1) {
    return paragraphs;
  }

  // If there are no blank lines, split when a non-bullet header line with a date or title precedes bullets
  const lines = block.split("\n").map((l) => l.trim()).filter(Boolean);
  const groups: string[][] = [];
  let current: string[] = [];

  for (const line of lines) {
    const isBullet = BULLET_PREFIX.test(line);
    const hasDate = DATE_PATTERN.test(line);

    if (current.length > 0 && !isBullet && (hasDate || BULLET_PREFIX.test(current[current.length - 1]))) {
      groups.push(current);
      current = [line];
    } else {
      current.push(line);
    }
  }

  if (current.length > 0) {
    groups.push(current);
  }

  return groups.map((g) => g.join("\n"));
}

function parseItemBlock(
  itemBlock: string,
  skillsList: SkillDefinition[]
): ParsedProjectOrExperience | null {
  const lines = itemBlock
    .split("\n")
    .map((l) => cleanLine(l))
    .filter(Boolean);

  if (lines.length === 0) return null;

  const firstLine = lines[0];
  const title = firstLine
    .replace(/\|.*$/, "")
    .replace(/\s*\([^)]*\d{4}[^)]*\)\s*$/, "")
    .trim()
    .slice(0, 120);

  if (!title) return null;

  const descriptionLines = lines.length > 1 ? lines.slice(1) : [firstLine];
  const description = descriptionLines.join(" ").trim().slice(0, 1000);

  const skillsFound = matchSkills(itemBlock, skillsList).map((s) => s.name);

  return {
    title,
    techSkills: skillsFound,
    description,
  };
}

export function parseProjects(
  block: string,
  skillsList: SkillDefinition[] = []
): ParsedProjectOrExperience[] {
  return splitIntoItemBlocks(block)
    .map((item) => parseItemBlock(item, skillsList))
    .filter((item): item is ParsedProjectOrExperience => item !== null);
}

export function parseExperience(
  block: string,
  skillsList: SkillDefinition[] = []
): ParsedProjectOrExperience[] {
  return splitIntoItemBlocks(block)
    .map((item) => parseItemBlock(item, skillsList))
    .filter((item): item is ParsedProjectOrExperience => item !== null);
}

export function parseCertifications(block: string): string[] {
  if (!block || !block.trim()) return [];
  return block
    .split("\n")
    .map((line) => cleanLine(line))
    .filter((line) => line.length >= 3);
}

export function parseAchievements(block: string): string[] {
  if (!block || !block.trim()) return [];
  return block
    .split("\n")
    .map((line) => cleanLine(line))
    .filter((line) => line.length >= 3);
}
