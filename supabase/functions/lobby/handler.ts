import { Refused } from "../_shared/database.ts";
import type { Game } from "../_shared/game.ts";
import { readJson, refuse } from "../_shared/http.ts";
import { type Lobby, LobbyRequest } from "./lobby.ts";

export async function handle(
  req: Request,
  player: string,
  game: Game,
  lobby: Lobby,
): Promise<Response> {
  const body = await readJson(req, 2048);
  if ("refused" in body) return body.refused;
  const request = LobbyRequest.safeParse(body.json);
  if (!request.success) return refuse(400, "bad_request");
  const asked = request.data;
  // A name is looked for exactly as it was tidied when its owner chose it.
  if ("name" in asked) asked.name = await game.call("tidy_name", asked.name);
  try {
    return Response.json(await lobby.do(player, asked));
  } catch (error) {
    if (error instanceof Refused) return refuse(409, error.message);
    throw error;
  }
}
