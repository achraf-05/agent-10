# 0004 — Authentification : Better Auth, Google, mono-utilisateur

- **Statut** : Acceptée
- **Date** : 2026-12-22

## Contexte

Une seule personne doit pouvoir accéder à l'application. Pas de mot de passe à stocker. Le cadrage
initial prévoyait Auth.js.

## Décision

**Better Auth 1.7** avec l'adaptateur Prisma et la **connexion Google uniquement**
(email/mot de passe désactivé). Une **liste blanche** (`ALLOWED_EMAILS`) est vérifiée à deux endroits :
à la création du compte et à chaque nouvelle session. Télémétrie désactivée.

Protection en deux couches :

1. `src/proxy.ts` : redirection « optimiste » vers `/login` en l'absence de cookie de session.
2. `requireSession()` : vérification réelle de la session côté serveur, dans chaque page et action.

## Pourquoi pas Auth.js

Au 2026-12-22, la v5 d'Auth.js est toujours en bêta (`5.0.0-beta.32`), et le projet est désormais
maintenu par l'équipe Better Auth, qui recommande Better Auth pour les nouveaux projets. Better Auth est
stable, typé, et gère nativement les tables via Prisma.

## Alternatives écartées

- **Clerk** : service tiers, payant au-delà d'un seuil, données hors de notre base.
- **Auth maison** : risqué, aucun intérêt ici.

## Conséquences

- Il faut un client OAuth Google (projet Google Cloud), réutilisé plus tard pour Calendar et Gmail.
- Retirer une adresse de `ALLOWED_EMAILS` bloque toute nouvelle session pour elle.
