import type { ReactNode } from "react";
import { Container } from "@/components/ui/container";
import { DEFAULT_MARKET } from "@/lib/config/market";

interface AppShellProps {
  children: ReactNode;
}

/** Minimal structural page shell ready for storefront and admin layouts. */
export function AppShell({ children }: AppShellProps) {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <header className="border-b border-zinc-200 dark:border-zinc-800">
        <Container className="flex h-16 items-center justify-between">
          <span className="text-base font-semibold tracking-tight">Chez LouLou</span>
          <span className="text-xs text-zinc-500 dark:text-zinc-400">
            {DEFAULT_MARKET.name} ({DEFAULT_MARKET.currency})
          </span>
        </Container>
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-zinc-200 py-6 text-xs text-zinc-500 dark:border-zinc-800 dark:text-zinc-400">
        <Container className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <span>Chez LouLou — Socle technique e-commerce</span>
          <span>Architecture modulaire Next.js &amp; Supabase</span>
        </Container>
      </footer>
    </div>
  );
}
