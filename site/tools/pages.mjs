import {mkdir, readFile, writeFile} from "node:fs/promises";
import {content, languages} from "../.build/app/content.js";
import {manual} from "../.build/app/docs.js";
import {displayLanguages} from "../.build/app/locales.js";
import {origin, pageHead, pageList, pagePath} from "../.build/app/pages.js";

export const publicPages = [];
for (const lang of languages) {
  const copy = content(lang);
  for (const page of pageList(copy, manual(lang))) {
    // The root selects a language at runtime and previews in the fallback locale.
    if (lang === "en" && !page.path) {
      publicPages.unshift({lang, path:"/", ...pageHead(lang, page, copy.t, true)});
    }
    publicPages.push({lang, path:pagePath(lang, page.path), ...pageHead(lang, page, copy.t)});
  }
}

const escape = text => text.replaceAll("&", "&amp;").replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;").replaceAll('"', "&quot;");

function render(shell, {lang, title, canonical, alternates, meta}) {
  const head = [
    `<title>${escape(title)}</title>`,
    `<link rel="canonical" href="${escape(canonical)}">`,
    ...alternates.map(([code, href]) =>
      `<link rel="alternate" hreflang="${code}" href="${escape(href)}">`),
    ...Object.entries(meta).map(([key, value]) =>
      `<meta ${key.startsWith("og:") ? "property" : "name"}="${key}" content="${escape(value)}">`),
  ];
  return shell.replace("__LANG__", lang).replace("__DIR__", lang === "ar" ? "rtl" : "ltr")
    .replace("__PAGE_HEAD__", () => head.join("\n  "));
}

export async function writePages(stage, shell, id) {
  const seen = new Set();
  for (const page of publicPages) {
    const {path} = page;
    if (!/^\/(?:[A-Za-z0-9-]+\/)*$/.test(path) || seen.has(path)) throw Error("Invalid or duplicate page "+path);
    seen.add(path);
    await mkdir(stage+path, {recursive:true});
    await writeFile(stage+path+"index.html", render(shell, page));
  }
  const urls = publicPages.map(page => `  <url><loc>${escape(page.canonical)}</loc></url>`);
  await writeFile(stage+"/sitemap.xml", [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls, "</urlset>", "",
  ].join("\n"));
  await writeFile(stage+"/robots.txt", `User-agent: *\nAllow: /\n\nSitemap: ${origin}/sitemap.xml\n`);
  const notFound = await readFile("public/404.html", "utf8");
  const homes = languages.map(lang =>
    `<a lang="${lang}" dir="auto" href="${pagePath(lang, "")}">${escape(displayLanguages[lang])}</a>`);
  await writeFile(stage+"/404.html", notFound.replaceAll("__ASSET_ID__", id).replace("__LANGUAGES__", homes.join("\n    ")));
}
