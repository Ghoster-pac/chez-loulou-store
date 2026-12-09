/**
 * Maps Supabase/Auth and database error codes to safe, non-enumerating French
 * messages. Raw provider messages are never rendered to the user.
 */

export interface SupabaseErrorLike {
  message?: string;
  code?: string;
  status?: number;
}

const AUTH_ERROR_MESSAGES: Record<string, string> = {
  invalid_credentials: "E-mail ou mot de passe incorrect.",
  email_not_confirmed: "Confirmez votre adresse e-mail avant de vous connecter.",
  user_already_exists: "Un compte existe déjà avec cette adresse e-mail.",
  email_exists: "Un compte existe déjà avec cette adresse e-mail.",
  weak_password: "Le mot de passe est trop faible. Utilisez au moins 8 caractères avec une lettre et un chiffre.",
  over_email_send_rate_limit: "Trop d'e-mails envoyés. Réessayez dans quelques minutes.",
  over_request_rate_limit: "Trop de tentatives. Réessayez dans quelques minutes.",
  same_password: "Le nouveau mot de passe doit être différent de l'ancien.",
  session_not_found: "Votre session a expiré. Reconnectez-vous.",
  refresh_token_not_found: "Votre session a expiré. Reconnectez-vous.",
  signup_disabled: "La création de compte est temporairement désactivée.",
  otp_expired: "Ce lien a expiré. Demandez un nouveau lien.",
  validation_failed: "Les informations fournies sont invalides.",
};

const GENERIC_AUTH_ERROR = "Une erreur est survenue. Réessayez dans quelques instants.";
const GENERIC_DATABASE_ERROR = "L'opération a échoué. Réessayez dans quelques instants.";

export function toAuthErrorMessage(error: SupabaseErrorLike | null | undefined): string {
  if (!error) {
    return GENERIC_AUTH_ERROR;
  }

  if (error.code && AUTH_ERROR_MESSAGES[error.code]) {
    return AUTH_ERROR_MESSAGES[error.code] as string;
  }

  return GENERIC_AUTH_ERROR;
}

const SAFE_DATABASE_MESSAGES: ReadonlyArray<readonly [string, string]> = [
  ["Accès administrateur requis", "Cette action est réservée aux administrateurs."],
  ["Authentification requise", "Vous devez être connecté pour effectuer cette action."],
  ["Impossible de désactiver le dernier administrateur actif", "Impossible de désactiver le dernier administrateur actif."],
  ["Un administrateur ne peut pas se désactiver lui-même", "Vous ne pouvez pas désactiver votre propre compte."],
  ["Commande non annulable", "Cette commande ne peut plus être annulée."],
  ["Commande introuvable", "Commande introuvable."],
  ["Adresse de livraison invalide", "Adresse de livraison invalide."],
  ["Un motif de rejet est requis", "Un motif de rejet est requis."],
  ["Paiement introuvable", "Paiement introuvable ou déjà traité."],
  ["Profil introuvable", "Profil introuvable."],
];

export function toDatabaseErrorMessage(error: SupabaseErrorLike | null | undefined): string {
  if (!error?.message) {
    return GENERIC_DATABASE_ERROR;
  }

  for (const [needle, message] of SAFE_DATABASE_MESSAGES) {
    if (error.message.includes(needle)) {
      return message;
    }
  }

  return GENERIC_DATABASE_ERROR;
}
