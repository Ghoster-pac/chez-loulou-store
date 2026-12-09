import { describe, expect, it } from "vitest";
import {
  canCustomerCancelOrder,
  evaluateAdminAccess,
  isActiveAdmin,
} from "@/features/auth/authorization";
import type { AuthContext, AuthProfile } from "@/features/auth/types";

function makeProfile(overrides: Partial<AuthProfile> = {}): AuthProfile {
  return {
    id: "user-1",
    email: "client@example.com",
    fullName: "Awa Koné",
    phone: null,
    avatarPath: null,
    role: "customer",
    isActive: true,
    marketingOptIn: false,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    ...overrides,
  };
}

function makeContext(overrides: Partial<AuthContext> = {}): AuthContext {
  return {
    user: {
      id: "user-1",
      email: "client@example.com",
      emailConfirmed: true,
    },
    profile: makeProfile(),
    ...overrides,
  };
}

describe("evaluateAdminAccess", () => {
  it("refuse un visiteur non connecté", () => {
    expect(evaluateAdminAccess({ user: null, profile: null })).toEqual({
      status: "unauthenticated",
    });
  });

  it("refuse un utilisateur sans profil applicatif", () => {
    expect(evaluateAdminAccess(makeContext({ profile: null }))).toEqual({
      status: "forbidden",
      reason: "missing_profile",
    });
  });

  it("refuse un client", () => {
    expect(evaluateAdminAccess(makeContext())).toEqual({
      status: "forbidden",
      reason: "not_admin",
    });
  });

  it("refuse un administrateur désactivé", () => {
    expect(
      evaluateAdminAccess(makeContext({ profile: makeProfile({ role: "admin", isActive: false }) })),
    ).toEqual({ status: "forbidden", reason: "inactive" });
  });

  it("autorise un administrateur actif en lisant uniquement public.profiles.role", () => {
    const context = makeContext({ profile: makeProfile({ role: "admin" }) });
    const access = evaluateAdminAccess(context);

    expect(access.status).toBe("authorized");
    if (access.status === "authorized") {
      expect(access.userId).toBe("user-1");
      expect(access.profile.role).toBe("admin");
    }
  });
});

describe("isActiveAdmin", () => {
  it("ne considère comme admin que les profils admin actifs", () => {
    expect(isActiveAdmin(null)).toBe(false);
    expect(isActiveAdmin(makeProfile())).toBe(false);
    expect(isActiveAdmin(makeProfile({ role: "admin", isActive: false }))).toBe(false);
    expect(isActiveAdmin(makeProfile({ role: "admin" }))).toBe(true);
  });
});

describe("canCustomerCancelOrder", () => {
  it("autorise l'annulation d'une commande en attente non payée", () => {
    expect(canCustomerCancelOrder({ status: "pending", paymentStatus: "pending" })).toBe(true);
    expect(canCustomerCancelOrder({ status: "confirmed", paymentStatus: "proof_submitted" })).toBe(
      true,
    );
  });

  it("refuse une commande déjà payée, expédiée ou annulée", () => {
    expect(canCustomerCancelOrder({ status: "confirmed", paymentStatus: "verified" })).toBe(false);
    expect(canCustomerCancelOrder({ status: "shipped", paymentStatus: "pending" })).toBe(false);
    expect(canCustomerCancelOrder({ status: "cancelled", paymentStatus: "cancelled" })).toBe(false);
  });
});
