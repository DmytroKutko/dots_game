begin;
create extension if not exists pgtap with schema extensions;
select plan(12);

insert into auth.users (id, is_anonymous) values
  ('00000000-0000-0000-0000-00000000000a', true),
  ('00000000-0000-0000-0000-00000000000b', true);
insert into public.profiles (id, name) values ('00000000-0000-0000-0000-00000000000a', 'Оля');

-- One name, one player.
select throws_ok($$insert into public.profiles (id, name) values ('00000000-0000-0000-0000-00000000000b', 'Оля')$$, '23505', null, 'the same name is taken');
select throws_ok($$insert into public.profiles (id, name) values ('00000000-0000-0000-0000-00000000000b', 'оЛЯ')$$, '23505', null, 'capital letters make no difference');
select lives_ok($$insert into public.profiles (id, name) values ('00000000-0000-0000-0000-00000000000b', 'Їжак')$$, 'another name is free');
select throws_ok($$update public.profiles set name = U&'\0406\0308жак' where name = 'Оля'$$, '23505', null, 'a letter built from two characters is the same letter');
select throws_ok($$update public.profiles set name = '' where name = 'Оля'$$, '23514', null, 'a name is never empty');
select throws_ok($$update public.profiles set name = repeat('я', 21) where name = 'Оля'$$, '23514', null, 'a name has at most twenty characters');

-- A signed-in player.
set local role authenticated;
set local request.jwt.claims to '{"sub": "00000000-0000-0000-0000-00000000000a", "role": "authenticated"}';
select results_eq('select name from public.profiles', array['Оля'], 'a player sees only their own profile');
select throws_ok($$update public.profiles set name = 'Гість'$$, '42501', null, 'a player cannot change names directly');
select throws_ok($$insert into public.profiles (id, name) values ('00000000-0000-0000-0000-00000000000a', 'Гість')$$, '42501', null, 'a player cannot add a profile directly');
select throws_ok('delete from public.profiles', '42501', null, 'a player cannot delete profiles');

-- Somebody without an account.
set local role anon;
select throws_ok('select name from public.profiles', '42501', null, 'without an account nothing is visible');

reset role;
delete from auth.users where id = '00000000-0000-0000-0000-00000000000a';
select is((select count(*) from public.profiles where name = 'Оля'), 0::bigint, 'a deleted account frees its name');

select * from finish();
rollback;
