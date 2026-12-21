// Generate a portable comparison of the actual home intro and optional app captures.
import assert from "node:assert/strict";
import {once} from "node:events";
import {mkdir, readFile, writeFile} from "node:fs/promises";
import {chromium} from "playwright";
import {renderedFonts} from "../../fonts/capture.mjs";
import lock from "../../fonts/fonts.lock.json" with {type:"json"};
import {displayLanguages} from "../src/locales.ts";
import {offlineFonts} from "./offline-fonts.mjs";
import {preview} from "./serve.mjs";

const live = process.argv.includes("--cdn");
const out = new URL("../review/fonts/", import.meta.url);
const browser = await chromium.launch();
const server = preview(0, live ? undefined : await offlineFonts());
await once(server,"listening");
const base = "http://127.0.0.1:"+server.address().port;
const rows = [], problems = [];
const measurements = {};
const img = (path, alt, width, height) =>
  `<a href="${path}"><img alt="${alt}" src="${path}" width="${width}" height="${height}"></a>`;
try {
  // Resizing the previous document can start a new Unicode slice request
  // just as navigation cancels it. Keep each width in its own tab.
  const pages = [];
  for (const width of [1440,390]) {
    const page = await browser.newPage({
      deviceScaleFactor:1.5, reducedMotion:"reduce",
      viewport:{width, height:width===390?844:900},
      colorScheme:width===390?"dark":"light",
    });
    page.on("requestfailed", r => problems.push([r.url(), r.failure()?.errorText]));
    page.on("response", r => { if(r.status() >= 400) problems.push([r.url(), r.status()]); });
    pages.push(page);
  }
  for(const [lang, name] of Object.entries(displayLanguages)) {
    await mkdir(new URL(lang+"/",out), {recursive:true});
    const family = lock[lang]?.family ?? "Geist";
    const actual = [];
    const web = [];
    for(const page of pages) {
      const {width} = page.viewportSize();
      await page.goto(base+"/"+lang+"/");
      await page.waitForSelector(".intro h1");
      if(lock[lang]) await page.waitForFunction(()=>document.querySelector("link[data-font]")?.media === "all",null,{timeout:15000});
      await page.evaluate(async()=>{
        // Flush the activated stylesheet before waiting on its Unicode slices.
        document.body.getBoundingClientRect();
        await document.fonts.ready;
      });
      const fonts = await renderedFonts(page,page.locator(".intro h1"),lang);
      actual.push({width,fonts});
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      const path = lang+"/"+width+".png";
      const png = await page.locator(".intro").screenshot({path:"review/fonts/"+path});
      // Reserve the PNG dimensions so #locale links stay put as images load.
      web.push(img(path,name+" · "+width, png.readUInt32BE(16), png.readUInt32BE(20)));
      await page.waitForLoadState("networkidle");
    }
    measurements[lang]=actual;
    const sample = await readFile(new URL(lang+"/sample.json",out),"utf8").then(JSON.parse).catch(e=>{
      if(e.code!=="ENOENT")throw e;
    });
    const frames = Object.values(sample?.frames??{});
    const app = frames.map(frame=>img(lang+"/"+frame.file,frame.file,frame.width,frame.height)).join("");
    rows.push(`<section id="${lang}"><h2><bdi>${name}</bdi> <small>${lang} · ${family}</small></h2>
      <div class="web">${web.join("")}</div>
      ${app?`<h3>Caffold ${sample.build} · Chromium ${sample.browser}</h3><div class="app">${app}</div>`:""}
      </section>`);
    console.log(lang,actual[0].fonts.map(f=>f.postScriptName).join(", "));
  }
  assert.deepEqual(problems,[]);
  await writeFile(new URL("fonts.json",out),JSON.stringify({live,measurements},null,2));
  await writeFile(new URL("index.html",out),`<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>Caffold · Type review</title>
<style>
body{color:#1d2024;background:#f6f6f5;font:16px/1.5 system-ui;margin:0 auto;max-width:1380px;padding:3vw}
h1{letter-spacing:-.045em;font-size:clamp(28px,5vw,54px);margin:0}h2{margin-top:0}small,h3{font-size:14px;color:#59616d;font-weight:450}
nav{position:sticky;top:0;background:#f6f6f5;display:flex;gap:1rem;flex-wrap:wrap;padding:12px 0;border-bottom:1px solid #ccc}
a{color:inherit}section{padding:36px 0;scroll-margin-top:100px;border-bottom:1px solid #ccc}
.web,.app{display:grid;gap:18px;grid-template-columns:1fr 1fr;align-items:center}.web{grid-template-columns:3fr 1fr}
img{display:block;width:100%;height:auto;border-radius:10px;box-shadow:0 0 0 1px #ddd}
@media(max-width:740px){.web,.app{grid-template-columns:1fr}.web a:last-child{max-width:320px;margin:auto}}
</style><h1>Caffold · Type review</h1><p>${live?"CDN":"Local"} · 1440 light / 390 dark · Select any image for the original.</p>
<nav>${Object.keys(displayLanguages).map(l=>'<a href="#'+l+'">'+l+'</a>').join("")}</nav>${rows.join("")}</html>`);
} finally {
  await browser.close();
  server.close();
}
