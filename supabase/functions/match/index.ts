import { withSupabase } from "@supabase/server";
import { loadGame } from "../_shared/game.ts";
import { refuse } from "../_shared/http.ts";
import { handle } from "./handler.ts";
import { matchesInDatabase } from "./matches.ts";

const game = loadGame();

export default {
  fetch: withSupabase({ auth: "user" }, async (req, ctx) => {
    const player = ctx.userClaims?.id;
    if (!player) return refuse(401, "no_player");
    return handle(
      req,
      player,
      await game,
      matchesInDatabase(ctx.supabaseAdmin),
    );
  }),
};
