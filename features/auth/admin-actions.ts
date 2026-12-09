"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { evaluateAdminAccess } from "./authorization";
import { getAuthContext } from "./queries";
import type { OrderStatus } from "./types";
import { getSafeRedirectPath, readText } from "./validation";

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

function isOrderStatus(value: string): value is OrderStatus {
  return (ORDER_STATUSES as readonly string[]).includes(value);
}

/**
 * Re-verifies the administrator role on every sensitive operation.
 * The database RPCs perform the same check independently.
 */
async function requireAdminForAction(nextPath: string): Promise<void> {
  const context = await getAuthContext();

  if (!context.user) {
    redirect(`/login?next=${encodeURIComponent(getSafeRedirectPath(nextPath, "/admin"))}`);
  }

  const access = evaluateAdminAccess(context);
  if (access.status !== "authorized") {
    redirect("/acces-refuse");
  }
}

export async function adminUpdateOrderStatusAction(formData: FormData): Promise<void> {
  await requireAdminForAction("/admin/commandes");

  const orderId = readText(formData, "orderId");
  const status = readText(formData, "status");
  const reason = readText(formData, "reason");

  if (!orderId || !isOrderStatus(status)) {
    redirect("/admin/commandes?erreur=statut");
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.rpc("admin_update_order_status", {
    p_order_id: orderId,
    p_status: status,
    p_reason: reason || undefined,
  });

  revalidatePath("/admin");
  revalidatePath("/admin/commandes");
  revalidatePath(`/admin/commandes/${orderId}`);

  redirect(
    error
      ? `/admin/commandes/${orderId}?erreur=statut`
      : `/admin/commandes/${orderId}?maj=statut`,
  );
}

export async function adminSetOrderNoteAction(formData: FormData): Promise<void> {
  await requireAdminForAction("/admin/commandes");

  const orderId = readText(formData, "orderId");
  const note = readText(formData, "internalNote");

  if (!orderId) {
    redirect("/admin/commandes?erreur=commande");
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.rpc("admin_set_order_note", {
    p_order_id: orderId,
    p_internal_note: note,
  });

  revalidatePath(`/admin/commandes/${orderId}`);

  redirect(
    error
      ? `/admin/commandes/${orderId}?erreur=note`
      : `/admin/commandes/${orderId}?maj=note`,
  );
}

export async function adminReviewPaymentAction(formData: FormData): Promise<void> {
  await requireAdminForAction("/admin/commandes");

  const paymentId = readText(formData, "paymentId");
  const orderId = readText(formData, "orderId");
  const decision = readText(formData, "decision");
  const reason = readText(formData, "reason");

  if (!paymentId || !orderId || (decision !== "approve" && decision !== "reject")) {
    redirect("/admin/commandes?erreur=paiement");
  }

  if (decision === "reject" && !reason) {
    redirect(`/admin/commandes/${orderId}?erreur=motif`);
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.rpc("admin_review_payment", {
    p_payment_id: paymentId,
    p_approve: decision === "approve",
    p_reason: reason || undefined,
  });

  revalidatePath("/admin");
  revalidatePath("/admin/commandes");
  revalidatePath(`/admin/commandes/${orderId}`);

  redirect(
    error
      ? `/admin/commandes/${orderId}?erreur=paiement`
      : `/admin/commandes/${orderId}?maj=paiement`,
  );
}

export async function adminSetUserActiveAction(formData: FormData): Promise<void> {
  await requireAdminForAction("/admin/utilisateurs");

  const userId = readText(formData, "userId");
  const active = readText(formData, "active") === "true";

  if (!userId) {
    redirect("/admin/utilisateurs?erreur=profil");
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.rpc("admin_set_user_active", {
    p_user_id: userId,
    p_is_active: active,
  });

  revalidatePath("/admin");
  revalidatePath("/admin/utilisateurs");

  redirect(
    error
      ? "/admin/utilisateurs?erreur=statut"
      : `/admin/utilisateurs?maj=1`,
  );
}
