import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getAuth } from "./auth";

/** Vérification complète de la session (à faire dans chaque page ou action protégée). */
export async function requireSession() {
  // Lire les en-têtes AVANT d'initialiser l'auth : c'est ce qui marque le rendu
  // comme « à la requête », pour qu'il ne soit jamais exécuté pendant le build.
  const requestHeaders = await headers();
  const session = await getAuth().api.getSession({ headers: requestHeaders });
  if (!session) redirect("/login");
  return session;
}

/** Identifiant du propriétaire connecté : à utiliser dans chaque lecture et chaque action. */
export async function requireUserId(): Promise<string> {
  const { user } = await requireSession();
  return user.id;
}
