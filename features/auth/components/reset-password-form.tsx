"use client";

import { useActionState } from "react";
import { Alert } from "@/components/ui/alert";
import { Field, Input } from "@/components/ui/form";
import { INITIAL_AUTH_FORM_STATE } from "../action-state";
import { updatePasswordAction } from "../actions";
import { SubmitButton } from "./submit-button";

export function ResetPasswordForm() {
  const [state, formAction, pending] = useActionState(
    updatePasswordAction,
    INITIAL_AUTH_FORM_STATE,
  );

  return (
    <form action={formAction} className="space-y-5" noValidate>
      {state.status === "error" && state.message ? (
        <Alert tone="error">{state.message}</Alert>
      ) : null}

      <Field
        label="Nouveau mot de passe"
        htmlFor="password"
        hint="8 caractères minimum, avec au moins une lettre et un chiffre."
        error={state.errors?.password}
      >
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
          aria-invalid={state.errors?.password ? true : undefined}
          aria-describedby={
            state.errors?.password ? "password-error" : "password-hint"
          }
          disabled={pending}
        />
      </Field>

      <Field
        label="Confirmer le mot de passe"
        htmlFor="confirmPassword"
        error={state.errors?.confirmPassword}
      >
        <Input
          id="confirmPassword"
          name="confirmPassword"
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
          aria-invalid={state.errors?.confirmPassword ? true : undefined}
          aria-describedby={
            state.errors?.confirmPassword ? "confirmPassword-error" : undefined
          }
          disabled={pending}
        />
      </Field>

      <SubmitButton
        label="Mettre à jour le mot de passe"
        pendingLabel="Mise à jour…"
        className="w-full"
        disabled={pending}
      />
    </form>
  );
}
