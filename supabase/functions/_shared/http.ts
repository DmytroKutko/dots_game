export function refuse(status: number, error: string): Response {
  return Response.json({ error }, { status });
}

/** The body as JSON, or the response that refuses it. `undefined` inside means it is not JSON. */
export async function readJson(
  req: Request,
  maxSize: number,
): Promise<{ json: unknown } | { refused: Response }> {
  if (req.method !== "POST") {
    return { refused: refuse(405, "method_not_allowed") };
  }
  const text = await req.text();
  if (text.length > maxSize) return { refused: refuse(413, "too_large") };
  try {
    return { json: JSON.parse(text) };
  } catch {
    return { json: undefined };
  }
}
