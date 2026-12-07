import { z } from "zod";

export const EXPERIENCE_TYPES = [
  "PROJECT",
  "INTERNSHIP",
  "HACKATHON",
  "CERTIFICATION",
  "EXTRACURRICULAR",
  "OTHER",
] as const;

export type ExperienceTypeValue = (typeof EXPERIENCE_TYPES)[number];

export const EXPERIENCE_TYPE_LABELS: Record<ExperienceTypeValue, string> = {
  PROJECT: "Project",
  INTERNSHIP: "Internship",
  HACKATHON: "Hackathon",
  CERTIFICATION: "Certification",
  EXTRACURRICULAR: "Extracurricular",
  OTHER: "Other",
};

export const experienceInputSchema = z
  .object({
    type: z.enum(EXPERIENCE_TYPES),
    title: z
      .string()
      .trim()
      .min(2, "Title must be at least 2 characters")
      .max(120, "Title must be 120 characters or fewer"),
    organisation: z
      .string()
      .trim()
      .max(120, "Organisation must be 120 characters or fewer")
      .optional()
      .or(z.literal("")),
    startDate: z.string().optional().or(z.literal("")),
    endDate: z.string().optional().or(z.literal("")),
    description: z
      .string()
      .trim()
      .min(10, "Short description must be at least 10 characters")
      .max(1000, "Short description must be 1000 characters or fewer"),
    contribution: z
      .string()
      .trim()
      .min(30, "My contribution must be at least 30 characters")
      .max(2000, "My contribution must be 2000 characters or fewer"),
    outcome: z
      .string()
      .trim()
      .max(1000, "Outcome or impact must be 1000 characters or fewer")
      .optional()
      .or(z.literal("")),
    skillIds: z.array(z.string().min(1)).max(30, "Select at most 30 skills"),
  })
  .refine(
    (data) => {
      if (!data.startDate || !data.endDate) return true;
      return new Date(data.startDate) <= new Date(data.endDate);
    },
    {
      message: "End date cannot be earlier than start date",
      path: ["endDate"],
    }
  );

export const linkEvidenceSchema = z.object({
  label: z
    .string()
    .trim()
    .min(2, "Label must be at least 2 characters")
    .max(80, "Label must be 80 characters or fewer"),
  url: z
    .string()
    .trim()
    .url("Enter a valid URL (including https://)")
    .refine((val) => val.startsWith("http://") || val.startsWith("https://"), {
      message: "URL must start with http:// or https://",
    }),
});

export const createSkillSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Skill name is required")
    .max(60, "Skill name must be 60 characters or fewer"),
  category: z
    .string()
    .trim()
    .min(1)
    .max(50)
    .optional()
    .default("Other"),
});

export const MAX_EVIDENCE_FILE_BYTES = 4 * 1024 * 1024; // 4 MB
export const ALLOWED_EVIDENCE_MIME_TYPES = new Set([
  "application/pdf",
  "image/png",
  "image/jpeg",
]);
