// The part of the game written in Blood and compiled to WebAssembly by scripts/build-server.sh.

type Call = (from: number, size: number, to: number, room: number) => number;

interface Exports {
  memory: WebAssembly.Memory;
  blood_alloc(size: number, align: number): number;
  judge: Call;
  tidy_name: Call;
  __wasm_call_ctors?(): void;
}

/** More than the longest answer: a verdict for four players takes about 300 bytes. */
const ROOM = 4096;

export class Game {
  private constructor(private readonly module: WebAssembly.Module) {}

  static async load(): Promise<Game> {
    const bytes = await Deno.readFile(new URL("./game.wasm", import.meta.url));
    return new Game(await WebAssembly.compile(bytes));
  }

  async call(name: "judge" | "tidy_name", input: string): Promise<string> {
    // A fresh instance for every call: no memory to give back, and a crash in one request can never
    // reach another.
    const instance = await WebAssembly.instantiate(this.module, {});
    const wasm = instance.exports as unknown as Exports;
    wasm.__wasm_call_ctors?.();

    const text = new TextEncoder().encode(input);
    const from = allocate(wasm, text.length);
    const to = allocate(wasm, ROOM);
    // Allocating may move the memory, so a view is taken only afterwards.
    new Uint8Array(wasm.memory.buffer, from, text.length).set(text);
    const size = wasm[name](from, text.length, to, ROOM);
    if (size < 0) throw new Error(`the answer of ${name} does not fit`);
    return new TextDecoder().decode(
      new Uint8Array(wasm.memory.buffer, to, size),
    );
  }
}

function allocate(wasm: Exports, size: number): number {
  const at = wasm.blood_alloc(Math.max(size, 1), 16) >>> 0;
  if (at === 0) throw new Error("out of memory");
  return at;
}
