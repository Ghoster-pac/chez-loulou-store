"use client";

import { useActionState } from "react";
import { Alert } from "@/components/ui/alert";
import { CheckboxField, Field, Input, Select } from "@/components/ui/form";
import { INITIAL_AUTH_FORM_STATE } from "../action-state";
import { createAddressAction, updateAddressAction } from "../actions";
import type { AddressRecord } from "../types";
import { SubmitButton } from "./submit-button";

interface AddressFormProps {
  address?: AddressRecord;
}

const COUNTRY_OPTIONS = [
  { value: "CI", label: "Côte d'Ivoire" },
  { value: "FR", label: "France" },
  { value: "SN", label: "Sénégal" },
  { value: "BF", label: "Burkina Faso" },
  { value: "ML", label: "Mali" },
  { value: "GH", label: "Ghana" },
  { value: "TG", label: "Togo" },
  { value: "BJ", label: "Bénin" },
] as const;

export function AddressForm({ address }: AddressFormProps) {
  const isEdit = Boolean(address);
  const [state, formAction, pending] = useActionState(
    isEdit ? updateAddressAction : createAddressAction,
    INITIAL_AUTH_FORM_STATE,
  );

  const fieldErrors = state.errors ?? {};

  return (
    <form action={formAction} className="space-y-5" noValidate>
      {address ? <input type="hidden" name="id" value={address.id} /> : null}

      {state.status === "error" && state.message ? (
        <Alert tone="error">{state.message}</Alert>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Libellé" htmlFor={`label-${address?.id ?? "new"}`} error={fieldErrors.label}>
          <Input
            id={`label-${address?.id ?? "new"}`}
            name="label"
            type="text"
            placeholder="Domicile, Bureau…"
            defaultValue={address?.label ?? ""}
            required
            maxLength={60}
            disabled={pending}
          />
        </Field>

        <Field
          label="Destinataire"
          htmlFor={`recipientName-${address?.id ?? "new"}`}
          error={fieldErrors.recipientName}
        >
          <Input
            id={`recipientName-${address?.id ?? "new"}`}
            name="recipientName"
            type="text"
            autoComplete="name"
            defaultValue={address?.recipientName ?? ""}
            required
            maxLength={120}
            disabled={pending}
          />
        </Field>
      </div>

      <Field label="Téléphone" htmlFor={`phone-${address?.id ?? "new"}`} error={fieldErrors.phone}>
        <Input
          id={`phone-${address?.id ?? "new"}`}
          name="phone"
          type="tel"
          autoComplete="tel"
          defaultValue={address?.phone ?? ""}
          required
          disabled={pending}
        />
      </Field>

      <Field label="Adresse" htmlFor={`line1-${address?.id ?? "new"}`} error={fieldErrors.line1}>
        <Input
          id={`line1-${address?.id ?? "new"}`}
          name="line1"
          type="text"
          autoComplete="address-line1"
          defaultValue={address?.line1 ?? ""}
          required
          maxLength={200}
          disabled={pending}
        />
      </Field>

      <Field
        label="Complément d'adresse"
        htmlFor={`line2-${address?.id ?? "new"}`}
        error={fieldErrors.line2}
      >
        <Input
          id={`line2-${address?.id ?? "new"}`}
          name="line2"
          type="text"
          autoComplete="address-line2"
          defaultValue={address?.line2 ?? ""}
          maxLength={200}
          disabled={pending}
        />
      </Field>

      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Ville" htmlFor={`city-${address?.id ?? "new"}`} error={fieldErrors.city}>
          <Input
            id={`city-${address?.id ?? "new"}`}
            name="city"
            type="text"
            autoComplete="address-level2"
            defaultValue={address?.city ?? "Abidjan"}
            required
            maxLength={120}
            disabled={pending}
          />
        </Field>

        <Field
          label="Région"
          htmlFor={`region-${address?.id ?? "new"}`}
          error={fieldErrors.region}
        >
          <Input
            id={`region-${address?.id ?? "new"}`}
            name="region"
            type="text"
            autoComplete="address-level1"
            defaultValue={address?.region ?? ""}
            maxLength={120}
            disabled={pending}
          />
        </Field>

        <Field
          label="Code postal"
          htmlFor={`postalCode-${address?.id ?? "new"}`}
          error={fieldErrors.postalCode}
        >
          <Input
            id={`postalCode-${address?.id ?? "new"}`}
            name="postalCode"
            type="text"
            autoComplete="postal-code"
            defaultValue={address?.postalCode ?? ""}
            maxLength={20}
            disabled={pending}
          />
        </Field>
      </div>

      <Field label="Pays" htmlFor={`countryCode-${address?.id ?? "new"}`} error={fieldErrors.countryCode}>
        <Select
          id={`countryCode-${address?.id ?? "new"}`}
          name="countryCode"
          defaultValue={address?.countryCode ?? "CI"}
          disabled={pending}
        >
          {COUNTRY_OPTIONS.map((country) => (
            <option key={country.value} value={country.value}>
              {country.label}
            </option>
          ))}
        </Select>
      </Field>

      <CheckboxField
        name="isDefault"
        label="Utiliser cette adresse par défaut"
        defaultChecked={address?.isDefault ?? false}
      />

      <SubmitButton
        label={isEdit ? "Enregistrer l'adresse" : "Ajouter l'adresse"}
        pendingLabel="Enregistrement…"
        disabled={pending}
      />
    </form>
  );
}
