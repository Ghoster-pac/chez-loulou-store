#!/usr/bin/env node
/**
 * Bootstrap sécurisé du premier administrateur Chez LouLou.
 *
 * Prérequis :
 *   - le compte utilisateur existe déjà dans Supabase Auth ;
 *   - NEXT_PUBLIC_SUPABASE_URL et SUPABASE_SECRET_KEY sont définis (serveur) ;
 *   - la migration 20261209112000_first_admin.sql est appliquée.
 *
 * Usage :
 *   npm run bootstrap:admin -- admin@exemple.com
 *
 * Le script utilise la clé secrète : ne jamais l'exécuter côté navigateur ni
 * journaliser la clé. La fonction SQL refuse la promotion si un administrateur
 * existe déjà et vérifie que l'utilisateur ciblé existe.
 */

import { createClient } from "@supabase/supabase-js";

function readEnv(name) {
  const value = process.env[name];
  return typeof value === "string" ? value.trim() : "";
}

const supabaseUrl = readEnv("NEXT_PUBLIC_SUPABASE_URL");
const secretKey =
  readEnv("SUPABASE_SECRET_KEY") || readEnv("SUPABASE_SERVICE_ROLE_KEY");
const email = (process.argv[2] ?? readEnv("BOOTSTRAP_ADMIN_EMAIL")).trim().toLowerCase();

if (!supabaseUrl) {
  console.error("NEXT_PUBLIC_SUPABASE_URL manquant.");
  process.exit(1);
}

if (!secretKey) {
  console.error("SUPABASE_SECRET_KEY manquant (clé serveur uniquement).");
  process.exit(1);
}

if (!email) {
  console.error("Usage : npm run bootstrap:admin -- admin@exemple.com");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, secretKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const { data, error } = await supabase.rpc("bootstrap_first_admin", {
  p_email: email,
});

if (error) {
  console.error(`Échec du bootstrap : ${error.message}`);
  process.exit(1);
}

console.log("Administrateur initial configuré avec succès.");
console.log(`Profil : ${data}`);
console.log("Déconnectez-vous puis reconnectez-vous pour activer les droits admin.");
