import type {
  BankQuestion,
  BuiltQuizQuestion,
  ProjectPromptInput,
  QuizDifficultyFilter,
  QuizScopeType,
} from "./types";

const SKILL_BANK_ALIASES: Record<string, string> = {
  "data structures": "DSA",
  "data structures and algorithms": "DSA",
  algorithms: "DSA",
  dsa: "DSA",
  "object-oriented programming": "OOP",
  oop: "OOP",
  oops: "OOP",
  reactjs: "React",
  "react.js": "React",
  nodejs: "Node.js",
  "node.js": "Node.js",
  rest: "REST APIs",
  "restful api": "REST APIs",
  "restful apis": "REST APIs",
  "rest apis": "REST APIs",
};

export function resolveBankSkillName(
  skillName: string,
  bankSkills: Set<string>
): string | null {
  const trimmed = skillName.trim();
  if (!trimmed) return null;

  const lower = trimmed.toLowerCase();
  const mapped = SKILL_BANK_ALIASES[lower];
  if (mapped && bankSkills.has(mapped)) {
    return mapped;
  }

  for (const bankSkill of bankSkills) {
    if (bankSkill.toLowerCase() === lower) {
      return bankSkill;
    }
  }

  return null;
}

export function getSkillCoverage(
  userSkills: string[],
  questionBank: BankQuestion[]
): {
  covered: Array<{ userSkill: string; bankSkill: string }>;
  uncovered: string[];
} {
  const bankSkills = new Set(questionBank.map((q) => q.skill));
  const covered: Array<{ userSkill: string; bankSkill: string }> = [];
  const uncovered: string[] = [];

  for (const sk of userSkills) {
    const match = resolveBankSkillName(sk, bankSkills);
    if (match) {
      covered.push({ userSkill: sk, bankSkill: match });
    } else {
      uncovered.push(sk);
    }
  }

  return { covered, uncovered };
}

function shuffleWithIndexTracking(
  options: string[],
  correctIndex: number,
  rng: () => number
): { options: string[]; correctIndex: number } {
  const tagged = options.map((text, idx) => ({
    text,
    isCorrect: idx === correctIndex,
  }));

  for (let i = tagged.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [tagged[i], tagged[j]] = [tagged[j], tagged[i]];
  }

  return {
    options: tagged.map((t) => t.text),
    correctIndex: tagged.findIndex((t) => t.isCorrect),
  };
}

export function buildProjectPrompts(
  project: ProjectPromptInput
): BuiltQuizQuestion[] {
  const prompts: BuiltQuizQuestion[] = [];
  const sourceLabel =
    project.claimType === "INTERNSHIP"
      ? `From your internship: ${project.title}`
      : `From your project: ${project.title}`;

  if (project.claimType === "INTERNSHIP") {
    prompts.push({
      format: "SELF_RATED",
      skillName: project.techSkills[0] ?? "Experience",
      prompt: `What exactly was your role in ${project.title}, and what concrete outcome did you deliver?`,
      options: null,
      correctIndex: null,
      explanation:
        "Be ready to state your specific responsibilities, the tools you used, and a measurable or observable result.",
      sourceLabel,
      sourceClaimId: project.id,
    });
  } else {
    prompts.push({
      format: "SELF_RATED",
      skillName: project.techSkills[0] ?? "Project",
      prompt: `Walk through how ${project.title} works end to end and the hardest technical tradeoff you made.`,
      options: null,
      correctIndex: null,
      explanation:
        "Explain the architecture, data flow, and why you chose one approach over alternatives.",
      sourceLabel,
      sourceClaimId: project.id,
    });
  }

  for (const tech of project.techSkills.slice(0, 2)) {
    prompts.push({
      format: "SELF_RATED",
      skillName: tech,
      prompt: `Why did you choose ${tech} in ${project.title} instead of an alternative?`,
      options: null,
      correctIndex: null,
      explanation: `Connect ${tech}'s strengths directly to the requirements or constraints of ${project.title}.`,
      sourceLabel,
      sourceClaimId: project.id,
    });
  }

  return prompts;
}

export function buildQuiz(params: {
  scopeType: QuizScopeType;
  difficulty: QuizDifficultyFilter;
  count: number;
  userSkills: string[];
  questionBank: BankQuestion[];
  projectInput?: ProjectPromptInput;
  rng?: () => number;
}): BuiltQuizQuestion[] {
  const {
    scopeType,
    difficulty,
    count,
    userSkills,
    questionBank,
    projectInput,
    rng = Math.random,
  } = params;

  const result: BuiltQuizQuestion[] = [];

  if (scopeType === "PROJECT" && projectInput) {
    const selfRated = buildProjectPrompts(projectInput);
    result.push(...selfRated.slice(0, Math.min(3, count)));
  }

  const remainingSlots = Math.max(0, count - result.length);
  if (remainingSlots === 0) {
    return result;
  }

  const bankSkills = new Set(questionBank.map((q) => q.skill));
  const targetSkillPairs: Array<{ displayName: string; bankSkill: string }> = [];
  const seenBankSkills = new Set<string>();

  const candidateSkills =
    scopeType === "PROJECT" && projectInput && projectInput.techSkills.length > 0
      ? projectInput.techSkills
      : userSkills;

  for (const rawSkill of candidateSkills) {
    const resolved = resolveBankSkillName(rawSkill, bankSkills);
    if (resolved && !seenBankSkills.has(resolved)) {
      seenBankSkills.add(resolved);
      targetSkillPairs.push({ displayName: rawSkill, bankSkill: resolved });
    }
  }

  if (targetSkillPairs.length === 0) {
    return result;
  }

  // Group eligible questions by bankSkill
  const buckets = new Map<string, BankQuestion[]>();
  for (const { bankSkill } of targetSkillPairs) {
    const eligible = questionBank.filter((q) => {
      if (q.skill !== bankSkill) return false;
      if (difficulty === "MIXED") return true;
      return q.difficulty === difficulty;
    });

    // Shuffle within each skill bucket
    const copy = [...eligible];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    if (copy.length > 0) {
      buckets.set(bankSkill, copy);
    }
  }

  // Round-robin pick across skills with no repeats
  const pickedIds = new Set<string>();
  const cursors = new Map<string, number>();

  let madeProgress = true;
  while (result.length < count && madeProgress) {
    madeProgress = false;
    for (const { displayName, bankSkill } of targetSkillPairs) {
      if (result.length >= count) break;
      const pool = buckets.get(bankSkill);
      if (!pool) continue;

      let idx = cursors.get(bankSkill) ?? 0;
      while (idx < pool.length && pickedIds.has(pool[idx].id)) {
        idx++;
      }

      if (idx < pool.length) {
        const q = pool[idx];
        pickedIds.add(q.id);
        cursors.set(bankSkill, idx + 1);
        madeProgress = true;

        const shuffled = shuffleWithIndexTracking(q.options, q.correctIndex, rng);
        result.push({
          format: "MCQ",
          skillName: displayName,
          prompt: q.prompt,
          options: shuffled.options,
          correctIndex: shuffled.correctIndex,
          explanation: q.explanation,
          sourceLabel: `From your skill: ${displayName}`,
        });
      }
    }
  }

  return result;
}

export function gradeMcq(
  question: { correctIndex: number | null },
  answerIndex: number
): { isCorrect: boolean; points: number } {
  if (question.correctIndex === null || answerIndex < 0) {
    return { isCorrect: false, points: 0 };
  }
  const isCorrect = answerIndex === question.correctIndex;
  return {
    isCorrect,
    points: isCorrect ? 1 : 0,
  };
}

export * from "./types";
