-- Quiz Me — Phase 6: missions, Quiz Points, cosmetics (profile frames and titles).
--
-- Mission rules live in code (src/lib/progression/missions-config.ts). The
-- database keeps each player's counters, an idempotent QP ledger, owned
-- cosmetics and the equipped frame and title. All writes go through the server
-- (service role); the browser can only read its own rows.

-- Counters of one player (day, week, lifetime, per theme). Optimistic locking on `revision`.
create table public.player_progress (
  user_id uuid primary key references auth.users (id) on delete cascade,
  state jsonb not null,
  revision integer not null default 0,
  updated_at timestamptz not null default now()
);

-- Every QP movement. `ref` is unique per player: a reward can only be credited once.
create table public.qp_ledger (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  ref text not null,
  amount integer not null,
  reason text not null,
  created_at timestamptz not null default now(),
  constraint qp_ledger_ref_unique unique (user_id, ref)
);
create index qp_ledger_recent on public.qp_ledger (user_id, created_at desc);

create table public.user_wallets (
  user_id uuid primary key references auth.users (id) on delete cascade,
  balance bigint not null default 0 check (balance >= 0),
  lifetime_earned bigint not null default 0,
  updated_at timestamptz not null default now()
);

-- Frames (`frame:<id>`) and titles (`title:<id>`) a player owns.
create table public.user_cosmetics (
  user_id uuid not null references auth.users (id) on delete cascade,
  cosmetic_id text not null,
  source text not null,
  unlocked_at timestamptz not null default now(),
  primary key (user_id, cosmetic_id)
);

alter table public.profiles
  add column equipped_frame text,
  add column equipped_title text;

-- Credits a reward once: QP, optional XP and cosmetics. Returns false if `p_ref`
-- was already credited to this player. Called by the server only.
create or replace function public.grant_reward(
  p_user uuid, p_ref text, p_qp integer, p_xp integer, p_cosmetics text[], p_reason text
) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  if p_qp < 0 or p_xp < 0 then
    raise exception 'grant_reward: negative amount';
  end if;
  insert into public.qp_ledger (user_id, ref, amount, reason) values (p_user, p_ref, p_qp, p_reason)
  on conflict (user_id, ref) do nothing;
  if not found then
    return false;
  end if;

  if p_qp > 0 then
    insert into public.user_wallets as w (user_id, balance, lifetime_earned) values (p_user, p_qp, p_qp)
    on conflict (user_id) do update set
      balance = w.balance + excluded.balance,
      lifetime_earned = w.lifetime_earned + excluded.lifetime_earned,
      updated_at = now();
  end if;

  if p_xp > 0 then
    update public.user_statistics set xp = xp + p_xp, updated_at = now() where user_id = p_user;
  end if;

  insert into public.user_cosmetics (user_id, cosmetic_id, source)
  select p_user, c, p_ref from unnest(coalesce(p_cosmetics, '{}')) as c
  on conflict do nothing;

  return true;
end $$;

-- Distinct questions of a theme this player has answered correctly, and the
-- theme's published question count (theme mastery, "Maître" tier).
create or replace function public.theme_mastery_counts(p_user uuid, p_theme text)
returns table (distinct_correct integer, total integer)
language sql stable security definer set search_path = '' as $$
  select
    (select count(distinct mq.question_id)::integer
       from public.match_answers ma
       join public.match_questions mq on mq.match_id = ma.match_id and mq.question_index = ma.question_index
       join public.match_players mp on mp.match_id = ma.match_id and mp.user_id = ma.user_id
      where ma.user_id = p_user and ma.correct and mp.theme_id = p_theme),
    (select count(*)::integer from public.questions q where q.theme_id = p_theme and q.status = 'published');
$$;

-- Lifetime perfect games per theme (used once to seed `player_progress` for
-- players who already have games).
create or replace function public.theme_perfect_counts(p_user uuid)
returns table (theme_id text, perfect integer)
language sql stable security definer set search_path = '' as $$
  select mp.theme_id, count(*)::integer
    from public.match_players mp
   where mp.user_id = p_user and mp.correct_count = mp.question_count
   group by mp.theme_id;
$$;

revoke execute on function public.grant_reward(uuid, text, integer, integer, text[], text) from public, anon, authenticated;
revoke execute on function public.theme_mastery_counts(uuid, text) from public, anon, authenticated;
revoke execute on function public.theme_perfect_counts(uuid) from public, anon, authenticated;

-- Row Level Security
alter table public.player_progress enable row level security;
alter table public.qp_ledger enable row level security;
alter table public.user_wallets enable row level security;
alter table public.user_cosmetics enable row level security;

create policy "own progress" on public.player_progress for select to authenticated using (user_id = (select auth.uid()));
create policy "own ledger" on public.qp_ledger for select to authenticated using (user_id = (select auth.uid()));
create policy "own wallet" on public.user_wallets for select to authenticated using (user_id = (select auth.uid()));
-- Owned cosmetics are public (profile showcase).
create policy "cosmetics are public" on public.user_cosmetics for select to anon, authenticated using (true);

revoke insert, update, delete, truncate on public.player_progress, public.qp_ledger, public.user_wallets, public.user_cosmetics from anon, authenticated;
revoke all on public.player_progress from anon;
