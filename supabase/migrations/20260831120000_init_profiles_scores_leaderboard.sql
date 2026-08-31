-- Phase 2 schema: profiles, game_scores, and the leaderboard view.
-- Applied with `npx supabase db push` against the linked project.

-- ============================================================================
-- profiles
-- One row per auth user. Populated by the handle_new_user() trigger below from
-- the Google identity metadata; the app only ever reads/updates it.
-- ============================================================================
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  avatar_url text,
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

-- Signed-in read: the leaderboard (names + avatars) is only shown to logged-in
-- students, so anon has no reason to read profiles.
create policy "profiles_select_authenticated"
  on public.profiles for select
  to authenticated
  using (true);

create policy "profiles_update_own"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);
-- No insert policy: rows are created only by handle_new_user() (security definer).

-- ============================================================================
-- game_scores
-- One row per completed 60-second round. The leaderboard view derives each
-- user's best from this table.
-- ============================================================================
create table public.game_scores (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  correct integer not null,
  total integer not null,
  created_at timestamptz not null default now(),
  constraint game_scores_correct_nonneg check (correct >= 0),
  constraint game_scores_total_ge_correct check (total >= correct)
);

create index game_scores_user_created_idx on public.game_scores (user_id, created_at desc);
create index game_scores_user_correct_idx on public.game_scores (user_id, correct desc);

alter table public.game_scores enable row level security;

create policy "game_scores_insert_own"
  on public.game_scores for insert
  to authenticated
  with check (auth.uid() = user_id);

-- Signed-in read: the leaderboard view is only queried by logged-in students.
create policy "game_scores_select_authenticated"
  on public.game_scores for select
  to authenticated
  using (true);

-- ============================================================================
-- handle_new_user: fill profiles from Google identity metadata on signup.
-- ============================================================================
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, avatar_url)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'),
    coalesce(new.raw_user_meta_data ->> 'avatar_url', new.raw_user_meta_data ->> 'picture')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============================================================================
-- leaderboard view
-- Best row per user (highest correct, then best accuracy, then earliest).
-- No outer ORDER BY: the client applies the final ranking
-- (correct desc, then accuracy desc). Readable by logged-in students only.
-- ============================================================================
create view public.leaderboard
with (security_invoker = true) as
select
  s.user_id,
  p.full_name,
  p.avatar_url,
  s.correct,
  s.total,
  (s.correct::numeric / nullif(s.total, 0)) as accuracy,
  s.created_at as achieved_at
from (
  select distinct on (user_id)
    user_id,
    correct,
    total,
    created_at
  from public.game_scores
  order by
    user_id,
    correct desc,
    (correct::numeric / nullif(total, 0)) desc nulls last,
    created_at asc
) s
join public.profiles p on p.id = s.user_id;

grant select on public.leaderboard to authenticated;
