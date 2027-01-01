import { z } from "zod";
import { ask, type Database } from "../_shared/database.ts";
import { Code, Place, Sheet } from "../_shared/place.ts";

/** What a player can ask about rooms. */
export const RoomRequest = z.discriminatedUnion("action", [
  z.strictObject({ action: z.literal("look") }),
  z.strictObject({ action: z.literal("create"), sheet: Sheet }),
  z.strictObject({ action: z.literal("join"), code: Code }),
  z.strictObject({ action: z.literal("leave") }),
  z.strictObject({ action: z.literal("sheet"), sheet: Sheet }),
  z.strictObject({ action: z.literal("start") }),
]);
export type RoomRequest = z.infer<typeof RoomRequest>;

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
