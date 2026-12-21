import fonts from "../../fonts/fonts.lock.json" with {type:"json"};
import {fontBytes, locales, url} from "../../fonts/prepare.mjs";
import { cp, readFile, writeFile } from "node:fs/promises";

await cp("public", "dist", { recursive: true });
for (const key of ["geist","mono"]) {
  const file = fonts[key].source.split("/").pop();
  await writeFile("dist/assets/"+file, await fontBytes(key));
}
for (const {license} of Object.values(fonts)) {
  await cp("../fonts/licenses/"+license,"dist/licenses/"+license);
}
const sheets = Object.fromEntries(locales.map(code=>[code,url(fonts[code],"web")]));
const fontConfig = `<script type="application/json" id="font-sheets">${JSON.stringify(sheets)}</script>`;
const rules = locales.map(code=>`html:lang(${code}) { --regional: "${fonts[code].family}"; }`).join("\n");
await writeFile("dist/site.css", await readFile("public/site.css","utf8")+"\n"+rules+"\n");
const modules = {
  lit: ["index.js"],
  "lit-element": ["lit-element.js"],
  "lit-html": ["lit-html.js", "is-server.js"],
  "@lit/reactive-element": ["reactive-element.js", "css-tag.js"],
  lucide: [],
};

for (const [name, files] of Object.entries(modules)) {
  for (const file of files) {
    await cp(`node_modules/${name}/${file}`, `dist/vendor/${name}/${file}`);
  }
  await cp(`node_modules/${name}/LICENSE`, `dist/licenses/${name.replace("/", "-")}.txt`);
}

// Include just the Lucide paths used in the site. No CDN or runtime registry.
const names = [
  "arrow-right", "arrow-left", "arrow-up-right", "globe", "keyboard", "moon", "sun",
  "monitor", "menu", "x", "chevron-down", "chevron-right", "play", "copy",
  "zoom-in", "zoom-out", "search", "folder-open", "file-text", "book-open", "bot", "smartphone",
  "network", "git-branch", "calendar-clock", "panel-left", "layers", "maximize", "minimize",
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
import {frames} from "./manifest.mjs";
// Reserve the exact capture space before lazy downloads or fragment navigation.
const sizes=Object.fromEntries(Object.entries(frames).map(([id,{width,height}])=>[id,[width,height]]));
const dimensions=`<script type="application/json" id="capture-sizes">${JSON.stringify(sizes)}</script>`;
await writeFile("dist/index.html",shell.replace("<body>", "<body>\n"+sprite+dimensions+fontConfig));
