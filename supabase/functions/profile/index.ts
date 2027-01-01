import { withSupabase } from "@supabase/server";
import { loadGame } from "../_shared/game.ts";
import { refuse } from "../_shared/http.ts";
import { handle } from "./handler.ts";
import { namesInDatabase } from "./names.ts";

const game = loadGame();

export default {
  fetch: withSupabase({ auth: "user" }, async (req, ctx) => {
    const player = ctx.userClaims?.id;
    if (!player) return refuse(401, "no_player");
    // Players may not write profiles, so the function does it, and only for the one who asks.
    return handle(req, player, await game, namesInDatabase(ctx.supabaseAdmin));
  }),
};
