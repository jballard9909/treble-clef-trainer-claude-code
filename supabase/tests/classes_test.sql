-- Run with `npx supabase test db` (needs `npx supabase start`).
-- Everything happens in one transaction and is rolled back.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select plan(35);

create function pg_temp.login(p_id text) returns void language sql as $$
  select set_config('request.jwt.claims',
    json_build_object('sub', p_id, 'role', 'authenticated')::text, true);
$$;

-- a1/a2 = teachers, b1/b2 = students, b3 = anonymous user in no class
insert into auth.users (id, is_anonymous, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000000a1', false, '{"full_name":"Teacher One"}'),
  ('00000000-0000-0000-0000-0000000000a2', false, '{"full_name":"Teacher Two"}'),
  ('00000000-0000-0000-0000-0000000000b1', true, '{}'),
  ('00000000-0000-0000-0000-0000000000b2', true, '{}'),
  ('00000000-0000-0000-0000-0000000000b3', true, '{}');

select is((select count(*) from profiles where id::text like '00000000-0000-0000-0000-0000000000%'),
  2::bigint, 'only teachers get profiles');

set local role authenticated;

-- Teachers create classes
select pg_temp.login('00000000-0000-0000-0000-0000000000a1');
select lives_ok($$select create_class('Band')$$, 'teacher 1 creates a class');
select matches((select join_code from get_my_classes()), '^[A-HJKMNP-Z2-9]{6}$', 'code has the expected format');
select pg_temp.login('00000000-0000-0000-0000-0000000000a2');
select lives_ok($$select create_class('Choir')$$, 'teacher 2 creates a class');
select is((select count(*) from get_my_classes()), 1::bigint, 'teachers list only their own classes');

reset role;
update classes set join_code = 'BANDAA', id = '00000000-0000-0000-0000-0000000000c1' where name = 'Band' and teacher_id::text like '%a1';
update classes set join_code = 'CHRAAA', id = '00000000-0000-0000-0000-0000000000c2' where name = 'Choir' and teacher_id::text like '%a2';
set local role authenticated;

-- Students
select pg_temp.login('00000000-0000-0000-0000-0000000000b1');
select throws_ok($$select create_class('Nope')$$, 'teacher_account_required', 'students cannot create classes');
select throws_ok($$select join_class('ZZZZZZ', 'Otter')$$, 'invalid_code', 'bad code is rejected');
select throws_ok($$select join_class('BANDAA', '   ')$$, 'invalid_nickname', 'blank nickname is rejected');
select lives_ok($$select join_class(' band aa ', 'Otter')$$, 'join ignores case and spaces');
select lives_ok($$select join_class('BANDAA', 'Other')$$, 'joining twice is harmless');
select is((select display_name from class_members where user_id = auth.uid()), 'Otter', 'original nickname kept');

select lives_ok($$insert into game_scores (user_id, class_id, correct, total)
  values (auth.uid(), '00000000-0000-0000-0000-0000000000c1', 150, 151)$$, '150 correct is accepted');
select throws_ok($$insert into game_scores (user_id, class_id, correct, total)
  values (auth.uid(), '00000000-0000-0000-0000-0000000000c1', 151, 151)$$, '23514', null, '151 correct is rejected');
select throws_ok($$insert into game_scores (user_id, class_id, correct, total)
  values (auth.uid(), '00000000-0000-0000-0000-0000000000c2', 5, 5)$$, '23503', null, 'cannot post to a class not joined');
select throws_ok($$insert into game_scores (user_id, correct, total)
  values ('00000000-0000-0000-0000-0000000000b2', 5, 5)$$, '42501', null, 'cannot post as someone else');
select lives_ok($$insert into game_scores (user_id, correct, total) values (auth.uid(), 7, 7)$$, 'score without a class is allowed');

select throws_ok('select pin from class_members', '42501', null, 'pin is unreadable');
select throws_ok('select nickname from class_members', '42501', null, 'raw nickname is unreadable');
select throws_ok('select join_code from classes', '42501', null, 'join code is unreadable');
select is((select count(*) from profiles), 0::bigint, 'students read no profiles');
select is((select count(*) from get_class_roster('00000000-0000-0000-0000-0000000000c1')), 0::bigint, 'students cannot read the roster');

select pg_temp.login('00000000-0000-0000-0000-0000000000b2');
select throws_ok($$select join_class('BANDAA', 'OTTER')$$, 'nickname_taken', 'nicknames are unique per class');
select lives_ok($$select join_class('CHRAAA', 'Otter')$$, 'same nickname is fine in another class');
select is((select class_name from leaderboard where display_name = 'Otter' and correct = 150), 'Band', 'a member of any class reads the global board');

-- In no class
select pg_temp.login('00000000-0000-0000-0000-0000000000b3');
select is((select count(*) from leaderboard), 0::bigint, 'no class: global board is empty');
select is((select count(*) from game_scores) + (select count(*) from class_members) + (select count(*) from classes),
  0::bigint, 'no class: underlying tables are empty too');

-- The other teacher cannot moderate this class
select pg_temp.login('00000000-0000-0000-0000-0000000000a2');
update class_members set nickname = 'Hacked' where class_id = '00000000-0000-0000-0000-0000000000c1';
delete from game_scores where class_id = '00000000-0000-0000-0000-0000000000c1';
delete from classes where id = '00000000-0000-0000-0000-0000000000c1';
select is((select display_name || correct from class_leaderboard where class_id = '00000000-0000-0000-0000-0000000000c1'),
  'Otter150', 'another teacher cannot rename, delete scores or delete the class');
select throws_ok($$select regenerate_join_code('00000000-0000-0000-0000-0000000000c1')$$, 'not_class_owner', 'another teacher cannot change the code');

-- The owner can
select pg_temp.login('00000000-0000-0000-0000-0000000000a1');
select is((select count(*) from profiles), 1::bigint, 'teachers read only their own profile');
update class_members set nickname_hidden = true where class_id = '00000000-0000-0000-0000-0000000000c1';
select is((select display_name from leaderboard where correct = 150), 'Hidden player', 'owner hides a nickname');
select is((select nickname from get_class_roster('00000000-0000-0000-0000-0000000000c1')), 'Otter', 'owner still sees the real nickname');
delete from game_scores where class_id = '00000000-0000-0000-0000-0000000000c1';
select is((select count(*) from class_leaderboard where class_id = '00000000-0000-0000-0000-0000000000c1'), 0::bigint, 'owner deletes scores');
select isnt(regenerate_join_code('00000000-0000-0000-0000-0000000000c1'), 'BANDAA', 'owner replaces the code');
delete from class_members where class_id = '00000000-0000-0000-0000-0000000000c1';
select is((select member_count from get_my_classes()), 0::bigint, 'owner removes a student');

-- Signed-out visitors
reset role;
set local role anon;
select throws_ok('select * from leaderboard', '42501', null, 'signed-out visitors cannot read the board');

reset role;
select * from finish();
rollback;
