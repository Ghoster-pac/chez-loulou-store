import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Alert } from "@/components/ui/alert";
import { PageHeader } from "@/components/ui/page-header";
import { SubmitButton } from "@/features/auth/components/submit-button";
import { cancelOrderAction } from "@/features/auth/actions";
import { canCustomerCancelOrder } from "@/features/auth/authorization";
import {
  formatAddressLines,
  formatDateTime,
  formatFulfillment,
  formatMoney,
  formatOrderStatus,
  formatPaymentMethod,
  formatPaymentStatus,
  orderStatusTone,
} from "@/features/auth/format";
import { getMyOrderDetail, requireAuthenticatedProfile } from "@/features/auth/queries";

export const instant = false;

export const metadata: Metadata = {
  title: "Détail de la commande",
  robots: { index: false, follow: false },
};

function firstValue(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function OrderDetailPage({
  params,
  searchParams,
}: PageProps<"/compte/commandes/[id]">) {
  const { id } = await params;
  await requireAuthenticatedProfile(`/compte/commandes/${id}`);
  const order = await getMyOrderDetail(id);

  if (!order) {
    notFound();
  }

  const query = await searchParams;
  const cancelled = firstValue(query.annulee) === "1";
  const cancelError = firstValue(query.erreur) === "annulation";
  const canCancel = canCustomerCancelOrder(order);
  const addressLines = formatAddressLines(order.shippingAddress);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={`Commande ${order.orderNumber}`}
        title={formatOrderStatus(order.status)}
        description={`Passée le ${formatDateTime(order.placedAt)} · ${formatFulfillment(order.fulfillmentType)}`}
        actions={
          <Link
            href="/compte/commandes"
            className="text-sm font-semibold text-vert-profond underline-offset-4 hover:underline"
          >
            Retour aux commandes
          </Link>
        }
      />

      {cancelled ? <Alert tone="success">Votre commande a bien été annulée.</Alert> : null}
      {cancelError ? (
        <Alert tone="error">
          Cette commande ne peut plus être annulée (paiement déjà vérifié ou commande
          expédiée).
        </Alert>
      ) : null}

      <section className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <div className="space-y-6">
          <div className="rounded-2xl border border-light-outline-variant/50 bg-white">
            <div className="border-b border-light-outline-variant/40 px-5 py-4">
              <h2 className="font-display text-lg font-semibold text-vert-profond">
                Articles commandés
              </h2>
            </div>
            <ul className="divide-y divide-light-outline-variant/40">
              {order.items.length === 0 ? (
                <li className="px-5 py-4 text-sm text-zinc-600">
                  Le détail des articles est indisponible.
                </li>
              ) : (
                order.items.map((item) => (
                  <li key={item.id} className="flex items-start justify-between gap-4 px-5 py-4">
                    <div>
                      <p className="font-semibold text-zinc-800">{item.productName}</p>
                      <p className="text-xs text-zinc-500">
                        {item.variantName} · {item.sku} · Qté {item.quantity}
                      </p>
                    </div>
                    <p className="text-sm font-semibold text-vert-profond">
                      {formatMoney(item.lineTotalXof, "XOF")}
                    </p>
                  </li>
                ))
              )}
            </ul>
            <dl className="space-y-2 border-t border-light-outline-variant/40 px-5 py-4 text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-zinc-600">Sous-total</dt>
                <dd className="font-medium">{formatMoney(order.subtotalXof, "XOF")}</dd>
              </div>
              {order.discountXof > 0 ? (
                <div className="flex justify-between gap-3">
                  <dt className="text-zinc-600">Remise</dt>
                  <dd className="font-medium">-{formatMoney(order.discountXof, "XOF")}</dd>
                </div>
              ) : null}
              <div className="flex justify-between gap-3">
                <dt className="text-zinc-600">Livraison</dt>
                <dd className="font-medium">{formatMoney(order.shippingXof, "XOF")}</dd>
              </div>
              <div className="flex justify-between gap-3 border-t border-light-outline-variant/40 pt-2 text-base">
                <dt className="font-semibold text-vert-profond">Total</dt>
                <dd className="font-semibold text-vert-profond">
                  {formatMoney(order.totalDisplay ?? order.totalXof, order.currency)}
                </dd>
              </div>
            </dl>
          </div>

          <div className="rounded-2xl border border-light-outline-variant/50 bg-white p-5">
            <h2 className="font-display text-lg font-semibold text-vert-profond">Paiements</h2>
            {order.payments.length === 0 ? (
              <p className="mt-3 text-sm text-zinc-600">Aucun paiement enregistré.</p>
            ) : (
              <ul className="mt-3 space-y-3">
                {order.payments.map((payment) => (
                  <li
                    key={payment.id}
                    className="rounded-xl border border-light-outline-variant/40 bg-light-surface-container-lowest p-4 text-sm"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-semibold text-zinc-800">
                        {formatPaymentMethod(payment.method)}
                      </p>
                      <span className="rounded-full bg-light-surface-container-high px-3 py-1 text-xs font-semibold text-zinc-700">
                        {formatPaymentStatus(payment.status)}
                      </span>
                    </div>
                    <p className="mt-1 text-zinc-600">
                      {formatMoney(payment.amountXof, "XOF")}
                      {payment.reference ? ` · Réf. ${payment.reference}` : ""}
                    </p>
                    {payment.rejectionReason ? (
                      <p className="mt-1 text-xs text-light-secondary">
                        Motif : {payment.rejectionReason}
                      </p>
                    ) : null}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <aside className="space-y-6">
          <div className="rounded-2xl border border-light-outline-variant/50 bg-white p-5">
            <h2 className="font-display text-lg font-semibold text-vert-profond">
              Suivi de la commande
            </h2>
            <div className="mt-3 space-y-3 text-sm">
              <p>
                <span className="text-zinc-500">Statut : </span>
                <span
                  className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${orderStatusTone(order.status)}`}
                >
                  {formatOrderStatus(order.status)}
                </span>
              </p>
              <p>
                <span className="text-zinc-500">Paiement : </span>
                <span className="font-medium text-zinc-800">
                  {formatPaymentStatus(order.paymentStatus)}
                </span>
              </p>
              <p>
                <span className="text-zinc-500">Mode : </span>
                <span className="font-medium text-zinc-800">
                  {formatFulfillment(order.fulfillmentType)}
                </span>
              </p>
              {order.customerNote ? (
                <p className="text-zinc-600">
                  <span className="text-zinc-500">Note : </span>
                  {order.customerNote}
                </p>
              ) : null}
            </div>

            {canCancel ? (
              <form action={cancelOrderAction} className="mt-4">
                <input type="hidden" name="orderId" value={order.id} />
                <SubmitButton
                  label="Annuler la commande"
                  pendingLabel="Annulation…"
                  variant="danger"
                  size="sm"
                />
              </form>
            ) : (
              <p className="mt-4 text-xs text-zinc-500">
                Cette commande ne peut plus être annulée depuis votre espace.
              </p>
            )}
          </div>

          {addressLines.length > 0 ? (
            <div className="rounded-2xl border border-light-outline-variant/50 bg-white p-5">
              <h2 className="font-display text-lg font-semibold text-vert-profond">
                Adresse de livraison
              </h2>
              <address className="mt-3 space-y-0.5 text-sm not-italic text-zinc-600">
                {addressLines.map((line, index) => (
                  <p key={`${line}-${index}`}>{line}</p>
                ))}
              </address>
            </div>
          ) : null}
        </aside>
      </section>
    </div>
  );
}
