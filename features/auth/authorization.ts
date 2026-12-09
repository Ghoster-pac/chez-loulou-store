import type { AuthContext, AuthProfile, OrderStatus, PaymentStatus } from "./types";

export type AdminDenialReason = "missing_profile" | "not_admin" | "inactive";

export type AdminAccess =
  | { status: "unauthenticated" }
  | { status: "forbidden"; reason: AdminDenialReason }
  | { status: "authorized"; userId: string; profile: AuthProfile };

/**
 * Single source of truth for application-level admin authorization.
 * The role always comes from public.profiles, never from user metadata.
 */
export function evaluateAdminAccess(context: AuthContext): AdminAccess {
  if (!context.user) {
    return { status: "unauthenticated" };
  }

  if (!context.profile) {
    return { status: "forbidden", reason: "missing_profile" };
  }

  if (context.profile.role !== "admin") {
    return { status: "forbidden", reason: "not_admin" };
  }

  if (!context.profile.isActive) {
    return { status: "forbidden", reason: "inactive" };
  }

  return {
    status: "authorized",
    userId: context.user.id,
    profile: context.profile,
  };
}

export function isActiveAdmin(profile: AuthProfile | null): boolean {
  return Boolean(profile && profile.role === "admin" && profile.isActive);
}

const CANCELLABLE_STATUSES: ReadonlySet<OrderStatus> = new Set(["pending", "confirmed"]);

export function canCustomerCancelOrder(order: {
  status: OrderStatus;
  paymentStatus: PaymentStatus;
}): boolean {
  return CANCELLABLE_STATUSES.has(order.status) && order.paymentStatus !== "verified";
}
