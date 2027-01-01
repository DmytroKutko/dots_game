import { assertEquals, assertRejects } from "@std/assert";
import { Refused } from "../_shared/database.ts";
import { loadGame } from "../_shared/game.ts";
import { handle } from "./handler.ts";
import type { Lobby, LobbyRequest } from "./lobby.ts";

const game = await loadGame();

async function ask(body: unknown, lobby: Lobby) {
  const req = new Request("http://localhost/lobby", {
    method: "POST",
    body: JSON.stringify(body),
  });
  const response = await handle(req, "a", game, lobby);
  return [response.status, await response.json()];
}

Deno.test("a friend is looked for by the tidied name", async () => {
  const asked: LobbyRequest[] = [];
  const person = { name: "Оля К", status: "online" as const };
  const lobby: Lobby = {
    do(_player, request) {
      asked.push(request);
      return Promise.resolve(person);
    },
  };
  assertEquals(await ask({ action: "find", name: " Оля\u200B  К " }, lobby), [
    200,
    person,
  ]);
  await ask({ action: "decline", code: "abc-def" }, lobby);
  assertEquals(asked, [{ action: "find", name: "Оля К" }, {
    action: "decline",
    code: "ABCDEF",
  }]);
});

Deno.test("nonsense never reaches the lobby", async () => {
  const lobby: Lobby = { do: () => Promise.reject(new Error("asked")) };
  const wrong = [
    null,
    {},
    { action: "fly" },
    { action: "find" },
    { action: "invite", name: 5 },
    { action: "invite", name: "я".repeat(201) },
    { action: "search", player: "b" },
  ];
  for (const body of wrong) {
    assertEquals(await ask(body, lobby), [400, { error: "bad_request" }]);
  }
});

Deno.test("a refusal has its reason, a broken database is an error", async () => {
  const no: Lobby = { do: () => Promise.reject(new Refused("no_player")) };
  assertEquals(await ask({ action: "look" }, no), [409, {
    error: "no_player",
  }]);
  const down: Lobby = { do: () => Promise.reject(new Error("down")) };
  await assertRejects(() => ask({ action: "look" }, down), Error, "down");
});
