-- Quiz Me — Phase 3: survival mode, rate limiting, question back-office.
--
-- Run once in the Supabase SQL Editor, after the earlier migrations.
-- Safe to re-run: every statement checks what already exists.

-- ---------------------------------------------------------------------------
-- Survival mode
-- ---------------------------------------------------------------------------
alter table public.matches drop constraint if exists matches_mode_check;
alter table public.matches add constraint matches_mode_check check (mode in ('solo', 'survival'));

-- Survival records: most correct answers in one run (and that run's score).
alter table public.user_statistics
  add column if not exists survival_runs integer not null default 0,
  add column if not exists survival_best integer not null default 0,
  add column if not exists survival_best_score integer not null default 0;
alter table public.user_theme_statistics
  add column if not exists survival_runs integer not null default 0,
  add column if not exists survival_best integer not null default 0,
  add column if not exists survival_best_score integer not null default 0;

create index if not exists match_players_mode_history on public.match_players (user_id, mode, finished_at desc);

-- Records a finished match (solo or survival) for its owner. Idempotent: a
-- second call for the same match changes nothing and returns false.
-- The mode comes from `matches`, written by the server when the game started.
-- Solo feeds the best score and perfect games; survival feeds its own record.
create or replace function public.record_solo_result(p_match_id uuid, p_result jsonb) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  v_match public.matches%rowtype;
  v_score integer := (p_result->>'score')::integer;
  v_correct integer := (p_result->>'correctCount')::integer;
  v_total integer := (p_result->>'questionCount')::integer;
  v_xp integer := (p_result->>'xp')::integer;
  v_now timestamptz := now();
  v_solo boolean;
  v_run integer;
  q jsonb;
begin
  select * into v_match from public.matches where id = p_match_id for update;
  if not found or v_match.owner_id is null then
    return false;
  end if;
  v_solo := v_match.mode = 'solo';
  v_run := case when v_solo then 0 else 1 end;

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

  insert into public.user_statistics as s (user_id, games_played, total_score, best_score, correct_answers, answered_questions, perfect_games, xp, last_played_at,
                                           survival_runs, survival_best, survival_best_score)
  values (v_match.owner_id, 1,
          case when v_solo then v_score else 0 end,
          case when v_solo then v_score else 0 end,
          v_correct, v_total,
          case when v_solo and v_correct = v_total then 1 else 0 end,
          v_xp, v_now,
          v_run,
          case when v_solo then 0 else v_correct end,
          case when v_solo then 0 else v_score end)
  on conflict (user_id) do update set
    games_played = s.games_played + 1,
    total_score = s.total_score + excluded.total_score,
    best_score = greatest(s.best_score, excluded.best_score),
    correct_answers = s.correct_answers + excluded.correct_answers,
    answered_questions = s.answered_questions + excluded.answered_questions,
    perfect_games = s.perfect_games + excluded.perfect_games,
    xp = s.xp + excluded.xp,
    survival_runs = s.survival_runs + excluded.survival_runs,
    survival_best_score = case when excluded.survival_best > s.survival_best
                                 or (excluded.survival_best = s.survival_best and excluded.survival_best_score > s.survival_best_score)
                               then excluded.survival_best_score else s.survival_best_score end,
    survival_best = greatest(s.survival_best, excluded.survival_best),
    last_played_at = v_now,
    updated_at = v_now;

  insert into public.user_theme_statistics as t (user_id, theme_id, games_played, best_score, correct_answers, answered_questions, xp, last_played_at,
                                                 survival_runs, survival_best, survival_best_score)
  values (v_match.owner_id, v_match.theme_id, 1,
          case when v_solo then v_score else 0 end,
          v_correct, v_total, v_xp, v_now,
          v_run,
          case when v_solo then 0 else v_correct end,
          case when v_solo then 0 else v_score end)
  on conflict (user_id, theme_id) do update set
    games_played = t.games_played + 1,
    best_score = greatest(t.best_score, excluded.best_score),
    correct_answers = t.correct_answers + excluded.correct_answers,
    answered_questions = t.answered_questions + excluded.answered_questions,
    xp = t.xp + excluded.xp,
    survival_runs = t.survival_runs + excluded.survival_runs,
    survival_best_score = case when excluded.survival_best > t.survival_best
                                 or (excluded.survival_best = t.survival_best and excluded.survival_best_score > t.survival_best_score)
                               then excluded.survival_best_score else t.survival_best_score end,
    survival_best = greatest(t.survival_best, excluded.survival_best),
    last_played_at = v_now;

  return true;
end $$;
revoke execute on function public.record_solo_result(uuid, jsonb) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Rate limiting (fixed windows, counted by the server only)
-- ---------------------------------------------------------------------------
create table if not exists public.rate_limits (
  key text not null,
  window_start timestamptz not null,
  hits integer not null default 1,
  primary key (key, window_start)
);
alter table public.rate_limits enable row level security;
revoke all on public.rate_limits from anon, authenticated;

-- Counts one hit and returns the number of hits in this window.
-- About once every 200 calls, windows older than a day are deleted.
create or replace function public.rate_limit_hit(p_key text, p_window_start timestamptz) returns integer
language plpgsql security definer set search_path = '' as $$
declare
  v_hits integer;
begin
  insert into public.rate_limits as r (key, window_start, hits)
  values (left(p_key, 200), p_window_start, 1)
  on conflict (key, window_start) do update set hits = r.hits + 1
  returning hits into v_hits;
  if random() < 0.005 then
    delete from public.rate_limits where window_start < now() - interval '1 day';
  end if;
  return v_hits;
end $$;
revoke execute on function public.rate_limit_hit(text, timestamptz) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Question back-office
-- ---------------------------------------------------------------------------
create index if not exists questions_admin_list on public.questions (theme_id, updated_at desc);

-- Creates or updates questions with their 4 options, all or nothing.
-- p_questions: [{ id?, themeId, prompt, difficulty, options: [4 texts],
--                 correctIndex, explanation?, source, subcategory?, status }]
-- Editing the text, options, answer or difficulty raises `version` (played
-- games keep their own snapshot). Called by the server after validation.
create or replace function public.admin_save_questions(p_questions jsonb) returns text[]
language plpgsql security definer set search_path = '' as $$
declare
  q jsonb;
  v_id text;
  v_old public.questions%rowtype;
  v_changed boolean;
  v_ids text[] := '{}';
  i integer;
begin
  for q in select * from jsonb_array_elements(p_questions) loop
    if jsonb_array_length(q->'options') <> 4 or (q->>'correctIndex')::integer not between 0 and 3 then
      raise exception 'question must have 4 options and one correct answer';
    end if;
    v_id := nullif(q->>'id', '');
    v_old := null;
    if v_id is not null then
      select * into v_old from public.questions where id = v_id for update;
      if not found then
        raise exception 'question % not found', v_id;
      end if;
    end if;

    if v_old.id is null then
      insert into public.questions (theme_id, subcategory, prompt, difficulty, explanation, source, status)
      values (q->>'themeId', nullif(q->>'subcategory', ''), q->>'prompt', (q->>'difficulty')::public.difficulty,
              nullif(q->>'explanation', ''), q->>'source', (q->>'status')::public.content_status)
      returning id into v_id;
    else
      v_changed := v_old.prompt is distinct from q->>'prompt'
        or v_old.difficulty::text is distinct from q->>'difficulty'
        or exists (
          select 1 from public.question_options o
          where o.question_id = v_id
            and (o.text is distinct from q->'options'->>o.position or o.is_correct <> (o.position = (q->>'correctIndex')::integer))
        );
      update public.questions set
        theme_id = q->>'themeId',
        subcategory = nullif(q->>'subcategory', ''),
        prompt = q->>'prompt',
        difficulty = (q->>'difficulty')::public.difficulty,
        explanation = nullif(q->>'explanation', ''),
        source = q->>'source',
        status = (q->>'status')::public.content_status,
        version = case when v_changed then version + 1 else version end
      where id = v_id;
      delete from public.question_options where question_id = v_id;
    end if;

    for i in 0..3 loop
      insert into public.question_options (id, question_id, position, text, is_correct)
      values (v_id || '-o' || i || '-' || substr(md5(random()::text), 1, 6), v_id, i, q->'options'->>i, i = (q->>'correctIndex')::integer);
    end loop;
    v_ids := v_ids || v_id;
  end loop;
  return v_ids;
end $$;
revoke execute on function public.admin_save_questions(jsonb) from public, anon, authenticated;
