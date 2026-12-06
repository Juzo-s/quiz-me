"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { getAccount } from "@/lib/auth/session";
import { PROFILE_CONFIG } from "@/lib/progression/config";
import { getAdminClient } from "@/lib/supabase/server";
import { AVATAR_BUCKET, isAvatarPath, newAvatarPath } from "./avatar";
import { normalizeAvatar, type AvatarImageError } from "./avatar-image.server";

/**
 * Profile photo Server Actions. The browser only sends bytes; the server checks
 * the session, re-encodes the image and writes Storage with the service role.
 */

export interface AvatarResult {
  ok: boolean;
  message: string;
}

const cfg = PROFILE_CONFIG.avatar;
const MAX_MB = Math.round(cfg.maxUploadBytes / 1024 / 1024);

const IMAGE_ERRORS: Record<AvatarImageError, string> = {
  too_large: `Image trop lourde (${MAX_MB} Mo max).`,
  not_an_image: "Ce fichier n'est pas une image lisible.",
  unsupported: "Format non pris en charge (JPEG, PNG ou WebP).",
};

const NOT_SIGNED_IN: AvatarResult = { ok: false, message: "Connecte-toi pour changer ta photo." };
const FAILED: AvatarResult = { ok: false, message: "Impossible d'enregistrer la photo. Réessaie." };

async function signedInUser() {
  const account = await getAccount();
  return account.status === "signed_in" ? account : null;
}

async function currentPath(userId: string): Promise<string | null> {
  const { data, error } = await getAdminClient().from("profiles").select("avatar_path").eq("id", userId).maybeSingle();
  if (error) throw new Error(`profiles.avatar_path: ${error.message}`);
  return isAvatarPath(data?.avatar_path) ? data.avatar_path : null;
}

/** Stores the normalized image, points the profile at it, then deletes the previous file. */
async function save(userId: string, image: Buffer): Promise<AvatarResult> {
  const db = getAdminClient();
  const previous = await currentPath(userId);
  const path = newAvatarPath(userId, randomBytes(12).toString("base64url"));
  const up = await db.storage.from(AVATAR_BUCKET).upload(path, image, {
    contentType: "image/webp",
    cacheControl: "31536000",
    upsert: false,
  });
  if (up.error) {
    console.error("avatar upload", up.error);
    return FAILED;
  }
  const { error } = await db.from("profiles").update({ avatar_path: path }).eq("id", userId);
  if (error) {
    console.error("avatar profile update", error);
    await db.storage.from(AVATAR_BUCKET).remove([path]);
    return FAILED;
  }
  if (previous && previous.startsWith(`${userId}/`)) await db.storage.from(AVATAR_BUCKET).remove([previous]);
  revalidatePath("/", "layout");
  return { ok: true, message: "Photo mise à jour" };
}

export async function uploadAvatarAction(fd: FormData): Promise<AvatarResult> {
  try {
    const account = await signedInUser();
    if (!account) return NOT_SIGNED_IN;
    const file = fd.get("photo");
    if (!(file instanceof File)) return { ok: false, message: "Choisis une image." };
    if (file.size > cfg.maxUploadBytes) return { ok: false, message: IMAGE_ERRORS.too_large };
    const image = await normalizeAvatar(new Uint8Array(await file.arrayBuffer()));
    if (!image.ok) return { ok: false, message: IMAGE_ERRORS[image.error] };
    return await save(account.userId, image.data);
  } catch (err) {
    console.error("uploadAvatarAction", err);
    return FAILED;
  }
}

/** Copies the photo of the sign-in provider (Discord, Google, X). Only from allow-listed hosts. */
export async function importProviderAvatarAction(): Promise<AvatarResult> {
  try {
    const account = await signedInUser();
    if (!account) return NOT_SIGNED_IN;
    const url = account.providerAvatarUrl;
    if (!url) return { ok: false, message: "Aucune photo trouvée sur ton compte de connexion." };
    const res = await fetch(url, { redirect: "error", signal: AbortSignal.timeout(8000), cache: "no-store" });
    if (!res.ok) return { ok: false, message: "Photo introuvable chez le service de connexion." };
    const declared = Number(res.headers.get("content-length") ?? 0);
    if (declared > cfg.maxUploadBytes) return { ok: false, message: IMAGE_ERRORS.too_large };
    const bytes = new Uint8Array(await res.arrayBuffer());
    const image = await normalizeAvatar(bytes);
    if (!image.ok) return { ok: false, message: IMAGE_ERRORS[image.error] };
    return await save(account.userId, image.data);
  } catch (err) {
    console.error("importProviderAvatarAction", err);
    return FAILED;
  }
}

export async function removeAvatarAction(): Promise<AvatarResult> {
  try {
    const account = await signedInUser();
    if (!account) return NOT_SIGNED_IN;
    const db = getAdminClient();
    const previous = await currentPath(account.userId);
    const { error } = await db.from("profiles").update({ avatar_path: null }).eq("id", account.userId);
    if (error) throw new Error(error.message);
    if (previous && previous.startsWith(`${account.userId}/`)) await db.storage.from(AVATAR_BUCKET).remove([previous]);
    revalidatePath("/", "layout");
    return { ok: true, message: "Photo retirée" };
  } catch (err) {
    console.error("removeAvatarAction", err);
    return FAILED;
  }
}
