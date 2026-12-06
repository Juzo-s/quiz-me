import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { avatarUrl, isAvatarPath, newAvatarPath, providerAvatarLabel, providerAvatarUrl } from "@/lib/profile/avatar";
import { normalizeAvatar } from "@/lib/profile/avatar-image.server";
import { PROFILE_CONFIG } from "@/lib/progression/config";

const USER = "0f8fad5b-d9cb-469f-a165-70867728950e";

describe("avatar paths and URLs", () => {
  it("only accepts our own path shape", () => {
    const path = newAvatarPath(USER, "AbCdEf123_-x");
    expect(isAvatarPath(path)).toBe(true);
    expect(isAvatarPath(`${USER}/../x.webp`)).toBe(false);
    expect(isAvatarPath(`${USER}/abcdefgh.png`)).toBe(false);
    expect(isAvatarPath("https://evil.test/a.webp")).toBe(false);
    expect(isAvatarPath(null)).toBe(false);
  });

  it("builds the public Storage URL", () => {
    const path = newAvatarPath(USER, "AbCdEf123_-x");
    expect(avatarUrl("https://ref.supabase.co/", path)).toBe(
      `https://ref.supabase.co/storage/v1/object/public/avatars/${path}`,
    );
    expect(avatarUrl("https://ref.supabase.co", null)).toBeNull();
    expect(avatarUrl(null, path)).toBeNull();
  });

  it("keeps provider photos from allow-listed hosts only", () => {
    expect(providerAvatarUrl({ avatar_url: "https://cdn.discordapp.com/avatars/1/abc.png" })).toBe(
      "https://cdn.discordapp.com/avatars/1/abc.png?size=512",
    );
    expect(providerAvatarUrl({ picture: "https://pbs.twimg.com/profile_images/1/x_normal.jpg" })).toBe(
      "https://pbs.twimg.com/profile_images/1/x_400x400.jpg",
    );
    expect(providerAvatarUrl({ avatar_url: "http://cdn.discordapp.com/a.png" })).toBeNull();
    expect(providerAvatarUrl({ avatar_url: "https://169.254.169.254/latest" })).toBeNull();
    expect(providerAvatarUrl({ avatar_url: "https://cdn.discordapp.com.evil.test/a.png" })).toBeNull();
    expect(providerAvatarUrl({ avatar_url: "https://cdn.discordapp.com:8443/a.png" })).toBeNull();
    expect(providerAvatarUrl({ avatar_url: "not a url" })).toBeNull();
    expect(providerAvatarUrl(null)).toBeNull();
    expect(providerAvatarLabel("https://cdn.discordapp.com/a.png")).toBe("Discord");
  });
});

describe("normalizeAvatar", () => {
  const size = PROFILE_CONFIG.avatar.storedSize;
  const photo = (format: "jpeg" | "png" | "gif", w = 640, h = 480) =>
    sharp({ create: { width: w, height: h, channels: 3, background: { r: 200, g: 40, b: 90 } } })
      .withExif({ IFD0: { Make: "TestCam", Copyright: "secret" } })
      .toFormat(format)
      .toBuffer();

  it("re-encodes to a square WebP without metadata", async () => {
    const r = await normalizeAvatar(await photo("jpeg"));
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    const meta = await sharp(r.data).metadata();
    expect(meta.format).toBe("webp");
    expect([meta.width, meta.height]).toEqual([size, size]);
    expect(meta.exif).toBeUndefined();
  });

  it("accepts PNG and refuses other formats, junk and oversize files", async () => {
    expect((await normalizeAvatar(await photo("png", 300, 900))).ok).toBe(true);
    expect(await normalizeAvatar(await photo("gif"))).toEqual({ ok: false, error: "unsupported" });
    expect(await normalizeAvatar(new TextEncoder().encode("<svg onload=alert(1)>"))).toEqual({ ok: false, error: "not_an_image" });
    expect(await normalizeAvatar(new Uint8Array(0))).toEqual({ ok: false, error: "not_an_image" });
    expect(await normalizeAvatar(new Uint8Array(PROFILE_CONFIG.avatar.maxUploadBytes + 1))).toEqual({ ok: false, error: "too_large" });
  });
});
