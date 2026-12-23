import "dotenv/config";
import { defineConfig } from "prisma/config";

// `prisma generate` n'a pas besoin de base : l'URL n'est exigée que par les
// commandes qui s'y connectent (migrate, studio…), qui échoueront clairement sans elle.
// Neon : les migrations passent par la connexion directe (non poolée) quand elle existe.
const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  ...(url ? { datasource: { url } } : {}),
});
