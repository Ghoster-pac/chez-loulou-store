import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import { toAuthErrorMessage, type SupabaseErrorLike } from "./errors";
import type { LoginInput, SignUpInput } from "./validation";

type Client = SupabaseClient<Database>;

export type ServiceResult<T> =
  | { ok: true; data: T }
  | { ok: false; message: string };

export interface SignUpOutcome {
  /** True when Supabase requires the user to click the confirmation e-mail. */
  needsEmailConfirmation: boolean;
}

function failure(error: SupabaseErrorLike | null | undefined): ServiceResult<never> {
  return { ok: false, message: toAuthErrorMessage(error) };
}

/**
 * Creates the account with the server-side Supabase client (PKCE).
 * The role is never sent: public.profiles.role defaults to `customer`.
 */
export async function signUpWithEmail(
  client: Client,
  input: SignUpInput,
  options: { emailRedirectTo: string },
): Promise<ServiceResult<SignUpOutcome>> {
  const { data, error } = await client.auth.signUp({
    email: input.email,
    password: input.password,
    options: {
      data: { full_name: input.fullName },
      emailRedirectTo: options.emailRedirectTo,
    },
  });

  if (error) {
    return failure(error);
  }

  return {
    ok: true,
    data: { needsEmailConfirmation: !data.session },
  };
}

export async function signInWithEmail(
  client: Client,
  input: LoginInput,
): Promise<ServiceResult<{ userId: string }>> {
  const { data, error } = await client.auth.signInWithPassword({
    email: input.email,
    password: input.password,
  });

  if (error) {
    return failure(error);
  }

  if (!data.user) {
    return { ok: false, message: "Connexion impossible. Réessayez dans quelques instants." };
  }

  if (!data.user.email_confirmed_at && !data.user.confirmed_at) {
    await client.auth.signOut({ scope: "local" });
    return {
      ok: false,
      message: "Confirmez votre adresse e-mail avant de vous connecter.",
    };
  }

  return { ok: true, data: { userId: data.user.id } };
}

export async function signOut(client: Client): Promise<ServiceResult<undefined>> {
  const { error } = await client.auth.signOut({ scope: "local" });

  if (error) {
    return failure(error);
  }

  return { ok: true, data: undefined };
}

/**
 * Sends a recovery e-mail. The caller must always render a generic message so
 * the response cannot be used to enumerate existing accounts.
 */
export async function requestPasswordReset(
  client: Client,
  email: string,
  options: { redirectTo: string },
): Promise<ServiceResult<undefined>> {
  const { error } = await client.auth.resetPasswordForEmail(email, {
    redirectTo: options.redirectTo,
  });

  if (error && error.code === "over_email_send_rate_limit") {
    return failure(error);
  }

  return { ok: true, data: undefined };
}

export async function updatePassword(
  client: Client,
  password: string,
): Promise<ServiceResult<undefined>> {
  const { error } = await client.auth.updateUser({ password });

  if (error) {
    return failure(error);
  }

  return { ok: true, data: undefined };
}
