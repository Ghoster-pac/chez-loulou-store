/**
 * Supported market and localization identifiers.
 * Starts in Côte d'Ivoire (CI / XOF) and scales internationally.
 */
export type MarketCode = "CI" | "INTL";

export type CurrencyCode = "XOF" | "EUR" | "USD";

export type LocaleCode = "fr-CI" | "fr-FR" | "en-US";

export interface MarketConfig {
  code: MarketCode;
  name: string;
  currency: CurrencyCode;
  locale: LocaleCode;
  countryIso2: string;
}
