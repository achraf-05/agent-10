import "server-only";
import { z } from "zod";

/**
 * Variables d'environnement côté serveur, validées au premier accès.
 * La validation est paresseuse pour que `next build` ne plante pas
 * quand une variable n'est utile qu'à l'exécution.
 */
const serverEnvSchema = z.object({
  DATABASE_URL: z.url(),
  BETTER_AUTH_SECRET: z.string().min(32, "BETTER_AUTH_SECRET doit faire au moins 32 caractères"),
  BETTER_AUTH_URL: z.url(),
  GOOGLE_CLIENT_ID: z.string().min(1),
  GOOGLE_CLIENT_SECRET: z.string().min(1),
  ALLOWED_EMAILS: z.string().min(1, "ALLOWED_EMAILS doit contenir au moins une adresse"),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

let cached: ServerEnv | undefined;

export function serverEnv(): ServerEnv {
  if (!cached) {
    const parsed = serverEnvSchema.safeParse(process.env);
    if (!parsed.success) {
      const missing = parsed.error.issues.map((i) => i.path.join(".")).join(", ");
      throw new Error(`Variables d'environnement invalides ou manquantes : ${missing}`);
    }
    cached = parsed.data;
  }
  return cached;
}
