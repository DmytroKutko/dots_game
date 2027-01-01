-- Touches and counts only its own rows, so it may run while others play on the same database.
begin;
create extension if not exists pgtap with schema extensions;
select plan(41);

-- Players a to f; f has no name yet.
create schema tests;
create function tests.id(who text) returns uuid language sql immutable as $$ select ('00000000-0000-0000-0000-00000000000' || who)::uuid $$;
insert into auth.users (id, is_anonymous) select tests.id(w), true from unnest(array['a','b','c','d','e','f']) w;
insert into public.profiles (id, name) select tests.id(w), 'Гравець ' || w from unnest(array['a','b','c','d','e']) w;
grant usage on schema tests to service_role, authenticated;
create temp table code (code text); grant all on code to service_role;

-- The functions work with the rights of the server, not of the owner.
set local role service_role;

select throws_ok($$select public.room_create(tests.id('f'), 'small')$$, 'P0001', 'no_name', 'a player needs a name');
insert into code select public.room_create(tests.id('a'), 'small') #>> '{room,code}';
select matches((select code from code), '^[A-HJ-NP-Z2-9]{6}$', 'a room has a six-character code');
select throws_ok($$select public.room_start(tests.id('a'))$$, 'P0001', 'too_few_players', 'nobody plays alone');
select throws_ok($$select public.room_join(tests.id('b'), 'AAAAAA')$$, 'P0001', 'no_room', 'a wrong code opens nothing');
select is(public.room_join(tests.id('b'), code) #>> '{room,players,1,name}', 'Гравець b', 'a friend joins by the code') from code;
select is(jsonb_array_length(public.room_join(tests.id('b'), code) #> '{room,players}'), 2, 'joining twice changes nothing') from code;
select is(public.room_join(tests.id('b'), code) #>> '{room,players,0,host}', 'true', 'the host stays first') from code;
select isnt(public.room_join(tests.id('c'), code), null, 'a third joins') from code;
select isnt(public.room_join(tests.id('d'), code), null, 'a fourth joins') from code;
select throws_ok(format('select public.room_join(tests.id(''e''), %L)', (select code from code)), 'P0001', 'room_full', 'there is no place for a fifth');
select throws_ok($$select public.room_sheet(tests.id('b'), 'large')$$, 'P0001', 'not_host', 'a guest does not choose the sheet');
select is(public.room_sheet(tests.id('a'), 'large') #>> '{room,sheet}', 'large', 'the host chooses the sheet');
select throws_ok($$select public.room_sheet(tests.id('a'), 'huge')$$, '23514', null, 'there are only three sheets');
select throws_ok($$select public.room_start(tests.id('b'))$$, 'P0001', 'not_host', 'a guest does not start');
select is(public.room_leave(tests.id('d')) -> 'room', 'null', 'a guest leaves');
select is((select count(*) from public.room_players rp join public.rooms r on r.id = rp.room where r.code = (select code from code)), 3::bigint, 'the others stay');

-- Another room: its host leaves for the first one.
select isnt(public.room_create(tests.id('e'), 'small'), null, 'there may be many rooms');
select isnt(public.room_join(tests.id('d'), (select r.code from public.rooms r where host = tests.id('e'))), null, 'a guest joins it');
select isnt(public.room_join(tests.id('e'), code), null, 'the host goes to another room') from code;
select is(public.room_look(tests.id('d')) -> 'room', 'null', 'the room without its host is closed');

-- The match.
create temp table m as select (public.room_start(tests.id('a')) ->> 'match')::uuid as id;
select is((select count(*) from public.rooms where code = (select code from code)), 0::bigint, 'the room is gone when the match starts');
select results_eq('select seat from public.match_players where match = (select id from m) order by seat', array[0, 1, 2, 3], 'everybody has a seat');
select is((public.room_look(tests.id('c')) ->> 'match')::uuid, (select id from m), 'a guest finds the match');
select throws_ok($$select public.room_create(tests.id('b'), 'small')$$, 'P0001', 'in_match', 'one match at a time');
select is(public.match_load(tests.id('d'), (select id from m)), null, 'a stranger gets nothing');
select is(public.match_load(tests.id('a'), (select id from m)) ->> 'version', '0', 'a player gets the match');

create temp table st as select '{"ending":"","scores":[0,0,0,0],"standing":["playing","surrendered","playing","playing"]}'::jsonb as s;
select ok(public.match_commit((select id from m), 0, tests.id('1'), '{"seat":1,"kind":"surrender","t":5}', (select s from st)), 'an accepted command is written');
select ok(not public.match_commit((select id from m), 0, tests.id('2'), '{"seat":0,"kind":"place","at":3,"t":6}', (select s from st)), 'a command for an old version is not');
select is((select count(*) from public.match_commands where match = (select id from m)), 1::bigint, 'exactly one counts');
select is((select standing from public.match_players where match = (select id from m) and seat = 1), 'surrendered', 'the standing is kept');
select is((select public.match_load(player, match, tests.id('1')) ->> 'repeated' from public.match_players where match = (select id from m) and seat = 1), 'true', 'a repeated command is recognised');
select is((select public.match_load(player, match, tests.id('1')) ->> 'repeated' from public.match_players where match = (select id from m) and seat = 0), 'false', 'but not for another player');
select is((select private.match_of(player) from public.match_players where match = (select id from m) and seat = 1), null, 'who surrendered is free to play again');
reset role;
select is((select count(*) from realtime.messages where topic = 'match:' || (select id from m) and private), 1::bigint, 'players are told once, in private');

-- Who may hear what.
grant select on m to authenticated;
set local role authenticated;
set local request.jwt.claims to '{"sub": "00000000-0000-0000-0000-00000000000a", "role": "authenticated"}';
select ok(private.may_hear('match:' || id), 'a player hears the match') from m;
select ok(not private.may_hear('match:' || tests.id('a')) and not private.may_hear('room:x') and not private.may_hear(''), 'and nothing else');
set local request.jwt.claims to '{"sub": "00000000-0000-0000-0000-00000000000d", "role": "authenticated"}';
select ok(not private.may_hear('match:' || id), 'a stranger does not') from m;
select throws_ok('select * from public.match_commands', '42501', null, 'tables are closed');
select throws_ok($$select public.match_load(tests.id('a'), tests.id('a'))$$, '42501', null, 'the server functions are closed');
reset role;

-- A day without anybody.
update public.matches set last_at = now() - interval '25 hours' where id = (select id from m);
set local role service_role;
select is(public.match_load(tests.id('a'), (select id from m)) ->> 'ending', 'abandoned', 'a match left for a day is closed');
select ok(not public.match_commit((select id from m), 1, tests.id('3'), '{"seat":0,"kind":"place","at":3,"t":6}', (select s from st)), 'and takes no more commands');

select * from finish();
rollback;
