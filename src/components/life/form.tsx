"use client";

import { useFormStatus } from "react-dom";
import { cn } from "@/lib/utils";

type Tone = "light" | "cand" | "proj" | "copilot" | "ghost";

const tones: Record<Tone, string> = {
  light: "bg-fg text-night hover:bg-white",
  cand: "bg-cand text-white hover:bg-[#6d8bff]",
  proj: "bg-proj text-[#1e1405] hover:bg-[#ffc25f]",
  copilot: "bg-copilot text-white hover:bg-[#7a5ff5]",
  ghost: "border border-line-strong bg-transparent text-fg hover:bg-surface-2",
};

/** Bouton d'envoi : désactivé pendant que l'action serveur tourne. */
export function Submit({
  children,
  tone = "light",
  className,
  name,
  value,
  pendingLabel,
}: {
  children: React.ReactNode;
  tone?: Tone;
  className?: string;
  name?: string;
  value?: string;
  pendingLabel?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      name={name}
      value={value}
      disabled={pending}
      className={cn(
        "inline-flex min-h-11 cursor-pointer items-center justify-center rounded-full px-4 text-[15px] font-semibold transition-colors disabled:cursor-wait disabled:opacity-60",
        tones[tone],
        className,
      )}
    >
      {pending && pendingLabel ? pendingLabel : children}
    </button>
  );
}
