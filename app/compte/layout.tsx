import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { Alert } from "@/components/ui/alert";
import { Container } from "@/components/ui/container";
import { SignOutForm } from "@/features/auth/components/sign-out-form";
import { formatRole } from "@/features/auth/format";
import { requireAuthenticatedProfile } from "@/features/auth/queries";

export const instant = false;

export const metadata: Metadata = {
  title: "Mon compte",
  robots: { index: false, follow: false },
};

const NAV_ITEMS = [
  { href: "/compte", label: "Tableau de bord" },
  { href: "/compte/commandes", label: "Mes commandes" },
  { href: "/compte/adresses", label: "Mes adresses" },
  { href: "/compte/profil", label: "Mon profil" },
] as const;

async function AccountHeader() {
  const { user, profile } = await requireAuthenticatedProfile("/compte");

  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-light-secondary">
          Espace client
        </p>
        <p className="font-display text-xl font-semibold text-vert-profond">
          {profile?.fullName ?? user.email ?? "Mon compte"}
        </p>
        <p className="text-xs text-zinc-500">
          {user.email}
          {profile ? ` · ${formatRole(profile.role)}` : ""}
        </p>
      </div>
      <SignOutForm next="/" />
    </div>
  );
}

async function AccountGate({ children }: { children: React.ReactNode }) {
  const { profile } = await requireAuthenticatedProfile("/compte");

  return (
    <>
      {!profile ? (
        <Alert tone="warning" className="mb-6">
          Votre profil applicatif est indisponible. Déconnectez-vous puis reconnectez-vous,
          ou contactez le support si le problème persiste.
        </Alert>
      ) : null}
      {children}
    </>
  );
}

export default function AccountLayout({ children }: LayoutProps<"/compte">) {
  return (
    <AppShell>
      <div className="border-b border-light-outline-variant/40 bg-white">
        <Container className="py-6">
          <Suspense
            fallback={
              <div className="space-y-2" aria-hidden="true">
                <div className="h-3 w-28 rounded bg-light-surface-container-high" />
                <div className="h-5 w-48 rounded bg-light-surface-container-high" />
                <div className="h-3 w-36 rounded bg-light-surface-container-high" />
              </div>
            }
          >
            <AccountHeader />
          </Suspense>
        </Container>
      </div>

      <Container className="py-8">
        <nav aria-label="Navigation du compte" className="mb-8 flex flex-wrap gap-2">
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-full border border-light-outline-variant/60 bg-white px-4 py-2 text-sm font-medium text-zinc-700 transition hover:border-vert-profond/30 hover:text-vert-profond"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <Suspense
          fallback={
            <p className="rounded-2xl border border-light-outline-variant/50 bg-white p-6 text-sm text-zinc-600">
              Chargement de votre espace…
            </p>
          }
        >
          <AccountGate>{children}</AccountGate>
        </Suspense>
      </Container>
    </AppShell>
  );
}
