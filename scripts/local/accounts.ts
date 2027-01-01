// Two players with anonymous accounts on the local Supabase: signing in, names, and what they may see.
const url = Deno.env.get("API_URL") ?? "";
const open = Deno.env.get("PUBLISHABLE_KEY") ?? "";
const secret = Deno.env.get("SECRET_KEY") ?? "";

let wrong = 0;
function check(what: string, ok: boolean, got?: unknown) {
  if (ok) return;
  wrong++;
  console.error(`wrong: ${what}`, got === undefined ? "" : JSON.stringify(got));
}

async function call(
  method: string,
  path: string,
  token?: string,
  body?: unknown,
  apikey = open,
) {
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

const signIn = async () =>
  (await call("POST", "/auth/v1/signup", undefined, {})).json;
const setName = (token: string | undefined, name: string) =>
  call("POST", "/functions/v1/profile", token, { name });
const mine = (token: string) =>
  call("GET", "/rest/v1/profiles?select=id,name", token);

const [a, b] = [await signIn(), await signIn()];
if (!a?.access_token || !b?.access_token) {
  console.error("cannot sign in", a);
  Deno.exit(1);
}
const mark = crypto.randomUUID().slice(0, 8);
try {
  check(
    "the account is anonymous and has no email",
    a.user.is_anonymous && !a.user.email,
  );
  const again = await call(
    "POST",
    "/auth/v1/token?grant_type=refresh_token",
    undefined,
    {
      refresh_token: a.refresh_token,
    },
  );
  check(
    "a returning player keeps the account",
    again.json?.user?.id === a.user.id,
  );
  const mail = await call("POST", "/auth/v1/signup", undefined, {
    email: `${mark}@example.com`,
    password: crypto.randomUUID(),
  });
  check("accounts with an email are switched off", mail.status >= 400, mail);

  const given = await setName(a.access_token, `  Оля\u200B  ${mark} `);
  check(
    "a name is tidied and given",
    given.status === 200 && given.json.name === `Оля ${mark}`,
    given,
  );
  const taken = await setName(b.access_token, `ОЛЯ ${mark}`);
  check(
    "the same name is taken",
    taken.status === 409 && taken.json.error === "name_taken",
    taken,
  );
  const race = await Promise.all(
    [a, b].map((p) => setName(p.access_token, `Їжак ${mark}`)),
  );
  check(
    "of two players asking at once one gets the name",
    race.map((r) => r.status).sort().join() === "200,409",
    race,
  );

  const own = await mine(a.access_token);
  check(
    "a player sees only their own profile",
    own.json?.length === 1 && own.json[0].id === a.user.id,
    own,
  );
  const row = `/rest/v1/profiles?id=eq.${a.user.id}`;
  for (const token of [a.access_token, b.access_token]) {
    const write = await call("PATCH", row, token, { name: "Гість" });
    check(
      "names cannot be written past the function",
      write.status === 403,
      write,
    );
    const drop = await call("DELETE", row, token);
    check("profiles cannot be deleted", drop.status === 403, drop);
  }
  const stranger = await call("GET", "/rest/v1/profiles?select=name");
  check(
    "without an account nothing is visible",
    stranger.status === 401,
    stranger,
  );
  check(
    "without an account there is no name",
    (await setName(undefined, "Оля")).status === 401,
  );
  check(
    "a forged sign-in is refused",
    (await setName(`${a.access_token.slice(0, -6)}AAAAAA`, "Оля")).status ===
      401,
  );
} finally {
  for (const player of [a, b]) {
    await call(
      "DELETE",
      `/auth/v1/admin/users/${player.user.id}`,
      secret,
      undefined,
      secret,
    );
  }
}
const left = await call(
  "GET",
  `/rest/v1/profiles?select=name&name=like.*${mark}`,
  secret,
  undefined,
  secret,
);
check("deleted accounts leave nothing behind", left.json?.length === 0, left);
console.log(wrong ? `accounts: ${wrong} wrong` : "accounts: ok");
Deno.exit(wrong ? 1 : 0);
