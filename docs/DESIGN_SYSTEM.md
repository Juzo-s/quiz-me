# Design system

Sources : `src/app/globals.css` (tokens), `src/components/ui/*` (composants), `src/components/brand/*`.

## Principes
Sobre, dense, premium. Dark mode par défaut. Bordures fines, coins légèrement arrondis, animations courtes (≤ 300 ms) et désactivées si `prefers-reduced-motion`. Pas de néon, pas de gradients décoratifs, pas d'emoji comme icône.

## Couleurs (tokens Tailwind)

| Token | Sombre | Clair | Usage |
|---|---|---|---|
| `bg` | #0D0F14 | #F5F6FA | Fond de page |
| `sidebar` | #11141B | #FFFFFF | Barre latérale, nav mobile |
| `surface` | #181C25 | #FFFFFF | Cartes |
| `surface-hover` | #202532 | #F0F1F6 | Survol, pistes |
| `surface-sunken` | #12151C | #ECEEF4 | Champs, encarts |
| `border` / `border-strong` | #292E3A / #383E4D | #E2E4EB / #CFD3DD | Bordures |
| `primary` / `primary-hover` | #8B5CF6 / #7C3AED | #7C3AED / #6D28D9 | Accent |
| `fg` / `muted` / `subtle` | #F4F4F5 / #9299AA / #646B7C | #12141A / #5D6474 / #8A91A1 | Texte |
| `success` · `error` · `legendary` | #22C55E · #EF4444 · #EAB308 | | États, prestige |

Variantes `*-soft` : fonds teintés à ~14 % pour badges et états.

## Typographie
Geist (sans) et Geist Mono (chiffres, raccourcis). Titres de page 24 px semi-gras, sections 16 px, corps 14 px, méta 12–13 px. Chiffres en `tabular-nums`.

## Espacements et rayons
Échelle Tailwind (4 px). Sections espacées de 40 px, cartes de 12 px. Rayons : `sm` 6, `md` 8, `lg` 10, `xl` 14.

## Composants
`Button` (primary, secondary, outline, ghost, danger, legendary ; sm/md/lg/icon), `Badge`, `Card`, `Input`, `Kbd`, `Avatar`, `ProgressBar`, `Skeleton`, `EmptyState`, `DropdownMenu`, `Popover`, `Tooltip`, `Sheet` (mobile).
Domaine : `QuizCard`, `ThemeCover`, `RankEmblem`, `FavoriteButton`, `ThemeLevelChip`, `ComingSoon`.

## Marque
Logo redessiné en vecteur à partir du logo fourni (`docs/brand/quizme-logo-source.png`) : « Q » en bulle de dialogue contenant un « ? », « Me » en violet couronné d'or. `QMark` sert de version compacte (sidebar réduite, mobile), l'icône du site est la même bulle sur tuile violette.

## Couvertures de thème
Générées : teinte du thème + motif (grille, points, diagonales, anneaux, vagues, hexagones) + icône Lucide + initiales. Aucune illustration tierce.

## Rangs
Emblèmes fournis par le porteur du projet (`docs/brand/ranks-source.png`), détourés en PNG transparents dans `public/ranks/` (256 px). Le libellé vient toujours du site (`RANKS` dans `src/lib/progression/config.ts`), jamais de l'image. En mode clair, l'emblème est posé sur un petit fond sombre (`bg-emblem-backdrop`) car l'illustration est conçue pour un fond sombre. « Non classé » reste un contour en pointillés.

## États
Chaque écran gère : chargement (squelettes), vide (`EmptyState`), erreur (`error.tsx`, écran d'erreur de jeu avec « Réessayer »), désactivé (avec la phase indiquée).
