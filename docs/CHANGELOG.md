# Changelog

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
