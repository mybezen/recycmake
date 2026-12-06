import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { del } from "@vercel/blob";
import { communitySql } from "@/lib/community-db";

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id))
    return NextResponse.json(
      {
        success: false,
        error: { code: "NOT_FOUND", message: "Post not found." },
      },
      { status: 404 },
    );
  const session = (await cookies()).get("rm_session")?.value;
  if (!session)
    return NextResponse.json(
      {
        success: false,
        error: { code: "NOT_FOUND", message: "Post not found." },
      },
      { status: 404 },
    );
  try {
    const sql = communitySql();
    const [post] = await sql`
      DELETE FROM community_posts
      WHERE id = ${id} AND owner_session_id = ${session}
      RETURNING image_path
    `;
    if (!post)
      return NextResponse.json(
        {
          success: false,
          error: { code: "NOT_FOUND", message: "Post not found." },
        },
        { status: 404 },
      );
    if (process.env.BLOB_READ_WRITE_TOKEN)
      await del(post.image_path).catch(() => undefined);
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "COMMUNITY_UNAVAILABLE",
          message: "Could not delete this post right now.",
        },
      },
      { status: 503 },
    );
  }
}
