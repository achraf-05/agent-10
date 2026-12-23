# 0007 — CI/CD : GitHub Actions + intégration Git de Vercel

- **Statut** : Acceptée
- **Date** : 2026-12-22

## Contexte

Dépôt public, un seul développeur. Il faut empêcher qu'un changement cassé arrive en production,
sans coût.

## Décision

- **CI (GitHub Actions)** à chaque PR et push sur `main` : format, lint, types, tests unitaires,
  migrations sur une base Postgres vierge, build. Valeurs factices uniquement, aucun vrai secret.
- **Branche `main` protégée** : merge uniquement si la CI passe.
- **CD (Vercel)** : URL de prévisualisation par PR, déploiement production automatique au merge,
  `prisma migrate deploy` pendant le build de production.
- **Dependabot** pour les dépendances ; **détection de secrets** GitHub avec blocage du push.
- **Deux bots Telegram** (dev et prod) pour que les tests n'écrivent jamais sur le vrai bot.

## Alternatives écartées

- **GitLab CI / CircleCI** : moins intégrés à GitHub.
- **Déploiement manuel** : source d'erreurs, pas de prévisualisation.

## Conséquences

- Migrations écrites pour rester compatibles avec la version précédente du code (rollback possible).
- Les sauvegardes de la base ne doivent pas être des artefacts GitHub Actions : sur un dépôt public,
  ils seraient téléchargeables par tous.
