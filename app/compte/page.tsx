import type { Metadata } from "next";
import Link from "next/link";
import { Alert } from "@/components/ui/alert";
import { PageHeader } from "@/components/ui/page-header";
import { formatDate, formatMoney, formatOrderStatus, orderStatusTone } from "@/features/auth/format";
import { getAddresses, getMyOrders, requireAuthenticatedProfile } from "@/features/auth/queries";

export const instant = false;

export const metadata: Metadata = {
  title: "Tableau de bord",
  robots: { index: false, follow: false },
};

function firstValue(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function AccountHomePage({ searchParams }: PageProps<"/compte">) {
  const { user, profile } = await requireAuthenticatedProfile("/compte");
  const [orders, addresses] = await Promise.all([getMyOrders(), getAddresses()]);
  const params = await searchParams;

  const recentOrders = orders.slice(0, 3);
  const passwordUpdated = firstValue(params.mdp) === "mise-a-jour";

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Bonjour"
        title={profile?.fullName ? `Ravi de vous revoir, ${profile.fullName}` : "Votre espace client"}
        description="Retrouvez vos commandes, gérez vos adresses de livraison et mettez à jour vos informations personnelles."
      />

      {passwordUpdated ? (
        <Alert tone="success">Votre mot de passe a bien été mis à jour.</Alert>
      ) : null}

      {!user.emailConfirmed ? (
        <Alert tone="warning" title="E-mail non confirmé">
          Confirmez votre adresse e-mail via le lien reçu à l&apos;inscription pour sécuriser
          votre compte.
        </Alert>
      ) : null}

      <section className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-light-outline-variant/50 bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-zinc-500">
            Commandes
          </p>
          <p className="mt-2 font-display text-3xl font-semibold text-vert-profond">
            {orders.length}
          </p>
          <Link
            href="/compte/commandes"
            className="mt-3 inline-block text-sm font-semibold text-vert-profond underline-offset-4 hover:underline"
          >
            Voir l&apos;historique
          </Link>
        </div>

        <div className="rounded-2xl border border-light-outline-variant/50 bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-zinc-500">
            Adresses
          </p>
          <p className="mt-2 font-display text-3xl font-semibold text-vert-profond">
            {addresses.length}
          </p>
          <Link
            href="/compte/adresses"
            className="mt-3 inline-block text-sm font-semibold text-vert-profond underline-offset-4 hover:underline"
          >
            Gérer mes adresses
          </Link>
        </div>

        <div className="rounded-2xl border border-light-outline-variant/50 bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-zinc-500">
            Profil
          </p>
          <p className="mt-2 text-sm text-zinc-700">
            {profile?.phone ? `Téléphone : ${profile.phone}` : "Aucun téléphone enregistré"}
          </p>
          <Link
            href="/compte/profil"
            className="mt-3 inline-block text-sm font-semibold text-vert-profond underline-offset-4 hover:underline"
          >
            Modifier mes informations
          </Link>
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h2 className="font-display text-xl font-semibold text-vert-profond">
            Commandes récentes
          </h2>
          <Link
            href="/compte/commandes"
            className="text-sm font-semibold text-vert-profond underline-offset-4 hover:underline"
          >
            Tout voir
          </Link>
        </div>

        {recentOrders.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-light-outline-variant bg-white p-6 text-sm text-zinc-600">
            Aucune commande pour le moment.{" "}
            <Link href="/" className="font-semibold text-vert-profond underline-offset-4 hover:underline">
              Découvrir la boutique
            </Link>
          </div>
        ) : (
          <ul className="divide-y divide-light-outline-variant/40 overflow-hidden rounded-2xl border border-light-outline-variant/50 bg-white">
            {recentOrders.map((order) => (
              <li key={order.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                <div className="space-y-1">
                  <Link
                    href={`/compte/commandes/${order.id}`}
                    className="font-semibold text-vert-profond underline-offset-4 hover:underline"
                  >
                    {order.orderNumber}
                  </Link>
                  <p className="text-xs text-zinc-500">Passée le {formatDate(order.placedAt)}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className={`rounded-full px-3 py-1 text-xs font-semibold ${orderStatusTone(order.status)}`}>
                    {formatOrderStatus(order.status)}
                  </span>
                  <span className="text-sm font-semibold text-vert-profond">
                    {formatMoney(order.totalDisplay ?? order.totalXof, order.currency)}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
