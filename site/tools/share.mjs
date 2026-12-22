import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {mkdir, readFile, writeFile} from "node:fs/promises";
import {copy as hero} from "../src/main.locale.ts";
import {shareFile} from "../src/locales.ts";
import {locale, tr} from "./sample.mjs";

// Keep the top of the review list and both box titles in view. The list
// continues below the crop and the outer wires run off the sides.
export async function captureShare(page, graph, sharp) {
  const board = page.locator("caffold-issue-graph");
  await page.evaluate(() => document.fonts.ready);
  assert.equal(await page.locator("html").getAttribute("lang"), locale);
  assert.equal(await page.locator("html").getAttribute("data-theme"), "light");
  assert.equal(await board.locator("[data-issue]:visible").count(), graph.issues.length);
  assert.equal(await board.locator(".wire").count(), graph.edges.length);
  const frame = board.locator(".list-frame");
  await frame.evaluate(el => el.scrollIntoView({inline:"center", block:"center"}));
  const box = await frame.boundingBox();
  const width = 832;
  const height = Math.round(width*630/1200);
  const head = Math.round(width*124/800);
  const clip = {width, height, x:Math.round(box.x+(box.width-width)/2),
    y:Math.round(box.y-head-21)};
  const tabs = await board.locator("div.frame > .tab").evaluateAll(els=>els.map(el=>el.getBoundingClientRect().toJSON()));
  assert.equal(tabs.length,graph.boxes.length+graph.lists.length);
  for (const tab of tabs) {
    assert(tab.top>=clip.y+head && tab.bottom<=clip.y+height &&
      tab.left>=clip.x && tab.right<=clip.x+width, "Sharing image crops a board title: "+locale);
  }
  const mark = await readFile(new URL("../public/assets/caffold.png",import.meta.url),"base64");
  const lines = [tr(hero.heroDelegate),tr(hero.heroDecide)];
  await page.evaluate(async ({clip,head,lines,mark,locale}) => {
    const banner = document.createElement("div");
    banner.style.cssText = `position:fixed; left:${clip.x}px; top:${clip.y}px; width:${clip.width}px;
      height:${head}px; z-index:9999; color:#1f1f1f; background:white; font-family:var(--font-ui);
      box-sizing:border-box; border-bottom:1px solid #ddd; font-size:${clip.width/800}px`;
    banner.dir = locale==="ar" ? "rtl" : "ltr";
    const root = banner.attachShadow({mode:"open"});
    root.innerHTML = `<style>
      header { height:100%; display:flex; align-items:center; justify-content:space-between;
        padding-inline:22em 36em; white-space:nowrap }
      .brand { display:flex; align-items:center; height:100% }
      img { width:110em; align-self:flex-end }
      :host([dir=rtl]) img { transform:scaleX(-1) }
      b { font-size:42em; font-weight:760; line-height:1; letter-spacing:-.045em; transform:translateY(.22em) }
      h1 { margin:0; font-size:34em; font-weight:760; line-height:1.14; letter-spacing:-.04em }
      :host([dir=rtl]) h1 { letter-spacing:0; line-height:1.4 }
    </style><header><div class="brand"><img><b dir="ltr">Caffold</b></div><h1></h1></header>`;
    const image = root.querySelector("img");
    image.src = "data:image/png;base64,"+mark;
    const title = root.querySelector("h1");
    title.append(lines[0],document.createElement("br"),lines[1]);
    document.body.append(banner);
    await image.decode();
    await document.fonts.ready;
    const space = clip.width*0.875-root.querySelector(".brand").offsetWidth;
    for(let size=34; title.scrollWidth>space && size>20;) title.style.fontSize = --size+"em";
    if(title.scrollWidth>space || title.offsetHeight>head) throw Error("Sharing headline overflow: "+locale);
  }, {clip,head,lines,mark,locale});
  const raw = await page.screenshot({clip,animations:"disabled",caret:"hide"});
  const png = await sharp(raw).resize(1200,630).png().toBuffer();
  const folder = new URL("../public/assets/brand/",import.meta.url);
  await mkdir(folder,{recursive:true});
  const file = shareFile(locale);
  await writeFile(new URL(file,folder),png);
  console.log("Captured", file);
  return {file,locale,lines,sha256:createHash("sha256").update(png).digest("hex")};
}
