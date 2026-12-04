-- Quiz Me — Phase 2: accounts, content, solo matches and history.
--
-- Security model
--   * The browser holds the public (anon / publishable) key. RLS decides what
--     it can read; it can write nothing directly.
--   * Every write goes through the Next.js server, which uses the service role
--     after checking the session. The service role bypasses RLS.
--   * Correct answers (`questions`, `question_options`, `matches.state`) are
--     never readable with the public key.

-- ---------------------------------------------------------------------------
-- Types
-- ---------------------------------------------------------------------------
create type public.app_role as enum ('player', 'moderator', 'content_manager', 'admin', 'super_admin');
create type public.content_status as enum ('draft', 'published', 'archived');
create type public.difficulty as enum ('easy', 'medium', 'hard', 'expert');
create type public.match_status as enum ('ready', 'in_progress', 'finished', 'abandoned');

create or replace function public.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end $$;

-- ---------------------------------------------------------------------------
-- Users
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text not null,
  country_code char(2) not null,
  avatar_hue smallint not null default 262 check (avatar_hue between 0 and 359),
  bio text check (char_length(bio) <= 280),
  country_changed_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_username_format check (username ~ '^[A-Za-z0-9_]{3,20}$'),
  constraint profiles_country_format check (country_code ~ '^[A-Z]{2}$')
);
create unique index profiles_username_unique on public.profiles (lower(username));
create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

create table public.user_roles (
  user_id uuid not null references auth.users (id) on delete cascade,
  role public.app_role not null,
  granted_at timestamptz not null default now(),
  granted_by uuid references auth.users (id) on delete set null,
  primary key (user_id, role)
);

-- Every new account is a player.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.user_roles (user_id, role) values (new.id, 'player') on conflict do nothing;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.has_role(p_user uuid, p_role public.app_role) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.user_roles where user_id = p_user and role = p_role);
$$;

create table public.user_statistics (
  user_id uuid primary key references auth.users (id) on delete cascade,
  games_played integer not null default 0,
  total_score bigint not null default 0,
  best_score integer not null default 0,
  correct_answers integer not null default 0,
  answered_questions integer not null default 0,
  perfect_games integer not null default 0,
  xp bigint not null default 0,
  last_played_at timestamptz,
  updated_at timestamptz not null default now()
);

create table public.user_theme_statistics (
  user_id uuid not null references auth.users (id) on delete cascade,
  theme_id text not null,
  games_played integer not null default 0,
  best_score integer not null default 0,
  correct_answers integer not null default 0,
  answered_questions integer not null default 0,
  xp bigint not null default 0,
  last_played_at timestamptz,
  primary key (user_id, theme_id)
);

-- ---------------------------------------------------------------------------
-- Content (ids are readable text so the demo seed keeps stable ids)
-- ---------------------------------------------------------------------------
create table public.categories (
  id text primary key default gen_random_uuid()::text,
  slug text not null unique,
  name text not null,
  description text not null default '',
  icon text not null,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger categories_updated_at before update on public.categories
  for each row execute function public.set_updated_at();

create table public.quiz_themes (
  id text primary key default gen_random_uuid()::text,
  slug text not null unique,
  category_id text not null references public.categories (id),
  name text not null,
  short_description text not null default '',
  description text not null default '',
  visual jsonb not null,
  image_url text,
  status public.content_status not null default 'draft',
  is_featured boolean not null default false,
  popularity integer not null default 0,
  mode_solo boolean not null default true,
  mode_duel boolean not null default true,
  mode_survival boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index quiz_themes_category on public.quiz_themes (category_id, status);
create trigger quiz_themes_updated_at before update on public.quiz_themes
  for each row execute function public.set_updated_at();

alter table public.user_theme_statistics
  add constraint user_theme_statistics_theme_fk foreign key (theme_id) references public.quiz_themes (id) on delete cascade;

create table public.questions (
  id text primary key default gen_random_uuid()::text,
  theme_id text not null references public.quiz_themes (id) on delete cascade,
  subcategory text,
  prompt text not null check (char_length(prompt) between 5 and 300),
  difficulty public.difficulty not null,
  image_url text,
  explanation text,
  source text not null check (char_length(source) > 0),
  locale text not null default 'fr' check (locale in ('fr', 'en')),
  status public.content_status not null default 'draft',
  version integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index questions_bank on public.questions (theme_id, status, difficulty);
create trigger questions_updated_at before update on public.questions
  for each row execute function public.set_updated_at();

create table public.question_options (
  id text primary key,
  question_id text not null references public.questions (id) on delete cascade,
  position smallint not null check (position between 0 and 3),
  text text not null check (char_length(text) between 1 and 120),
  is_correct boolean not null default false,
  unique (question_id, position)
);
-- Exactly one correct option per question (the "at least one" side is checked on import).
create unique index question_options_one_correct on public.question_options (question_id) where is_correct;

-- Public aggregate: how many published questions each theme has, per difficulty.
-- Security definer so the public key can count questions without reading them.
create or replace function public.theme_question_counts()
returns table (theme_id text, difficulty public.difficulty, question_count bigint)
language sql stable security definer set search_path = '' as $$
  select q.theme_id, q.difficulty, count(*)
  from public.questions q
  join public.quiz_themes t on t.id = q.theme_id and t.status = 'published'
  where q.status = 'published'
  group by q.theme_id, q.difficulty;
$$;

-- ---------------------------------------------------------------------------
-- Matches
-- ---------------------------------------------------------------------------
create table public.matches (
  id uuid primary key,
  mode text not null check (mode in ('solo')),
  theme_id text not null references public.quiz_themes (id),
  owner_id uuid references auth.users (id) on delete cascade, -- null for guests
  status public.match_status not null default 'ready',
  -- Live engine state (contains the correct answers). Server only.
  state jsonb not null,
  revision integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  finished_at timestamptz,
  expires_at timestamptz not null
);
create index matches_owner_recent on public.matches (owner_id, created_at desc);
create index matches_expiry on public.matches (expires_at) where status <> 'finished';

create table public.match_players (
  match_id uuid not null references public.matches (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  theme_id text not null references public.quiz_themes (id),
  mode text not null,
  score integer not null,
  correct_count smallint not null,
  question_count smallint not null,
  xp_earned integer not null,
  average_response_time numeric(5, 2),
  finished_at timestamptz not null default now(),
  primary key (match_id, user_id)
);
create index match_players_history on public.match_players (user_id, finished_at desc);

-- Snapshot of each question as it was played, so history survives later edits.
create table public.match_questions (
  match_id uuid not null references public.matches (id) on delete cascade,
  question_index smallint not null,
  question_id text references public.questions (id) on delete set null,
  question_version integer not null,
  snapshot jsonb not null,
  primary key (match_id, question_index)
);

create table public.match_answers (
  match_id uuid not null references public.matches (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  question_index smallint not null,
  option_id text,
  correct boolean not null,
  timed_out boolean not null,
  points integer not null,
  response_time numeric(5, 2) not null,
  served_at timestamptz,
  answered_at timestamptz,
  primary key (match_id, user_id, question_index)
);

create table public.player_question_history (
  user_id uuid not null references auth.users (id) on delete cascade,
  question_id text not null references public.questions (id) on delete cascade,
  times_seen integer not null default 1,
  last_seen_at timestamptz not null default now(),
  primary key (user_id, question_id)
);
create index player_question_history_recent on public.player_question_history (user_id, last_seen_at desc);

-- Records a finished solo match for its owner. Idempotent: a second call for the
-- same match changes nothing and returns false. Called by the server only.
create or replace function public.record_solo_result(p_match_id uuid, p_result jsonb) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  v_match public.matches%rowtype;
  v_score integer := (p_result->>'score')::integer;
  v_correct integer := (p_result->>'correctCount')::integer;
  v_total integer := (p_result->>'questionCount')::integer;
  v_xp integer := (p_result->>'xp')::integer;
  v_now timestamptz := now();
  q jsonb;
begin
  select * into v_match from public.matches where id = p_match_id for update;
  if not found or v_match.owner_id is null then
    return false;
  end if;

  insert into public.match_players (match_id, user_id, theme_id, mode, score, correct_count, question_count, xp_earned, average_response_time, finished_at)
  values (p_match_id, v_match.owner_id, v_match.theme_id, v_match.mode, v_score, v_correct, v_total, v_xp,
          nullif(p_result->>'averageResponseTime', '')::numeric, v_now)
  on conflict do nothing;
  if not found then
    return false;
  end if;

  for q in select * from jsonb_array_elements(p_result->'questions') loop
    insert into public.match_questions (match_id, question_index, question_id, question_version, snapshot)
    values (p_match_id, (q->>'index')::smallint, q->>'questionId', (q->>'questionVersion')::integer, q->'snapshot');

    insert into public.match_answers (match_id, user_id, question_index, option_id, correct, timed_out, points, response_time, served_at, answered_at)
    values (p_match_id, v_match.owner_id, (q->>'index')::smallint, q->>'optionId', (q->>'correct')::boolean,
            (q->>'timedOut')::boolean, (q->>'points')::integer, (q->>'responseTime')::numeric,
            to_timestamp((q->>'servedAt')::double precision / 1000), to_timestamp((q->>'answeredAt')::double precision / 1000));

    insert into public.player_question_history as h (user_id, question_id, last_seen_at)
    values (v_match.owner_id, q->>'questionId', v_now)
    on conflict (user_id, question_id) do update set times_seen = h.times_seen + 1, last_seen_at = v_now;
  end loop;

  insert into public.user_statistics as s (user_id, games_played, total_score, best_score, correct_answers, answered_questions, perfect_games, xp, last_played_at)
  values (v_match.owner_id, 1, v_score, v_score, v_correct, v_total, (v_correct = v_total)::int, v_xp, v_now)
  on conflict (user_id) do update set
    games_played = s.games_played + 1,
    total_score = s.total_score + excluded.total_score,
    best_score = greatest(s.best_score, excluded.best_score),
    correct_answers = s.correct_answers + excluded.correct_answers,
    answered_questions = s.answered_questions + excluded.answered_questions,
    perfect_games = s.perfect_games + excluded.perfect_games,
    xp = s.xp + excluded.xp,
    last_played_at = v_now,
    updated_at = v_now;

  insert into public.user_theme_statistics as t (user_id, theme_id, games_played, best_score, correct_answers, answered_questions, xp, last_played_at)
  values (v_match.owner_id, v_match.theme_id, 1, v_score, v_correct, v_total, v_xp, v_now)
  on conflict (user_id, theme_id) do update set
    games_played = t.games_played + 1,
    best_score = greatest(t.best_score, excluded.best_score),
    correct_answers = t.correct_answers + excluded.correct_answers,
    answered_questions = t.answered_questions + excluded.answered_questions,
    xp = t.xp + excluded.xp,
    last_played_at = v_now;

  return true;
end $$;

-- Deletes unfinished matches past their expiry (call from a scheduled job later).
create or replace function public.purge_expired_matches() returns integer
language sql security definer set search_path = '' as $$
  with d as (
    delete from public.matches where expires_at < now() and (status <> 'finished' or owner_id is null) returning 1
  ) select count(*)::integer from d;
$$;

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.user_statistics enable row level security;
alter table public.user_theme_statistics enable row level security;
alter table public.categories enable row level security;
alter table public.quiz_themes enable row level security;
alter table public.questions enable row level security;
alter table public.question_options enable row level security;
alter table public.matches enable row level security;
alter table public.match_players enable row level security;
alter table public.match_questions enable row level security;
alter table public.match_answers enable row level security;
alter table public.player_question_history enable row level security;

-- Public profiles and statistics (leaderboards and profile pages).
create policy "profiles are public" on public.profiles for select to anon, authenticated using (true);
create policy "statistics are public" on public.user_statistics for select to anon, authenticated using (true);
create policy "theme statistics are public" on public.user_theme_statistics for select to anon, authenticated using (true);

-- A user sees their own roles.
create policy "own roles" on public.user_roles for select to authenticated using (user_id = (select auth.uid()));

-- Published content is public; staff see drafts.
create policy "active categories are public" on public.categories for select to anon, authenticated
  using (is_active or public.has_role((select auth.uid()), 'content_manager') or public.has_role((select auth.uid()), 'admin'));
create policy "published themes are public" on public.quiz_themes for select to anon, authenticated
  using (status = 'published' or public.has_role((select auth.uid()), 'content_manager') or public.has_role((select auth.uid()), 'admin'));
-- questions / question_options: no policy on purpose. Only the server reads them.

-- A player sees their own finished matches.
create policy "own match results" on public.match_players for select to authenticated using (user_id = (select auth.uid()));
create policy "own match questions" on public.match_questions for select to authenticated
  using (exists (select 1 from public.match_players p where p.match_id = match_questions.match_id and p.user_id = (select auth.uid())));
create policy "own match answers" on public.match_answers for select to authenticated using (user_id = (select auth.uid()));
create policy "own question history" on public.player_question_history for select to authenticated using (user_id = (select auth.uid()));
-- matches: no policy. Live state holds the correct answers.

-- Defence in depth: the public roles can never write, and never touch answers or live matches.
revoke insert, update, delete, truncate on all tables in schema public from anon, authenticated;
revoke all on public.questions, public.question_options, public.matches from anon, authenticated;
revoke execute on function public.record_solo_result(uuid, jsonb) from public, anon, authenticated;
revoke execute on function public.purge_expired_matches() from public, anon, authenticated;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
grant execute on function public.theme_question_counts() to anon, authenticated;
