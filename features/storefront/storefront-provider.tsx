"use client";

import type { ReactNode } from "react";

/**
 * Client boundary for storefront-only state (cart drawer, toasts, etc.).
 * Kept intentionally minimal until the storefront milestone lands.
 */
export function StorefrontProvider({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
