const SECTION_SYNONYMS: Array<{ canonical: string; patterns: string[] }> = [
  {
    canonical: "Summary",
    patterns: [
      "summary",
      "career objective",
      "objective",
      "professional summary",
      "profile summary",
      "about me",
    ],
  },
  {
    canonical: "Education",
    patterns: ["education", "academic background", "academics", "qualifications", "academic qualifications"],
  },
  {
    canonical: "Skills",
    patterns: [
      "skills",
      "technical skills",
      "core competencies",
      "technologies",
      "tech stack",
      "programming languages",
      "skills & tools",
    ],
  },
  {
    canonical: "Projects",
    patterns: [
      "projects",
      "academic projects",
      "personal projects",
      "key projects",
      "selected projects",
      "course projects",
    ],
  },
  {
    canonical: "Experience",
    patterns: [
      "experience",
      "internships",
      "internship",
      "work experience",
      "professional experience",
      "internship experience",
      "employment",
    ],
  },
  {
    canonical: "Certifications",
    patterns: [
      "certifications",
      "courses",
      "licenses & certifications",
      "licenses and certifications",
      "certificates",
      "training",
      "certifications & courses",
    ],
  },
  {
    canonical: "Achievements",
    patterns: [
      "achievements",
      "awards",
      "honors",
      "honours",
      "accomplishments",
      "awards & achievements",
    ],
  },
  {
    canonical: "Extracurricular",
    patterns: [
      "extracurricular",
      "extracurricular activities",
      "positions of responsibility",
      "leadership",
      "volunteering",
      "activities",
      "co-curricular activities",
    ],
  },
];

function detectHeading(line: string): string | null {
  const cleaned = line
    .replace(/^[\s\-–—•*#|]+/, "")
    .replace(/[:\s\-–—]+$/, "")
    .trim()
    .toLowerCase();

  if (!cleaned || cleaned.length > 48) return null;

  for (const group of SECTION_SYNONYMS) {
    if (group.patterns.includes(cleaned)) {
      return group.canonical;
    }
  }

  return null;
}

/**
 * Splits normalized resume text into canonical sections using case-insensitive
 * heading and synonym detection.
 */
export function splitSections(text: string): Record<string, string> {
  const lines = text.split("\n");
  const sections: Record<string, string[]> = {};
  let currentSection = "General";

  for (const rawLine of lines) {
    const line = rawLine.trim();
    const heading = detectHeading(line);

    if (heading) {
      currentSection = heading;
      if (!sections[currentSection]) {
        sections[currentSection] = [];
      }
      continue;
    }

    if (!sections[currentSection]) {
      sections[currentSection] = [];
    }
    sections[currentSection].push(rawLine);
  }

  const result: Record<string, string> = {};
  for (const [key, sectionLines] of Object.entries(sections)) {
    const joined = sectionLines.join("\n").trim();
    if (joined.length > 0) {
      result[key] = joined;
    }
  }

  return result;
}
