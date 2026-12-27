// Opt-in integration check. No request interception or DNS overrides.
import assert from "node:assert/strict";
import {once} from "node:events";
import {chromium, webkit} from "playwright";
import {film} from "../.build/app/media.js";
import {preview} from "./serve.mjs";
import {checkFullscreen} from "./movie-check.mjs";

async function playFilm(browser, url, src, duration, theme, mobile, name, trigger="#play") {
  const page=await browser.newPage({
    viewport:mobile ? {width:390,height:844} : {width:1440,height:900},
    colorScheme:theme, hasTouch:mobile, isMobile:mobile,
  });
  const player=page.locator("#movie video");
  const requests=[], responses=[];
  page.on("request",r=>{
    if (r.resourceType()==="media" || r.url().includes("cdn.caffold.dev")) requests.push(r.url());
  });
  page.on("requestfailed",r=>{
    if(r.url()===src && !/abort|cancel/i.test(r.failure()?.errorText??"")) console.log(r.failure());
  });
  page.on("response",r=>{ if(r.url()===src) responses.push(r.status()); });
  page.setDefaultTimeout(25000);
  try {
    await page.goto(url);
    await page.locator(trigger).waitFor();
    await page.evaluate(()=>document.fonts.ready);
    assert.deepEqual(requests,[]);
    if(mobile) await page.tap(trigger);
    else {
      const label=await page.locator(trigger).getAttribute("aria-label");
      await page.keyboard.press("f");
      const key=await page.locator(".action-hint-badge").evaluateAll((items,label)=>
        items.find(el=>el.ariaLabel.endsWith(" · "+label))?.textContent,label);
      assert(key);
      await page.keyboard.type(key.toLowerCase());
    }
    await page.waitForFunction(()=>{
      const v=document.querySelector("#movie video");
      return !!v.error || (!v.paused && v.currentTime>0.25);
    });
    const info=await player.evaluate(v=>[v.error?.message??null,v.videoWidth,v.videoHeight,v.duration,v.currentSrc]);
    assert.deepEqual(info.slice(0,3),[null,1920,1080],JSON.stringify(info));
    assert(Math.abs(info[3]-duration)<0.1 && info[4]===src);
    await page.keyboard.press("s");
    await page.keyboard.press("f");
    assert.equal(await page.locator(".scroll-outline,.action-hint-dialog[open]").count(),0);
    await player.evaluate(v=>{v.currentTime=v.duration/2});
    await page.waitForFunction(()=>{
      const v=document.querySelector("#movie video");
      return !v.seeking && v.readyState>=2 && v.currentTime>v.duration/2+.5 && v.currentTime<v.duration/2+8;
    });
    await player.evaluate(v=>v.pause());
    await page.screenshot({path:"review/movie-"+name+".png"});
    await checkFullscreen(page,()=>page.screenshot({path:"review/movie-fullscreen-"+name+".png"}));
    await player.evaluate(v=>v.play());
    const time=await player.evaluate(v=>v.currentTime);
    await page.waitForFunction(t=>document.querySelector("#movie video").currentTime>t+.15,time);
    if(mobile) await page.tap("#movie .tool:last-child");
    else await page.keyboard.press("Escape");
    await page.waitForFunction(selector=>{
      const v=document.querySelector("#movie video");
      // currentSrc can retain the previous URL even after the resource is unloaded.
      return !v.hasAttribute("src") && v.paused && v.readyState===v.HAVE_NOTHING &&
        v.networkState===v.NETWORK_EMPTY && document.activeElement.matches(selector);
    },trigger);
    if (await page.locator(".poster").count()) {
      assert.equal(await page.locator(".poster").evaluate(p=>p.hasAttribute("data-played")),trigger==="#play");
    }
    assert.deepEqual([...new Set(requests)],[src]);
    assert(responses.some(status=>status===206 || status===200));
    console.log(browser.browserType().name(),name,src,info[3]+"s",responses,"seek, fullscreen, resume, close OK");
  } finally { await page.close(); }
}

export async function playIntro(browser, base, lang, theme, mobile) {
  await playFilm(browser,base+"/"+lang+"/",film.src(lang,theme),117,theme,mobile,mobile?"phone":"desktop");
}

export async function playWalk(browser, base, lang, theme, mobile) {
  await playFilm(browser,base+"/"+lang+"/use-cases/walk/",film.walk(lang),49,theme,mobile,"walk-"+lang);
}

if(import.meta.main){
  const server=preview();
  try {
    await once(server,"listening");
    const base="http://127.0.0.1:"+server.address().port;
    for(const engine of [chromium,webkit]){
      const b=await engine.launch();
      try {
        const mobile=engine===webkit;
        const lang=mobile?"zh-Hant":"ko";
        const theme=mobile?"dark":"light";
        await playIntro(b,base,lang,theme,mobile);
        await playFilm(b,base+"/"+lang+"/",film.walk(lang),49,theme,mobile,"release-"+lang,"#play-walk");
        await playWalk(b,base,lang,theme,mobile);
      } finally { await b.close(); }
    }
  } finally { server.close(); }
}
