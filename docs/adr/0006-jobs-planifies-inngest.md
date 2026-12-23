# 0006 — Automatisations planifiées avec Inngest

- **Statut** : Proposée (à confirmer en phase 3)
- **Date** : 2026-12-22

## Contexte

Check-in de disponibilité à 9h45 (jours ouvrés), brief du matin, bilan hebdomadaire, relances à une
date précise. En serverless, aucun processus ne tourne en permanence, et les crons de Vercel Hobby
sont très limités.

## Décision proposée

**Inngest** (palier gratuit) : crons, déclenchement par événement, reprises automatiques, et attente
jusqu'à une date donnée (`sleepUntil`) pour les rappels. Fuseau horaire **Europe/Paris** explicite.

## Alternatives

- **Upstash QStash** : plus simple (messages HTTP planifiés), moins de fonctionnalités de workflow.
- **Vercel Cron** : insuffisant sur le plan Hobby.
- **BullMQ + Redis / node-cron** : exigent un serveur permanent (option VPS).

## Conséquences

- Un service tiers supplémentaire (compte gratuit à créer en phase 3).
- Les jobs doivent être idempotents : pas de double notification si un job est rejoué.
