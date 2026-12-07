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

## Contenu (en continu)
- 🟡 Thèmes complets (~200 questions et cover) : Football ✅, Pokémon ✅, Basketball ✅, Jujutsu Kaisen ✅, Naruto ✅, One Piece ✅, Bleach ✅, Dragon Ball ✅, League of Legends ✅, Valorant ✅, Voiture ✅, Cinématographie ✅, RAP FR ✅, Musique ✅, Géographie ✅ (cover à venir), Histoire ✅, Anatomie ✅, Sport ✅, Esport LoL ✅ ; 25 autres thèmes demandés à suivre, un par un.

## Phase 2 — Authentification & base de données (en cours de validation)
- ✅ Migrations versionnées, RLS, seed (12 thèmes / 192 questions en base)
- ✅ Inscription, connexion, mot de passe oublié, profil (pseudo unique, pays)
- 🟡 Connexion Google, Discord, X : code prêt ; chaque service s'active après sa configuration (`docs/SOCIAL_LOGIN.md`)
- ✅ Rôles (player, moderator, content_manager, admin, super_admin) vérifiés côté serveur
- ✅ Parties solo en base (`matches`), résultats et historique par compte, anti-répétition serveur
- 🟡 Progression invité : reste sur l'appareil ; non importée dans le compte (elle est déclarée par le navigateur, donc non fiable)
- ⏳ Favoris en base (encore stockés sur l'appareil)
- 🟡 Modification du profil : photo de profil ✅ (après la migration `20261206120000_profile_avatars.sql`) ; pays avec délai et bio à faire
- ⏳ Nettoyage planifié des parties expirées (`purge_expired_matches()` existe, pas encore programmé)

## Phase 3 — Gameplay cœur (en attente de la migration `20261207120000_phase3_core.sql`)
- ✅ Mode survie : 3 vies, difficulté croissante, sans doublon, fin propre si la banque est épuisée, record par thème et global
- ⏳ Classement dédié de la survie (avec les classements, phase 5)
- ✅ Historique serveur : page `/profile/history` (filtre par mode, pagination)
- ✅ Anti-répétition par joueur (solo et survie, historique serveur ; indice du navigateur pour les invités)
- ✅ Back-office des questions : liste, recherche, création, modification (versionnée), publication, désactivation
- ✅ Import CSV / JSON avec validation et détection des doublons
- ⏳ Back-office des thèmes et catégories (création d'un thème sans code)
- ✅ Rate limiting : lancement de partie et back-office (compté en base), actions de jeu (mémoire du serveur)

## Phase 4 — Multijoueur
Serveur Socket.IO, matchmaking par MMR, duels classés et amicaux, invitations, reconnexion, abandons.

## Phase 5 — Compétition
Elo/MMR, rangs, XP globale et thématique en base, classements (périodes, zones), saisons, titres historiques.

## Phase 6 — Progression & cosmétiques (en cours, avancée avant la phase 3)
- 🟡 Missions quotidiennes et hebdomadaires, coffres, série de jours et gels ✅ (en attente de la migration en base)
- 🟡 Maîtrise de thème (4 paliers, cadre au palier Expert) ✅ ; Encyclopédie affichée sur la page Missions, pas encore sur la page du thème
- 🟡 Succès permanents et 43 cadres ✅ ; Compétiteur (phase 4), Grimpeur (phase 5), Esprit d'Équipe (mis de côté) pas encore atteignables
- ✅ QP : gains en jouant (plafond 100/jour), registre idempotent, solde dans l'en-tête
- ✅ Cadre et titre équipés sur le profil et dans l'en-tête
- ⏳ Thème du jour (XP x2), thème de la semaine, titres « Pionnier », mission du week-end
- ⏳ Boutique, inventaire, achat de gels de série
- ⏳ Cadres pour Minecraft, Égypte, Culture générale, Mythologie, Harry Potter

## Phase 7 — Social
Amis, présence, chat global, notifications, signalements, modération.
- ✅ Page d'administration (avancée) : statistiques, QP, pseudos, ban, sourdine, niveaux et paliers de thème, cadres, journal (en attente de la migration en base)
- ⏳ Effet de la sourdine (avec le chat), signalements, visites de pages

## Phase 8 — Production
Tests E2E et de charge, sécurité, accessibilité, documentation, déploiement.
