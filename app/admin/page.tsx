import type { Metadata } from "next";
import Link from "next/link";
import { Alert } from "@/components/ui/alert";
import { PageHeader } from "@/components/ui/page-header";
import { formatDate, formatMoney, formatOrderStatus } from "@/features/auth/format";
import {
  getAdminOrders,
  getAdminOverview,
  requireAdminProfile,
} from "@/features/auth/queries";

export const instant = false;

export const metadata: Metadata = {
  title: "Tableau de bord administrateur",
  robots: { index: false, follow: false },
};

export default async function AdminHomePage() {
  await requireAdminProfile("/admin");
  const [overview, orders] = await Promise.all([getAdminOverview(), getAdminOrders()]);
  const recentOrders = orders.slice(0, 5);

  const stats = [
    { label: "Commandes totales", value: overview.totalOrders, href: "/admin/commandes" },
    { label: "Commandes en attente", value: overview.pendingOrders, href: "/admin/commandes?statut=pending" },
    { label: "Paiements à vérifier", value: overview.pendingPayments, href: "/admin/commandes" },
    { label: "Clients", value: overview.totalCustomers, href: "/admin/utilisateurs" },
    { label: "Administrateurs actifs", value: overview.activeAdmins, href: "/admin/utilisateurs" },
  ];

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Pilotage"
        title="Tableau de bord"
        description="Vue d'ensemble de l'activité de la boutique et des opérations à traiter."
      />

      {overview.activeAdmins > 1 ? (
        <Alert tone="warning" title="Plusieurs administrateurs actifs">
          Le bootstrap initial ne doit produire qu&apos;un seul administrateur. Vérifiez les
          rôles dans la base de données.
        </Alert>
      ) : null}

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {stats.map((stat) => (
          <Link
            key={stat.label}
            href={stat.href}
            className="rounded-2xl border border-light-outline-variant/50 bg-white p-5 transition hover:border-vert-profond/30 hover:shadow-sm"
          >
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-zinc-500">
              {stat.label}
            </p>
            <p className="mt-2 font-display text-3xl font-semibold text-vert-profond">
              {stat.value}
            </p>
          </Link>
        ))}
      </section>

      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h2 className="font-display text-xl font-semibold text-vert-profond">
            Dernières commandes
          </h2>
          <Link
            href="/admin/commandes"
            className="text-sm font-semibold text-vert-profond underline-offset-4 hover:underline"
          >
            Toutes les commandes
          </Link>
        </div>

        {recentOrders.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-light-outline-variant bg-white p-6 text-sm text-zinc-600">
            Aucune commande enregistrée.
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-light-outline-variant/50 bg-white">
            <ul className="divide-y divide-light-outline-variant/40">
              {recentOrders.map((order) => (
                <li
                  key={order.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-5 py-4"
                >
                  <div>
                    <Link
                      href={`/admin/commandes/${order.id}`}
                      className="font-semibold text-vert-profond underline-offset-4 hover:underline"
                    >
                      {order.orderNumber}
                    </Link>
                    <p className="text-xs text-zinc-500">
                      {order.customerEmail ?? "Client sans e-mail"} ·{" "}
                      {formatDate(order.placedAt)}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="rounded-full bg-light-surface-container-high px-3 py-1 text-xs font-semibold text-zinc-700">
                      {formatOrderStatus(order.status)}
                    </span>
                    <span className="text-sm font-semibold text-vert-profond">
                      {formatMoney(order.totalDisplay ?? order.totalXof, order.currency)}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>
    </div>
  );
}
