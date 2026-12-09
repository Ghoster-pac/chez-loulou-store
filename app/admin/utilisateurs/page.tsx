import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/page-header";
import { adminSetUserActiveAction } from "@/features/auth/admin-actions";
import { SubmitButton } from "@/features/auth/components/submit-button";
import { formatDate, formatRole } from "@/features/auth/format";
import { getAdminProfiles, requireAdminProfile } from "@/features/auth/queries";

export const instant = false;

export const metadata: Metadata = {
  title: "Utilisateurs",
  robots: { index: false, follow: false },
};

const ERROR_MESSAGES: Record<string, string> = {
  statut: "Le statut du compte n'a pas pu être mis à jour.",
  profil: "Profil introuvable.",
};

function firstValue(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function AdminUsersPage({ searchParams }: PageProps<"/admin/utilisateurs">) {
  const { user } = await requireAdminProfile("/admin/utilisateurs");
  const profiles = await getAdminProfiles();
  const params = await searchParams;
  const updated = firstValue(params.maj) === "1";
  const errorMessage = ERROR_MESSAGES[firstValue(params.erreur) ?? ""];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Comptes"
        title="Utilisateurs"
        description="Consultez les comptes clients et gérez l'accès des administrateurs."
      />

      {updated ? (
        <div className="rounded-xl border border-success/20 bg-success-container px-4 py-3 text-sm text-on-success-container">
          Le statut du compte a été mis à jour.
        </div>
      ) : null}
      {errorMessage ? (
        <div className="rounded-xl border border-rose-loulou/30 bg-light-secondary-container px-4 py-3 text-sm text-light-on-secondary-container">
          {errorMessage}
        </div>
      ) : null}

      <div className="overflow-x-auto rounded-2xl border border-light-outline-variant/50 bg-white">
        <table className="min-w-full divide-y divide-light-outline-variant/40 text-sm">
          <thead className="bg-light-surface-container-low text-left text-xs font-semibold uppercase tracking-[0.12em] text-zinc-500">
            <tr>
              <th scope="col" className="px-4 py-3">Utilisateur</th>
              <th scope="col" className="px-4 py-3">Rôle</th>
              <th scope="col" className="px-4 py-3">Inscription</th>
              <th scope="col" className="px-4 py-3">Statut</th>
              <th scope="col" className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-light-outline-variant/40">
            {profiles.map((profile) => {
              const isSelf = profile.id === user.id;
              return (
                <tr key={profile.id} className="align-top">
                  <td className="px-4 py-3">
                    <p className="font-semibold text-zinc-800">
                      {profile.fullName ?? "Sans nom"}
                      {isSelf ? <span className="ml-2 text-xs text-zinc-500">(vous)</span> : null}
                    </p>
                    <p className="break-all text-xs text-zinc-500">{profile.email ?? "—"}</p>
                    {profile.phone ? (
                      <p className="text-xs text-zinc-500">{profile.phone}</p>
                    ) : null}
                  </td>
                  <td className="px-4 py-3">
                    <span className="rounded-full bg-light-surface-container-high px-3 py-1 text-xs font-semibold text-zinc-700">
                      {formatRole(profile.role)}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-zinc-600">{formatDate(profile.createdAt)}</td>
                  <td className="px-4 py-3">
                    <span
                      className={
                        profile.isActive
                          ? "rounded-full bg-success-container px-3 py-1 text-xs font-semibold text-on-success-container"
                          : "rounded-full bg-zinc-200 px-3 py-1 text-xs font-semibold text-zinc-700"
                      }
                    >
                      {profile.isActive ? "Actif" : "Désactivé"}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    {isSelf ? (
                      <span className="text-xs text-zinc-500">Compte courant</span>
                    ) : (
                      <form action={adminSetUserActiveAction} className="inline-block">
                        <input type="hidden" name="userId" value={profile.id} />
                        <input type="hidden" name="active" value={profile.isActive ? "false" : "true"} />
                        <SubmitButton
                          label={profile.isActive ? "Désactiver" : "Réactiver"}
                          pendingLabel="Traitement…"
                          variant={profile.isActive ? "danger" : "secondary"}
                          size="sm"
                        />
                      </form>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <p className="text-xs text-zinc-500">
        La promotion d&apos;un compte en administrateur passe exclusivement par la procédure
        serveur de bootstrap. Elle n&apos;est jamais exposée dans cette interface.
      </p>
    </div>
  );
}
