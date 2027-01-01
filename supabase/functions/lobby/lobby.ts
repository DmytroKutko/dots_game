import { z } from "zod";
import { ask, type Database } from "../_shared/database.ts";
import { Code, Place, Sheet } from "../_shared/place.ts";

const Name = z.string().max(200);

/** What a player can ask in the lobby. An invitation is accepted by joining its room. */
export const LobbyRequest = z.discriminatedUnion("action", [
  /** An open game looks at least every 20 seconds: that is how others know it is online. */
  z.strictObject({ action: z.literal("look") }),
  z.strictObject({ action: z.literal("find"), name: Name }),
  z.strictObject({ action: z.literal("invite"), name: Name }),
  z.strictObject({ action: z.literal("decline"), code: Code }),
  /** Repeated every 3 seconds while the player waits for a quick match. */
  z.strictObject({ action: z.literal("search") }),
  z.strictObject({ action: z.literal("cancel") }),
]);
export type LobbyRequest = z.infer<typeof LobbyRequest>;

const Person = z.strictObject({
  name: z.string(),
  status: z.enum(["offline", "online", "playing"]),
});
export type Person = z.infer<typeof Person>;

const View = Place.extend({
  /** Players waiting for a quick match, and how long this one has waited, in milliseconds. */
  search: z.strictObject({ players: z.int(), waited: z.int() }).nullable(),
  invites: z.array(
    z.strictObject({ from: z.string(), code: z.string(), sheet: Sheet }),
  ),
  recent: z.array(Person),
});
export type View = z.infer<typeof View>;

export interface Lobby {
  /** The person for `find` and `invite`, the whole lobby otherwise. Throws `Refused`. */
  do(player: string, request: LobbyRequest): Promise<View | Person>;
}

export function lobbyInDatabase(db: Database): Lobby {
  return {
    async do(player, request) {
      const args: Record<string, unknown> = { p_player: player };
      if ("name" in request) args.p_name = request.name;
      if ("code" in request) args.p_code = request.code;
      const answer = await ask(db, `lobby_${request.action}`, args);
      return "name" in request ? Person.parse(answer) : View.parse(answer);
    },
  };
}
