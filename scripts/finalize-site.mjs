import fs from "node:fs";
import path from "node:path";
import { bundledAssetDirectories, bundledAssetCacheControl } from "../next.config.mjs";

const root = "dist/server",
  configPath = path.join(root, "wrangler.json");
const config = JSON.parse(fs.readFileSync(configPath, "utf8"));
if (!fs.existsSync(path.join(root, config.main))) throw new Error("Worker entry point missing");
if (config.main !== "index.js") {
  fs.writeFileSync(path.join(root, "index.js"), 'export { default } from "./' + config.main + '";\n');
  config.main = "index.js";
}
const ssr = path.join(root, "ssr");
if (fs.existsSync(path.join(ssr, "index.mjs")) && !fs.existsSync(path.join(ssr, "index.js"))) {
  fs.writeFileSync(
    path.join(ssr, "index.js"),
    'export * from "./index.mjs"; export { default } from "./index.mjs";\n',
  );
}
// The original static site includes index.html as a legacy redirect. All page
// routes now belong to the Worker. File URLs still use the platform asset store.
config.assets = { ...config.assets, html_handling: "none" };
// Cloudflare serves bundled files before the Worker. Preserve the hashed build
// asset rule emitted by vinext and add bounded browser caching for stable URLs.
const headersPath = path.join("dist/client", "_headers");
const headers = fs.readFileSync(headersPath, "utf8");
const additions = bundledAssetDirectories
  .map((directory) => ["/" + directory + "/*", "  Cache-Control: " + bundledAssetCacheControl, ""].join("\n"))
  .filter((rule) => !headers.includes(rule));
if (additions.length) fs.appendFileSync(headersPath, "\n" + additions.join("\n"));
// Sites also resolves HTML filenames before consulting the Worker. Keep the
// legacy .html redirects in the Worker so clean Thai URLs render the storefront.
for (const entry of ["index","about","contact","product","products","projects"]) {
  const file = path.join("dist/client",entry + ".html");
  if (fs.existsSync(file) && fs.readFileSync(file,"utf8").includes('src="/legacy-route.js"')) {
    fs.unlinkSync(file);
  }
}
fs.writeFileSync(configPath, JSON.stringify(config, null, 2) + "\n");
fs.mkdirSync("dist/.openai", { recursive: true });
fs.copyFileSync(".openai/hosting.json", "dist/.openai/hosting.json");
const serverFiles = fs.readdirSync(root, { recursive: true }).filter((n) => /\.(?:m?js)$/.test(n));
if (
  serverFiles.some((file) =>
    fs.readFileSync(path.join(root, file), "utf8").includes('from"node:sqlite"'),
  )
)
  throw new Error("Local storage adapter in hosted build");
