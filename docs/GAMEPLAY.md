# Gameplay

Toutes les valeurs ci-dessous viennent de `src/lib/game/config.ts` et `src/lib/progression/config.ts`.

## Solo (implémenté)

- 8 questions, 4 réponses, une seule bonne, compte à rebours de 3 s.
- Chaque question s'affiche **seule pendant 1,5 s** (`readingDelayMs`), puis les réponses apparaissent et le chronomètre de 10 s démarre. Le serveur n'ouvre la fenêtre de réponse qu'après ce délai : une réponse envoyée trop tôt est refusée (`too_early`) sans être enregistrée.
- Distribution : 2 faciles, 3 moyennes, 2 difficiles, 1 experte. Si une difficulté manque, on complète avec la plus proche ; les questions vues lors des 2 dernières parties du joueur ne sont réutilisées qu'en dernier recours.
- Positions des réponses mélangées par partie ; identifiants d'options propres à la session.
- Une réponse validée est définitive. Touches 1–4 sur desktop, Entrée pour démarrer / passer.

### Score (serveur)

```
correct && t < limite : round(500 + 500 × (1 − t / limite))
sinon                 : 0
```

| Temps | 0 s | 1 s | 2 s | 5 s | 8 s | 9 s | écoulé / faux |
|---|---|---|---|---|---|---|---|
| Points | 1000 | 950 | 900 | 750 | 600 | 550 | 0 |

Maximum : 8 000 points. Le temps est mesuré par le serveur entre l'ouverture de la fenêtre de réponse (fin du temps de lecture) et la réception de la réponse ; 750 ms de marge réseau sont tolérées.

### Sons

Bruitages synthétisés en direct (Web Audio, aucun fichier audio, `src/lib/sound`) : bips du compte à rebours, apparition des réponses, tic-tac chaque seconde qui s'accélère et monte dans les 5 puis 3 dernières secondes, bonne réponse, mauvaise réponse, temps écoulé, fin de partie (selon le résultat). Bouton haut-parleur ou touche `M` pour couper ; le choix est mémorisé.

### Fin de partie

Score, bonnes réponses, temps moyen, XP gagnée, « Rejouer » et « Retour au thème ». Pas de récapitulatif question par question.

### XP

`20 (partie terminée) + 10 × bonnes réponses + 40 si partie parfaite`.
Niveau : passer du niveau n à n+1 coûte `100 × n^1.35` XP. Même formule pour le niveau global et par thème.

## Survie (implémenté)

- 3 vies. Une mauvaise réponse ou un temps écoulé coûte une vie ; la partie s'arrête à 0 vie.
- Même lecture (1,5 s), même chronomètre (10 s) et même score par question que le solo.
- Ordre : 4 faciles, 6 moyennes, 8 difficiles, 12 expertes (`GAME_CONFIG.survival.stages`), puis le reste des difficiles et expertes, puis le reste des faciles et moyennes. Une difficulté qui manque est sautée.
- Chaque question au plus une fois ; les questions vues récemment passent après les autres de même difficulté.
- Si le thème n'a plus de question, la partie se termine proprement (« Tu as répondu à toutes les questions du thème »).
- Record : le plus de bonnes réponses sur une partie (à égalité, le meilleur score). Il ne compte pas dans le meilleur score solo.
- XP : `min(400, 20 + 10 × bonnes réponses)`.
- La file de questions (ids seulement) est tirée au lancement ; chaque question est chargée quand elle est servie.

## Limites de requêtes

Dans `src/lib/security/config.ts` : lancement de partie 20/min, actions de jeu 240/min, écritures du back-office 120/min, imports 10 par 10 min. Par compte, ou par adresse IP pour un invité.

## Rangs (prévu phase 4–5)

Elo, MMR de départ 1000, K = 32. Seuls les duels classés modifient le MMR.

| Rang | MMR min |
|---|---|
| Bronze | 0 |
| Argent | 1100 |
| Or | 1250 |
| Platine | 1400 |
| Diamant | 1550 |
| Maître | 1700 |
| Grand Maître | 1850 |
| Légende | 2000 |

## Duel 1v1 et Survie

Spécifiés dans `PRODUCT_SPEC.md` §10–11. Le moteur est pur (temps et hasard injectés) pour être réutilisé par le serveur temps réel.
