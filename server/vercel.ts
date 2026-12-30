import { BlobPreconditionFailedError, get, put } from "@vercel/blob";
import { dangerouslyDeleteByTag } from "@vercel/functions";
import { readFileSync } from "node:fs";

import { log } from "./http.ts";
import { handle, PAGE_TAG } from "./site.ts";
import type { Storage } from "./store.ts";

const FILE = "resume.json";

/** One private file in the project's Blob store. It is always read from the source, never from a cache. */
const blobStorage: Storage = {
  async read() {
    const found = await get(FILE, { access: "private", useCache: false, headers: { "Accept-Encoding": "identity" } });
    if (!found) return null;
    if (found.statusCode !== 200) throw new Error(`The Blob store answered ${found.statusCode}`);
    return { text: await new Response(found.stream).text(), tag: found.blob.etag.replace(/^W\//, "") };
  },
  async write(text, tag) {
    try {
      await put(FILE, text, { access: "private", contentType: "application/json", ...(tag ? { ifMatch: tag, allowOverwrite: true } : { allowOverwrite: false }) });
      return true;
    } catch (error) {
      if (error instanceof BlobPreconditionFailedError) return false;
      // The first save has no tag to compare, so look whether someone else saved first.
      if (!tag && (await this.read())) return false;
      throw error;
    }
  },
};

const page = readFileSync(new URL("./page.html", import.meta.url), "utf8");

export default {
  fetch: (request: Request) =>
    handle(request, {
      storage: blobStorage,
      page,
      password: process.env.ADMIN_PASSWORD,
      async changed() {
        try {
          await dangerouslyDeleteByTag(PAGE_TAG);
        } catch (error) {
          // The change is saved. The old page leaves the cache by itself after an hour.
          log("error", "page_not_dropped", { error });
        }
      },
    }),
};
