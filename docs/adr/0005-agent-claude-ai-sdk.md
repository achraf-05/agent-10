# 0005 — Agent : Claude via AI SDK, boucle d'agent maison

- **Statut** : Acceptée (implémentation en phase 2)
- **Date** : 2026-12-22

## Contexte

L'agent doit agir via des outils métier, avec des niveaux d'autorisation, une mémoire contrôlable,
un journal, et confirmer uniquement ce qu'il a réellement fait. Même agent pour le web et Telegram.

## Décision

- Modèles **Claude (Anthropic)**, appelés via le **Vercel AI SDK** (tool calling, streaming, `useChat`),
  ce qui garde la possibilité de changer de fournisseur.
- **Deux niveaux de modèle** : un modèle rapide et économique au quotidien, un modèle plus puissant
  pour les bilans et analyses.
- **Boucle d'agent écrite par nous** : chaque outil déclare son niveau (`AUTO`, `CONFIRM`, `INTERDIT`) ;
  les actions `CONFIRM` créent une `pending_action` validée par bouton (web ou Telegram) ;
  tout est journalisé dans `activity_log`.
- **Mémoire** : faits datés et sourcés en base, consultables et modifiables ; pas de base vectorielle
  au départ.
- Plafond de dépense configuré dans la console Anthropic.

## Alternatives écartées

- **LangChain** : abstraction lourde, difficile à déboguer, masque ce qui se passe.
- **Appels directs au SDK du fournisseur** : verrouillage fournisseur.
- **Base vectorielle dès le départ** : opaque, inutile au volume d'un utilisateur.

## Conséquences

- Les outils sont testables sans appeler le modèle (modèle simulé dans les tests).
- Le contenu externe (emails, pages) est traité comme une donnée, jamais comme une instruction.
