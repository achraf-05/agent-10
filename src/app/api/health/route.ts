import { connection } from "next/server";
import { db } from "@/lib/db";

/** Sonde de santé : l'application répond et la base est joignable. */
export async function GET() {
  // Toujours exécuté à la requête, jamais pré-rendu pendant le build.
  await connection();
  try {
    await db.$queryRaw`SELECT 1`;
    return Response.json({ status: "ok", database: "ok" });
  } catch {
    return Response.json({ status: "degraded", database: "unreachable" }, { status: 503 });
  }
}
