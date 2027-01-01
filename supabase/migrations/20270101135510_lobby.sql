-- Finding people to play with: the quick match queue, invitations by name, players met before.

-- When the game of this player last spoke to the server.
alter table public.profiles add column seen_at timestamptz not null default now();

-- Nobody watches the queue in the background. Every waiting game asks again every few seconds, and
-- whoever asks when enough players wait starts the match for all of them.
create table public.queue (
  player uuid primary key references public.profiles (id) on delete cascade,
  since timestamptz not null default clock_timestamp(),
  asked_at timestamptz not null default clock_timestamp()
);

create table public.invites (
  room uuid not null references public.rooms (id) on delete cascade,
  player uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default clock_timestamp(),
  -- Kept until the room closes, so that the host cannot ask again and again.
  declined boolean not null default false,
  primary key (room, player)
);
create index invites_player on public.invites (player);

alter table public.queue enable row level security;
alter table public.invites enable row level security;
revoke all on public.queue, public.invites from anon, authenticated, service_role;
grant select, insert, update, delete on public.queue, public.invites to service_role;

-- ---- Starting a match, for a room and for the queue ----

create function private.start_match(p_sheet text, p_players uuid[]) returns uuid
language plpgsql set search_path = '' as $$
declare
  v_match uuid;
begin
  insert into public.matches (sheet, players) values (p_sheet, cardinality(p_players)) returning id into v_match;
  -- Seats, and with them pen colours and the first move, are drawn at random.
  insert into public.match_players (match, seat, player, name)
    select v_match, row_number() over (order by extensions.gen_random_bytes(8)) - 1, id, name
    from public.profiles where id = any (p_players);
  return v_match;
end $$;

create or replace function public.room_start(p_player uuid) returns jsonb
language plpgsql set search_path = '' as $$
declare
  v_room public.rooms;
  v_match uuid;
  v_players uuid[];
begin
  select * into v_room from public.rooms where host = p_player for update;
  if not found then perform private.refuse('not_host'); end if;
  select array_agg(player) into v_players from public.room_players where room = v_room.id;
  if cardinality(v_players) < 2 then perform private.refuse('too_few_players'); end if;
  v_match := private.start_match(v_room.sheet, v_players);
  delete from public.rooms where id = v_room.id;
  perform realtime.send(jsonb_build_object('match', v_match), 'started', 'room:' || v_room.id, true);
  return public.room_look(p_player);
end $$;

-- Who enters a room stops waiting in the queue and has answered the invitation.
create function private.entered_room() returns trigger
language plpgsql set search_path = '' as $$
begin
  delete from public.queue where player = new.player;
  delete from public.invites where player = new.player and room = new.room;
  return null;
end $$;
create trigger entered_room after insert on public.room_players
  for each row execute function private.entered_room();

-- ---- Players ----

-- A game that is open asks the lobby at least every 20 seconds.
create function private.status_of(p_player uuid) returns text
language sql stable set search_path = '' as $$
  select case
    when p.seen_at < now() - interval '45 seconds' then 'offline'
    when private.match_of(p.id) is not null then 'playing'
    else 'online' end
  from public.profiles p where p.id = p_player
$$;

create function private.find_player(p_name text) returns uuid
language sql stable set search_path = '' as $$
  select id from public.profiles where name_key = lower(normalize(p_name, nfkc) collate "und-x-icu")
$$;

-- ---- Lobby ----

-- Everything a player needs outside a match. Also tells the others that the player is here.
create function public.lobby_look(p_player uuid) returns jsonb
language plpgsql set search_path = '' as $$
begin
  update public.profiles set seen_at = now() where id = p_player;
  return public.room_look(p_player) || jsonb_build_object(
    -- How many wait for a quick match, and how long this player has waited.
    'search', (
      select jsonb_build_object(
        'players', (select count(*) from public.queue where asked_at > now() - interval '15 seconds'),
        'waited', floor(extract(epoch from clock_timestamp() - q.since) * 1000))
      from public.queue q where q.player = p_player),
    'invites', (
      select coalesce(jsonb_agg(jsonb_build_object('from', h.name, 'code', r.code, 'sheet', r.sheet)
        order by i.created_at desc), '[]')
      from public.invites i join public.rooms r on r.id = i.room join public.profiles h on h.id = r.host
      where i.player = p_player and not i.declined),
    'recent', (
      select coalesce(jsonb_agg(jsonb_build_object('name', p.name, 'status', private.status_of(p.id))
        order by met.last desc), '[]')
      from (
        select other.player, max(m.started_at) as last
        from public.match_players mine
          join public.matches m on m.id = mine.match
          join public.match_players other on other.match = mine.match and other.player <> p_player
        where mine.player = p_player group by other.player order by last desc limit 10
      ) met join public.profiles p on p.id = met.player));
end $$;

create function public.lobby_find(p_player uuid, p_name text) returns jsonb
language plpgsql set search_path = '' as $$
declare
  v_found uuid := private.find_player(p_name);
begin
  if v_found is null or v_found = p_player then perform private.refuse('no_player'); end if;
  return (select jsonb_build_object('name', name, 'status', private.status_of(id))
    from public.profiles where id = v_found);
end $$;

create function public.lobby_invite(p_player uuid, p_name text) returns jsonb
language plpgsql set search_path = '' as $$
declare
  v_room public.rooms;
  v_guest uuid := private.find_player(p_name);
  v_invite public.invites;
begin
  select * into v_room from public.rooms where host = p_player for update;
  if not found then perform private.refuse('not_host'); end if;
  if v_guest is null or v_guest = p_player then perform private.refuse('no_player'); end if;
  if exists (select 1 from public.room_players where room = v_room.id and player = v_guest) then
    perform private.refuse('already_here');
  end if;
  select * into v_invite from public.invites where room = v_room.id and player = v_guest;
  if v_invite.declined then perform private.refuse('declined'); end if;
  if v_invite.room is null then
    if (select count(*) from public.invites where room = v_room.id) >= 20 then
      perform private.refuse('too_many_invites');
    end if;
    insert into public.invites (room, player) values (v_room.id, v_guest);
    perform realtime.send(
      jsonb_build_object('from', (select name from public.profiles where id = p_player),
        'code', v_room.code, 'sheet', v_room.sheet),
      'invited', 'user:' || v_guest, true);
  end if;
  return public.lobby_find(p_player, p_name);
end $$;

create function public.lobby_decline(p_player uuid, p_code text) returns jsonb
language plpgsql set search_path = '' as $$
begin
  update public.invites i set declined = true from public.rooms r
    where r.id = i.room and r.code = p_code and i.player = p_player;
  return public.lobby_look(p_player);
end $$;

-- Enters the queue or stays in it. Starts a match at once for four players, and for two or three when
-- the first of them has waited for 30 seconds.
create function public.lobby_search(p_player uuid) returns jsonb
language plpgsql set search_path = '' as $$
declare
  v_players uuid[];
  v_first timestamptz;
  v_match uuid;
begin
  -- One search at a time, or two of them could start with the same players.
  perform pg_advisory_xact_lock(hashtext('dots.queue'));
  -- Somebody else's search has started the match already.
  if private.match_of(p_player) is not null then return public.lobby_look(p_player); end if;
  perform private.check_ready(p_player);
  perform private.leave_room(p_player);
  insert into public.queue (player) values (p_player)
    on conflict (player) do update set asked_at = clock_timestamp();
  delete from public.queue where asked_at < clock_timestamp() - interval '15 seconds';
  -- A player who is entering a room right now has the profile locked and is passed over.
  select array_agg(c.player), min(c.since) into v_players, v_first from (
    select q.player, q.since from public.queue q join public.profiles p on p.id = q.player
    order by q.since limit 4 for update of p skip locked) c;
  if cardinality(v_players) = 4
      or (cardinality(v_players) >= 2 and v_first <= clock_timestamp() - interval '30 seconds') then
    v_match := private.start_match('medium', v_players);
    delete from public.queue where player = any (v_players);
    perform realtime.send(jsonb_build_object('match', v_match), 'started', 'user:' || p, true)
      from unnest(v_players) p;
  end if;
  return public.lobby_look(p_player);
end $$;

create function public.lobby_cancel(p_player uuid) returns jsonb
language plpgsql set search_path = '' as $$
begin
  delete from public.queue where player = p_player;
  return public.lobby_look(p_player);
end $$;

-- ---- Who may hear what ----

create or replace function private.may_hear(p_topic text) returns boolean
language sql stable security definer set search_path = '' as $$
  select case split_part(p_topic, ':', 1)
    when 'user' then p_topic = 'user:' || (select auth.uid())
    when 'room' then exists (
      select 1 from public.room_players where player = (select auth.uid()) and 'room:' || room = p_topic)
    when 'match' then exists (
      select 1 from public.match_players where player = (select auth.uid()) and 'match:' || match = p_topic)
    else false end
$$;

revoke all on all functions in schema private from public, anon, authenticated;
grant execute on all functions in schema private to service_role;
grant execute on function private.may_hear(text) to authenticated;
revoke all on function public.lobby_look(uuid), public.lobby_find(uuid, text), public.lobby_invite(uuid, text),
  public.lobby_decline(uuid, text), public.lobby_search(uuid), public.lobby_cancel(uuid)
  from public, anon, authenticated;
