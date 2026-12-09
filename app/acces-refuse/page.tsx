import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Container } from "@/components/ui/container";
import { SignOutForm } from "@/features/auth/components/sign-out-form";
import { evaluateAdminAccess } from "@/features/auth/authorization";
import { getAuthContext } from "@/features/auth/queries";

export const instant = false;

export const metadata: Metadata = {
  title: "Accès refusé",
  robots: { index: false, follow: false },
};

export default async function AccessDeniedPage() {
  const context = await getAuthContext();
  const access = evaluateAdminAccess(context);

  if (access.status === "authorized") {
    redirect("/admin");
  }

  const disabled = Boolean(context.profile && !context.profile.isActive);

  return (
    <main className="flex min-h-screen items-center justify-center bg-light-surface px-4 py-16">
      <Container className="max-w-xl">
        <section className="space-y-5 rounded-3xl border border-light-error-container bg-white p-8 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-light-secondary">
            {disabled ? "Compte suspendu" : "Accès protégé"}
          </p>
          <h1 className="font-display text-3xl font-semibold text-vert-profond">
            {disabled ? "Compte désactivé" : "Accès administrateur refusé"}
          </h1>
          <p className="text-sm leading-6 text-zinc-600">
            {disabled
              ? "Votre compte a été désactivé par la boutique. Contactez-nous si vous pensez qu'il s'agit d'une erreur."
              : "Cet espace est réservé à l'administrateur de la boutique. Votre compte ne dispose pas des autorisations nécessaires."}
          </p>

          <div className="flex flex-wrap items-center gap-3">
            {!disabled ? (
              <Link
                href="/compte"
                className="inline-flex items-center justify-center rounded-full bg-light-primary px-5 py-2.5 text-sm font-semibold text-light-on-primary transition hover:bg-vert-profond"
              >
                Aller à mon compte
              </Link>
            ) : null}
            <Link
              href="/"
              className="inline-flex items-center justify-center rounded-full border border-vert-profond/20 bg-white px-5 py-2.5 text-sm font-semibold text-vert-profond transition hover:bg-creme-loulou"
            >
              Retour à la boutique
            </Link>
            {context.user ? <SignOutForm next="/" /> : null}
          </div>

          {!context.user ? (
            <p className="text-sm text-zinc-600">
              Vous n&apos;êtes pas connecté.{" "}
              <Link
                href="/login?next=%2Fadmin"
                className="font-semibold text-vert-profond underline-offset-4 hover:underline"
              >
                Se connecter
              </Link>
            </p>
          ) : null}
        </section>
      </Container>
    </main>
  );
}
