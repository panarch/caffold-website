// The cache holds the exact upstream bytes, never an installed system font.
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { mkdir, mkdtemp, readFile, rename, rm, writeFile } from "node:fs/promises";
import { join, basename } from "node:path";
import lock from "./fonts.lock.json" with { type: "json" };

const cache = join(import.meta.dirname, ".cache");
const hash = bytes => createHash("sha256").update(bytes).digest("hex");
export const locales = Object.keys(lock).filter(key => lock[key].web);
export const url = (face, field) => face[field].replaceAll("{version}", face.version);

export async function fontBytes(key, download = false) {
  const face = lock[key];
  const path = join(cache, face.sha256);
  const bytes = await readFile(path).catch(error => {
    if (error.code !== "ENOENT") throw error;
  });
  if (bytes && hash(bytes) === face.sha256) return bytes;
  if (!download) throw Error("Missing or damaged " + face.family + ". Run node fonts/prepare.mjs");
  const response = await fetch(url(face, "source"), {signal: AbortSignal.timeout(60000)});
  if (!response.ok) throw Error(face.family + ": HTTP " + response.status);
  const data = Buffer.from(await response.arrayBuffer());
  if (hash(data) !== face.sha256) throw Error("Wrong SHA-256 for " + face.family);
  const tmp = path + "." + process.pid;
  await writeFile(tmp, data);
  await rename(tmp, path);
  return data;
}

// Fontsource publishes CJK as a set of unicode-range slices. Use its own
// stylesheet and all matching slices offline, from the same version as the web.
export async function localFont(locale) {
  const face = lock[locale];
  const bytes = await fontBytes(locale);
  const files = new Map();
  let css;
  if (face.source.endsWith(".tgz")) {
    const tmp = await mkdtemp(join(cache, "extract-"));
    try {
      execFileSync("tar", ["-xzf", "-", "-C", tmp, "package/index.css", "package/files"], {input:bytes});
      css = await readFile(join(tmp, "package/index.css"), "utf8");
      for (const [,name] of css.matchAll(/url\(\.\/files\/([\w.-]+\.woff2)\)/g)) {
        files.set(name, await readFile(join(tmp, "package/files", name)));
      }
      if (!files.size || files.size !== css.match(/url\(/g)?.length || !css.includes("'" + face.family + "'"))
        throw Error("Unexpected Fontsource sheet: " + locale);
    } finally {
      await rm(tmp, { recursive:true, force:true });
    }
  } else {
    const name = basename(face.source);
    files.set(name, bytes);
    css = `@font-face{font-family:'${face.family}';font-weight:${locale === "mono" ? "400" : "100 900"};src:url(./files/${name}) format('woff2')}`;
  }
  return {css, files, family:face.family};
}

if (import.meta.main) {
  await mkdir(cache, {recursive:true});
  for (const [key, face] of Object.entries(lock)) {
    await readFile(join(import.meta.dirname,"licenses",face.license));
    await fontBytes(key, true);
    const {files} = await localFont(key);
    console.log(face.family, face.version, files.size, "WOFF2 verified");
  }
}

// Canvas and PDF rendering run without a font server. Embed only this
// language's font in the corresponding, hashed local production inputs.
export async function embeddedFont(key) {
  const {css, files, family} = await localFont(key);
  return {family, css:css.replace(/url\(\.\/files\/([\w.-]+)\)/g,
    (_,name) => "url(data:font/woff2;base64,"+files.get(name).toString("base64")+")")};
}
