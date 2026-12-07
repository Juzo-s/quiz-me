# Changelog

## 0.7.0 — 2026-12-07 — Phase 3 : gameplay cœur
### Ajouté
- **Mode Survie** (`/play/<thème>/survival`, bouton « Jouer » sur la page du thème) : 3 vies, une erreur ou un temps écoulé coûte une vie ; difficulté croissante (4 faciles, 6 moyennes, 8 difficiles, 12 expertes, puis le reste du thème) ; jamais deux fois la même question ; fin propre quand le thème n'a plus de question. Questions jamais vues en premier.
- Record de survie (bonnes réponses sur une partie) sur le profil et dans « Ma progression » du thème. XP : 20 + 10 par bonne réponse, plafonnée à 400.
- **Historique** `/profile/history` : toutes les parties enregistrées sur le compte, filtre Solo / Survie, pagination. Lien « Tout l'historique » depuis le profil.
- **Back-office des questions** `/admin/questions` (gestionnaire de contenu, admin, super admin) : liste par thème avec recherche et filtres, création et modification (thème, difficulté, statut, 4 réponses, source, explication, sous-catégorie), publier, désactiver, réactiver, « Publier les brouillons ».
- **Import CSV / JSON** `/admin/questions/import` : modèles téléchargeables, vérification avant import, lignes invalides et doublons refusés avec la raison, 500 questions maximum par import, import en brouillon ou publié.
- **Rate limiting** : lancement de partie 20/min, actions de jeu 240/min, écritures du back-office 120/min, imports 10 par 10 min (par compte, ou par adresse IP en invité). Réponse 429 avec `Retry-After`.
- Migration `20261207120000_phase3_core.sql` : mode `survival` dans `matches`, colonnes `survival_*` dans les statistiques, `record_solo_result` gère la survie, table `rate_limits` et fonction `rate_limit_hit`, fonction `admin_save_questions` (création et modification atomiques, version incrémentée si le contenu change).
### Modifié
- Le meilleur score et les parties parfaites ne comptent que le solo ; la survie a son propre record.
- Les gestionnaires de contenu ouvrent l'administration (onglet Questions seulement) ; l'onglet Joueurs reste aux modérateurs et admins.
- « Victoires / défaites » et « Victoires en duel » (toujours vides) remplacés par le record de survie.
### Sécurité
- La survie suit les mêmes règles que le solo : chronomètre serveur, bonne réponse révélée seulement après la réponse, une seule réponse par question. Les questions sont chargées une par une ; la bonne réponse reste en base.
- Les questions ne sont jamais supprimées : « Désactiver » les retire des parties et garde l'historique.

## 0.6.0 — 2026-12-06 — Page d'administration
### Ajouté
- Page `/admin` (lien « Administration » dans le menu du compte, visible seulement par l'équipe) : statistiques du site (comptes, joueurs actifs, parties par jour sur 14 jours, thèmes les plus joués, QP en circulation, sanctions) et journal des actions.
- `/admin/players` : recherche par pseudo, fiche joueur, et actions : donner ou retirer des QP, changer le pseudo, bannir (1 h à définitif, avec raison), mettre en sourdine, régler le niveau d'un thème, donner un palier de maîtrise, donner ou retirer un cadre.
- Un joueur banni ou en sourdine voit un bandeau avec la date de fin et la raison.
- Migration `20261206130000_admin.sql` : `user_restrictions`, `admin_actions`, `admin_adjust_qp`, `admin_site_stats`.
### Sécurité
- Tout est vérifié côté serveur : rôle lu en base à chaque action, règles dans `src/lib/admin/permissions.ts`. Modérateur : pseudo, ban, sourdine. Admin : en plus QP, niveaux, paliers, cadres. Personne ne se sanctionne soi-même ; un membre de l'équipe ne peut être sanctionné que par un rôle supérieur.
- Le ban bloque aussi la connexion dans Supabase Auth, le lancement de parties avec ce compte et les récompenses.
- La sourdine est enregistrée mais n'a encore aucun effet : il n'y a pas encore de chat (phase 7).

## 0.5.0 — 2026-12-06 — Photo de profil
### Ajouté
- Section « Photo de profil » sur Mon profil : ajouter, changer ou retirer sa photo, avec aperçu dans le cadre équipé avant d'enregistrer.
- Bouton « Photo Discord » (ou Google / X) pour reprendre la photo du compte de connexion.
- La photo remplace les initiales dans l'en-tête et sur le profil ; le cadre équipé reste dessiné par-dessus.
- Migration `20261206120000_profile_avatars.sql` : colonne `profiles.avatar_path` et bucket Storage public `avatars` (WebP uniquement, 512 Ko max).
### Sécurité
- Le navigateur n'écrit jamais dans Storage : la photo passe par une Server Action qui vérifie la session, décode l'image (JPEG, PNG ou WebP, 2 Mo max), la recadre en 256 px WebP et supprime les métadonnées (EXIF, GPS). Aucune règle RLS d'écriture sur `storage.objects`.
- La photo du service de connexion n'est téléchargée que depuis les domaines de Discord, Google et X.
- Tant que la migration n'est pas lancée, la section reste masquée et le reste du site fonctionne.

## 0.4.0 — 2026-12-05 — Connexion avec Google, Discord et X
### Ajouté
- Boutons « Continuer avec Google / Discord / X (Twitter) » sur les pages Connexion et Créer un compte, via Supabase Auth (PKCE).
- Un bouton n'apparaît que si le service est listé dans `AUTH_PROVIDERS` (à remplir une fois le service configuré dans Supabase).
- Après une première connexion sociale, passage par la création du profil ; le pseudo est pré-rempli à partir du nom donné par le service.
- Message clair si la connexion est annulée ou échoue.
- Guide de configuration pas à pas : `docs/SOCIAL_LOGIN.md`.

## 0.3.0 — 2026-12-05 — Missions, Quiz Points et cadres de profil (phase 6, partie 1)
### Ajouté
- Page Missions : 3 missions par jour (facile, moyenne, difficile, une relance par jour) et coffre du jour (+50 QP, +50 XP) ; 5 missions par semaine et coffre de la semaine (+300 QP, titre « Assidu de <mois> »).
- Série de jours avec bonus de 10 à 100 QP sur 7 jours, gels de série (un tous les 7 jours, 2 au maximum).
- Maîtrise de thème : Initié (10 parties), Connaisseur (150 bonnes réponses), Expert (400 bonnes réponses et 3 parties parfaites, donne le cadre du thème), Maître (90 % des questions réussies et 10 parties parfaites).
- 16 succès permanents avec paliers ; chaque cercle donne son cadre et un titre. Compétiteur, Grimpeur et Esprit d'Équipe sont affichés mais pas encore atteignables.
- QP gagnés en jouant : 5 par partie, +5 à 6/8, +15 pour une partie parfaite, plafonnés à 100 par jour.
- Solde de QP dans l'en-tête, récapitulatif des récompenses en fin de partie, vitrine de cadres et choix du cadre et du titre sur le profil. Le cadre équipé entoure l'avatar.
- 43 cadres détourés dans `public/frames/` (27 thèmes, 15 cercles, Missions).
- Migration `20261205120000_phase6_missions.sql` : `player_progress`, `qp_ledger` (référence unique par joueur, chaque récompense n'est créditée qu'une fois), `user_wallets`, `user_cosmetics`, cadre et titre équipés sur `profiles`.
### Sécurité
- Toute la progression est calculée par le serveur à partir des parties qu'il a chronométrées. Le navigateur ne fait que demander une récompense par sa référence ; le serveur vérifie qu'elle est gagnée.
- Une erreur des missions n'empêche jamais l'enregistrement d'une partie.

## 0.2.2 — 2026-12-05 — Correctif partie solo
### Corrigé
- Partie solo : l'erreur « Une erreur est survenue côté serveur » après 1 ou 2 questions. Le bouton Suivant (ou Entrée) et le passage automatique pouvaient demander deux fois la question suivante ; avec la base de données, la seconde demande était refusée. Le client n'avance plus qu'une fois par question, et le serveur renvoie la question en cours au lieu d'une erreur si la demande arrive en double.

## 0.2.1 — 2026-12-04 — Contenu : thèmes complets
### Ajouté
- Football : 279 questions (65 faciles, 111 moyennes, 74 difficiles, 29 expertes), dans `src/data/demo/questions/themes/football.ts`. Les 16 questions d'origine gardent leurs identifiants.
- Pokémon : 219 questions (50 faciles, 72 moyennes, 72 difficiles, 25 expertes), noms français officiels.
- Basketball (nouveau thème, catégorie Sport) : 201 questions (49 faciles, 65 moyennes, 63 difficiles, 24 expertes).
- Jujutsu Kaisen : 200 questions (47 faciles, 76 moyennes, 54 difficiles, 23 expertes).
- Naruto : 197 questions (49 faciles, 77 moyennes, 49 difficiles, 22 expertes).
- One Piece : 206 questions (42 faciles, 86 moyennes, 57 difficiles, 21 expertes).
- Bleach (nouveau thème, Anime & Manga) : 191 questions (43 faciles, 72 moyennes, 53 difficiles, 23 expertes), avec cover.
- Dragon Ball (nouveau thème, Anime & Manga) : 205 questions (44 faciles, 83 moyennes, 53 difficiles, 25 expertes), avec cover.
- League of Legends : 202 questions (35 faciles, 98 moyennes, 50 difficiles, 19 expertes), avec cover. L'e-sport LoL aura son propre thème.
- Valorant (nouveau thème, Gaming) : 200 questions (38 faciles, 95 moyennes, 51 difficiles, 16 expertes), avec cover.
- Voiture (nouveau thème, Technologie) : 197 questions (51 faciles, 79 moyennes, 50 difficiles, 17 expertes), avec cover.
- Cinématographie (nouveau thème, Cinéma & Séries) : 200 questions (38 faciles, 97 moyennes, 49 difficiles, 16 expertes), avec cover.
- RAP FR (nouveau thème, Musique) : 200 questions (38 faciles, 88 moyennes, 56 difficiles, 18 expertes), avec cover. Aucune parole citée.
- Musique (nouveau thème, Musique) : 210 questions (53 faciles, 92 moyennes, 48 difficiles, 17 expertes), avec cover. Aucune parole citée.
- Géographie : 203 questions (40 faciles, 91 moyennes, 54 difficiles, 18 expertes). Cover à venir.
- Histoire (nouveau thème, Histoire) : 200 questions (41 faciles, 89 moyennes, 51 difficiles, 19 expertes), avec cover.
- Anatomie (nouveau thème, Sciences) : 200 questions (37 faciles, 98 moyennes, 49 difficiles, 16 expertes), avec cover.
- Sport (nouveau thème, hors football et basket) : 200 questions (38 faciles, 88 moyennes, 56 difficiles, 18 expertes), avec cover.
- Esport LoL (nouveau thème, Gaming) : 233 questions (39 faciles, 105 moyennes, 67 difficiles, 22 expertes), résultats arrêtés à fin 2025, avec cover.
- Covers image pour les thèmes : `visual.imageUrl` (fichier dans `public/covers/`) et `visual.imagePosition` pour le cadrage du bandeau. Sans image, la cover générée reste affichée.
### Modifié
- Tests de la banque : au moins 16 questions par thème, toutes les difficultés présentes, répartition équilibrée sur les thèmes complets.

## 0.2.0 — 2026-12-04 — Phase 2 (comptes et base de données)
### Ajouté
- Supabase : migration versionnée `supabase/migrations/20261204120000_phase2_init.sql` (profils, rôles, statistiques, catégories, thèmes, questions et options, parties, réponses, historique des questions vues), RLS sur toutes les tables, fonctions `record_solo_result` (idempotente) et `theme_question_counts`.
- Seed `supabase/seed.sql` généré depuis les données de démo (`npm run db:seed:generate`), vérifié par un test.
- Comptes : inscription, connexion, déconnexion, mot de passe oublié, confirmation par e-mail (`/auth/callback`), création de profil avec pseudo unique et pays.
- Rôles `player` → `super_admin` (table `user_roles`, `can()` côté serveur) ; rôle `player` attribué à l'inscription.
- Parties solo persistées dans `matches` (verrou optimiste) au lieu de la mémoire ; résultats, réponses et instantanés de questions enregistrés en fin de partie pour les joueurs connectés.
- Anti-répétition calculée par le serveur pour les joueurs connectés.
- Profil et statistiques par thème lus depuis la base quand on est connecté ; menu du compte dans le header.
- `src/proxy.ts` : rafraîchit la session Supabase.
- Tests : validation des comptes, rôles, mapping des lignes, charge utile des résultats, service de jeu (propriété des parties, enregistrement unique), seed.
### Modifié
- Le dépôt `src/lib/data` est asynchrone et mis en cache (`"use cache"`, tag `content`) ; il lit Supabase si configuré, sinon les données de démo.
- Sans variables Supabase, l'application reste en mode démo (contenu de démo, parties en mémoire, comptes désactivés).

## 0.1.2 — 2026-12-04
### Ajouté
- Bruitages synthétisés pendant la partie (compte à rebours, tic-tac sous pression, bonne/mauvaise réponse, temps écoulé, fin de partie) et bouton pour couper le son (touche `M`).
- Temps de lecture de 1,5 s avant l'apparition des réponses, appliqué aussi par le serveur (réponse anticipée refusée).
### Retiré
- Récapitulatif des questions sur l'écran de fin.
### Corrigé
- Avertissement Next.js « URL data during prerendering » sur `/quiz/[slug]` et `/play/[slug]` : la lecture de `params` est passée sous `<Suspense>` avec un squelette de chargement.

## 0.1.1 — 2026-12-04
### Modifié
- Emblèmes de rang : remplacement des polygones par les illustrations fournies (8 rangs détourés en PNG transparents), affichées plus grandes sur la page de thème.

## 0.1.0 — 2026-12-04 — Phase 1
### Ajouté
- Projet Next.js 16 (App Router, Cache Components), TypeScript, Tailwind CSS 4, Radix UI, Lucide, Vitest.
- Design system : tokens clair/sombre, composants de base, couvertures de thème génératives, emblèmes de rang.
- Logo Quiz Me redessiné en SVG d'après le logo fourni ; favicon.
- Layout : sidebar réductible (état mémorisé), header avec recherche instantanée (raccourci `/`), solde QP, notifications, menu du compte ; navigation mobile avec feuille « Plus ».
- Pages : Accueil, Explorer, Thème (`/quiz/[slug]`), Profil, Paramètres, et pages « à venir » (Classements, Missions, Amis, Boutique) indiquant leur phase.
- Partie solo (`/play/[slug]`) : API serveur autoritaire, chronomètre serveur, score 500–1000, réponses verrouillées, révélation, résultats et récapitulatif.
- Sélection des questions configurable (distribution, repli, anti-répétition).
- Données de démo : 11 catégories, 12 thèmes, 192 questions ; 6 joueurs fictifs étiquetés.
- 23 tests unitaires (score, sélection, moteur, progression).
- Documentation : README, CLAUDE.md, docs/*.
