import assert from "node:assert/strict";
import { once } from "node:events";
import { chromium, webkit } from "playwright";
import { preview } from "./serve.mjs";
import { content, languages } from "../.build/app/content.js";
import { publicPages } from "./pages.mjs";
import { checkHttp } from "./page-check.mjs";
import manifest from "../.build/assets.json" with {type:"json"};
import { navigation } from "./navigation.mjs";
import { checkEntryLanguage } from "./entry-language.mjs";
import { shortcuts } from "./shortcut-check.mjs";
import { checkFullscreen, checkFilmSelection } from "./movie-check.mjs";

import { offlineFonts } from "./offline-fonts.mjs";
import {assets,walkthroughs,fragments,switching,imageViewer} from "./content-check.mjs";
await assets();
await checkHttp(manifest);
const server = preview(0, await offlineFonts());
await once(server, "listening");
const base = "http://127.0.0.1:" + server.address().port;
const errors = [];

async function verify(browser, phone) {
  const page = await browser.newPage({
    viewport: phone ? {width:390,height:844} : {width:1440,height:900},
    hasTouch:phone, colorScheme:"light",
  });
  const name = phone ? "phone" : "desktop";
  const capture = async id => {
    await page.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all([...document.images].filter(i=>i.loading !== "lazy").map(i=>i.decode()));
    });
    await page.waitForFunction(() => [...document.querySelectorAll("svg.icon")].every(icon =>
      !icon.getClientRects().length || icon.getBBox().width > 0));
    await page.screenshot({path:"review/"+id+".png"});
  };
  // Isolate the offline suite from the CDN. check:video exercises the real stream.
  const films = [];
  await page.route("https://cdn.caffold.dev/**",route=>route.abort());
  page.setDefaultTimeout(5000);
  page.on("pageerror",e=>errors.push(e.message));
  page.on("response",r=>{if (!r.ok() && r.status()!==304) errors.push(r.status()+" "+r.url())});
  page.on("request",r=>{
    if (r.url().startsWith("https://cdn.caffold.dev/")) films.push(r.url());
    else if (r.url().startsWith("http") && !r.url().startsWith(base+"/")) errors.push(r.url());
  });
  const el = s => page.locator(s).first();
  const click = s => el(s).click();
  const key = k => page.keyboard.press(k);
  const focused = s => page.waitForFunction(s=>document.activeElement.matches(s),s);
  const settings = ".preferences";
  const hints = ".action-hint-dialog[open]";
  const noHints = async () => assert.equal(await page.locator(hints).count(),0);
  const hint = async selector => {
    const label = await el(selector).evaluate(b => b.ariaLabel || b.innerText.trim());
    await key("f");
    await el(hints).waitFor();
    const codes = await page.locator(".action-hint-badge").evaluateAll(all=>all.map(b=>[b.ariaLabel.split(" · ").slice(1).join(" · "),b.textContent]));
    const match = codes.find(([title])=>title===label);
    assert.ok(match,JSON.stringify([label,codes]));
    for (const letter of match[1]) await key(letter.toLowerCase());
    await noHints();
  };
  const route = async path => {
    assert.equal(page.url(),base+path);
    await el("h1").waitFor();
    const target = publicPages.find(item=>item.path===new URL(page.url()).pathname);
    assert.equal(await page.title(),target.title);
    assert.equal(await el('link[rel="canonical"]').getAttribute("href"),target.canonical);
    assert.equal(await el('meta[property="og:description"]').getAttribute("content"),target.meta.description);
    assert(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth),path+" overflow");
  };
  await page.goto(base+"/ko/");
  await route("/ko/");
  await capture(name);
  assert.deepEqual(films,[]);
  await el(".brand").focus();
  for(const k of ["Control+f","Alt+f","Meta+f","Shift+f"]) {
    await key(k);
    await noHints();
  }
  await page.evaluate(()=>{
    document.dispatchEvent(new CompositionEvent("compositionstart"));
    document.body.dispatchEvent(new KeyboardEvent("keydown",{key:"f",code:"KeyF",bubbles:true}));
    document.dispatchEvent(new CompositionEvent("compositionend"));
    document.body.dispatchEvent(new KeyboardEvent("keydown",{key:"f",code:"KeyF",isComposing:true,bubbles:true}));
  });
  await noHints();
  await key("f");
  await el(hints).waitFor();
  await capture("hints-"+name);
  await key("Escape");
  await focused(".brand");
  await hint("#play");
  const player = page.locator("#movie video");
  await el("#movie [role=alert]").waitFor();
  assert.deepEqual([...new Set(films)],["https://cdn.caffold.dev/intro/v6/caffold-ko-light.mp4"]);
  await checkFullscreen(page);
  await player.focus();
  await key("Escape");
  await focused("#play");
  await el("#movie").waitFor({state:"hidden"});
  await click(settings);
  await key("f");
  await el(hints).waitFor();
  const settingCount = await page.locator("#options [data-hint]").count();
  assert.equal(settingCount,languages.length + 6); // language choices, three themes, shortcuts toggle, help, close
  assert.equal(await page.locator(".action-hint-badge").count(),settingCount);
  await key("Escape");
  await el("#options[open]").waitFor();
  await click("[role=switch]");
  await key("Escape");
  await focused(settings);
  await key("f");
  await noHints();
  await click(settings);
  await click("[role=switch]");
  await key("Escape");
  await hint(".intro .secondary");
  await route("/ko/features/");
  await click(".capabilities a[href$='#workspace']");
  await route("/ko/features/#workspace");
  await capture("workspace-"+name);
  await click(".next .primary");
  await route("/ko/use-cases/pm/");
  await click(".snippet button");
  await page.waitForFunction(()=>document.querySelector(".snippet button span").textContent.length>0);
  await el("#follow-up").evaluate(e=>e.scrollIntoView());
  await capture("pm-"+name);
  await click(".next .primary");
  await route("/ko/get-started/");
  await click("article a[href$='#first-task']");
  await route("/ko/get-started/#first-task");
  await capture("first-"+name);
  await click(".next .primary");
  await route("/ko/docs/bots/");
  await capture("docs-"+name);
  if (phone) await click(".section-button");
  await hint(".search-field input");
  await focused("input");
  await key("f");
  assert.equal(await el("input").inputValue(),"f");
  await noHints();
  await el("input").fill("예약");
  assert(await page.locator(":is(aside,.rail) a").count()<9);
  await el("input").fill("");
  await key("Escape");
  await page.waitForFunction(()=>!document.activeElement.matches("input"));
  if (phone) await el(":is(aside,.rail) a[href$='/board/']").scrollIntoViewIfNeeded();
  await hint(":is(aside,.rail) a[href$='/board/']");
  await route("/ko/docs/board/");
  if (phone) await click(".section-button");
  await click(":is(aside,.rail) a[href$='/subscriptions/']");
  await click(".toc a[href$='#subscribe']");
  await route("/ko/docs/subscriptions/#subscribe");
  await click(settings);
  await click(".segments [lang=en]");
  await route("/en/docs/subscriptions/#subscribe");
  await page.reload();
  await route("/en/docs/subscriptions/#subscribe");
  await click(settings);
  await click(".segments [lang=ar]");
  await route("/ar/docs/subscriptions/#subscribe");
  assert.equal(await el("html").getAttribute("dir"),"rtl");
  await focused("#subscribe");
  await capture("rtl-"+name);
  await page.goBack();
  await route("/en/docs/subscriptions/#subscribe");
  await page.emulateMedia({colorScheme:"dark"});
  await page.waitForFunction(()=>document.documentElement.dataset.theme==="dark");
  if (phone) await click(".section-button");
  await click(":is(aside,.rail) a[href$='/schedules/']");
  await click(".toc a[href$='#history']");
  await route("/en/docs/schedules/#history");
  await capture("schedules-"+name);
  await click(".brand");
  await capture("dark-"+name);
  await click("#play");
  await el("#movie [role=alert]").waitFor();
  assert.deepEqual([...new Set(films)],["https://cdn.caffold.dev/intro/v6/caffold-ko-light.mp4",
    "https://cdn.caffold.dev/intro/v6/caffold-en-dark.mp4"]);
  await click("#movie .tool:last-child");
  await focused("#play");
  await click(settings);
  await click(".segments button:nth-child(2)");
  await key("Escape");
  assert.equal(await el("html").getAttribute("data-theme"),"light");
  assert.equal(await el(".release bdi").textContent(),"v0.40.1");
  await click(".release");
  await route("/en/changelog/");
  assert.equal(await el("article h1").textContent(),"Caffold v0.40.1");
  assert.equal(await el("article[aria-labelledby=v0-40-1] .inline").getAttribute("href"),"https://github.com/caffold/caffold/releases/tag/v0.40.1");
  assert.equal(await el("article[aria-labelledby=v0-40-0] .inline").getAttribute("href"),"https://github.com/caffold/caffold/releases/tag/v0.40.0");
  assert.equal(await el("article[aria-labelledby=v0-39-0] .inline").getAttribute("href"),"https://github.com/caffold/caffold/releases/tag/v0.39.0");
  assert.equal(await el("article[aria-labelledby=v0-38-0] .inline").getAttribute("href"),"https://github.com/caffold/caffold/releases/tag/v0.38.0");
  assert.equal(await el("article[aria-labelledby=v0-36-0] .inline").getAttribute("href"),"https://github.com/caffold/caffold/releases/tag/v0.36.0");
  assert.equal(new Set(films).size,2);
  await click(".brand");
  await click(".intro .secondary");
  await route("/en/features/");
  await click(".capabilities a[href$='#workspace']");
  await route("/en/features/#workspace");
  await click(".next .primary");
  await route("/en/use-cases/pm/");
  await click(".next .primary");
  await click("article a[href$='#first-task']");
  await route("/en/get-started/#first-task");
  await click("#evidence a");
  await route("/en/get-started/#evidence");
  await page.reload();
  await route("/en/get-started/#evidence");
  assert(await el("#evidence").evaluate(e=>e.getBoundingClientRect().top>=0 && e.getBoundingClientRect().bottom<innerHeight));
  await click(".next .primary");
  await route("/en/docs/bots/");
  if (phone) await click(".section-button");
  await el(".search-field input").fill("--allow-workspace-trust");
  await click(".files a[href$='/troubleshooting/#muse']");
  await route("/en/docs/troubleshooting/#muse");
  await focused("#muse");
  await click(".toc a[href$='#stuck']");
  await click("article .links a[href$='/updates/#runtime']");
  await route("/en/docs/updates/#runtime");
  await focused("#runtime");
  console.log(name,"play, key handling, main path, docs, history, RTL and theme OK");
  await page.close();
}

async function inventory(browser) {
  const p = await browser.newPage();
  p.setDefaultTimeout(3500);
  p.on("pageerror",e=>errors.push(e.message));
  p.on("response",r=>{if(!r.ok() && r.status()!==304) errors.push(r.url())});
  for (const lang of languages) {
    const home = "/"+lang+"/";
    const paths = publicPages.filter(page=>page.path.startsWith(home)).map(page=>page.path);
    paths.push(...content(lang).features.map(f=>home+"features/#"+f.id));
    const seen = new Map(), links = new Set();
    for (const [width,height] of [[360,740],[1024,768],[1280,720]]) {
      await p.setViewportSize({width,height});
      for (const path of paths) {
        const url = base+path;
        await p.goto(url);
        await p.locator("h1").waitFor();
        if (width===360 && !path.includes("#")) {
          await p.reload();
          await p.locator("h1").waitFor();
          assert.equal(new URL(p.url()).pathname,path);
          assert.equal(await p.locator("html").getAttribute("lang"),lang);
        }
        await p.evaluate(()=>document.fonts.ready);
        assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),url+" width "+width);
        if (path===home) assert(await p.locator(".play-icon").evaluate(e=>e.getBoundingClientRect().bottom < innerHeight));
        const data = await p.evaluate(()=>({
          ids:[...document.querySelectorAll("[id]")].map(e=>e.id),
          links:[...document.querySelectorAll("a")].map(a=>a.href).filter(h=>h.startsWith(location.origin+"/")),
        }));
        seen.set(url.split("#")[0],[...seen.get(url.split("#")[0])??[],...data.ids]);
        data.links.forEach(h=>links.add(h));
      }
    }
    for (const link of links) {
      const [page,id] = link.split("#");
      if (!page.startsWith(base+"/"+lang+"/")) continue;
      assert(seen.has(page) && (!id || seen.get(page).includes(id)),link);
    }
    console.log(lang,paths.length,"destinations at three widths, links and fragments OK");
  }
  await p.close();
}

try {
  for (const engine of [chromium,webkit]) {
    const browser = await engine.launch();
    try {
      await checkEntryLanguage(browser,base);
      await checkFilmSelection(browser,base);
      await shortcuts(browser,base);
      await imageViewer(browser,base);
      await switching(browser,base);
      await fragments(browser,base);
      await walkthroughs(browser,base,engine===chromium);
      await verify(browser,engine===webkit);
      await navigation(browser,base,engine===chromium);
      if (engine===chromium) await inventory(browser);
    } finally { await browser.close(); }
  }
  assert.deepEqual(errors,[]);
} finally { server.close(); }
