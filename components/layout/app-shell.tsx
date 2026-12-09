import Link from "next/link";
import type { ReactNode } from "react";
import { Container } from "@/components/ui/container";
import { DEFAULT_MARKET } from "@/lib/config/market";

interface AppShellProps {
  children: ReactNode;
}

/** Structural page shell shared by storefront, account and admin routes. */
export function AppShell({ children }: AppShellProps) {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <header className="border-b border-zinc-200 bg-white/80 backdrop-blur dark:border-zinc-800">
        <Container className="flex h-16 items-center justify-between gap-4">
          <Link href="/" className="font-display text-lg font-semibold tracking-tight text-vert-profond">
            Chez LouLou
          </Link>

          <nav aria-label="Navigation principale" className="flex items-center gap-1 text-sm sm:gap-3">
            <Link
              href="/"
              className="rounded-full px-3 py-1.5 text-zinc-600 transition hover:bg-creme-loulou hover:text-vert-profond"
            >
              Boutique
            </Link>
            <Link
              href="/compte"
              className="rounded-full px-3 py-1.5 text-zinc-600 transition hover:bg-creme-loulou hover:text-vert-profond"
            >
              Mon compte
            </Link>
            <Link
              href="/login"
              className="rounded-full bg-light-primary px-4 py-1.5 font-semibold text-light-on-primary transition hover:bg-vert-profond"
            >
              Connexion
            </Link>
          </nav>
        </Container>
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-zinc-200 py-6 text-xs text-zinc-500 dark:border-zinc-800 dark:text-zinc-400">
        <Container className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <span>
            © Chez LouLou — {DEFAULT_MARKET.name} ({DEFAULT_MARKET.currency})
          </span>
          <span>Paiement sécurisé · Livraison Abidjan &amp; international</span>
        </Container>
      </footer>
    </div>
  );
}
