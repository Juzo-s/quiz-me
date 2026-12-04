# Architecture

## Vue d'ensemble

```
Navigateur (Next.js, React 19)
   │  pages App Router (rendu serveur + prérendu)        ┌──────────────────────────┐
   │  composants client (jeu, recherche, favoris)        │ Phase 2 : Supabase        │
   │                                                     │  PostgreSQL + Auth + RLS  │
   ├── /api/games/*  (route handlers, autorité serveur) ─┤  Storage (couvertures)    │
   │                                                     └──────────────────────────┘
   └── (Phase 4) Socket.IO ──► serveur temps réel Node (Railway)  ──► Redis
                                 matchmaking, duels, présence, chat
```

### Phase 1 (actuelle)

| Couche | Emplacement | Rôle |
|---|---|---|
| Pages | `src/app/(app)/*` | Accueil, Explorer, Thème, Profil, Paramètres, pages « à venir » |
| Jeu | `src/app/(play)/play/[slug]` | Interface de partie plein écran (hors sidebar) |
| API | `src/app/api/games/*` | Démarrer une partie, servir la question suivante, répondre, résumé |
| Moteur | `src/lib/game/engine.ts` | Logique pure : sessions, chronomètre serveur, score, résumé |
| Sélection | `src/lib/game/select-questions.ts` | Distribution de difficulté, anti-doublons, anti-répétition |
| Sessions | `src/lib/game/session-store.ts` | Mémoire du process (remplacée en phase 2/4) |
| Contenu | `src/lib/data` | **Dépôt** : seul point d'accès aux catégories, thèmes, questions |
| Démo | `src/data/demo/*` | Seed de démonstration (catalogue, questions, joueurs fictifs) |
| Progression invité | `src/lib/player/local-store.ts` | Historique, favoris, XP en localStorage |
| Configuration | `src/lib/game/config.ts`, `src/lib/progression/config.ts` | Toutes les valeurs de gameplay |

### Flux d'une partie solo

1. `POST /api/games {mode:"solo", themeSlug, recentlySeen}` → le serveur tire 8 questions, mélange les réponses, attribue des identifiants d'options propres à la session.
2. `POST /api/games/:id/next` → renvoie la question **sans la bonne réponse** et démarre le chronomètre serveur.
3. `POST /api/games/:id/answer {index, optionId|null}` → le serveur mesure le temps, verrouille la réponse (une seule par question, requêtes répétées idempotentes), calcule les points, puis révèle la bonne réponse.
4. Après la dernière question, `GET /api/games/:id/summary` renvoie le récapitulatif et l'XP.

Le client n'envoie jamais de score ni de temps. Une marge de latence de 750 ms est tolérée ; au-delà, la réponse vaut 0.

## Décisions prises (réversibles)

| Décision | Raison |
|---|---|
| Next.js 16 avec Cache Components | Valeur par défaut de `create-next-app` ; pages statiques prérendues, rapides |
| Composants « façon shadcn/ui » écrits à la main sur `radix-ui` | Le registre shadcn n'était pas joignable depuis l'environnement de dev ; mêmes conventions (`cn`, `cva`, Radix), migration triviale |
| Groupe de routes `(play)` | Interface de jeu immersive sans sidebar ni chat |
| Sessions en mémoire en phase 1 | Pas de service externe requis ; interface `SessionStore` prête pour PostgreSQL/Redis |
| Progression invité en localStorage | Permet de tester tout de suite ; sera migrée vers les comptes |
| Couvertures générées (motif + icône + teinte) | Identité originale, aucun droit d'image ; `imageUrl` prendra le relais |
| Logo vectoriel redessiné à partir du logo fourni | S'adapte aux modes clair/sombre ; effet néon retiré dans l'UI |
| Sélection : ordre facile → expert | Courbe de difficulté lisible pendant la partie |

## Décisions qui nécessitent ta validation

1. **Création des comptes Supabase** (projet, région, plan gratuit ou payant) — phase 2.
2. **Hébergement** : Vercel (frontend) + Railway (serveur temps réel) — coûts éventuels.
3. **Redis** managé (Upstash / Railway) pour le matchmaking — phase 4.
4. **Nom de domaine**.

## Limites connues de la phase 1

- Les sessions de jeu vivent dans la mémoire du serveur : un redémarrage ou un déploiement multi-instances (serverless) les perd. Acceptable en local ; corrigé en phase 2 (table `matches`).
- Pas encore de rate limiting sur l'API (prévu avec l'authentification).
- La progression invité est déclarative côté navigateur ; elle n'alimentera aucun classement.
