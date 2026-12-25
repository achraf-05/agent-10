// Classes partagées des champs de formulaire.
// Hors du fichier « use client » : un composant serveur qui importe une constante
// depuis un module client reçoit une référence client, pas la chaîne de caractères.
export const inputClass =
  "min-h-11 w-full rounded-xl border border-line-strong bg-night px-3 text-[15px] text-fg placeholder:text-fg-muted/80";

export const labelClass = "flex flex-col gap-1.5 text-sm text-fg-muted";
