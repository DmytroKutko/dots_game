// Runs a module written in Blood. Every export reads a text and writes its answer as a text.

type Call = (from: number, size: number, to: number, room: number) => number;

interface Exports {
  memory: WebAssembly.Memory;
  blood_alloc(size: number, align: number): number;
  __wasm_call_ctors?(): void;
}

/** More than the longest answer: a verdict for four players takes about 400 bytes. */
const ROOM = 4096;

export class Wasm<Name extends string> {
  private constructor(private readonly module: WebAssembly.Module) {}

  static async load<Name extends string>(file: URL): Promise<Wasm<Name>> {
    return new Wasm(await WebAssembly.compile(await Deno.readFile(file)));
  }

  async call(name: Name, input: string): Promise<string> {
    // A fresh instance for every call: no memory to give back, and a crash in one request can never
    // reach another.
    const instance = await WebAssembly.instantiate(this.module, {});
    const wasm = instance.exports as unknown as Exports & Record<Name, Call>;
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
