// What the checks of the local Supabase share: calls, players with anonymous accounts, a list of mistakes.
export const url = Deno.env.get("API_URL") ?? "";
export const open = Deno.env.get("PUBLISHABLE_KEY") ?? "";
const secret = Deno.env.get("SECRET_KEY") ?? "";

export interface Player {
  id: string;
  token: string;
  refresh: string;
  name: string;
  // deno-lint-ignore no-explicit-any
  user: any;
}

export interface Answer {
  status: number;
  // The checks look into answers of many shapes.
  // deno-lint-ignore no-explicit-any
  json: any;
}

export async function call(
  method: string,
  path: string,
  token?: string,
  body?: unknown,
  apikey = open,
): Promise<Answer> {
  const headers: Record<string, string> = {
    apikey,
    "content-type": "application/json",
  };
  if (token) headers.authorization = `Bearer ${token}`;
  const response = await fetch(url + path, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await response.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch { /* an empty or a plain answer */ }
  return { status: response.status, json };
}

/** With the rights of the server. */
export const asServer = (method: string, path: string) =>
  call(method, path, undefined, undefined, secret);

export async function signIn(): Promise<Player> {
  const { json, status } = await call("POST", "/auth/v1/signup", undefined, {});
  if (!json?.access_token) throw new Error(`cannot sign in: ${status}`);
  const { user, access_token: token, refresh_token: refresh } = json;
  return { id: user.id, token, refresh, user, name: "" };
}

/** Deletes the accounts. Without the secret key they stay. */
export async function signOut(players: Player[]) {
  if (!secret) return console.log(`${players.length} accounts are left`);
  await Promise.all(
    players.map((p) => asServer("DELETE", `/auth/v1/admin/users/${p.id}`)),
  );
}

export const ask = (player: Player, name: string, body: unknown) =>
  call("POST", `/functions/v1/${name}`, player.token, body);

export const sleep = (ms: number) =>
  new Promise((done) => setTimeout(done, ms));

export async function until(what: string, ready: () => boolean, ms = 5000) {
  const end = Date.now() + ms;
  while (!ready() && Date.now() < end) await sleep(20);
  check(what, ready());
}

let wrong = 0;
export function check(what: string, ok: boolean, got?: unknown) {
  if (ok) return;
  wrong++;
  console.error(
    `wrong: ${what}`,
    got === undefined ? "" : JSON.stringify(got).slice(0, 400),
  );
}

export function finish(what: string): never {
  console.log(wrong ? `${what}: ${wrong} wrong` : `${what}: ok`);
  Deno.exit(wrong ? 1 : 0);
}
