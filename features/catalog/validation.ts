export type CatalogStatus = "draft" | "active" | "archived";

export interface CatalogVariantInput {
  id?: string;
  sku: string;
  name: string;
  color_name?: string | null;
  color_hex?: string | null;
  size?: string | null;
  price_xof?: number | null;
  initial_stock?: number;
  is_active?: boolean;
}

export interface CatalogImageInput {
  storage_path: string;
  alt_text?: string | null;
  is_primary?: boolean;
}

export function validateCatalogInput(input: Record<string, FormDataEntryValue | unknown>) {
  const value = (key: string) => String(input[key] ?? "").trim();
  const integer = (key: string, optional = false): number | null => {
    const raw = value(key);
    if (optional && !raw) return null;
    if (!/^\d+$/.test(raw)) return Number.NaN;
    const result = Number(raw);
    return Number.isSafeInteger(result) && result <= 2147483647 ? result : Number.NaN;
  };
  const name = value("name");
  const slug = value("slug").toLowerCase();
  const sku = value("sku");
  const categoryId = value("categoryId");
  const basePrice = integer("basePrice");
  const compareAtPrice = integer("compareAtPrice", true);
  const status = value("status") || "draft";
  if (name.length < 1 || name.length > 180) return { ok: false as const, error: "Le titre doit contenir 1 à 180 caractères." };
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) return { ok: false as const, error: "Le slug est invalide." };
  if (!/^[A-Za-z0-9._-]{3,64}$/.test(sku)) return { ok: false as const, error: "La référence produit est invalide." };
  if (!/^[0-9a-f-]{36}$/i.test(categoryId)) return { ok: false as const, error: "Sélectionnez une catégorie." };
  if (basePrice === null || Number.isNaN(basePrice)) return { ok: false as const, error: "Le prix doit être un entier XOF positif ou nul." };
  if (Number.isNaN(compareAtPrice)) return { ok: false as const, error: "Le prix promotionnel est invalide." };
  if (compareAtPrice !== null && compareAtPrice >= basePrice) return { ok: false as const, error: "Le prix promotionnel doit être inférieur au prix de vente." };
  if (!["draft", "active", "archived"].includes(status)) return { ok: false as const, error: "Statut invalide." };

  let variants: CatalogVariantInput[];
  let images: CatalogImageInput[];
  let attributes: Record<string, string>;
  try {
    variants = JSON.parse(value("variants")) as CatalogVariantInput[];
    images = JSON.parse(value("images") || "[]") as CatalogImageInput[];
    attributes = JSON.parse(value("attributes") || "{}") as Record<string, string>;
  } catch {
    return { ok: false as const, error: "Variantes, caractéristiques ou images mal formées." };
  }
  if (!Array.isArray(variants) || variants.length < 1 || variants.length > 100) return { ok: false as const, error: "Ajoutez entre 1 et 100 variantes." };
  if (!Array.isArray(images) || images.length > 20) return { ok: false as const, error: "20 images maximum." };
  if (!attributes || Array.isArray(attributes) || typeof attributes !== "object") return { ok: false as const, error: "Les caractéristiques doivent être un objet clé/valeur." };
  for (const [key, val] of Object.entries(attributes)) {
    if (key.trim().length < 1 || key.length > 80 || typeof val !== "string" || val.length > 300) return { ok: false as const, error: "Caractéristique invalide (80 caractères pour le nom, 300 pour la valeur)." };
  }
  if (variants.some((v) => !v || !/^[A-Za-z0-9._-]{3,64}$/.test(v.sku) || !v.name?.trim() || v.name.length > 120 || !Number.isSafeInteger(v.initial_stock ?? 0) || (v.initial_stock ?? 0) < 0 || (v.price_xof != null && (!Number.isSafeInteger(v.price_xof) || v.price_xof < 0)))) {
    return { ok: false as const, error: "Une variante comporte une référence, un nom, un prix ou un stock invalide." };
  }
  if (images.some((image) => !image || typeof image.storage_path !== "string" || image.storage_path.length > 512 || image.storage_path.includes(".."))) {
    return { ok: false as const, error: "Chemin d’image invalide." };
  }

  const product = {
    id: value("id") || null,
    category_id: categoryId,
    slug,
    sku,
    name,
    description: value("description"),
    details: value("details"),
    attributes,
    base_price_xof: basePrice,
    compare_at_price_xof: compareAtPrice,
    status,
    is_featured: value("featured") === "on",
  };
  return { ok: true as const, product, variants, images };
}

export function availableQuantity(onHand: number, reserved: number): number {
  return Math.max(0, onHand - reserved);
}
