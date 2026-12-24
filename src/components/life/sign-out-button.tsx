"use client";

import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";

export function SignOutButton() {
  const router = useRouter();

  async function signOut() {
    await authClient.signOut();
    router.push("/login");
    router.refresh();
  }

  return (
    <button
      type="button"
      onClick={signOut}
      className="text-fg-muted hover:text-fg min-h-11 cursor-pointer rounded-xl px-3 text-left text-sm"
    >
      Se déconnecter
    </button>
  );
}
