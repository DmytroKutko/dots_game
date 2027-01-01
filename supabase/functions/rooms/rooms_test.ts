import { assertEquals, assertRejects } from "@std/assert";
import { Refused } from "../_shared/database.ts";
import { handle } from "./handler.ts";
import type { Place } from "../_shared/place.ts";
import type { RoomRequest, Rooms } from "./rooms.ts";

const nowhere: Place = { room: null, match: null };

async function ask(body: unknown, rooms: Rooms) {
  const req = new Request("http://localhost/rooms", {
    method: "POST",
    body: JSON.stringify(body),
  });
  const response = await handle(req, "a", rooms);
  return [response.status, await response.json()];
}

Deno.test("a typed code may have small letters, spaces and dashes", async () => {
  const asked: RoomRequest[] = [];
  const rooms: Rooms = {
    do(_player, request) {
      asked.push(request);
      return Promise.resolve(nowhere);
    },
  };
  assertEquals(await ask({ action: "join", code: " krp-k4 8" }, rooms), [
    200,
    nowhere,
  ]);
  assertEquals(asked, [{ action: "join", code: "KRPK48" }]);
});

Deno.test("nonsense never reaches the rooms", async () => {
  const rooms: Rooms = { do: () => Promise.reject(new Error("asked")) };
  const wrong = [
    null,
    {},
    { action: "fly" },
    { action: "create" },
    { action: "create", sheet: "10x10" },
    { action: "join" },
    { action: "start", player: "b" },
  ];
  for (const body of wrong) {
    assertEquals(await ask(body, rooms), [400, { error: "bad_request" }]);
  }
});

Deno.test("a refusal has its reason, a broken database is an error", async () => {
  const full: Rooms = { do: () => Promise.reject(new Refused("room_full")) };
  assertEquals(await ask({ action: "look" }, full), [409, {
    error: "room_full",
  }]);
  const down: Rooms = { do: () => Promise.reject(new Error("down")) };
  await assertRejects(() => ask({ action: "look" }, down), Error, "down");
});
