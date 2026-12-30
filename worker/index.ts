import { handleApi } from "./api";
import { log } from "./http";
import { readContent } from "./store";

const PAGE_HEADERS = {
  "Cache-Control": "no-cache",
  "Content-Security-Policy":
    "default-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data:; frame-src https:; frame-ancestors 'self'; base-uri 'none'; form-action 'self'; object-src 'none'",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "X-Content-Type-Options": "nosniff",
};

const UNAVAILABLE = `<!DOCTYPE html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Resume not available</title>
<body style="font:16px/1.5 system-ui;max-width:32rem;margin:20vh auto;padding:0 1.5rem"><h1 style="font-size:1.5rem">The resume did not load</h1>
<p>The saved content could not be read. Try again in a minute.</p><p><a href="/" style="display:inline-block;padding:.75rem 0">Try again</a></p></body></html>`;

/** Serves the resume with the saved content already in the page, so nothing has to load afterwards. */
async function servePage(request: Request, env: Env) {
  if (request.method !== "GET" && request.method !== "HEAD") {
    return new Response("Method not allowed", { status: 405, headers: { Allow: "GET, HEAD" } });
  }
  try {
    const [page, content] = await Promise.all([env.ASSETS.fetch(new URL("/", request.url)), readContent(env.DB)]);
    if (!content.profile[0] || !content.roles[0]) throw new Error("The database has no profile or no job");
    const { name, headline, location } = content.profile[0];
    // "<" is escaped so that saved text can never close the script element.
    const json = JSON.stringify(content).replace(/</g, "\\u003c");
    const filled = new HTMLRewriter()
      .on("script#resume-content", { element: (element) => void element.setInnerContent(json, { html: true }) })
      .on("title", { element: (element) => void element.setInnerContent(`${name}, resume`) })
      .on('meta[name="description"]', { element: (element) => void element.setAttribute("content", `${name}, ${headline}, ${location}.`) })
      .transform(page);
    return new Response(request.method === "HEAD" ? null : filled.body, { headers: { ...PAGE_HEADERS, "Content-Type": "text/html; charset=utf-8" } });
  } catch (error) {
    log("error", "page_failed", { error });
    return new Response(UNAVAILABLE, { status: 503, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "Retry-After": "60" } });
  }
}

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (pathname.startsWith("/api/")) return handleApi(request, env);
    if (pathname === "/" || pathname === "/index.html") return servePage(request, env);
    return new Response("Not found", { status: 404 });
  },
} satisfies ExportedHandler<Env>;
