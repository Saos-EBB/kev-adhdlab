import { defineConfig, type Connect } from "vite";
import { fileURLToPath, URL } from "node:url";
import { mkdirSync, renameSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fetchContributions } from "./api/_contributions.ts";
import { fetchHours } from "./api/_hours.ts";

const root = (path: string) => fileURLToPath(new URL(path, import.meta.url));

// Every page lives in its own folder under pages/ (index.html + its own code).
// URL name -> folder. The build writes each page back to <URL name>.html in
// dist/ (see "page-urls" below), so the live URLs never depend on the folders.
const PAGES: Record<string, string> = {
  adhdLab: "pages/labs/adhdLab",
  tryout: "pages/labs/tryout",
};

// dev serves the sources (pages/<folder>/index.html), preview the build (dist/<name>.html)
const siteRoutes = (built: boolean): Connect.NextHandleFunction => (req, res, next) => {
  const [path, query = ""] = (req.url ?? "/").split(/(?=[?#])/);
  if (path === "/") {
    res.statusCode = 302;
    res.setHeader("location", "/adhdLab");
    res.end();
    return;
  }
  // same rewrite as vercel.json: sub-paths of /adhdLab load the page itself
  let name = path.replace(/^\//, "").replace(/\.html$/, "").replace(/\/$/, "");
  const sub = /^(adhdLab)\/.+/.exec(name);
  if (sub) name = sub[1];
  if (PAGES[name]) req.url = built ? `/${name}.html${query}` : `/${PAGES[name]}/index.html${query}`;
  next();
};

// No client-side router: every page is its own Rollup entry (full reload).
export default defineConfig({
  plugins: [
    // The same routes as vercel.json, for `npm run dev` and `npm run preview`.
    {
      name: "site-routes",
      configureServer: (server) => { server.middlewares.use(siteRoutes(false)); },
      configurePreviewServer: (server) => { server.middlewares.use(siteRoutes(true)); },
    },
    // Vite writes dist/pages/<folder>/index.html; move each page to the URL
    // name it always had (dist/adhdLab.html, dist/tryout.html).
    {
      name: "page-urls",
      apply: "build",
      writeBundle(options) {
        const out = options.dir ?? root("dist");
        for (const [name, dir] of Object.entries(PAGES)) {
          const to = join(out, `${name}.html`);
          mkdirSync(dirname(to), { recursive: true });
          renameSync(join(out, dir, "index.html"), to);
        }
        rmSync(join(out, "pages"), { recursive: true, force: true });
      },
    },
    // `npm run dev` has no Vercel functions: serve /api/contributions and
    // /api/hours from the same code the Vercel routes use (api/*.ts).
    {
      name: "dev-api-contributions",
      configureServer(server) {
        server.middlewares.use("/api/contributions", async (_req, res) => {
          const data = await fetchContributions().catch(() => null);
          res.statusCode = data ? 200 : 502;
          res.setHeader("content-type", "application/json");
          res.end(JSON.stringify(data));
        });
        server.middlewares.use("/api/hours", async (_req, res) => {
          const data = await fetchHours().catch(() => null);
          res.statusCode = data ? 200 : 502;
          res.setHeader("content-type", "application/json");
          res.end(JSON.stringify(data));
        });
      },
    },
  ],
  build: {
    // fonts always as files, never inlined into the CSS
    assetsInlineLimit: (file) => (/\.woff2?$/.test(file) ? false : undefined),
    rollupOptions: {
      input: Object.fromEntries(Object.entries(PAGES).map(([name, dir]) => [name, root(`${dir}/index.html`)])),
      preserveEntrySignatures: "strict",
    },
  },
});
