// Checks the generated SEO pages: every JSON-LD block parses, every internal link points
// to a file that exists, every page has one h1, a canonical and a title. Run: node tools/check-seo-pages.mjs
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const files = [path.join(ROOT, "apps", "index.html"),
  ...fs.readdirSync(path.join(ROOT, "apps"), { withFileTypes: true })
    .filter((d) => d.isDirectory()).map((d) => path.join(ROOT, "apps", d.name, "index.html"))];

const exists = (href) => {
  const clean = href.split(/[?#]/)[0];
  const p = path.join(ROOT, clean);
  return clean.endsWith("/") ? fs.existsSync(path.join(p, "index.html")) : fs.existsSync(p);
};

let bad = 0, links = 0, blocks = 0;
for (const f of files) {
  const h = fs.readFileSync(f, "utf8");
  const rel = path.relative(ROOT, f);
  const fail = (m) => { bad++; console.log("FAIL", rel, m); };
  if ((h.match(/<h1[\s>]/g) || []).length !== 1) fail("h1 count");
  if (!/<link rel="canonical" href="https:\/\/trendix-market\.com\/apps\//.test(h)) fail("canonical");
  if (!/<title>[^<]{10,}<\/title>/.test(h)) fail("title");
  for (const m of h.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    blocks++;
    try { JSON.parse(m[1]); } catch (e) { fail("json-ld: " + e.message); }
  }
  for (const m of h.matchAll(/(?:href|src)="(\/[^"]*)"/g)) {
    links++;
    if (!exists(m[1])) fail("missing " + m[1]);
  }
}
console.log(`${files.length} pages, ${blocks} JSON-LD blocks, ${links} internal links, ${bad} problems`);
process.exit(bad ? 1 : 0);
