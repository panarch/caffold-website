import {mkdir, writeFile} from "node:fs/promises";
import {frames, shares} from "./manifest.mjs";
import {copy as pageCopy} from "../src/pages.locale.ts";
import {required} from "./content-check.mjs";
import {displayLanguages} from "../.build/app/locales.js";
import {languages} from "../.build/app/content.js";
import {scenes, sceneNotes} from "../.build/app/scenes.js";

// Local contact sheet. It is not part of dist or the SPA.
const escapeHtml=s=>s.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;");
const ids=[...new Set([...Object.values(required).flatMap(p=>p.split(" ")),...Object.keys(frames).filter(id=>!id.includes("/")&&!id.endsWith("-compact")&&!id.endsWith("-dark"))])];
const labels = new Map(languages.map(lang => [lang, [scenes(lang),scenes(lang,true)]]));
const notes = new Map(languages.map(lang => [lang, sceneNotes(lang)]));
const cards = languages.map(lang=>{
  const url="../public/assets/brand/"+shares[lang].file;
  return `<figure lang="${lang}" dir="${lang==="ar"?"rtl":"ltr"}"><strong>${displayLanguages[lang]}</strong>
    <a href="${url}" target="_blank" rel="noopener"><img width="1200" height="630" src="${url}" alt="${escapeHtml(pageCopy.shareImage[lang])}"></a></figure>`;
}).join("");
const previews=ids.map(id=>{
 const block=compact=>["light","dark"].map(theme=>{
   const pictures=languages.map(lang=>{
     const name=(lang==="en"?"":lang+"/")+id+(theme==="dark"?"-dark":"")+(compact?"-compact":"");
     if (!frames[name]) throw new Error("Missing capture: " + name + ". Run npm run capture first.");
     const {width,height}=frames[name];
     const url="../public/assets/scenes/"+name+".webp";
     const label=escapeHtml(labels.get(lang)[Number(compact)][id]);
     const note=notes.get(lang)[id];
     return `<figure lang="${lang}" dir="${lang==="ar"?"rtl":"ltr"}"><strong>${displayLanguages[lang]}</strong><a href="${url}" target="_blank" rel="noopener"><img loading="lazy" width="${width}" height="${height}" src="${url}" alt="${label}"></a>${note?"<figcaption>"+escapeHtml(note)+"</figcaption>":""}</figure>`;
   }).join("");
   return `<div class="${theme}">${pictures}</div>`;
 }).join("");
 return `<section id="${id}"><h2>${id}</h2>${block(false)}${frames[id+"-compact"]?'<details><summary>Narrow screens</summary>'+block(true)+'</details>':""}</section>`;
}).join("\n");
await mkdir("review", {recursive:true});
await writeFile("review/screens.html",`<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>Caffold · Screenshot gallery</title>
<style>
*{box-sizing:border-box}body{font:15px/1.6 system-ui,sans-serif;margin:0;background:#eee;color:#222}main,header{max-width:1800px;margin:auto;padding:0 2vw}header{position:sticky;top:0;background:#eee;display:flex;align-items:center;gap:16px;flex-wrap:wrap;padding-block:12px;border-bottom:1px solid #ccc}select{font:inherit;max-width:90vw;padding:5px}section{scroll-margin-top:80px;margin-bottom:48px}h2{font-size:20px}div{background:white;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));padding:1.25vw;gap:1.25vw}.dark{color:#eee;background:#191919}figure{margin:0}figure strong{display:block;padding-bottom:6px}header{z-index:2}body.single div{grid-template-columns:1fr;max-width:1120px;margin:auto}body.single section h2{text-align:center}figcaption{padding-top:8px;text-wrap:pretty}img{width:100%;height:auto;display:block;border:1px solid #8885}summary{cursor:pointer;padding:12px 0}a:focus-visible{outline:3px solid #358aff}a{display:block} @media(max-width:850px){div{grid-template-columns:1fr;padding:16px;gap:24px}section{scroll-margin-top:132px}}
</style>
<header><b>Caffold · ${ids.length} scenes</b><select aria-label="Jump to scene" onchange="location.hash=this.value"><option value="share">Social cards</option>${ids.map(id=>'<option>'+id+'</option>').join("")}</select>
<select aria-label="Filter by language" id="language"><option value="">${languages.length} languages</option>${languages.map(l=>'<option value="'+l+'">'+displayLanguages[l]+'</option>').join("")}</select></header>
<main><section id="share"><h2>Social cards</h2><div>${cards}</div></section>
<p>Compare light and dark themes. Select an image to open the original, or expand Narrow screens to see the compact version.</p>${previews}</main>
<script>
const language = document.getElementById('language')
language.addEventListener('change', () => {
  const current = [...document.querySelectorAll("section")].find(el=>el.getBoundingClientRect().bottom > document.querySelector("header").offsetHeight)
  document.body.classList.toggle('single', !!language.value)
  for (const el of document.querySelectorAll("figure")) el.hidden = !!language.value && language.value !== el.lang
  current?.scrollIntoView()
})
</script></html>`);

