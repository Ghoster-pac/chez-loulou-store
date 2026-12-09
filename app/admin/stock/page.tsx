import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/page-header";
import { StockAdjustmentForm } from "@/features/catalog/components/catalog-admin-controls";
import { getAdminCatalog } from "@/features/catalog/queries";

export const metadata: Metadata = { title: "Stocks | Administration", robots: { index: false, follow: false } };
export const instant = false;

export default async function AdminStockPage() {
  const { products } = await getAdminCatalog();
  const variants = products.flatMap((product) => product.product_variants.map((variant) => ({ product, variant })));
  const low = variants.filter(({ variant }) => (variant.inventory?.quantity_on_hand ?? 0) - (variant.inventory?.quantity_reserved ?? 0) <= (variant.inventory?.low_stock_threshold ?? 3));
  const out = variants.filter(({ variant }) => (variant.inventory?.quantity_on_hand ?? 0) <= (variant.inventory?.quantity_reserved ?? 0));
  return <div className="space-y-7"><PageHeader eyebrow="Opérations" title="Gestion des stocks" description="Ajustements audités, entrées/sorties, seuils d’alerte et disponibilité réelle." />
    <div className="grid gap-3 sm:grid-cols-3"><div className="rounded-2xl bg-white p-5"><p className="text-xs uppercase tracking-wide text-zinc-500">Variantes suivies</p><p className="mt-2 font-display text-3xl font-semibold text-vert-profond">{variants.length}</p></div><div className="rounded-2xl bg-white p-5"><p className="text-xs uppercase tracking-wide text-zinc-500">À réapprovisionner</p><p className="mt-2 font-display text-3xl font-semibold text-amber-700">{low.length}</p></div><div className="rounded-2xl bg-white p-5"><p className="text-xs uppercase tracking-wide text-zinc-500">Ruptures</p><p className="mt-2 font-display text-3xl font-semibold text-rose-700">{out.length}</p></div></div>
    <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5"><h2 className="font-display text-lg font-semibold text-amber-900">Alertes de stock</h2>{low.length ? <ul className="mt-2 grid gap-1 text-sm text-amber-950 sm:grid-cols-2">{low.map(({ product, variant }) => <li key={variant.id}>{product.name} · {variant.name} — disponible {Math.max(0, (variant.inventory?.quantity_on_hand ?? 0) - (variant.inventory?.quantity_reserved ?? 0))}, seuil {variant.inventory?.low_stock_threshold ?? 3}</li>)}</ul> : <p className="mt-2 text-sm text-amber-900">Aucune alerte. Tous les niveaux sont au-dessus de leur seuil.</p>}</div>
    <section className="space-y-3"><h2 className="font-display text-xl font-semibold text-vert-profond">Mouvements de stock</h2><p className="text-sm text-zinc-600">Saisissez une entrée positive ou une sortie négative. Le serveur bloque toute quantité négative ou toute sortie du stock déjà réservé.</p>{variants.map(({ product, variant }) => <StockAdjustmentForm key={variant.id} product={product} variant={variant} />)}{variants.length === 0 ? <p className="rounded-xl bg-white p-5 text-sm text-zinc-600">Aucune variante à gérer.</p> : null}</section>
  </div>;
}
