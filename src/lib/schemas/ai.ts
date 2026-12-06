import { z } from "zod";

export const materialAnalysisSchema = z.object({
  materials: z
    .array(
      z.object({
        name: z.string().trim().min(1).max(80),
        quantity: z.number().int().min(1).max(1000),
        confidence: z.number().min(0).max(100),
      }),
    )
    .min(1)
    .max(20),
});

export const ideaGenerationRequestSchema = z.object({
  language: z.enum(["id", "en"]),
  goal: z.string().trim().min(2).max(120),
  budget: z.number().int().min(0).max(100_000_000),
  difficulty: z.enum(["Mudah", "Sedang", "Sulit"]),
  experience: z.string().trim().min(1).max(40),
  materials: z
    .array(
      z.object({
        name: z.string().trim().min(1).max(80),
        quantity: z.number().int().min(1).max(1000),
      }),
    )
    .min(1)
    .max(20),
});

export const generatedIdeasSchema = z.object({
  ideas: z
    .array(
      z.object({
        product_name: z.string().trim().min(2).max(100),
        description: z.string().trim().min(8).max(500),
        category: z.enum([
          "Dekorasi",
          "Penyimpanan",
          "Aksesori",
          "Furnitur ringan",
          "Alat bantu",
        ]),
        difficulty: z.enum(["Mudah", "Sedang", "Sulit"]),
        dimensions: z.string().trim().min(2).max(120),
        estimated_time_minutes: z.number().int().min(1).max(100_000),
        estimated_cost: z.object({
          amount: z.number().int().min(0),
          currency: z.literal("IDR"),
          is_estimate: z.literal(true),
          assumptions: z.string().min(5).max(300),
        }),
        materials: z
          .array(
            z.object({
              name: z.string().min(1).max(100),
              quantity: z.number().positive().max(1000),
              unit: z.string().min(1).max(40),
            }),
          )
          .min(1)
          .max(20),
        tools: z.array(z.string().min(1).max(100)).max(20),
        steps: z
          .array(
            z.object({
              order: z.number().int().positive(),
              title: z.string().min(2).max(120),
              description: z.string().min(2).max(500),
            }),
          )
          .min(3)
          .max(20),
        safety_notes: z.array(z.string().min(4).max(300)).min(1).max(10),
        eco_impact: z.object({
          items_reused: z.number().int().min(0).max(10_000),
          co2e_avoided_kg: z.number().min(0).max(100_000),
          is_estimate: z.literal(true),
          assumptions: z.string().min(5).max(300),
        }),
      }),
    )
    .min(3)
    .max(5),
});

export const blueprintImageRequestSchema = z.object({
  language: z.enum(["id", "en"]),
  title: z.string().trim().min(2).max(100),
  description: z.string().trim().min(8).max(500),
  category: z.string().trim().min(2).max(60),
  difficulty: z.enum(["Mudah", "Sedang", "Sulit"]),
  dimensions: z.string().trim().max(120),
  materials: z.array(z.string().trim().min(1).max(150)).min(1).max(20),
  tools: z.array(z.string().trim().min(1).max(100)).max(20),
  steps: z.array(z.string().trim().min(1).max(500)).min(3).max(20),
});

export const blueprintImageApiResponseSchema = z.object({
  success: z.literal(true),
  data: z.object({
    imageUrl: z.union([z.string().url(), z.string().regex(/^\/(?!\/)/)]),
  }),
});

export type GeneratedIdeas = z.infer<typeof generatedIdeasSchema>;
export const analysisApiResponseSchema = z.object({
  success: z.literal(true),
  data: materialAnalysisSchema,
});
export const ideasApiResponseSchema = z.object({
  success: z.literal(true),
  data: generatedIdeasSchema,
});
export const apiErrorSchema = z.object({
  success: z.literal(false),
  error: z.object({ code: z.string(), message: z.string() }),
});
