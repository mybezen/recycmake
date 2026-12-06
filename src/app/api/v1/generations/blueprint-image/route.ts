import { put } from "@vercel/blob";
import { GoogleGenAI } from "@google/genai";
import { NextResponse } from "next/server";
import { checkAiRateLimit } from "@/lib/rate-limit";
import { blueprintImageRequestSchema } from "@/lib/schemas/ai";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { success: false, error: { code: "VALIDATION_ERROR" } },
      { status: 400 },
    );
  }

  const input = blueprintImageRequestSchema.safeParse(body);
  if (!input.success)
    return NextResponse.json(
      { success: false, error: { code: "VALIDATION_ERROR" } },
      { status: 400 },
    );

  if (!process.env.GEMINI_API_KEY)
    return NextResponse.json(
      { success: false, error: { code: "AI_NOT_CONFIGURED" } },
      { status: 503 },
    );
  if (!process.env.BLOB_READ_WRITE_TOKEN)
    return NextResponse.json(
      { success: false, error: { code: "STORAGE_NOT_CONFIGURED" } },
      { status: 503 },
    );

  let limit;
  try {
    limit = await checkAiRateLimit(request);
  } catch {
    return NextResponse.json(
      { success: false, error: { code: "RATE_LIMIT_UNAVAILABLE" } },
      { status: 503 },
    );
  }
  if (!limit.success)
    return NextResponse.json(
      { success: false, error: { code: "RATE_LIMITED" } },
      { status: 429 },
    );

  const idea = input.data;
  const prompt = `Create a polished, hand-drawn product blueprint illustration for an upcycling project. Show the finished ${idea.title} clearly, with a few clean construction callouts and an exploded view of its parts. Base the design on these available materials: ${idea.materials.join(", ")}. Tools: ${idea.tools.join(", ")}. Making sequence: ${idea.steps.join("; ")}. Approximate size: ${idea.dimensions || "adapt to available materials"}. Difficulty: ${idea.difficulty}. Visual style: precise pencil and ink line art on warm ivory drafting paper, restrained forest-green accents, subtle measurement lines, clean studio lighting, portrait page composition. Show only the craft object and its construction; do not include text, letters, numerals, people, unsafe tools, flames, or sharp close-ups.`;

  try {
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    const response = await ai.interactions.create({
      model: process.env.GEMINI_IMAGE_MODEL || "gemini-3-pro-image-preview",
      input: prompt,
      response_modalities: ["image"],
    });
    const image = response.output_image;
    if (!image?.data) throw new Error("AI_IMAGE_MISSING");

    const contentType =
      image.mime_type === "image/jpeg" ? "image/jpeg" : "image/png";
    const extension = contentType === "image/jpeg" ? "jpg" : "png";
    const blob = await put(
      `blueprints/${crypto.randomUUID()}.${extension}`,
      Buffer.from(image.data, "base64"),
      {
        access: "public",
        contentType,
        cacheControlMaxAge: 60 * 60 * 24 * 30,
      },
    );
    return NextResponse.json({
      success: true,
      data: { imageUrl: blob.url },
    });
  } catch {
    return NextResponse.json(
      { success: false, error: { code: "AI_FAILED" } },
      { status: 502 },
    );
  }
}
