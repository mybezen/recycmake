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
  const prompt = `Polished upcycling product concept illustration, ${idea.title}. Show the finished object and its main construction clearly, using only these materials: ${idea.materials.join(", ")}. Object should be feasible to make with these tools: ${idea.tools.join(", ")}. Approximate dimensions: ${idea.dimensions || "adapt to available materials"}. Style: clean product design sketch, precise pencil and ink line art on warm ivory drafting paper, forest-green accents, subtle measurement lines, professional craft blueprint, portrait composition. No text, lettering, numerals, people, flames, dangerous tools, or logos.`;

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
    const extension = contentType === "image/jpeg" ? "jpg" : "png";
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
      ...(complex ? { num_steps: 25 } : { steps: 4 }),
    }),
    signal: AbortSignal.timeout(120_000),
  };
}
