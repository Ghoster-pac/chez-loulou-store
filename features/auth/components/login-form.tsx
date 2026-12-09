"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Alert } from "@/components/ui/alert";
import { Field, Input } from "@/components/ui/form";
import { INITIAL_AUTH_FORM_STATE } from "../action-state";
import { signInAction } from "../actions";
import { SubmitButton } from "./submit-button";

interface LoginFormProps {
  next: string;
  defaultEmail?: string;
  notice?: string;
}

export function LoginForm({ next, defaultEmail, notice }: LoginFormProps) {
  const [state, formAction, pending] = useActionState(signInAction, INITIAL_AUTH_FORM_STATE);

  return (
    <form action={formAction} className="space-y-5" noValidate>
      <input type="hidden" name="next" value={next} />

      {notice ? <Alert tone="info">{notice}</Alert> : null}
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

      <Field label="Mot de passe" htmlFor="password" error={state.errors?.password}>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          aria-invalid={state.errors?.password ? true : undefined}
          aria-describedby={state.errors?.password ? "password-error" : undefined}
          disabled={pending}
        />
      </Field>

      <div className="flex items-center justify-between gap-3">
        <Link
          href="/forgot-password"
          className="text-sm font-semibold text-vert-profond underline-offset-4 hover:underline"
        >
          Mot de passe oublié ?
        </Link>
      </div>

      <SubmitButton
        label="Se connecter"
        pendingLabel="Connexion…"
        className="w-full"
        disabled={pending}
      />

      <p className="text-center text-sm text-zinc-600">
        Pas encore de compte ?{" "}
        <Link
          href="/signup"
          className="font-semibold text-vert-profond underline-offset-4 hover:underline"
        >
          Créer un compte
        </Link>
      </p>
    </form>
  );
}
