import "server-only";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { APIError } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { db } from "./db";
import { serverEnv } from "./env";
import { isEmailAllowed, parseAllowedEmails } from "./auth-allowlist";

function createAuth() {
  const env = serverEnv();
  const allowed = parseAllowedEmails(env.ALLOWED_EMAILS);
  const forbidden = () =>
    new APIError("FORBIDDEN", { message: "Cette application est réservée à son propriétaire." });

  return betterAuth({
    secret: env.BETTER_AUTH_SECRET,
    baseURL: env.BETTER_AUTH_URL,
    database: prismaAdapter(db, { provider: "postgresql" }),
    // Pas de mot de passe : connexion Google uniquement.
    emailAndPassword: { enabled: false },
    socialProviders: {
      google: {
        clientId: env.GOOGLE_CLIENT_ID,
        clientSecret: env.GOOGLE_CLIENT_SECRET,
      },
    },
    databaseHooks: {
      // Refuse la création de tout compte hors liste blanche…
      user: {
        create: {
          before: async (user) => {
            if (!isEmailAllowed(user.email, allowed)) throw forbidden();
            return { data: user };
          },
        },
      },
      // …et toute nouvelle session si l'adresse a été retirée de la liste depuis.
      session: {
        create: {
          before: async (session) => {
            const owner = await db.user.findUnique({
              where: { id: session.userId },
              select: { email: true },
            });
            if (!isEmailAllowed(owner?.email, allowed)) throw forbidden();
            return { data: session };
          },
        },
      },
    },
    telemetry: { enabled: false },
    plugins: [nextCookies()],
  });
}

let instance: ReturnType<typeof createAuth> | undefined;

/** Instance créée au premier appel, pour ne pas exiger les secrets pendant le build. */
export function getAuth() {
  instance ??= createAuth();
  return instance;
}
