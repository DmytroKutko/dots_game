// The rules are in Blood. Nothing here knows how the game is played.
import type { Game } from "../_shared/game.ts";
import { type Question, type State, Verdict } from "./verdict.ts";

export interface Decision {
  accepted: boolean;
  reason: string;
  state: State;
}

export async function decide(
  game: Game,
  question: Question,
): Promise<Decision> {
  const { status, reason, broken_at, ...state } = Verdict.parse(
    JSON.parse(await game.call("judge", JSON.stringify(question))),
  );
  // The server wrote the match itself, so this is a mistake of ours and not of the player.
  if (status === "broken") {
    throw new Error(`broken match: ${reason} at ${broken_at}`);
  }
  return { accepted: status === "accepted", reason, state };
}
