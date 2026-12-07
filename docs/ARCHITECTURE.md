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

### Couches

| Couche | Emplacement | Rôle |
|---|---|---|
| Pages | `src/app/(app)/*` | Accueil, Explorer, Thème, Profil, Paramètres, pages « à venir » |
| Jeu | `src/app/(play)/play/[slug]` | Interface de partie plein écran (hors sidebar) |
| API | `src/app/api/games/*` | Démarrer une partie, servir la question suivante, répondre, résumé |
| Moteur | `src/lib/game/engine.ts` | Logique pure : sessions, chronomètre serveur, score, résumé |
| Sélection | `src/lib/game/select-questions.ts` | Distribution de difficulté, anti-doublons, anti-répétition |
| Sessions | `src/lib/game/session-store*.ts` | Table `matches` (verrou optimiste) en mode base, mémoire du process en mode démo |
| Supabase | `src/lib/supabase/*` | Clients : session (cookies), public (cache), admin (clé secrète, serveur uniquement) |
| Comptes | `src/lib/auth/*`, `src/app/(auth)/*` | Data Access Layer (`getAccount`), Server Actions, validation, rôles |
| Proxy | `src/proxy.ts` | Rafraîchit le cookie de session ; n'autorise rien |
| Contenu | `src/lib/data` | **Dépôt** asynchrone et mis en cache : Supabase si configuré, sinon démo |
| Démo | `src/data/demo/*` | Seed de démonstration (catalogue, questions, joueurs fictifs) |
| Progression invité | `src/lib/player/local-store.ts` | Historique, favoris, XP en localStorage |
| Configuration | `src/lib/game/config.ts`, `src/lib/progression/config.ts` | Toutes les valeurs de gameplay |

### Flux d'une partie solo

1. `POST /api/games {mode:"solo", themeSlug, recentlySeen}` → le serveur identifie le joueur (cookie vérifié), tire 8 questions (anti-répétition par l'historique serveur si connecté, sinon par l'indice du navigateur), mélange les réponses, attribue des identifiants d'options propres à la session.
2. `POST /api/games/:id/next` → renvoie la question **sans la bonne réponse** et démarre le chronomètre serveur.
3. `POST /api/games/:id/answer {index, optionId|null}` → le serveur mesure le temps, verrouille la réponse (une seule par question, requêtes répétées idempotentes), calcule les points, puis révèle la bonne réponse.
4. Après la dernière question, le résultat est enregistré pour le compte (`record_solo_result`, idempotent) et `GET /api/games/:id/summary` renvoie le récapitulatif et l'XP. Une partie lancée connecté ne peut être jouée que par ce compte.

Le client n'envoie jamais de score ni de temps. Une marge de latence de 750 ms est tolérée ; au-delà, la réponse vaut 0.

## Décisions prises (réversibles)

| Décision | Raison |
|---|---|
| Next.js 16 avec Cache Components | Valeur par défaut de `create-next-app` ; pages statiques prérendues, rapides |
| Composants « façon shadcn/ui » écrits à la main sur `radix-ui` | Le registre shadcn n'était pas joignable depuis l'environnement de dev ; mêmes conventions (`cn`, `cva`, Radix), migration triviale |
| Groupe de routes `(play)` | Interface de jeu immersive sans sidebar ni chat |
| Parties en base (`matches.state` jsonb) | Survit aux redémarrages et au serverless ; Redis viendra pour le temps réel (phase 4) |
| Écritures uniquement via le serveur (clé secrète) | Une seule porte d'entrée validée ; RLS en lecture seule pour le navigateur |
| Ids texte pour le contenu | Garde les ids du seed et l'historique invité existant |
| Progression invité non importée | Elle est déclarée par le navigateur ; l'importer violerait la règle « serveur autoritaire » |
| Progression invité en localStorage | Permet de tester tout de suite ; sera migrée vers les comptes |
| Couvertures générées (motif + icône + teinte) | Identité originale, aucun droit d'image ; `imageUrl` prendra le relais |
| Logo vectoriel redessiné à partir du logo fourni | S'adapte aux modes clair/sombre ; effet néon retiré dans l'UI |
| Sélection : ordre facile → expert | Courbe de difficulté lisible pendant la partie |

## Décisions qui nécessitent ta validation

1. ~~Création du projet Supabase~~ — fait (plan gratuit).
2. **Hébergement** : Vercel (frontend) + Railway (serveur temps réel) — coûts éventuels.
3. **Redis** managé (Upstash / Railway) pour le matchmaking — phase 4.
4. **Nom de domaine**.

## Limites connues

- En mode démo, les parties vivent en mémoire (perdues au redémarrage) ; en mode base elles sont dans `matches`.
- Rate limiting : les compteurs partagés sont en base (`rate_limits`) ; les actions de jeu sont comptées dans la mémoire de chaque instance (moins strict sur plusieurs instances, mais sans requête en plus pendant une partie). Redis pourra reprendre ce rôle en phase 4.
- La progression invité est déclarative côté navigateur ; elle n'alimentera aucun classement.
