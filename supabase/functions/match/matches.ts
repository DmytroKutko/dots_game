// Where matches are kept: the port the handler needs, and the database behind it.
import { z } from "zod";
import { ask, type Database } from "../_shared/database.ts";
import { Command, type State } from "./verdict.ts";

const Stored = z.strictObject({
  match: z.uuid(),
  sheet: z.enum(["small", "medium", "large"]),
  players: z.int(),
  version: z.int(),
  ending: z.string().nullable(),
  /** Of the player who asks. */
  seat: z.int(),
  /** Milliseconds from the start of the match. */
  now: z.int(),
  names: z.array(z.string()),
  repeated: z.boolean(),
  commands: z.array(Command),
});
export type Stored = z.infer<typeof Stored>;

export interface Matches {
  /** Null when there is no such match or the player is not in it. */
  load(player: string, match: string, commandId?: string): Promise<
    Stored | null
  >;
  /** False when another command came first. */
  commit(
    match: string,
    version: number,
    commandId: string,
    command: Command,
    state: State,
  ): Promise<boolean>;
}

export function matchesInDatabase(db: Database): Matches {
  return {
    async load(player, match, commandId) {
      const found = await ask(db, "match_load", {
        p_player: player,
        p_match: match,
        p_command: commandId ?? null,
      });
      return Stored.nullable().parse(found);
    },
    async commit(match, version, commandId, command, state) {
      return z.boolean().parse(
        await ask(db, "match_commit", {
          p_match: match,
          p_version: version,
          p_command_id: commandId,
          p_command: command,
          p_state: state,
        }),
      );
    },
  };
}
