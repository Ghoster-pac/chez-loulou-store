import type { Metadata } from "next";
import { Alert } from "@/components/ui/alert";
import { PageHeader } from "@/components/ui/page-header";
import { ProfileForm } from "@/features/auth/components/profile-form";
import { formatDate, formatRole } from "@/features/auth/format";
import { requireAuthenticatedProfile } from "@/features/auth/queries";

export const instant = false;

export const metadata: Metadata = {
  title: "Mon profil",
  robots: { index: false, follow: false },
};

export default async function ProfilePage() {
  const { user, profile } = await requireAuthenticatedProfile("/compte/profil");

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Informations personnelles"
        title="Mon profil"
        description="Ces informations nous permettent de préparer vos commandes et de vous contacter si nécessaire."
      />

      <section className="grid gap-6 lg:grid-cols-[1fr_280px]">
        <div className="rounded-2xl border border-light-outline-variant/50 bg-white p-6">
          {profile ? (
            <ProfileForm profile={profile} />
          ) : (
            <Alert tone="warning">
              Profil indisponible. Reconnectez-vous pour réessayer.
            </Alert>
          )}
        </div>

        <aside className="space-y-4">
          <div className="rounded-2xl border border-light-outline-variant/50 bg-white p-5 text-sm">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-zinc-500">
              Compte
            </p>
            <dl className="mt-3 space-y-3">
              <div>
                <dt className="text-xs text-zinc-500">Adresse e-mail</dt>
                <dd className="break-all font-medium text-zinc-800">{user.email ?? "—"}</dd>
              </div>
              <div>
                <dt className="text-xs text-zinc-500">Statut e-mail</dt>
                <dd className="font-medium text-zinc-800">
                  {user.emailConfirmed ? "Confirmé" : "En attente de confirmation"}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-zinc-500">Rôle</dt>
                <dd className="font-medium text-zinc-800">
                  {profile ? formatRole(profile.role) : "—"}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-zinc-500">Membre depuis</dt>
                <dd className="font-medium text-zinc-800">
                  {profile ? formatDate(profile.createdAt) : "—"}
                </dd>
              </div>
            </dl>
          </div>

          <div className="rounded-2xl border border-light-outline-variant/50 bg-white p-5 text-sm">
            <p className="font-semibold text-vert-profond">Mot de passe</p>
            <p className="mt-2 text-zinc-600">
              Pour changer votre mot de passe, utilisez le lien de réinitialisation depuis
              la page de connexion.
            </p>
          </div>
        </aside>
      </section>
    </div>
  );
}
