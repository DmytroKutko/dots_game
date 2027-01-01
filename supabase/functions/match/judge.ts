// The rules, written in Blood and compiled to WebAssembly. Nothing here knows how the game is played.
import { type Question, Verdict } from "./verdict.ts";

interface Exports {
  memory: WebAssembly.Memory;
  blood_alloc(size: number, align: number): number;
  judge(
    question: number,
    questionSize: number,
    answer: number,
    answerSize: number,
  ): number;
  __wasm_call_ctors?(): void;
}

/** More than the longest verdict: four players and a reason take about 300 bytes. */
const ANSWER_SIZE = 4096;

export class Judge {
  private constructor(private readonly module: WebAssembly.Module) {}

  static async load(): Promise<Judge> {
    const bytes = await Deno.readFile(new URL("./judge.wasm", import.meta.url));
    return new Judge(await WebAssembly.compile(bytes));
  }

  /** The judge's answer to any text, as it is. */
  async answer(question: string): Promise<string> {
    // A fresh instance for every question: no memory to give back, and a crash in one match can
    // never reach another.
    const instance = await WebAssembly.instantiate(this.module, {});
    const wasm = instance.exports as unknown as Exports;
    wasm.__wasm_call_ctors?.();

    const text = new TextEncoder().encode(question);
    const from = allocate(wasm, text.length);
    const to = allocate(wasm, ANSWER_SIZE);
    // Allocating may move the memory, so a view is taken only afterwards.
    new Uint8Array(wasm.memory.buffer, from, text.length).set(text);
    const size = wasm.judge(from, text.length, to, ANSWER_SIZE);
    if (size < 0) throw new Error("the verdict does not fit");
    return new TextDecoder().decode(
      new Uint8Array(wasm.memory.buffer, to, size),
    );
  }

  async decide(question: Question): Promise<Verdict> {
    return Verdict.parse(
      JSON.parse(await this.answer(JSON.stringify(question))),
    );
  }
}

function allocate(wasm: Exports, size: number): number {
  const at = wasm.blood_alloc(Math.max(size, 1), 16) >>> 0;
  if (at === 0) throw new Error("out of memory");
  return at;
}
