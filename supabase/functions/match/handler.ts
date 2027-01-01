import type { Judge } from "./judge.ts";
import { Question } from "./verdict.ts";

/** A whole match on the large sheet is about 30 KB. */
const MAX_BODY = 64 * 1024;

export async function handle(req: Request, judge: Judge): Promise<Response> {
  if (req.method !== "POST") return refuse(405, "method_not_allowed");
  const text = await req.text();
  if (text.length > MAX_BODY) return refuse(413, "too_large");
  const question = Question.safeParse(parse(text));
  if (!question.success) return refuse(400, "bad_request");
  return Response.json(await judge.decide(question.data));
}

function parse(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

function refuse(status: number, error: string): Response {
  return Response.json({ error }, { status });
}
