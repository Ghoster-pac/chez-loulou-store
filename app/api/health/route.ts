import { NextResponse } from "next/server";
import { getPublicEnv, isSupabaseConfigured } from "@/lib/config/env";
import { DEFAULT_MARKET } from "@/lib/config/market";

/** Lightweight readiness endpoint exposing only non-sensitive runtime status. */
export async function GET() {
  const { appName } = getPublicEnv();

  return NextResponse.json({
    status: "ok",
    app: appName,
    market: DEFAULT_MARKET.code,
    currency: DEFAULT_MARKET.currency,
    supabaseConfigured: isSupabaseConfigured(),
  });
}
