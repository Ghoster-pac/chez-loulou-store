import { cache } from "react";
import { redirect } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Json } from "@/types/database";
import { evaluateAdminAccess } from "./authorization";
import { toAddressSnapshot } from "./format";
import { getSafeRedirectPath } from "./validation";
import type {
  AddressRecord,
  AdminOrderDetailRecord,
  AdminOrderRecord,
  AdminProfileRecord,
  AuthContext,
  AuthProfile,
  AuthUserSummary,
  OrderDetailRecord,
  OrderItemRecord,
  OrderRecord,
  PaymentRecord,
} from "./types";

const PROFILE_COLUMNS =
  "id,email,full_name,phone,avatar_path,role,is_active,marketing_opt_in,created_at,updated_at" as const;

const ADDRESS_COLUMNS =
  "id,user_id,label,recipient_name,phone,line1,line2,city,region,postal_code,country_code,is_default,created_at,updated_at" as const;

const MY_ORDER_COLUMNS =
  "id,order_number,status,payment_status,fulfillment_type,currency,subtotal_xof,discount_xof,shipping_xof,total_xof,total_display,customer_email,customer_phone,customer_note,shipping_address,cancellation_reason,placed_at,created_at,updated_at" as const;

const ADMIN_ORDER_COLUMNS =
  "id,order_number,user_id,status,payment_status,fulfillment_type,currency,subtotal_xof,discount_xof,shipping_xof,total_xof,total_display,customer_email,customer_phone,customer_note,shipping_address,cancellation_reason,internal_note,placed_at,created_at,updated_at" as const;

const ORDER_ITEM_COLUMNS =
  "id,product_name,product_slug,variant_name,sku,quantity,unit_price_xof,line_total_xof" as const;

const PAYMENT_COLUMNS =
  "id,order_id,amount_xof,currency,method,status,reference,rejection_reason,created_at" as const;

function toAuthUser(user: User): AuthUserSummary {
  return {
    id: user.id,
    email: user.email ?? null,
    emailConfirmed: Boolean(user.email_confirmed_at ?? user.confirmed_at),
  };
}

function toProfile(row: {
  id: string;
  email: string | null;
  full_name: string | null;
  phone: string | null;
  avatar_path: string | null;
  role: AuthProfile["role"];
  is_active: boolean;
  marketing_opt_in: boolean;
  created_at: string;
  updated_at: string;
}): AuthProfile {
  return {
    id: row.id,
    email: row.email,
    fullName: row.full_name,
    phone: row.phone,
    avatarPath: row.avatar_path,
    role: row.role,
    isActive: row.is_active,
    marketingOptIn: row.marketing_opt_in,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function toAddress(row: {
  id: string;
  user_id: string;
  label: string;
  recipient_name: string;
  phone: string;
  line1: string;
  line2: string | null;
  city: string;
  region: string | null;
  postal_code: string | null;
  country_code: string;
  is_default: boolean;
  created_at: string;
  updated_at: string;
}): AddressRecord {
  return {
    id: row.id,
    userId: row.user_id,
    label: row.label,
    recipientName: row.recipient_name,
    phone: row.phone,
    line1: row.line1,
    line2: row.line2,
    city: row.city,
    region: row.region,
    postalCode: row.postal_code,
    countryCode: row.country_code,
    isDefault: row.is_default,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function toOrderItem(row: {
  id: string;
  product_name: string;
  product_slug: string;
  variant_name: string;
  sku: string;
  quantity: number;
  unit_price_xof: number;
  line_total_xof: number | null;
}): OrderItemRecord {
  return {
    id: row.id,
    productName: row.product_name,
    productSlug: row.product_slug,
    variantName: row.variant_name,
    sku: row.sku,
    quantity: row.quantity,
    unitPriceXof: row.unit_price_xof,
    lineTotalXof: row.line_total_xof ?? row.unit_price_xof * row.quantity,
  };
}

function toOrder(row: {
  id: string | null;
  order_number: string | null;
  status: OrderRecord["status"] | null;
  payment_status: OrderRecord["paymentStatus"] | null;
  fulfillment_type: OrderRecord["fulfillmentType"] | null;
  currency: OrderRecord["currency"] | null;
  subtotal_xof: number | null;
  discount_xof: number | null;
  shipping_xof: number | null;
  total_xof: number | null;
  total_display: number | null;
  customer_email: string | null;
  customer_phone: string | null;
  customer_note: string | null;
  shipping_address: Json | null;
  cancellation_reason: string | null;
  placed_at: string | null;
  created_at: string | null;
  updated_at: string | null;
}): OrderRecord {
  return {
    id: row.id ?? "",
    orderNumber: row.order_number ?? "—",
    status: row.status ?? "pending",
    paymentStatus: row.payment_status ?? "pending",
    fulfillmentType: row.fulfillment_type ?? "delivery",
    currency: row.currency ?? "XOF",
    subtotalXof: row.subtotal_xof ?? 0,
    discountXof: row.discount_xof ?? 0,
    shippingXof: row.shipping_xof ?? 0,
    totalXof: row.total_xof ?? 0,
    totalDisplay: row.total_display,
    customerEmail: row.customer_email,
    customerPhone: row.customer_phone,
    customerNote: row.customer_note,
    shippingAddress: toAddressSnapshot(row.shipping_address),
    cancellationReason: row.cancellation_reason,
    placedAt: row.placed_at ?? row.created_at ?? new Date(0).toISOString(),
    createdAt: row.created_at ?? row.placed_at ?? new Date(0).toISOString(),
    updatedAt: row.updated_at ?? row.created_at ?? new Date(0).toISOString(),
  };
}

function toPayment(row: {
  id: string;
  order_id: string;
  amount_xof: number;
  currency: PaymentRecord["currency"];
  method: PaymentRecord["method"];
  status: PaymentRecord["status"];
  reference: string | null;
  rejection_reason: string | null;
  created_at: string;
}): PaymentRecord {
  return {
    id: row.id,
    orderId: row.order_id,
    amountXof: row.amount_xof,
    currency: row.currency,
    method: row.method,
    status: row.status,
    reference: row.reference,
    rejectionReason: row.rejection_reason,
    createdAt: row.created_at,
  };
}

/**
 * Reads the auth user (verified against Supabase Auth, not the cookie alone)
 * and the application profile. Cached per request to avoid duplicate calls.
 */
export const getAuthContext = cache(async (): Promise<AuthContext> => {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { user: null, profile: null };
  }

  const { data: profileRow } = await supabase
    .from("profiles")
    .select(PROFILE_COLUMNS)
    .eq("id", user.id)
    .maybeSingle();

  return {
    user: toAuthUser(user),
    profile: profileRow ? toProfile(profileRow) : null,
  };
});

export async function getAuthUser(): Promise<AuthUserSummary | null> {
  const context = await getAuthContext();
  return context.user;
}

export async function requireAuthenticatedProfile(
  nextPath = "/compte",
): Promise<{ user: AuthUserSummary; profile: AuthProfile | null }> {
  const context = await getAuthContext();

  if (!context.user) {
    redirect(`/login?next=${encodeURIComponent(getSafeRedirectPath(nextPath, "/compte"))}`);
  }

  if (context.profile && !context.profile.isActive) {
    redirect("/acces-refuse?compte=desactive");
  }

  return { user: context.user, profile: context.profile };
}

export async function requireAdminProfile(
  nextPath = "/admin",
): Promise<{ user: AuthUserSummary; profile: AuthProfile }> {
  const context = await getAuthContext();

  if (!context.user) {
    redirect(`/login?next=${encodeURIComponent(getSafeRedirectPath(nextPath, "/admin"))}`);
  }

  const access = evaluateAdminAccess(context);
  if (access.status !== "authorized") {
    redirect("/acces-refuse");
  }

  return { user: context.user, profile: access.profile };
}

export const getAddresses = cache(async (): Promise<AddressRecord[]> => {
  const context = await getAuthContext();
  if (!context.user) {
    return [];
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("addresses")
    .select(ADDRESS_COLUMNS)
    .eq("user_id", context.user.id)
    .order("is_default", { ascending: false })
    .order("created_at", { ascending: false });

  if (error || !data) {
    return [];
  }

  return data.map(toAddress);
});

export async function getAddressById(id: string): Promise<AddressRecord | null> {
  const context = await getAuthContext();
  if (!context.user) {
    return null;
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("addresses")
    .select(ADDRESS_COLUMNS)
    .eq("id", id)
    .eq("user_id", context.user.id)
    .maybeSingle();

  if (error || !data) {
    return null;
  }

  return toAddress(data);
}

export const getMyOrders = cache(async (): Promise<OrderRecord[]> => {
  const context = await getAuthContext();
  if (!context.user) {
    return [];
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("my_orders")
    .select(MY_ORDER_COLUMNS)
    .order("placed_at", { ascending: false });

  if (error || !data) {
    return [];
  }

  return data.map(toOrder);
});

export async function getMyOrderDetail(id: string): Promise<OrderDetailRecord | null> {
  const context = await getAuthContext();
  if (!context.user) {
    return null;
  }

  const supabase = await createSupabaseServerClient();
  const { data: orderRow, error } = await supabase
    .from("my_orders")
    .select(MY_ORDER_COLUMNS)
    .eq("id", id)
    .maybeSingle();

  if (error || !orderRow) {
    return null;
  }

  const { data: itemRows } = await supabase
    .from("order_items")
    .select(ORDER_ITEM_COLUMNS)
    .eq("order_id", id)
    .order("created_at", { ascending: true });

  const { data: paymentRows } = await supabase
    .from("payments")
    .select(PAYMENT_COLUMNS)
    .eq("order_id", id)
    .order("created_at", { ascending: false });

  return {
    ...toOrder(orderRow),
    items: (itemRows ?? []).map(toOrderItem),
    payments: (paymentRows ?? []).map(toPayment),
  };
}

export const getAdminOrders = cache(async (): Promise<AdminOrderRecord[]> => {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("admin_orders")
    .select(ADMIN_ORDER_COLUMNS)
    .order("placed_at", { ascending: false });

  if (error || !data) {
    return [];
  }

  return data.map((row) => ({
    ...toOrder(row),
    internalNote: row.internal_note,
    userId: row.user_id ?? "",
  }));
});

export async function getAdminOrderDetail(id: string): Promise<AdminOrderDetailRecord | null> {
  const supabase = await createSupabaseServerClient();
  const { data: orderRow, error } = await supabase
    .from("admin_orders")
    .select(ADMIN_ORDER_COLUMNS)
    .eq("id", id)
    .maybeSingle();

  if (error || !orderRow) {
    return null;
  }

  const [{ data: itemRows }, { data: paymentRows }] = await Promise.all([
    supabase
      .from("order_items")
      .select(ORDER_ITEM_COLUMNS)
      .eq("order_id", id)
      .order("created_at", { ascending: true }),
    supabase
      .from("payments")
      .select(PAYMENT_COLUMNS)
      .eq("order_id", id)
      .order("created_at", { ascending: false }),
  ]);

  return {
    ...toOrder(orderRow),
    internalNote: orderRow.internal_note,
    userId: orderRow.user_id ?? "",
    items: (itemRows ?? []).map(toOrderItem),
    payments: (paymentRows ?? []).map(toPayment),
  };
}

export const getAdminProfiles = cache(async (): Promise<AdminProfileRecord[]> => {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("id,email,full_name,phone,role,is_active,created_at")
    .order("created_at", { ascending: false });

  if (error || !data) {
    return [];
  }

  return data.map((row) => ({
    id: row.id,
    email: row.email,
    fullName: row.full_name,
    phone: row.phone,
    role: row.role,
    isActive: row.is_active,
    createdAt: row.created_at,
  }));
});

export interface AdminOverview {
  totalOrders: number;
  pendingOrders: number;
  pendingPayments: number;
  totalCustomers: number;
  activeAdmins: number;
}

export const getAdminOverview = cache(async (): Promise<AdminOverview> => {
  const supabase = await createSupabaseServerClient();

  const [orders, pendingOrders, pendingPayments, customers, admins] = await Promise.all([
    supabase.from("admin_orders").select("id", { count: "exact", head: true }),
    supabase
      .from("admin_orders")
      .select("id", { count: "exact", head: true })
      .eq("status", "pending"),
    supabase
      .from("payments")
      .select("id", { count: "exact", head: true })
      .in("status", ["pending", "proof_submitted"]),
    supabase
      .from("profiles")
      .select("id", { count: "exact", head: true })
      .eq("role", "customer"),
    supabase
      .from("profiles")
      .select("id", { count: "exact", head: true })
      .eq("role", "admin")
      .eq("is_active", true),
  ]);

  return {
    totalOrders: orders.count ?? 0,
    pendingOrders: pendingOrders.count ?? 0,
    pendingPayments: pendingPayments.count ?? 0,
    totalCustomers: customers.count ?? 0,
    activeAdmins: admins.count ?? 0,
  };
});
