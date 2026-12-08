import { createBrowserClient } from "@supabase/ssr";
import { requireSupabasePublicEnv } from "@/lib/config/env";
import type { Database } from "@/types/database";

/** Creates a Supabase client for Browser / Client Components. */
export function createSupabaseBrowserClient() {
  const { supabaseUrl, supabaseAnonKey } = requireSupabasePublicEnv();
  return createBrowserClient<Database>(supabaseUrl, supabaseAnonKey);
}
