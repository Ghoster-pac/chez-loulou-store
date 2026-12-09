import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginForm } from "@/features/auth/components/login-form";
import { getAuthContext } from "@/features/auth/queries";
import { getSafePostAuthPath } from "@/features/auth/validation";

export const instant = false;

export const metadata: Metadata = {
  title: "Connexion",
  robots: { index: false, follow: false },
};

function firstValue(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const params = await searchParams;
  const next = getSafePostAuthPath(firstValue(params.next), "/compte");
  const expired = firstValue(params.erreur) === "lien-invalide";

  const context = await getAuthContext();
  if (context.user) {
    redirect(next);
  }

  const notice = expired
    ? "Ce lien de connexion est invalide ou a expiré. Demandez un nouvel e-mail."
    : undefined;

  return (
    <section className="rounded-3xl border border-light-outline-variant/50 bg-white p-6 shadow-sm sm:p-8">
      <div className="mb-6 space-y-2">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-light-secondary">
          Espace client
        </p>
        <h1 className="font-display text-2xl font-semibold text-vert-profond">Connexion</h1>
        <p className="text-sm text-zinc-600">
          Accédez à votre profil, vos adresses et l&apos;historique de vos commandes.
        </p>
      </div>

      <LoginForm
        next={next}
        defaultEmail={firstValue(params.email)}
        notice={notice}
      />
    </section>
  );
}
