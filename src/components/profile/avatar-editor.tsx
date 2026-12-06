"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { Camera, Loader2, Trash2, UserRound } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { importProviderAvatarAction, removeAvatarAction, uploadAvatarAction, type AvatarResult } from "@/lib/profile/avatar-actions";
import { providerAvatarLabel } from "@/lib/profile/avatar";
import { PROFILE_CONFIG } from "@/lib/progression/config";

const cfg = PROFILE_CONFIG.avatar;

/**
 * Centre-crops and shrinks the picked photo in the browser so the upload stays
 * small. Only a convenience: the server decodes and re-encodes it anyway.
 */
async function shrink(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  const side = Math.min(bitmap.width, bitmap.height);
  const out = Math.min(side, cfg.clientSize);
  const canvas = document.createElement("canvas");
  canvas.width = out;
  canvas.height = out;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas");
  ctx.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, out, out);
  bitmap.close();
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", 0.9));
  if (blob?.type === "image/webp") return blob;
  const jpeg = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.9));
  if (!jpeg) throw new Error("encode");
  return jpeg;
}

export function AvatarEditor({
  name, hue, avatarUrl, frameSrc, providerAvatarUrl,
}: {
  name: string;
  hue: number;
  avatarUrl: string | null;
  frameSrc: string | null;
  providerAvatarUrl: string | null;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [pending, start] = useTransition();
  const [draft, setDraft] = useState<{ blob: Blob; url: string } | null>(null);
  const [status, setStatus] = useState<AvatarResult | null>(null);

  useEffect(() => () => { if (draft) URL.revokeObjectURL(draft.url); }, [draft]);

  const pick = async (file: File | undefined) => {
    if (input.current) input.current.value = "";
    if (!file) return;
    if (!(cfg.acceptedTypes as readonly string[]).includes(file.type)) {
      return setStatus({ ok: false, message: "Format non pris en charge (JPEG, PNG ou WebP)." });
    }
    if (file.size > cfg.maxPickBytes) {
      return setStatus({ ok: false, message: `Image trop lourde (${Math.round(cfg.maxPickBytes / 1024 / 1024)} Mo max).` });
    }
    try {
      const blob = await shrink(file);
      if (blob.size > cfg.maxUploadBytes) return setStatus({ ok: false, message: "Image trop lourde après réduction." });
      setStatus(null);
      setDraft({ blob, url: URL.createObjectURL(blob) });
    } catch {
      setStatus({ ok: false, message: "Ce fichier n'est pas une image lisible." });
    }
  };

  const run = (action: () => Promise<AvatarResult>) =>
    start(async () => {
      const r = await action();
      setStatus(r);
      if (r.ok) setDraft(null);
    });

  const save = () => {
    if (!draft) return;
    const fd = new FormData();
    fd.append("photo", draft.blob, draft.blob.type === "image/webp" ? "photo.webp" : "photo.jpg");
    run(() => uploadAvatarAction(fd));
  };

  const shown = draft?.url ?? avatarUrl;

  return (
    <section aria-labelledby="photo" className="space-y-3">
      <h2 id="photo" className="flex items-center gap-2 text-base font-semibold">
        Photo de profil {pending && <Loader2 className="size-3.5 animate-spin text-muted" />}
      </h2>
      <div className="flex flex-col gap-4 rounded-lg border border-border bg-surface p-4 sm:flex-row sm:items-center">
        <div className="flex size-24 shrink-0 items-center justify-center self-center sm:self-auto">
          <Avatar name={name} hue={hue} size="xl" src={shown} frameSrc={frameSrc} />
        </div>
        <div className="min-w-0 flex-1 space-y-3">
          <p className="text-[13px] text-muted">
            {draft
              ? "Aperçu avec ton cadre. Enregistre pour l'afficher sur ton profil."
              : "JPEG, PNG ou WebP. La photo est recadrée en carré et ton cadre équipé reste affiché par-dessus."}
          </p>
          <input
            ref={input}
            type="file"
            accept={cfg.acceptedTypes.join(",")}
            className="sr-only"
            tabIndex={-1}
            aria-hidden="true"
            onChange={(e) => pick(e.target.files?.[0])}
          />
          <div className="flex flex-wrap gap-2">
            {draft ? (
              <>
                <Button size="sm" onClick={save} disabled={pending}>Enregistrer</Button>
                <Button size="sm" variant="ghost" onClick={() => setDraft(null)} disabled={pending}>Annuler</Button>
              </>
            ) : (
              <>
                <Button size="sm" variant="secondary" onClick={() => input.current?.click()} disabled={pending}>
                  <Camera /> {avatarUrl ? "Changer la photo" : "Ajouter une photo"}
                </Button>
                {providerAvatarUrl && (
                  <Button size="sm" variant="outline" onClick={() => run(importProviderAvatarAction)} disabled={pending}>
                    <UserRound /> Photo {providerAvatarLabel(providerAvatarUrl)}
                  </Button>
                )}
                {avatarUrl && (
                  <Button size="sm" variant="ghost" onClick={() => run(removeAvatarAction)} disabled={pending}>
                    <Trash2 /> Retirer
                  </Button>
                )}
              </>
            )}
          </div>
          {status && (
            <p role="status" className={status.ok ? "text-[13px] text-success" : "text-[13px] text-error"}>{status.message}</p>
          )}
        </div>
      </div>
    </section>
  );
}
