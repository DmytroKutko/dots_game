import { z } from "zod";
import type { Game } from "../_shared/game.ts";
import { readJson, refuse } from "../_shared/http.ts";
import type { Names } from "./names.ts";

const Body = z.strictObject({ name: z.string().max(200) });

/** Sets or changes the name of `player`, who is known from the sign-in and never from the request. */
export async function handle(
  req: Request,
  player: string,
  game: Game,
  names: Names,
): Promise<Response> {
  const body = await readJson(req, 2048);
  if ("refused" in body) return body.refused;
  const asked = Body.safeParse(body.json);
  if (!asked.success) return refuse(400, "bad_request");
  const name = await game.call("tidy_name", asked.data.name);
  if (name === "") return refuse(422, "empty_name");
  if (await names.give(player, name) === "taken") {
    return refuse(409, "name_taken");
  }
  return Response.json({ name });
}
