"use client";

import { useMemo } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

/** Returns a memoized Supabase browser client for Client Components. */
export function useSupabaseClient() {
  return useMemo(() => createSupabaseBrowserClient(), []);
}
