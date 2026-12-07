export type EvidenceKindType = "LINK" | "FILE";

export type EvidenceStrengthLevel = "NONE" | "SELF_DESCRIBED" | "EVIDENCED" | "STRONG";

export interface EvidenceStrengthResult {
  level: EvidenceStrengthLevel;
  label: "None" | "Self-described" | "Evidenced" | "Strong";
  variant: "danger" | "warning" | "success";
  hasStar: boolean;
  rule: string;
}

/**
 * Computes transparent evidence strength for an experience:
 * - None: no evidence and no contribution text
 * - Self-described: contribution written but no link or file
 * - Evidenced: at least one link or file
 * - Strong: two or more evidence items of different kinds (at least one link and one file)
 */
export function calculateEvidenceStrength(
  contribution: string | null | undefined,
  evidenceItems: ReadonlyArray<{ kind: EvidenceKindType }>
): EvidenceStrengthResult {
  const hasContribution = Boolean(contribution && contribution.trim().length > 0);
  const hasLink = evidenceItems.some((item) => item.kind === "LINK");
  const hasFile = evidenceItems.some((item) => item.kind === "FILE");

  if (hasLink && hasFile) {
    return {
      level: "STRONG",
      label: "Strong",
      variant: "success",
      hasStar: true,
      rule: "Strong: has at least one link and at least one uploaded file.",
    };
  }

  if (evidenceItems.length > 0) {
    return {
      level: "EVIDENCED",
      label: "Evidenced",
      variant: "success",
      hasStar: false,
      rule: "Evidenced: has at least one link or uploaded file. Add both a link and a file for Strong.",
    };
  }

  if (hasContribution) {
    return {
      level: "SELF_DESCRIBED",
      label: "Self-described",
      variant: "warning",
      hasStar: false,
      rule: "Self-described: contribution is written, but no link or file evidence is attached yet.",
    };
  }

  return {
    level: "NONE",
    label: "None",
    variant: "danger",
    hasStar: false,
    rule: "None: no contribution text and no evidence attached.",
  };
}
