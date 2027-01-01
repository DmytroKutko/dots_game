// Computer players with their own accounts play whole matches of two, three and four through the real
// server. They meet in the quick match and by invitation, lose the connection, send commands twice,
// surrender, run out of time and offer to finish.
import {
  type Answer,
  ask,
  check,
  finish,
  type Player,
  signIn,
  signOut,
  sleep,
  until,
} from "./api.ts";
import { Computer, type Habits } from "./computer.ts";
import { hangUp, listen } from "./realtime.ts";

const lobby = (player: Player, body: unknown) => ask(player, "lobby", body);

/** Asks for a quick match every second until there is one. Returns the match and the waiting time. */
async function search(player: Player): Promise<[string, number]> {
  const from = Date.now();
  while (Date.now() - from < 50_000) {
    const { json, status } = await lobby(player, { action: "search" });
    if (json?.match) return [json.match, Date.now() - from];
    if (status !== 200) break;
    await sleep(1000);
  }
  check("a quick match is found", false);
  throw new Error("no quick match");
}

/** Plays the match to its end and checks that everybody has seen the same. */
async function playOut(
  what: string,
  match: string,
  players: Player[],
  habits: Habits[],
) {
  const from = Date.now();
  const computers = players.map((p, i) => new Computer(p, match, habits[i]));
  await Promise.all(computers.map((c) => c.play()));
  await Promise.all(computers.map((c) => c.look()));
  const [first, ...others] = computers;
  for (const other of others) {
    check(
      `${what}: everybody has the same match`,
      JSON.stringify([first.commands, first.state]) ===
        JSON.stringify([other.commands, other.state]),
    );
  }
  check(
    `${what}: nobody moves twice in a row`,
    first.commands.filter((c) => c.kind === "place").every((c, i, all) =>
      i === 0 || c.seat !== all[i - 1].seat
    ),
  );
  // A player who misses the own turn loses by time and the match goes on, so look for it.
  const lost = first.state.standing.filter((s: string) => s === "out_of_time");
  const silent = habits.filter((h) => h.silentFrom !== undefined);
  check(
    `${what}: nobody runs out of time by mistake`,
    lost.length === silent.length,
    first.state.standing,
  );
  const waits = first.commands.map((c, i, all) => ({
    version: i + 1,
    kind: c.kind,
    seat: c.seat,
    ms: c.t - (all[i - 1]?.t ?? 0),
  })).sort((a, b) => b.ms - a.ms);
  console.log(`${what}: longest waits`, JSON.stringify(waits.slice(0, 4)));
  const times = computers.flatMap((c) => c.counts.times).sort((a, b) => a - b);
  const sum = (key: "stale" | "caughtUp" | "drops" | "retries") =>
    computers.reduce((n, c) => n + c.counts[key], 0);
  console.log(
    `${what}: ${first.commands.length} commands in ${
      ((Date.now() - from) / 1000).toFixed(0)
    } s, ending ${first.state.ending}, scores ${first.state.scores}, answer ${
      times[times.length >> 1].toFixed(0)
    } ms, lost connections ${sum("drops")}, gaps ${sum("caughtUp")}, stale ${
      sum("stale")
    }, sent again ${sum("retries")}`,
  );
  return first;
}

async function fourInQuickMatch(players: Player[]) {
  const found = await Promise.all(players.map(search));
  const match = found[0][0];
  check("four meet in one match", found.every(([m]) => m === match), found);
  check(
    "four do not wait",
    Math.max(...found.map(([, ms]) => ms)) < 10_000,
    found,
  );
  const end = await playOut("four, quick match", match, players, [
    { level: "medium", drops: [40, 200] },
    { level: "easy" },
    { level: "medium", surrendersAt: 120 },
    { level: "easy", drops: [90] },
  ]);
  check("the sheet is full", end.state.ending === "sheet_full", end.state);
  check(
    "one has surrendered",
    end.state.standing.filter((s: string) => s === "surrendered").length === 1,
    end.state,
  );
}

async function twoInQuickMatch(players: Player[]) {
  const ear = await listen(players[0], `user:${players[0].id}`);
  check("a player hears the own channel", ear.joined);
  const spy = await listen(players[1], `user:${players[0].id}`, undefined, {
    patience: 0,
  });
  check("nobody else does", !spy.joined);
  const found = await Promise.all(players.map(search));
  const [match, waited] = found[0];
  check("two meet in one match", found[1][0] === match, found);
  check(
    "two wait for half a minute",
    waited > 28_000 && waited < 36_000,
    found,
  );
  await until(
    "the start is heard",
    () => ear.heard.some((h: Answer["json"]) => h.payload.match === match),
  );
  const end = await playOut("two, quick match", match, players, [
    { level: "hard", drops: [30] },
    { level: "easy", offersAt: 150 },
  ]);
  check(
    "the match ends by agreement or to the last dot",
    ["agreed", "sheet_full"].includes(end.state.ending),
    end.state,
  );
}

async function threeFriends(players: Player[]) {
  const [host, second, third] = players;
  const made = await ask(host, "rooms", { action: "create", sheet: "small" });
  check("the host has a room", !!made.json?.room, made);
  for (const friend of [second, third]) {
    await lobby(friend, { action: "look" });
    const ear = await listen(friend, `user:${friend.id}`);
    const found = await lobby(host, {
      action: "find",
      name: friend.name.toUpperCase(),
    });
    check(
      "a friend is found and online",
      found.json?.status === "online",
      found,
    );
    await lobby(host, { action: "invite", name: friend.name });
    await until("the invitation is heard", () => ear.heard.length > 0);
    const invite = ear.heard[0]?.payload;
    check("it says who invites", invite?.from === host.name, invite);
    await ask(friend, "rooms", { action: "join", code: invite?.code });
  }
  const { json } = await ask(host, "rooms", { action: "start" });
  check("the friends start", !!json?.match, json);
  const end = await playOut("three friends", json.match, players, [
    { level: "medium" },
    { level: "easy", drops: [20] },
    { level: "easy", silentFrom: 60 },
  ]);
  check(
    "who went silent ran out of time, the others played on",
    end.state.standing.filter((s: string) => s === "out_of_time").length ===
        1 &&
      end.state.ending === "sheet_full",
    end.state,
  );
  const after = await lobby(host, { action: "look" });
  check(
    "the friends are now among the players met",
    after.json?.recent.length === 2 && after.json.match === null,
    after,
  );
}

const players: Player[] = [];
const mark = crypto.randomUUID().slice(0, 8);
try {
  for (let i = 0; i < 9; i++) {
    const player = await signIn();
    player.name = `Бот ${i + 1} ${mark}`;
    players.push(player);
    const named = await ask(player, "profile", { name: player.name });
    check("a name is given", named.status === 200, named);
  }
  // Four start at once, so the two who come after them have the queue for themselves.
  const four = fourInQuickMatch(players.slice(0, 4));
  await sleep(4000);
  await Promise.all([
    four,
    twoInQuickMatch(players.slice(4, 6)),
    threeFriends(players.slice(6)),
  ]);
} catch (error) {
  check("the players get through", false, String(error));
} finally {
  await hangUp();
  await signOut(players);
}
finish("online");
