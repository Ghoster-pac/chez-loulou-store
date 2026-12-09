"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getPublicEnv } from "@/lib/config/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { AuthFormState } from "./action-state";
import { toDatabaseErrorMessage } from "./errors";
import { getAuthContext, requireAuthenticatedProfile } from "./queries";
import {
  requestPasswordReset,
  signInWithEmail,
  signOut,
  signUpWithEmail,
  updatePassword,
} from "./service";
import {
  getSafePostAuthPath,
  getSafeRedirectPath,
  hasFieldErrors,
  readCheckbox,
  readText,
  validateAddressInput,
  validateLoginInput,
  validateNewPasswordInput,
  validatePasswordResetRequest,
  validateProfileInput,
  validateSignUpInput,
  type AddressInput,
} from "./validation";

function callbackUrl(next: string): string {
  const { appUrl } = getPublicEnv();
  return `${appUrl}/auth/callback?next=${encodeURIComponent(next)}`;
}

function readAddressInput(formData: FormData): AddressInput {
  return {
    label: readText(formData, "label"),
    recipientName: readText(formData, "recipientName"),
    phone: readText(formData, "phone"),
    line1: readText(formData, "line1"),
    line2: readText(formData, "line2"),
    city: readText(formData, "city"),
    region: readText(formData, "region"),
    postalCode: readText(formData, "postalCode"),
    countryCode: readText(formData, "countryCode") || "CI",
    isDefault: readCheckbox(formData, "isDefault"),
  };
}

export async function signUpAction(
  _previousState: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const input = {
    email: readText(formData, "email"),
    password: readText(formData, "password"),
    fullName: readText(formData, "fullName"),
  };
  const values = { email: input.email, fullName: input.fullName };
  const { data, errors } = validateSignUpInput(input);

  if (!readCheckbox(formData, "acceptTerms")) {
    errors.acceptTerms = "Vous devez accepter les conditions d'utilisation.";
  }

  if (hasFieldErrors(errors)) {
    return { status: "error", message: "Corrigez les champs indiqués.", errors, values };
  }

  const supabase = await createSupabaseServerClient();
  const result = await signUpWithEmail(supabase, data, {
    emailRedirectTo: callbackUrl("/compte"),
  });

  if (!result.ok) {
    return { status: "error", message: result.message, values };
  }

  if (!result.data.needsEmailConfirmation) {
    revalidatePath("/", "layout");
    redirect("/compte");
  }

  redirect(`/signup?etape=verification&email=${encodeURIComponent(data.email)}`);
}

export async function signInAction(
  _previousState: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const next = getSafePostAuthPath(readText(formData, "next"), "/compte");
  const input = {
    email: readText(formData, "email"),
    password: readText(formData, "password"),
  };
  const values = { email: input.email };
  const { data, errors } = validateLoginInput(input);

  if (hasFieldErrors(errors)) {
    return { status: "error", message: "Corrigez les champs indiqués.", errors, values };
  }

  const supabase = await createSupabaseServerClient();
  const result = await signInWithEmail(supabase, data);

  if (!result.ok) {
    return { status: "error", message: result.message, values };
  }

  const { data: profileRow } = await supabase
    .from("profiles")
    .select("is_active")
    .eq("id", result.data.userId)
    .maybeSingle();

  if (profileRow && !profileRow.is_active) {
    await signOut(supabase);
    return {
      status: "error",
      message: "Votre compte a été désactivé. Contactez la boutique pour plus d'informations.",
      values,
    };
  }

  revalidatePath("/", "layout");
  redirect(next);
}

export async function signOutAction(formData: FormData): Promise<void> {
  const supabase = await createSupabaseServerClient();
  await signOut(supabase);

  revalidatePath("/", "layout");
  redirect(getSafeRedirectPath(readText(formData, "next"), "/"));
}

export async function requestPasswordResetAction(
  _previousState: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const input = { email: readText(formData, "email") };
  const values = { email: input.email };
  const { data, errors } = validatePasswordResetRequest(input);

  if (hasFieldErrors(errors)) {
    return { status: "error", message: "Corrigez les champs indiqués.", errors, values };
  }

  const supabase = await createSupabaseServerClient();
  const result = await requestPasswordReset(supabase, data.email, {
    redirectTo: callbackUrl("/reset-password"),
  });

  if (!result.ok) {
    return { status: "error", message: result.message, values };
  }

  return {
    status: "success",
    message:
      "Si un compte existe avec cette adresse, un e-mail de réinitialisation vient d'être envoyé.",
    values,
  };
}

export async function updatePasswordAction(
  _previousState: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const context = await getAuthContext();
  if (!context.user) {
    redirect(`/login?next=${encodeURIComponent("/reset-password")}`);
  }

  const input = {
    password: readText(formData, "password"),
    confirmPassword: readText(formData, "confirmPassword"),
  };
  const { data, errors } = validateNewPasswordInput(input);

  if (hasFieldErrors(errors)) {
    return { status: "error", message: "Corrigez les champs indiqués.", errors };
  }

  const supabase = await createSupabaseServerClient();
  const result = await updatePassword(supabase, data.password);

  if (!result.ok) {
    return { status: "error", message: result.message };
  }

  revalidatePath("/", "layout");
  redirect("/compte?mdp=mise-a-jour");
}

export async function updateProfileAction(
  _previousState: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const context = await requireAuthenticatedProfile("/compte/profil");

  const { data, errors } = validateProfileInput({
    fullName: readText(formData, "fullName"),
    phone: readText(formData, "phone"),
    marketingOptIn: readCheckbox(formData, "marketingOptIn"),
  });

  if (hasFieldErrors(errors)) {
    return { status: "error", message: "Corrigez les champs indiqués.", errors };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("profiles")
    .update({
      full_name: data.fullName,
      phone: data.phone,
      marketing_opt_in: data.marketingOptIn,
    })
    .eq("id", context.user.id);

  if (error) {
    return { status: "error", message: toDatabaseErrorMessage(error) };
  }

  revalidatePath("/compte");
  revalidatePath("/compte/profil");
  return { status: "success", message: "Votre profil a été mis à jour." };
}

export async function createAddressAction(
  _previousState: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const context = await requireAuthenticatedProfile("/compte/adresses");
  const { data, errors } = validateAddressInput(readAddressInput(formData));

  if (hasFieldErrors(errors)) {
    return { status: "error", message: "Corrigez les champs indiqués.", errors };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("addresses").insert({
    user_id: context.user.id,
    label: data.label,
    recipient_name: data.recipientName,
    phone: data.phone,
    line1: data.line1,
    line2: data.line2,
    city: data.city,
    region: data.region,
    postal_code: data.postalCode,
    country_code: data.countryCode,
    is_default: data.isDefault,
  });

  if (error) {
    return { status: "error", message: toDatabaseErrorMessage(error) };
  }

  revalidatePath("/compte/adresses");
  redirect("/compte/adresses?cree=1");
}

export async function updateAddressAction(
  _previousState: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const context = await requireAuthenticatedProfile("/compte/adresses");
  const addressId = readText(formData, "id");

  if (!addressId) {
    return { status: "error", message: "Adresse introuvable." };
  }

  const { data, errors } = validateAddressInput(readAddressInput(formData));

  if (hasFieldErrors(errors)) {
    return { status: "error", message: "Corrigez les champs indiqués.", errors };
  }

  const supabase = await createSupabaseServerClient();
  const { data: updated, error } = await supabase
    .from("addresses")
    .update({
      label: data.label,
      recipient_name: data.recipientName,
      phone: data.phone,
      line1: data.line1,
      line2: data.line2,
      city: data.city,
      region: data.region,
      postal_code: data.postalCode,
      country_code: data.countryCode,
      is_default: data.isDefault,
    })
    .eq("id", addressId)
    .eq("user_id", context.user.id)
    .select("id")
    .maybeSingle();

  if (error) {
    return { status: "error", message: toDatabaseErrorMessage(error) };
  }

  if (!updated) {
    return { status: "error", message: "Adresse introuvable." };
  }

  revalidatePath("/compte/adresses");
  redirect("/compte/adresses?maj=1");
}

export async function deleteAddressAction(formData: FormData): Promise<void> {
  const context = await requireAuthenticatedProfile("/compte/adresses");
  const addressId = readText(formData, "id");

  if (addressId) {
    const supabase = await createSupabaseServerClient();
    await supabase
      .from("addresses")
      .delete()
      .eq("id", addressId)
      .eq("user_id", context.user.id);
  }

  revalidatePath("/compte/adresses");
  redirect("/compte/adresses?supprime=1");
}

export async function setDefaultAddressAction(formData: FormData): Promise<void> {
  const context = await requireAuthenticatedProfile("/compte/adresses");
  const addressId = readText(formData, "id");

  if (addressId) {
    const supabase = await createSupabaseServerClient();
    await supabase
      .from("addresses")
      .update({ is_default: true })
      .eq("id", addressId)
      .eq("user_id", context.user.id);
  }

  revalidatePath("/compte/adresses");
  redirect("/compte/adresses?defaut=1");
}

export async function cancelOrderAction(formData: FormData): Promise<void> {
  await requireAuthenticatedProfile("/compte/commandes");
  const orderId = readText(formData, "orderId");

  if (!orderId) {
    redirect("/compte/commandes");
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.rpc("cancel_my_order", {
    p_order_id: orderId,
  });

  revalidatePath("/compte/commandes");
  revalidatePath(`/compte/commandes/${orderId}`);

  redirect(
    error
      ? `/compte/commandes/${orderId}?erreur=annulation`
      : `/compte/commandes/${orderId}?annulee=1`,
  );
}
