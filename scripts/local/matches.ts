// Five players on the local Supabase. Three meet in a room and play a whole recorded match, hearing
// everything through Realtime; two others wait until one of them runs out of time.
import { createClient, type RealtimeChannel } from "@supabase/supabase-js";
import {
  type Answer,
  ask,
  call,
  check,
  finish,
  open,
  type Player,
  signIn,
  signOut,
  url,
} from "./api.ts";

interface Move {
  seat: number;
  kind: string;
  at?: number;
}

const sleep = (ms: number) => new Promise((done) => setTimeout(done, ms));

async function until(what: string, ready: () => boolean, ms = 5000) {
  const end = Date.now() + ms;
  while (!ready() && Date.now() < end) await sleep(20);
  check(what, ready());
}

const channels: RealtimeChannel[] = [];

/** Joins a private channel. `heard` collects its events in the order they come. */
async function listen(player: Player, topic: string) {
  const client = createClient(url, open, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  await client.realtime.setAuth(player.token);
  // deno-lint-ignore no-explicit-any
  const heard: { event: string; payload: any }[] = [];
  const channel: RealtimeChannel = client.channel(topic, {
    config: { private: true, presence: { key: player.name } },
  });
  channels.push(channel);
  channel.on("presence", { event: "sync" }, () => {});
  channel.on("broadcast", { event: "*" }, ({ event, payload }) => {
    heard.push({ event, payload });
  });
  const joined = await new Promise<boolean>((done) => {
    channel.subscribe((status) => {
      if (status === "SUBSCRIBED") done(true);
      if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") done(false);
    });
  });
  return { channel, heard, joined };
}

const room = (player: Player, body: unknown) => ask(player, "rooms", body);
const look = (player: Player, match: string) =>
  ask(player, "match", { action: "look", match });
const play = (
  player: Player,
  match: string,
  version: number,
  kind: string,
  at?: number,
  id: string = crypto.randomUUID(),
) => ask(player, "match", { action: "play", match, version, id, kind, at });

/** Opens a room for the players and starts the match. Returns it with the players in seat order. */
async function start(players: Player[]) {
  const [host, ...guests] = players;
  const made = await room(host, { action: "create", sheet: "small" });
  const code: string = made.json.room.code;
  for (const guest of guests) {
    await room(guest, { action: "join", code: code.toLowerCase() });
  }
  const started = await room(host, { action: "start" });
  const match: string = started.json.match;
  const names: string[] = (await look(host, match)).json.names;
  return {
    match,
    seats: names.map((n) => players.find((p) => p.name === n) as Player),
  };
}

/** The longest recorded match of three in which a player surrenders, with the expected end. */
async function recording() {
  const lines = (await Deno.readTextFile("../../build/recorded.txt"))
    .trimEnd().split("\n");
  let best: { moves: Move[]; end: Answer["json"] } | undefined;
  for (let i = 0; i < lines.length; i += 2) {
    const question = JSON.parse(lines[i]);
    const end = JSON.parse(lines[i + 1]);
    if (question.players !== 3 || end.status !== "accepted") continue;
    const moves: Move[] = [...question.commands, question.next];
    if (!moves.some((m) => m.kind === "surrender")) continue;
    if (!best || moves.length > best.moves.length) best = { moves, end };
  }
  if (!best) throw new Error("no recorded match of three");
  return best;
}

async function wholeMatch(players: Player[], stranger: Player) {
  const [host, guest, third] = players;
  check(
    "a player needs a room to start",
    (await room(host, { action: "start" })).json.error === "not_host",
  );
  const made = await room(host, { action: "create", sheet: "small" });
  const { id, code } = made.json.room;
  const inRoom = await listen(host, `room:${id}`);
  check("the host hears the room", inRoom.joined);
  check(
    "a stranger does not hear the room",
    !(await listen(stranger, `room:${id}`)).joined,
  );
  await room(guest, { action: "join", code: code.toLowerCase() });
  await room(third, { action: "join", code });
  await until("the host sees both guests come", () => inRoom.heard.length >= 2);
  check(
    "the last message has all three names",
    inRoom.heard.at(-1)?.payload.players.length === 3,
    inRoom.heard,
  );
  const guestHears = await listen(guest, `room:${id}`);
  const { json: place } = await room(host, { action: "start" });
  const match: string = place.match;
  await until(
    "a guest hears that the match has started",
    () => guestHears.heard.some((h) => h.payload.match === match),
  );

  const first = (await look(host, match)).json;
  const seats = first.names.map((n: string) =>
    players.find((p) => p.name === n)
  ) as Player[];
  const ears = await Promise.all(
    seats.map((p) => listen(p, `match:${match}`)),
  );
  check("all three hear the match", ears.every((e) => e.joined));
  check(
    "a stranger does not hear the match",
    !(await listen(stranger, `match:${match}`)).joined,
  );
  check(
    "a stranger sees no match",
    (await look(stranger, match)).status === 404,
  );
  await ears[0].channel.track({});
  await until(
    "the others see who is connected",
    () => seats[0].name in ears[1].channel.presenceState(),
  );
  // A player may try to speak as the server. Below nobody must have heard it.
  await ears[0].channel.send({
    type: "broadcast",
    event: "command",
    payload: { version: 99 },
  });

  // Everybody offers to finish at the same moment: one offer counts.
  const offers = await Promise.all(
    seats.map((p) => play(p, match, 0, "offer")),
  );
  check(
    "of three commands at once one counts",
    offers.map((o) => o.json.status).sort().join() === "accepted,stale,stale",
    offers,
  );
  const other = offers.findIndex((o) => o.json.status === "stale");
  const declined = await play(seats[other], match, 1, "decline");
  check(
    "one refusal closes the offer",
    declined.json.state?.offer === null,
    declined,
  );

  const { moves, end } = await recording();
  const times: number[] = [];
  let version = 2;
  let last = declined;
  for (const [i, move] of moves.entries()) {
    const command = crypto.randomUUID();
    const from = performance.now();
    last = await play(
      seats[move.seat],
      match,
      version,
      move.kind,
      move.at,
      command,
    );
    times.push(performance.now() - from);
    version++;
    if (last.json.status !== "accepted" || last.json.version !== version) {
      check(`move ${i} is accepted`, false, last);
      break;
    }
    if (i === 20) {
      const again = await play(
        seats[move.seat],
        match,
        version - 1,
        move.kind,
        move.at,
        command,
      );
      check(
        "a command sent again is accepted and counts once",
        again.json.status === "accepted" && again.json.version === version,
        again,
      );
      const forged = await play(seats[move.seat], match, version, "place", 190);
      check(
        "nobody moves for another player",
        forged.json.reason === "not_your_turn",
        forged,
      );
      // One player loses the connection for the rest of the match.
      await ears[2].channel.unsubscribe();
    }
  }
  const { scores, standing, ending, winners } = last.json.state;
  check(
    "the match ends exactly like the recorded one",
    JSON.stringify([scores, standing, ending, winners]) ===
      JSON.stringify([end.scores, end.standing, end.ending, end.winners]),
    [last.json.state, end],
  );
  await until(
    "every command is heard",
    () => ears[0].heard.length >= version && ears[1].heard.length >= version,
  );
  for (const { heard } of ears.slice(0, 2)) {
    check(
      "each command is heard once, in order, and only from the server",
      heard.every((h, i) => h.payload.version === i + 1) &&
        heard.length === version,
      heard.map((h) => h.payload.version),
    );
  }
  const back = (await look(seats[2], match)).json;
  check(
    "a player who returns gets the whole match",
    back.commands.length === version && back.state.ending === ending,
    back,
  );
  check(
    "nobody plays after the end",
    (await play(seats[0], match, version, "place", 1)).json.reason === "over",
  );
  check(
    "after the match the players are free",
    (await room(host, { action: "look" })).json.match === null,
  );
  times.sort((x, y) => x - y);
  console.log(
    `${moves.length} moves, median ${
      times[times.length >> 1].toFixed(0)
    } ms, worst ${times.at(-1)?.toFixed(0)} ms`,
  );
}

async function outOfTime(players: Player[]) {
  const { match, seats } = await start(players);
  const [mover, waiting] = seats;
  check(
    "one match at a time",
    (await room(mover, { action: "create", sheet: "small" })).json.error ===
      "in_match",
  );
  const early = await play(waiting, match, 0, "timeout");
  check(
    "nobody loses before the time",
    early.json.reason === "too_early",
    early,
  );
  await sleep(early.json.state.turn_ends - early.json.now + 100);
  const late = await play(mover, match, 0, "place", 5);
  check(
    "a dot after sixty seconds is too late",
    late.json.reason === "too_late",
    late,
  );
  const both = await Promise.all(
    seats.map((p) => play(p, match, 0, "timeout")),
  );
  check(
    "the time runs out once, whoever notices it",
    both.map((o) => o.json.status).sort().join() === "accepted,stale",
    both,
  );
  const over = (await look(mover, match)).json.state;
  check(
    "who ran out of time has lost",
    over.standing[0] === "out_of_time" && over.ending === "last_standing" &&
      over.winners.join() === "1",
    over,
  );
}

const players = await Promise.all(Array.from({ length: 5 }, signIn));
const mark = crypto.randomUUID().slice(0, 8);
try {
  const nameless = await room(players[0], { action: "create", sheet: "small" });
  check("a player needs a name", nameless.json.error === "no_name", nameless);
  for (const [i, player] of players.entries()) {
    player.name = `Гравець ${i + 1} ${mark}`;
    await ask(player, "profile", { name: player.name });
  }
  const tables = [
    "rooms",
    "room_players",
    "matches",
    "match_players",
    "match_commands",
  ];
  for (const table of tables) {
    const seen = await call("GET", `/rest/v1/${table}`, players[0].token);
    check(`the table ${table} is closed`, seen.status === 403, seen);
  }
  const past = await call("POST", "/rest/v1/rpc/room_look", players[0].token, {
    p_player: players[1].id,
  });
  check("the server's own functions are closed", past.status === 403, past);
  await Promise.all([
    wholeMatch(players.slice(0, 3), players[3]),
    outOfTime(players.slice(3)),
  ]);
} finally {
  await Promise.all(channels.map((c) => c.unsubscribe()));
  await signOut(players);
}
finish("matches");
