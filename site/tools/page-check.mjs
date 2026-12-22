import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {once} from "node:events";
import {readFile} from "node:fs/promises";
import {languages} from "../.build/app/content.js";
import {copy as pageCopy} from "../src/pages.locale.ts";
import {shares} from "./manifest.mjs";
import {publicPages} from "./pages.mjs";
import {preview} from "./serve.mjs";

const origin = "https://caffold.dev";
const image = lang => "/assets/brand/"+(lang==="en" ? "og.png" : `og-${lang}.png`);
const index = path => path.slice(1)+"index.html";
const text = path => readFile("dist/"+path, "utf8");

export async function checkPages(files, root) {
  const paths = publicPages.map(page => page.path);
  const urls = paths.map(path => origin+path);
  assert.deepEqual(Object.keys(files).filter(file => file.endsWith(".html")),
    [...paths.map(index), "404.html"].sort());
  const sitemap = await text("sitemap.xml");
  assert.deepEqual([...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]).sort(), urls.sort());
  assert((await text("robots.txt")).includes("Sitemap: "+origin+"/sitemap.xml"));
  const missing = await text("404.html");
  assert(missing.includes('content="noindex"') && !missing.includes("<script"));
  const cards = languages.map(lang => image(lang).slice(1));
  assert.deepEqual(Object.keys(files).filter(path=>path.startsWith("assets/brand/")), cards.sort());
  assert.equal(new Set(cards.map(path=>files[path])).size, languages.length, "Duplicate sharing images");
  for (const lang of languages) {
    const path = image(lang).slice(1);
    assert.equal(files[path],shares[lang].sha256,"Outdated sharing image: "+lang);
    const png = await readFile("dist/"+path);
    assert.equal(png.toString("ascii",1,4),"PNG");
    assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)], [1200,630]);
  }

  const escape = s => s.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;");
  for (const {path, lang, title, meta} of publicPages) {
    const html = await text(index(path));
    const has = part => assert(html.includes(part), path+" missing "+part);
    assert(!html.includes("importmap") && !/__\w+__/.test(html), path+" template");
    assert.deepEqual([...html.matchAll(/<script\b[^>]*\bsrc="([^"]+)"/g)].map(m=>m[1]), ["/"+root+"site.js"]);
    has(`rel="stylesheet" href="/${root}site.css"`);
    for (const [,url] of html.matchAll(/<link\b[^>]*\bhref="(\/[^"]+)"/g)) {
      assert(url.startsWith("/"+root) && files[url.slice(1)],"Missing shell asset "+url);
    }
    has(`<html lang="${lang}" dir="${lang==="ar"?"rtl":"ltr"}">`);
    has(`<title>${escape(title)}</title>`);
    has(`<link rel="canonical" href="${origin+path}">`);
    const suffix = path === "/" ? "" : path.slice(lang.length+2);
    for (const other of [...languages, "x-default"]) {
      const target = other === "x-default" ? (suffix ? "/en/"+suffix : "/") : "/"+other+"/"+suffix;
      assert(paths.includes(target),target);
      has(`<link rel="alternate" hreflang="${other}" href="${origin+target}">`);
    }
    assert.equal(meta["og:url"],origin+path);
    assert.equal(meta["og:type"],"website");
    assert.equal(meta["twitter:card"],"summary_large_image");
    assert.equal(meta["og:locale"].split("_")[0],lang.split("-")[0]);
    for (const key of ["og", "twitter"]) {
      assert.equal(meta[key+":title"],title);
      assert.equal(meta[key+":description"],meta.description);
      assert.equal(meta[key+":image"],origin+image(lang));
      assert.equal(meta[key+":image:alt"],pageCopy.shareImage[lang]);
    }
    for (const [key,value] of Object.entries(meta)) {
      assert(value.trim(), path+" "+key);
      const attribute = key.startsWith("og:") ? "property" : "name";
      has(`<meta ${attribute}="${key}" content="${escape(value)}">`);
    }
  }
  console.log(paths.length,"static pages, metadata, alternatives, sitemap and",cards.length,"sharing images OK");
}

// Compare the unmodified HTTP responses before the browser tests substitute local fonts.
export async function checkHttp(manifest) {
  const server = preview();
  await once(server, "listening");
  const base = "http://127.0.0.1:"+server.address().port;
  async function verify(path, type, file = path.slice(1), status = 200) {
    const response = await fetch(base+path, {redirect:"manual"});
    assert.equal(response.status, status, path);
    assert.equal(response.headers.get("content-type").split(";")[0], type, path);
    const hash = createHash("sha256").update(await response.bytes()).digest("hex");
    assert.equal(hash, manifest.files[file], path);
  }
  try {
    for (const {path} of publicPages) await verify(path, "text/html", index(path));
    await verify("/sitemap.xml","application/xml");
    await verify("/robots.txt","text/plain");
    for (const lang of languages) await verify(image(lang),"image/png");
    for (const path of ["/xx/", "/ko/docs/missing/", "/en/use-cases/unknown/", "/zh-hant/",
      "/assets/missing.png", "/assets/"+manifest.assetId+"/missing.js"]) {
      await verify(path,"text/html","404.html",404);
    }
    console.log("All public pages match the HTTP responses. Missing pages and assets return 404.");
  } finally { server.close(); }
}
