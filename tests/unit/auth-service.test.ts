import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it, vi } from "vitest";
import type { Database } from "@/types/database";
import {
  requestPasswordReset,
  signInWithEmail,
  signOut,
  signUpWithEmail,
  updatePassword,
} from "@/features/auth/service";

type Client = SupabaseClient<Database>;

function makeClient(auth: Record<string, unknown>): Client {
  return { auth } as unknown as Client;
}

describe("signUpWithEmail", () => {
  it("transmet le nom en métadonnées sans jamais envoyer de rôle", async () => {
    const signUp = vi.fn().mockResolvedValue({
      data: { user: { id: "user-1" }, session: null },
      error: null,
    });
    const client = makeClient({ signUp });

    const result = await signUpWithEmail(
      client,
      { email: "client@example.com", password: "MotDePasse1", fullName: "Awa" },
      { emailRedirectTo: "http://localhost:3000/auth/callback?next=%2Fcompte" },
    );

    expect(result).toEqual({ ok: true, data: { needsEmailConfirmation: true } });
    expect(signUp).toHaveBeenCalledWith({
      email: "client@example.com",
      password: "MotDePasse1",
      options: {
        data: { full_name: "Awa" },
        emailRedirectTo: "http://localhost:3000/auth/callback?next=%2Fcompte",
      },
    });

    const payload = signUp.mock.calls[0]?.[0];
    expect(JSON.stringify(payload)).not.toContain("role");
    expect(JSON.stringify(payload)).not.toContain("admin");
  });

  it("signale une confirmation e-mail nécessaire lorsque la session est absente", async () => {
    const client = makeClient({
      signUp: vi.fn().mockResolvedValue({
        data: { user: { id: "user-1" }, session: null },
        error: null,
      }),
    });

    const result = await signUpWithEmail(
      client,
      { email: "client@example.com", password: "MotDePasse1", fullName: "Awa" },
      { emailRedirectTo: "http://localhost/callback" },
    );

    expect(result.ok).toBe(true);
    if (result.ok) expect(result.data.needsEmailConfirmation).toBe(true);
  });

  it("retourne un message sûr en cas d'erreur", async () => {
    const client = makeClient({
      signUp: vi.fn().mockResolvedValue({
        data: { user: null, session: null },
        error: { code: "user_already_exists", message: "raw provider detail" },
      }),
    });

    const result = await signUpWithEmail(
      client,
      { email: "client@example.com", password: "MotDePasse1", fullName: "Awa" },
      { emailRedirectTo: "http://localhost/callback" },
    );

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.message).toContain("existe déjà");
      expect(result.message).not.toContain("raw provider detail");
    }
  });
});

describe("signInWithEmail", () => {
  it("refuse un compte dont l'e-mail n'est pas confirmé et ferme la session locale", async () => {
    const signOutMock = vi.fn().mockResolvedValue({ error: null });
    const client = makeClient({
      signInWithPassword: vi.fn().mockResolvedValue({
        data: {
          user: { id: "user-1", email: "client@example.com", email_confirmed_at: null },
          session: { access_token: "token" },
        },
        error: null,
      }),
      signOut: signOutMock,
    });

    const result = await signInWithEmail(client, {
      email: "client@example.com",
      password: "MotDePasse1",
    });

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.message).toContain("Confirmez");
    expect(signOutMock).toHaveBeenCalledWith({ scope: "local" });
  });

  it("connecte un compte confirmé", async () => {
    const client = makeClient({
      signInWithPassword: vi.fn().mockResolvedValue({
        data: {
          user: {
            id: "user-1",
            email: "client@example.com",
            email_confirmed_at: "2026-01-01T00:00:00.000Z",
          },
          session: { access_token: "token" },
        },
        error: null,
      }),
    });

    const result = await signInWithEmail(client, {
      email: "client@example.com",
      password: "MotDePasse1",
    });

    expect(result).toEqual({ ok: true, data: { userId: "user-1" } });
  });

  it("retourne un message non énumérant pour des identifiants invalides", async () => {
    const client = makeClient({
      signInWithPassword: vi.fn().mockResolvedValue({
        data: { user: null, session: null },
        error: { code: "invalid_credentials", message: "Invalid login credentials" },
      }),
    });

    const result = await signInWithEmail(client, {
      email: "client@example.com",
      password: "mauvais",
    });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.message).toBe("E-mail ou mot de passe incorrect.");
    }
  });

  it("gère une session expirée", async () => {
    const client = makeClient({
      signInWithPassword: vi.fn().mockResolvedValue({
        data: { user: null, session: null },
        error: { code: "session_not_found", message: "Session not found" },
      }),
    });

    const result = await signInWithEmail(client, {
      email: "client@example.com",
      password: "MotDePasse1",
    });

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.message).toContain("session a expiré");
  });
});

describe("signOut", () => {
  it("ferme uniquement la session locale", async () => {
    const signOutMock = vi.fn().mockResolvedValue({ error: null });
    const client = makeClient({ signOut: signOutMock });

    const result = await signOut(client);

    expect(result).toEqual({ ok: true, data: undefined });
    expect(signOutMock).toHaveBeenCalledWith({ scope: "local" });
  });
});

describe("requestPasswordReset", () => {
  it("ne révèle pas l'existence d'un compte pour une erreur non liée au débit", async () => {
    const client = makeClient({
      resetPasswordForEmail: vi.fn().mockResolvedValue({
        data: {},
        error: { code: "user_not_found", message: "User not found" },
      }),
    });

    const result = await requestPasswordReset(client, "inconnu@example.com", {
      redirectTo: "http://localhost/auth/callback?next=%2Freset-password",
    });

    expect(result.ok).toBe(true);
  });

  it("signale une limite d'envoi d'e-mails", async () => {
    const client = makeClient({
      resetPasswordForEmail: vi.fn().mockResolvedValue({
        data: {},
        error: { code: "over_email_send_rate_limit", message: "Rate limit" },
      }),
    });

    const result = await requestPasswordReset(client, "client@example.com", {
      redirectTo: "http://localhost/auth/callback",
    });

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.message).toContain("Trop d'e-mails");
  });
});

describe("updatePassword", () => {
  it("met à jour le mot de passe via Supabase Auth (jamais en base locale)", async () => {
    const updateUser = vi.fn().mockResolvedValue({ data: { user: {} }, error: null });
    const client = makeClient({ updateUser });

    const result = await updatePassword(client, "NouveauMotDePasse1");

    expect(result.ok).toBe(true);
    expect(updateUser).toHaveBeenCalledWith({ password: "NouveauMotDePasse1" });
  });

  it("refuse de réutiliser l'ancien mot de passe", async () => {
    const client = makeClient({
      updateUser: vi.fn().mockResolvedValue({
        data: { user: null },
        error: { code: "same_password", message: "same" },
      }),
    });

    const result = await updatePassword(client, "AncienMotDePasse1");

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.message).toContain("différent");
  });
});
