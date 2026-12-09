import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Json } from "@/types/database";

export interface CatalogCategory {
  id: string;
  parent_id: string | null;
  name: string;
  slug: string;
  description: string | null;
  is_active: boolean;
}

export interface AdminCatalogProduct {
  id: string;
  category_id: string;
  name: string;
  slug: string;
  sku: string;
  description: string | null;
  details: string | null;
  attributes: Record<string, string>;
  base_price_xof: number;
  compare_at_price_xof: number | null;
  status: "draft" | "active" | "archived";
  is_featured: boolean;
  created_at: string;
  category: { name: string } | null;
  product_variants: Array<{
    id: string;
    sku: string;
    name: string;
    color_name: string | null;
    color_hex: string | null;
    size: string | null;
    price_xof: number | null;
    is_active: boolean;
    inventory: { quantity_on_hand: number; quantity_reserved: number; low_stock_threshold: number } | null;
  }>;
  product_images: Array<{ storage_path: string; alt_text: string | null; is_primary: boolean; position: number }>;
}

export async function getAdminCatalog() {
  const supabase = await createSupabaseServerClient();
  const [{ data: products }, { data: categories }] = await Promise.all([
    supabase.from("products").select("id,category_id,name,slug,sku,description,details,base_price_xof,compare_at_price_xof,status,is_featured,created_at,category:categories(name),product_variants(id,sku,name,color_name,color_hex,size,price_xof,is_active,inventory(quantity_on_hand,quantity_reserved,low_stock_threshold)),product_images(storage_path,alt_text,is_primary,position)").order("created_at", { ascending: false }).limit(200),
    supabase.from("categories").select("id,parent_id,name,slug,description,is_active").order("position").order("name"),
  ]);
  return {
    products: (products ?? []) as unknown as AdminCatalogProduct[],
    categories: (categories ?? []) as unknown as CatalogCategory[],
  };
}

export async function getPublicCatalog(options: {
  q?: string;
  category?: string;
  sort?: string;
  min?: number;
  max?: number;
} = {}) {
  const supabase = await createSupabaseServerClient();
  let query = supabase.from("products").select("id,name,slug,description,base_price_xof,compare_at_price_xof,rating_average,review_count,created_at,category:categories(name,slug),product_variants(id,name,color_name,size,is_active),product_images(storage_path,alt_text,is_primary,position)").eq("status", "active").limit(100);
  if (options.category && /^[0-9a-f-]{36}$/i.test(options.category)) query = query.eq("category_id", options.category);
  if (options.q?.trim()) query = query.textSearch("search_vector", options.q.trim().replace(/[^\p{L}\p{N}\s-]/gu, " "), { config: "french", type: "websearch" });
  if (options.min !== undefined && Number.isFinite(options.min)) query = query.gte("base_price_xof", options.min);
  if (options.max !== undefined && Number.isFinite(options.max)) query = query.lte("base_price_xof", options.max);
  if (options.sort === "price-asc") query = query.order("base_price_xof", { ascending: true });
  else if (options.sort === "price-desc") query = query.order("base_price_xof", { ascending: false });
  else if (options.sort === "popular") query = query.order("review_count", { ascending: false });
  else query = query.order("published_at", { ascending: false });
  const [{ data: products }, { data: categories }] = await Promise.all([
    query,
    supabase.from("categories").select("id,parent_id,name,slug,description,is_active").eq("is_active", true).order("position").order("name"),
  ]);
  return { products: products ?? [], categories: categories ?? [] };
}

export function toAttributeJson(attributes: Record<string, string>): Json {
  return attributes;
}
