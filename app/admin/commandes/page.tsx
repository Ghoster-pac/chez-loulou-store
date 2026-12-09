import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/ui/page-header";
import {
  formatDate,
  formatMoney,
  formatOrderStatus,
  formatPaymentStatus,
  orderStatusTone,
} from "@/features/auth/format";
import { getAdminOrders, requireAdminProfile } from "@/features/auth/queries";
import type { OrderStatus } from "@/features/auth/types";

export const instant = false;

export const metadata: Metadata = {
  title: "Commandes",
  robots: { index: false, follow: false },
};

const STATUS_FILTERS: ReadonlyArray<{ value: OrderStatus | "all"; label: string }> = [
  { value: "all", label: "Toutes" },
  { value: "pending", label: "En attente" },
  { value: "confirmed", label: "Confirmées" },
  { value: "processing", label: "En préparation" },
  { value: "ready_for_pickup", label: "Prêtes au retrait" },
  { value: "shipped", label: "Expédiées" },
  { value: "delivered", label: "Livrées" },
  { value: "cancelled", label: "Annulées" },
  { value: "refunded", label: "Remboursées" },
];

const ORDER_STATUS_VALUES = new Set<string>(STATUS_FILTERS.map((filter) => filter.value));

function firstValue(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function AdminOrdersPage({ searchParams }: PageProps<"/admin/commandes">) {
  await requireAdminProfile("/admin/commandes");
  const params = await searchParams;
  const requested = firstValue(params.statut) ?? "all";
  const activeFilter = ORDER_STATUS_VALUES.has(requested) ? requested : "all";

  const orders = await getAdminOrders();
  const filtered =
    activeFilter === "all"
      ? orders
      : orders.filter((order) => order.status === activeFilter);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Opérations"
        title="Commandes"
        description="Consultez et traitez les commandes clients : statut, note interne et paiements."
      />

      <nav aria-label="Filtrer les commandes" className="flex flex-wrap gap-2">
        {STATUS_FILTERS.map((filter) => {
          const isActive = activeFilter === filter.value;
          return (
            <Link
              key={filter.value}
              href={filter.value === "all" ? "/admin/commandes" : `/admin/commandes?statut=${filter.value}`}
              className={
                isActive
                  ? "rounded-full bg-vert-profond px-4 py-2 text-sm font-semibold text-white"
                  : "rounded-full border border-light-outline-variant/60 bg-white px-4 py-2 text-sm font-medium text-zinc-700 transition hover:border-vert-profond/30 hover:text-vert-profond"
              }
            >
              {filter.label}
            </Link>
          );
        })}
      </nav>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-light-outline-variant bg-white p-8 text-center text-sm text-zinc-600">
          Aucune commande ne correspond à ce filtre.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-light-outline-variant/50 bg-white">
          <table className="min-w-full divide-y divide-light-outline-variant/40 text-sm">
            <thead className="bg-light-surface-container-low text-left text-xs font-semibold uppercase tracking-[0.12em] text-zinc-500">
              <tr>
                <th scope="col" className="px-4 py-3">Commande</th>
                <th scope="col" className="px-4 py-3">Client</th>
                <th scope="col" className="px-4 py-3">Date</th>
                <th scope="col" className="px-4 py-3">Statut</th>
                <th scope="col" className="px-4 py-3">Paiement</th>
                <th scope="col" className="px-4 py-3 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-light-outline-variant/40">
              {filtered.map((order) => (
                <tr key={order.id} className="align-top">
                  <td className="px-4 py-3">
                    <Link
                      href={`/admin/commandes/${order.id}`}
                      className="font-semibold text-vert-profond underline-offset-4 hover:underline"
                    >
                      {order.orderNumber}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-zinc-600">
                    {order.customerEmail ?? "—"}
                    {order.customerPhone ? (
                      <span className="block text-xs text-zinc-500">{order.customerPhone}</span>
                    ) : null}
                  </td>
                  <td className="px-4 py-3 text-zinc-600">{formatDate(order.placedAt)}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${orderStatusTone(order.status)}`}
                    >
                      {formatOrderStatus(order.status)}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-zinc-600">
                    {formatPaymentStatus(order.paymentStatus)}
                  </td>
                  <td className="px-4 py-3 text-right font-semibold text-vert-profond">
                    {formatMoney(order.totalDisplay ?? order.totalXof, order.currency)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
