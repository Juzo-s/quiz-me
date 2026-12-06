-- Quiz Me — profile photos.
--
-- Security model (same as the rest of the app)
--   * The browser never writes to Storage. It sends the photo to a Next.js
--     Server Action, which checks the session, re-encodes the image (square
--     256 px WebP, metadata such as GPS stripped) and uploads it with the
--     service role under `<user id>/<random>.webp`.
--   * `storage.objects` has RLS on and this migration adds no policy, so the
--     public key can neither upload, overwrite, delete nor list files.
--   * The bucket is public: anyone can display a photo from its URL, which is
--     what a profile picture is for.

alter table public.profiles
  add column if not exists avatar_path text
  constraint profiles_avatar_path_format
    check (avatar_path is null or avatar_path ~ '^[0-9a-f-]{36}/[A-Za-z0-9_-]{8,64}\.webp$');

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 524288, array['image/webp'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;
