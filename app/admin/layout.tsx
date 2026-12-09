import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { Container } from "@/components/ui/container";
import { SignOutForm } from "@/features/auth/components/sign-out-form";
import { formatRole } from "@/features/auth/format";
import { requireAdminProfile } from "@/features/auth/queries";

export const instant = false;

export const metadata: Metadata = {
  title: "Administration",
  robots: { index: false, follow: false },
};

const NAV_ITEMS = [
  { href: "/admin", label: "Tableau de bord" },
  { href: "/admin/commandes", label: "Commandes" },
  { href: "/admin/utilisateurs", label: "Utilisateurs" },
] as const;

async function AdminHeader() {
  const { profile } = await requireAdminProfile("/admin");

  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-white/70">
          Administration
        </p>
        <p className="font-display text-xl font-semibold">
          {profile.fullName ?? profile.email ?? "Chez LouLou"}
        </p>
        <p className="text-xs text-white/60">
          {profile.email} · {formatRole(profile.role)}
        </p>
      </div>
      <div className="flex items-center gap-3">
        <Link
          href="/"
          className="rounded-full border border-white/30 px-4 py-2 text-sm font-semibold text-white transition hover:bg-white/10"
        >
          Voir la boutique
        </Link>
        <SignOutForm next="/" />
      </div>
    </div>
  );
}

async function AdminGate({ children }: { children: React.ReactNode }) {
  await requireAdminProfile("/admin");
  return <>{children}</>;
}

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <AppShell>
      <div className="border-b border-zinc-800 bg-vert-profond text-white">
        <Container className="py-5">
          <Suspense
            fallback={
              <div className="space-y-2" aria-hidden="true">
                <div className="h-3 w-28 rounded bg-white/20" />
                <div className="h-5 w-48 rounded bg-white/20" />
                <div className="h-3 w-36 rounded bg-white/20" />
              </div>
            }
          >
            <AdminHeader />
          </Suspense>
        </Container>
      </div>

      <Container className="py-8">
        <nav aria-label="Navigation administration" className="mb-8 flex flex-wrap gap-2">
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-full border border-vert-profond/15 bg-white px-4 py-2 text-sm font-semibold text-vert-profond transition hover:border-vert-profond/40 hover:bg-creme-loulou"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <Suspense
          fallback={
            <p className="rounded-2xl border border-light-outline-variant/50 bg-white p-6 text-sm text-zinc-600">
              Chargement de l&apos;administration…
            </p>
          }
        >
          <AdminGate>{children}</AdminGate>
        </Suspense>
      </Container>
    </AppShell>
  );
}
