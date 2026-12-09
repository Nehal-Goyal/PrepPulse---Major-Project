export interface SkillDefinition {
  name: string;
  category: string;
  aliases: string[];
}

export interface MatchedSkill {
  name: string;
  category: string;
  section: string;
  count: number;
  matchType: "exact" | "fuzzy";
}

export interface ParsedProjectOrExperience {
  title: string;
  techSkills: string[];
  description: string;
}

export interface ParsedResumeResult {
  redactedText: string;
  isScanned: boolean;
  isValidResume: boolean;
  rejectionReason?: string;
  isLowExtraction: boolean;
  sections: Record<string, string>;
  skills: MatchedSkill[];
  projects: ParsedProjectOrExperience[];
  internships: ParsedProjectOrExperience[];
  certifications: string[];
  achievements: string[];
}
