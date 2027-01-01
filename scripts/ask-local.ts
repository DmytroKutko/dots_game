// Sends every recorded question to the function on the local Supabase and compares the answers.
const url = `${Deno.env.get("API_URL")}/functions/v1/match`;
const key = Deno.env.get("SECRET_KEY") ?? "";
const lines = (await Deno.readTextFile("build/recorded.txt")).trimEnd().split(
  "\n",
);

async function ask(body: string, apikey?: string) {
  const from = performance.now();
  const headers: HeadersInit = apikey ? { apikey } : {};
  const response = await fetch(url, { method: "POST", headers, body });
  const text = await response.text();
  return { status: response.status, text, ms: performance.now() - from };
}

let wrong = 0;
const times: number[] = [];
for (let i = 0; i < lines.length; i += 2) {
  const { status, text, ms } = await ask(lines[i], key);
  times.push(ms);
  if (status !== 200 || text !== lines[i + 1]) {
    wrong++;
    if (wrong < 4) console.error(status, text.slice(0, 300));
  }
}
const stranger = await ask(lines[0]);
if (stranger.status !== 401) {
  wrong++;
  console.error("a caller without the key got", stranger.status);
}
times.sort((a, b) => a - b);
console.log(
  `questions ${times.length}, wrong ${wrong}, median ${
    times[times.length >> 1].toFixed(0)
  } ms, worst ${times.at(-1)?.toFixed(0)} ms`,
);
Deno.exit(wrong ? 1 : 0);
