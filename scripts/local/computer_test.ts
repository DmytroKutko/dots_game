import { Computer } from "./computer.ts";

Deno.test("a move heard before the first answer does not hide the own seat", () => {
  const player = { id: "b", token: "", refresh: "", name: "b", user: null };
  const computer = new Computer(player, "m", { level: "easy" });
  const command = { seat: 0, kind: "place", at: 5, t: 10 };
  const state = { turn: 1, ending: "", standing: ["playing", "playing"] };
  computer.hear({ event: "command", payload: { version: 1, command, state } });
  // This answer left the server before the move was made.
  computer.take({
    version: 0,
    sheet: "small",
    names: ["a", "b"],
    seat: 1,
    commands: [],
    state: { ...state, turn: 0 },
    now: 5,
  });
  if (computer.seat !== 1) throw new Error(`the seat is ${computer.seat}`);
  if (computer.commands.length !== 1) throw new Error("the move is forgotten");
});
