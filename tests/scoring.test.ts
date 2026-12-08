import { describe, expect, it } from "vitest";
import {
  readinessScore,
  skillConfidence,
  suggestRetestDate,
} from "@/lib/scoring/confidence";
import { matchClaimsToExperiences } from "@/lib/scoring/claim-matching";

describe("skillConfidence", () => {
  it("returns 0 and Weak when there are no attempts", () => {
    const res = skillConfidence([]);
    expect(res.score).toBe(0);
    expect(res.label).toBe("Weak");
    expect(res.attemptedCount).toBe(0);
    expect(res.lastAttemptDate).toBeNull();
  });

  it("uses 100% of a single attempt", () => {
    const res = skillConfidence([
      { attemptDate: "2026-01-10T10:00:00Z", pointsEarned: 3.5, attemptedCount: 5 },
    ]);
    expect(res.score).toBe(70);
    expect(res.label).toBe("Strong");
    expect(res.attemptedCount).toBe(5);
  });

  it("weights latest 2 attempts as 60% latest and 40% previous, ignoring older attempts", () => {
    const res = skillConfidence([
      { attemptDate: "2026-01-01T10:00:00Z", pointsEarned: 0, attemptedCount: 5 }, // ignored
      { attemptDate: "2026-01-05T10:00:00Z", pointsEarned: 2, attemptedCount: 4 }, // 50% (previous)
      { attemptDate: "2026-01-10T10:00:00Z", pointsEarned: 4, attemptedCount: 5 }, // 80% (latest)
    ]);
    // 80 * 0.6 + 50 * 0.4 = 48 + 20 = 68
    expect(res.score).toBe(68);
    expect(res.label).toBe("Developing");
    expect(res.attemptedCount).toBe(14);
  });

  it("assigns Weak (<40), Developing (40-69), and Strong (>=70) labels", () => {
    expect(
      skillConfidence([{ attemptDate: "2026-01-01", pointsEarned: 39, attemptedCount: 100 }]).label
    ).toBe("Weak");
    expect(
      skillConfidence([{ attemptDate: "2026-01-01", pointsEarned: 40, attemptedCount: 100 }]).label
    ).toBe("Developing");
    expect(
      skillConfidence([{ attemptDate: "2026-01-01", pointsEarned: 69, attemptedCount: 100 }]).label
    ).toBe("Developing");
    expect(
      skillConfidence([{ attemptDate: "2026-01-01", pointsEarned: 70, attemptedCount: 100 }]).label
    ).toBe("Strong");
  });
});

describe("readinessScore", () => {
  it("computes the 50/30/20 weighted score and returns its three parts", () => {
    const res = readinessScore({
      averageSkillConfidence: 80, // 40 pts
      totalResumeClaims: 4,
      evidencedResumeClaims: 2, // 50% -> 15 pts
      totalUserSkills: 10,
      skillsWithExperience: 5, // 50% -> 10 pts
    });
    expect(res.score).toBe(65);
    expect(res.parts.confidencePoints).toBe(40);
    expect(res.parts.claimsPoints).toBe(15);
    expect(res.parts.experiencePoints).toBe(10);
  });

  it("handles zero denominators safely", () => {
    const res = readinessScore({
      averageSkillConfidence: 0,
      totalResumeClaims: 0,
      evidencedResumeClaims: 0,
      totalUserSkills: 0,
      skillsWithExperience: 0,
    });
    expect(res.score).toBe(0);
  });
});

describe("suggestRetestDate", () => {
  it("adds 2 days for Weak, 5 days for Developing, and 14 days for Strong", () => {
    const base = "2026-03-01T00:00:00.000Z";
    expect(suggestRetestDate(25, base).toISOString()).toBe("2026-03-03T00:00:00.000Z");
    expect(suggestRetestDate(55, base).toISOString()).toBe("2026-03-06T00:00:00.000Z");
    expect(suggestRetestDate(85, base).toISOString()).toBe("2026-03-15T00:00:00.000Z");
  });
});

describe("matchClaimsToExperiences", () => {
  const experiences = [
    {
      id: "exp-1",
      type: "PROJECT",
      title: "Campus Queue & Lab Slot Booking System",
      skills: ["Next.js", "TypeScript", "PostgreSQL"],
      hasEvidence: true,
    },
    {
      id: "exp-2",
      type: "INTERNSHIP",
      title: "Backend Engineering Intern",
      skills: ["Python", "FastAPI", "Docker"],
      hasEvidence: false,
    },
  ];

  it("matches claims by title similarity and skill overlap, leaving unrelated claims unmatched", () => {
    const result = matchClaimsToExperiences(
      [
        {
          id: "c-1",
          claimType: "PROJECT",
          title: "Campus Queue Booking System",
          description: "",
          techSkills: ["Next.js"],
        },
        {
          id: "c-2",
          claimType: "INTERNSHIP",
          title: "Cloud Platform Trainee",
          description: "",
          techSkills: ["Python", "FastAPI", "Docker"],
        },
        {
          id: "c-3",
          claimType: "PROJECT",
          title: "Unrelated Mobile Game",
          description: "",
          techSkills: ["Unity", "C#"],
        },
      ],
      experiences
    );

    expect(result.matched).toHaveLength(2);
    expect(result.matched[0].experienceId).toBe("exp-1");
    expect(result.matched[0].reason).toBe("title");
    expect(result.matched[1].experienceId).toBe("exp-2");
    expect(result.matched[1].reason).toBe("skills");
    expect(result.unmatched.map((c) => c.id)).toEqual(["c-3"]);
  });
});
