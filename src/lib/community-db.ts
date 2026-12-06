import "server-only";
import { neon } from "@neondatabase/serverless";

export function communitySql() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("COMMUNITY_DATABASE_NOT_CONFIGURED");
  return neon(url);
}
