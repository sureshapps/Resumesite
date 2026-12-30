/** A refusal that the admin page can show as it is. */
export class HttpError extends Error {
  readonly status: number;
  readonly code: string;
  readonly fields?: Record<string, string>;

  constructor(status: number, code: string, message: string, fields?: Record<string, string>) {
    super(message);
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

export const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", ...headers } });

export const problem = ({ status, code, message, fields }: HttpError) => json({ error: { code, message, fields } }, status, status === 429 ? { "Retry-After": "60" } : {});

export function log(level: "info" | "error", event: string, details: Record<string, unknown> = {}) {
  const { error, ...rest } = details;
  console[level](JSON.stringify({ event, ...rest, ...(error ? { error: error instanceof Error ? (error.stack ?? error.message) : String(error) } : {}) }));
}

const MAX_BYTES = 64 * 1024;

export async function readJson(request: Request): Promise<unknown> {
  if (!request.headers.get("Content-Type")?.startsWith("application/json")) throw new HttpError(415, "not_json", "Send the change as JSON.");
  if (Number(request.headers.get("Content-Length") ?? MAX_BYTES + 1) > MAX_BYTES) throw new HttpError(413, "too_large", "That is too much text to save at once.");
  try {
    return await request.json();
  } catch {
    throw new HttpError(400, "bad_json", "The change could not be read.");
  }
}
