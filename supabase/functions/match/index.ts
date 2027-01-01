// Judges one command of a match. Until matches are stored in the database the caller brings the whole
// match, so only the server's own secret key may ask.
import { withSupabase } from "@supabase/server";
import { Game } from "../_shared/game.ts";
import { handle } from "./handler.ts";

const game = Game.load();

export default {
  fetch: withSupabase(
    { auth: "secret" },
    async (req) => handle(req, await game),
  ),
};
