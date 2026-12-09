"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Alert } from "@/components/ui/alert";
import { CheckboxField, Field, Input } from "@/components/ui/form";
import { INITIAL_AUTH_FORM_STATE } from "../action-state";
import { signUpAction } from "../actions";
import { SubmitButton } from "./submit-button";

export function SignUpForm() {
  const [state, formAction, pending] = useActionState(signUpAction, INITIAL_AUTH_FORM_STATE);

  return (
    <form action={formAction} className="space-y-5" noValidate>
      {state.status === "error" && state.message ? (
        <Alert tone="error">{state.message}</Alert>
      ) : null}

      <Field label="Nom complet" htmlFor="fullName" error={state.errors?.fullName}>
        <Input
          id="fullName"
          name="fullName"
          type="text"
          autoComplete="name"
          required
          defaultValue={state.values?.fullName ?? ""}
          aria-invalid={state.errors?.fullName ? true : undefined}
          aria-describedby={state.errors?.fullName ? "fullName-error" : undefined}
          disabled={pending}
        />
      </Field>

      <Field label="Adresse e-mail" htmlFor="email" error={state.errors?.email}>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          required
          defaultValue={state.values?.email ?? ""}
          aria-invalid={state.errors?.email ? true : undefined}
          aria-describedby={state.errors?.email ? "email-error" : undefined}
          disabled={pending}
        />
      </Field>

      <Field
        label="Mot de passe"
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

      <CheckboxField
        name="acceptTerms"
        label={
          <>
            J&apos;accepte les conditions d&apos;utilisation et la politique de
            confidentialité.
          </>
        }
        error={state.errors?.acceptTerms}
      />

      <SubmitButton
        label="Créer mon compte"
        pendingLabel="Création…"
        className="w-full"
        disabled={pending}
      />

      <p className="text-center text-sm text-zinc-600">
        Déjà client ?{" "}
        <Link
          href="/login"
          className="font-semibold text-vert-profond underline-offset-4 hover:underline"
        >
          Se connecter
        </Link>
      </p>
    </form>
  );
}
