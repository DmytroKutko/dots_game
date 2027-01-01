import { withSupabase } from "@supabase/server";
import { refuse } from "../_shared/http.ts";
import { handle } from "./handler.ts";
import { roomsInDatabase } from "./rooms.ts";

export default {
  fetch: withSupabase({ auth: "user" }, (req, ctx) => {
    const player = ctx.userClaims?.id;
    if (!player) return Promise.resolve(refuse(401, "no_player"));
    return handle(req, player, roomsInDatabase(ctx.supabaseAdmin));
  }),
};
