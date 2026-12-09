"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { saveCatalogProduct } from "@/features/catalog/actions";
import type { AdminCatalogProduct, CatalogCategory } from "@/features/catalog/queries";

type ImageItem = { storage_path: string; alt_text: string; is_primary: boolean };
type VariantItem = { id?: string; sku: string; name: string; color_name: string; color_hex: string; size: string; price_xof: number | null; initial_stock: number; is_active: boolean };
const label = "mb-1.5 block text-sm font-semibold text-zinc-700";
const control = "w-full rounded-xl border border-light-outline-variant bg-white px-3 py-2.5 text-sm";

function slugify(text: string) {
  return text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

async function optimizeImage(file: File): Promise<File> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1800 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Optimisation d’image indisponible.");
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", 0.84));
  if (!blob) throw new Error("Impossible de convertir cette image.");
  return new File([blob], `${crypto.randomUUID()}.webp`, { type: "image/webp" });
}

export function CatalogProductForm({ categories, product }: { categories: CatalogCategory[]; product?: AdminCatalogProduct }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [images, setImages] = useState<ImageItem[]>(product?.product_images.map((image) => ({ storage_path: image.storage_path, alt_text: image.alt_text ?? "", is_primary: image.is_primary })) ?? []);
  const [variants, setVariants] = useState<VariantItem[]>(product?.product_variants.map((variant) => ({ id: variant.id, sku: variant.sku, name: variant.name, color_name: variant.color_name ?? "", color_hex: variant.color_hex ?? "", size: variant.size ?? "", price_xof: variant.price_xof, initial_stock: 0, is_active: variant.is_active })) ?? [{ sku: "", name: "Standard", color_name: "", color_hex: "", size: "", price_xof: null, initial_stock: 0, is_active: true }]);
  const groupedCategories = useMemo(() => categories.map((category) => ({ ...category, depth: category.parent_id ? 1 : 0 })), [categories]);

  async function uploadFiles(files: FileList | null) {
    if (!files?.length) return;
    setError("");
    setMessage("Optimisation et téléversement des images…");
    try {
      const client = createSupabaseBrowserClient();
      const uploads: ImageItem[] = [];
      for (const original of Array.from(files)) {
        if (!original.type.startsWith("image/") || original.size > 12 * 1024 * 1024) throw new Error("Images uniquement, 12 Mo maximum avant optimisation.");
        const optimized = await optimizeImage(original);
        const path = `${crypto.randomUUID()}/${optimized.name}`;
        const { error: uploadError } = await client.storage.from("product-images").upload(path, optimized, { contentType: "image/webp", upsert: false });
        if (uploadError) throw new Error(uploadError.message);
        uploads.push({ storage_path: path, alt_text: original.name.replace(/\.[^.]+$/, ""), is_primary: images.length === 0 && uploads.length === 0 });
      }
      setImages((current) => [...current, ...uploads].slice(0, 20));
      setMessage(`${uploads.length} image(s) optimisée(s) et ajoutée(s).`);
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : "Échec du téléversement.");
      setMessage("");
    }
  }

  function submit(formData: FormData) {
    setError("");
    setMessage("");
    formData.set("variants", JSON.stringify(variants));
    formData.set("images", JSON.stringify(images));
    const attributeEntries = Array.from(formData.entries()).filter(([key]) => key.startsWith("attribute:"));
    formData.set("attributes", JSON.stringify(Object.fromEntries(attributeEntries.map(([key, value]) => [key.slice(10), String(value).trim()]).filter(([, value]) => value))));
    startTransition(async () => {
      const result = await saveCatalogProduct(formData);
      if (result.error) { setError(result.error); return; }
      setMessage("Produit enregistré.");
      router.push("/admin/catalogue");
      router.refresh();
    });
  }

  return <form action={submit} className="space-y-7">
    {product ? <input type="hidden" name="id" value={product.id} /> : null}
    <div className="grid gap-5 rounded-2xl border border-light-outline-variant/50 bg-white p-5 md:grid-cols-2">
      <div><label className={label} htmlFor="name">Titre du produit</label><input id="name" name="name" required maxLength={180} defaultValue={product?.name} className={control} onChange={(event) => { const slug = document.getElementById("slug") as HTMLInputElement | null; if (slug && !product) slug.value = slugify(event.target.value); }} /></div>
      <div><label className={label} htmlFor="sku">Référence produit</label><input id="sku" name="sku" required minLength={3} maxLength={64} defaultValue={product?.sku} className={control} /></div>
      <div><label className={label} htmlFor="slug">Slug URL</label><input id="slug" name="slug" required defaultValue={product?.slug} className={control} /></div>
      <div><label className={label} htmlFor="categoryId">Catégorie</label><select id="categoryId" name="categoryId" required defaultValue={product?.category_id ?? ""} className={control}><option value="">Sélectionner…</option>{groupedCategories.map((category) => <option key={category.id} value={category.id}>{category.depth ? "↳ " : ""}{category.name}</option>)}</select></div>
      <div><label className={label} htmlFor="basePrice">Prix de vente (XOF)</label><input id="basePrice" name="basePrice" required type="number" min="0" step="1" defaultValue={product?.base_price_xof} className={control} /></div>
      <div><label className={label} htmlFor="compareAtPrice">Prix promotionnel (facultatif, XOF)</label><input id="compareAtPrice" name="compareAtPrice" type="number" min="0" step="1" defaultValue={product?.compare_at_price_xof ?? ""} className={control} /></div>
      <div><label className={label} htmlFor="status">Visibilité</label><select id="status" name="status" defaultValue={product?.status ?? "draft"} className={control}><option value="draft">Masqué / brouillon</option><option value="active">Actif</option><option value="archived">Archivé</option></select></div>
      <label className="flex items-center gap-2 self-end pb-2 text-sm font-medium"><input name="featured" type="checkbox" defaultChecked={product?.is_featured} /> Mettre en avant</label>
      <div className="md:col-span-2"><label className={label} htmlFor="description">Description</label><textarea id="description" name="description" rows={3} defaultValue={product?.description ?? ""} className={control} /></div>
      <div className="md:col-span-2"><label className={label} htmlFor="details">Détails et conseils</label><textarea id="details" name="details" rows={2} defaultValue={product?.details ?? ""} className={control} /></div>
      <div><label className={label} htmlFor="attr-material">Matière / caractéristique</label><input id="attr-material" name="attribute:Matière" className={control} defaultValue={product?.attributes?.Matière ?? ""} placeholder="Coton, cuir…" /></div>
      <div><label className={label} htmlFor="attr-origin">Origine</label><input id="attr-origin" name="attribute:Origine" className={control} defaultValue={product?.attributes?.Origine ?? ""} placeholder="Fabriqué à Abidjan…" /></div>
    </div>

    <section className="rounded-2xl border border-light-outline-variant/50 bg-white p-5"><div className="mb-4 flex items-center justify-between"><div><h2 className="font-display text-xl font-semibold text-vert-profond">Variantes</h2><p className="text-sm text-zinc-500">Tailles, couleurs, modèles et références par déclinaison.</p></div><button type="button" className="rounded-full border border-vert-profond/20 px-4 py-2 text-sm font-semibold text-vert-profond" onClick={() => setVariants((all) => [...all, { sku: "", name: "Nouvelle variante", color_name: "", color_hex: "", size: "", price_xof: null, initial_stock: 0, is_active: true }])}>+ Ajouter</button></div>
      <div className="space-y-4">{variants.map((variant, index) => <div key={variant.id ?? index} className="grid gap-3 rounded-xl bg-creme-loulou/60 p-4 sm:grid-cols-2 lg:grid-cols-4">
        <input aria-label="Nom de variante" placeholder="Modèle" value={variant.name} className={control} onChange={(event) => setVariants((all) => all.map((v, i) => i === index ? { ...v, name: event.target.value } : v))} />
        <input aria-label="Référence variante" placeholder="SKU variante" required value={variant.sku} className={control} onChange={(event) => setVariants((all) => all.map((v, i) => i === index ? { ...v, sku: event.target.value } : v))} />
        <input aria-label="Couleur" placeholder="Couleur" value={variant.color_name} className={control} onChange={(event) => setVariants((all) => all.map((v, i) => i === index ? { ...v, color_name: event.target.value } : v))} />
        <input aria-label="Taille" placeholder="Taille / modèle" value={variant.size} className={control} onChange={(event) => setVariants((all) => all.map((v, i) => i === index ? { ...v, size: event.target.value } : v))} />
        <input aria-label="Prix propre à la variante" placeholder="Prix XOF (optionnel)" type="number" min="0" step="1" value={variant.price_xof ?? ""} className={control} onChange={(event) => setVariants((all) => all.map((v, i) => i === index ? { ...v, price_xof: event.target.value ? Number(event.target.value) : null } : v))} />
        {!variant.id ? <input aria-label="Stock initial" placeholder="Stock initial" type="number" min="0" step="1" value={variant.initial_stock} className={control} onChange={(event) => setVariants((all) => all.map((v, i) => i === index ? { ...v, initial_stock: Number(event.target.value) } : v))} /> : <p className="self-center text-xs text-zinc-500">Stock géré dans Stocks</p>}
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={variant.is_active} onChange={(event) => setVariants((all) => all.map((v, i) => i === index ? { ...v, is_active: event.target.checked } : v))} /> Variante active</label>
        {variants.length > 1 ? <button type="button" className="text-left text-sm font-semibold text-rose-700" onClick={() => setVariants((all) => all.filter((_, i) => i !== index))}>Retirer la variante</button> : null}
      </div>)}</div></section>

    <section className="rounded-2xl border border-light-outline-variant/50 bg-white p-5"><h2 className="font-display text-xl font-semibold text-vert-profond">Galerie produit</h2><p className="mt-1 text-sm text-zinc-500">Les images sont converties en WebP et redimensionnées avant envoi (max. 1800 px).</p><label className="mt-4 inline-flex cursor-pointer rounded-full border border-vert-profond/20 px-4 py-2 text-sm font-semibold text-vert-profond">Ajouter des images<input className="sr-only" type="file" accept="image/jpeg,image/png,image/webp,image/avif" multiple onChange={(event) => void uploadFiles(event.target.files)} /></label>
      <div className="mt-4 flex flex-wrap gap-3">{images.map((image, index) => { const url = createSupabaseBrowserClient().storage.from("product-images").getPublicUrl(image.storage_path).data.publicUrl; return <div key={`${image.storage_path}-${index}`} className="w-36 rounded-xl border border-light-outline-variant p-2"><img src={url} alt={image.alt_text} className="h-28 w-full rounded-lg object-cover" /><label className="mt-2 flex items-center gap-2 text-xs"><input type="radio" name="primary-image" checked={image.is_primary} onChange={() => setImages((all) => all.map((item, i) => ({ ...item, is_primary: i === index })))} /> Image principale</label><button type="button" className="mt-2 text-xs font-semibold text-rose-700" onClick={() => setImages((all) => all.filter((_, i) => i !== index))}>Retirer</button></div>; })}</div>
    </section>
    {error ? <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{error}</p> : null}{message ? <p role="status" className="rounded-xl bg-green-50 p-3 text-sm text-green-800">{message}</p> : null}
    <div className="flex justify-end"><button disabled={pending} className="rounded-full bg-vert-profond px-6 py-3 text-sm font-bold text-white disabled:opacity-60">{pending ? "Enregistrement…" : product ? "Enregistrer les modifications" : "Créer le produit"}</button></div>
  </form>;
}
