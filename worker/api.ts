import { z } from "zod";

import { fieldErrors, isSection, schemas, titleOf, type Data, type Section } from "../src/lib/schema";
import { HttpError, json, log, problem, readJson } from "./http";
import { requireOwner, signIn, signOut } from "./session";
import { createItem, deleteItem, readLibrary, reorderItems, updateItem } from "./store";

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

async function route(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  const { method } = request;
  const [area, name, id, extra] = url.pathname.slice("/api/".length).split("/").map(decodeURIComponent);

  // Changes are only accepted from this website's own pages.
  if (method !== "GET" && request.headers.get("Origin") !== url.origin) throw new HttpError(403, "wrong_origin", "Changes are only accepted from the admin page.");

  if (area === "session" && name === undefined) {
    if (method === "POST") return json({ signedIn: true }, 200, { "Set-Cookie": await signIn(request, env, parse(Password, await readJson(request)).password) });
    if (method === "DELETE") return new Response(null, { status: 204, headers: { "Set-Cookie": await signOut(request, env) } });
    throw new HttpError(405, "not_allowed", "That action is not available here.");
  }

  if (area !== "admin" || extra !== undefined) throw new HttpError(404, "not_found", "There is nothing at this address.");
  await requireOwner(request, env);

  if (name === undefined && method === "GET") return json(await readLibrary(env.DB));
  if (!name || !isSection(name)) throw new HttpError(404, "not_found", "There is no such section.");

  if (id === undefined && name !== "profile") {
    if (method === "POST") {
      const data = parseData(name, parse(Create, await readJson(request)).data);
      const item = await createItem(env.DB, name, titleOf(name, data), data);
      return json(item, 201, { Location: `/api/admin/${name}/${item.id}` });
    }
    if (method === "PATCH") {
      await reorderItems(env.DB, name, parse(Order, await readJson(request)).ids);
      return new Response(null, { status: 204 });
    }
  }
  if (id) {
    if (method === "PUT") {
      const { version, data } = parse(Update, await readJson(request));
      return json(await updateItem(env.DB, name, id, version, parseData(name, data)));
    }
    if (method === "DELETE" && name !== "profile") {
      await deleteItem(env.DB, name, id);
      return new Response(null, { status: 204 });
    }
  }
  throw new HttpError(405, "not_allowed", "That action is not available here.");
}

export async function handleApi(request: Request, env: Env) {
  const started = Date.now();
  let response: Response;
  let code: string | undefined;
  try {
    response = await route(request, env);
  } catch (error) {
    const known = error instanceof HttpError ? error : error instanceof URIError ? new HttpError(400, "bad_address", "The address is not valid.") : null;
    if (!known) log("error", "api_failed", { path: new URL(request.url).pathname, ray: request.headers.get("CF-Ray"), error });
    const shown = known ?? new HttpError(500, "server_error", "The server had a problem. Nothing was saved. Try again.");
    code = shown.code;
    response = problem(shown);
  }
  log("info", "api", { method: request.method, path: new URL(request.url).pathname, status: response.status, code, ms: Date.now() - started, ray: request.headers.get("CF-Ray") });
  return response;
}
