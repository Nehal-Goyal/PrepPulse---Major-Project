import { z } from "zod";

export const createQuizSchema = z.object({
  scopeType: z.enum(["RESUME", "SKILL", "PROJECT"]),
  scopeId: z.string().trim().optional().nullable(),
  skillIds: z.array(z.string().min(1)).max(30).optional(),
  difficulty: z.enum(["BASIC", "INTERMEDIATE", "MIXED"]),
  count: z.union([z.literal(5), z.literal(10), z.literal(15)]),
});

export const submitQuizAnswerSchema = z.object({
  questionId: z.string().min(1),
  answerIndex: z.number().int().min(0).max(3).optional(),
  selfRating: z
    .union([z.literal(0), z.literal(0.5), z.literal(1)])
    .optional(),
});

export const submitQuizSchema = z.object({
  answers: z.array(submitQuizAnswerSchema).min(1, "Answer at least one question"),
});
