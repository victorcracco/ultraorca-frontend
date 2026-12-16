// Depois do build: coloca o HTML da landing dentro de dist/index.html.
// As outras rotas usam dist/app.html (casca vazia), via vercel.json.
import { readFileSync, writeFileSync, rmSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const dist = resolve("dist");
const ssrEntry = pathToFileURL(resolve("dist-ssr/entry-server.js")).href;
const { render } = await import(ssrEntry);

const { html } = render("/");
const indexPath = resolve(dist, "index.html");
const template = readFileSync(indexPath, "utf-8");
if (!template.includes('<div id="root"></div>')) {
  throw new Error("prerender: <div id=\"root\"></div> não encontrado em dist/index.html");
}
writeFileSync(indexPath, template.replace('<div id="root"></div>', `<div id="root">${html}</div>`));
rmSync(resolve("dist-ssr"), { recursive: true, force: true });
console.log(`prerender: landing gravada em dist/index.html (${html.length} caracteres)`);
