import type { Data, Item, Library, Section } from "@/lib/schema";

/** A failed request, with a message that can be shown as it is. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly fields: Record<string, string> = {},
  ) {
    super(message);
  }
}

export interface AdminApi {
  signIn(password: string): Promise<void>;
  signOut(): Promise<void>;
  load(): Promise<Library>;
  create(section: Section, data: unknown): Promise<Item>;
  update(section: Section, id: string, version: number, data: unknown): Promise<Item>;
  remove(section: Section, id: string): Promise<void>;
  reorder(section: Section, ids: string[]): Promise<void>;
}

async function send<T>(method: string, path: string, body?: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api/${path}`, {
      method,
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(15_000),
    });
  } catch {
    throw new ApiError(0, navigator.onLine ? "The server did not answer. Try again." : "You are offline. Connect to the internet, then try again.");
  }
  if (response.status === 204) return undefined as T;
  const answer = await response.json().catch(() => null);
  if (!response.ok) throw new ApiError(response.status, answer?.error?.message ?? (response.status === 429 ? "Too many tries. Wait a minute, then try again." : "The server had a problem. Try again."), answer?.error?.fields);
  return answer as T;
}

export const serverApi: AdminApi = {
  signIn: (password) => send("POST", "session", { password }),
  signOut: () => send("DELETE", "session"),
  load: () => send("GET", "admin"),
  create: (section, data) => send("POST", `admin/${section}`, { data }),
  update: (section, id, version, data) => send("PUT", `admin/${section}/${encodeURIComponent(id)}`, { version, data }),
  remove: (section, id) => send("DELETE", `admin/${section}/${encodeURIComponent(id)}`),
  reorder: (section, ids) => send("PATCH", `admin/${section}`, { ids }),
};
