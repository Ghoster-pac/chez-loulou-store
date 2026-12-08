import type { CurrencyCode, LocaleCode, MarketCode, MarketConfig } from "@/types/market";

export const MARKETS: Record<MarketCode, MarketConfig> = {
  CI: {
    code: "CI",
    name: "Côte d'Ivoire",
    currency: "XOF",
    locale: "fr-CI",
    countryIso2: "CI",
  },
  INTL: {
    code: "INTL",
    name: "International",
    currency: "EUR",
    locale: "fr-FR",
    countryIso2: "FR",
  },
};

export const DEFAULT_MARKET: MarketConfig = MARKETS.CI;

/** Resolves a market configuration by code, falling back to Côte d'Ivoire (CI). */
export function getMarketConfig(code?: string): MarketConfig {
  if (code && code in MARKETS) {
    return MARKETS[code as MarketCode];
  }
  return DEFAULT_MARKET;
}

/** Formats a monetary amount for a given currency and locale (defaults to XOF / fr-CI). */
export function formatCurrency(
  amount: number,
  currency: CurrencyCode = DEFAULT_MARKET.currency,
  locale: LocaleCode = DEFAULT_MARKET.locale,
): string {
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    maximumFractionDigits: currency === "XOF" ? 0 : 2,
  }).format(amount);
}
