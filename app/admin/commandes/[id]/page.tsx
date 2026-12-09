import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Alert } from "@/components/ui/alert";
import { Field, Select, Textarea } from "@/components/ui/form";
import { PageHeader } from "@/components/ui/page-header";
import {
  adminReviewPaymentAction,
  adminSetOrderNoteAction,
  adminUpdateOrderStatusAction,
} from "@/features/auth/admin-actions";
import { SubmitButton } from "@/features/auth/components/submit-button";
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
import { getAdminOrderDetail, requireAdminProfile } from "@/features/auth/queries";
import type { OrderStatus } from "@/features/auth/types";

export const instant = false;

export const metadata: Metadata = {
  title: "Détail commande",
  robots: { index: false, follow: false },
};

const ORDER_STATUSES: readonly OrderStatus[] = [
  "pending",
  "confirmed",
  "processing",
  "ready_for_pickup",
  "shipped",
  "delivered",
  "cancelled",
  "refunded",
];

const ERROR_MESSAGES: Record<string, string> = {
  statut: "Le statut de la commande n'a pas pu être mis à jour.",
  note: "La note interne n'a pas pu être enregistrée.",
  paiement: "Le paiement n'a pas pu être traité.",
  motif: "Un motif de rejet est requis.",
};

function firstValue(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function AdminOrderDetailPage({
  params,
  searchParams,
}: PageProps<"/admin/commandes/[id]">) {
  const { id } = await params;
  await requireAdminProfile(`/admin/commandes/${id}`);
  const order = await getAdminOrderDetail(id);

  if (!order) {
    notFound();
  }

  const query = await searchParams;
  const updated = firstValue(query.maj);
  const errorMessage = ERROR_MESSAGES[firstValue(query.erreur) ?? ""];
  const addressLines = formatAddressLines(order.shippingAddress);
  const pendingPayments = order.payments.filter(
    (payment) => payment.status === "pending" || payment.status === "proof_submitted",
  );

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={`Commande ${order.orderNumber}`}
        title={formatOrderStatus(order.status)}
        description={`${formatDateTime(order.placedAt)} · ${formatFulfillment(order.fulfillmentType)} · ${order.customerEmail ?? "client sans e-mail"}`}
        actions={
          <Link
            href="/admin/commandes"
            className="text-sm font-semibold text-vert-profond underline-offset-4 hover:underline"
          >
            Retour aux commandes
          </Link>
        }
      />

      {updated ? (
        <Alert tone="success">
          {updated === "statut"
            ? "Le statut de la commande a été mis à jour."
            : updated === "note"
              ? "La note interne a été enregistrée."
              : "Le paiement a été traité."}
        </Alert>
      ) : null}
      {errorMessage ? <Alert tone="error">{errorMessage}</Alert> : null}

      <section className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <div className="space-y-6">
          <div className="rounded-2xl border border-light-outline-variant/50 bg-white">
            <div className="border-b border-light-outline-variant/40 px-5 py-4">
              <h2 className="font-display text-lg font-semibold text-vert-profond">Articles</h2>
            </div>
            <ul className="divide-y divide-light-outline-variant/40">
              {order.items.map((item) => (
                <li key={item.id} className="flex items-start justify-between gap-4 px-5 py-4 text-sm">
                  <div>
                    <p className="font-semibold text-zinc-800">{item.productName}</p>
                    <p className="text-xs text-zinc-500">
                      {item.variantName} · {item.sku} · Qté {item.quantity}
                    </p>
                  </div>
                  <p className="font-semibold text-vert-profond">
                    {formatMoney(item.lineTotalXof, "XOF")}
                  </p>
                </li>
              ))}
            </ul>
            <dl className="space-y-2 border-t border-light-outline-variant/40 px-5 py-4 text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-zinc-600">Sous-total</dt>
                <dd>{formatMoney(order.subtotalXof, "XOF")}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-zinc-600">Remise</dt>
                <dd>-{formatMoney(order.discountXof, "XOF")}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-zinc-600">Livraison</dt>
                <dd>{formatMoney(order.shippingXof, "XOF")}</dd>
              </div>
              <div className="flex justify-between gap-3 border-t border-light-outline-variant/40 pt-2 font-semibold text-vert-profond">
                <dt>Total</dt>
                <dd>{formatMoney(order.totalDisplay ?? order.totalXof, order.currency)}</dd>
              </div>
            </dl>
          </div>

          <div className="rounded-2xl border border-light-outline-variant/50 bg-white p-5">
            <h2 className="font-display text-lg font-semibold text-vert-profond">Paiements</h2>
            {order.payments.length === 0 ? (
              <p className="mt-3 text-sm text-zinc-600">Aucun paiement enregistré.</p>
            ) : (
              <ul className="mt-3 space-y-4">
                {order.payments.map((payment) => {
                  const reviewable =
                    payment.status === "pending" || payment.status === "proof_submitted";
                  return (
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

                      {reviewable ? (
                        <form action={adminReviewPaymentAction} className="mt-3 space-y-2">
                          <input type="hidden" name="paymentId" value={payment.id} />
                          <input type="hidden" name="orderId" value={order.id} />
                          <Field
                            label={`Motif (obligatoire en cas de rejet)`}
                            htmlFor={`reason-${payment.id}`}
                          >
                            <Textarea
                              id={`reason-${payment.id}`}
                              name="reason"
                              rows={2}
                              placeholder="Précisez le motif si vous rejetez ce paiement."
                            />
                          </Field>
                          <div className="flex flex-wrap gap-2">
                            <SubmitButton
                              label="Approuver"
                              pendingLabel="Traitement…"
                              size="sm"
                              name="decision"
                              value="approve"
                            />
                            <SubmitButton
                              label="Rejeter"
                              pendingLabel="Traitement…"
                              size="sm"
                              variant="danger"
                              name="decision"
                              value="reject"
                            />
                          </div>
                        </form>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            )}

            {pendingPayments.length === 0 ? (
              <p className="mt-3 text-xs text-zinc-500">
                Aucun paiement en attente de vérification.
              </p>
            ) : null}
          </div>
        </div>

        <aside className="space-y-6">
          <div className="rounded-2xl border border-light-outline-variant/50 bg-white p-5">
            <h2 className="font-display text-lg font-semibold text-vert-profond">
              Statut de la commande
            </h2>
            <p className="mt-1 text-sm text-zinc-600">
              Statut actuel :{" "}
              <span
                className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${orderStatusTone(order.status)}`}
              >
                {formatOrderStatus(order.status)}
              </span>
            </p>
            <form action={adminUpdateOrderStatusAction} className="mt-4 space-y-3">
              <input type="hidden" name="orderId" value={order.id} />
              <Field label="Nouveau statut" htmlFor="status">
                <Select id="status" name="status" defaultValue={order.status}>
                  {ORDER_STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {formatOrderStatus(status)}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Motif (facultatif)" htmlFor="status-reason">
                <Textarea
                  id="status-reason"
                  name="reason"
                  rows={2}
                  placeholder="Ex. rupture de stock, adresse incomplète…"
                />
              </Field>
              <SubmitButton label="Mettre à jour le statut" pendingLabel="Mise à jour…" size="sm" />
            </form>
          </div>

          <div className="rounded-2xl border border-light-outline-variant/50 bg-white p-5">
            <h2 className="font-display text-lg font-semibold text-vert-profond">Note interne</h2>
            <form action={adminSetOrderNoteAction} className="mt-3 space-y-3">
              <input type="hidden" name="orderId" value={order.id} />
              <Field label="Note visible uniquement par les administrateurs" htmlFor="internalNote">
                <Textarea
                  id="internalNote"
                  name="internalNote"
                  rows={4}
                  defaultValue={order.internalNote ?? ""}
                  placeholder="Instructions de préparation, informations de suivi…"
                />
              </Field>
              <SubmitButton label="Enregistrer la note" pendingLabel="Enregistrement…" size="sm" />
            </form>
          </div>

          <div className="rounded-2xl border border-light-outline-variant/50 bg-white p-5 text-sm">
            <h2 className="font-display text-lg font-semibold text-vert-profond">Client</h2>
            <p className="mt-2 break-all text-zinc-700">{order.customerEmail ?? "—"}</p>
            <p className="text-zinc-600">{order.customerPhone ?? "Téléphone non renseigné"}</p>
            {order.customerNote ? (
              <p className="mt-2 text-zinc-600">
                <span className="text-zinc-500">Note client : </span>
                {order.customerNote}
              </p>
            ) : null}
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
