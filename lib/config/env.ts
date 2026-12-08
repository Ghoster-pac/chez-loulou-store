/**
 * Public and server-only environment configuration helpers.
 * Never expose server secrets via NEXT_PUBLIC_ variables.
 */

export interface PublicEnvConfig {
  appName: string;
  appUrl: string;
  supabaseUrl: string;
  supabaseAnonKey: string;
}

const DEFAULT_APP_NAME = "Chez LouLou";
const DEFAULT_APP_URL = "http://localhost:3000";

function normalizeEnvValue(value: string | undefined): string {
  return value?.trim() ?? "";
}

/** Returns public runtime configuration safe for client and server usage. */
export function getPublicEnv(): PublicEnvConfig {
  return {
    appName: normalizeEnvValue(process.env.NEXT_PUBLIC_APP_NAME) || DEFAULT_APP_NAME,
    appUrl: normalizeEnvValue(process.env.NEXT_PUBLIC_APP_URL) || DEFAULT_APP_URL,
    supabaseUrl: normalizeEnvValue(process.env.NEXT_PUBLIC_SUPABASE_URL),
    supabaseAnonKey: normalizeEnvValue(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY),
  };
}

/** Indicates whether public Supabase credentials look populated (non-placeholder). */
export function isSupabaseConfigured(): boolean {
  const { supabaseUrl, supabaseAnonKey } = getPublicEnv();
  if (!supabaseUrl || !supabaseAnonKey) {
    return false;
  }

  return (
    !supabaseUrl.includes("your-project-ref") &&
    !supabaseAnonKey.includes("your-supabase-anon-key")
  );
}

/** Requires public Supabase credentials or throws a clear configuration error. */
export function requireSupabasePublicEnv(): {
  supabaseUrl: string;
  supabaseAnonKey: string;
} {
  const { supabaseUrl, supabaseAnonKey } = getPublicEnv();

  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error(
      "Missing Supabase public configuration: set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.",
    );
  }

  return { supabaseUrl, supabaseAnonKey };
}

/** Reads the server-only Supabase service role key; throws if called in the browser or unset. */
export function getSupabaseServiceRoleKey(): string {
  if (typeof window !== "undefined") {
    throw new Error("SUPABASE_SERVICE_ROLE_KEY must never be accessed in browser code.");
  }

  const key = normalizeEnvValue(process.env.SUPABASE_SERVICE_ROLE_KEY);
  if (!key) {
    throw new Error("Missing server configuration: SUPABASE_SERVICE_ROLE_KEY is not set.");
  }

  return key;
}
