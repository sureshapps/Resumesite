// Puts the built pages and the server in .vercel/output, the folder that Vercel publishes.
// Format: https://vercel.com/docs/build-output-api
import { build } from "esbuild";
import { cpSync, mkdirSync, renameSync, rmSync, writeFileSync } from "node:fs";

import { routes } from "./routes.ts";

const output = ".vercel/output";
const server = `${output}/functions/server.func`;

rmSync(output, { recursive: true, force: true });
mkdirSync(server, { recursive: true });
cpSync("dist-site", `${output}/static`, { recursive: true });
// The server fills in the saved content, so the empty page must not be reachable by itself.
renameSync(`${output}/static/index.html`, `${server}/page.html`);

await build({
  entryPoints: ["server/vercel.ts"],
  outfile: `${server}/index.mjs`,
  bundle: true,
  platform: "node",
  format: "esm",
  target: "node24",
  // Some packages inside the bundle still call require.
  banner: { js: 'import { createRequire } from "node:module"; const require = createRequire(import.meta.url);' },
});

const settings = { runtime: "nodejs24.x", handler: "index.mjs", launcherType: "Nodejs", shouldAddHelpers: false, supportsResponseStreaming: true, maxDuration: 15, regions: ["sin1"] };
writeFileSync(`${server}/.vc-config.json`, JSON.stringify(settings, null, 2));
writeFileSync(`${output}/config.json`, JSON.stringify({ version: 3, routes }, null, 2));
