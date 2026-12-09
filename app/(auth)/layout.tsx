import Link from "next/link";
import type { ReactNode } from "react";
import { Container } from "@/components/ui/container";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-light-surface">
      <header className="border-b border-light-outline-variant/40 bg-white/80 backdrop-blur">
        <Container className="flex h-16 items-center justify-between">
          <Link
            href="/"
            className="font-display text-lg font-semibold tracking-tight text-vert-profond"
          >
            Chez LouLou
          </Link>
          <Link
            href="/"
            className="text-sm text-zinc-600 underline-offset-4 transition hover:text-vert-profond hover:underline"
          >
            Retour à la boutique
          </Link>
        </Container>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-12">
        <div className="w-full max-w-md">{children}</div>
      </main>

      <footer className="border-t border-light-outline-variant/40 py-6 text-center text-xs text-zinc-500">
        Vos données sont protégées. Les mots de passe ne sont jamais stockés en clair.
      </footer>
    </div>
  );
}
