import { assertEquals, assertRejects } from "@std/assert";
import { loadGame } from "../_shared/game.ts";
import { handle } from "./handler.ts";
import type { Names } from "./names.ts";

const game = await loadGame();

function inMemory(): Names & { all: Map<string, string> } {
  const all = new Map<string, string>();
  return {
    all,
    give(player, name) {
      for (const [other, used] of all) {
        if (other !== player && used === name) return Promise.resolve("taken");
      }
      all.set(player, name);
      return Promise.resolve("given");
    },
  };
}

async function ask(names: Names, player: string, body: unknown) {
  const text = typeof body === "string" ? body : JSON.stringify(body);
  const req = new Request("http://localhost/profile", {
    method: "POST",
    body: text,
  });
  const response = await handle(req, player, game, names);
  return [response.status, await response.json()];
}

Deno.test("a name is tidied by the game's own rule before it is kept", async () => {
  const names = inMemory();
  assertEquals(await ask(names, "a", { name: "  Оля\u200B \n К " }), [200, {
    name: "Оля К",
  }]);
  assertEquals(names.all.get("a"), "Оля К");
});

Deno.test("a player can change the name and frees the old one", async () => {
  const names = inMemory();
  await ask(names, "a", { name: "Оля" });
  assertEquals(await ask(names, "b", { name: "Оля" }), [409, {
    error: "name_taken",
  }]);
  await ask(names, "a", { name: "Їжак" });
  assertEquals((await ask(names, "b", { name: "Оля" }))[0], 200);
});

Deno.test("a name that cannot be seen is refused", async () => {
  for (const name of ["", "   ", "\u200B\u00A0", "\u3164"]) {
    assertEquals(await ask(inMemory(), "a", { name }), [422, {
      error: "empty_name",
    }]);
  }
});

Deno.test("nonsense is refused, also a name for somebody else", async () => {
  const names = inMemory();
  const wrong = ["", "{", "null", {}, { name: 5 }, { name: "я".repeat(201) }, {
    name: "Оля",
    id: "b",
  }];
  for (const body of wrong) {
    assertEquals((await ask(names, "a", body))[0], 400);
  }
  assertEquals((await ask(names, "a", "x".repeat(3000)))[0], 413);
  assertEquals(names.all.size, 0);
});

Deno.test("a broken database is an error, not a taken name", async () => {
  const names: Names = { give: () => Promise.reject(new Error("down")) };
  await assertRejects(() => ask(names, "a", { name: "Оля" }), Error, "down");
});
