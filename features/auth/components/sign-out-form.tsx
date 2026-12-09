import { signOutAction } from "../actions";
import { SubmitButton } from "./submit-button";

interface SignOutFormProps {
  next?: string;
  className?: string;
}

/** Server-rendered sign-out form; the action clears the Supabase session cookies. */
export function SignOutForm({ next = "/", className }: SignOutFormProps) {
  return (
    <form action={signOutAction} className={className}>
      <input type="hidden" name="next" value={next} />
      <SubmitButton label="Se déconnecter" pendingLabel="Déconnexion…" variant="ghost" size="sm" />
    </form>
  );
}
