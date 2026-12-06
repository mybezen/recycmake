import "server-only";

import { GoogleGenAI } from "@google/genai";
import { z } from "zod";

export async function generateStructured<TSchema extends z.ZodType>(
  prompt: string,
  schema: TSchema,
  images: { mimeType: string; data: string }[] = [],
): Promise<z.infer<TSchema>> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("AI_NOT_CONFIGURED");

  const ai = new GoogleGenAI({ apiKey });
  let lastError: unknown;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      const response = await ai.models.generateContent({
        model: process.env.GEMINI_MODEL || "gemini-3.8-flash",
        contents: [
          {
            role: "user",
            parts: [
              { text: prompt },
              ...images.map((image) => ({ inlineData: image })),
            ],
          },
        ],
        config: {
          responseMimeType: "application/json",
          responseJsonSchema: z.toJSONSchema(schema),
        },
      });
      return schema.parse(JSON.parse(response.text ?? ""));
    } catch (error) {
      lastError = error;
      if (!(error instanceof SyntaxError) && !(error instanceof z.ZodError))
        throw error;
    }
  }
  throw lastError ?? new Error("AI_OUTPUT_INVALID");
}
