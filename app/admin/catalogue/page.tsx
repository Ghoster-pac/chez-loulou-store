import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/ui/page-header";
import { formatCurrency } from "@/lib/config/market";
import { archiveCatalogProduct } from "@/features/catalog/actions";
import { CategoryManager } from "@/features/catalog/components/catalog-admin-controls";
import { getAdminCatalog } from "@/features/catalog/queries";

export const metadata: Metadata = { title: "Catalogue | Administration", robots: { index: false, follow: false } };
export const instant = false;

const statusLabel = { active: "Actif", draft: "Masqué", archived: "Archivé" } as const;

export default async function AdminCatalogPage() {
  const { products, categories } = await getAdminCatalog();
  const active = products.filter((p) => p.status === "active").length;
  const outOfStock = products.filter((p) => p.product_variants.length > 0 && p.product_variants.every((v) => (v.inventory?.quantity_on_hand ?? 0) <= (v.inventory?.quantity_reserved ?? 0))).length;
  return <div className="space-y-7"><PageHeader eyebrow="Gestion commerciale" title="Catalogue produits" description="Produits, catégories, variantes, prix et galerie d’images." />
    <div className="grid gap-3 sm:grid-cols-3"><div className="rounded-2xl bg-white p-5"><p className="text-xs uppercase tracking-wide text-zinc-500">Produits</p><p className="mt-2 font-display text-3xl font-semibold text-vert-profond">{products.length}</p></div><div className="rounded-2xl bg-white p-5"><p className="text-xs uppercase tracking-wide text-zinc-500">Actifs</p><p className="mt-2 font-display text-3xl font-semibold text-vert-profond">{active}</p></div><div className="rounded-2xl bg-white p-5"><p className="text-xs uppercase tracking-wide text-zinc-500">Ruptures</p><p className="mt-2 font-display text-3xl font-semibold text-rose-loulou">{outOfStock}</p></div></div>
    <div className="flex justify-end"><Link href="/admin/catalogue/nouveau" className="rounded-full bg-vert-profond px-5 py-3 text-sm font-bold text-white">+ Ajouter un produit</Link></div>
    <CategoryManager categories={categories} />
    <section className="overflow-hidden rounded-2xl border border-light-outline-variant/50 bg-white"><div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left text-sm"><thead className="bg-creme-loulou text-xs uppercase tracking-wide text-zinc-600"><tr><th className="px-4 py-3">Produit</th><th className="px-4 py-3">Catégorie</th><th className="px-4 py-3">Prix</th><th className="px-4 py-3">Stock dispo</th><th className="px-4 py-3">État</th><th className="px-4 py-3">Actions</th></tr></thead><tbody className="divide-y divide-light-outline-variant/40">{products.map((product) => { const available = product.product_variants.reduce((sum, variant) => sum + Math.max(0, (variant.inventory?.quantity_on_hand ?? 0) - (variant.inventory?.quantity_reserved ?? 0)), 0); const image = product.product_images.find((item) => item.is_primary) ?? product.product_images[0]; const photo = image ? `https://jwymnqlihcjdxfjjthgk.supabase.co/storage/v1/object/public/product-images/${image.storage_path.split("/").map(encodeURIComponent).join("/")}` : null; return <tr key={product.id}><td className="px-4 py-3"><div className="flex items-center gap-3">{photo ? <img src={photo} alt="" className="h-12 w-12 rounded-lg object-cover" /> : <div className="h-12 w-12 rounded-lg bg-creme-loulou" />}<div><p className="font-semibold text-vert-profond">{product.name}</p><p className="text-xs text-zinc-500">{product.sku} · {product.product_variants.length} variante(s)</p></div></div></td><td className="px-4 py-3">{product.category?.name ?? "—"}</td><td className="px-4 py-3">{formatCurrency(product.base_price_xof)}{product.compare_at_price_xof ? <p className="text-xs text-rose-700">Promo {formatCurrency(product.compare_at_price_xof)}</p> : null}</td><td className="px-4 py-3"><span className={available === 0 ? "font-semibold text-rose-700" : "text-zinc-700"}>{available === 0 ? "Épuisé" : available}</span></td><td className="px-4 py-3">{statusLabel[product.status]}</td><td className="px-4 py-3"><div className="flex items-center gap-3"><Link className="font-semibold text-vert-profond underline" href={`/admin/catalogue/${product.id}`}>Modifier</Link>{product.status !== "archived" ? <form action={archiveCatalogProduct}><input type="hidden" name="id" value={product.id} /><button className="text-rose-700 underline">Archiver</button></form> : null}</div></td></tr>; })}{products.length === 0 ? <tr><td className="px-4 py-10 text-center text-zinc-500" colSpan={6}>Aucun produit. Créez votre premier article.</td></tr> : null}</tbody></table></div></section>
  </div>;
}
