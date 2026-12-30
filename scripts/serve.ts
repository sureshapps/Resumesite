// Runs the built site on your computer. Changes are kept in .local-data.json.
import { createHash } from "node:crypto";
import { existsSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize } from "node:path";

import { handle, type Site } from "../server/site.ts";
import { routes } from "./routes.ts";

const FILE = ".local-data.json";
const STATIC = ".vercel/output/static";
const port = Number(process.env.PORT ?? 8787);
const types: Record<string, string> = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp" };

const read = () => (existsSync(FILE) ? readFileSync(FILE, "utf8") : null);
const tagOf = (text: string) => createHash("sha256").update(text).digest("hex");

const site: Site = {
  storage: {
    async read() {
      const text = read();
      return text === null ? null : { text, tag: tagOf(text) };
    },
    async write(text, tag) {
      const now = read();
      if ((now === null ? null : tagOf(now)) !== tag) return false;
      writeFileSync(FILE, text);
      return true;
    },
  },
  page: readFileSync(".vercel/output/functions/server.func/page.html", "utf8"),
  password: process.env.ADMIN_PASSWORD,
  async changed() {},
};

function fromDisk(pathname: string) {
  let path = join(STATIC, normalize(pathname));
  if (existsSync(path) && statSync(path).isDirectory()) path = join(path, "index.html");
  const found = existsSync(path);
  if (!found) path = join(STATIC, "404.html");
  return new Response(readFileSync(path), { status: found ? 200 : 404, headers: { "Content-Type": types[extname(path)] ?? "application/octet-stream" } });
}

createServer(async (incoming, outgoing) => {
  const url = new URL(incoming.url ?? "/", `http://localhost:${port}`);
  const matched = routes.filter((route) => route.src && new RegExp(`^${route.src}$`).test(url.pathname));
  const body = incoming.method === "GET" || incoming.method === "HEAD" ? undefined : Buffer.concat(await incoming.toArray());
  const request = new Request(url, { method: incoming.method, headers: incoming.headers as Record<string, string>, body: body?.length ? body : undefined });
  const response = matched.some((route) => route.dest === "/server") ? await handle(request, site) : fromDisk(url.pathname);
  for (const { headers } of matched) for (const [name, value] of Object.entries(headers ?? {})) response.headers.set(name, value);
  outgoing.writeHead(response.status, Object.fromEntries(response.headers));
  outgoing.end(Buffer.from(await response.arrayBuffer()));
}).listen(port, "127.0.0.1", () => console.log(`Resume: http://localhost:${port}\nAdmin:  http://localhost:${port}/admin/`));
