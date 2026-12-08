export type QuizDifficulty = "BASIC" | "INTERMEDIATE";
export type QuizDifficultyFilter = "BASIC" | "INTERMEDIATE" | "MIXED";
export type QuizScopeType = "RESUME" | "SKILL" | "PROJECT";

export interface BankQuestion {
  id: string;
  skill: string;
  difficulty: QuizDifficulty;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  reviewed?: boolean;
}

export interface BuiltQuizQuestion {
  format: "MCQ" | "SELF_RATED";
  skillName: string;
  prompt: string;
  options: string[] | null;
  correctIndex: number | null;
  explanation: string | null;
  sourceLabel: string;
  sourceClaimId?: string;
}

export interface ProjectPromptInput {
  id?: string;
  claimType: "PROJECT" | "INTERNSHIP";
  title: string;
  techSkills: string[];
}
