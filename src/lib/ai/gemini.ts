import "server-only";

import { GoogleGenAI } from "@google/genai";
import { z } from "zod";

const geminiSchemaKeys = new Set([
  "$id",
  "$defs",
  "$ref",
  "$anchor",
  "type",
  "format",
  "title",
  "description",
  "enum",
  "items",
  "prefixItems",
  "anyOf",
  "oneOf",
  "properties",
  "additionalProperties",
  "required",
  "propertyOrdering",
]);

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
          responseJsonSchema: toGeminiJsonSchema(z.toJSONSchema(schema)),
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

function toGeminiJsonSchema(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(toGeminiJsonSchema);
  if (!value || typeof value !== "object") return value;

  return Object.fromEntries(
    Object.entries(value).flatMap(([key, child]) => {
      if (!geminiSchemaKeys.has(key)) return [];
      if (key === "type" && child === "integer")
        return [[key, "number"]];
      if (key === "properties" || key === "$defs") {
        return [
          [
            key,
            Object.fromEntries(
              Object.entries(child as Record<string, unknown>).map(
                ([name, property]) => [name, toGeminiJsonSchema(property)],
              ),
            ),
          ],
        ];
      }
      return [[key, toGeminiJsonSchema(child)]];
    }),
  );
}
