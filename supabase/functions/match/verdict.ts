// What the judge is asked and what it answers. The shapes follow packages/judge/case.blood.
import { z } from "zod";

export const Kind = z.enum([
  "place",
  "surrender",
  "timeout",
  "offer",
  "accept",
  "decline",
]);

export const Command = z.strictObject({
  seat: z.int().min(0).max(3),
  kind: Kind,
  at: z.int().min(0).optional(),
  /** Milliseconds from the start of the match, by the database's clock. */
  t: z.int().min(0),
});
export type Command = z.infer<typeof Command>;

export interface Question {
  sheet: string;
  players: number;
  commands: Command[];
  next?: Command;
}

/** The match as the judge sees it. */
const State = z.strictObject({
  turn: z.int(),
  turn_ends: z.int(),
  scores: z.array(z.int()),
  standing: z.array(z.enum(["playing", "surrendered", "out_of_time"])),
  offer: z.strictObject({
    seat: z.int(),
    until: z.int(),
    accepted: z.array(z.int()),
  }).nullable(),
  ending: z.enum(["", "sheet_full", "agreed", "last_standing", "abandoned"]),
  winners: z.array(z.int()),
});
export type State = z.infer<typeof State>;

export const Verdict = State.extend({
  status: z.enum(["accepted", "refused", "broken"]),
  reason: z.string(),
  broken_at: z.int(),
});
