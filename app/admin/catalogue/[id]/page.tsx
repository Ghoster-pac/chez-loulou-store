import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/ui/page-header";
import { CatalogProductForm } from "@/features/catalog/components/catalog-product-form";
import { getAdminCatalog } from "@/features/catalog/queries";

export const metadata: Metadata = { title: "Modifier un produit | Administration", robots: { index: false, follow: false } };
export const instant = false;

export default async function EditCatalogProductPage({ params }: PageProps<"/admin/catalogue/[id]">) {
  const { id } = await params;
  const { products, categories } = await getAdminCatalog();
  const product = products.find((item) => item.id === id);
  if (!product) notFound();
  return <div className="space-y-6"><Link href="/admin/catalogue" className="text-sm font-semibold text-vert-profond underline">← Retour au catalogue</Link><PageHeader eyebrow="Catalogue" title={`Modifier ${product.name}`} description="Mettez à jour les informations, variantes, caractéristiques et visuels." /><CatalogProductForm categories={categories} product={product} /></div>;
}
