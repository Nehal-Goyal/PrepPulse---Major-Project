const CORE_RESUME_SECTIONS = new Set([
  "Summary",
  "Education",
  "Skills",
  "Projects",
  "Experience",
  "Certifications",
]);

const EMAIL_REGEX = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i;
const PHONE_REGEX = /(?:\+?\d[\d\s\-()]{8,}\d)/;
const PROFILE_LINK_REGEX = /\b(?:linkedin\.com|github\.com)\b/i;

const RESUME_CAREER_CUES = [
  /\b(?:career\s+objective|professional\s+summary|curriculum\s+vitae|resume)\b/i,
  /\b(?:b\.?\s*tech|b\.?\s*e\.?|m\.?\s*tech|bca|mca|bachelor|master\s+of|cgpa|sgpa|gpa)\b/i,
  /\b(?:internship|intern|work\s+experience|software\s+(?:developer|engineer)|full[- ]?stack|front[- ]?end|back[- ]?end)\b/i,
];

const NON_RESUME_CUES = [
  /\blab\s*(?:file|manual)\b/i,
  /\bexperiment\s*(?:no\.?|number|#)?\s*\d+\b/i,
  /\binstructions\s+for\s+preparing\b/i,
  /\binstructor\s+name\b/i,
  /\bquestion\s+paper\b/i,
  /\btable\s+of\s+contents\b/i,
  /\bchapter\s*[-:]?\s*1\b/i,
  /\btax\s+invoice\b/i,
  /\b(?:assignment|homework)\s*(?:no\.?|number|#)?\s*\d+\b/i,
  /\bsyllabus\b/i,
];

export interface ResumeValidationResult {
  isValidResume: boolean;
  rejectionReason?: string;
}

/**
 * Checks whether extracted document text looks like an actual student/candidate
 * resume rather than a lab manual, assignment, report, or unrelated PDF.
 */
export function validateResumeDocument(
  normalizedText: string,
  sections: Record<string, string>
): ResumeValidationResult {
  const detectedSections = Object.keys(sections).filter((name) => name !== "General");
  const hasCoreSection = detectedSections.some((name) => CORE_RESUME_SECTIONS.has(name));

  let signalScore = 0;
  if (EMAIL_REGEX.test(normalizedText)) signalScore += 2;
  if (PHONE_REGEX.test(normalizedText)) signalScore += 1;
  if (PROFILE_LINK_REGEX.test(normalizedText)) signalScore += 1;
  for (const cue of RESUME_CAREER_CUES) {
    if (cue.test(normalizedText)) signalScore += 1;
  }

  let nonResumeHits = 0;
  for (const cue of NON_RESUME_CUES) {
    if (cue.test(normalizedText)) nonResumeHits += 1;
  }

  const isValid =
    (nonResumeHits >= 2 && detectedSections.length < 3)
      ? false
      : (detectedSections.length >= 2 && hasCoreSection) ||
        (detectedSections.length >= 1 && hasCoreSection && signalScore >= 1) ||
        (signalScore >= 3 && nonResumeHits === 0);

  if (!isValid) {
    return {
      isValidResume: false,
      rejectionReason:
        "This file does not appear to be a resume. Please upload a valid resume containing standard sections (such as Career Objective, Education, Skills, Projects, or Internship/Experience).",
    };
  }

  return { isValidResume: true };
}
