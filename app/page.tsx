import { AppShell } from "@/components/layout/app-shell";
import { Container } from "@/components/ui/container";
import { DEFAULT_MARKET } from "@/lib/config/market";

const ARCHITECTURE_LAYERS = [
  { name: "app", role: "Routes App Router, pages et endpoints API" },
  { name: "components", role: "Composants UI et layouts réutilisables" },
  { name: "features", role: "Modules métier découplés par domaine" },
  { name: "lib", role: "Clients Supabase, configuration et utilitaires" },
  { name: "types", role: "Types TypeScript partagés et schéma base de données" },
  { name: "hooks", role: "Hooks React personnalisés côté client" },
  { name: "supabase", role: "Configuration CLI et migrations PostgreSQL" },
  { name: "tests", role: "Tests automatisés unitaires et composants" },
] as const;

export default function HomePage() {
  return (
    <AppShell>
      <Container className="py-16">
        <section className="max-w-3xl space-y-6">
          <div className="inline-flex items-center rounded-full border border-zinc-200 px-3 py-1 text-xs font-medium text-zinc-700 dark:border-zinc-800 dark:text-zinc-300">
            Socle technique initialisé · {DEFAULT_MARKET.name} ({DEFAULT_MARKET.currency})
          </div>

          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            Chez LouLou — Architecture modulaire prête pour le développement
          </h1>

          <p className="text-base leading-7 text-zinc-600 dark:text-zinc-400">
            Fondation Next.js App Router, TypeScript strict, Tailwind CSS et Supabase
            structurée pour démarrer en Côte d&apos;Ivoire et évoluer à l&apos;international.
          </p>
        </section>

        <section className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {ARCHITECTURE_LAYERS.map((layer) => (
            <div
              key={layer.name}
              className="rounded-lg border border-zinc-200 p-4 dark:border-zinc-800"
            >
              <h2 className="font-mono text-sm font-semibold">{layer.name}/</h2>
              <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                {layer.role}
              </p>
            </div>
          ))}
        </section>
      </Container>
    </AppShell>
  );
}
