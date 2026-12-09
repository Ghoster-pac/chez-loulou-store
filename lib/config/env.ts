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

/**
 * Reads the publishable (browser-safe) Supabase key.
 * Supabase renamed `anon` keys to publishable keys (`sb_publishable_...`);
 * the legacy variable is still accepted for existing deployments.
 */
function readSupabasePublicKey(): string {
  return (
    normalizeEnvValue(process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) ||
    normalizeEnvValue(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)
  );
}

/** Returns public runtime configuration safe for client and server usage. */
export function getPublicEnv(): PublicEnvConfig {
  return {
    appName: normalizeEnvValue(process.env.NEXT_PUBLIC_APP_NAME) || DEFAULT_APP_NAME,
    appUrl: normalizeEnvValue(process.env.NEXT_PUBLIC_APP_URL) || DEFAULT_APP_URL,
    supabaseUrl: normalizeEnvValue(process.env.NEXT_PUBLIC_SUPABASE_URL),
    supabaseAnonKey: readSupabasePublicKey(),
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
    !supabaseAnonKey.includes("your-supabase-anon-key") &&
    !supabaseAnonKey.includes("sb_publishable_xxx")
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
      "Missing Supabase public configuration: set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY.",
    );
  }

  return { supabaseUrl, supabaseAnonKey };
}

/**
 * Reads the server-only Supabase secret key (formerly `service_role`).
 * Throws in the browser or when unset. Never place this value in a
 * NEXT_PUBLIC_ variable and never commit it.
 */
export function getSupabaseSecretKey(): string {
  if (typeof window !== "undefined") {
    throw new Error("The Supabase secret key must never be accessed in browser code.");
  }

  const key =
    normalizeEnvValue(process.env.SUPABASE_SECRET_KEY) ||
    normalizeEnvValue(process.env.SUPABASE_SERVICE_ROLE_KEY);

  if (!key) {
    throw new Error("Missing server configuration: SUPABASE_SECRET_KEY is not set.");
  }

  return key;
}

/**
 * @deprecated Use `getSupabaseSecretKey`. Kept for compatibility with code
 * written before Supabase renamed service-role keys to secret keys.
 */
export function getSupabaseServiceRoleKey(): string {
  return getSupabaseSecretKey();
}
