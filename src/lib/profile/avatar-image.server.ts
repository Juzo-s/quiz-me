import "server-only";
import sharp from "sharp";
import { PROFILE_CONFIG } from "@/lib/progression/config";

const cfg = PROFILE_CONFIG.avatar;

export type AvatarImageError = "too_large" | "not_an_image" | "unsupported";

/**
 * Turns any uploaded photo into the stored format: square, centre-cropped,
 * `storedSize` px WebP, orientation applied, every metadata block (EXIF, GPS…)
 * dropped. The bytes are decoded for real, so a file that only claims to be an
 * image is refused.
 */
export async function normalizeAvatar(input: Uint8Array): Promise<{ ok: true; data: Buffer } | { ok: false; error: AvatarImageError }> {
  if (input.byteLength === 0) return { ok: false, error: "not_an_image" };
  if (input.byteLength > cfg.maxUploadBytes) return { ok: false, error: "too_large" };
  try {
    const img = sharp(input, { limitInputPixels: cfg.maxInputPixels, failOn: "error", animated: false });
    const meta = await img.metadata();
    if (!meta.format || !["jpeg", "png", "webp"].includes(meta.format)) return { ok: false, error: "unsupported" };
    const data = await img
      .rotate()
      .resize(cfg.storedSize, cfg.storedSize, { fit: "cover", position: "attention" })
      .webp({ quality: cfg.webpQuality })
      .toBuffer();
    return { ok: true, data };
  } catch {
    return { ok: false, error: "not_an_image" };
  }
}
