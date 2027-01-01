// The rules are in Blood. Nothing here knows how the game is played.
import type { Game } from "../_shared/game.ts";
import { type Question, Verdict } from "./verdict.ts";

export async function decide(game: Game, question: Question): Promise<Verdict> {
  return Verdict.parse(
    JSON.parse(await game.call("judge", JSON.stringify(question))),
  );
}
