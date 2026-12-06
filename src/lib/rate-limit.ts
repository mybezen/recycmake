import "server-only";

import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";
import { cookies } from "next/headers";

export async function checkAiRateLimit(request: Request) {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) throw new Error("RATE_LIMIT_NOT_CONFIGURED");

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

  const limiter = new Ratelimit({
    redis: new Redis({ url, token }),
    limiter: Ratelimit.slidingWindow(10, "1 h"),
    prefix: "remake:ai",
  });
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const [bySession, byIp] = await Promise.all([
    limiter.limit(`session:${session}`),
    limiter.limit(`ip:${ip}`),
  ]);
  return {
    success: bySession.success && byIp.success,
    reset: Math.max(bySession.reset, byIp.reset),
  };
}

export async function checkCommunityPostRateLimit(request: Request) {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) throw new Error("RATE_LIMIT_NOT_CONFIGURED");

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

  const limiter = new Ratelimit({
    redis: new Redis({ url, token }),
    limiter: Ratelimit.slidingWindow(5, "1 h"),
    prefix: "remake:community",
  });
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const [bySession, byIp] = await Promise.all([
    limiter.limit(`session:${session}`),
    limiter.limit(`ip:${ip}`),
  ]);
  return {
    success: bySession.success && byIp.success,
    reset: Math.max(bySession.reset, byIp.reset),
  };
}
