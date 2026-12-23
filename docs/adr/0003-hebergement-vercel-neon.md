# 0003 — Hébergement serverless : Vercel + Neon

- **Statut** : Acceptée
- **Date** : 2026-12-22

## Contexte

Budget de départ inférieur à 20 €/mois **IA comprise**. Pas de temps à consacrer à l'administration
d'un serveur. Besoin de déploiements simples et d'environnements de test.

## Décision

- **Vercel (Hobby)** pour l'application : déploiement à chaque push, URL de prévisualisation par PR,
  rollback instantané, HTTPS inclus.
- **Neon (Free)** pour PostgreSQL : serverless, mise en veille sans trafic, **une branche de base par PR**
  via l'intégration Vercel.

## Alternatives écartées

- **VPS (~5 €/mois, Docker)** : tout au même endroit, sans limite sur les jobs, mais maintenance,
  sécurité et sauvegardes à notre charge. **Plan B** si les paliers gratuits deviennent limitants.
- **AWS** : trop complexe pour le besoin.
- **Render / Railway** : payants ou mise en veille gênante.

## Conséquences

- Pas de processus permanent : Telegram passe par **webhook**, les jobs par un service dédié (ADR 0006).
- Démarrages à froid possibles ; acceptables pour un seul utilisateur.
- Dépendance aux conditions des paliers gratuits : à surveiller.
