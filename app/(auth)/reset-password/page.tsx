import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ResetPasswordForm } from "@/features/auth/components/reset-password-form";
import { getAuthContext } from "@/features/auth/queries";

export const instant = false;

export const metadata: Metadata = {
  title: "Nouveau mot de passe",
  robots: { index: false, follow: false },
};

export default async function ResetPasswordPage() {
  const context = await getAuthContext();

  if (!context.user) {
    redirect("/forgot-password?expire=1");
  }

  return (
    <section className="rounded-3xl border border-light-outline-variant/50 bg-white p-6 shadow-sm sm:p-8">
      <div className="mb-6 space-y-2">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-light-secondary">
          Sécurité
        </p>
        <h1 className="font-display text-2xl font-semibold text-vert-profond">
          Définir un nouveau mot de passe
        </h1>
        <p className="text-sm text-zinc-600">
          Choisissez un mot de passe unique que vous n&apos;utilisez pas ailleurs.
        </p>
      </div>

      <ResetPasswordForm />
    </section>
  );
}
