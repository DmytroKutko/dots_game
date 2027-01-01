-- Rooms where friends gather, and matches with the ordered list of accepted commands.
-- Players neither read nor write these tables: they ask the functions `rooms` and `match`, which call
-- the SQL functions below. What the rules of the game allow is decided by the judge, never here.

create schema private;
revoke all on schema private from public;
grant usage on schema private to authenticated, service_role;

create table public.rooms (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[A-HJ-NP-Z2-9]{6}$'),
  host uuid not null unique references public.profiles (id) on delete cascade,
  sheet text not null check (sheet in ('small', 'medium', 'large')),
  created_at timestamptz not null default now()
);

-- A player sits in one room at a time.
create table public.room_players (
  player uuid primary key references public.profiles (id) on delete cascade,
  room uuid not null references public.rooms (id) on delete cascade,
  joined_at timestamptz not null default clock_timestamp()
);
create index room_players_room on public.room_players (room);

create table public.matches (
  id uuid primary key default gen_random_uuid(),
  sheet text not null check (sheet in ('small', 'medium', 'large')),
  players int not null check (players between 2 and 4),
  -- Number of accepted commands.
  version int not null default 0,
  started_at timestamptz not null default clock_timestamp(),
  last_at timestamptz not null default clock_timestamp(),
  -- Null while the match goes on.
  ending text check (ending in ('sheet_full', 'agreed', 'last_standing', 'abandoned'))
);

create table public.match_players (
  match uuid not null references public.matches (id) on delete cascade,
  seat int not null check (seat between 0 and 3),
  -- A deleted account leaves its seat and its name in the match.
  player uuid references public.profiles (id) on delete set null,
  name text not null,
  score int not null default 0,
  standing text not null default 'playing' check (standing in ('playing', 'surrendered', 'out_of_time')),
  primary key (match, seat),
  unique (match, player)
);
create index match_players_player on public.match_players (player);

create table public.match_commands (
  match uuid not null references public.matches (id) on delete cascade,
  number int not null check (number > 0),
  -- Chosen by the client, so that a command sent twice counts once.
  command_id uuid not null,
  seat int not null,
  kind text not null check (kind in ('place', 'surrender', 'timeout', 'offer', 'accept', 'decline')),
  at int check ((kind = 'place') = (at is not null)),
  -- Milliseconds from the start of the match.
  t bigint not null check (t >= 0),
  primary key (match, number),
  unique (match, seat, command_id)
);

alter table public.rooms enable row level security;
alter table public.room_players enable row level security;
alter table public.matches enable row level security;
alter table public.match_players enable row level security;
alter table public.match_commands enable row level security;
revoke all on public.rooms, public.room_players, public.matches, public.match_players, public.match_commands
  from anon, authenticated, service_role;
grant select, insert, update, delete on public.rooms, public.room_players to service_role;
grant select, insert, update on public.matches, public.match_players to service_role;
grant select, insert on public.match_commands to service_role;

-- ---- Helpers ----

-- A mistake the player can understand. The functions turn the message into an answer.
create function private.refuse(reason text) returns void
language plpgsql set search_path = '' as $$
begin
  raise exception using errcode = 'P0001', message = reason;
end $$;

-- Six characters without those that look alike.
create function private.new_code() returns text
language sql volatile set search_path = '' as $$
  select string_agg(substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', 1 + get_byte(b.bytes, i) % 32, 1), '')
  from (select extensions.gen_random_bytes(6) as bytes) b, generate_series(0, 5) i
$$;

-- The match where the player still has turns to make.
create function private.match_of(p_player uuid) returns uuid
language sql stable set search_path = '' as $$
  select m.id from public.match_players mp join public.matches m on m.id = mp.match
  where mp.player = p_player and mp.standing = 'playing' and m.ending is null
    and m.last_at > now() - interval '24 hours'
  order by m.started_at desc limit 1
$$;

create function private.room_view(p_room uuid) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'id', r.id, 'code', r.code, 'sheet', r.sheet,
    'players', (
      select jsonb_agg(jsonb_build_object('name', p.name, 'host', p.id = r.host) order by rp.joined_at)
      from public.room_players rp join public.profiles p on p.id = rp.player where rp.room = r.id))
  from public.rooms r where r.id = p_room
$$;

create function private.tell_room(p_room uuid) returns void
language plpgsql set search_path = '' as $$
begin
  perform realtime.send(private.room_view(p_room), 'room', 'room:' || p_room, true);
end $$;

-- A room closes when its host leaves.
create function private.leave_room(p_player uuid) returns void
language plpgsql set search_path = '' as $$
declare
  v_room public.rooms;
begin
  select r.* into v_room from public.rooms r
    join public.room_players rp on rp.room = r.id where rp.player = p_player for update of r;
  if not found then return; end if;
  if v_room.host = p_player then
    delete from public.rooms where id = v_room.id;
    perform realtime.send('{}', 'closed', 'room:' || v_room.id, true);
  else
    delete from public.room_players where player = p_player;
    perform private.tell_room(v_room.id);
  end if;
end $$;

create function private.check_ready(p_player uuid) returns void
language plpgsql set search_path = '' as $$
begin
  -- Locks the player, so that two requests of one player go one after the other.
  perform 1 from public.profiles where id = p_player for update;
  if not found then perform private.refuse('no_name'); end if;
  if private.match_of(p_player) is not null then perform private.refuse('in_match'); end if;
end $$;

-- ---- Rooms ----

-- Where the player is now: after a restart the game continues from here.
create function public.room_look(p_player uuid) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'room', (select private.room_view(rp.room) from public.room_players rp where rp.player = p_player),
    'match', private.match_of(p_player))
$$;

create function public.room_create(p_player uuid, p_sheet text) returns jsonb
language plpgsql set search_path = '' as $$
declare
  v_room uuid;
begin
  perform private.check_ready(p_player);
  perform private.leave_room(p_player);
  delete from public.rooms where created_at < now() - interval '24 hours';
  loop
    insert into public.rooms (code, host, sheet) values (private.new_code(), p_player, p_sheet)
      on conflict (code) do nothing returning id into v_room;
    exit when v_room is not null;
  end loop;
  insert into public.room_players (player, room) values (p_player, v_room);
  return public.room_look(p_player);
end $$;

create function public.room_join(p_player uuid, p_code text) returns jsonb
language plpgsql set search_path = '' as $$
declare
  v_room uuid;
begin
  perform private.check_ready(p_player);
  select id into v_room from public.rooms where code = p_code for update;
  if not found then perform private.refuse('no_room'); end if;
  if exists (select 1 from public.room_players where player = p_player and room = v_room) then
    return public.room_look(p_player);
  end if;
  if (select count(*) from public.room_players where room = v_room) >= 4 then
    perform private.refuse('room_full');
  end if;
  perform private.leave_room(p_player);
  insert into public.room_players (player, room) values (p_player, v_room);
  perform private.tell_room(v_room);
  return public.room_look(p_player);
end $$;

create function public.room_leave(p_player uuid) returns jsonb
language plpgsql set search_path = '' as $$
begin
  perform private.leave_room(p_player);
  return public.room_look(p_player);
end $$;

create function public.room_sheet(p_player uuid, p_sheet text) returns jsonb
language plpgsql set search_path = '' as $$
declare
  v_room uuid;
begin
  update public.rooms set sheet = p_sheet where host = p_player returning id into v_room;
  if not found then perform private.refuse('not_host'); end if;
  perform private.tell_room(v_room);
  return public.room_look(p_player);
end $$;

create function public.room_start(p_player uuid) returns jsonb
language plpgsql set search_path = '' as $$
declare
  v_room public.rooms;
  v_match uuid;
  v_players int;
begin
  select * into v_room from public.rooms where host = p_player for update;
  if not found then perform private.refuse('not_host'); end if;
  select count(*) into v_players from public.room_players where room = v_room.id;
  if v_players < 2 then perform private.refuse('too_few_players'); end if;
  insert into public.matches (sheet, players) values (v_room.sheet, v_players) returning id into v_match;
  -- Seats, and with them pen colours and the first move, are drawn at random.
  insert into public.match_players (match, seat, player, name)
    select v_match, row_number() over (order by extensions.gen_random_bytes(8)) - 1, p.id, p.name
    from public.room_players rp join public.profiles p on p.id = rp.player where rp.room = v_room.id;
  delete from public.rooms where id = v_room.id;
  perform realtime.send(jsonb_build_object('match', v_match), 'started', 'room:' || v_room.id, true);
  return public.room_look(p_player);
end $$;

-- ---- Matches ----

-- Everything about a match for one of its players, with the time by the database's clock; null for
-- anybody else. `repeated`: the command `p_command` of this player has been accepted already.
create function public.match_load(p_player uuid, p_match uuid, p_command uuid default null) returns jsonb
language plpgsql set search_path = '' as $$
declare
  v_match public.matches;
  v_seat int;
begin
  select seat into v_seat from public.match_players where match = p_match and player = p_player;
  if not found then return null; end if;
  -- Nobody was there for a day: the match is over without a winner.
  update public.matches set ending = 'abandoned'
    where id = p_match and ending is null and last_at < now() - interval '24 hours';
  -- Shared lock: no command can slip in between the match and the list of its commands.
  select * into v_match from public.matches where id = p_match for share;
  return jsonb_build_object(
    'match', v_match.id, 'sheet', v_match.sheet, 'players', v_match.players,
    'version', v_match.version, 'ending', v_match.ending, 'seat', v_seat,
    'now', floor(extract(epoch from clock_timestamp() - v_match.started_at) * 1000),
    'names', (select jsonb_agg(name order by seat) from public.match_players where match = p_match),
    'repeated', p_command is not null and exists (
      select 1 from public.match_commands where match = p_match and seat = v_seat and command_id = p_command),
    'commands', (
      select coalesce(jsonb_agg(jsonb_strip_nulls(
        jsonb_build_object('seat', seat, 'kind', kind, 'at', at, 't', t)) order by number), '[]')
      from public.match_commands where match = p_match));
end $$;

-- Writes down a command that the judge accepted for version `p_version`, and tells the players.
-- False when another command came first: then the judge must look again.
create function public.match_commit(
  p_match uuid, p_version int, p_command_id uuid, p_command jsonb, p_state jsonb
) returns boolean
language plpgsql set search_path = '' as $$
begin
  update public.matches set version = version + 1, last_at = clock_timestamp(),
      ending = nullif(p_state ->> 'ending', '')
    where id = p_match and version = p_version and ending is null;
  if not found then return false; end if;
  insert into public.match_commands (match, number, command_id, seat, kind, at, t)
    values (p_match, p_version + 1, p_command_id, (p_command ->> 'seat')::int, p_command ->> 'kind',
      (p_command ->> 'at')::int, (p_command ->> 't')::bigint);
  update public.match_players set
      score = (p_state -> 'scores' ->> seat)::int, standing = p_state -> 'standing' ->> seat
    where match = p_match;
  perform realtime.send(
    jsonb_build_object('version', p_version + 1, 'command', p_command, 'state', p_state),
    'command', 'match:' || p_match, true);
  return true;
end $$;

-- ---- Who may hear what ----

-- Runs with the owner's rights, because players cannot read the tables; answers only about the caller.
create function private.may_hear(p_topic text) returns boolean
language sql stable security definer set search_path = '' as $$
  select case split_part(p_topic, ':', 1)
    when 'room' then exists (
      select 1 from public.room_players where player = (select auth.uid()) and 'room:' || room = p_topic)
    when 'match' then exists (
      select 1 from public.match_players where player = (select auth.uid()) and 'match:' || match = p_topic)
    else false end
$$;

create policy "players hear their room and match" on realtime.messages
  for select to authenticated
  using (extension in ('broadcast', 'presence') and (select private.may_hear((select realtime.topic()))));

-- Only presence: events come from the database alone.
create policy "players show that they are connected" on realtime.messages
  for insert to authenticated
  with check (extension = 'presence' and (select private.may_hear((select realtime.topic()))));

-- New functions are open to everybody by default.
revoke all on all functions in schema private from public, anon, authenticated;
grant execute on all functions in schema private to service_role;
grant execute on function private.may_hear(text) to authenticated;
revoke all on function public.room_look(uuid), public.room_create(uuid, text), public.room_join(uuid, text),
  public.room_leave(uuid), public.room_sheet(uuid, text), public.room_start(uuid),
  public.match_load(uuid, uuid, uuid), public.match_commit(uuid, int, uuid, jsonb, jsonb)
  from public, anon, authenticated;
