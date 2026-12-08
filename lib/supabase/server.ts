import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { requireSupabasePublicEnv } from "@/lib/config/env";
import type { Database } from "@/types/database";

/** Creates a Supabase client for Server Components, Server Actions, and Route Handlers. */
export async function createSupabaseServerClient() {
  const { supabaseUrl, supabaseAnonKey } = requireSupabasePublicEnv();
  const cookieStore = await cookies();

  return createServerClient<Database>(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
          });
        } catch {
          // Server Components cannot mutate cookies directly; proxy.ts handles session refresh.
        }
      },
    },
  });
}
