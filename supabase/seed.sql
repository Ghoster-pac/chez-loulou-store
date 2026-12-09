-- ============================================================================
-- Chez LouLou — Données de démarrage (seed local / premier déploiement)
-- ============================================================================
-- Ce fichier est exécuté par `supabase db reset` (voir [db.seed]).
-- Il ne contient AUCUN secret : ni clé, ni mot de passe, ni token.
-- Les identifiants sont fixes pour rendre les tests reproductibles.
-- ============================================================================

begin;

-- ----------------------------------------------------------------------------
-- Réglages publics de la boutique
-- ----------------------------------------------------------------------------
insert into public.admin_settings (key, value, is_public, description)
values
  ('shop.name', to_jsonb('Chez LouLou'::text), true, 'Nom affiché de la boutique.'),
  ('shop.tagline', to_jsonb('L''élégance ivoirienne, pour chaque instant.'::text), true, 'Accroche de la page d''accueil.'),
  ('shop.contact_email', to_jsonb('bonjour@chez-loulou.ci'::text), true, 'Adresse e-mail de contact publique.'),
  ('shop.whatsapp', to_jsonb('+2250700000000'::text), true, 'Numéro WhatsApp de la boutique.'),
  ('shop.default_market', to_jsonb('CI'::text), true, 'Marché par défaut (CI ou INTL).'),
  ('shop.default_locale', to_jsonb('fr-CI'::text), true, 'Locale par défaut.'),
  ('shop.currency_reference', to_jsonb('XOF'::text), true, 'Devise de référence des montants stockés.'),
  ('shop.currency_display', to_jsonb('XOF'::text), true, 'Devise d''affichage par défaut.'),
  ('shop.free_shipping_threshold_xof', to_jsonb(50000), true, 'Seuil indicatif de livraison offerte (XOF).'),
  ('orders.payment_window_hours', to_jsonb(24), false, 'Délai de paiement avant expiration automatique.'),
  ('orders.min_order_xof', to_jsonb(1000), true, 'Montant minimum de commande (XOF).'),
  ('shipping.default_eta', to_jsonb('1 à 3 jours ouvrés'::text), true, 'Délai indicatif affiché au checkout.'),
  ('reviews.auto_publish', to_jsonb(false), false, 'Les avis passent-ils automatiquement en publié ?'),
  ('payments.instructions.orange_money', to_jsonb('Envoyez le montant exact au +225 07 00 00 00 00 (Orange Money), puis téléversez la capture de confirmation.'::text), true, 'Instructions Orange Money.'),
  ('payments.instructions.mtn_momo', to_jsonb('Envoyez le montant exact au +225 05 00 00 00 00 (MTN MoMo), puis téléversez la capture de confirmation.'::text), true, 'Instructions MTN MoMo.'),
  ('payments.instructions.wave', to_jsonb('Envoyez le montant exact au +225 01 00 00 00 00 (Wave), puis téléversez la capture de confirmation.'::text), true, 'Instructions Wave.'),
  ('payments.instructions.bank_transfer', to_jsonb('Virement bancaire : demandez les coordonnées à bonjour@chez-loulou.ci avant tout transfert.'::text), true, 'Instructions virement bancaire.')
on conflict (key) do update
set value = excluded.value,
    is_public = excluded.is_public,
    description = excluded.description;

-- ----------------------------------------------------------------------------
-- Taux de change : 1 EUR = 655,957 XOF (parité fixe historique)
-- ----------------------------------------------------------------------------
insert into public.exchange_rates (base_currency, quote_currency, rate, source, is_active)
select 'XOF', 'EUR', 655.957, 'peg-xof-eur', true
where not exists (
  select 1
    from public.exchange_rates
   where base_currency = 'XOF'
     and quote_currency = 'EUR'
     and is_active
);

-- ----------------------------------------------------------------------------
-- Catégories
-- ----------------------------------------------------------------------------
insert into public.categories (id, slug, name, description, accent_color, position, is_active)
values
  ('11111111-1111-1111-1111-111111111101', 'mode-femme', 'Mode femme', 'Prêt-à-porter, wax et pièces intemporelles.', '#E86B83', 10, true),
  ('11111111-1111-1111-1111-111111111102', 'beaute', 'Beauté', 'Soins naturels, parfums et rituels du quotidien.', '#8B5CF6', 20, true),
  ('11111111-1111-1111-1111-111111111103', 'maison', 'Maison', 'Décoration, senteurs et art de vivre.', '#254B43', 30, true),
  ('11111111-1111-1111-1111-111111111104', 'enfance', 'Enfance', 'Vêtements et accessoires pour les plus petits.', '#F4B942', 40, true),
  ('11111111-1111-1111-1111-111111111105', 'accessoires', 'Accessoires', 'Sacs, foulards et détails qui font la différence.', '#A43750', 50, true)
on conflict (id) do update
set slug = excluded.slug,
    name = excluded.name,
    description = excluded.description,
    accent_color = excluded.accent_color,
    position = excluded.position,
    is_active = excluded.is_active;

-- ----------------------------------------------------------------------------
-- Produits
-- ----------------------------------------------------------------------------
insert into public.products (
  id, category_id, slug, sku, name, description, details,
  base_price_xof, compare_at_price_xof, status, is_featured, badge
)
values
  (
    '22222222-2222-2222-2222-222222222201',
    '11111111-1111-1111-1111-111111111101',
    'ensemble-wax-elegance',
    'CL-MF-001',
    'Ensemble Wax Élégance',
    'Ensemble deux pièces en wax, coupe fluide et finitions soignées. Une pièce statement pour les grandes occasions.',
    '100 % coton wax. Lavage à froid, séchage à l''ombre. Confection locale à Abidjan.',
    24500, 29000, 'active', true, 'coup_de_coeur'
  ),
  (
    '22222222-2222-2222-2222-222222222202',
    '11111111-1111-1111-1111-111111111105',
    'sac-tisse-abidjan',
    'CL-AC-001',
    'Sac Tissé Abidjan',
    'Sac cabas tissé à la main, anses renforcées et doublure en coton. Chaque pièce est unique.',
    'Raphia naturel et coton. Dimensions : 38 × 32 × 12 cm. Nettoyage à sec.',
    18500, null, 'active', true, 'nouveau'
  ),
  (
    '22222222-2222-2222-2222-222222222203',
    '11111111-1111-1111-1111-111111111102',
    'beurre-karite-pur-100ml',
    'CL-BE-001',
    'Beurre de Karité Pur 100 ml',
    'Beurre de karité brut, non raffiné, pour nourrir la peau et les cheveux en profondeur.',
    'Ingrédient unique : beurre de karité (Butyrospermum parkii). Sans parfum ajouté.',
    6500, null, 'active', false, 'en_stock'
  ),
  (
    '22222222-2222-2222-2222-222222222204',
    '11111111-1111-1111-1111-111111111103',
    'bougie-parfumee-cacao',
    'CL-MA-001',
    'Bougie Parfumée Cacao',
    'Bougie coulée à la main, notes gourmandes de cacao et fève tonka. Environ 40 heures de diffusion.',
    'Cire végétale, mèche coton, contenant en verre réutilisable. 200 g.',
    12000, 14000, 'active', true, 'edition_abidjan'
  ),
  (
    '22222222-2222-2222-2222-222222222205',
    '11111111-1111-1111-1111-111111111104',
    'tshirt-enfant-coton-bio',
    'CL-EN-001',
    'T-shirt Enfant Coton Bio',
    'T-shirt tout doux en coton biologique, col rond et coupe confortable pour jouer toute la journée.',
    '100 % coton biologique certifié. Lavage en machine à 30 °C.',
    8500, null, 'active', false, 'nouveau'
  ),
  (
    '22222222-2222-2222-2222-222222222206',
    '11111111-1111-1111-1111-111111111105',
    'foulard-soie-terracotta',
    'CL-AC-002',
    'Foulard Soie Terracotta',
    'Foulard léger en soie, imprimé terracotta et vert profond. Se porte au cou, dans les cheveux ou sur le sac.',
    '100 % soie. Dimensions : 90 × 90 cm. Nettoyage à sec recommandé.',
    9900, null, 'active', false, 'coup_de_coeur'
  )
on conflict (id) do update
set category_id = excluded.category_id,
    slug = excluded.slug,
    sku = excluded.sku,
    name = excluded.name,
    description = excluded.description,
    details = excluded.details,
    base_price_xof = excluded.base_price_xof,
    compare_at_price_xof = excluded.compare_at_price_xof,
    status = excluded.status,
    is_featured = excluded.is_featured,
    badge = excluded.badge;

-- ----------------------------------------------------------------------------
-- Variantes
-- ----------------------------------------------------------------------------
insert into public.product_variants (
  id, product_id, sku, name, color_name, color_hex, size, price_xof, position, is_active
)
values
  ('33333333-3333-3333-3333-333333333301', '22222222-2222-2222-2222-222222222201', 'CL-MF-001-S', 'Standard', 'Wax multicolore', null, 'S', null, 10, true),
  ('33333333-3333-3333-3333-333333333302', '22222222-2222-2222-2222-222222222201', 'CL-MF-001-M', 'Standard', 'Wax multicolore', null, 'M', null, 20, true),
  ('33333333-3333-3333-3333-333333333303', '22222222-2222-2222-2222-222222222201', 'CL-MF-001-L', 'Standard', 'Wax multicolore', null, 'L', null, 30, true),
  ('33333333-3333-3333-3333-333333333304', '22222222-2222-2222-2222-222222222202', 'CL-AC-001-STD', 'Standard', 'Raphia naturel', null, null, null, 10, true),
  ('33333333-3333-3333-3333-333333333305', '22222222-2222-2222-2222-222222222203', 'CL-BE-001-100', '100 ml', null, null, '100 ml', null, 10, true),
  ('33333333-3333-3333-3333-333333333306', '22222222-2222-2222-2222-222222222204', 'CL-MA-001-200', '200 g', null, null, '200 g', null, 10, true),
  ('33333333-3333-3333-3333-333333333307', '22222222-2222-2222-2222-222222222205', 'CL-EN-001-4', 'Standard', 'Coton bio', null, '4 ans', null, 10, true),
  ('33333333-3333-3333-3333-333333333308', '22222222-2222-2222-2222-222222222205', 'CL-EN-001-6', 'Standard', 'Coton bio', null, '6 ans', null, 20, true),
  ('33333333-3333-3333-3333-333333333309', '22222222-2222-2222-2222-222222222205', 'CL-EN-001-8', 'Standard', 'Coton bio', null, '8 ans', null, 30, true),
  ('33333333-3333-3333-3333-333333333310', '22222222-2222-2222-2222-222222222206', 'CL-AC-002-STD', 'Standard', 'Terracotta', '#A43750', null, null, 10, true)
on conflict (id) do update
set product_id = excluded.product_id,
    sku = excluded.sku,
    name = excluded.name,
    color_name = excluded.color_name,
    color_hex = excluded.color_hex,
    size = excluded.size,
    price_xof = excluded.price_xof,
    position = excluded.position,
    is_active = excluded.is_active;

-- ----------------------------------------------------------------------------
-- Stock initial (journalisé via stock_movements, jamais écrit en direct)
-- ----------------------------------------------------------------------------
insert into public.stock_movements (
  variant_id, movement_type, on_hand_delta, reserved_delta, reason, reference_type
)
values
  ('33333333-3333-3333-3333-333333333301', 'purchase', 12, 0, 'Stock initial — Ensemble Wax S', 'import'),
  ('33333333-3333-3333-3333-333333333302', 'purchase', 15, 0, 'Stock initial — Ensemble Wax M', 'import'),
  ('33333333-3333-3333-3333-333333333303', 'purchase', 10, 0, 'Stock initial — Ensemble Wax L', 'import'),
  ('33333333-3333-3333-3333-333333333304', 'purchase', 20, 0, 'Stock initial — Sac Tissé', 'import'),
  ('33333333-3333-3333-3333-333333333305', 'purchase', 40, 0, 'Stock initial — Beurre de karité', 'import'),
  ('33333333-3333-3333-3333-333333333306', 'purchase', 25, 0, 'Stock initial — Bougie cacao', 'import'),
  ('33333333-3333-3333-3333-333333333307', 'purchase', 18, 0, 'Stock initial — T-shirt 4 ans', 'import'),
  ('33333333-3333-3333-3333-333333333308', 'purchase', 18, 0, 'Stock initial — T-shirt 6 ans', 'import'),
  ('33333333-3333-3333-3333-333333333309', 'purchase', 18, 0, 'Stock initial — T-shirt 8 ans', 'import'),
  ('33333333-3333-3333-3333-333333333310', 'purchase', 30, 0, 'Stock initial — Foulard soie', 'import');

-- ----------------------------------------------------------------------------
-- Zones et règles de livraison
-- ----------------------------------------------------------------------------
insert into public.delivery_zones (id, name, city, region, country_code, is_active, position)
values
  ('44444444-4444-4444-4444-444444444401', 'Cocody', 'Abidjan', 'Cocody', 'CI', true, 10),
  ('44444444-4444-4444-4444-444444444402', 'Plateau', 'Abidjan', 'Plateau', 'CI', true, 20),
  ('44444444-4444-4444-4444-444444444403', 'Yopougon', 'Abidjan', 'Yopougon', 'CI', true, 30),
  ('44444444-4444-4444-4444-444444444404', 'Marcory', 'Abidjan', 'Marcory', 'CI', true, 40),
  ('44444444-4444-4444-4444-444444444405', 'Villes secondaires', 'Autres villes', null, 'CI', true, 50)
on conflict (id) do update
set name = excluded.name,
    city = excluded.city,
    region = excluded.region,
    country_code = excluded.country_code,
    is_active = excluded.is_active,
    position = excluded.position;

insert into public.shipping_rules (
  id, zone_id, name, min_order_xof, max_order_xof, fee_xof,
  free_shipping_threshold_xof, eta_min_days, eta_max_days, is_active
)
values
  ('55555555-5555-5555-5555-555555555501', '44444444-4444-4444-4444-444444444401', 'Cocody — standard', 0, 49999, 1500, 50000, 1, 2, true),
  ('55555555-5555-5555-5555-555555555502', '44444444-4444-4444-4444-444444444401', 'Cocody — offerte', 50000, null, 0, 50000, 1, 2, true),
  ('55555555-5555-5555-5555-555555555503', '44444444-4444-4444-4444-444444444402', 'Plateau — standard', 0, 49999, 1500, 50000, 1, 2, true),
  ('55555555-5555-5555-5555-555555555504', '44444444-4444-4444-4444-444444444402', 'Plateau — offerte', 50000, null, 0, 50000, 1, 2, true),
  ('55555555-5555-5555-5555-555555555505', '44444444-4444-4444-4444-444444444403', 'Yopougon — standard', 0, 49999, 2000, 50000, 1, 3, true),
  ('55555555-5555-5555-5555-555555555506', '44444444-4444-4444-4444-444444444403', 'Yopougon — offerte', 50000, null, 0, 50000, 1, 3, true),
  ('55555555-5555-5555-5555-555555555507', '44444444-4444-4444-4444-444444444404', 'Marcory — standard', 0, 49999, 1500, 50000, 1, 2, true),
  ('55555555-5555-5555-5555-555555555508', '44444444-4444-4444-4444-444444444404', 'Marcory — offerte', 50000, null, 0, 50000, 1, 2, true),
  ('55555555-5555-5555-5555-555555555509', '44444444-4444-4444-4444-444444444405', 'National — standard', 0, 99999, 3500, 100000, 2, 4, true),
  ('55555555-5555-5555-5555-555555555510', '44444444-4444-4444-4444-444444444405', 'National — offerte', 100000, null, 0, 100000, 2, 4, true)
on conflict (id) do update
set zone_id = excluded.zone_id,
    name = excluded.name,
    min_order_xof = excluded.min_order_xof,
    max_order_xof = excluded.max_order_xof,
    fee_xof = excluded.fee_xof,
    free_shipping_threshold_xof = excluded.free_shipping_threshold_xof,
    eta_min_days = excluded.eta_min_days,
    eta_max_days = excluded.eta_max_days,
    is_active = excluded.is_active;

-- ----------------------------------------------------------------------------
-- Coupon de bienvenue (jamais listé publiquement, validé via RPC)
-- ----------------------------------------------------------------------------
insert into public.coupons (
  id, code, description, discount_type, discount_value, min_order_xof,
  max_discount_xof, per_user_limit, is_active
)
values (
  '66666666-6666-6666-6666-666666666601',
  'BIENVENUE10',
  '10 % de remise sur votre première commande.',
  'percentage',
  10,
  15000,
  5000,
  1,
  true
)
on conflict (id) do update
set code = excluded.code,
    description = excluded.description,
    discount_type = excluded.discount_type,
    discount_value = excluded.discount_value,
    min_order_xof = excluded.min_order_xof,
    max_discount_xof = excluded.max_discount_xof,
    per_user_limit = excluded.per_user_limit,
    is_active = excluded.is_active;

commit;
