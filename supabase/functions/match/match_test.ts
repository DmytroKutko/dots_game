import { assert, assertEquals } from "@std/assert";
import { loadGame } from "../_shared/game.ts";
import { handle } from "./handler.ts";
import type { Matches } from "./matches.ts";
import type { Command } from "./verdict.ts";

const game = await loadGame();
const recorded = (await Deno.readTextFile(
  new URL("../../../build/recorded.txt", import.meta.url),
)).trimEnd().split("\n");

const MATCH = "00000000-0000-4000-8000-000000000001";

/** One match of players a and b in memory. `beat` plays this command just before the next commit. */
function inMemory(players = ["a", "b"]) {
  const log: { id: string; command: Command }[] = [];
  const db = {
    log,
    now: 1000,
    ending: null as string | null,
    beat: undefined as Command | undefined,
  };
  const matches: Matches = {
    load(player, match, commandId) {
      const seat = players.indexOf(player);
      if (match !== MATCH || seat < 0) return Promise.resolve(null);
      return Promise.resolve({
        match,
        sheet: "small",
        players: players.length,
        version: log.length,
        ending: db.ending,
        seat,
        now: db.now,
        names: players,
        repeated: log.some((c) =>
          c.id === commandId && c.command.seat === seat
        ),
        commands: log.map((c) => c.command),
      });
    },
    commit(_match, version, id, command, state) {
      if (db.beat) log.push({ id: crypto.randomUUID(), command: db.beat });
      db.beat = undefined;
      if (version !== log.length) return Promise.resolve(false);
      log.push({ id, command });
      db.ending = state.ending || null;
      return Promise.resolve(true);
    },
  };
  const ask = async (player: string, body: unknown) => {
    const text = typeof body === "string" ? body : JSON.stringify(body);
    const response = await handle(
      new Request("http://localhost/match", { method: "POST", body: text }),
      player,
      game,
      matches,
    );
    return { http: response.status, ...await response.json() };
  };
  return { db, ask };
}

function place(version: number, at: number, id = crypto.randomUUID()) {
  return { action: "play", match: MATCH, version, id, kind: "place", at };
}

function say(version: number, kind: string) {
  return {
    action: "play",
    match: MATCH,
    version,
    id: crypto.randomUUID(),
    kind,
  };
}

Deno.test("WebAssembly answers recorded matches exactly like the native build", async () => {
  assert(recorded.length >= 100);
  for (let i = 0; i < recorded.length; i += 2) {
    assertEquals(await game.call("judge", recorded[i]), recorded[i + 1]);
  }
});

Deno.test("a whole match on the large sheet is judged in less than 100 ms", async () => {
  const longest = recorded.reduce((a, b) => a.length > b.length ? a : b);
  await game.call("judge", longest);
  const times: number[] = [];
  for (let i = 0; i < 9; i++) {
    const from = performance.now();
    await game.call("judge", longest);
    times.push(performance.now() - from);
  }
  const median = times.sort((a, b) => a - b)[4];
  console.log(
    `median ${median.toFixed(1)} ms, worst ${times[8].toFixed(1)} ms`,
  );
  assert(median < 100);
});

Deno.test("a good command is written with the server's time, a bad one is not", async () => {
  const { db, ask } = inMemory();
  const good = await ask("a", place(0, 5));
  assertEquals([good.status, good.version, good.state.turn], [
    "accepted",
    1,
    1,
  ]);
  assertEquals(db.log[0].command, { seat: 0, kind: "place", at: 5, t: 1000 });
  const taken = await ask("b", place(1, 5));
  assertEquals([taken.status, taken.reason], ["refused", "taken"]);
  const hasty = await ask("a", place(1, 6));
  assertEquals(hasty.reason, "not_your_turn");
  assertEquals(db.log.length, 1);
});

Deno.test("the same command sent twice counts once", async () => {
  const { db, ask } = inMemory();
  const command = place(0, 5);
  await ask("a", command);
  const again = await ask("a", command);
  assertEquals([again.status, again.version, db.log.length], [
    "accepted",
    1,
    1,
  ]);
});

Deno.test("a player who has not seen the last move gets the whole match", async () => {
  const { db, ask } = inMemory();
  await ask("a", place(0, 5));
  const late = await ask("b", place(0, 6));
  assertEquals([late.status, late.version, late.seat], ["stale", 1, 1]);
  assertEquals(late.commands.length, 1);
  assertEquals(db.log.length, 1);
});

Deno.test("of two commands at the same moment one counts", async () => {
  const { db, ask } = inMemory();
  db.beat = { seat: 1, kind: "offer", t: 1000 };
  const beaten = await ask("a", place(0, 5));
  assertEquals([beaten.status, beaten.version], ["stale", 1]);
  assertEquals(db.log.length, 1);
});

Deno.test("sixty seconds are counted by the server", async () => {
  const { db, ask } = inMemory();
  assertEquals((await ask("b", say(0, "timeout"))).reason, "too_early");
  db.now = 60_000;
  assertEquals((await ask("a", place(0, 5))).reason, "too_late");
  const over = await ask("b", say(0, "timeout"));
  assertEquals([over.status, over.state.ending, over.state.winners], [
    "accepted",
    "last_standing",
    [1],
  ]);
  const after = await ask("a", place(1, 5));
  assertEquals([after.status, after.reason], ["refused", "over"]);
});

Deno.test("the clock set back does not stop the match", async () => {
  const { db, ask } = inMemory();
  await ask("a", place(0, 5));
  db.now = 900;
  assertEquals((await ask("b", place(1, 6))).status, "accepted");
  assertEquals(db.log[1].command.t, 1000);
});

Deno.test("an abandoned match is over without a winner", async () => {
  const { db, ask } = inMemory();
  db.ending = "abandoned";
  const seen = await ask("a", { action: "look", match: MATCH });
  assertEquals([seen.state.ending, seen.state.winners], ["abandoned", []]);
  assertEquals((await ask("a", place(0, 5))).reason, "over");
});

Deno.test("a stranger learns nothing", async () => {
  const { ask } = inMemory();
  const look = { action: "look", match: MATCH };
  for (const body of [look, place(0, 5)]) {
    assertEquals(await ask("c", body), { http: 404, error: "no_match" });
  }
});

Deno.test("nonsense never reaches the match", async () => {
  const { db, ask } = inMemory();
  const wrong = [
    "",
    "{",
    "null",
    { action: "look" },
    { ...place(0, 5), seat: 1 },
    { ...place(0, 5), t: 0 },
    { ...place(0, 5), at: undefined },
    { ...place(0, 5), at: 768 },
    { ...say(0, "surrender"), at: 5 },
    say(0, "agree"),
  ];
  for (const body of wrong) assertEquals((await ask("a", body)).http, 400);
  assertEquals((await ask("a", " ".repeat(2000))).http, 413);
  assertEquals(db.log.length, 0);
});

Deno.test("the judge itself answers any text", async () => {
  for (const text of ["", "{", "[]", "\u0000", "крапки", "9".repeat(50_000)]) {
    assertEquals(JSON.parse(await game.call("judge", text)).status, "broken");
  }
});
