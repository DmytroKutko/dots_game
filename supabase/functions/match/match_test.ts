import { assert, assertEquals } from "@std/assert";
import { Game } from "../_shared/game.ts";
import { handle } from "./handler.ts";

const game = await Game.load();
const recorded = (await Deno.readTextFile(
  new URL("../../../build/recorded.txt", import.meta.url),
)).trimEnd().split("\n");

function post(body: string): Promise<Response> {
  return handle(
    new Request("http://localhost/match", { method: "POST", body }),
    game,
  );
}

const first = {
  sheet: "small",
  players: 2,
  commands: [],
  next: { seat: 0, kind: "place", at: 5 },
};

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

Deno.test("a good command is accepted, a bad one is refused with a reason", async () => {
  const good = await (await post(JSON.stringify(first))).json();
  assertEquals([good.status, good.turn], ["accepted", 1]);
  const again = {
    ...first,
    commands: [first.next],
    next: { ...first.next, seat: 1 },
  };
  const bad = await (await post(JSON.stringify(again))).json();
  assertEquals([bad.status, bad.reason], ["refused", "taken"]);
});

Deno.test("a damaged match is reported, not played", async () => {
  const damaged = { ...first, commands: [first.next, first.next] };
  const answer = await (await post(JSON.stringify(damaged))).json();
  assertEquals([answer.status, answer.broken_at], ["broken", 1]);
});

Deno.test("only the three sheets and 2 to 4 players are accepted", async () => {
  for (
    const wrong of [{ sheet: "10x10" }, { players: 1 }, { players: 5 }, {
      extra: 1,
    }]
  ) {
    const response = await post(JSON.stringify({ ...first, ...wrong }));
    assertEquals(response.status, 400);
    await response.body?.cancel();
  }
});

Deno.test("nonsense never reaches the judge", async () => {
  for (const body of ["", "{", "[]", "null"]) {
    assertEquals((await post(body)).status, 400);
  }
  assertEquals((await post(" ".repeat(70_000))).status, 413);
  const get = await handle(new Request("http://localhost/match"), game);
  assertEquals(get.status, 405);
});

Deno.test("the judge itself answers any text", async () => {
  for (const text of ["", "{", "[]", "\u0000", "крапки", "9".repeat(50_000)]) {
    assertEquals(JSON.parse(await game.call("judge", text)).status, "broken");
  }
});
