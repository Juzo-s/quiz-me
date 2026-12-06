-- Quiz Me — Administration: bans, mutes, admin action log, QP adjustments, site statistics.
--
-- Everything here is written by the Next.js server (secret key) after it has
-- checked the caller's role in `user_roles`. The browser can read its own
-- restriction (to show a notice) and nothing else.

-- Ban and mute of one player. A null or past date means "not restricted".
create table public.user_restrictions (
  user_id uuid primary key references auth.users (id) on delete cascade,
  banned_until timestamptz,
  ban_reason text check (char_length(ban_reason) <= 300),
  muted_until timestamptz,
  mute_reason text check (char_length(mute_reason) <= 300),
  updated_by uuid references auth.users (id) on delete set null,
  updated_at timestamptz not null default now()
);

-- Every admin action, kept for accountability. Never shown to players.
create table public.admin_actions (
  id bigint generated always as identity primary key,
  admin_id uuid references auth.users (id) on delete set null,
  target_id uuid references auth.users (id) on delete set null,
  action text not null,
  details jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create index admin_actions_recent on public.admin_actions (created_at desc);
create index admin_actions_target on public.admin_actions (target_id, created_at desc);

-- Gives (positive) or removes (negative) QP. A removal never takes the balance
-- below zero. `p_ref` is unique per player, as for every QP movement.
-- Returns the new balance. Called by the server only.
create or replace function public.admin_adjust_qp(p_user uuid, p_amount integer, p_ref text, p_reason text)
returns bigint
language plpgsql security definer set search_path = '' as $$
declare
  v_balance bigint;
  v_amount integer := p_amount;
begin
  if p_amount = 0 or abs(p_amount) > 1000000 then
    raise exception 'admin_adjust_qp: invalid amount';
  end if;

  insert into public.user_wallets (user_id) values (p_user) on conflict do nothing;
  select balance into v_balance from public.user_wallets where user_id = p_user for update;
  if v_amount < 0 then
    v_amount := greatest(v_amount, -v_balance::integer);
  end if;

  insert into public.qp_ledger (user_id, ref, amount, reason) values (p_user, p_ref, v_amount, p_reason);
  update public.user_wallets set
    balance = balance + v_amount,
    lifetime_earned = lifetime_earned + greatest(v_amount, 0),
    updated_at = now()
  where user_id = p_user
  returning balance into v_balance;
  return v_balance;
end $$;

-- Site-wide numbers for the admin dashboard. Days follow Europe/Paris, like missions.
create or replace function public.admin_site_stats() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'players', (select count(*) from public.profiles),
    'players_24h', (select count(*) from public.profiles where created_at > now() - interval '24 hours'),
    'players_7d', (select count(*) from public.profiles where created_at > now() - interval '7 days'),
    'games', (select count(*) from public.match_players),
    'games_24h', (select count(*) from public.match_players where finished_at > now() - interval '24 hours'),
    'games_7d', (select count(*) from public.match_players where finished_at > now() - interval '7 days'),
    'started_24h', (select count(*) from public.matches where created_at > now() - interval '24 hours'),
    'guest_started_24h', (select count(*) from public.matches where owner_id is null and created_at > now() - interval '24 hours'),
    'active_24h', (select count(distinct user_id) from public.match_players where finished_at > now() - interval '24 hours'),
    'active_7d', (select count(distinct user_id) from public.match_players where finished_at > now() - interval '7 days'),
    'answers', (select coalesce(sum(answered_questions), 0) from public.user_statistics),
    'correct', (select coalesce(sum(correct_answers), 0) from public.user_statistics),
    'qp_balance', (select coalesce(sum(balance), 0) from public.user_wallets),
    'qp_earned', (select coalesce(sum(lifetime_earned), 0) from public.user_wallets),
    'banned', (select count(*) from public.user_restrictions where banned_until > now()),
    'muted', (select count(*) from public.user_restrictions where muted_until > now()),
    'themes', (select count(*) from public.quiz_themes where status = 'published'),
    'questions', (select count(*) from public.questions where status = 'published'),
    'top_themes_7d', (
      select coalesce(jsonb_agg(jsonb_build_object('theme_id', theme_id, 'games', games, 'players', players) order by games desc), '[]'::jsonb)
      from (
        select theme_id, count(*) as games, count(distinct user_id) as players
        from public.match_players
        where finished_at > now() - interval '7 days'
        group by theme_id
        order by games desc
        limit 10
      ) t
    ),
    'daily', (
      select jsonb_agg(jsonb_build_object(
        'date', d::date,
        'games', (select count(*) from public.match_players mp where (mp.finished_at at time zone 'Europe/Paris')::date = d::date),
        'players', (select count(distinct mp.user_id) from public.match_players mp where (mp.finished_at at time zone 'Europe/Paris')::date = d::date),
        'signups', (select count(*) from public.profiles p where (p.created_at at time zone 'Europe/Paris')::date = d::date)
      ) order by d)
      from generate_series((now() at time zone 'Europe/Paris')::date - 13, (now() at time zone 'Europe/Paris')::date, interval '1 day') as d
    )
  );
$$;

revoke execute on function public.admin_adjust_qp(uuid, integer, text, text) from public, anon, authenticated;
revoke execute on function public.admin_site_stats() from public, anon, authenticated;

alter table public.user_restrictions enable row level security;
alter table public.admin_actions enable row level security;

-- A player sees their own restriction (ban / mute notice). Nobody else does.
create policy "own restriction" on public.user_restrictions for select to authenticated using (user_id = (select auth.uid()));
-- admin_actions: no policy. Server only.

revoke insert, update, delete, truncate on public.user_restrictions from anon, authenticated;
revoke all on public.admin_actions from anon, authenticated;

-- ---------------------------------------------------------------------------
-- First administrator. Replace TON_PSEUDO with your pseudo before running.
-- If the pseudo does not exist, this line does nothing.
-- ---------------------------------------------------------------------------
insert into public.user_roles (user_id, role)
select id, 'super_admin' from public.profiles where lower(username) = lower('TON_PSEUDO')
on conflict do nothing;
