"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { adjustInventory, saveCategory } from "@/features/catalog/actions";
import type { AdminCatalogProduct, CatalogCategory } from "@/features/catalog/queries";

const input = "w-full rounded-xl border border-light-outline-variant bg-white px-3 py-2.5 text-sm";

export function CategoryManager({ categories }: { categories: CatalogCategory[] }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  function submit(data: FormData) {
    setError("");
    startTransition(async () => {
      const result = await saveCategory(data);
      if (result.error) { setError(result.error); return; }
      router.refresh();
    });
  }
  return <details className="rounded-2xl border border-light-outline-variant/50 bg-white p-5"><summary className="cursor-pointer font-display text-lg font-semibold text-vert-profond">Gérer les catégories et sous-catégories</summary><form action={submit} className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4"><input name="name" required maxLength={120} placeholder="Nom" className={input} /><input name="slug" required placeholder="slug-url" className={input} /><select name="parentId" className={input}><option value="">Catégorie racine</option>{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select><input name="description" placeholder="Description (facultative)" className={input} /><button disabled={pending} className="rounded-full bg-vert-profond px-4 py-2 text-sm font-semibold text-white">{pending ? "Enregistrement…" : "Ajouter une catégorie"}</button>{error ? <p role="alert" className="text-sm text-red-700">{error}</p> : null}</form><ul className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{categories.map((category) => <li key={category.id} className="rounded-lg bg-creme-loulou px-3 py-2 text-sm">{category.name}<span className="ml-2 text-xs text-zinc-500">/{category.slug}</span></li>)}</ul></details>;
}

export function StockAdjustmentForm({ product, variant }: { product: AdminCatalogProduct; variant: AdminCatalogProduct["product_variants"][number] }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [pending, startTransition] = useTransition();
  function submit(data: FormData) {
    setError(""); setSuccess("");
    startTransition(async () => {
      const result = await adjustInventory(data);
      if (result.error) { setError(result.error); return; }
      setSuccess("Stock mis à jour avec succès.");
      router.refresh();
    });
  }
  const inventory = variant.inventory;
  return <form action={submit} className="grid gap-2 rounded-xl bg-white p-3 sm:grid-cols-[1.4fr_0.7fr_0.7fr_1.2fr_auto] sm:items-end">
    <input type="hidden" name="variantId" value={variant.id} />
    <div><p className="font-semibold text-vert-profond">{product.name} · {variant.name}</p><p className="text-xs text-zinc-500">SKU {variant.sku} · Disponible {Math.max(0, (inventory?.quantity_on_hand ?? 0) - (inventory?.quantity_reserved ?? 0))} / Réservé {inventory?.quantity_reserved ?? 0}</p></div>
    <label className="text-xs font-semibold">Ajustement (+ entrée, − sortie)<input required name="delta" type="number" min="-1000000" max="1000000" step="1" className={`${input} mt-1`} placeholder="+10 ou -2" /></label>
    <label className="text-xs font-semibold">Seuil alerte<input required name="threshold" type="number" min="0" step="1" defaultValue={inventory?.low_stock_threshold ?? 3} className={`${input} mt-1`} /></label>
    <label className="text-xs font-semibold">Motif<input required name="reason" maxLength={500} className={`${input} mt-1`} placeholder="Réception fournisseur…" /></label>
    <button disabled={pending} className="rounded-full bg-vert-profond px-4 py-2.5 text-sm font-bold text-white disabled:opacity-60">{pending ? "…" : "Appliquer"}</button>
    {error ? <p role="alert" className="sm:col-span-full text-sm text-red-700">{error}</p> : null}{success ? <p role="status" className="sm:col-span-full text-sm text-green-700">{success}</p> : null}
  </form>;
}
