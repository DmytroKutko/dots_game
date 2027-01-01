// A computer player that behaves like the game on somebody's device: it keeps its own copy of the
// match, hears the others through Realtime, and asks for the whole match when it has missed something.
import { Wasm } from "../../supabase/functions/_shared/wasm.ts";
import { type Answer, ask, check, type Player, sleep, until } from "./api.ts";
import { type Heard, listen } from "./realtime.ts";

const mind = await Wasm.load<"think">(
  new URL("../../build/player.wasm", import.meta.url),
);

export interface Habits {
  level: "easy" | "medium" | "hard";
  /** Loses the connection at these versions of the match. */
  drops?: number[];
  /** Says nothing more from this version on, as if the game was closed. */
  silentFrom?: number;
  /** Offers to finish when the match gets to this version. */
  offersAt?: number;
  /** Surrenders when it may move and the match has got to this version. */
  surrendersAt?: number;
}

interface Command {
  seat: number;
  kind: string;
  at?: number;
  t: number;
}

export class Computer {
  sheet = "";
  names: string[] = [];
  seat = -1;
  commands: Command[] = [];
  // deno-lint-ignore no-explicit-any
  state: any = null;
  /** How often things happened, for the report. */
  counts = {
    sent: 0,
    stale: 0,
    caughtUp: 0,
    drops: 0,
    returns: 0,
    retries: 0,
    times: [] as number[],
  };
  private ear: Awaited<ReturnType<typeof listen>> | null = null;
  /** The server's time of the match when the local clock shows 0. */
  private offset = 0;
  private offered = false;
  private answered = "";

  constructor(
    readonly player: Player,
    readonly match: string,
    readonly habits: Habits,
  ) {}

  get over() {
    return this.state?.ending !== "";
  }

  get silent() {
    return this.commands.length >= (this.habits.silentFrom ?? Infinity);
  }

  async play() {
    await this.connect();
    const drops = [...this.habits.drops ?? []];
    const end = performance.now() + 200_000;
    while (!this.over && !this.silent) {
      if (performance.now() > end) {
        check("the match ends in time", false, this.commands.length);
        return;
      }
      if (this.commands.length >= (drops[0] ?? Infinity)) {
        drops.shift();
        this.counts.drops++;
        if (this.counts.drops % 2) {
          // The network breaks. The library must come back on its own.
          const returns = this.counts.returns;
          this.ear?.cut();
          await until(
            "the connection comes back",
            () => this.counts.returns > returns,
            15_000,
          );
        } else {
          // The game is closed and opened again.
          await this.ear?.channel.unsubscribe();
          await sleep(2000);
          await this.connect();
        }
      }
      if (!await this.act()) await sleep(15);
    }
  }

  /** Joins first and looks afterwards, so that nothing falls between the two. */
  private async connect() {
    this.ear = await listen(
      this.player,
      `match:${this.match}`,
      (h) => this.hear(h),
      {
        onReturn: () => {
          this.counts.returns++;
          this.look();
        },
      },
    );
    check("a player hears the match", this.ear.joined);
    await this.look();
  }

  async look() {
    this.take(
      (await ask(this.player, "match", { action: "look", match: this.match }))
        .json,
    );
  }

  take(whole: Answer["json"]) {
    this.sheet = whole.sheet;
    this.names = whole.names;
    this.seat = whole.seat;
    this.offset = whole.now - performance.now();
    // While the answer was on its way more may have been heard. Only the moves in it are old then.
    if (whole.version < this.commands.length) return;
    this.commands = whole.commands;
    this.state = whole.state;
  }

  hear({ payload }: Heard) {
    this.add(payload.version, payload.command, payload.state);
  }

  private add(version: number, command: Command, state: unknown) {
    if (version <= this.commands.length) return;
    if (version > this.commands.length + 1) {
      this.counts.caughtUp++;
      this.look();
      return;
    }
    this.commands = [...this.commands, command];
    this.state = state;
  }

  /** Does one thing if there is anything to do. */
  private async act(): Promise<boolean> {
    const { state, seat, habits } = this;
    if (state.standing[seat] !== "playing") return false;
    const offer = state.offer;
    if (offer && offer.seat !== seat && !offer.accepted.includes(seat)) {
      const key = `${offer.seat}:${offer.until}`;
      if (this.answered !== key) {
        this.answered = key;
        const { agrees } = await this.think();
        await this.send(agrees ? "accept" : "decline");
        return true;
      }
    }
    if (
      !this.offered && this.commands.length >= (habits.offersAt ?? Infinity)
    ) {
      this.offered = true;
      await this.send("offer");
      return true;
    }
    if (state.turn === seat) {
      if (this.commands.length >= (habits.surrendersAt ?? Infinity)) {
        await this.send("surrender");
      } else await this.send("place", (await this.think()).at);
      return true;
    }
    if (performance.now() + this.offset > state.turn_ends + 50) {
      await this.send("timeout");
      return true;
    }
    return false;
  }

  private async think(): Promise<{ at: number; agrees: boolean }> {
    const { sheet, seat, names, commands } = this;
    return JSON.parse(
      await mind.call(
        "think",
        JSON.stringify({
          players: names.length,
          sheet,
          seat,
          level: this.habits.level,
          seed: seat * 1000,
          commands,
        }),
      ),
    );
  }

  /**
   * The server replaces the process of a function now and then, and a command that comes at that moment
   * gets a 500 or a 503. The same id makes it safe to send it again. A mistake of ours would repeat.
   */
  private async deliver(body: unknown): Promise<Answer> {
    let answer = await ask(this.player, "match", body);
    for (let i = 0; i < 3 && answer.status >= 500; i++) {
      this.counts.retries++;
      await sleep(300);
      answer = await ask(this.player, "match", body);
    }
    return answer;
  }

  private async send(kind: string, at?: number) {
    const version = this.commands.length;
    const body = {
      action: "play",
      match: this.match,
      version,
      id: crypto.randomUUID(),
      kind,
      at,
    };
    const from = performance.now();
    this.counts.sent++;
    // Every tenth command is sent twice at once, like after a lost answer.
    const answers = await Promise.all(
      Array.from(
        { length: this.counts.sent % 10 === 0 ? 2 : 1 },
        () => this.deliver(body),
      ),
    );
    this.counts.times.push(performance.now() - from);
    for (const { status, json } of answers) {
      if (json?.commands) {
        this.take(json);
        if (json.status === "stale") this.counts.stale++;
      } else if (json?.status === "accepted") {
        // The command itself comes through Realtime; without it the whole match is asked for.
        const end = performance.now() + 1500;
        while (this.commands.length < json.version && performance.now() < end) {
          await sleep(5);
        }
        if (this.commands.length < json.version) await this.look();
      } else if (json?.status === "refused") {
        // Time may pass while a command is on its way; anything else is a mistake.
        const late = ["no_offer", "offer_open", "too_early", "over"];
        check(`${kind} is allowed`, late.includes(json.reason), json);
        await this.look();
      } else check(`${kind} gets an answer`, false, { status, json });
    }
  }
}
