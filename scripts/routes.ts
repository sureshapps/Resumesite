const nosniff = { "X-Content-Type-Options": "nosniff" };

/** How Vercel answers each address. scripts/serve.ts uses the same list on your computer. */
export const routes = [
  { src: "/assets/.*", headers: { ...nosniff, "Cache-Control": "public, max-age=31536000, immutable" }, continue: true },
  {
    src: "/admin(?:/.*)?",
    headers: {
      ...nosniff,
      "Cache-Control": "no-cache",
      "Content-Security-Policy":
        "default-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'; form-action 'self'; object-src 'none'",
      "Referrer-Policy": "no-referrer",
      "X-Frame-Options": "DENY",
      "X-Robots-Tag": "noindex",
    },
    continue: true,
  },
  { src: "/(?:index\\.html)?", dest: "/server" },
  { src: "/api/.*", dest: "/server" },
  { handle: "filesystem" },
  { src: "/.*", dest: "/404.html", status: 404 },
];
