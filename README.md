# chez-loulou-store

Nouvelle plateforme e-commerce intelligente Chez LouLou — catalogue multi-catégories, IA, gestion commerciale et automatisations.

---

## Contexte & Vision

**Chez LouLou** est une plateforme e-commerce indépendante conçue avec une architecture modulaire :
- Démarrage ciblé en **Côte d'Ivoire** (`CI`, devise `XOF`, locale `fr-CI`).
- Évolutivité prévue vers des marchés **internationaux** (`EUR`, `USD`, locales additionnelles).

## Stack Technique

- **Framework** : Next.js `16.5.1` (App Router, `proxy.ts`, Turbopack, React `19.3.1`)
- **Langage** : TypeScript strict (`strict: true`, `noUncheckedIndexedAccess: true`)
- **Styles** : Tailwind CSS `4.3.5` (`@tailwindcss/turbopack`)
- **Base de données, Auth & Storage** : Supabase (`@supabase/supabase-js`, `@supabase/ssr`)
- **Tests** : Vitest `5.1.2` + Testing Library (`jsdom`)
- **Qualité** : ESLint `10` (`eslint-config-next` core-web-vitals + typescript)
- **Hébergement cible** : Vercel + GitHub

---

## Architecture du Projet

```text
chez-loulou-store/
├── app/                      # Routes App Router, layouts, pages et endpoints API
│   ├── api/health/route.ts   # Endpoint de readiness (/api/health)
│   ├── globals.css           # Entrée Tailwind CSS v4
│   ├── layout.tsx            # RootLayout (lang="fr", polices Geist)
│   └── page.tsx              # Page d'accueil socle (sans logique métier)
├── components/               # Composants UI et layouts réutilisables
│   ├── layout/app-shell.tsx
│   └── ui/container.tsx
├── features/                 # Modules métier découplés par domaine
│   ├── auth/index.ts
│   ├── catalog/index.ts
│   └── commerce/index.ts
├── hooks/                    # Hooks React personnalisés (côté client)
│   └── use-supabase-client.ts
├── lib/                      # Clients, configuration et utilitaires transverses
│   ├── config/
│   │   ├── env.ts            # Lecture sécurisée des variables d'environnement
│   │   └── market.ts         # Configuration marché (CI/XOF -> international)
│   ├── supabase/
│   │   ├── client.ts         # Client navigateur (@supabase/ssr)
│   │   ├── proxy.ts          # Rafraîchissement de session pour proxy.ts
│   │   └── server.ts         # Client serveur (Server Components / Actions / Routes)
│   └── utils/
│       └── cn.ts             # Utilitaire de fusion de classes CSS
├── public/                   # Ressources statiques publiques
├── supabase/                 # Configuration locale & migrations PostgreSQL
│   ├── config.toml
│   ├── migrations/
│   │   └── 00000000000000_init_extensions.sql
│   └── seed.sql
├── tests/                    # Tests automatisés (unitaires et composants)
│   ├── setup.ts
│   ├── components/home-page.test.tsx
│   └── unit/
│       ├── env.test.ts
│       └── market.test.ts
├── types/                    # Types TypeScript globaux et types DB
│   ├── database.ts
│   └── market.ts
├── .env.example              # Modèle de variables d'environnement (sans secrets)
├── .gitignore
├── eslint.config.mjs         # Configuration ESLint flat (Next.js 16)
├── next.config.ts            # Configuration Next.js + Turbopack Tailwind
├── package.json
├── proxy.ts                  # Point d'entrée Next.js 16 (ex-middleware.ts)
├── tsconfig.json             # Alias @/* et options TypeScript strictes
└── vitest.config.mts         # Configuration Vitest + React Testing Library
```

---

## Démarrage Rapide

### 1. Prérequis

- Node.js `>= 24.15` (testé avec Node.js `26.14.0` LTS)
- npm `>= 10`
- Git

### 2. Installation

```bash
git clone https://github.com/Ghoster-pac/chez-loulou-store.git
cd chez-loulou-store
npm install
```

### 3. Variables d'environnement

Copiez le modèle sans secrets vers `.env.local` :

```bash
cp .env.example .env.local
```

Renseignez ensuite vos identifiants Supabase locaux ou distants dans `.env.local` :

| Variable | Portée | Description |
| :--- | :--- | :--- |
| `NEXT_PUBLIC_APP_NAME` | Publique | Nom affiché de l'application (`Chez LouLou`) |
| `NEXT_PUBLIC_APP_URL` | Publique | URL publique de l'application (`http://localhost:3000` en local) |
| `NEXT_PUBLIC_DEFAULT_MARKET` | Publique | Marché par défaut (`CI`) |
| `NEXT_PUBLIC_DEFAULT_CURRENCY` | Publique | Devise par défaut (`XOF`) |
| `NEXT_PUBLIC_DEFAULT_LOCALE` | Publique | Locale par défaut (`fr-CI`) |
| `NEXT_PUBLIC_SUPABASE_URL` | Publique | URL du projet Supabase |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Publique | Clé publishable `sb_publishable_...` (ex-`anon`) |
| `SUPABASE_SECRET_KEY` | **Serveur uniquement** | Clé secrète `sb_secret_...` (ne **jamais** exposer côté client ni commiter) |

> Les anciennes variables `NEXT_PUBLIC_SUPABASE_ANON_KEY` et
> `SUPABASE_SERVICE_ROLE_KEY` restent acceptées en secours. Voir
> `docs/database/README.md` pour le modèle de données, le RLS et le bootstrap
> administrateur.

### 4. Scripts Disponibles

| Script | Commande | Rôle |
| :--- | :--- | :--- |
| Développement | `npm run dev` | Lance le serveur Next.js en mode développement |
| Build production | `npm run build` | Compile et optimise l'application pour la production |
| Démarrage prod | `npm run start` | Démarre le serveur Next.js sur le build de production |
| Lint | `npm run lint` | Vérifie les règles ESLint / Next.js |
| Typecheck | `npm run typecheck` | Vérifie le typage TypeScript strict (`tsc --noEmit`) |
| Tests (watch) | `npm run test` | Lance Vitest en mode interactif |
| Tests (CI) | `npm run test:run` | Exécute la suite de tests une seule fois |
| Tests base de données | `npm run test:db` | Rejoue migrations + seed et vérifie RLS/RPC sous PGlite |
| Bootstrap admin | `npm run bootstrap:admin -- admin@exemple.com` | Promeut le **premier** administrateur via `service_role` |
| Validation complète | `npm run validate` | Enchaîne `lint`, `typecheck`, `test:run` et `build` |

---

## Authentification & rôles

### Parcours client

| Route | Rôle |
| :--- | :--- |
| `/signup` | Inscription e-mail/mot de passe + confirmation par e-mail |
| `/login` | Connexion, redirection interne validée (`next`) |
| `/forgot-password` | Demande de réinitialisation (message non énumérant) |
| `/reset-password` | Définition du nouveau mot de passe après récupération |
| `/auth/callback` | Échange PKCE (`code`) ou `token_hash` côté serveur |
| `/compte` | Tableau de bord protégé (profil, adresses, commandes) |
| `/compte/profil` | Modification des informations personnelles |
| `/compte/adresses` | CRUD des adresses de livraison |
| `/compte/commandes` | Historique des commandes du client |
| `/acces-refuse` | Refus d'accès administrateur |

### Administration

- Une **seule** procédure de bootstrap : `npm run bootstrap:admin -- <email>`
  (fonction SQL `public.bootstrap_first_admin`, `service_role` uniquement).
- Aucun formulaire public d'inscription administrateur, aucun rôle envoyé par
  le navigateur.
- `/admin` est protégé côté serveur : `auth.getUser()` puis lecture du rôle
  **uniquement** dans `public.profiles.role`, avec contrôle `is_active`.
- Chaque Server Action sensible re-vérifie le rôle ; les RPC SQL
  (`admin_update_order_status`, `admin_review_payment`,
  `admin_set_user_active`, etc.) refont le contrôle via `private.is_admin()`.
- RLS et vues filtrées (`my_orders`, `admin_orders`) assurent la défense en
  profondeur : aucune écriture client directe sur `orders`/`payments`.

### Sessions et secrets

- Sessions Supabase rafraîchies par `proxy.ts` (`@supabase/ssr`).
- `auth.getUser()` est utilisé côté serveur (jamais `getSession()` pour
  autoriser une action).
- Les mots de passe ne transitent que vers Supabase Auth : aucun stockage en
  clair applicatif.
- `SUPABASE_SECRET_KEY` reste strictement serveur ; ne jamais la préfixer
  `NEXT_PUBLIC_` ni la commiter.

### Tests

```bash
npm run test:run   # validation, redirections sûres, autorisation, service
npm run test:db    # RLS, vues, RPC, privilèges du bootstrap admin
```

---

## Stratégie de Branches Git

Pour sécuriser les déploiements Vercel (Production & Preview) et la collaboration :

1. **`main`** *(protégée — Production)*
   - Toujours déployable en production sur Vercel.
   - Aucun push direct : uniquement via Pull Request validée depuis `develop` (ou `hotfix/*`).
   - Doit passer `npm run validate` (`lint`, `typecheck`, `test:run`, `build`) avant fusion.
2. **`develop`** *(Intégration — Staging / Preview)*
   - Branche d'intégration continue regroupant les fonctionnalités validées avant mise en production.
   - Chaque commit ou PR déclenche un déploiement Preview sur Vercel.
3. **Branches de travail éphémères** (créées depuis `develop`, supprimées après fusion) :
   - `feature/<module>-<description>` (ex. `feature/catalog-categories`)
   - `fix/<scope>-<description>` (ex. `fix/auth-session-refresh`)
   - `chore/<scope>-<description>` (ex. `chore/ci-pipeline`)
   - `hotfix/<description>` (créée depuis `main` pour correctif urgent en production, puis reportée sur `develop`).

### Convention de commits (recommandée)

Format **Conventional Commits** :
- `feat(catalog): ...`
- `fix(supabase): ...`
- `chore(config): ...`
- `docs(readme): ...`
- `test(market): ...`
