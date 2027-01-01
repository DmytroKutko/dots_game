// The part of the game that the server needs, built by scripts/build-server.sh.
import { Wasm } from "./wasm.ts";

export type Game = Wasm<"judge" | "tidy_name">;

export const loadGame = (): Promise<Game> =>
  Wasm.load(new URL("./game.wasm", import.meta.url));
