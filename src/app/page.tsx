import { Suspense } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { requireSession } from "@/lib/session";
import { SignOutButton } from "./sign-out-button";

// Avec Cache Components, la lecture de session se fait à la requête :
// la coquille statique s'affiche tout de suite, la partie liée à l'utilisateur arrive en streaming.
export default function HomePage() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 p-6">
      <Suspense fallback={<p className="text-muted-foreground text-sm">Chargement…</p>}>
        <Welcome />
      </Suspense>
    </main>
  );
}

async function Welcome() {
  const { user } = await requireSession();

  return (
    <>
      <header className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Bonjour {user.name.split(" ")[0]}</h1>
          <p className="text-muted-foreground text-sm">Agent 10 — phase 0</p>
        </div>
        <SignOutButton />
      </header>

      <Card>
        <CardHeader>
          <CardTitle>Le socle est en place</CardTitle>
          <CardDescription>
            Le tableau de bord, les candidatures et l&apos;agent arrivent dans les phases suivantes.
          </CardDescription>
        </CardHeader>
        <CardContent className="text-muted-foreground text-sm">
          Connecté en tant que {user.email}.
        </CardContent>
      </Card>
    </>
  );
}
