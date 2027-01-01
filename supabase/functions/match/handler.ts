import { z } from "zod";
import type { Game } from "../_shared/game.ts";
import { readJson, refuse } from "../_shared/http.ts";
import { decide } from "./judge.ts";
import type { Matches, Stored } from "./matches.ts";
import { type Command, Kind, type State } from "./verdict.ts";

const Body = z.discriminatedUnion("action", [
  /** The whole match, also after a lost connection. */
  z.strictObject({ action: z.literal("look"), match: z.uuid() }),
  /** `id` is new for every command and the same when it is sent again. `version` is the match the player saw. */
  z.strictObject({
    action: z.literal("play"),
    match: z.uuid(),
    version: z.int().min(0),
    id: z.uuid(),
    kind: Kind,
    at: z.int().min(0).max(767).optional(),
  }).refine((play) => (play.kind === "place") === (play.at !== undefined)),
]);
type Play = Extract<z.infer<typeof Body>, { action: "play" }>;

export async function handle(
  req: Request,
  player: string,
  game: Game,
  matches: Matches,
): Promise<Response> {
  const body = await readJson(req, 1024);
  if ("refused" in body) return body.refused;
  const asked = Body.safeParse(body.json);
  if (!asked.success) return refuse(400, "bad_request");
  if (asked.data.action === "play") {
    return play(player, asked.data, game, matches);
  }
  const stored = await matches.load(player, asked.data.match);
  return stored ? whole(stored, game) : refuse(404, "no_match");
}

/**
 * - `accepted`, also for a command that was accepted earlier;
 * - `refused` with the reason from the rules;
 * - `stale` with the whole match: something happened that the player had not seen.
 */
async function play(
  player: string,
  asked: Play,
  game: Game,
  matches: Matches,
): Promise<Response> {
  // Twice at most: when another command comes first, the second look finds a newer version.
  for (let attempt = 0; attempt < 2; attempt++) {
    const stored = await matches.load(player, asked.match, asked.id);
    if (!stored) return refuse(404, "no_match");
    if (stored.repeated) return whole(stored, game, { status: "accepted" });
    if (stored.version !== asked.version) {
      return whole(stored, game, { status: "stale" });
    }
    if (stored.ending !== null) {
      return whole(stored, game, { status: "refused", reason: "over" });
    }
    const next: Command = {
      seat: stored.seat,
      kind: asked.kind,
      at: asked.at,
      // The clock of the database may be set back a little; the match's own time never is.
      t: Math.max(stored.now, stored.commands.at(-1)?.t ?? 0),
    };
    const { sheet, players, commands } = stored;
    const verdict = await decide(game, { sheet, players, commands, next });
    const { now, version } = stored;
    if (!verdict.accepted) {
      const { reason, state } = verdict;
      return Response.json({ status: "refused", reason, version, now, state });
    }
    const { state } = verdict;
    if (await matches.commit(asked.match, version, asked.id, next, state)) {
      return Response.json({
        status: "accepted",
        version: version + 1,
        now,
        state,
      });
    }
  }
  throw new Error("a newer match has the old version");
}

async function whole(
  stored: Stored,
  game: Game,
  outcome: { status?: string; reason?: string } = {},
): Promise<Response> {
  const { repeated: _, ending, ...match } = stored;
  const { sheet, players, commands } = match;
  const { state } = await decide(game, { sheet, players, commands });
  const shown: State = ending === "abandoned"
    ? { ...state, ending, turn_ends: 0, offer: null }
    : state;
  return Response.json({ ...outcome, ...match, state: shown });
}
