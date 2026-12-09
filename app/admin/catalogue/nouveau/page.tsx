import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/ui/page-header";
import { CatalogProductForm } from "@/features/catalog/components/catalog-product-form";
import { getAdminCatalog } from "@/features/catalog/queries";

export const metadata: Metadata = { title: "Nouveau produit | Administration", robots: { index: false, follow: false } };
export const instant = false;

export default async function NewCatalogProductPage() {
  const { categories } = await getAdminCatalog();
  return <div className="space-y-6"><Link href="/admin/catalogue" className="text-sm font-semibold text-vert-profond underline">← Retour au catalogue</Link><PageHeader eyebrow="Catalogue" title="Nouveau produit" description="Renseignez le produit, ses déclinaisons, ses caractéristiques et ses images." />{categories.length ? <CatalogProductForm categories={categories} /> : <p className="rounded-2xl bg-white p-5">Créez d’abord une catégorie depuis le catalogue.</p>}</div>;
}
