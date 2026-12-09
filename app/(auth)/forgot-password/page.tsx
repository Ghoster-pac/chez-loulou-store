import type { Metadata } from "next";
import { Alert } from "@/components/ui/alert";
import { ForgotPasswordForm } from "@/features/auth/components/forgot-password-form";

export const instant = false;

export const metadata: Metadata = {
  title: "Mot de passe oublié",
  robots: { index: false, follow: false },
};

export default async function ForgotPasswordPage({
  searchParams,
}: PageProps<"/forgot-password">) {
  const params = await searchParams;
  const expired = (Array.isArray(params.expire) ? params.expire[0] : params.expire) === "1";

  return (
    <section className="rounded-3xl border border-light-outline-variant/50 bg-white p-6 shadow-sm sm:p-8">
      <div className="mb-6 space-y-2">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-light-secondary">
          Récupération
        </p>
        <h1 className="font-display text-2xl font-semibold text-vert-profond">
          Mot de passe oublié
        </h1>
        <p className="text-sm text-zinc-600">
          Indiquez votre adresse e-mail : nous vous enverrons un lien sécurisé pour
          définir un nouveau mot de passe.
        </p>
      </div>

      {expired ? (
        <Alert tone="warning" className="mb-5">
          Votre lien de réinitialisation est invalide ou a expiré. Demandez un nouveau
          lien ci-dessous.
        </Alert>
      ) : null}

      <ForgotPasswordForm />
    </section>
  );
}
