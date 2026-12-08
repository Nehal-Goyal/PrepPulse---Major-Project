import { describe, expect, it } from "vitest";
import questionsData from "../data/questions.json";
import {
  buildProjectPrompts,
  buildQuiz,
  getSkillCoverage,
  gradeMcq,
  type BankQuestion,
} from "@/lib/quiz";

const questionBank = questionsData as BankQuestion[];

function seededRng(seed = 42): () => number {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

describe("quiz builder and grader", () => {
  it("loads 160 questions across 20 skills (4 BASIC + 4 INTERMEDIATE each)", () => {
    expect(questionBank.length).toBe(160);
    const bySkill = new Map<string, { basic: number; intermediate: number }>();
    for (const q of questionBank) {
      const entry = bySkill.get(q.skill) ?? { basic: 0, intermediate: 0 };
      if (q.difficulty === "BASIC") entry.basic += 1;
      else entry.intermediate += 1;
      bySkill.set(q.skill, entry);
    }
    expect(bySkill.size).toBe(20);
    for (const counts of bySkill.values()) {
      expect(counts.basic).toBe(4);
      expect(counts.intermediate).toBe(4);
    }
  });

  it("identifies covered and uncovered skills including aliases like Data Structures -> DSA", () => {
    const coverage = getSkillCoverage(["React", "Data Structures", "Figma"], questionBank);
    expect(coverage.covered.map((c) => c.bankSkill)).toEqual(["React", "DSA"]);
    expect(coverage.uncovered).toEqual(["Figma"]);
  });

  it("spreads questions across claimed skills with no repeats and shuffles options while preserving correct answer", () => {
    const quiz = buildQuiz({
      scopeType: "RESUME",
      difficulty: "MIXED",
      count: 9,
      userSkills: ["Python", "React", "SQL"],
      questionBank,
      rng: seededRng(123),
    });

    expect(quiz).toHaveLength(9);
    const prompts = new Set(quiz.map((q) => q.prompt));
    expect(prompts.size).toBe(9);

    const pythonCount = quiz.filter((q) => q.skillName === "Python").length;
    const reactCount = quiz.filter((q) => q.skillName === "React").length;
    const sqlCount = quiz.filter((q) => q.skillName === "SQL").length;
    expect(pythonCount).toBe(3);
    expect(reactCount).toBe(3);
    expect(sqlCount).toBe(3);

    for (const q of quiz) {
      expect(q.format).toBe("MCQ");
      expect(q.options).toHaveLength(4);
      expect(q.correctIndex).toBeGreaterThanOrEqual(0);
      expect(q.correctIndex).toBeLessThan(4);
      expect(q.sourceLabel).toContain("From your skill:");
    }
  });

  it("respects difficulty filter (BASIC only)", () => {
    const quiz = buildQuiz({
      scopeType: "SKILL",
      difficulty: "BASIC",
      count: 4,
      userSkills: ["Python"],
      questionBank,
      rng: seededRng(7),
    });
    expect(quiz).toHaveLength(4);
    const basicPrompts = new Set(
      questionBank
        .filter((q) => q.skill === "Python" && q.difficulty === "BASIC")
        .map((q) => q.prompt)
    );
    for (const q of quiz) {
      expect(basicPrompts.has(q.prompt)).toBe(true);
    }
  });

  it("builds SELF_RATED project and internship prompts", () => {
    const prompts = buildProjectPrompts({
      id: "claim-1",
      claimType: "INTERNSHIP",
      title: "Backend Intern at FinEdge",
      techSkills: ["Python", "Docker"],
    });
    expect(prompts).toHaveLength(3);
    expect(prompts[0].format).toBe("SELF_RATED");
    expect(prompts[0].prompt).toContain("Backend Intern at FinEdge");
    expect(prompts[1].prompt).toContain("Why did you choose Python");
    expect(prompts[0].sourceLabel).toContain("From your internship:");
  });

  it("grades MCQ answers accurately", () => {
    expect(gradeMcq({ correctIndex: 2 }, 2)).toEqual({ isCorrect: true, points: 1 });
    expect(gradeMcq({ correctIndex: 2 }, 1)).toEqual({ isCorrect: false, points: 0 });
    expect(gradeMcq({ correctIndex: null }, 0)).toEqual({ isCorrect: false, points: 0 });
  });
});
