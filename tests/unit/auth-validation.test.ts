import { describe, expect, it } from "vitest";
import {
  getSafePostAuthPath,
  getSafeRedirectPath,
  normalizeEmail,
  validateAddressInput,
  validateEmail,
  validateFullName,
  validateLoginInput,
  validateNewPassword,
  validateNewPasswordInput,
  validatePasswordResetRequest,
  validatePhone,
  validateSignUpInput,
} from "@/features/auth/validation";

describe("validateEmail", () => {
  it("normalise et accepte une adresse valide", () => {
    expect(normalizeEmail("  Client@Example.COM ")).toBe("client@example.com");
    expect(validateEmail("client@example.com")).toBeNull();
  });

  it("refuse les adresses vides, mal formées ou trop longues", () => {
    expect(validateEmail("")).not.toBeNull();
    expect(validateEmail("client.example.com")).not.toBeNull();
    expect(validateEmail(`${"a".repeat(250)}@example.com`)).not.toBeNull();
  });
});

describe("validateNewPassword", () => {
  it("exige 8 caractères, une lettre et un chiffre", () => {
    expect(validateNewPassword("court1")).not.toBeNull();
    expect(validateNewPassword("motdepasse")).not.toBeNull();
    expect(validateNewPassword("12345678")).not.toBeNull();
    expect(validateNewPassword("MotDePasse1")).toBeNull();
  });

  it("refuse les mots de passe trop longs", () => {
    expect(validateNewPassword(`A1${"x".repeat(71)}`)).not.toBeNull();
  });
});

describe("validateFullName et validatePhone", () => {
  it("valide le nom complet", () => {
    expect(validateFullName("A")).not.toBeNull();
    expect(validateFullName("Awa Koné")).toBeNull();
    expect(validateFullName("x".repeat(121))).not.toBeNull();
  });

  it("accepte un téléphone facultatif mais valide un format fourni", () => {
    expect(validatePhone("")).toBeNull();
    expect(validatePhone("+225 07 00 00 00 00")).toBeNull();
    expect(validatePhone("abc")).not.toBeNull();
  });
});

describe("validateSignUpInput", () => {
  it("normalise l'e-mail et nettoie le nom", () => {
    const { data, errors } = validateSignUpInput({
      email: "  NEUF@Example.com ",
      password: "MotDePasse1",
      fullName: "  Awa Koné  ",
    });

    expect(errors).toEqual({});
    expect(data).toEqual({
      email: "neuf@example.com",
      password: "MotDePasse1",
      fullName: "Awa Koné",
    });
  });

  it("signale les champs invalides", () => {
    const { errors } = validateSignUpInput({
      email: "invalide",
      password: "abc",
      fullName: "A",
    });

    expect(errors.email).toBeDefined();
    expect(errors.password).toBeDefined();
    expect(errors.fullName).toBeDefined();
  });
});

describe("validateLoginInput et validatePasswordResetRequest", () => {
  it("exige un mot de passe à la connexion", () => {
    const { errors } = validateLoginInput({ email: "client@example.com", password: "" });
    expect(errors.password).toBeDefined();
  });

  it("normalise l'e-mail de récupération", () => {
    const { data, errors } = validatePasswordResetRequest({ email: " Client@Example.com " });
    expect(errors).toEqual({});
    expect(data.email).toBe("client@example.com");
  });
});

describe("validateNewPasswordInput", () => {
  it("refuse une confirmation différente", () => {
    const { errors } = validateNewPasswordInput({
      password: "MotDePasse1",
      confirmPassword: "MotDePasse2",
    });
    expect(errors.confirmPassword).toBeDefined();
  });
});

describe("validateAddressInput", () => {
  it("applique CI par défaut et normalise les champs optionnels", () => {
    const { data, errors } = validateAddressInput({
      label: " Domicile ",
      recipientName: " Awa ",
      phone: "+225 07 00 00 00 00",
      line1: " 12 rue des Jardins ",
      line2: "   ",
      city: " Abidjan ",
      region: "",
      postalCode: "",
      countryCode: "",
      isDefault: true,
    });

    expect(errors).toEqual({});
    expect(data.countryCode).toBe("CI");
    expect(data.label).toBe("Domicile");
    expect(data.line2).toBeNull();
    expect(data.isDefault).toBe(true);
  });

  it("refuse une adresse incomplète", () => {
    const { errors } = validateAddressInput({
      label: "",
      recipientName: "",
      phone: "",
      line1: "",
      line2: "",
      city: "",
      region: "",
      postalCode: "",
      countryCode: "FRA",
      isDefault: false,
    });

    expect(Object.keys(errors).length).toBeGreaterThan(3);
  });
});

describe("getSafeRedirectPath", () => {
  it("accepte uniquement les chemins internes", () => {
    expect(getSafeRedirectPath("/compte")).toBe("/compte");
    expect(getSafeRedirectPath("/compte/commandes?statut=pending")).toBe(
      "/compte/commandes?statut=pending",
    );
  });

  it("bloque les redirections ouvertes", () => {
    expect(getSafeRedirectPath("https://evil.example")).toBe("/compte");
    expect(getSafeRedirectPath("//evil.example")).toBe("/compte");
    expect(getSafeRedirectPath("/\\evil.example")).toBe("/compte");
    expect(getSafeRedirectPath("javascript:alert(1)")).toBe("/compte");
    expect(getSafeRedirectPath("/compte\u0000")).toBe("/compte");
    expect(getSafeRedirectPath(null)).toBe("/compte");
  });

  it("respecte le fallback fourni", () => {
    expect(getSafeRedirectPath("https://evil.example", "/admin")).toBe("/admin");
  });
});

describe("getSafePostAuthPath", () => {
  it("conserve une destination métier interne", () => {
    expect(getSafePostAuthPath("/compte/commandes")).toBe("/compte/commandes");
    expect(getSafePostAuthPath("/admin?statut=pending", "/admin")).toBe(
      "/admin?statut=pending",
    );
    expect(getSafePostAuthPath("/")).toBe("/");
  });

  it("évite les boucles de redirection vers les pages d'authentification", () => {
    expect(getSafePostAuthPath("/login")).toBe("/compte");
    expect(getSafePostAuthPath("/login?next=%2Fadmin")).toBe("/compte");
    expect(getSafePostAuthPath("/signup")).toBe("/compte");
    expect(getSafePostAuthPath("/reset-password")).toBe("/compte");
    expect(getSafePostAuthPath("/acces-refuse")).toBe("/compte");
  });

  it("réutilise les protections contre les redirections ouvertes", () => {
    expect(getSafePostAuthPath("https://evil.example")).toBe("/compte");
    expect(getSafePostAuthPath("//evil.example")).toBe("/compte");
    expect(getSafePostAuthPath(null, "/admin")).toBe("/admin");
  });
});
