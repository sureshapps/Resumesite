import { handleApi } from "./api.ts";
import { log } from "./http.ts";
import { readSaved, toContent, type Storage } from "./store.ts";

export interface Site {
  storage: Storage;
  /** The built index.html. */
  page: string;
  password: string | undefined;
  /** Called after a change is saved, to drop cached copies of the page. */
  changed(): Promise<void>;
}

/** The name that cached copies of the page are filed under. */
export const PAGE_TAG = "resume-page";

const PAGE_HEADERS = {
  "Content-Type": "text/html; charset=utf-8",
  "Cache-Control": "no-cache",
  // Vercel keeps the page for visitors and drops it after every change, so visits hardly ever read the store,
  // which has a monthly limit. One hour is how long an old page can last if dropping it fails.
  // While the store does not answer, visitors get the last page for up to a week.
  "Vercel-CDN-Cache-Control": "max-age=3600, stale-if-error=604800",
  "Vercel-Cache-Tag": PAGE_TAG,
  "Content-Security-Policy":
    "default-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data:; frame-src https:; frame-ancestors 'self'; base-uri 'none'; form-action 'self'; object-src 'none'",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "X-Content-Type-Options": "nosniff",
};

const UNAVAILABLE = `<!DOCTYPE html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Resume not available</title>
<body style="font:16px/1.5 system-ui;max-width:32rem;margin:20vh auto;padding:0 1.5rem"><h1 style="font-size:1.5rem">The resume did not load</h1>
<p>The saved content could not be read. Try again in a minute.</p><p><a href="/" style="display:inline-block;padding:.75rem 0">Try again</a></p></body></html>`;

const escapeHtml = (text: string) => text.replace(/[&<>"]/g, (character) => `&#${character.charCodeAt(0)};`);

function put(page: string, place: RegExp, text: string) {
  if (!place.test(page)) throw new Error(`The page has no ${place}`);
  // A function, because "$" has a meaning in a replacement string.
  return page.replace(place, (_, before: string, after: string) => before + text + after);
}

/** Serves the resume with the saved content already in the page, so nothing has to load afterwards. */
async function servePage(request: Request, { storage, page }: Site) {
  if (request.method !== "GET" && request.method !== "HEAD") {
    return new Response("Method not allowed", { status: 405, headers: { Allow: "GET, HEAD" } });
  }
  try {
    const content = toContent(await readSaved(storage));
    if (!content.profile[0] || !content.roles[0]) throw new Error("There is no saved profile or no saved job");
    const { name, headline, location } = content.profile[0];
    let filled = put(page, /(<title>)[^<]*(<\/title>)/, escapeHtml(`${name}, resume`));
    filled = put(filled, /(<meta name="description" content=")[^"]*(")/, escapeHtml(`${name}, ${headline}, ${location}.`));
    // "<" is escaped so that saved text can never close the script element.
    filled = put(filled, /(<script type="application\/json" id="resume-content">)(<\/script>)/, JSON.stringify(content).replace(/</g, "\\u003c"));
    return new Response(request.method === "HEAD" ? null : filled, { headers: PAGE_HEADERS });
  } catch (error) {
    log("error", "page_failed", { request: request.headers.get("X-Vercel-Id"), error });
    return new Response(UNAVAILABLE, { status: 503, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "Retry-After": "60" } });
  }
}

export async function handle(request: Request, site: Site) {
  const { pathname, search } = new URL(request.url);
  if (pathname.startsWith("/api/")) return handleApi(request, site);
  // One address for the page, because Vercel keeps a separate copy for every "?..." after it.
  if (pathname === "/index.html" || (pathname === "/" && search)) return new Response(null, { status: 302, headers: { Location: "/" } });
  if (pathname === "/") return servePage(request, site);
  return new Response("Not found", { status: 404 });
}
