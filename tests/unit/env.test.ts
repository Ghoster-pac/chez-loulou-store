import { afterEach, describe, expect, it } from "vitest";
import { getPublicEnv, isSupabaseConfigured } from "@/lib/config/env";

const originalUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const originalAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const originalPublishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

function restore(name: string, value: string | undefined) {
  if (value === undefined) {
    delete process.env[name];
  } else {
    process.env[name] = value;
  }
}

afterEach(() => {
  restore("NEXT_PUBLIC_SUPABASE_URL", originalUrl);
  restore("NEXT_PUBLIC_SUPABASE_ANON_KEY", originalAnonKey);
  restore("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", originalPublishableKey);
});

describe("environment configuration", () => {
  it("provides safe defaults for public app metadata", () => {
    const env = getPublicEnv();
    expect(env.appName).toBe("Chez LouLou");
    expect(env.appUrl).toBe("http://localhost:3000");
  });

  it("treats placeholder Supabase values as unconfigured", () => {
    delete process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://your-project-ref.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "your-supabase-anon-key";
    expect(isSupabaseConfigured()).toBe(false);
  });

  it("detects valid legacy anon credentials", () => {
    delete process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://demo-project.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.demo";
    expect(isSupabaseConfigured()).toBe(true);
  });

  it("prefers publishable credentials over legacy anon credentials", () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://demo-project.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "legacy-anon-key";
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "sb_publishable_demo";

    const env = getPublicEnv();
    expect(env.supabaseAnonKey).toBe("sb_publishable_demo");
    expect(isSupabaseConfigured()).toBe(true);
  });
});
