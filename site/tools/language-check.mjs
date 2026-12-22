// Focused local recheck for copy edits. Run after npm run build.
import assert from "node:assert/strict";
import { once } from "node:events";
import { chromium, webkit } from "playwright";
import { languages } from "../.build/app/content.js";
import { displayLanguages } from "../.build/app/locales.js";
import { preview } from "./serve.mjs";
import { offlineFonts } from "./offline-fonts.mjs";
const server = preview(0, await offlineFonts());
await once(server, "listening");
const base = "http://127.0.0.1:" + server.address().port;

async function check(browser) {
  const desktop = browser.browserType() === chromium;
  const page = await browser.newPage({
    viewport: desktop ? {width:1440,height:900} : {width:390,height:844},
    colorScheme: desktop ? "dark" : "light",
  });
  page.setDefaultTimeout(5000);
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  const suffix = "/docs/board/#create";
  const ready = async () => {
    await page.waitForSelector("h1");
    await page.evaluate(async () => {
      await document.fonts.ready;
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    });
  };
  await page.goto(base+"/ko"+suffix);
  await ready();
  for (const locale of [...languages.filter(l=>l!=="ko"), "ko"]) {
    await page.click(".preferences");
    const current = page.locator(".language-grid a[aria-current=true]");
    assert.equal(await current.getAttribute("lang"), new URL(page.url()).pathname.split("/")[1]);
    if (locale === (desktop ? "es" : "it")) {
      await page.screenshot({path:"review/languages-"+page.viewportSize().width+".png"});
    }
    await page.keyboard.press("f");
    const badges = page.locator(".action-hint-badge");
    await badges.first().waitFor();
    const code = await badges.evaluateAll((items,name)=>
      items.find(item=>item.ariaLabel.endsWith(" · "+name))?.textContent,displayLanguages[locale]);
    assert(code,locale+" language hint missing");
    await page.keyboard.type(code.toLowerCase());
    await page.waitForFunction(lang=>document.documentElement.lang===lang,locale);
    assert.equal(page.url(),base+"/"+locale+suffix);
    await page.reload();
    await ready();
    assert.equal(await page.locator(".toc [aria-current=location]").evaluate(a=>a.hash),"#create");
    const root = page.locator("html");
    assert.equal(await root.getAttribute("lang"),locale);
    assert.equal(await root.getAttribute("dir"),locale==="ar"?"rtl":"ltr");
    assert.equal(await root.getAttribute("data-theme"),desktop?"dark":"light");
    await page.goto(base+"/");
    await ready();
    assert.equal(page.url(),base+"/"+locale+"/");
    await page.goto(base+"/"+locale+suffix);
    await ready();
  }
  for (const locale of languages) {
    for (const [width,height,path] of [[320,680,"get-started/"],[951,740,""],[1280,720,""],[1440,800,""]]) {
      await page.setViewportSize({width,height});
      await page.goto(base+"/"+locale+"/"+path);
      await ready();
      const issue = locale+" "+width;
      assert(await page.locator(".bar").evaluate(e=>e.scrollWidth<=e.clientWidth+1),issue+" header");
      if (!path) assert(await page.locator(".play-icon").evaluate(e=>e.getBoundingClientRect().bottom<innerHeight),issue+" play");
      await page.click(".preferences");
      assert(await page.locator("#options").evaluate(d=>d.scrollWidth<=d.clientWidth &&
        [...d.querySelectorAll(".segments a")].every(a=>a.scrollWidth<=a.clientWidth+1)),issue+" settings");
      await page.keyboard.press("Escape");
      assert(await page.locator(".preferences").evaluate(e=>e===document.activeElement),issue+" focus");
    }
  }
  assert.deepEqual(errors,[]);
  console.log(browser.browserType().name(),languages.length,"locales, F, fragments, saved language, headers, poster and settings OK");
}
try {
  for (const engine of [chromium, webkit]) {
    const browser = await engine.launch();
    try { await check(browser); }
    finally { await browser.close(); }
  }
} finally { server.close(); }
