// Calls the SQL functions that only the server may use.
import type { SupabaseContext } from "@supabase/server";

export type Database = SupabaseContext["supabaseAdmin"];

/** The database said no for a reason the player can understand, such as `room_full`. */
export class Refused extends Error {}

/** The code that `private.refuse` raises in the migrations. */
const REFUSED = "P0001";

export async function ask(
  db: Database,
  name: string,
  args: Record<string, unknown>,
): Promise<unknown> {
  const { data, error } = await db.rpc(name, args);
  if (!error) return data;
  if (error.code === REFUSED) throw new Refused(error.message);
  throw new Error(`${name} failed: ${error.code} ${error.message}`);
}
