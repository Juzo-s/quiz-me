/**
 * Cosmetic catalogue: profile frames and titles. Ids are stored in
 * `user_cosmetics.cosmetic_id` as `frame:<id>` or `title:<id>`.
 * Client-safe.
 */
import { ACHIEVEMENTS, MASTERY_TIERS, type MasteryTierId } from "./missions-config";

/** Theme slugs that have a frame (file `public/frames/<slug>.webp`). Theme frame = Expert tier. */
export const THEME_FRAME_SLUGS: readonly string[] = [
  "anatomie", "anime", "basketball", "bleach", "cinematographie", "dc-comics", "dragon-ball",
  "esport-cs", "esport-fortnite", "esport-lol", "esport-rocket-league", "esport-valorant",
  "football", "geographie", "histoire-jeu-video", "histoire", "jujutsu-kaisen", "league-of-legends",
  "marvel", "musique", "naruto", "one-piece", "pokemon", "rap-fr", "sport", "valorant", "voiture",
];

/** Frame image size relative to the avatar it surrounds (the ring sits outside the photo). */
export const FRAME_SCALE = 1 / 0.7;

export function frameSrc(frameId: string): string | null {
  if (frameId.startsWith("theme:")) {
    const slug = frameId.slice(6);
    return THEME_FRAME_SLUGS.includes(slug) ? `/frames/${slug}.webp` : null;
  }
  return ACHIEVEMENTS.some((a) => a.frame === frameId) ? `/frames/${frameId}.webp` : null;
}

export const themeFrameId = (slug: string) => `theme:${slug}`;

export const MONTHS_FR = [
  "janvier", "février", "mars", "avril", "mai", "juin",
  "juillet", "août", "septembre", "octobre", "novembre", "décembre",
] as const;

const STREAK_TITLES: Record<string, string> = {
  "7": "Régulier",
  "100": "Inébranlable",
  "365": "Une année de quiz",
};

/**
 * Human label of a title id.
 *  - `mastery:<tier>:<themeId>` → "Expert de Football" (needs the theme name)
 *  - `ach:<achievementId>` → achievement name
 *  - `streak:<days>`
 *  - `assidu:<YYYY-MM>` → "Assidu de décembre 2026"
 */
export function titleLabel(titleId: string, themeName?: (themeId: string) => string | undefined): string | null {
  const [kind, ...rest] = titleId.split(":");
  if (kind === "mastery") {
    const [tier, themeId] = rest as [MasteryTierId, string];
    const def = MASTERY_TIERS.find((t) => t.id === tier);
    const name = themeName?.(themeId);
    return def && name ? `${def.name} de ${name}` : null;
  }
  if (kind === "ach") return ACHIEVEMENTS.find((a) => a.id === rest[0])?.name ?? null;
  if (kind === "streak") return STREAK_TITLES[rest[0]] ?? null;
  if (kind === "assidu") {
    const [y, m] = (rest[0] ?? "").split("-").map(Number);
    return MONTHS_FR[m - 1] ? `Assidu de ${MONTHS_FR[m - 1]} ${y}` : null;
  }
  return null;
}

/** Frame label for the showcase. */
export function frameLabel(frameId: string, themeNameBySlug?: (slug: string) => string | undefined): string {
  if (frameId.startsWith("theme:")) return themeNameBySlug?.(frameId.slice(6)) ?? frameId.slice(6);
  return ACHIEVEMENTS.find((a) => a.frame === frameId)?.name ?? frameId;
}
