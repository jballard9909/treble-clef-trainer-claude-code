-- Phase 3: teacher-created classes, join codes, and account-free students.
--
-- Students use Supabase anonymous sign-in, and anonymous users have the
-- `authenticated` role. Phase 2's "any signed-in user can read everything"
-- policies are therefore tightened here. Apply this migration BEFORE enabling
-- anonymous sign-ins on the hosted project.

-- ============================================================================
-- Tables
-- ============================================================================
create table public.classes (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  join_code text not null unique,
  created_at timestamptz not null default now(),
  constraint classes_name_length check (char_length(btrim(name)) between 1 and 40)
);

create index classes_teacher_idx on public.classes (teacher_id);

create table public.class_members (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  nickname text not null,
  nickname_hidden boolean not null default false,
  -- Reserved for a future "rejoin on another device" feature. Unused today.
  pin text,
  joined_at timestamptz not null default now(),
  -- The only form of the name that other players can read.
  display_name text not null generated always as (
    case when nickname_hidden then 'Hidden player' else nickname end
  ) stored,
  constraint class_members_nickname_length
    check (char_length(btrim(nickname)) between 1 and 20),
  constraint class_members_class_user_key unique (class_id, user_id)
);

create unique index class_members_class_nickname_key
  on public.class_members (class_id, lower(nickname));
create index class_members_user_idx on public.class_members (user_id);

-- Null class_id = a round played outside any class (personal best only).
-- The composite key means a score can only be posted to a class the player is
-- in, and removing a student removes their scores for that class.
alter table public.game_scores
  add column class_id uuid,
  add constraint game_scores_correct_plausible check (correct <= 150),
  add constraint game_scores_class_member_fkey
    foreign key (class_id, user_id)
    references public.class_members (class_id, user_id) on delete cascade;

create index game_scores_class_user_correct_idx
  on public.game_scores (class_id, user_id, correct desc);

-- ============================================================================
-- Policy helpers. Security definer so policies can look at these tables without
-- recursing into their own policies. The private schema is not exposed by the API.
-- ============================================================================
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

create function private.is_in_any_class()
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.class_members m where m.user_id = auth.uid())
      or exists (select 1 from public.classes c where c.teacher_id = auth.uid());
$$;

create function private.owns_class(p_class_id uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.classes c
    where c.id = p_class_id and c.teacher_id = auth.uid()
  );
$$;

create function private.new_join_code()
returns text
language plpgsql volatile set search_path = ''
as $$
declare
  -- 31 characters; no 0/O or 1/I/L.
  alphabet constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  random_bytes bytea;
  code text;
begin
  loop
    random_bytes := uuid_send(gen_random_uuid());
    code := '';
    for i in 0..5 loop
      code := code || substr(alphabet, get_byte(random_bytes, i) % 31 + 1, 1);
    end loop;
    exit when not exists (select 1 from public.classes c where c.join_code = code);
  end loop;
  return code;
end;
$$;

revoke all on all functions in schema private from public;
grant execute on function private.is_in_any_class() to authenticated;
grant execute on function private.owns_class(uuid) to authenticated;

-- ============================================================================
-- Row level security
-- ============================================================================
drop policy "profiles_select_authenticated" on public.profiles;
create policy "profiles_select_own"
  on public.profiles for select to authenticated
  using (id = (select auth.uid()));

alter table public.classes enable row level security;

create policy "classes_select_in_a_class"
  on public.classes for select to authenticated
  using ((select private.is_in_any_class()));
create policy "classes_update_owner"
  on public.classes for update to authenticated
  using (teacher_id = (select auth.uid()))
  with check (teacher_id = (select auth.uid()));
create policy "classes_delete_owner"
  on public.classes for delete to authenticated
  using (teacher_id = (select auth.uid()));

alter table public.class_members enable row level security;

create policy "class_members_select_in_a_class"
  on public.class_members for select to authenticated
  using ((select private.is_in_any_class()));
create policy "class_members_update_class_owner"
  on public.class_members for update to authenticated
  using (private.owns_class(class_id))
  with check (private.owns_class(class_id));
create policy "class_members_delete_class_owner"
  on public.class_members for delete to authenticated
  using (private.owns_class(class_id));

drop policy "game_scores_select_authenticated" on public.game_scores;
create policy "game_scores_select_own_or_in_a_class"
  on public.game_scores for select to authenticated
  using (
    user_id = (select auth.uid())
    or (class_id is not null and (select private.is_in_any_class()))
  );
create policy "game_scores_delete_class_owner"
  on public.game_scores for delete to authenticated
  using (private.owns_class(class_id));

-- ============================================================================
-- Leaderboard views. security_invoker keeps the RLS above in force.
-- ============================================================================
drop view public.leaderboard;

create view public.class_leaderboard
with (security_invoker = true) as
select distinct on (s.class_id, s.user_id)
  s.class_id,
  c.name as class_name,
  s.user_id,
  m.display_name,
  s.correct,
  s.total,
  (s.correct::numeric / nullif(s.total, 0)) as accuracy,
  s.created_at as achieved_at
from public.game_scores s
join public.class_members m on m.class_id = s.class_id and m.user_id = s.user_id
join public.classes c on c.id = s.class_id
order by
  s.class_id,
  s.user_id,
  s.correct desc,
  (s.correct::numeric / nullif(s.total, 0)) desc nulls last,
  s.created_at;

-- One row per player: the best of their class scores.
create view public.leaderboard
with (security_invoker = true) as
select distinct on (b.user_id) b.*
from public.class_leaderboard b
order by b.user_id, b.correct desc, b.accuracy desc nulls last, b.achieved_at;

-- ============================================================================
-- Table privileges. RLS filters rows, not columns, so these grants are what
-- keep join_code, pin, nickname and nickname_hidden out of players' reach.
-- ============================================================================
revoke all on
  public.profiles, public.classes, public.class_members, public.game_scores,
  public.class_leaderboard, public.leaderboard
from anon, authenticated;

grant select, update (full_name, avatar_url) on public.profiles to authenticated;

grant select (id, name, created_at), update (name), delete
  on public.classes to authenticated;

grant select (id, class_id, user_id, display_name, joined_at),
      update (nickname, nickname_hidden),
      delete
  on public.class_members to authenticated;

grant select, insert (user_id, class_id, correct, total), delete
  on public.game_scores to authenticated;

grant select on public.class_leaderboard, public.leaderboard to authenticated;

-- ============================================================================
-- API functions
-- ============================================================================
create function public.create_class(p_name text)
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  new_id uuid;
begin
  if not exists (
    select 1 from auth.users u where u.id = auth.uid() and u.is_anonymous is not true
  ) then
    raise exception 'teacher_account_required';
  end if;

  insert into public.classes (teacher_id, name, join_code)
  values (auth.uid(), btrim(p_name), private.new_join_code())
  returning id into new_id;
  return new_id;
end;
$$;

-- Joining twice is harmless: the existing membership is kept.
create function public.join_class(p_code text, p_nickname text)
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  target_id uuid;
  clean_name text := btrim(regexp_replace(coalesce(p_nickname, ''), '\s+', ' ', 'g'));
begin
  if auth.uid() is null then
    raise exception 'not_signed_in';
  end if;

  select c.id into target_id
  from public.classes c
  where c.join_code = upper(regexp_replace(coalesce(p_code, ''), '\s', '', 'g'));
  if target_id is null then
    raise exception 'invalid_code';
  end if;

  if exists (
    select 1 from public.class_members m
    where m.class_id = target_id and m.user_id = auth.uid()
  ) then
    return target_id;
  end if;

  if char_length(clean_name) not between 1 and 20 then
    raise exception 'invalid_nickname';
  end if;

  insert into public.class_members (class_id, user_id, nickname)
  values (target_id, auth.uid(), clean_name)
  on conflict (class_id, user_id) do nothing;
  return target_id;
exception
  when unique_violation then
    raise exception 'nickname_taken';
end;
$$;

create function public.get_my_classes()
returns table (
  id uuid, name text, join_code text, created_at timestamptz, member_count bigint
)
language sql stable security definer set search_path = ''
as $$
  select c.id, c.name, c.join_code, c.created_at,
    (select count(*) from public.class_members m where m.class_id = c.id)
  from public.classes c
  where c.teacher_id = auth.uid()
  order by c.created_at desc;
$$;

create function public.get_class_roster(p_class_id uuid)
returns table (
  member_id uuid, user_id uuid, nickname text, nickname_hidden boolean,
  joined_at timestamptz, rounds_played bigint, best_correct integer
)
language sql stable security definer set search_path = ''
as $$
  select m.id, m.user_id, m.nickname, m.nickname_hidden, m.joined_at,
    count(s.id), max(s.correct)
  from public.class_members m
  left join public.game_scores s
    on s.class_id = m.class_id and s.user_id = m.user_id
  where m.class_id = p_class_id and private.owns_class(p_class_id)
  group by m.id
  order by lower(m.nickname);
$$;

create function public.regenerate_join_code(p_class_id uuid)
returns text
language plpgsql security definer set search_path = ''
as $$
declare
  new_code text;
begin
  update public.classes c
  set join_code = private.new_join_code()
  where c.id = p_class_id and c.teacher_id = auth.uid()
  returning c.join_code into new_code;
  if new_code is null then
    raise exception 'not_class_owner';
  end if;
  return new_code;
end;
$$;

revoke all on function
  public.create_class(text), public.join_class(text, text), public.get_my_classes(),
  public.get_class_roster(uuid), public.regenerate_join_code(uuid)
from public, anon;
grant execute on function
  public.create_class(text), public.join_class(text, text), public.get_my_classes(),
  public.get_class_roster(uuid), public.regenerate_join_code(uuid)
to authenticated;

-- ============================================================================
-- Students have no Google details, so they get no profile row.
-- ============================================================================
create or replace function public.handle_new_user()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.is_anonymous then
    return new;
  end if;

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
