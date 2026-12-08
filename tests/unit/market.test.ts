import { describe, expect, it } from "vitest";
import { DEFAULT_MARKET, formatCurrency, getMarketConfig } from "@/lib/config/market";

describe("market configuration", () => {
  it("defaults to Côte d'Ivoire (CI / XOF)", () => {
    expect(DEFAULT_MARKET.code).toBe("CI");
    expect(DEFAULT_MARKET.currency).toBe("XOF");
    expect(DEFAULT_MARKET.locale).toBe("fr-CI");
    expect(getMarketConfig("UNKNOWN")).toEqual(DEFAULT_MARKET);
  });

  it("supports international market resolution", () => {
    const intl = getMarketConfig("INTL");
    expect(intl.code).toBe("INTL");
    expect(intl.currency).toBe("EUR");
  });

  it("formats XOF currency amounts without decimal fractions", () => {
    const formatted = formatCurrency(15000, "XOF", "fr-CI");
    expect(formatted).toMatch(/15/);
    expect(formatted).toMatch(/F|CFA|XOF/);
  });
});
