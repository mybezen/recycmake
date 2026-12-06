import { NextResponse } from "next/server";
import { z } from "zod";
import { generateStructured } from "@/lib/ai/gemini";
import { materialAnalysisSchema } from "@/lib/schemas/ai";
import { checkAiRateLimit } from "@/lib/rate-limit";

const languageSchema = z.enum(["id", "en"]);
const allowedTypes = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_PHOTO_BYTES = 5 * 1024 * 1024;

export async function POST(request: Request) {
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json(
      {
        success: false,
        error: { code: "VALIDATION_ERROR", message: "Invalid form data." },
      },
      { status: 400 },
    );
  }

  const language = languageSchema.safeParse(form.get("language"));
  const photos = form.getAll("photos");
  if (
    !language.success ||
    photos.length < 1 ||
    photos.length > 3 ||
    photos.some(
      (photo) =>
        !(photo instanceof File) ||
        !allowedTypes.has(photo.type) ||
        photo.size <= 0 ||
        photo.size > MAX_PHOTO_BYTES,
    )
  ) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "UPLOAD_INVALID",
          message: "Choose 1 to 3 JPG, PNG or WebP photos up to 5 MB each.",
        },
      },
      { status: 400 },
    );
  }
  const files = photos as File[];
  const signatures = await Promise.all(files.map(hasAllowedImageSignature));
  if (signatures.some((valid) => !valid))
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "UPLOAD_INVALID",
          message: "The photo content does not match its file type.",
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
  if (!limit.success) {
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
  }

  try {
    const images = await Promise.all(
      files.map(async (file) => ({
        mimeType: file.type,
        data: Buffer.from(await file.arrayBuffer()).toString("base64"),
      })),
    );
    const prompt =
      language.data === "id"
        ? "Periksa foto barang bekas. Identifikasi hanya material yang terlihat jelas dan mungkin bisa digunakan ulang. Jangan menebak benda tersembunyi. Berikan nama material singkat, jumlah perkiraan, dan confidence 0-100. Jangan menyarankan praktik berbahaya."
        : "Inspect the used-item photos. Identify only visible materials that could reasonably be reused. Do not guess hidden items. Return a short material name, estimated quantity, and confidence from 0 to 100. Do not suggest hazardous practices.";
    const data = await generateStructured(
      prompt,
      materialAnalysisSchema,
      images,
    );
    return NextResponse.json({
      success: true,
      data,
      message: "Materials analyzed.",
    });
  } catch (error) {
    if (error instanceof Error && error.message === "AI_NOT_CONFIGURED") {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "AI_NOT_CONFIGURED",
            message:
              "Add GEMINI_API_KEY to .env.local to enable photo analysis.",
          },
        },
        { status: 503 },
      );
    }
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "AI_FAILED",
          message: "Photo analysis failed. Please try again.",
        },
      },
      { status: 502 },
    );
  }
}

async function hasAllowedImageSignature(file: File) {
  const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  if (file.type === "image/jpeg")
    return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  if (file.type === "image/png")
    return bytes.slice(0, 8).join(",") === "137,80,78,71,13,10,26,10";
  return (
    file.type === "image/webp" &&
    String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" &&
    String.fromCharCode(...bytes.slice(8, 12)) === "WEBP"
  );
}
