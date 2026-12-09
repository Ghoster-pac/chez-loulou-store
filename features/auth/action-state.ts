import type { FieldErrors } from "./validation";

/** Serializable state returned by auth/profile/address Server Actions. */
export interface AuthFormState {
  status: "idle" | "error" | "success";
  message?: string;
  errors?: FieldErrors;
  values?: Record<string, string>;
}

export const INITIAL_AUTH_FORM_STATE: AuthFormState = { status: "idle" };
