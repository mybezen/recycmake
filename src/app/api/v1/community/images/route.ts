import { get } from "@vercel/blob";

export async function GET(request: Request) {
  const pathname = new URL(request.url).searchParams.get("pathname") ?? "";
  if (!/^community\/[0-9a-f-]+\.(?:jpg|png|webp)$/i.test(pathname))
    return new Response("Not found", { status: 404 });

  try {
    const blob = await get(pathname, { access: "private" });
    if (!blob || blob.statusCode !== 200)
      return new Response("Not found", { status: 404 });
    return new Response(blob.stream, {
      headers: {
        "Content-Type": blob.blob.contentType,
        "Cache-Control": "public, max-age=3600, s-maxage=86400",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new Response("Image unavailable", { status: 503 });
  }
}
