import type { Metadata } from "next";
import { Alert } from "@/components/ui/alert";
import { PageHeader } from "@/components/ui/page-header";
import { AddressForm } from "@/features/auth/components/address-form";
import { deleteAddressAction, setDefaultAddressAction } from "@/features/auth/actions";
import { formatAddressLines } from "@/features/auth/format";
import { getAddresses, requireAuthenticatedProfile } from "@/features/auth/queries";
import { SubmitButton } from "@/features/auth/components/submit-button";

export const instant = false;

export const metadata: Metadata = {
  title: "Mes adresses",
  robots: { index: false, follow: false },
};

function firstValue(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function AddressesPage({ searchParams }: PageProps<"/compte/adresses">) {
  await requireAuthenticatedProfile("/compte/adresses");
  const addresses = await getAddresses();
  const params = await searchParams;
  const justCreated = firstValue(params.cree) === "1";
  const justUpdated = firstValue(params.maj) === "1";
  const justDeleted = firstValue(params.supprime) === "1";
  const justDefault = firstValue(params.defaut) === "1";

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Livraison"
        title="Mes adresses"
        description="Enregistrez vos adresses pour accélérer vos prochaines commandes."
      />

      {justCreated || justUpdated || justDeleted || justDefault ? (
        <Alert tone="success">
          {justCreated
            ? "Votre adresse a été ajoutée."
            : justUpdated
              ? "Votre adresse a été mise à jour."
              : justDeleted
                ? "Votre adresse a été supprimée."
                : "Votre adresse par défaut a été mise à jour."}
        </Alert>
      ) : null}

      <section className="grid gap-6 lg:grid-cols-[1fr_1fr]">
        <div className="space-y-4">
          {addresses.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-light-outline-variant bg-white p-6 text-sm text-zinc-600">
              Aucune adresse enregistrée pour le moment.
            </div>
          ) : (
            addresses.map((address) => (
              <article
                key={address.id}
                className="space-y-4 rounded-2xl border border-light-outline-variant/50 bg-white p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-semibold text-vert-profond">{address.label}</h2>
                  {address.isDefault ? (
                    <span className="rounded-full bg-success-container px-3 py-1 text-xs font-semibold text-on-success-container">
                      Par défaut
                    </span>
                  ) : null}
                </div>

                <address className="space-y-0.5 text-sm not-italic text-zinc-600">
                  {formatAddressLines({
                    recipient_name: address.recipientName,
                    phone: address.phone,
                    line1: address.line1,
                    line2: address.line2,
                    city: address.city,
                    region: address.region,
                    country_code: address.countryCode,
                  }).map((line) => (
                    <p key={line}>{line}</p>
                  ))}
                </address>

                <div className="flex flex-wrap items-center gap-2">
                  {!address.isDefault ? (
                    <form action={setDefaultAddressAction}>
                      <input type="hidden" name="id" value={address.id} />
                      <SubmitButton
                        label="Définir par défaut"
                        pendingLabel="Mise à jour…"
                        variant="secondary"
                        size="sm"
                      />
                    </form>
                  ) : null}

                  <form action={deleteAddressAction}>
                    <input type="hidden" name="id" value={address.id} />
                    <SubmitButton
                      label="Supprimer"
                      pendingLabel="Suppression…"
                      variant="danger"
                      size="sm"
                    />
                  </form>
                </div>

                <details className="rounded-xl border border-light-outline-variant/50 bg-light-surface-container-lowest p-4">
                  <summary className="cursor-pointer text-sm font-semibold text-vert-profond">
                    Modifier cette adresse
                  </summary>
                  <div className="mt-4">
                    <AddressForm address={address} />
                  </div>
                </details>
              </article>
            ))
          )}
        </div>

        <div className="rounded-2xl border border-light-outline-variant/50 bg-white p-6">
          <h2 className="font-display text-lg font-semibold text-vert-profond">
            Ajouter une adresse
          </h2>
          <div className="mt-4">
            <AddressForm />
          </div>
        </div>
      </section>
    </div>
  );
}
