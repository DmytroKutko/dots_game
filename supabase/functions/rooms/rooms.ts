import { z } from "zod";
import { ask, type Database } from "../_shared/database.ts";

export const Sheet = z.enum(["small", "medium", "large"]);

/** What a player can ask about rooms. */
export const RoomRequest = z.discriminatedUnion("action", [
  z.strictObject({ action: z.literal("look") }),
  z.strictObject({ action: z.literal("create"), sheet: Sheet }),
  // Codes are read aloud and typed by hand: small letters, spaces and dashes do not matter.
  z.strictObject({
    action: z.literal("join"),
    code: z.string().max(20).transform((code) =>
      code.replace(/[\s-]/g, "").toUpperCase()
    ),
  }),
  z.strictObject({ action: z.literal("leave") }),
  z.strictObject({ action: z.literal("sheet"), sheet: Sheet }),
  z.strictObject({ action: z.literal("start") }),
]);
export type RoomRequest = z.infer<typeof RoomRequest>;

/** Where the player is now: in a room, in a match, or nowhere. */
export const Place = z.strictObject({
  room: z.strictObject({
    id: z.uuid(),
    code: z.string(),
    sheet: Sheet,
    players: z.array(z.strictObject({ name: z.string(), host: z.boolean() })),
  }).nullable(),
  match: z.uuid().nullable(),
});
export type Place = z.infer<typeof Place>;

export interface Rooms {
  /** Throws `Refused` when the room does not allow it. */
  do(player: string, request: RoomRequest): Promise<Place>;
}

export function roomsInDatabase(db: Database): Rooms {
  return {
    async do(player, request) {
      const args: Record<string, unknown> = { p_player: player };
      if ("sheet" in request) args.p_sheet = request.sheet;
      if ("code" in request) args.p_code = request.code;
      return Place.parse(await ask(db, `room_${request.action}`, args));
    },
  };
}
