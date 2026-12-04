# Roadmap

Légende : ✅ fait et testé · 🟡 partiel · ⏳ à faire

## Phase 1 — Fondations & design system (en cours de validation)
- ✅ Initialisation Next.js 16 / TypeScript / Tailwind 4, architecture des dossiers
- ✅ Design system (tokens clair/sombre, composants), logo vectoriel
- ✅ Layout : sidebar réductible, header (recherche globale, QP, notifications, menu compte), nav mobile
- ✅ Accueil, Explorer (recherche, catégories, tris, favoris, chargement progressif), page de thème, profil, paramètres
- ✅ Partie solo jouable avec score serveur (anticipe la phase 3)
- ✅ 12 thèmes / 192 questions de démo ; joueurs fictifs étiquetés
- ✅ Responsive desktop / mobile (vérifié à 1440 px et 390 px)
- ⏳ Widget de chat (phase 7) — volontairement absent pour ne pas afficher une fonction factice
- ⏳ Anglais (phase 2, avec `question_translations`)

## Phase 2 — Authentification & base de données
Comptes Supabase, profils (pseudo unique, pays), migrations, seed, RLS, rôles, persistance des parties et de l'historique, migration de la progression invité. **Nécessite ta validation (compte Supabase).**

## Phase 3 — Gameplay cœur
Mode survie, historique serveur, anti-répétition par joueur, back-office des questions (CRUD, import CSV/JSON, validation), rate limiting.

## Phase 4 — Multijoueur
Serveur Socket.IO, matchmaking par MMR, duels classés et amicaux, invitations, reconnexion, abandons.

## Phase 5 — Compétition
Elo/MMR, rangs, XP globale et thématique en base, classements (périodes, zones), saisons, titres historiques.

## Phase 6 — Progression & cosmétiques
Missions, succès, titres, QP, boutique, inventaire, personnalisation du profil.

## Phase 7 — Social
Amis, présence, chat global, notifications, signalements, modération.

## Phase 8 — Production
Tests E2E et de charge, sécurité, accessibilité, documentation, déploiement.
