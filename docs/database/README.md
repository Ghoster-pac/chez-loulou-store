# Base de données Chez LouLou

Schéma PostgreSQL/Supabase de la boutique : catalogue, panier, commandes,
paiements manuels, livraison, stock, avis, notifications, assistant IA et audit.

- **Projet Supabase** : `jwymnqlihcjdxfjjthgk`
- **PostgreSQL** : 17
- **Devise de référence** : XOF (entiers `bigint`)
- **Devise secondaire** : EUR, taux configurable et figé par commande
- **Schéma exposé** : `public` uniquement (`private` n'est jamais exposé par PostgREST)
- **Migrations** : `supabase/migrations/*.sql`, exécutées dans l'ordre lexical
- **Données de démarrage** : `supabase/seed.sql`

## 1. Modèle relationnel

```mermaid
erDiagram
  AUTH_USERS ||--|| PROFILES : "profil"
  PROFILES ||--o{ ADDRESSES : "adresses"
  PROFILES ||--o{ CARTS : "paniers"
  PROFILES ||--o{ ORDERS : "commandes"
  PROFILES ||--o{ REVIEWS : "avis"
  PROFILES ||--o{ NOTIFICATIONS : "notifications"
  PROFILES ||--o{ AI_CONVERSATIONS : "conversations IA"

  CATEGORIES ||--o{ CATEGORIES : "sous-catégories"
  CATEGORIES ||--o{ PRODUCTS : "catalogue"
  PRODUCTS ||--o{ PRODUCT_VARIANTS : "variantes"
  PRODUCTS ||--o{ PRODUCT_IMAGES : "images"
  PRODUCT_VARIANTS ||--o{ PRODUCT_IMAGES : "images variante"
  PRODUCT_VARIANTS ||--|| INVENTORY : "stock"
  PRODUCT_VARIANTS ||--o{ STOCK_MOVEMENTS : "mouvements"

  CARTS ||--o{ CART_ITEMS : "lignes"
  PRODUCT_VARIANTS ||--o{ CART_ITEMS : "référencée par"

  ORDERS ||--o{ ORDER_ITEMS : "lignes"
  ORDERS ||--o{ PAYMENTS : "paiements"
  PAYMENTS ||--o{ PAYMENT_PROOFS : "justificatifs"
  ORDERS ||--o{ SHIPMENTS : "expéditions"

  DELIVERY_ZONES ||--o{ SHIPPING_RULES : "tarifs"
  DELIVERY_ZONES ||--o{ ORDERS : "zone choisie"
  COUPONS ||--o{ ORDERS : "code appliqué"

  PRODUCTS ||--o{ REVIEWS : "avis"
  ORDER_ITEMS ||--o{ REVIEWS : "achat vérifié"
  AI_CONVERSATIONS ||--o{ AI_MESSAGES : "messages"

  EXCHANGE_RATES }o--|| PROFILES : "créé par"
  ADMIN_SETTINGS
  AUDIT_LOGS
```

### Tables (25)

| Domaine | Tables | Rôle |
| --- | --- | --- |
| Identité | `profiles` | Profil applicatif lié à `auth.users`, rôle `customer`/`admin`. |
| Configuration | `admin_settings` | Réglages clé/valeur JSON, publics ou privés. |
| Catalogue | `categories`, `products`, `product_variants`, `product_images` | Catalogue hiérarchique, variantes, images. |
| Stock | `inventory`, `stock_movements` | Stock courant par variante + grand livre append-only. |
| Clients | `addresses`, `carts`, `cart_items` | Adresses, panier actif et lignes. |
| Commerce | `orders`, `order_items`, `payments`, `payment_proofs`, `shipments` | Commandes, instantanés, paiements manuels, preuves, expéditions. |
| Livraison | `delivery_zones`, `shipping_rules` | Zones, frais et seuils de livraison offerte. |
| Promotions | `coupons` | Remises pourcentage/montant fixe, limites d'usage. |
| Engagement | `reviews`, `notifications`, `ai_conversations`, `ai_messages` | Avis modérés, notifications, assistant IA. |
| Gouvernance | `audit_logs`, `exchange_rates` | Journal d'audit append-only, taux de change. |

### Vues

| Vue | Accès | Contenu |
| --- | --- | --- |
| `product_availability` | `anon`, `authenticated` | Disponibilité agrégée (`in_stock`, `low_stock`, `out_of_stock`) sans quantités exactes. |
| `reviews_public` | `anon`, `authenticated` | Avis approuvés, sans `user_id`. |
| `current_exchange_rates` | `anon`, `authenticated` | Taux actifs, sans `created_by`. |
| `my_orders` | `authenticated` | Commandes du client connecté, **sans** note interne ni drapeaux de stock. |
| `admin_orders` | `authenticated` (admin) | Vue complète des commandes pour l'administration. |

## 2. Règles métier importantes

### Argent et devises

- Tous les montants de référence sont des entiers **XOF** (`bigint`) : pas de
  flottants, pas d'arrondi monétaire implicite.
- Une commande stocke `currency`, `exchange_rate` (nombre d'unités XOF pour
  1 unité de la devise affichée), `total_xof` et `total_display` généré.
- Le taux est **figé au moment de l'achat** ; une modification ultérieure de
  `exchange_rates` ne réécrit jamais une commande.
- Le seed initialise `1 EUR = 655,957 XOF`.

### Stock

- `inventory` contient `quantity_on_hand` et `quantity_reserved`.
- Chaque variation passe par `stock_movements` (`on_hand_delta`,
  `reserved_delta`) ; un trigger applique le mouvement et calcule
  `on_hand_after` / `reserved_after`.
- `checkout` réserve le stock. La vérification du paiement le commit
  (sortie physique). L'annulation ou l'expiration le libère.
- Les écritures directes dans `inventory` / `stock_movements` sont interdites aux
  clients ; les admins passent par `admin_adjust_stock`.

### Paiements manuels

1. `checkout` crée la commande, la ligne, le paiement et réserve le stock.
2. Le client dépose un justificatif dans le bucket privé `payment-proofs`
   (chemin `<user_id>/<payment_id>/<fichier>`).
3. L'admin appelle `admin_review_payment(payment_id, approve, reason)`.
4. Si approuvé : paiement `verified`, commande mise à jour, stock commité.
   Si rejeté : motif obligatoire, le client peut recréer un paiement.

### Commandes

- Aucune insertion directe dans `orders` : seule la RPC `checkout` écrit.
- Aucune lecture directe de `orders` par un client : `my_orders` filtre les
  colonnes internes. L'admin lit `admin_orders`.
- Écritures admin via `admin_update_order_status`, `admin_set_order_note`,
  `admin_review_payment`.
- Annulation client via `cancel_my_order` (uniquement tant que le paiement n'est
  pas vérifié).

## 3. Sécurité

### Rôles

| Rôle | Usage | Accès |
| --- | --- | --- |
| `anon` | Navigateur non connecté | Catalogue actif, réglages publics, zones/tarifs actifs, taux actifs, vues publiques. Aucune donnée privée. |
| `authenticated` | Client connecté | Ses profils/adresses/paniers/commandes/paiements/avis/notifications/IA. Catalogue. |
| `service_role` | Serveur uniquement | Contourne RLS pour les traitements de confiance. **Jamais dans le navigateur.** |
| `postgres` | SQL Editor / migrations | Administration base. |

Le rôle applicatif est `public.profiles.role`, **jamais** un champ
`user_metadata` modifiable par le client. La promotion en admin est protégée par
un trigger : un client ne peut pas s'auto-promouvoir ; seul un contexte serveur
(`auth.uid()` nul, SQL Editor / service) peut changer le rôle.

### Principes

- RLS est activé sur les **25 tables** de `public`.
- Chaque table possède au moins une politique.
- `revoke all` puis `grant` minimal par table/colonne : un `GRANT` ouvre
  l'objet, une `POLICY` filtre les lignes.
- Le schéma `private` contient les helpers (`is_admin`, `owns_order`, etc.),
  avec `search_path = ''` et `SECURITY DEFINER`.
- Les fonctions `SECURITY DEFINER` figent toutes `search_path = ''`.
- Les objets futurs ne sont pas exposés par défaut
  (`alter default privileges ... revoke`).
- `service_role` possède les privilèges objets, mais n'est jamais appelé depuis
  le client.
- Aucune écriture client directe sur `orders`, `payments`, `payment_proofs`,
  `inventory`, `stock_movements`.
- `audit_logs` est en lecture admin uniquement ; les triggers écrivent les
  changements sensibles.

### Storage

| Bucket | Public | Écriture | Lecture |
| --- | --- | --- | --- |
| `product-images` | Oui | Admin | Public |
| `site-assets` | Oui | Admin | Public |
| `avatars` | Oui | Propriétaire (`<uid>/...`) + admin | Public |
| `payment-proofs` | **Non** | Propriétaire (`<uid>/<payment_id>/...`) | Propriétaire + admin |

Les justificatifs sont append-only côté client : aucune politique
`UPDATE`/`DELETE` pour un client.

## 4. Bootstrap du premier administrateur

La promotion en administrateur n'est **jamais** disponible depuis le navigateur :
la fonction SQL `public.bootstrap_first_admin(text)` est `SECURITY DEFINER`,
refuse la promotion si un administrateur existe déjà, vérifie que le compte
existe et n'accorde `EXECUTE` qu'au rôle `service_role`.

### Procédure recommandée (serveur)

1. Créer le compte utilisateur (signup public ou **Authentication > Users**).
   Le trigger `on_auth_user_created` crée automatiquement son profil.
2. Définir `SUPABASE_SECRET_KEY` dans `.env.local` (serveur uniquement).
3. Exécuter, depuis la racine du projet :

```bash
npm run bootstrap:admin -- admin@exemple.com
```

Le script `scripts/bootstrap-admin.mjs` appelle la RPC avec la clé secrète. La
fonction refuse un second administrateur, un e-mail inconnu ou invalide.
Déconnectez-vous puis reconnectez-vous après la promotion pour rafraîchir le
JWT et les vérifications `private.is_admin()`.

### Repli manuel (SQL Editor)

En cas d'urgence opérationnelle, la promotion peut être faite dans le **SQL
Editor**, qui s'exécute hors contexte client (`auth.uid()` nul, donc autorisé
par le trigger) :

```sql
update public.profiles
   set role = 'admin',
       is_active = true
 where id = (select id from auth.users where email = 'admin@exemple.com')
   and not exists (select 1 from public.profiles where role = 'admin');
```

Ne jamais exposer cette opération via une RPC appelable par `anon` ou
`authenticated`, et ne jamais lire le rôle depuis `user_metadata`.

## 5. Appliquer les migrations

### Local (Supabase CLI + Docker)

```bash
supabase start
supabase db reset   # applique migrations + seed
```

`supabase/config.toml` expose uniquement `public`, utilise PostgreSQL 17 et
charge `supabase/seed.sql`.

### Hébergé

Le projet distant est vide. Deux options :

1. **Supabase CLI** avec un accès base (mot de passe DB ou connection string) :

   ```bash
   supabase link --project-ref jwymnqlihcjdxfjjthgk
   supabase db push
   ```

2. **SQL Editor** : exécuter les fichiers de `supabase/migrations/` dans l'ordre,
   puis `supabase/seed.sql`.

> La clé `sb_secret_...` permet d'appeler PostgREST/Storage, mais **pas**
> d'exécuter du DDL. Il faut le mot de passe base, un token personnel
> (`sbp_...`) ou le Dashboard.

Après application :

```bash
supabase gen types typescript --project-id jwymnqlihcjdxfjjthgk > types/database.ts
```

## 6. Variables d'environnement

Voir `.env.example`.

| Variable | Portée | Usage |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Navigateur | URL du projet. |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Navigateur | Clé publiques `sb_publishable_...` (ex-`anon`). |
| `SUPABASE_SECRET_KEY` | **Serveur uniquement** | Clé secrète `sb_secret_...` (ex-`service_role`). |

Les anciennes variables `NEXT_PUBLIC_SUPABASE_ANON_KEY` et
`SUPABASE_SERVICE_ROLE_KEY` restent acceptées en secours, mais les nouveaux noms
sont recommandés. Ne jamais préfixer la clé secrète par `NEXT_PUBLIC_`, ne
jamais la journaliser, ne jamais la commiter.

## 7. Vérification

Un harnais PGlite rejoue toutes les migrations + le seed dans PostgreSQL 19
(WASM), avec `auth.users`, `auth.uid()` et `storage.*` stubbés, puis exécute
**36 contrôles** de sécurité et de métier.

Dernier résultat : **36/36 OK**. Détail dans
[`docs/database/verification.md`](./verification.md).

```bash
npm run test:db
```

Points couverts :

- RLS activée sur les 25 tables et au moins une politique par table.
- Fonctions `SECURITY DEFINER` avec `search_path` figé.
- Isolation des profils, paniers, commandes, paiements, preuves et conversations.
- Refus d'escalade de rôle client.
- Catalogue public limité aux produits actifs ; brouillons admin uniquement.
- Réglages publics vs privés ; taux actifs sans `created_by`.
- Checkout : totaux, coupon, paiement, réservation de stock.
- Vérification admin : paiement `verified`, stock commité, preuve approuvée.
- Vues `my_orders` / `admin_orders` : pas de fuite de note interne.
- Refus des écritures directes sur les commandes.
- Storage : preuves privées, images publiques, upload admin.
- Annulation, expiration service_role, ajustement de stock admin.
- Audit lisible uniquement par l'admin.

## 8. Exploitation

- **Expiration des commandes impayées** : planifier
  `select public.expire_unpaid_orders();` avec `pg_cron` (service_role), par
  exemple toutes les 15 minutes.
- **Sauvegardes** : activer les backups Supabase et tester une restauration.
- **Rotation** : toute clé secrète partagée dans un chat doit être révoquée et
  régénérée depuis le Dashboard Supabase.
- **Data API** : seules les tables avec `GRANT` explicite sont exposées. Ne pas
  ajouter `private` à `[api].schemas`.
- **Audit** : vérifier périodiquement `audit_logs` pour les changements de rôle,
  de prix, de stock et de statut de paiement.

## 9. État du déploiement (2026-12-09)

- Migrations `00000000000000` → `20261209111000` appliquées sur le projet
  hébergé `jwymnqlihcjdxfjjthgk` (PostgreSQL 17.1), dans l'ordre.
- `supabase/seed.sql` appliqué (catégories/produits/variantes/stock, zones,
  règles de livraison, coupon `BIENVENUE10`, taux EUR/XOF, réglages publics).
- `types/database.ts` régénéré depuis le schéma hébergé.
- Vérifications SQL hébergées : 25 tables, RLS actif partout, aucune table sans
  politique, 4 buckets Storage présents, seed cohérent.
- Vérifications de privilèges hébergées : `anon` limité au `SELECT` public
  attendu (catalogue/réglages publics/zones/tarifs/taux/vues publiques) et
  **aucun** `EXECUTE` sur les RPC ; `authenticated` limité aux RPC métier et
  aux opérations protégées par RLS ; vues de commandes en `SELECT` uniquement.
- Smoke test PostgREST (clé publishable) : lecture publique OK
  (`categories`, `current_exchange_rates`) ; `orders` / `my_orders` /
  `admin_orders` / tables privées refusés ; `rpc/checkout` refusé à `anon`.

## 10. Limites connues

- Le harnais PGlite valide la logique SQL/RLS (36/36), mais ne remplace pas des
  tests bout en bout sur le projet hébergé avec de vrais JWT GoTrue (client,
  admin, service_role) et des uploads Storage réels.
- Les migrations `20261209110000_view_privileges.sql` et
  `20261209111000_revoke_anon_functions.sql` ont été ajoutées après audit
  hébergé pour supprimer les privilèges par défaut Supabase sur les vues/RPC.
- Le premier administrateur doit être promu manuellement (section 4).
