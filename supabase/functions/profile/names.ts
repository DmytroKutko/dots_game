// Where names are kept: the port the handler needs, and the database behind it.
import type { SupabaseContext } from "@supabase/server";

export interface Names {
  /** Gives the name to the player. Another player's name is never taken away. */
  give(player: string, name: string): Promise<"given" | "taken">;
}

/** Postgres: a value that must be unique is there already. */
const NOT_UNIQUE = "23505";

export function namesInDatabase(db: SupabaseContext["supabaseAdmin"]): Names {
  return {
    async give(player, name) {
      const { error } = await db.from("profiles").upsert({ id: player, name });
      if (!error) return "given";
      if (error.code === NOT_UNIQUE) return "taken";
      throw new Error(`cannot save the name: ${error.code}`);
    },
  };
}
