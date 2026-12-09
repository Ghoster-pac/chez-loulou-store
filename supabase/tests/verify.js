const assert = require("node:assert/strict");
const { createDb } = require("./setup");

const A = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const B = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const ADMIN = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";

const CAT_MODE = "11111111-1111-1111-1111-111111111101";
const PRODUCT_WAX = "22222222-2222-2222-2222-222222222201";
const PRODUCT_BAG = "22222222-2222-2222-2222-222222222202";
const PRODUCT_KARITE = "22222222-2222-2222-2222-222222222203";
const VARIANT_WAX_M = "33333333-3333-3333-3333-333333333302";
const VARIANT_BAG = "33333333-3333-3333-3333-333333333304";
const VARIANT_KARITE = "33333333-3333-3333-3333-333333333305";
const ZONE_COCODY = "44444444-4444-4444-4444-444444444401";
const COUPON = "BIENVENUE10";

const results = [];

async function test(name, fn) {
  try {
    await fn();
    results.push({ name, ok: true });
    console.log(`PASS  ${name}`);
  } catch (error) {
    results.push({ name, ok: false, error: error.message });
    console.log(`FAIL  ${name}`);
    console.log(`      ${error.message}`);
  }
}

async function setActor(db, role, uid) {
  await db.exec("reset role");
  await db.query("select set_config('request.jwt.claim.sub', $1, false)", [uid ?? ""]);
  if (role) {
    await db.exec(`set role ${role}`);
  }
}

async function asPostgres(db) {
  await setActor(db, null, "");
}

async function expectFailure(label, fn) {
  try {
    await fn();
  } catch (error) {
    return error;
  }
  throw new Error(`${label}: une erreur était attendue, aucune ne s'est produite`);
}

function num(value) {
  return typeof value === "bigint" ? Number(value) : Number(value);
}

async function main() {
  const db = await createDb({ quiet: true });

  // ---------------------------------------------------------------------------
  // 1. Inventaire structurel
  // ---------------------------------------------------------------------------
  await test("RLS activée sur toutes les tables public", async () => {
    const rows = (
      await db.query(`
        select c.relname, c.relrowsecurity
          from pg_class c
          join pg_namespace n on n.oid = c.relnamespace
         where n.nspname = 'public' and c.relkind = 'r'
         order by c.relname
      `)
    ).rows;
    assert.equal(rows.length, 25);
    assert.deepEqual(
      rows.filter((r) => !r.relrowsecurity).map((r) => r.relname),
      [],
    );
  });

  await test("Chaque table public possède au moins une politique", async () => {
    const rows = (
      await db.query(`
        select c.relname, count(p.policyname)::int as policies
          from pg_class c
          join pg_namespace n on n.oid = c.relnamespace
          left join pg_policies p
            on p.schemaname = n.nspname and p.tablename = c.relname
         where n.nspname = 'public' and c.relkind = 'r'
         group by c.relname
         order by c.relname
      `)
    ).rows;
    assert.deepEqual(
      rows.filter((r) => r.policies === 0).map((r) => r.relname),
      [],
    );
  });

  await test("Fonctions SECURITY DEFINER avec search_path figé", async () => {
    const rows = (
      await db.query(`
        select n.nspname, p.proname, p.proconfig
          from pg_proc p
          join pg_namespace n on n.oid = p.pronamespace
         where n.nspname in ('public', 'private')
           and p.prosecdef
         order by n.nspname, p.proname
      `)
    ).rows;
    const unsafe = rows.filter(
      (r) => !Array.isArray(r.proconfig) || !r.proconfig.some((c) => c.startsWith("search_path=")),
    );
    assert.deepEqual(unsafe.map((r) => `${r.nspname}.${r.proname}`), []);
  });

  // ---------------------------------------------------------------------------
  // 2. Données de test
  // ---------------------------------------------------------------------------
  await asPostgres(db);
  await db.query(
    `insert into auth.users (id, email, raw_user_meta_data)
     values ($1, $2, $3::jsonb), ($4, $5, $6::jsonb), ($7, $8, $9::jsonb)`,
    [
      A,
      "alice@example.com",
      JSON.stringify({ full_name: "Alice" }),
      B,
      "bob@example.com",
      JSON.stringify({ full_name: "Bob" }),
      ADMIN,
      "admin@example.com",
      JSON.stringify({ full_name: "Admin" }),
    ],
  );
  await db.query("update public.profiles set role = 'admin' where id = $1", [ADMIN]);
  await db.query(
    `insert into public.products (category_id, slug, sku, name, base_price_xof, status)
     values ($1, 'brouillon-test', 'CL-DRAFT-001', 'Brouillon de test', 1000, 'draft')`,
    [CAT_MODE],
  );

  await test("Profils créés automatiquement par le trigger auth", async () => {
    const rows = (await db.query("select count(*)::int as n from public.profiles")).rows;
    assert.equal(rows[0].n, 3);
  });

  // ---------------------------------------------------------------------------
  // 3. Isolation des profils et escalade de rôle
  // ---------------------------------------------------------------------------
  await test("Un client ne voit que son propre profil", async () => {
    await setActor(db, "authenticated", A);
    const rows = (await db.query("select id from public.profiles")).rows;
    assert.equal(rows.length, 1);
    assert.equal(rows[0].id, A);
  });

  await test("L'admin voit tous les profils", async () => {
    await setActor(db, "authenticated", ADMIN);
    const rows = (await db.query("select id from public.profiles")).rows;
    assert.equal(rows.length, 3);
  });

  await test("Un client ne peut pas s'auto-promouvoir admin", async () => {
    await setActor(db, "authenticated", A);
    const error = await expectFailure("escalade de rôle", () =>
      db.query("update public.profiles set role = 'admin' where id = $1", [A]),
    );
    assert.ok(["42501", "23514"].includes(error.code), `code inattendu: ${error.code}`);
  });

  await test("anon ne peut pas lire les profils", async () => {
    await setActor(db, "anon", null);
    const error = await expectFailure("profiles anon", () =>
      db.query("select * from public.profiles"),
    );
    assert.equal(error.code, "42501");
  });

  // ---------------------------------------------------------------------------
  // 4. Catalogue public / brouillons
  // ---------------------------------------------------------------------------
  await test("anon lit uniquement les produits actifs", async () => {
    await setActor(db, "anon", null);
    const rows = (await db.query("select id from public.products order by id")).rows;
    assert.equal(rows.length, 6);
    assert.ok(!rows.some((r) => r.id === "22222222-2222-2222-2222-222222229999"));
  });

  await test("admin lit aussi les brouillons", async () => {
    await setActor(db, "authenticated", ADMIN);
    const rows = (await db.query("select id from public.products")).rows;
    assert.equal(rows.length, 7);
  });

  await test("Réglages publics visibles, réglages privés masqués", async () => {
    await setActor(db, "anon", null);
    const pub = (
      await db.query("select key from public.admin_settings where key = 'shop.name'")
    ).rows;
    const priv = (
      await db.query(
        "select key from public.admin_settings where key = 'orders.payment_window_hours'",
      )
    ).rows;
    assert.equal(pub.length, 1);
    assert.equal(priv.length, 0);
  });

  await test("Taux de change actif lisible sans created_by", async () => {
    await setActor(db, "anon", null);
    const rate = (
      await db.query(
        "select rate from public.current_exchange_rates where quote_currency = 'EUR'",
      )
    ).rows;
    assert.equal(num(rate[0].rate), 655.957);

    const error = await expectFailure("created_by anon", () =>
      db.query("select created_by from public.exchange_rates"),
    );
    assert.equal(error.code, "42501");
  });

  // ---------------------------------------------------------------------------
  // 5. Panier, coupon, checkout
  // ---------------------------------------------------------------------------
  let addressA;
  let cartA;

  await test("Création d'adresse et de panier par le client", async () => {
    await setActor(db, "authenticated", A);
    addressA = (
      await db.query(
        `insert into public.addresses
           (user_id, label, recipient_name, phone, line1, city, country_code, is_default)
         values ($1, 'Domicile', 'Alice', '+2250700000000', 'Rue des Jardins', 'Abidjan', 'CI', true)
         returning id`,
        [A],
      )
    ).rows[0].id;

    cartA = (
      await db.query("insert into public.carts (user_id) values ($1) returning id", [A])
    ).rows[0].id;

    const item = (
      await db.query(
        `insert into public.cart_items (cart_id, variant_id, quantity)
         values ($1, $2, 2)
         returning unit_price_xof, quantity`,
        [cartA, VARIANT_WAX_M],
      )
    ).rows[0];
    assert.equal(num(item.unit_price_xof), 24500);
    assert.equal(item.quantity, 2);
  });

  await test("Un client ne peut pas écrire dans le panier d'un autre", async () => {
    await setActor(db, "authenticated", B);
    const error = await expectFailure("panier d'autrui", () =>
      db.query(
        `insert into public.cart_items (cart_id, variant_id, quantity)
         values ($1, $2, 1)`,
        [cartA, VARIANT_BAG],
      ),
    );
    assert.equal(error.code, "42501");
  });

  await test("Validation du coupon via RPC", async () => {
    await setActor(db, "authenticated", A);
    const result = (
      await db.query("select public.validate_coupon($1, $2) as result", [COUPON, 20000])
    ).rows[0].result;
    assert.equal(result.valid, true);
    assert.equal(num(result.discount_xof), 2000);
    assert.equal(result.code, COUPON);

    const invalid = (
      await db.query("select public.validate_coupon('INCONNU', 20000) as result")
    ).rows[0].result;
    assert.equal(invalid.valid, false);
  });

  await test("anon ne peut pas appeler les RPC métier", async () => {
    await setActor(db, "anon", null);
    const error = await expectFailure("validate_coupon anon", () =>
      db.query("select public.validate_coupon($1, $2)", [COUPON, 20000]),
    );
    assert.equal(error.code, "42501");
  });

  let orderA;
  let paymentA;

  await test("checkout : totaux, coupon et réservation de stock", async () => {
    await setActor(db, "authenticated", A);
    const row = (
      await db.query(
        `select * from public.checkout(
           p_address_id => $1,
           p_fulfillment_type => $2::public.fulfillment_type,
           p_delivery_zone_id => $3,
           p_coupon_code => $4,
           p_payment_method => $5::public.payment_method,
           p_currency => $6::public.currency_code,
           p_customer_note => $7
         )`,
        [addressA, "delivery", ZONE_COCODY, COUPON, "orange_money", "XOF", "Merci !"],
      )
    ).rows[0];

    orderA = row.order_id;
    assert.equal(num(row.total_xof), 45600);

    const order = (
      await db.query("select * from public.my_orders where id = $1", [orderA])
    ).rows[0];
    assert.equal(num(order.subtotal_xof), 49000);
    assert.equal(num(order.discount_xof), 4900);
    assert.equal(num(order.shipping_xof), 1500);
    assert.equal(num(order.total_xof), 45600);
    assert.equal(num(order.total_display), 45600);
    assert.equal(order.coupon_code, COUPON);
    assert.equal(order.status, "pending");
    assert.equal(order.payment_status, "pending");
    assert.equal("internal_note" in order, false);
    assert.equal("stock_committed_at" in order, false);
    assert.equal("stock_released_at" in order, false);

    const items = (
      await db.query("select * from public.order_items where order_id = $1", [orderA])
    ).rows;
    assert.equal(items.length, 1);
    assert.equal(num(items[0].unit_price_xof), 24500);
    assert.equal(items[0].quantity, 2);
    assert.equal(num(items[0].line_total_xof), 49000);
    assert.equal(items[0].product_name, "Ensemble Wax Élégance");

    await asPostgres(db);
    const inv = (
      await db.query(
        "select quantity_on_hand, quantity_reserved from public.inventory where variant_id = $1",
        [VARIANT_WAX_M],
      )
    ).rows[0];
    assert.equal(inv.quantity_on_hand, 15);
    assert.equal(inv.quantity_reserved, 2);
  });

  await test("Le checkout crée un paiement manuel du bon montant", async () => {
    await setActor(db, "authenticated", A);
    const rows = (
      await db.query("select * from public.payments where order_id = $1", [orderA])
    ).rows;
    assert.equal(rows.length, 1);
    paymentA = rows[0].id;
    assert.equal(num(rows[0].amount_xof), 45600);
    assert.equal(rows[0].status, "pending");
    assert.equal(rows[0].method, "orange_money");
  });

  // ---------------------------------------------------------------------------
  // 6. Justificatifs et vérification admin
  // ---------------------------------------------------------------------------
  await test("Le justificatif est confiné au dossier du client", async () => {
    await setActor(db, "authenticated", A);
    await db.query(
      `insert into public.payment_proofs
         (payment_id, storage_path, file_name, mime_type, size_bytes)
       values ($1, $2, 'preuve.jpg', 'image/jpeg', 12345)`,
      [paymentA, `${A}/${paymentA}/preuve.jpg`],
    );

    const payment = (
      await db.query("select status from public.payments where id = $1", [paymentA])
    ).rows[0];
    assert.equal(payment.status, "proof_submitted");

    const error = await expectFailure("chemin hors dossier", () =>
      db.query(
        `insert into public.payment_proofs
           (payment_id, storage_path, file_name, mime_type, size_bytes)
         values ($1, $2, 'pirate.jpg', 'image/jpeg', 12345)`,
        [paymentA, `${B}/${paymentA}/pirate.jpg`],
      ),
    );
    assert.equal(error.code, "42501");
  });

  await test("Un autre client ne peut pas déposer de preuve sur ce paiement", async () => {
    await setActor(db, "authenticated", B);
    const error = await expectFailure("preuve d'autrui", () =>
      db.query(
        `insert into public.payment_proofs
           (payment_id, storage_path, file_name, mime_type, size_bytes)
         values ($1, $2, 'bob.jpg', 'image/jpeg', 12345)`,
        [paymentA, `${B}/${paymentA}/bob.jpg`],
      ),
    );
    assert.equal(error.code, "23503");
  });

  await test("L'admin valide le paiement et commit le stock", async () => {
    await setActor(db, "authenticated", ADMIN);
    await db.query("select public.admin_review_payment($1, true)", [paymentA]);

    await asPostgres(db);
    const order = (
      await db.query("select payment_status, stock_committed_at from public.orders where id = $1", [
        orderA,
      ])
    ).rows[0];
    assert.equal(order.payment_status, "verified");
    assert.ok(order.stock_committed_at);

    const inv = (
      await db.query(
        "select quantity_on_hand, quantity_reserved from public.inventory where variant_id = $1",
        [VARIANT_WAX_M],
      )
    ).rows[0];
    assert.equal(inv.quantity_on_hand, 13);
    assert.equal(inv.quantity_reserved, 0);

    const sale = (
      await db.query(
        `select on_hand_delta, reserved_delta from public.stock_movements
          where reference_id = $1 and movement_type = 'sale'`,
        [orderA],
      )
    ).rows;
    assert.equal(sale.length, 1);
    assert.equal(sale[0].on_hand_delta, -2);
    assert.equal(sale[0].reserved_delta, -2);

    const proof = (
      await db.query("select status from public.payment_proofs where payment_id = $1", [
        paymentA,
      ])
    ).rows[0];
    assert.equal(proof.status, "approved");
  });

  await test("Un client ne peut pas lire la table orders brute", async () => {
    await setActor(db, "authenticated", A);
    const error = await expectFailure("select orders brut", () =>
      db.query("select * from public.orders"),
    );
    assert.equal(error.code, "42501");

    const rows = (await db.query("select id from public.my_orders")).rows;
    assert.ok(rows.length >= 1);
    assert.ok(!("internal_note" in rows[0]));
  });

  await test("Un autre client ne voit ni commande, ni paiement, ni preuve", async () => {
    await setActor(db, "authenticated", B);
    const orders = (await db.query("select id from public.my_orders where id = $1", [orderA])).rows;
    const payments = (
      await db.query("select id from public.payments where id = $1", [paymentA])
    ).rows;
    const proofs = (
      await db.query("select id from public.payment_proofs where payment_id = $1", [paymentA])
    ).rows;
    assert.equal(orders.length, 0);
    assert.equal(payments.length, 0);
    assert.equal(proofs.length, 0);

    await setActor(db, "authenticated", ADMIN);
    const adminOrders = (await db.query("select id from public.admin_orders where id = $1", [orderA]))
      .rows;
    assert.equal(adminOrders.length, 1);
  });

  // ---------------------------------------------------------------------------
  // 7. Écritures directes interdites
  // ---------------------------------------------------------------------------
  await test("Un client ne peut pas insérer une commande en direct", async () => {
    await setActor(db, "authenticated", A);
    const error = await expectFailure("insert orders direct", () =>
      db.query(
        `insert into public.orders (user_id, subtotal_xof) values ($1, 1000)`,
        [A],
      ),
    );
    assert.equal(error.code, "42501");
  });

  await test("Un client ne peut pas changer le statut d'une commande", async () => {
    await setActor(db, "authenticated", A);
    const error = await expectFailure("update orders direct", () =>
      db.query(
        "update public.orders set status = 'cancelled' where id = $1 returning id",
        [orderA],
      ),
    );
    assert.equal(error.code, "42501");

    await asPostgres(db);
    const status = (
      await db.query("select status from public.orders where id = $1", [orderA])
    ).rows[0].status;
    assert.equal(status, "pending");
  });

  await test("Note interne admin invisible du client", async () => {
    await setActor(db, "authenticated", ADMIN);
    await db.query("select public.admin_set_order_note($1, $2)", [
      orderA,
      "Client VIP — appeler avant livraison.",
    ]);

    await setActor(db, "authenticated", A);
    const mine = (await db.query("select * from public.my_orders where id = $1", [orderA])).rows[0];
    assert.equal("internal_note" in mine, false);

    await setActor(db, "authenticated", ADMIN);
    const adminRow = (
      await db.query("select internal_note from public.admin_orders where id = $1", [orderA])
    ).rows[0];
    assert.equal(adminRow.internal_note, "Client VIP — appeler avant livraison.");
  });

  await test("anon ne lit ni commandes ni paiements", async () => {
    await setActor(db, "anon", null);
    for (const table of ["orders", "payments", "payment_proofs", "audit_logs"]) {
      const error = await expectFailure(`${table} anon`, () =>
        db.query(`select * from public.${table}`),
      );
      assert.equal(error.code, "42501");
    }
  });

  // ---------------------------------------------------------------------------
  // 8. Avis et vue publique
  // ---------------------------------------------------------------------------
  await test("Avis client : pending, puis publié par l'admin sans user_id", async () => {
    await setActor(db, "authenticated", A);
    const reviewId = (
      await db.query(
        `insert into public.reviews (product_id, user_id, rating, title, body)
         values ($1, $2, 5, 'Superbe', 'Très belle pièce.')
         returning id, status, is_verified_purchase`,
        [PRODUCT_WAX, A],
      )
    ).rows[0];
    assert.equal(reviewId.status, "pending");
    assert.equal(reviewId.is_verified_purchase, false);

    await setActor(db, "anon", null);
    let publicRows = (await db.query("select id from public.reviews_public")).rows;
    assert.equal(publicRows.length, 0);

    await setActor(db, "authenticated", ADMIN);
    await db.query("update public.reviews set status = 'approved' where id = $1", [
      reviewId.id,
    ]);

    await setActor(db, "anon", null);
    publicRows = (await db.query("select * from public.reviews_public")).rows;
    assert.equal(publicRows.length, 1);
    assert.equal(publicRows[0].rating, 5);
    assert.equal("user_id" in publicRows[0], false);

    await asPostgres(db);
    const product = (
      await db.query(
        "select rating_average, review_count from public.products where id = $1",
        [PRODUCT_WAX],
      )
    ).rows[0];
    assert.equal(num(product.rating_average), 5);
    assert.equal(product.review_count, 1);
  });

  // ---------------------------------------------------------------------------
  // 9. Storage
  // ---------------------------------------------------------------------------
  await test("Storage : preuves privées, images produits publiques", async () => {
    await setActor(db, "authenticated", A);
    await db.query(
      `insert into storage.objects (bucket_id, name) values ('payment-proofs', $1)`,
      [`${A}/${paymentA}/preuve.jpg`],
    );

    await setActor(db, "authenticated", B);
    let visible = (
      await db.query("select id from storage.objects where bucket_id = 'payment-proofs'")
    ).rows;
    assert.equal(visible.length, 0);
    const error = await expectFailure("upload preuve autrui", () =>
      db.query(
        `insert into storage.objects (bucket_id, name) values ('payment-proofs', $1)`,
        [`${A}/divers/pirate.jpg`],
      ),
    );
    assert.equal(error.code, "42501");

    await setActor(db, "anon", null);
    visible = (
      await db.query("select id from storage.objects where bucket_id = 'payment-proofs'")
    ).rows;
    assert.equal(visible.length, 0);
    const denied = await expectFailure("upload produit anon", () =>
      db.query(
        `insert into storage.objects (bucket_id, name) values ('product-images', 'x.jpg')`,
      ),
    );
    assert.equal(denied.code, "42501");

    await setActor(db, "authenticated", ADMIN);
    visible = (
      await db.query("select id from storage.objects where bucket_id = 'payment-proofs'")
    ).rows;
    assert.equal(visible.length, 1);
    await db.query(
      `insert into storage.objects (bucket_id, name) values ('product-images', 'wax.jpg')`,
    );

    await setActor(db, "anon", null);
    visible = (
      await db.query("select id from storage.objects where bucket_id = 'product-images'")
    ).rows;
    assert.equal(visible.length, 1);
  });

  // ---------------------------------------------------------------------------
  // 10. Annulation, expiration, ajustement de stock
  // ---------------------------------------------------------------------------
  await test("Annulation client : libère la réservation", async () => {
    await setActor(db, "authenticated", A);
    const cart = (
      await db.query("select id from public.carts where user_id = $1 and status = 'active'", [A])
    ).rows[0].id;
    await db.query(
      `insert into public.cart_items (cart_id, variant_id, quantity) values ($1, $2, 1)`,
      [cart, VARIANT_BAG],
    );
    const order = (
      await db.query(
        `select * from public.checkout(
           p_fulfillment_type => $1::public.fulfillment_type,
           p_currency => $2::public.currency_code
         )`,
        ["pickup", "XOF"],
      )
    ).rows[0];

    await asPostgres(db);
    let inv = (
      await db.query(
        "select quantity_on_hand, quantity_reserved from public.inventory where variant_id = $1",
        [VARIANT_BAG],
      )
    ).rows[0];
    assert.equal(inv.quantity_reserved, 1);

    await setActor(db, "authenticated", A);
    await db.query("select public.cancel_my_order($1, 'Test annulation')", [order.order_id]);

    await asPostgres(db);
    const cancelled = (
      await db.query("select status, stock_released_at from public.orders where id = $1", [
        order.order_id,
      ])
    ).rows[0];
    assert.equal(cancelled.status, "cancelled");
    assert.ok(cancelled.stock_released_at);
    inv = (
      await db.query(
        "select quantity_on_hand, quantity_reserved from public.inventory where variant_id = $1",
        [VARIANT_BAG],
      )
    ).rows[0];
    assert.equal(inv.quantity_on_hand, 20);
    assert.equal(inv.quantity_reserved, 0);
  });

  await test("Expiration service_role : annule et libère le stock", async () => {
    await setActor(db, "authenticated", A);
    const cart = (
      await db.query("select id from public.carts where user_id = $1 and status = 'active'", [A])
    ).rows[0].id;
    await db.query(
      `insert into public.cart_items (cart_id, variant_id, quantity) values ($1, $2, 2)`,
      [cart, VARIANT_KARITE],
    );
    const order = (
      await db.query(
        `select * from public.checkout(
           p_fulfillment_type => $1::public.fulfillment_type,
           p_currency => $2::public.currency_code
         )`,
        ["pickup", "XOF"],
      )
    ).rows[0];

    await asPostgres(db);
    await db.query(
      "update public.orders set payment_due_at = now() - interval '1 hour' where id = $1",
      [order.order_id],
    );

    await setActor(db, "service_role", null);
    const expired = (await db.query("select public.expire_unpaid_orders() as n")).rows[0].n;
    assert.ok(Number(expired) >= 1);

    await asPostgres(db);
    const cancelled = (
      await db.query("select status from public.orders where id = $1", [order.order_id])
    ).rows[0];
    assert.equal(cancelled.status, "cancelled");
    const inv = (
      await db.query(
        "select quantity_on_hand, quantity_reserved from public.inventory where variant_id = $1",
        [VARIANT_KARITE],
      )
    ).rows[0];
    assert.equal(inv.quantity_on_hand, 40);
    assert.equal(inv.quantity_reserved, 0);
  });

  await test("Ajustement de stock réservé à l'admin", async () => {
    await setActor(db, "authenticated", A);
    const denied = await expectFailure("ajustement client", () =>
      db.query("select public.admin_adjust_stock($1, 5, 0, 'test')", [VARIANT_KARITE]),
    );
    assert.equal(denied.code, "42501");

    await setActor(db, "authenticated", ADMIN);
    await db.query("select public.admin_adjust_stock($1, 5, 0, 'test admin')", [
      VARIANT_KARITE,
    ]);

    await asPostgres(db);
    const inv = (
      await db.query(
        "select quantity_on_hand from public.inventory where variant_id = $1",
        [VARIANT_KARITE],
      )
    ).rows[0];
    assert.equal(inv.quantity_on_hand, 45);
  });

  // ---------------------------------------------------------------------------
  // 11. Audit et vues
  // ---------------------------------------------------------------------------
  await test("Journal d'audit lisible par l'admin uniquement", async () => {
    await setActor(db, "authenticated", ADMIN);
    const adminRows = (await db.query("select id from public.audit_logs limit 5")).rows;
    assert.ok(adminRows.length > 0);

    await setActor(db, "authenticated", A);
    const clientRows = (await db.query("select id from public.audit_logs")).rows;
    assert.equal(clientRows.length, 0);
  });

  await test("Vue de disponibilité publique sans quantités exactes", async () => {
    await setActor(db, "anon", null);
    const rows = (
      await db.query("select * from public.product_availability where variant_id = $1", [
        VARIANT_WAX_M,
      ])
    ).rows;
    assert.equal(rows.length, 1);
    assert.equal(rows[0].is_available, true);
    assert.equal(rows[0].stock_level, "in_stock");
    assert.equal("quantity_on_hand" in rows[0], false);
    assert.equal("quantity_reserved" in rows[0], false);
  });

  await test("L'admin voit toutes les commandes", async () => {
    await setActor(db, "authenticated", ADMIN);
    const rows = (await db.query("select id from public.admin_orders")).rows;
    assert.ok(rows.length >= 3);
  });

  await test("Privilèges anon minimaux", async () => {
    await asPostgres(db);
    const rows = (
      await db.query(`
        select table_name
          from information_schema.role_table_grants
         where grantee = 'anon' and table_schema = 'public'
         order by table_name
      `)
    ).rows.map((r) => r.table_name);
    assert.ok(rows.includes("products"));
    assert.ok(!rows.includes("orders"));
    assert.ok(!rows.includes("payments"));
    assert.ok(!rows.includes("profiles"));
    assert.ok(!rows.includes("payment_proofs"));
    assert.ok(!rows.includes("audit_logs"));
  });

  // ---------------------------------------------------------------------------
  // 12. Bootstrap du premier administrateur
  // ---------------------------------------------------------------------------
  await test("Bootstrap admin réservé au service_role", async () => {
    await asPostgres(db);
    const privileges = (
      await db.query(`
        select
          has_function_privilege('anon', 'public.bootstrap_first_admin(text)', 'EXECUTE') as anon,
          has_function_privilege('authenticated', 'public.bootstrap_first_admin(text)', 'EXECUTE') as authenticated,
          has_function_privilege('service_role', 'public.bootstrap_first_admin(text)', 'EXECUTE') as service_role
      `)
    ).rows[0];

    assert.equal(privileges.anon, false);
    assert.equal(privileges.authenticated, false);
    assert.equal(privileges.service_role, true);

    await setActor(db, "authenticated", A);
    const denied = await expectFailure("bootstrap client", () =>
      db.query("select public.bootstrap_first_admin('alice@example.com')"),
    );
    assert.equal(denied.code, "42501");
  });

  await test("Bootstrap admin unique, idempotence refusée et utilisateur vérifié", async () => {
    await setActor(db, "service_role", null);
    const alreadyAdmin = await expectFailure("bootstrap avec admin existant", () =>
      db.query("select public.bootstrap_first_admin('alice@example.com')"),
    );
    assert.equal(alreadyAdmin.code, "42501");

    // On retire temporairement l'admin de test pour vérifier la promotion.
    await asPostgres(db);
    await db.query("update public.profiles set role = 'customer' where id = $1", [ADMIN]);

    await setActor(db, "service_role", null);
    const invalidEmail = await expectFailure("bootstrap e-mail invalide", () =>
      db.query("select public.bootstrap_first_admin('pas-un-email')"),
    );
    assert.equal(invalidEmail.code, "22023");

    const unknownUser = await expectFailure("bootstrap utilisateur inconnu", () =>
      db.query("select public.bootstrap_first_admin('inconnu@example.com')"),
    );
    assert.equal(unknownUser.code, "P0002");

    await db.query("select public.bootstrap_first_admin('alice@example.com')");

    await asPostgres(db);
    const promoted = (
      await db.query("select role, is_active from public.profiles where id = $1", [A])
    ).rows[0];
    assert.equal(promoted.role, "admin");
    assert.equal(promoted.is_active, true);

    const adminCount = (
      await db.query("select count(*)::int as n from public.profiles where role = 'admin'")
    ).rows[0].n;
    assert.equal(adminCount, 1);

    const second = await expectFailure("second bootstrap", async () => {
      await setActor(db, "service_role", null);
      return db.query("select public.bootstrap_first_admin('bob@example.com')");
    });
    assert.equal(second.code, "42501");

    // Restaure l'état attendu par les tests précédents.
    await asPostgres(db);
    await db.query("update public.profiles set role = 'customer' where id = $1", [A]);
    await db.query("update public.profiles set role = 'admin' where id = $1", [ADMIN]);
  });

  // ---------------------------------------------------------------------------
  // Résumé
  // ---------------------------------------------------------------------------
  await asPostgres(db);
  const failed = results.filter((r) => !r.ok);
  console.log("\n============================================================");
  console.log(`Résultats : ${results.length - failed.length}/${results.length} tests OK`);
  if (failed.length) {
    console.log("Échecs :");
    for (const f of failed) console.log(` - ${f.name}: ${f.error}`);
  }
  console.log("============================================================");

  await db.close();
  process.exitCode = failed.length ? 1 : 0;
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
