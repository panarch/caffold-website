import fonts from "../../fonts/fonts.lock.json" with {type:"json"};
import {fontBytes, locales, url} from "../../fonts/prepare.mjs";
import { cp, readFile, rename, rm, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { dirname } from "node:path";
import { build } from "esbuild";
import { frames, shares } from "./manifest.mjs";
import { languages } from "../.build/app/content.js";
import { shareFile } from "../.build/app/locales.js";
import { copy as hero } from "../src/main.locale.ts";
import { assetId, fileHashes } from "./output.mjs";
import { writePages } from "./pages.mjs";

// Assemble a fresh output before replacing the local preview.
if (process.cwd() !== dirname(import.meta.dirname)) throw Error("Run the build from site/");
const stage = ".build/dist";
const assets = stage + "/assets/pending";
await rm(stage, { recursive:true, force:true });
await cp("public/assets", assets, { recursive:true });
// Keep social image paths stable and independent of the application asset ID.
const cards = existsSync(assets+"/brand") ? fileHashes(assets+"/brand") : {};
for (const lang of languages) {
  const share = shares[lang];
  if (share?.file !== shareFile(lang) || !cards[share.file] || cards[share.file] !== share.sha256 ||
      share.lines?.[0] !== hero.heroDelegate[lang] || share.lines?.[1] !== hero.heroDecide[lang]) {
    throw Error(`Missing or stale sharing image for ${lang}. Run npm run capture -- share --locale=${lang}`);
  }
}
await rename(assets + "/brand", stage + "/assets/brand");
await cp("public/licenses", stage + "/licenses", { recursive:true });

const bundle = await build({
  entryPoints: [".build/app/main.js"],
  outfile: assets + "/site.js",
  bundle: true,
  platform: "browser",
  format: "esm",
  target: "es2022",
  charset: "utf8",
  minify: true,
  metafile: true,
});
const outputs = Object.values(bundle.metafile.outputs);
if (outputs.length !== 1 || outputs[0].imports.length) {
  throw Error("Expected one self-contained site module");
}

for (const key of ["geist","mono"]) {
  const file = fonts[key].source.split("/").pop();
  await writeFile(assets+"/"+file, await fontBytes(key));
}
for (const {license} of Object.values(fonts)) {
  await cp("../fonts/licenses/"+license,stage+"/licenses/"+license);
}
const sheets = Object.fromEntries(locales.map(code=>[code,url(fonts[code],"web")]));
const fontConfig = `<script type="application/json" id="font-sheets">${JSON.stringify(sheets)}</script>`;
const rules = locales.map(code=>`html:lang(${code}) { --regional: "${fonts[code].family}"; }`).join("\n");
const styles = [await readFile("public/site.css","utf8"), rules, await readFile("public/hints.css","utf8")];
await writeFile(assets+"/site.css", styles.join("\n"));
for (const name of ["lit","lit-element","lit-html","@lit/reactive-element","lucide"]) {
  await cp(`node_modules/${name}/LICENSE`, `${stage}/licenses/${name.replace("/", "-")}.txt`);
}

// Include just the Lucide paths used in the site. No CDN or runtime registry.
const names = [
  "panels-top-left", "tablet-smartphone",
  "arrow-right", "arrow-left", "arrow-up-right", "globe", "keyboard", "moon", "sun",
  "monitor", "menu", "x", "chevron-down", "chevron-right", "play", "copy", "check",
  "zoom-in", "zoom-out", "search", "folder-open", "file-text", "book-open", "bot", "smartphone",
  "messages-square", "paperclip", "list-checks", "git-fork", "layout-list", "bell", "files",
  "notebook", "git-compare", "scan-search", "git-pull-request", "terminal", "mic", "phone", "server", "sliders-horizontal",
  "shield-check", "life-buoy", "check-check", "network", "git-branch", "calendar-clock", "panel-left", "layers", "maximize", "minimize",
];
const symbols = [];
for (const name of names) {
  const { default: nodes } = await import(`../node_modules/lucide/dist/esm/icons/${name}.mjs`);
  const paths = nodes.map(([tag, attributes]) => {
    const pairs = Object.entries(attributes).map(([key, value]) => `${key}="${value}"`);
    return `<${tag} ${pairs.join(" ")}/>`;
  });
  symbols.push(`<symbol id="icon-${name}" viewBox="0 0 24 24">${paths.join("")}</symbol>`);
}
const shell = await readFile("public/index.html","utf8");
const sprite = `<svg aria-hidden="true" style="position:absolute;width:0;height:0">${symbols.join("\n")}</svg>`;
// Reserve the exact capture space before lazy downloads or fragment navigation.
const sizes=Object.fromEntries(Object.keys(frames).sort().map(id=>[id,[frames[id].width,frames[id].height]]));
const dimensions=`<script type="application/json" id="capture-sizes">${JSON.stringify(sizes)}</script>`;
const id = assetId(fileHashes(assets));
await rename(assets, stage+"/assets/"+id);
const html = shell.replaceAll("__ASSET_ID__", id).replace("<body>", "<body>\n"+sprite+dimensions+fontConfig);
await writePages(stage, html, id);
const manifest = {assetId:id, files:fileHashes(stage)};
await rm("dist", {recursive:true, force:true});
await rename(stage, "dist");
await writeFile(".build/assets.json", JSON.stringify(manifest,null,2)+"\n");
