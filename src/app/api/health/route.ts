import { neon } from "@neondatabase/serverless";
import { connection, NextResponse } from "next/server";
import { reportError } from "@/lib/monitoring";
import { isPaystackConfigured } from "@/lib/paystack";
import { readPortalDb } from "@/lib/serverDb";

/**
 * Lightweight uptime endpoint for UptimeRobot / Better Stack / etc.
 * Returns 200 when the app and database respond, 503 otherwise.
 * Exposes no secrets or internal details.
 */
export async function GET() {
  // Never prerender at build time: only check the database on real requests,
  // otherwise deployments would log false "database unreachable" alerts.
  await connection();

  let dbOk = false;

  try {
    const url = process.env.DATABASE_URL?.trim();
    if (url) {
      await neon(url)`SELECT 1`;
    } else {
      await readPortalDb();
    }
    dbOk = true;
  } catch (error) {
    await reportError("health-check-database", error);
  }

  const body = {
    status: dbOk ? "ok" : "degraded",
    database: dbOk ? "ok" : "unreachable",
    payments: isPaystackConfigured() ? "configured" : "not-configured",
    time: new Date().toISOString(),
  };

  return NextResponse.json(body, {
    status: dbOk ? 200 : 503,
    headers: { "Cache-Control": "no-store" },
  });
}
