import {
  Compass, Home, ShoppingBag, Settings, Swords, Target, Trophy, User, Users,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  /** Roadmap phase delivering the feature; undefined = available now. */
  comingInPhase?: number;
}

export const PRIMARY_NAV: NavItem[] = [
  { href: "/", label: "Accueil", icon: Home },
  { href: "/explore", label: "Explorer", icon: Compass },
  { href: "/leaderboards", label: "Classements", icon: Trophy, comingInPhase: 5 },
  { href: "/missions", label: "Missions", icon: Target, comingInPhase: 6 },
  { href: "/friends", label: "Amis", icon: Users, comingInPhase: 7 },
  { href: "/shop", label: "Boutique", icon: ShoppingBag, comingInPhase: 6 },
];

export const ACCOUNT_NAV: NavItem[] = [
  { href: "/profile", label: "Mon profil", icon: User },
  { href: "/settings", label: "Paramètres", icon: Settings },
];

/** Bottom bar on mobile: 4 destinations + "Plus". */
export const MOBILE_NAV: NavItem[] = [
  { href: "/", label: "Accueil", icon: Home },
  { href: "/explore", label: "Explorer", icon: Compass },
  { href: "/leaderboards", label: "Classements", icon: Trophy, comingInPhase: 5 },
  { href: "/profile", label: "Profil", icon: User },
];

export const DuelIcon = Swords;

export function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}
