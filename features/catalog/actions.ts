import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requireAdminProfile } from "@/features/auth/queries";
import { validateCatalogInput } from "./validation";

function getRpc(supabase: Awaited<ReturnType<typeof createSupabaseServerClient>>) {
  return supabase.rpc as unknown as (
    name: string,
    args: Record<string, unknown>,
  ) => Promise<{ data: unknown; error: { message: string } | null }>;
}

export async function saveCatalogProduct(formData: FormData) {
  "use server";
  await requireAdminProfile("/admin/catalogue");
  const parsed = validateCatalogInput({
    name: formData.get("name"), slug: formData.get("slug"), sku: formData.get("sku"),
    categoryId: formData.get("categoryId"), basePrice: formData.get("basePrice"),
    compareAtPrice: formData.get("compareAtPrice"), status: formData.get("status"),
    description: formData.get("description"), details: formData.get("details"),
    attributes: formData.get("attributes"), variants: formData.get("variants"), images: formData.get("images"),
    id: formData.get("id"), featured: formData.get("featured"),
  });
  if (!parsed.ok) return { error: parsed.error };

  const supabase = await createSupabaseServerClient();
  const { data, error } = await getRpc(supabase)("admin_save_catalog_product", {
    p_product: parsed.product,
    p_variants: parsed.variants,
    p_images: parsed.images,
  });
  if (error) return { error: error.message };
  return { id: String(data) };
}

export async function adjustInventory(formData: FormData) {
  "use server";
  await requireAdminProfile("/admin/stock");
  const variantId = String(formData.get("variantId") ?? "");
  const delta = Number(formData.get("delta"));
  const reason = String(formData.get("reason") ?? "").trim();
  const threshold = Number(formData.get("threshold"));
  if (!/^[0-9a-f-]{36}$/i.test(variantId)) return { error: "Variante invalide." };
  if (!Number.isSafeInteger(delta) || delta === 0 || Math.abs(delta) > 1000000) {
    return { error: "Saisissez un ajustement entier non nul (±1 000 000 maximum)." };
  }
  if (!Number.isSafeInteger(threshold) || threshold < 0 || threshold > 1000000) {
    return { error: "Le seuil d’alerte doit être un entier positif ou nul." };
  }
  if (!reason || reason.length > 500) return { error: "Un motif de 1 à 500 caractères est requis." };

  const supabase = await createSupabaseServerClient();
  const rpc = getRpc(supabase);
  const { error: movementError } = await rpc("admin_adjust_stock", {
    p_variant_id: variantId,
    p_on_hand_delta: delta,
    p_reserved_delta: 0,
    p_reason: reason,
  });
  if (movementError) return { error: movementError.message };
  const { error: thresholdError } = await rpc("admin_set_stock_threshold", {
    p_variant_id: variantId,
    p_threshold: threshold,
  });
  if (thresholdError) return { error: thresholdError.message };
  return { success: true };
}

export async function archiveCatalogProduct(formData: FormData) {
  "use server";
  await requireAdminProfile("/admin/catalogue");
  const id = String(formData.get("id") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(id)) return { error: "Produit invalide." };
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("products").update({ status: "archived" }).eq("id", id);
  return error ? { error: error.message } : { success: true };
}

export async function saveCategory(formData: FormData) {
  "use server";
  await requireAdminProfile("/admin/catalogue");
  const id = String(formData.get("id") ?? "").trim();
  const name = String(formData.get("name") ?? "").trim();
  const parentId = String(formData.get("parentId") ?? "").trim() || null;
  const slug = String(formData.get("slug") ?? "").trim().toLowerCase();
  const description = String(formData.get("description") ?? "").trim() || null;
  if (name.length < 1 || name.length > 120 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    return { error: "Nom (1–120 caractères) et slug valide requis." };
  }
  if (parentId && (!/^[0-9a-f-]{36}$/i.test(parentId) || parentId === id)) {
    return { error: "Catégorie parente invalide." };
  }
  const supabase = await createSupabaseServerClient();
  const payload = { name, slug, parent_id: parentId, description };
  const result = id
    ? await supabase.from("categories").update(payload).eq("id", id)
    : await supabase.from("categories").insert(payload);
  return result.error ? { error: result.error.message } : { success: true };
}
