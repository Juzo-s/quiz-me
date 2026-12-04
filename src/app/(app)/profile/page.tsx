import type { Metadata } from "next";
import { GuestProfile } from "@/components/profile/guest-profile";
import { listThemes } from "@/lib/data";

export const metadata: Metadata = { title: "Mon profil" };

export default function ProfilePage() {
  const themes = listThemes().map((t) => ({ id: t.id, slug: t.slug, name: t.name, visual: t.visual }));
  return <GuestProfile themes={themes} />;
}
