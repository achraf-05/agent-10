"use client";

import { useEffect } from "react";

// En production, Next masque le message des erreurs serveur : on affiche un texte générique.
export default function AppError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="flex flex-1 items-center justify-center p-8">
      <div className="border-line bg-surface flex max-w-md flex-col gap-4 rounded-3xl border p-6">
        <h1 className="font-display text-2xl font-bold">Cette action n&apos;a pas abouti</h1>
        <p className="text-fg-soft">
          Un champ est peut-être vide ou mal rempli, ou l&apos;élément n&apos;existe plus. Vérifie,
          puis réessaie.
        </p>
        <button
          type="button"
          onClick={() => retry()}
          className="bg-fg text-night min-h-11 cursor-pointer self-start rounded-full px-5 font-semibold"
        >
          Réessayer
        </button>
      </div>
    </main>
  );
}
