import { describe, expect, it } from "vitest";
import { toAuthErrorMessage, toDatabaseErrorMessage } from "@/features/auth/errors";

describe("toAuthErrorMessage", () => {
  it("traduit les codes d'erreur connus sans divulguer de détails", () => {
    expect(toAuthErrorMessage({ code: "invalid_credentials" })).toBe(
      "E-mail ou mot de passe incorrect.",
    );
    expect(toAuthErrorMessage({ code: "email_not_confirmed" })).toContain("Confirmez");
    expect(toAuthErrorMessage({ code: "weak_password" })).toContain("trop faible");
  });

  it("gère l'expiration de session", () => {
    expect(toAuthErrorMessage({ code: "session_not_found" })).toContain("session a expiré");
    expect(toAuthErrorMessage({ code: "refresh_token_not_found" })).toContain(
      "session a expiré",
    );
  });

  it("retourne un message générique pour les erreurs inconnues", () => {
    const message = toAuthErrorMessage({ code: "unknown_provider_error", message: "raw" });
    expect(message).toBe("Une erreur est survenue. Réessayez dans quelques instants.");
    expect(message).not.toContain("raw");
  });

  it("ne divulgue jamais le message brut du fournisseur", () => {
    const message = toAuthErrorMessage({ message: "Database error: secret detail" });
    expect(message).not.toContain("secret detail");
  });
});

describe("toDatabaseErrorMessage", () => {
  it("traduit les erreurs métier sûres", () => {
    expect(toDatabaseErrorMessage({ message: "Accès administrateur requis" })).toContain(
      "administrateurs",
    );
    expect(toDatabaseErrorMessage({ message: "Commande non annulable" })).toBe(
      "Cette commande ne peut plus être annulée.",
    );
  });

  it("masque les erreurs SQL inconnues", () => {
    expect(toDatabaseErrorMessage({ message: "duplicate key value violates constraint" })).toBe(
      "L'opération a échoué. Réessayez dans quelques instants.",
    );
  });
});
