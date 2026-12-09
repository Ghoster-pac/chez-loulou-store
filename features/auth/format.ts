import { formatCurrency } from "@/lib/config/market";
import type { Json } from "@/types/database";
import type {
  CurrencyCode,
  FulfillmentType,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  UserRole,
} from "./types";

const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pending: "En attente",
  confirmed: "Confirmée",
  processing: "En préparation",
  ready_for_pickup: "Prête au retrait",
  shipped: "Expédiée",
  delivered: "Livrée",
  cancelled: "Annulée",
  refunded: "Remboursée",
};

const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  pending: "Paiement en attente",
  proof_submitted: "Justificatif envoyé",
  verified: "Paiement vérifié",
  rejected: "Paiement rejeté",
  refunded: "Remboursé",
  cancelled: "Paiement annulé",
};

const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  orange_money: "Orange Money",
  mtn_momo: "MTN MoMo",
  moov_money: "Moov Money",
  wave: "Wave",
  bank_transfer: "Virement bancaire",
  cash_on_delivery: "Paiement à la livraison",
  cash_in_store: "Espèces en boutique",
  other: "Autre",
};

const FULFILLMENT_LABELS: Record<FulfillmentType, string> = {
  delivery: "Livraison",
  pickup: "Retrait en boutique",
};

const ROLE_LABELS: Record<UserRole, string> = {
  customer: "Client",
  admin: "Administrateur",
};

const CURRENCY_LABELS: Record<CurrencyCode, string> = {
  XOF: "FCFA",
  EUR: "EUR",
  USD: "USD",
};

const STATUS_TONES: Record<OrderStatus, string> = {
  pending: "bg-warning-container text-on-warning-container",
  confirmed: "bg-light-primary-container text-light-on-primary-container",
  processing: "bg-light-primary-container text-light-on-primary-container",
  ready_for_pickup: "bg-light-primary-container text-light-on-primary-container",
  shipped: "bg-light-secondary-container text-light-on-secondary-container",
  delivered: "bg-success-container text-on-success-container",
  cancelled: "bg-zinc-200 text-zinc-700",
  refunded: "bg-zinc-200 text-zinc-700",
};

export function formatOrderStatus(status: OrderStatus): string {
  return ORDER_STATUS_LABELS[status] ?? status;
}

export function orderStatusTone(status: OrderStatus): string {
  return STATUS_TONES[status] ?? "bg-zinc-200 text-zinc-700";
}

export function formatPaymentStatus(status: PaymentStatus): string {
  return PAYMENT_STATUS_LABELS[status] ?? status;
}

export function formatPaymentMethod(method: PaymentMethod): string {
  return PAYMENT_METHOD_LABELS[method] ?? method;
}

export function formatFulfillment(type: FulfillmentType): string {
  return FULFILLMENT_LABELS[type] ?? type;
}

export function formatRole(role: UserRole): string {
  return ROLE_LABELS[role] ?? role;
}

export function formatCurrencyLabel(currency: CurrencyCode): string {
  return CURRENCY_LABELS[currency] ?? currency;
}

export function formatMoney(amountXof: number | null | undefined, currency: CurrencyCode = "XOF"): string {
  return formatCurrency(amountXof ?? 0, currency);
}

export function formatDate(value: string | null | undefined): string {
  if (!value) {
    return "—";
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  return new Intl.DateTimeFormat("fr-CI", { dateStyle: "medium" }).format(date);
}

export function formatDateTime(value: string | null | undefined): string {
  if (!value) {
    return "—";
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  return new Intl.DateTimeFormat("fr-CI", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function readString(source: Record<string, unknown>, key: string): string | null {
  const value = source[key];
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

export function formatAddressLines(address: Record<string, unknown> | null | undefined): string[] {
  if (!address) {
    return [];
  }

  const recipient = readString(address, "recipient_name");
  const line1 = readString(address, "line1");
  const line2 = readString(address, "line2");
  const city = readString(address, "city");
  const region = readString(address, "region");
  const country = readString(address, "country_code");
  const phone = readString(address, "phone");

  return [recipient, line1, line2, [city, region, country].filter(Boolean).join(", "), phone].filter(
    (line): line is string => Boolean(line),
  );
}

/** Converts the DB jsonb snapshot into a plain object without trusting its shape. */
export function toAddressSnapshot(value: Json | null | undefined): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return null;
  }

  return value as Record<string, unknown>;
}
