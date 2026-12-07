import Link from "next/link";
import type { Profile } from "@/lib/auth/session";
import { ROLE_LABEL, topRole, type Role } from "@/lib/auth/roles";
import { countryName } from "@/lib/countries";
import type { PlayerOverview } from "@/lib/player/overview.server";
import { levelFromXp } from "@/lib/progression/config";
import { formatNumber } from "@/lib/utils";
import { AvatarEditor } from "./avatar-editor";
import { CosmeticsPicker, type FrameEntry } from "./cosmetics-picker";
import { FavoritesFromDevice } from "./favorites-from-device";
import { ProfileView, type ThemeRef } from "./profile-view";

export interface ProfileCosmetics {
  frames: FrameEntry[];
  titles: Array<{ id: string; label: string }>;
  equippedFrame: string | null;
  equippedTitle: string | null;
}

export function AccountProfile({
  profile, roles, overview, themes, cosmetics, providerAvatarUrl, photosEnabled,
}: {
  profile: Profile;
  roles: Role[];
  overview: PlayerOverview;
  themes: ThemeRef[];
  cosmetics: ProfileCosmetics | null;
  providerAvatarUrl: string | null;
  /** False until the avatars migration has run: the editor stays hidden instead of failing. */
  photosEnabled: boolean;
}) {
  const equippedFrame = cosmetics?.frames.find((f) => f.id === cosmetics.equippedFrame);
  const equippedTitle = cosmetics?.titles.find((t) => t.id === cosmetics.equippedTitle);
  const byId = new Map(themes.map((t) => [t.id, t]));
  const s = overview.stats;
  const role = topRole(roles);
  const since = new Intl.DateTimeFormat("fr-FR", { month: "long", year: "numeric" }).format(new Date(profile.createdAt));

  return (
    <ProfileView
      name={profile.username}
      avatarHue={profile.avatarHue}
      avatarSrc={profile.avatarUrl}
      photoSlot={photosEnabled && (
        <AvatarEditor
          name={profile.username}
          hue={profile.avatarHue}
          avatarUrl={profile.avatarUrl}
          frameSrc={equippedFrame?.src ?? null}
          providerAvatarUrl={providerAvatarUrl}
        />
      )}
      frameSrc={equippedFrame?.src ?? null}
      title={equippedTitle?.label}
      cosmeticsSlot={cosmetics && <CosmeticsPicker {...cosmetics} />}
      badge={ROLE_LABEL[role]}
      subtitle={`${countryName(profile.countryCode)} · Membre depuis ${since}`}
      level={levelFromXp(s.xp)}
      stats={[
        ["Parties jouées", formatNumber(s.games)],
        ["Bonnes réponses", formatNumber(s.correct)],
        ["Précision", s.answered ? `${Math.round((s.correct / s.answered) * 100)} %` : "—"],
        ["Temps moyen", s.averageResponseTime === null ? "—" : `${s.averageResponseTime.toFixed(1).replace(".", ",")} s`],
        ["Parties parfaites", formatNumber(s.perfectGames)],
        ["Meilleur score", s.games ? formatNumber(s.bestScore) : "—"],
        ["Thèmes joués", formatNumber(s.themesPlayed)],
        ["Record survie", s.survivalBest ? formatNumber(s.survivalBest) : "—"],
      ]}
      records={overview.themes
        .filter((t) => byId.has(t.themeId))
        .map((t) => ({ theme: byId.get(t.themeId)!, games: t.games, bestScore: t.bestScore }))}
      history={overview.history.map((h) => ({
        id: h.matchId, theme: byId.get(h.themeId), mode: h.mode, correct: h.correct, total: h.total, score: h.score, playedAt: h.finishedAt,
      }))}
      historyHref="/profile/history"
      favorites={[]}
      favoritesSlot={<FavoritesFromDevice themes={themes} />}
      footer={
        <>
          Progression enregistrée sur ton compte. Les parties jouées en invité restent sur l&apos;appareil où elles ont été jouées.{" "}
          <Link href="/settings" className="hover:text-fg">Paramètres</Link>
        </>
      }
    />
  );
}
