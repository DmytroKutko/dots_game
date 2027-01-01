// Two players with anonymous accounts: signing in, names, and what they may see.
import { asServer, call, check, finish, signIn, signOut } from "./api.ts";

const setName = (token: string | undefined, name: string) =>
  call("POST", "/functions/v1/profile", token, { name });
const mine = (token: string) =>
  call("GET", "/rest/v1/profiles?select=id,name", token);

const [a, b] = [await signIn(), await signIn()];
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
      refresh_token: a.refresh,
    },
  );
  check(
    "a returning player keeps the account",
    again.json?.user?.id === a.id,
  );
  const mail = await call("POST", "/auth/v1/signup", undefined, {
    email: `${mark}@example.com`,
    password: crypto.randomUUID(),
  });
  check("accounts with an email are switched off", mail.status >= 400, mail);

  const given = await setName(a.token, `  Оля\u200B  ${mark} `);
  check(
    "a name is tidied and given",
    given.status === 200 && given.json.name === `Оля ${mark}`,
    given,
  );
  const taken = await setName(b.token, `ОЛЯ ${mark}`);
  check(
    "the same name is taken",
    taken.status === 409 && taken.json.error === "name_taken",
    taken,
  );
  const race = await Promise.all(
    [a, b].map((p) => setName(p.token, `Їжак ${mark}`)),
  );
  check(
    "of two players asking at once one gets the name",
    race.map((r) => r.status).sort().join() === "200,409",
    race,
  );

  const own = await mine(a.token);
  check(
    "a player sees only their own profile",
    own.json?.length === 1 && own.json[0].id === a.id,
    own,
  );
  const row = `/rest/v1/profiles?id=eq.${a.id}`;
  for (const token of [a.token, b.token]) {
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
    (await setName(`${a.token.slice(0, -6)}AAAAAA`, "Оля")).status ===
      401,
  );
} finally {
  await signOut([a, b]);
}
const left = await asServer(
  "GET",
  `/rest/v1/profiles?select=name&name=like.*${mark}`,
);
check("deleted accounts leave nothing behind", left.json?.length === 0, left);
finish("accounts");
