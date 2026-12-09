"use client";

import { useActionState } from "react";
import { Alert } from "@/components/ui/alert";
import { CheckboxField, Field, Input } from "@/components/ui/form";
import type { AuthProfile } from "../types";
import { INITIAL_AUTH_FORM_STATE } from "../action-state";
import { updateProfileAction } from "../actions";
import { SubmitButton } from "./submit-button";

interface ProfileFormProps {
  profile: AuthProfile;
}

export function ProfileForm({ profile }: ProfileFormProps) {
  const [state, formAction, pending] = useActionState(updateProfileAction, INITIAL_AUTH_FORM_STATE);

  return (
    <form action={formAction} className="space-y-5" noValidate>
      {state.status === "success" && state.message ? (
        <Alert tone="success">{state.message}</Alert>
      ) : null}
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
          defaultValue={profile.fullName ?? ""}
          aria-invalid={state.errors?.fullName ? true : undefined}
          aria-describedby={state.errors?.fullName ? "fullName-error" : undefined}
          disabled={pending}
        />
      </Field>

      <Field
        label="Téléphone"
        htmlFor="phone"
        hint="Format international accepté (ex. +225 07 00 00 00 00)."
        error={state.errors?.phone}
      >
        <Input
          id="phone"
          name="phone"
          type="tel"
          autoComplete="tel"
          defaultValue={profile.phone ?? ""}
          aria-invalid={state.errors?.phone ? true : undefined}
          aria-describedby={state.errors?.phone ? "phone-error" : "phone-hint"}
          disabled={pending}
        />
      </Field>

      <CheckboxField
        name="marketingOptIn"
        label="Je souhaite recevoir les nouveautés et offres Chez LouLou."
        defaultChecked={profile.marketingOptIn}
      />

      <SubmitButton
        label="Enregistrer les modifications"
        pendingLabel="Enregistrement…"
        disabled={pending}
      />
    </form>
  );
}
