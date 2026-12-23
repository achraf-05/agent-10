import { NextResponse, type NextRequest } from "next/server";
import { getSessionCookie } from "better-auth/cookies";

/**
 * Vérification « optimiste » : redirige vers /login s'il n'y a aucun cookie de session.
 * Ce n'est PAS la vraie protection : chaque page et action vérifie la session
 * côté serveur avec requireSession().
 */
export function proxy(request: NextRequest) {
  if (!getSessionCookie(request)) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  return NextResponse.next();
}

export const config = {
  // Tout sauf : la page de connexion, les routes d'auth, la santé, et les fichiers statiques.
  matcher: [
    "/((?!login|api/auth|api/health|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|ico)$).*)",
  ],
};
