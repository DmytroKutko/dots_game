import { createClient, type RealtimeChannel } from "@supabase/supabase-js";
import { open, type Player, url } from "./api.ts";

export interface Heard {
  event: string;
  // deno-lint-ignore no-explicit-any
  payload: any;
}

const channels: RealtimeChannel[] = [];

/**
 * Joins a private channel. `heard` collects its events in the order they come.
 *
 * The first join may be refused although the player is allowed in: a project that has been asleep is
 * still preparing its tables. The library tries again by itself, so wait for it; `patience` is how long,
 * in milliseconds. It also comes back after a lost connection, and then `onReturn` is called.
 */
export async function listen(
  player: Player,
  topic: string,
  onEvent: (heard: Heard) => void = () => {},
  { patience = 15_000, onReturn = () => {} } = {},
) {
  const client = createClient(url, open, {
    // Asked for at every join. A token set once by hand is forgotten when the library joins again.
    accessToken: () => Promise.resolve(player.token),
  });
  // Without waiting the first join goes out before the token is there, and is refused.
  await client.realtime.setAuth();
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
    const timer = setTimeout(() => done(false), patience || 15_000);
    let before = false;
    channel.subscribe((status) => {
      if (status === "SUBSCRIBED") {
        clearTimeout(timer);
        done(true);
        if (before) onReturn();
        before = true;
      } else if (patience === 0 && status !== "CLOSED") done(false);
    });
  });
  /** Breaks the connection the way a network does, without a goodbye. */
  const cut = () => {
    // Not a public part of the library: there is no other way to break it on purpose.
    // deno-lint-ignore no-explicit-any
    (client.realtime as any).socketAdapter.getSocket().conn?.close();
  };
  return { channel, heard, joined, cut };
}

export const hangUp = () => Promise.all(channels.map((c) => c.unsubscribe()));
