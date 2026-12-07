import { describe, expect, it } from "vitest";
import { calculateEvidenceStrength } from "@/lib/scoring/evidence-strength";

describe("calculateEvidenceStrength", () => {
  it("returns NONE when contribution is empty and there is no evidence", () => {
    const result = calculateEvidenceStrength("", []);
    expect(result.level).toBe("NONE");
    expect(result.label).toBe("None");
    expect(result.variant).toBe("danger");
    expect(result.hasStar).toBe(false);
  });

  it("returns NONE when contribution is null, undefined, or whitespace only", () => {
    expect(calculateEvidenceStrength(null, []).level).toBe("NONE");
    expect(calculateEvidenceStrength(undefined, []).level).toBe("NONE");
    expect(calculateEvidenceStrength("   \n\t  ", []).level).toBe("NONE");
  });

  it("returns SELF_DESCRIBED when contribution is written but no evidence is attached", () => {
    const result = calculateEvidenceStrength(
      "I designed and implemented the authentication endpoints.",
      []
    );
    expect(result.level).toBe("SELF_DESCRIBED");
    expect(result.label).toBe("Self-described");
    expect(result.variant).toBe("warning");
    expect(result.hasStar).toBe(false);
  });

  it("returns EVIDENCED when there is one LINK", () => {
    const result = calculateEvidenceStrength("I built the frontend.", [{ kind: "LINK" }]);
    expect(result.level).toBe("EVIDENCED");
    expect(result.label).toBe("Evidenced");
    expect(result.variant).toBe("success");
    expect(result.hasStar).toBe(false);
  });

  it("returns EVIDENCED when there is one FILE", () => {
    const result = calculateEvidenceStrength("I built the backend.", [{ kind: "FILE" }]);
    expect(result.level).toBe("EVIDENCED");
    expect(result.label).toBe("Evidenced");
    expect(result.variant).toBe("success");
    expect(result.hasStar).toBe(false);
  });

  it("returns EVIDENCED (not STRONG) when multiple evidence items are all the same kind", () => {
    const multipleLinks = calculateEvidenceStrength("I built the app.", [
      { kind: "LINK" },
      { kind: "LINK" },
    ]);
    expect(multipleLinks.level).toBe("EVIDENCED");
    expect(multipleLinks.hasStar).toBe(false);

    const multipleFiles = calculateEvidenceStrength("I built the app.", [
      { kind: "FILE" },
      { kind: "FILE" },
    ]);
    expect(multipleFiles.level).toBe("EVIDENCED");
    expect(multipleFiles.hasStar).toBe(false);
  });

  it("returns EVIDENCED even if contribution text is empty when at least one evidence item exists", () => {
    const result = calculateEvidenceStrength("", [{ kind: "LINK" }]);
    expect(result.level).toBe("EVIDENCED");
  });

  it("returns STRONG with star when there is at least one LINK and one FILE", () => {
    const result = calculateEvidenceStrength("I built and deployed the full stack.", [
      { kind: "LINK" },
      { kind: "FILE" },
    ]);
    expect(result.level).toBe("STRONG");
    expect(result.label).toBe("Strong");
    expect(result.variant).toBe("success");
    expect(result.hasStar).toBe(true);
  });

  it("returns STRONG when there are more than two items spanning both kinds", () => {
    const result = calculateEvidenceStrength("I led the team.", [
      { kind: "LINK" },
      { kind: "LINK" },
      { kind: "FILE" },
    ]);
    expect(result.level).toBe("STRONG");
    expect(result.hasStar).toBe(true);
  });
});
