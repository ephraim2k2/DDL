import { neon } from "@neondatabase/serverless";

/**
 * Shared Postgres SQL client factory.
 * Centralizing this in one module allows swapping database drivers
 * (e.g., Neon serverless -> standard pg / postgres for Azure/AWS) in one place.
 */
export function getNeonSql() {
  const url = process.env.DATABASE_URL?.trim();
  if (!url) return null;
  return neon(url);
}
