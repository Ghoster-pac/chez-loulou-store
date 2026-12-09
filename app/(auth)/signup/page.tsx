import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Alert } from "@/components/ui/alert";
import { SignUpForm } from "@/features/auth/components/signup-form";
import { getAuthContext } from "@/features/auth/queries";

export const instant = false;

export const metadata: Metadata = {
  title: "Créer un compte",
  robots: { index: false, follow: false },
};

function firstValue(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function SignUpPage({ searchParams }: PageProps<"/signup">) {
  const params = await searchParams;
  const context = await getAuthContext();

  if (context.user) {
    redirect("/compte");
  }

  const awaitingVerification = firstValue(params.etape) === "verification";
  const email = firstValue(params.email);

  if (awaitingVerification) {
    return (
      <section className="rounded-3xl border border-light-outline-variant/50 bg-white p-6 shadow-sm sm:p-8">
        <div className="space-y-4">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-light-secondary">
            Vérification
          </p>
          <h1 className="font-display text-2xl font-semibold text-vert-profond">
            Vérifiez votre boîte e-mail
          </h1>
          <Alert tone="success">
            Un e-mail de confirmation vient d&apos;être envoyé
            {email ? (
              <>
                {" "}
                à <span className="font-semibold break-all">{email}</span>
              </>
            ) : null}
            . Cliquez sur le lien reçu pour activer votre compte.
          </Alert>
          <p className="text-sm text-zinc-600">
            Pensez à vérifier vos courriers indésirables. Le lien expire au bout de
            quelques heures.
          </p>
          <p className="text-sm text-zinc-600">
            Déjà confirmé ?{" "}
            <Link
              href="/login"
              className="font-semibold text-vert-profond underline-offset-4 hover:underline"
            >
              Se connecter
            </Link>
          </p>
        </div>
      </section>
    );
  }

  return (
    <section className="rounded-3xl border border-light-outline-variant/50 bg-white p-6 shadow-sm sm:p-8">
      <div className="mb-6 space-y-2">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-light-secondary">
          Nouveau client
        </p>
        <h1 className="font-display text-2xl font-semibold text-vert-profond">Créer un compte</h1>
        <p className="text-sm text-zinc-600">
          Suivez vos commandes, enregistrez vos adresses et gérez vos informations.
        </p>
      </div>

      <SignUpForm />
    </section>
  );
}
