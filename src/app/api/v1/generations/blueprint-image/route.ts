import { get, put } from "@vercel/blob";
import { Redis } from "@upstash/redis";
import { NextResponse } from "next/server";
import { z } from "zod";
import { checkAiRateLimit } from "@/lib/rate-limit";
import { blueprintImageRequestSchema } from "@/lib/schemas/ai";

export async function GET(request: Request) {
  const pathname = new URL(request.url).searchParams.get("pathname") ?? "";
  if (!/^blueprints\/[0-9a-f-]+\.(?:png|jpg|svg)$/i.test(pathname))
    return new Response("Not found", { status: 404 });
  try {
    const blob = await get(pathname, { access: "private" });
    if (!blob || blob.statusCode !== 200)
      return new Response("Not found", { status: 404 });
    return new Response(blob.stream, {
      headers: {
        "Content-Type": blob.blob.contentType,
        "Cache-Control": "private, max-age=3600",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new Response("Image unavailable", { status: 503 });
  }
}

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

  const accounts = z
    .array(
      z.object({
        accountId: z.string().min(1),
        apiToken: z.string().min(1),
      }),
    )
    .min(1)
    .max(20)
    .safeParse(parseCloudflareAccounts());
  if (!accounts.success)
    return NextResponse.json(
      { success: false, error: { code: "CLOUDFLARE_NOT_CONFIGURED" } },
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
  const complex =
    idea.difficulty === "Sulit" ||
    idea.steps.length >= 7 ||
    idea.materials.length >= 5;
  const model = complex
    ? "@cf/leonardo/phoenix-1.0"
    : "@cf/black-forest-labs/flux-1-schnell";
  const prompt =
    `A single finished ${idea.title}, ${idea.description}. Match the named product and construction steps exactly; do not substitute a different product or accessory. A realistic handmade upcycled product made from ${idea.materials.join(", ")}, using ${idea.tools.join(", ")}. Approximate dimensions: ${idea.dimensions || "adapt to materials"}. Show one complete object only, centered, on warm ivory drafting paper with forest-green pencil-and-ink styling. No text, labels, numbers, steps, extra objects, or alternate versions.`.slice(
      0,
      2048,
    );

  try {
    const redis = new Redis({
      url: process.env.UPSTASH_REDIS_REST_URL!,
      token: process.env.UPSTASH_REDIS_REST_TOKEN!,
    });
    const index = await redis.incr(`remake:blueprint:account:${model}`);
    const response = await fetch(
      `https://api.cloudflare.com/client/v4/accounts/${accounts.data[(index - 1) % accounts.data.length].accountId}/ai/run/${model}`,
      cloudflareRequest(
        accounts.data[(index - 1) % accounts.data.length],
        model,
        prompt,
        complex,
      ),
    );
    let modelResponse = response;
    for (
      let offset = 1;
      modelResponse.status === 429 && offset < accounts.data.length;
      offset++
    ) {
      const account =
        accounts.data[(index - 1 + offset) % accounts.data.length];
      modelResponse = await fetch(
        `https://api.cloudflare.com/client/v4/accounts/${account.accountId}/ai/run/${model}`,
        cloudflareRequest(account, model, prompt, complex),
      );
    }
    if (!modelResponse.ok) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: modelResponse.status === 429 ? "RATE_LIMITED" : "AI_FAILED",
          },
        },
        { status: modelResponse.status === 429 ? 429 : 502 },
      );
    }

    const resultType = modelResponse.headers.get("content-type") ?? "";
    let imageData: Buffer;
    let contentType: string;
    if (resultType.startsWith("image/")) {
      contentType = resultType.split(";")[0];
      imageData = Buffer.from(await modelResponse.arrayBuffer());
    } else {
      const output = (await modelResponse.json()) as {
        result?: { image?: string };
      };
      if (!output.result?.image) throw new Error("AI_IMAGE_MISSING");
      contentType = "image/jpeg";
      imageData = Buffer.from(output.result.image, "base64");
    }
    if (!imageData.length || !["image/jpeg", "image/png"].includes(contentType))
      throw new Error("AI_IMAGE_INVALID");
    imageData = Buffer.from(createBlueprintSvg(idea, imageData, contentType));
    contentType = "image/svg+xml";
    const extension = "svg";
    const pathname = `blueprints/${crypto.randomUUID()}.${extension}`;
    await put(pathname, imageData, {
      access: "private",
      contentType,
      cacheControlMaxAge: 60 * 60 * 24 * 30,
    });
    return NextResponse.json({
      success: true,
      data: {
        imageUrl: `/api/v1/generations/blueprint-image?pathname=${pathname}`,
      },
    });
  } catch {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "AI_FAILED",
        },
      },
      { status: 502 },
    );
  }
}

function parseCloudflareAccounts() {
  try {
    return JSON.parse(process.env.CLOUDFLARE_AI_ACCOUNTS ?? "null");
  } catch {
    return null;
  }
}

function createBlueprintSvg(
  idea: z.infer<typeof blueprintImageRequestSchema>,
  image: Buffer,
  imageType: string,
) {
  const id = idea.language === "id";
  const parts: string[] = [];
  let y = 38;
  const heading = id ? "DAFTAR BAHAN" : "MATERIALS";
  const stepsHeading = id ? "LANGKAH PEMBUATAN" : "BUILD STEPS";
  const resultHeading = id ? "HASIL AKHIR" : "FINAL RESULT";
  const titleLines = wrapSvgText(idea.title, 46);
  const materialRows = Math.ceil(idea.materials.length / 3);
  const height =
    250 +
    materialRows * 96 +
    idea.steps.reduce((total, step) => {
      const references = materialsForStep(step, idea.materials);
      return (
        total +
        Math.max(
          118,
          72 + wrapSvgText(step, 58).length * 26 + (references.length ? 30 : 0),
        )
      );
    }, 0) +
    390;
  parts.push(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 ${height}" width="960" height="${height}" style="font-family:Arial,sans-serif;background:#f8f6ed;color:#172b22">`,
  );
  parts.push(`<rect width="960" height="${height}" fill="#f8f6ed"/>`);
  parts.push(
    `<text x="40" y="${y}" font-size="14" font-weight="700" letter-spacing="2" fill="#588157">RE:MAKE / BLUEPRINT</text>`,
  );
  y += 50;
  parts.push(svgText(40, y, titleLines, 36, 42, "#172b22", 700));
  y += titleLines.length * 42 + 24;
  parts.push(
    `<text x="40" y="${y}" font-size="18" font-weight="700" fill="#344e41">${heading}</text>`,
  );
  y += 24;
  idea.materials.forEach((material, index) => {
    const col = index % 3;
    const row = Math.floor(index / 3);
    const x = 40 + col * 300;
    const top = y + row * 88;
    const materialLines = wrapSvgText(material, 25).slice(0, 2);
    parts.push(
      `<rect x="${x}" y="${top}" width="280" height="74" rx="14" fill="#e9eee3" stroke="#a3b18a"/>`,
    );
    parts.push(
      `<circle cx="${x + 28}" cy="${top + 37}" r="17" fill="#3a5a40"/>`,
    );
    parts.push(
      `<text x="${x + 28}" y="${top + 43}" text-anchor="middle" font-size="16" font-weight="700" fill="#fff">${index + 1}</text>`,
    );
    parts.push(
      svgText(x + 56, top + 32, materialLines, 17, 22, "#172b22", 600),
    );
  });
  y += materialRows * 88 + 28;
  parts.push(
    `<text x="40" y="${y}" font-size="18" font-weight="700" fill="#344e41">${stepsHeading}</text>`,
  );
  y += 18;
  idea.steps.forEach((step, index) => {
    const stepLines = wrapSvgText(step, 62);
    const refs = materialsForStep(step, idea.materials);
    const refLines = refs.length
      ? wrapSvgText(
          `${id ? "Bahan" : "Materials"}: ${refs.map(({ material, index: materialIndex }) => `#${materialIndex + 1} ${material}`).join(", ")}`,
          76,
        )
      : [];
    const rowHeight = Math.max(
      106,
      48 +
        stepLines.length * 25 +
        (refLines.length ? refLines.length * 20 + 12 : 0),
    );
    parts.push(
      `<rect x="40" y="${y}" width="880" height="${rowHeight}" rx="16" fill="#fff" stroke="#dad7cd"/>`,
    );
    parts.push(`<circle cx="78" cy="${y + 38}" r="23" fill="#3a5a40"/>`);
    parts.push(
      `<text x="78" y="${y + 45}" text-anchor="middle" font-size="20" font-weight="700" fill="#fff">${index + 1}</text>`,
    );
    parts.push(svgText(120, y + 34, stepLines, 19, 25, "#172b22", 500));
    if (refLines.length)
      parts.push(
        svgText(
          120,
          y + 48 + stepLines.length * 25,
          refLines,
          14,
          19,
          "#588157",
          700,
        ),
      );
    y += rowHeight + 10;
  });
  y += 20;
  parts.push(
    `<text x="40" y="${y}" font-size="18" font-weight="700" fill="#344e41">${resultHeading}</text>`,
  );
  y += 18;
  parts.push(
    `<rect x="280" y="${y}" width="400" height="340" rx="18" fill="#fff" stroke="#a3b18a"/>`,
  );
  parts.push(
    `<image href="data:${imageType};base64,${image.toString("base64")}" x="300" y="${y + 10}" width="360" height="320" preserveAspectRatio="xMidYMid meet"/>`,
  );
  parts.push("</svg>");
  return parts.join("");
}

function svgText(
  x: number,
  y: number,
  lines: string[],
  size: number,
  lineHeight: number,
  color: string,
  weight: number,
) {
  return `<text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}" fill="${color}">${lines
    .map(
      (line, index) =>
        `<tspan x="${x}" dy="${index ? lineHeight : 0}">${escapeXml(line)}</tspan>`,
    )
    .join("")}</text>`;
}

function wrapSvgText(value: string, maxChars: number) {
  const lines: string[] = [];
  let line = "";
  for (const word of value.split(/\s+/)) {
    const next = line ? `${line} ${word}` : word;
    if (next.length > maxChars && line) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

function materialsForStep(step: string, materials: string[]) {
  const stopWords = new Set([
    "bekas",
    "bahan",
    "dari",
    "yang",
    "dan",
    "untuk",
    "pada",
    "dengan",
    "agar",
    "ke",
    "di",
  ]);
  const words = (value: string) =>
    new Set(
      value
        .toLocaleLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .split(/[^\p{L}\p{N}]+/u)
        .filter((word) => word.length > 2 && !stopWords.has(word)),
    );
  const stepWords = words(step);
  return materials
    .map((material, index) => ({ material, index }))
    .filter(({ material }) =>
      [...words(material)].some((word) => stepWords.has(word)),
    );
}

function escapeXml(value: string) {
  return value.replace(/[&<>"']/g, (char) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&apos;",
    };
    return entities[char];
  });
}

function cloudflareRequest(
  account: { accountId: string; apiToken: string },
  model: string,
  prompt: string,
  complex: boolean,
): RequestInit {
  return {
    method: "POST",
    headers: {
      Authorization: `Bearer ${account.apiToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      prompt,
      ...(complex
        ? {
            num_steps: 25,
            guidance: 7,
            negative_prompt:
              "extra panels, repeated steps, duplicate finished objects, unrelated materials, gibberish labels, misspelled words, clutter",
          }
        : { steps: 4 }),
    }),
    signal: AbortSignal.timeout(120_000),
  };
}
