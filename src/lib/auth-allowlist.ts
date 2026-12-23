/**
 * Application mono-utilisateur : seules les adresses listées dans
 * ALLOWED_EMAILS (séparées par des virgules) peuvent créer un compte.
 */
export function parseAllowedEmails(raw: string | undefined): Set<string> {
  return new Set(
    (raw ?? "")
      .split(",")
      .map((e) => e.trim().toLowerCase())
      .filter(Boolean),
  );
}

export function isEmailAllowed(email: string | null | undefined, allowed: Set<string>): boolean {
  if (!email) return false;
  return allowed.has(email.trim().toLowerCase());
}
