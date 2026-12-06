import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { put, del } from "@vercel/blob";
import { communitySql } from "@/lib/community-db";
import {
  communityImageMaxBytes,
  communityImageTypes,
  communityPostSchema,
} from "@/lib/schemas/community";
import { checkCommunityPostRateLimit } from "@/lib/rate-limit";

function unavailable() {
  return NextResponse.json(
    {
      success: false,
      error: {
        code: "COMMUNITY_NOT_CONFIGURED",
        message:
          "Community storage is not configured. Add DATABASE_URL and BLOB_READ_WRITE_TOKEN, then apply the database migration.",
      },
    },
    { status: 503 },
  );
}

function serviceUnavailable() {
  return NextResponse.json(
    {
      success: false,
      error: {
        code: "COMMUNITY_UNAVAILABLE",
        message:
          "Community storage is temporarily unavailable. Please try again.",
      },
    },
    { status: 503 },
  );
}

function communityImageUrl(path: string) {
  return /^community\/[0-9a-f-]+\.(?:jpg|png|webp)$/i.test(path)
    ? `/api/v1/community/images?pathname=${encodeURIComponent(path)}`
    : path;
}

async function isSupportedImage(file: File) {
  const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  const jpeg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  const png = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every(
    (byte, index) => bytes[index] === byte,
  );
  const webp =
    String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" &&
    String.fromCharCode(...bytes.slice(8, 12)) === "WEBP";
  return (
    (file.type === "image/jpeg" && jpeg) ||
    (file.type === "image/png" && png) ||
    (file.type === "image/webp" && webp)
  );
}

export async function GET(request: Request) {
  if (!process.env.DATABASE_URL) return unavailable();
  try {
    const params = new URL(request.url).searchParams;
    const q = (params.get("q") ?? "").trim().slice(0, 100);
    const category = params.get("category") ?? "";
    const difficulty = params.get("difficulty") ?? "";
    const session = (await cookies()).get("rm_session")?.value ?? "";
    const sql = communitySql();
    const rows = await sql`
      SELECT id, title, caption, category, difficulty, display_name, image_path,
             created_at, owner_session_id = ${session} AS owner
      FROM community_posts
      WHERE (${q} = '' OR title ILIKE ${`%${q}%`} OR caption ILIKE ${`%${q}%`})
        AND (${category} = '' OR category = ${category})
        AND (${difficulty} = '' OR difficulty = ${difficulty})
      ORDER BY created_at DESC
      LIMIT 100
    `;
    return NextResponse.json({
      success: true,
      data: rows.map((row) => ({
        id: row.id,
        title: row.title,
        caption: row.caption,
        category: row.category,
        difficulty: row.difficulty,
        author: row.display_name,
        imageUrl: communityImageUrl(row.image_path),
        createdAt: row.created_at,
        owner: row.owner,
      })),
    });
  } catch {
    return serviceUnavailable();
  }
}

export async function POST(request: Request) {
  // shortcut: completion is tracked in localStorage, enforce it in the UI until projects have server records.
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message:
            "Send a valid form with the project details and final photo.",
        },
      },
      { status: 400 },
    );
  }
  const input = communityPostSchema.safeParse({
    title: form.get("title"),
    caption: form.get("caption"),
    displayName: form.get("displayName"),
    category: form.get("category"),
    difficulty: form.get("difficulty"),
  });
  const image = form.get("image");
  if (
    !input.success ||
    !(image instanceof File) ||
    !image.size ||
    image.size > communityImageMaxBytes ||
    !communityImageTypes.includes(image.type) ||
    !(await isSupportedImage(image))
  ) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message:
            "Check the fields and choose a JPG, PNG, or WebP photo up to 5 MB.",
        },
      },
      { status: 400 },
    );
  }
  if (!process.env.DATABASE_URL || !process.env.BLOB_READ_WRITE_TOKEN)
    return unavailable();

  let limit;
  try {
    limit = await checkCommunityPostRateLimit(request);
  } catch {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "RATE_LIMIT_NOT_CONFIGURED",
          message:
            "Posting limits are unavailable. Configure the Upstash credentials.",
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
          message: "Posting limit reached. Try again later.",
        },
      },
      { status: 429 },
    );

  const jar = await cookies();
  let session = jar.get("rm_session")?.value;
  if (!session) {
    session = crypto.randomUUID();
    jar.set("rm_session", session, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
    });
  }
  let imagePath: string | undefined;
  try {
    const extension =
      image.type === "image/jpeg"
        ? "jpg"
        : image.type === "image/png"
          ? "png"
          : "webp";
    imagePath = `community/${crypto.randomUUID()}.${extension}`;
    await put(imagePath, image, {
      access: "private",
      contentType: image.type,
      cacheControlMaxAge: 60 * 60 * 24 * 30,
    });
    const sql = communitySql();
    const [post] = await sql`
      INSERT INTO community_posts (owner_session_id, display_name, title, caption, category, difficulty, image_path)
      VALUES (${session}, ${input.data.displayName}, ${input.data.title}, ${input.data.caption}, ${input.data.category}, ${input.data.difficulty}, ${imagePath})
      RETURNING id, title, caption, category, difficulty, display_name, image_path, created_at
    `;
    return NextResponse.json(
      {
        success: true,
        data: {
          id: post.id,
          title: post.title,
          caption: post.caption,
          category: post.category,
          difficulty: post.difficulty,
          author: post.display_name,
          imageUrl: communityImageUrl(post.image_path),
          createdAt: post.created_at,
          owner: true,
        },
      },
      { status: 201 },
    );
  } catch {
    if (imagePath) await del(imagePath).catch(() => undefined);
    return serviceUnavailable();
  }
}
