import { z } from "zod";

import { fieldErrors, isSection, schemas, titleOf, type Data, type Section } from "../src/lib/schema.ts";
import { HttpError, json, log, problem, readJson } from "./http.ts";
import type { Site } from "./site.ts";
import { checkPassword, ownerCheck, signIn, signOut } from "./session.ts";
import { change, createItem, deleteItem, readSaved, reorderItems, updateItem, type Saved } from "./store.ts";

const Password = z.strictObject({ password: z.string().min(1).max(200) });
const Create = z.strictObject({ data: z.unknown() });
const Update = z.strictObject({ version: z.number().int().positive(), data: z.unknown() });
const Order = z.strictObject({ ids: z.array(z.string().max(80)).max(200) });

function parse<T>(schema: z.ZodType<T>, body: unknown): T {
  const result = schema.safeParse(body);
  if (!result.success) throw new HttpError(400, "bad_request", "The change is missing something.", fieldErrors(result.error));
  return result.data;
}

function parseData(section: Section, data: unknown): Data {
  const result = schemas[section].safeParse(data);
  if (!result.success) throw new HttpError(422, "invalid", "Fix the marked fields, then save again.", fieldErrors(result.error));
  return result.data;
}

async function route(request: Request, site: Site): Promise<Response> {
  const url = new URL(request.url);
  const { method } = request;
  const { storage } = site;
  const [area, name, id, extra] = url.pathname.slice("/api/".length).split("/").map(decodeURIComponent);

  // Changes are only accepted from this website's own pages.
  if (method !== "GET" && request.headers.get("Origin") !== url.origin) throw new HttpError(403, "wrong_origin", "Changes are only accepted from the admin page.");

  if (area === "session" && name === undefined) {
    const password = checkPassword(site.password);
    if (method === "POST") {
      const attempt = parse(Password, await readJson(request)).password;
      return json({ signedIn: true }, 200, { "Set-Cookie": await signIn(request, storage, password, attempt) });
    }
    if (method === "DELETE") return new Response(null, { status: 204, headers: { "Set-Cookie": await signOut(request, storage, password) } });
    throw new HttpError(405, "not_allowed", "That action is not available here.");
  }

  if (area !== "admin" || extra !== undefined) throw new HttpError(404, "not_found", "There is nothing at this address.");
  const requireOwner = ownerCheck(request, checkPassword(site.password));
  const saved = await readSaved(storage);
  requireOwner(saved);

  if (name === undefined && method === "GET") return json(saved.library);
  if (!name || !isSection(name)) throw new HttpError(404, "not_found", "There is no such section.");

  const save = async <T>(apply: (saved: Saved) => T) => {
    const result = await change(storage, (latest) => {
      requireOwner(latest);
      return apply(latest);
    });
    await site.changed();
    return result;
  };

  if (id === undefined && name !== "profile") {
    if (method === "POST") {
      const data = parseData(name, parse(Create, await readJson(request)).data);
      const item = await save((latest) => createItem(latest, name, titleOf(name, data), data));
      return json(item, 201, { Location: `/api/admin/${name}/${item.id}` });
    }
    if (method === "PATCH") {
      const { ids } = parse(Order, await readJson(request));
      await save((latest) => reorderItems(latest, name, ids));
      return new Response(null, { status: 204 });
    }
  }
  if (id) {
    if (method === "PUT") {
      const { version, data } = parse(Update, await readJson(request));
      const checked = parseData(name, data);
      return json(await save((latest) => updateItem(latest, name, id, version, checked)));
    }
    if (method === "DELETE" && name !== "profile") {
      await save((latest) => deleteItem(latest, name, id));
      return new Response(null, { status: 204 });
    }
  }
  throw new HttpError(405, "not_allowed", "That action is not available here.");
}

export async function handleApi(request: Request, site: Site) {
  const started = Date.now();
  const about = { method: request.method, path: new URL(request.url).pathname, request: request.headers.get("X-Vercel-Id") };
  let response: Response;
  let code: string | undefined;
  try {
    response = await route(request, site);
  } catch (error) {
    const known = error instanceof HttpError ? error : error instanceof URIError ? new HttpError(400, "bad_address", "The address is not valid.") : null;
    if (!known) log("error", "api_failed", { ...about, error });
    const shown = known ?? new HttpError(500, "server_error", "The server had a problem. Load the page again to see what was saved.");
    code = shown.code;
    response = problem(shown);
  }
  log("info", "api", { ...about, status: response.status, code, ms: Date.now() - started });
  return response;
}
