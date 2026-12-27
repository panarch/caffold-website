import assert from "node:assert/strict";
import {languages} from "../.build/app/content.js";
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
  async function checkPlayback(expected,theme,title,trigger="#play") {
    await page.emulateMedia({colorScheme:theme});
    await page.waitForFunction(mode=>document.documentElement.dataset.theme===mode,theme);
    assert.equal(await video.getAttribute("preload"),"none");
    assert.equal(await video.getAttribute("src"),null);
    assert.deepEqual(requests,[]);
    await page.click(trigger);
    await page.waitForSelector("#movie [role=alert]");
    assert.equal(await page.locator("#movie strong").innerText(),title);
    assert.equal(await video.getAttribute("src"),expected);
    await page.emulateMedia({colorScheme:theme==="light"?"dark":"light"});
    await page.waitForFunction(mode=>document.documentElement.dataset.theme!==mode,theme);
    assert.equal(await video.getAttribute("src"),expected);
    await page.keyboard.press("Escape");
    await page.waitForFunction(()=>!document.querySelector("#movie video").hasAttribute("src"));
    assert(await page.locator(trigger).evaluate(el=>document.activeElement===el));
    assert.deepEqual([...new Set(requests)],[expected]);
    requests.length=0;
  }
  try {
    for(const lang of languages) {
      const root=base+"/"+lang+"/";
      await page.goto(root);
      await checkPoster(page,lang);
      const story="https://cdn.caffold.dev/walk/v2/the-third-star-"+lang+".mp4";
      assert.equal(film.walk(lang),story);
      for(const theme of ["light","dark"]){
        await checkPlayback(story,theme,walk.film[lang],"#play-walk");
        const expected="https://cdn.caffold.dev/intro/v4/caffold-"+lang+"-"+theme+".mp4";
        assert.equal(film.src(lang,theme),expected);
        await checkPlayback(expected,theme,home.videoTitle[lang]);
      }
      await page.goto(root+"use-cases/walk/");
      assert.equal(await video.getAttribute("crossorigin"),null);
      assert.equal(await video.locator("track").count(),0);
      for(const theme of ["light","dark"]) await checkPlayback(story,theme,walk.film[lang]);
    }
    console.log(browser.browserType().name(),languages.length,"languages, intro and walk playback URLs, lazy selection, theme lock and cleanup OK");
  } finally { await page.close(); }
}

// A paused video must keep its time and URL across fullscreen transitions.
export async function checkFullscreen(page, capture=async()=>{}) {
  const movie = page.locator("#movie");
  const button = movie.locator(".fullscreen");
  const video = movie.locator("video");
  const position=()=>video.evaluate(v=>[v.src,v.currentTime,v.paused]);
  const initial=await position();
  const original = await button.getAttribute("aria-label");
  const restored = async () => {
    await page.waitForFunction(() => !document.fullscreenElement &&
      document.querySelector("#movie[open]:not([data-expanded])") !== null);
    assert.equal(await button.getAttribute("aria-label"),original);
    assert.deepEqual(await position(),initial);
  };
  await button.click();
  await page.waitForFunction(() => {
    const content = document.querySelector("#movie[data-expanded] .movie-inner");
    return content && content.clientWidth >= innerWidth-1 && content.clientHeight >= innerHeight-1;
  });
  assert.notEqual(await button.getAttribute("aria-label"),original);
  assert.deepEqual(await position(),initial);
  await capture();
  await button.click();
  await restored();
  await button.click();
  await button.focus();
  await page.keyboard.press("Escape");
  await restored();
}
