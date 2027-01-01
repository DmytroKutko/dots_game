// What the judge is asked and what it answers. The shapes follow packages/judge/case.blood.
import { z } from "zod";

const Command = z.strictObject({
  seat: z.int().min(0).max(3),
  kind: z.enum(["place", "surrender", "timeout"]),
  at: z.int().min(0).max(767).optional(),
});

/** Only the shape and the limits. What the rules allow is the judge's business. */
export const Question = z.strictObject({
  sheet: z.enum(["small", "medium", "large"]),
  players: z.int().min(2).max(4),
  // Every point of the large sheet once, and every player may leave once.
  commands: z.array(Command).max(772),
  next: Command,
});
export type Question = z.infer<typeof Question>;

export const Verdict = z.strictObject({
  status: z.enum(["accepted", "refused", "broken"]),
  reason: z.string(),
  broken_at: z.int(),
  turn: z.int(),
  scores: z.array(z.int()),
  standing: z.array(
    z.enum(["absent", "playing", "surrendered", "out_of_time"]),
  ),
  ending: z.enum(["", "sheet_full", "agreed", "last_standing"]),
  winners: z.array(z.int()),
});
export type Verdict = z.infer<typeof Verdict>;
