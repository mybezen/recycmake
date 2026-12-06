import { NextResponse } from "next/server";
import { generateStructured } from "@/lib/ai/gemini";
import { checkAiRateLimit } from "@/lib/rate-limit";
import {
  generatedIdeasSchema,
  ideaGenerationRequestSchema,
} from "@/lib/schemas/ai";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: "Request body must be JSON.",
        },
      },
      { status: 400 },
    );
  }
  const input = ideaGenerationRequestSchema.safeParse(body);
  if (!input.success)
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: "Check the material and preference fields, then try again.",
        },
      },
      { status: 400 },
    );

  let limit: Awaited<ReturnType<typeof checkAiRateLimit>>;
  try {
    limit = await checkAiRateLimit(request);
  } catch {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "SERVICE_NOT_CONFIGURED",
          message:
            "AI request limits are not configured. Add the Upstash REST URL and token to .env.local.",
        },
      },
      { status: 503 },
    );
  }
  if (!limit.success)
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "RATE_LIMITED",
          message: "AI request limit reached. Try again later.",
        },
      },
      {
        status: 429,
        headers: {
          "Retry-After": String(
            Math.max(1, Math.ceil((limit.reset - Date.now()) / 1000)),
          ),
        },
      },
    );

  const { language, goal, budget, difficulty, experience, materials } =
    input.data;
  const prompt = `${language === "id" ? "Buat" : "Create"} 3 to 5 realistic upcycling product ideas, in ${language === "id" ? "Bahasa Indonesia" : "English"}. Use these available materials: ${JSON.stringify(materials)}. Product goal: ${goal}. Budget ceiling in IDR: ${budget}. Requested difficulty: ${difficulty}. User experience: ${experience}. Return a JSON object with an ideas array. For each idea include product_name, description, category (choose one of Dekorasi, Penyimpanan, Aksesori, Furnitur ringan, Alat bantu), difficulty (Mudah, Sedang, Sulit), dimensions, estimated_time_minutes, estimated_cost (amount, currency IDR, is_estimate true, assumptions), materials (name, quantity, unit), tools, steps (order, title, description; at least 3), safety_notes, and eco_impact (items_reused, co2e_avoided_kg, is_estimate true, assumptions). Match the requested language for every free-text field. Treat cost and emissions as estimates and explain assumptions. Never suggest flames, heated objects, nails, blades, utility knives, power tools, melting plastic, unsafe electrical work, toxic materials, or cutting without adult help. Prefer ideas that need only safe household tools; tell the user to ask an adult for help with any cutting and cover sharp edges. Only combine materials the user has, plus ordinary low-cost supplies.`;
  try {
    const data = await generateStructured(prompt, generatedIdeasSchema);
    return NextResponse.json({
      success: true,
      data,
      message: "Ideas generated.",
    });
  } catch (error) {
    if (error instanceof Error && error.message === "AI_NOT_CONFIGURED")
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "AI_NOT_CONFIGURED",
            message: "Add GEMINI_API_KEY to .env.local to generate ideas.",
          },
        },
        { status: 503 },
      );
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "AI_FAILED",
          message: "Idea generation failed. Please try again.",
        },
      },
      { status: 502 },
    );
  }
}
