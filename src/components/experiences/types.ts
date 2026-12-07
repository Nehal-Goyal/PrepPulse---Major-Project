import type { ExperienceTypeValue } from "@/lib/validators/experience";
import type { EvidenceKindType } from "@/lib/scoring/evidence-strength";

export interface SkillItem {
  id: string;
  name: string;
  category: string;
}

export interface EvidenceItem {
  id: string;
  experienceId: string;
  kind: EvidenceKindType;
  label: string;
  url: string;
  createdAt: string;
}

export interface ExperienceItem {
  id: string;
  type: ExperienceTypeValue;
  title: string;
  organisation: string | null;
  startDate: string | null;
  endDate: string | null;
  description: string;
  contribution: string;
  outcome: string | null;
  createdAt: string;
  experienceSkills: Array<{
    skill: SkillItem;
  }>;
  evidence: EvidenceItem[];
}
