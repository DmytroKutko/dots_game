import { z } from "zod";

export const Sheet = z.enum(["small", "medium", "large"]);

/** Codes are read aloud and typed by hand: small letters, spaces and dashes do not matter. */
export const Code = z.string().max(20).transform((code) =>
  code.replace(/[\s-]/g, "").toUpperCase()
);

/** Where the player is now: in a room, in a match, or nowhere. */
export const Place = z.strictObject({
  room: z.strictObject({
    id: z.uuid(),
    code: z.string(),
    sheet: Sheet,
    players: z.array(z.strictObject({ name: z.string(), host: z.boolean() })),
  }).nullable(),
  match: z.uuid().nullable(),
});
export type Place = z.infer<typeof Place>;
