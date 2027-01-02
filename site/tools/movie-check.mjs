import assert from "node:assert/strict";
import {content,languages} from "../.build/app/content.js";
import {film} from "../.build/app/media.js";
import {copy as home} from "../src/main.locale.ts";
import {copy as walk} from "../src/walk.locale.ts";

// The whole poster is clickable, even when its bottom is below the fold.
async function checkPoster(page, lang) {
  await page.evaluate(() => document.fonts.ready);
  for (const [width,height] of [[320,568],[390,664],[480,530],[720,600],[844,390],[950,600],[1024,600],[1280,720]]) {
    await page.setViewportSize({width,height});
    const state=await page.locator("#play").evaluate(poster=>{
      const icon=poster.querySelector(".play-icon").getBoundingClientRect();
      const box=poster.getBoundingClientRect();
      return {
        centered:Math.abs(icon.left+icon.right-box.left-box.right)<2 &&
          Math.abs(icon.top+icon.bottom-box.top-box.bottom)<2,
        visible:icon.bottom<=innerHeight && icon.top>document.querySelector("header").getBoundingClientRect().bottom,
        round:icon.width>=44 && Math.abs(icon.width-icon.height)<1,
        plain:getComputedStyle(poster).backgroundImage==="none" && !poster.innerText.trim(),
      };
    });
    assert.deepEqual(state,{centered:true,visible:true,round:true,plain:true},lang+" "+width+" × "+height+" "+JSON.stringify(state));
  }
}

export async function checkFilmSelection(browser, base) {
  const page=await browser.newPage({colorScheme:"light"});
  page.setDefaultTimeout(6000);
  const requests=[];
  await page.route("https://cdn.caffold.dev/**", route=>route.abort());
  page.on("request", r=>{
    if (r.url().startsWith("http") && (!r.url().startsWith(base+"/") || /\.(?:mp4|json)$/.test(r.url()))) requests.push(r.url());
  });
  const video=page.locator("#movie video");
  async function checkPlayback(expected,theme,title,destinations=[]) {
    await page.emulateMedia({colorScheme:theme});
    await page.waitForFunction(mode=>document.documentElement.dataset.theme===mode,theme);
    assert.equal(await video.getAttribute("preload"),"none");
    assert.equal(await video.getAttribute("src"),null);
    assert.deepEqual(requests,[]);
    await page.click("#play");
    await page.waitForSelector("#movie [role=alert]");
    assert.equal(await page.locator("#movie strong").innerText(),title);
    assert.deepEqual(await page.locator("#movie a").evaluateAll(links=>links.map(a=>a.href)),destinations);
    if (destinations.length) {
      // The arrow belongs to the last line of text, even when the title wraps.
      const aligned=await page.locator(".movie-links .icon").evaluateAll(icons=>icons.map(icon=>{
        const text=document.createRange();
        text.selectNodeContents(icon.parentElement);
        text.setEndBefore(icon);
        const last=[...text.getClientRects()].filter(r=>r.width).at(-1);
        const arrow=icon.getBoundingClientRect();
        const gap=document.dir==="rtl" ? last.left-arrow.right : arrow.left-last.right;
        const center=arrow.top+arrow.height/2;
        return gap>=0 && gap<=12 && center>=last.top && center<=last.bottom;
      }));
      assert.deepEqual(aligned,destinations.map(()=>true),page.url()+" movie link arrows");
    }
    assert.equal(await video.getAttribute("src"),expected);
    await page.emulateMedia({colorScheme:theme==="light"?"dark":"light"});
    await page.waitForFunction(mode=>document.documentElement.dataset.theme!==mode,theme);
    assert.equal(await video.getAttribute("src"),expected);
    await page.keyboard.press("Escape");
    await page.waitForFunction(()=>!document.querySelector("#movie video").hasAttribute("src"));
    assert(await page.locator("#play").evaluate(el=>document.activeElement===el));
    assert.deepEqual([...new Set(requests)],[expected]);
    requests.length=0;
  }
  try {
    for(const lang of languages) {
      const root=base+"/"+lang+"/";
      await page.goto(root);
      await checkPoster(page,lang);
      const badge=page.locator(".intro > .release");
      assert.equal(await badge.getAttribute("href"),"/"+lang+"/changelog/");
      const version=await badge.locator("bdi").textContent();
      assert.match(version,/^v\d+\.\d+\.\d+$/);
      assert.equal((await badge.textContent()).trim(),version+" "+content(lang).nav.changelog);
      assert.equal(await page.locator(".intro button").count(),0);

      const story="https://cdn.caffold.dev/walk/v2/the-third-star-"+lang+".mp4";
      const feature=root+"features/#voice-chat";
      assert.equal(film.walk(lang),story);
      for(const theme of ["light","dark"]){
        if(theme==="dark") await page.setViewportSize({width:480,height:758});
        const expected="https://cdn.caffold.dev/intro/v6/caffold-"+lang+"-"+theme+".mp4";
        assert.equal(film.src(lang,theme),expected);
        await checkPlayback(expected,theme,home.videoTitle[lang]);
      }
      await page.goto(root+"use-cases/walk/");
      assert.equal(await video.getAttribute("crossorigin"),null);
      assert.equal(await video.locator("track").count(),0);
      for(const theme of ["light","dark"]) await checkPlayback(story,theme,walk.film[lang],[feature]);
    }
    console.log(browser.browserType().name(),languages.length,"languages, intro and walk playback URLs, lazy selection, theme lock and cleanup OK");
  } finally { await page.close(); }
}

// A paused video must keep its time and URL across fullscreen transitions.
export async function checkFullscreen(page, capture=async()=>{}) {
  const movie = page.locator("#movie");
  const button = movie.locator(".fullscreen");
  const video = movie.locator("video");
  const links = () => movie.locator("a:visible").evaluateAll(nodes=>nodes.map(a=>a.href));
  const destinations = await links();
  const position=()=>video.evaluate(v=>[v.src,v.currentTime,v.paused]);
  const initial=await position();
  const original = await button.getAttribute("aria-label");
  const restored = async () => {
    await page.waitForFunction(() => !document.fullscreenElement &&
      document.querySelector("#movie[open]:not([data-expanded])") !== null);
    assert.equal(await button.getAttribute("aria-label"),original);
    assert.deepEqual(await links(),destinations);
    assert.deepEqual(await position(),initial);
  };
  await button.click();
  await page.waitForFunction(() => {
    const content = document.querySelector("#movie[data-expanded] .movie-inner");
    return content && content.clientWidth >= innerWidth-1 && content.clientHeight >= innerHeight-1;
  });
  assert.notEqual(await button.getAttribute("aria-label"),original);
  assert.deepEqual(await links(),[]);
  assert.deepEqual(await position(),initial);
  await capture();
  await button.click();
  await restored();
  await button.click();
  await button.focus();
  await page.keyboard.press("Escape");
  await restored();
}
