# Rapport de vérification — base de données

Date : 2026-12-09  
Harnais : PGlite `0.6.3` (PostgreSQL 19.0 WASM)  
Migrations : `00000000000000` → `20261209109000`  
Seed : `supabase/seed.sql`  
Résultat : **36 / 36 contrôles OK**

## Environnement simulé

Le harnais recrée le minimum attendu par les migrations Supabase :

- `auth.users`, `auth.uid()` alimenté par `request.jwt.claim.sub` ;
- `storage.buckets`, `storage.objects`, `storage.foldername()` ;
- rôles `anon`, `authenticated`, `service_role` (`bypassrls`) ;
- exécution des migrations dans l'ordre lexical, puis du seed ;
- changement de rôle SQL (`set role`) et de `sub` entre chaque scénario.

> PGlite ne remplace pas un test sur le projet hébergé : GoTrue, PostgREST et
> le service Storage réels doivent encore être validés après déploiement.

## Contrôles structurels

| # | Contrôle | Résultat |
| --- | --- | --- |
| 1 | RLS activée sur les 25 tables `public` | OK |
| 2 | Au moins une politique RLS par table | OK |
| 3 | Toutes les fonctions `SECURITY DEFINER` ont un `search_path` figé | OK |
| 4 | Profils créés automatiquement par le trigger `auth.users` | OK |

## Isolation et rôles

| # | Contrôle | Résultat |
| --- | --- | --- |
| 5 | Un client ne voit que son propre profil | OK |
| 6 | L'admin voit tous les profils | OK |
| 7 | Un client ne peut pas s'auto-promouvoir admin | OK |
| 8 | `anon` ne peut pas lire `profiles` | OK |
| 9 | `anon` lit uniquement les produits actifs | OK |
| 10 | L'admin lit aussi les brouillons | OK |
| 11 | Réglages publics visibles, réglages privés masqués | OK |
| 12 | Taux de change actif lisible sans `created_by` | OK |

## Panier et checkout

| # | Contrôle | Résultat |
| --- | --- | --- |
| 13 | Création d'adresse et de panier par le client | OK |
| 14 | Un client ne peut pas écrire dans le panier d'un autre | OK |
| 15 | Validation du coupon via RPC | OK |
| 16 | `anon` ne peut pas appeler les RPC métier | OK |
| 17 | Checkout : totaux, coupon et réservation de stock | OK |
| 18 | Le checkout crée un paiement manuel du bon montant | OK |

## Paiements et preuves

| # | Contrôle | Résultat |
| --- | --- | --- |
| 19 | Le justificatif est confiné au dossier du client | OK |
| 20 | Un autre client ne peut pas déposer de preuve sur ce paiement | OK |
| 21 | L'admin valide le paiement et commit le stock | OK |

## Lecture des commandes et écritures directes

| # | Contrôle | Résultat |
| --- | --- | --- |
| 22 | Un client ne peut pas lire la table `orders` brute | OK |
| 23 | Un autre client ne voit ni commande, ni paiement, ni preuve | OK |
| 24 | Un client ne peut pas insérer une commande en direct | OK |
| 25 | Un client ne peut pas changer le statut d'une commande | OK |
| 26 | Note interne admin invisible du client (`my_orders`) | OK |
| 27 | `anon` ne lit ni commandes ni paiements | OK |

## Avis, Storage et stock

| # | Contrôle | Résultat |
| --- | --- | --- |
| 28 | Avis `pending`, publié par l'admin, sans `user_id` en public | OK |
| 29 | Storage : preuves privées, images produits publiques | OK |
| 30 | Annulation client : libère la réservation | OK |
| 31 | Expiration `service_role` : annule et libère le stock | OK |
| 32 | Ajustement de stock réservé à l'admin | OK |

## Audit et vues

| # | Contrôle | Résultat |
| --- | --- | --- |
| 33 | Journal d'audit lisible par l'admin uniquement | OK |
| 34 | Vue de disponibilité publique sans quantités exactes | OK |
| 35 | L'admin voit toutes les commandes (`admin_orders`) | OK |
| 36 | Privilèges `anon` minimaux | OK |

## Corrections appliquées pendant la vérification

- Suppression d'une contrainte dupliquée (`coupons_usage_limit_check`).
- Désambiguïsation de `order_id` dans la boucle de réservation de `checkout`.
- Cast explicite de `stock_movement_type` dans `admin_adjust_stock`.
- Trigger d'annulation corrigé : `after update` (le trigger `BEFORE` renseigne
  `stock_released_at` sans que la colonne soit dans le `SET` client).
- Ajout de `public.my_orders` et `public.admin_orders` pour ne jamais exposer
  `internal_note`, `stock_committed_at` ou `stock_released_at` au client.
- Révocation des `UPDATE` directs sur `orders`, `payments` et
  `payment_proofs` ; écritures via RPC.
- Ajout de `admin_set_order_note` et horodatage de `cancelled_at` /
  `delivered_at` dans `admin_update_order_status`.
- Storage : vérification que les preuves restent privées et que les images
  produits sont publiques en lecture.

## Rejouer la vérification

Le harnais est versionné dans `supabase/tests/` et PGlite est une dépendance de
développement.

```bash
npm install
npm run test:db
```

Le script rejoue `supabase/migrations/*.sql` puis `supabase/seed.sql` et exécute
les 36 contrôles. Pour ne vérifier que l'application des migrations et le seed :

```bash
node supabase/tests/run-migrations.js
```

Après application sur le projet hébergé, compléter par :

```sql
-- vérifier que RLS est actif partout
select relname, relrowsecurity
  from pg_class c
  join pg_namespace n on n.oid = c.relnamespace
 where n.nspname = 'public' and c.relkind = 'r'
 order by relname;
```

```sql
-- vérifier les grants anon
select table_name, privilege_type
  from information_schema.role_table_grants
 where grantee = 'anon' and table_schema = 'public'
 order by table_name, privilege_type;
```

et par des tests PostgREST avec un JWT client, un JWT admin et la clé
publishable, notamment :

- `GET /rest/v1/orders` → refusé pour un client ;
- `GET /rest/v1/my_orders` → uniquement ses commandes ;
- `GET /rest/v1/admin_orders` → uniquement pour un admin ;
- `POST /storage/v1/object/payment-proofs/<autre_uid>/...` → refusé ;
- `POST /rest/v1/rpc/checkout` → commande + paiement + réservation.
