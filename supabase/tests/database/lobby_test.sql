-- Touches only its own rows. The queue is shared, so the test locks it against other searches and
-- looks at its own players; the times are set by hand.
begin;
create extension if not exists pgtap with schema extensions;
select plan(37);

create schema tests;
create function tests.id(who text) returns uuid language sql immutable as $$ select ('00000000-0000-0000-0001-00000000000' || who)::uuid $$;
insert into auth.users (id, is_anonymous) select tests.id(w), true from unnest(array['a','b','c','d','e','f']) w;
insert into public.profiles (id, name) select tests.id(w), 'Лобі ' || w from unnest(array['a','b','c','d','e']) w;
grant usage on schema tests to service_role, authenticated;
select pg_advisory_xact_lock(hashtext('dots.queue'));
delete from public.queue;
set local role service_role;

-- Quick match.
select throws_ok($$select public.lobby_search(tests.id('f'))$$, 'P0001', 'no_name', 'a player needs a name');
select is(public.lobby_search(tests.id('a')) #>> '{search,players}', '1', 'one player waits');
select is(public.lobby_search(tests.id('a')) ->> 'match', null, 'asking again does not help alone');
select is(public.lobby_search(tests.id('b')) ->> 'match', null, 'two wait for more');
select is(public.lobby_search(tests.id('c')) ->> 'match', null, 'so do three');
select isnt(public.lobby_search(tests.id('d')) ->> 'match', null, 'four start at once');
select is((select count(*) from public.queue), 0::bigint, 'nobody is left waiting');
create temp table m as select (public.lobby_look(tests.id('a')) ->> 'match')::uuid as id;
select is((select sheet || players from public.matches where id = (select id from m)), 'medium4', 'the sheet is 24 by 16');
select is(public.lobby_search(tests.id('b')) ->> 'match', (select id::text from m), 'who asks again gets the same match');
select is(public.lobby_look(tests.id('a')) #>> '{recent,0,status}', 'playing', 'the others are playing');
select throws_ok($$select public.room_create(tests.id('a'), 'small')$$, 'P0001', 'in_match', 'no room during a match');
update public.matches set ending = 'agreed' where id = (select id from m);

select isnt(public.lobby_search(tests.id('a')), null, 'the first waits again');
select isnt(public.lobby_search(tests.id('b')), null, 'the second too');
update public.queue set since = since - interval '29 seconds' where player = tests.id('a');
select is(public.lobby_search(tests.id('b')) ->> 'match', null, 'two do not start before thirty seconds');
update public.queue set since = since - interval '1 second' where player = tests.id('a');
select isnt(public.lobby_search(tests.id('b')) ->> 'match', null, 'after thirty seconds two start');
update public.matches set ending = 'agreed' where id = (public.lobby_look(tests.id('a')) ->> 'match')::uuid;

select isnt(public.lobby_search(tests.id('a')), null, 'a player waits');
update public.queue set since = since - interval '40 seconds', asked_at = asked_at - interval '16 seconds' where player = tests.id('a');
select is(public.lobby_search(tests.id('b')) ->> 'match', null, 'a game that was closed is not waited for');
select is((select count(*) from public.queue where player = tests.id('a')), 0::bigint, 'and leaves the queue');
select is(public.lobby_cancel(tests.id('b')) -> 'search', 'null', 'a player may stop waiting');
select isnt(public.lobby_search(tests.id('b')), null, 'and start again');
select isnt(public.room_create(tests.id('b'), 'small'), null, 'or open a room');
select is(public.lobby_look(tests.id('b')) -> 'search', 'null', 'which ends the waiting');

-- Invitations.
select throws_ok($$select public.lobby_invite(tests.id('a'), 'Лобі c')$$, 'P0001', 'not_host', 'only a host invites');
select throws_ok($$select public.lobby_invite(tests.id('b'), 'Нікого такого')$$, 'P0001', 'no_player', 'the name must exist');
select throws_ok($$select public.lobby_invite(tests.id('b'), 'Лобі b')$$, 'P0001', 'no_player', 'nobody invites themselves');
select is(public.lobby_invite(tests.id('b'), 'ЛОБІ C') ->> 'name', 'Лобі c', 'capital letters make no difference');
select is(public.lobby_invite(tests.id('b'), 'Лобі c') ->> 'status', 'online', 'the host sees who is online');
select is(jsonb_array_length(public.lobby_look(tests.id('c')) -> 'invites'), 1, 'inviting twice is one invitation');
select is(public.room_join(tests.id('c'), public.lobby_look(tests.id('c')) #>> '{invites,0,code}') #>> '{room,players,1,name}', 'Лобі c', 'the invitation opens the room');
select is(public.lobby_look(tests.id('c')) -> 'invites', '[]', 'and is used up');
select throws_ok($$select public.lobby_invite(tests.id('b'), 'Лобі c')$$, 'P0001', 'already_here', 'who is here is not invited');
select isnt(public.lobby_invite(tests.id('b'), 'Лобі d'), null, 'another friend is invited');
select is(public.lobby_decline(tests.id('d'), (select code from public.rooms where host = tests.id('b'))) -> 'invites', '[]', 'and declines');
select throws_ok($$select public.lobby_invite(tests.id('b'), 'Лобі d')$$, 'P0001', 'declined', 'no means no');
update public.profiles set seen_at = now() - interval '1 minute' where id = tests.id('e');
select is(public.lobby_find(tests.id('a'), 'Лобі e') ->> 'status', 'offline', 'a closed game is offline');
reset role;

set local role authenticated;
set local request.jwt.claims to '{"sub": "00000000-0000-0000-0001-00000000000a", "role": "authenticated"}';
select ok(private.may_hear('user:' || tests.id('a')) and not private.may_hear('user:' || tests.id('b')), 'a player hears only their own invitations');
select throws_ok('select * from public.invites', '42501', null, 'tables are closed');
reset role;
select * from finish();
rollback;
