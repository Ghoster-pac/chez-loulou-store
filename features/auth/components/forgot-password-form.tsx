"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Alert } from "@/components/ui/alert";
import { Field, Input } from "@/components/ui/form";
import { INITIAL_AUTH_FORM_STATE } from "../action-state";
import { requestPasswordResetAction } from "../actions";
import { SubmitButton } from "./submit-button";

interface ForgotPasswordFormProps {
  defaultEmail?: string;
}

export function ForgotPasswordForm({ defaultEmail }: ForgotPasswordFormProps) {
  const [state, formAction, pending] = useActionState(
    requestPasswordResetAction,
    INITIAL_AUTH_FORM_STATE,
  );

  return (
    <form action={formAction} className="space-y-5" noValidate>
      {state.status === "success" && state.message ? (
        <Alert tone="success">{state.message}</Alert>
      ) : null}
      {state.status === "error" && state.message ? (
        <Alert tone="error">{state.message}</Alert>
      ) : null}

      <Field label="Adresse e-mail" htmlFor="email" error={state.errors?.email}>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          required
          defaultValue={state.values?.email ?? defaultEmail ?? ""}
          aria-invalid={state.errors?.email ? true : undefined}
          aria-describedby={state.errors?.email ? "email-error" : undefined}
          disabled={pending}
        />
      </Field>

      <SubmitButton
        label="Envoyer le lien de réinitialisation"
        pendingLabel="Envoi…"
        className="w-full"
        disabled={pending}
      />

      <p className="text-center text-sm text-zinc-600">
        <Link
          href="/login"
          className="font-semibold text-vert-profond underline-offset-4 hover:underline"
        >
          Retour à la connexion
        </Link>
      </p>
    </form>
  );
}
