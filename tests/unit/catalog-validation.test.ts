import { describe, expect, it } from "vitest";
import { availableQuantity, validateCatalogInput } from "@/features/catalog/validation";

const valid = {
  name: "Robe Wax", slug: "robe-wax", sku: "CL-ROB-001", categoryId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
  basePrice: "25000", compareAtPrice: "20000", status: "active", variants: JSON.stringify([{ sku: "CL-ROB-S", name: "Petite", size: "S", initial_stock: 2 }]), images: "[]", attributes: '{"Matière":"Coton"}',
};

describe("validation du catalogue et du stock", () => {
  it("accepte un produit valide et normalise le slug", () => {
    const result = validateCatalogInput(valid);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.product.slug).toBe("robe-wax");
      expect(result.product.compare_at_price_xof).toBe(20000);
      expect(result.variants).toHaveLength(1);
    }
  });
  it("refuse prix négatif ou prix promotionnel supérieur au prix normal", () => {
    expect(validateCatalogInput({ ...valid, basePrice: "-1" }).ok).toBe(false);
    expect(validateCatalogInput({ ...valid, compareAtPrice: "26000" }).ok).toBe(false);
  });
  it("refuse stock initial négatif et SKU invalide", () => {
    expect(validateCatalogInput({ ...valid, variants: '[{"sku":"X","name":"S","initial_stock":-1}]' }).ok).toBe(false);
    expect(validateCatalogInput({ ...valid, variants: '[{"sku":"CL-1","name":"S","initial_stock":-1}]' }).ok).toBe(false);
  });
  it("limite la disponibilité à zéro si des réservations dépassent le disponible", () => {
    expect(availableQuantity(5, 2)).toBe(3);
    expect(availableQuantity(5, 8)).toBe(0);
  });
});
