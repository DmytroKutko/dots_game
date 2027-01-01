import { Refused } from "../_shared/database.ts";
import { readJson, refuse } from "../_shared/http.ts";
import { RoomRequest, type Rooms } from "./rooms.ts";

/** Answers with the place of the player after the request, or with the reason of a refusal. */
export async function handle(
  req: Request,
  player: string,
  rooms: Rooms,
): Promise<Response> {
  const body = await readJson(req, 1024);
  if ("refused" in body) return body.refused;
  const request = RoomRequest.safeParse(body.json);
  if (!request.success) return refuse(400, "bad_request");
  try {
    return Response.json(await rooms.do(player, request.data));
  } catch (error) {
    if (error instanceof Refused) return refuse(409, error.message);
    throw error;
  }
}
