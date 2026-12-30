import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";

const path = (name: string) => fileURLToPath(new URL(name, import.meta.url));

/**
 * site: the resume and the admin page for the server, in dist-site.
 * preview, admin-preview: one page in one HTML file, in dist and dist-admin.
 */
export default defineConfig(({ mode }) => {
  const site = mode === "site";
  return {
    plugins: [react(), tailwindcss(), ...(site ? [] : [viteSingleFile()])],
    publicDir: site ? "public" : false,
    resolve: {
      alias: [
        // The hosted files must not carry the bundled copy, or a phone number hidden in the admin page would still be in them.
        ...(site ? [{ find: "@/data/content.json", replacement: path("./src/data/none.json") }] : []),
        { find: "@", replacement: path("./src") },
      ],
    },
    build: {
      outDir: { site: "dist-site", "admin-preview": "dist-admin" }[mode] ?? "dist",
      rolldownOptions: { input: site ? [path("./index.html"), path("./admin/index.html")] : mode === "admin-preview" ? path("./admin/index.html") : path("./index.html") },
    },
  };
});
