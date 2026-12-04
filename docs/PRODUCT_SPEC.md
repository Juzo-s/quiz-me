# Quiz Me — Product & Development Specification (v0.1, résumé de référence)

> Version condensée du cahier des charges v0.1 fourni par le porteur du projet (4 décembre 2026). En cas de doute, le texte original fait foi ; toute évolution du produit doit être reportée ici.

## Vision
**Quiz Me — Know more. Play better.** Plateforme de quiz compétitive et communautaire (desktop, tablette, mobile ; FR + EN, extensible). Piliers : **connaissance, compétition, collection & progression**. Inspirations fonctionnelles : QuizUp, Discord, Linear, Steam, League of Legends — sans copier leur identité.

## Direction artistique (§3)
Dark mode par défaut + light mode ; fond sombre bleuté, accent violet/indigo, or pour le prestige ; Inter/Geist ; bordures fines ; animations courtes ; Lucide. À éviter : template SaaS générique, gradients et néons excessifs, cartes trop grandes, emojis comme icônes, textes marketing, style enfantin. Palette de référence : voir `DESIGN_SYSTEM.md`.

## Structure (§4)
Sidebar réductible (Logo, Accueil, Explorer, Classements, Missions, Amis, Boutique, Mon profil, Paramètres) ; barre inférieure sur mobile. Header : recherche globale, solde QP, notifications, avatar, menu du compte. Widget de chat discret en bas à droite, jamais pendant une partie.

## Pages
- **Accueil (§5)** : hub de découverte sans grande bannière — reprendre, populaires, favoris, nouveautés, recommandés, catégories, événements, missions, activité des amis. Cartes compactes : couverture, nom, catégorie, nb de questions, joueurs actifs (si dispo), niveau du joueur, favori.
- **Catalogue (§6)** : milliers de thèmes, 11 catégories (Anime & Manga, Gaming, Cinéma & Séries, Sport, Histoire, Géographie, Sciences, Mythologie, Musique, Culture générale, Technologie) ; recherche instantanée, filtres, tris (popularité, nouveauté, alphabétique), favoris, historique, pagination. **Contenu administrable, jamais codé en dur.**
- **Thème (§7)** `/quiz/<slug>` : bannière, description, stats globales et personnelles (niveau, XP, rang, record, parties, victoires), favoris, modes Solo / Duel 1v1 / Survie, aperçu du classement et des récompenses.

## Gameplay
- **Solo (§8)** : 8 questions, 4 réponses, 10 s, décompte 3 s, réponse définitive, révélation, points, résultats ; paramètres configurables ; touches 1–4.
- **Score (§9)** : 500 à 1000 points selon la vitesse, 0 si faux ou hors délai ; max 8 000 ; **calculé et validé par le serveur**.
- **Duel 1v1 (§10)** : matchmaking par thème et niveau, élargissement progressif ; mêmes questions, même ordre, même temps ; question suivante quand les deux ont répondu ou temps écoulé ; révélation après clôture pour les deux ; égalité possible ; écran de fin (score, bonnes réponses, temps moyen, XP, MMR, missions, récompenses ; revanche, ami, profil, rejouer). Reconnexion, abandon, forfait, anti-duplication des récompenses. **Aucun bot non signalé.**
- **Survie (§11)** : 3 vies, difficulté croissante, pas de doublon, classement dédié, fin propre si la banque est épuisée.

## Banque de questions (§12)
Créée uniquement par l'équipe. Champs : id, thème, sous-catégorie, énoncé, 4 réponses, bonne réponse, difficulté (facile/moyen/difficile/expert), image, explication, source, langue, statut, dates. Sélection 2/3/2/1 configurable, aléatoire, sans doublon, limitant les répétitions, réponses mélangées, questions désactivées exclues, versions conservées pour l'historique. **Jamais de bonne réponse envoyée avant la clôture.** Import CSV/JSON.

## Progression (§13–14)
Score de partie ≠ XP globale ≠ XP thématique ≠ MMR (par thème, duels classés uniquement) ≠ Quiz Points (monnaie cosmétique). Formules centralisées. Rangs : Bronze, Argent, Or, Platine, Diamant, Maître, Grand Maître, Légende ; Elo configurable, départ 1000 ; duels amicaux sans effet ; rang indépendant de l'XP.

## Classements (§15)
Types : XP globale, XP thématique, MMR, victoires, meilleur score solo, record survie. Périodes : hebdo, mensuelle, saison, historique. Zones : monde, continent, pays (choisi par le joueur, changements limités). Podium, position personnelle, filtres. Récompenses historiques permanentes (« Champion du Maroc — Jujutsu Kaisen — Août 2025 »), archives.

## Profil, titres, missions, économie, social (§16–20)
Profil public personnalisable (avatar, bannière, cadre, titre, pays, niveau, bio, présence) et statistiques détaillées ; confidentialité et signalement. Titres à raretés (commun → mythique) à conditions configurables. Missions quotidiennes, hebdomadaires, permanentes, événementielles, réclamables une seule fois. QP gagnés en jouant, uniquement cosmétiques, **aucun pay-to-win, aucun paiement réel en v1**, registre de transactions. Amis (demandes, blocage, présence, invitations), chat global (invitations structurées en duel, mute, signalement, anti-spam, modération), notifications.

## Administration (§21)
Back-office sécurisé : dashboard, catégories, thèmes, questions (CRUD, import, doublons, validation), joueurs (sanctions), contenu et économie. Rôles Player, Moderator, Content Manager, Admin, Super Admin vérifiés côté serveur ; audit log.

## Technique (§22–24)
Next.js App Router, TypeScript, Tailwind, shadcn/ui, Lucide, Motion si besoin ; Node.js + Socket.IO ; PostgreSQL/Supabase (Auth, Storage) ; Redis pour matchmaking et présence ; Vercel + Railway + Supabase. Serveur autoritaire sur scores, chronos, réponses, victoires, XP, MMR, QP, récompenses, achats, permissions ; rate limiting, validation, XSS/SQLi, RLS, anti-spam, anti-farm ; transactions atomiques et idempotentes ; aucun secret côté client.

## Qualité, démo, organisation (§25–30)
États de chargement, vide, erreur, succès, connexion perdue ; responsive, accessible, clavier ; aucun bouton décoratif trompeur. Seed de démo (12 thèmes listés, questions vérifiées, profils fictifs **clairement identifiés**). Roadmap en 8 phases (voir `ROADMAP.md`). À chaque phase : implémenter, tester, builder, vérifier desktop/mobile, documenter, distinguer fait / restant. Décisions réversibles : les prendre et les documenter ; coûts, services externes, changements destructifs ou architecturaux majeurs : demander validation.

## Critères de validation (§29)
Compte et profil · recherche et sélection d'un quiz · partie solo de 8 questions · score serveur · historique après reconnexion · survie · duel réel entre deux navigateurs avec mêmes questions et résultat cohérent · XP et classement · mission · QP · achat et équipement d'un cosmétique · ami et invitation en duel · message dans le chat · nouveau thème via le back-office sans code · import de questions · back-office interdit aux non-autorisés.
