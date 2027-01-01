import type { Game } from "../_shared/game.ts";
import { readJson, refuse } from "../_shared/http.ts";
import { decide } from "./judge.ts";
import { Question } from "./verdict.ts";

/** A whole match on the large sheet is about 30 KB. */
const MAX_BODY = 64 * 1024;

export async function handle(req: Request, game: Game): Promise<Response> {
  const body = await readJson(req, MAX_BODY);
  if ("refused" in body) return body.refused;
  const question = Question.safeParse(body.json);
  if (!question.success) return refuse(400, "bad_request");
  return Response.json(await decide(game, question.data));
}
