import { createClient, type RealtimeChannel } from "@supabase/supabase-js";
import { open, type Player, url } from "./api.ts";

export interface Heard {
  event: string;
  // deno-lint-ignore no-explicit-any
  payload: any;
}

const channels: RealtimeChannel[] = [];

/** Joins a private channel. `heard` collects its events in the order they come. */
export async function listen(
  player: Player,
  topic: string,
  onEvent: (heard: Heard) => void = () => {},
) {
  const client = createClient(url, open, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  await client.realtime.setAuth(player.token);
  const heard: Heard[] = [];
  const channel = client.channel(topic, {
    config: { private: true, presence: { key: player.name } },
  });
  channels.push(channel);
  channel.on("presence", { event: "sync" }, () => {});
  channel.on("broadcast", { event: "*" }, ({ event, payload }) => {
    heard.push({ event, payload });
    onEvent({ event, payload });
  });
  const joined = await new Promise<boolean>((done) => {
    channel.subscribe((status) => {
      if (status === "SUBSCRIBED") done(true);
      if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") done(false);
    });
  });
  return { channel, heard, joined };
}

export const hangUp = () => Promise.all(channels.map((c) => c.unsubscribe()));
