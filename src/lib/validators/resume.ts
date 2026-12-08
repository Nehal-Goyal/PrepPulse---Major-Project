import { z } from "zod";
import { DOCX_MIME_TYPE, PDF_MIME_TYPE } from "@/lib/parser/extract-text";

export const MAX_RESUME_FILE_BYTES = 4 * 1024 * 1024; // 4 MB
export const ALLOWED_RESUME_MIME_TYPES = new Set([PDF_MIME_TYPE, DOCX_MIME_TYPE]);

export const resumeClaimItemSchema = z.object({
  id: z.string().optional(),
  claimType: z.enum(["PROJECT", "INTERNSHIP", "CERTIFICATION", "ACHIEVEMENT"]),
  title: z.string().trim().min(2, "Title must be at least 2 characters").max(150),
  description: z.string().trim().max(1500).optional().default(""),
  techSkills: z.array(z.string().trim().min(1).max(60)).max(30).optional().default([]),
});

export const confirmResumeClaimsSchema = z.object({
  skills: z
    .array(
      z.object({
        name: z.string().trim().min(1).max(60),
        section: z.string().trim().max(40).optional().default("General"),
        count: z.number().int().min(1).optional().default(1),
      })
    )
    .max(80),
  claims: z.array(resumeClaimItemSchema).max(50),
});

export interface StructuredClaimPayload {
  title: string;
  description: string;
  techSkills: string[];
  section?: string;
  count?: number;
}

export function encodeClaimText(payload: StructuredClaimPayload): string {
  return JSON.stringify(payload);
}

export function decodeClaimText(raw: string): StructuredClaimPayload {
  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object" && typeof parsed.title === "string") {
      return {
        title: parsed.title,
        description: typeof parsed.description === "string" ? parsed.description : "",
        techSkills: Array.isArray(parsed.techSkills)
          ? parsed.techSkills.filter((s: unknown): s is string => typeof s === "string")
          : [],
        section: typeof parsed.section === "string" ? parsed.section : undefined,
        count: typeof parsed.count === "number" ? parsed.count : undefined,
      };
    }
  } catch {
    // Plain text fallback
  }
  return {
    title: raw,
    description: "",
    techSkills: [],
  };
}
