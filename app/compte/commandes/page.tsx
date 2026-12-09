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
import { getMyOrders, requireAuthenticatedProfile } from "@/features/auth/queries";

export const instant = false;

export const metadata: Metadata = {
  title: "Mes commandes",
  robots: { index: false, follow: false },
};

export default async function OrdersPage() {
  await requireAuthenticatedProfile("/compte/commandes");
  const orders = await getMyOrders();

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Historique"
        title="Mes commandes"
        description="Suivez l'état de vos commandes et consultez leur détail."
      />

      {orders.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-light-outline-variant bg-white p-8 text-center">
          <p className="font-semibold text-vert-profond">Aucune commande pour le moment</p>
          <p className="mt-2 text-sm text-zinc-600">
            Vos prochaines commandes apparaîtront ici automatiquement.
          </p>
          <Link
            href="/"
            className="mt-4 inline-flex rounded-full bg-light-primary px-5 py-2.5 text-sm font-semibold text-light-on-primary transition hover:bg-vert-profond"
          >
            Découvrir la boutique
          </Link>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-light-outline-variant/50 bg-white">
          <div className="hidden grid-cols-[1.4fr_1fr_1fr_auto] gap-4 border-b border-light-outline-variant/50 bg-light-surface-container-low px-5 py-3 text-xs font-semibold uppercase tracking-[0.12em] text-zinc-500 sm:grid">
            <span>Commande</span>
            <span>Date</span>
            <span>Statut</span>
            <span className="text-right">Total</span>
          </div>

          <ul className="divide-y divide-light-outline-variant/40">
            {orders.map((order) => (
              <li
                key={order.id}
                className="grid gap-3 px-5 py-4 sm:grid-cols-[1.4fr_1fr_1fr_auto] sm:items-center"
              >
                <div>
                  <Link
                    href={`/compte/commandes/${order.id}`}
                    className="font-semibold text-vert-profond underline-offset-4 hover:underline"
                  >
                    {order.orderNumber}
                  </Link>
                  <p className="text-xs text-zinc-500">{formatPaymentStatus(order.paymentStatus)}</p>
                </div>
                <p className="text-sm text-zinc-600">{formatDate(order.placedAt)}</p>
                <div>
                  <span
                    className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${orderStatusTone(order.status)}`}
                  >
                    {formatOrderStatus(order.status)}
                  </span>
                </div>
                <p className="text-sm font-semibold text-vert-profond sm:text-right">
                  {formatMoney(order.totalDisplay ?? order.totalXof, order.currency)}
                </p>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
