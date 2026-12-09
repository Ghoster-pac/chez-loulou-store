/**
 * Pure validation helpers shared by Server Actions and tests.
 * These functions never touch the network and never trust client-provided roles.
 */

export type FieldErrors = Record<string, string>;

export interface SignUpInput {
  email: string;
  password: string;
  fullName: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface PasswordResetRequestInput {
  email: string;
}

export interface NewPasswordInput {
  password: string;
  confirmPassword: string;
}

export interface ProfileInput {
  fullName: string;
  phone: string | null;
  marketingOptIn: boolean;
}

export interface AddressInput {
  label: string;
  recipientName: string;
  phone: string;
  line1: string;
  line2: string | null;
  city: string;
  region: string | null;
  postalCode: string | null;
  countryCode: string;
  isDefault: boolean;
}

export interface ValidationOutcome<T> {
  data: T;
  errors: FieldErrors;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_PATTERN = /^\+?[0-9 ().-]{6,24}$/;
const COUNTRY_CODE_PATTERN = /^[A-Z]{2}$/;
const CONTROL_CHARACTER_PATTERN = /[\u0000-\u001f\u007f]/;

export function readText(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

export function readCheckbox(formData: FormData, key: string): boolean {
  const value = formData.get(key);
  return value === "on" || value === "true" || value === "1";
}

export function normalizeEmail(value: string): string {
  return value.trim().toLowerCase();
}

export function validateEmail(value: string): string | null {
  const email = normalizeEmail(value);
  if (!email) {
    return "L'adresse e-mail est requise.";
  }
  if (email.length > 254 || !EMAIL_PATTERN.test(email)) {
    return "Adresse e-mail invalide.";
  }
  return null;
}

/** Password policy for new passwords (signup and reset). */
export function validateNewPassword(value: string): string | null {
  if (!value) {
    return "Le mot de passe est requis.";
  }
  if (value.length < 8) {
    return "Le mot de passe doit contenir au moins 8 caractères.";
  }
  if (value.length > 72) {
    return "Le mot de passe ne peut pas dépasser 72 caractères.";
  }
  if (!/[A-Za-z]/.test(value) || !/[0-9]/.test(value)) {
    return "Le mot de passe doit contenir au moins une lettre et un chiffre.";
  }
  return null;
}

export function validateFullName(value: string): string | null {
  const fullName = value.trim();
  if (fullName.length < 2) {
    return "Le nom complet est requis (2 caractères minimum).";
  }
  if (fullName.length > 120) {
    return "Le nom complet ne peut pas dépasser 120 caractères.";
  }
  return null;
}

export function validatePhone(value: string): string | null {
  const phone = value.trim();
  if (!phone) {
    return null;
  }
  if (!PHONE_PATTERN.test(phone)) {
    return "Numéro de téléphone invalide.";
  }
  return null;
}

function optionalText(value: string, maxLength: number): string | null {
  const trimmed = value.trim();
  if (!trimmed) {
    return null;
  }
  return trimmed.slice(0, maxLength);
}

export function validateSignUpInput(input: SignUpInput): ValidationOutcome<SignUpInput> {
  const errors: FieldErrors = {};
  const email = normalizeEmail(input.email);
  const fullName = input.fullName.trim();

  const emailError = validateEmail(email);
  if (emailError) errors.email = emailError;

  const passwordError = validateNewPassword(input.password);
  if (passwordError) errors.password = passwordError;

  const nameError = validateFullName(fullName);
  if (nameError) errors.fullName = nameError;

  return {
    data: { email, password: input.password, fullName },
    errors,
  };
}

export function validateLoginInput(input: LoginInput): ValidationOutcome<LoginInput> {
  const errors: FieldErrors = {};
  const email = normalizeEmail(input.email);

  const emailError = validateEmail(email);
  if (emailError) errors.email = emailError;

  if (!input.password) {
    errors.password = "Le mot de passe est requis.";
  }

  return {
    data: { email, password: input.password },
    errors,
  };
}

export function validatePasswordResetRequest(
  input: PasswordResetRequestInput,
): ValidationOutcome<PasswordResetRequestInput> {
  const errors: FieldErrors = {};
  const email = normalizeEmail(input.email);
  const emailError = validateEmail(email);
  if (emailError) errors.email = emailError;

  return { data: { email }, errors };
}

export function validateNewPasswordInput(
  input: NewPasswordInput,
): ValidationOutcome<NewPasswordInput> {
  const errors: FieldErrors = {};

  const passwordError = validateNewPassword(input.password);
  if (passwordError) errors.password = passwordError;

  if (input.confirmPassword !== input.password) {
    errors.confirmPassword = "Les deux mots de passe ne correspondent pas.";
  }

  return { data: input, errors };
}

export function validateProfileInput(input: ProfileInput): ValidationOutcome<ProfileInput> {
  const errors: FieldErrors = {};
  const fullName = input.fullName.trim();

  const nameError = validateFullName(fullName);
  if (nameError) errors.fullName = nameError;

  const phoneError = validatePhone(input.phone ?? "");
  if (phoneError) errors.phone = phoneError;

  return {
    data: {
      fullName,
      phone: (input.phone ?? "").trim() || null,
      marketingOptIn: input.marketingOptIn,
    },
    errors,
  };
}

export function validateAddressInput(input: AddressInput): ValidationOutcome<AddressInput> {
  const errors: FieldErrors = {};

  const label = input.label.trim();
  if (label.length < 1 || label.length > 60) {
    errors.label = "Le libellé doit contenir entre 1 et 60 caractères.";
  }

  const recipientName = input.recipientName.trim();
  if (recipientName.length < 1 || recipientName.length > 120) {
    errors.recipientName = "Le nom du destinataire est requis (120 caractères maximum).";
  }

  const phone = input.phone.trim();
  const phoneError = validatePhone(phone);
  if (phoneError || !phone) {
    errors.phone = phoneError ?? "Le numéro de téléphone est requis.";
  }

  const line1 = input.line1.trim();
  if (line1.length < 1 || line1.length > 200) {
    errors.line1 = "L'adresse est requise (200 caractères maximum).";
  }

  const city = input.city.trim();
  if (city.length < 1 || city.length > 120) {
    errors.city = "La ville est requise (120 caractères maximum).";
  }

  const countryCode = input.countryCode.trim().toUpperCase() || "CI";
  if (!COUNTRY_CODE_PATTERN.test(countryCode)) {
    errors.countryCode = "Le code pays doit contenir deux lettres (ex. CI).";
  }

  return {
    data: {
      label,
      recipientName,
      phone,
      line1,
      line2: optionalText(input.line2 ?? "", 200),
      city,
      region: optionalText(input.region ?? "", 120),
      postalCode: optionalText(input.postalCode ?? "", 20),
      countryCode,
      isDefault: input.isDefault,
    },
    errors,
  };
}

export function hasFieldErrors(errors: FieldErrors): boolean {
  return Object.keys(errors).length > 0;
}

/**
 * Only allows same-origin absolute paths. Rejects protocol-relative URLs,
 * backslashes, control characters and absolute external URLs.
 */
export function getSafeRedirectPath(value: string | null | undefined, fallback = "/compte"): string {
  if (!value) {
    return fallback;
  }

  const path = value.trim();
  if (!path.startsWith("/") || path.startsWith("//") || path.includes("\\")) {
    return fallback;
  }

  if (CONTROL_CHARACTER_PATTERN.test(path)) {
    return fallback;
  }

  return path;
}

/**
 * Auth pages cannot be a post-login destination: redirecting an authenticated
 * user back to /login (or /signup) would create a redirect loop.
 */
const NON_POST_AUTH_PREFIXES = [
  "/login",
  "/signup",
  "/forgot-password",
  "/reset-password",
  "/auth",
  "/acces-refuse",
] as const;

export function getSafePostAuthPath(
  value: string | null | undefined,
  fallback = "/compte",
): string {
  const path = getSafeRedirectPath(value, fallback);
  const isAuthRoute = NON_POST_AUTH_PREFIXES.some(
    (prefix) =>
      path === prefix || path.startsWith(`${prefix}/`) || path.startsWith(`${prefix}?`),
  );

  return isAuthRoute ? fallback : path;
}
