import { copy as notes } from "./releases/v0.38.0.locale.js";
import { languages, type content, type Locale } from "./content.js";
import type { manual } from "./docs.js";
import { shareFile } from "./locales.js";
import { copy } from "./main.locale.js";
import { copy as pageCopy } from "./pages.locale.js";

export const origin = "https://caffold.dev";

export function pagePath(locale: Locale, path: string) {
  return "/" + locale + "/" + (path ? path + "/" : "");
}

// Keep whole translated headings when summarizing a long table of contents.
function topics(items: string[]) {
  let summary = "";
  for (const item of items) {
    const next = summary ? summary + " · " + item : item;
    if (summary && next.length > 160) break;
    summary = next;
  }
  return summary;
}

type Copy = ReturnType<typeof content>;
type Docs = ReturnType<typeof manual>;

// The static build and client-side navigation use the same descriptions.
export function pageList({ nav, cases, features, t }: Copy, docs: Docs) {
  const home = t(copy.heroHost) + " " + t(copy.heroDescription);
  function summary(path: string) {
    switch (path) {
      case "get-started": return t(copy.firstTaskIntro);
      case "features": return topics(features.map(f => f.name));
      case "use-cases": return topics(cases.map(c => c.title));
      case "docs": return topics(docs.map(d => d.title));
      case "changelog": return t(notes.summary).replaceAll("**", "");
      default: return home;
    }
  }
  return [
    ...Object.entries(nav).map(([path, label]) => ({
      path, title: path ? label : t(copy.heroDelegate) + " " + t(copy.heroDecide), description: summary(path),
    })),
    ...cases.map(c => ({ path: "use-cases/" + c.id, title: c.title, description: c.lead })),
    ...docs.map(d => ({
      path: "docs/" + d.id, title: d.title, description: topics(d.sections.map(s => s.title)),
    })),
  ];
}

export function pageHead(locale: Locale, page: ReturnType<typeof pageList>[number], t: Copy["t"], root = false) {
  const url = (lang: Locale) => origin + pagePath(lang, page.path);
  const canonical = root ? origin + "/" : url(locale);
  const title = page.title + " · Caffold";
  const { description } = page;
  const alt = t(pageCopy.shareImage);
  const shareImage = origin + "/assets/brand/" + shareFile(locale);
  const { language, region } = new Intl.Locale(locale).maximize();
  const alternates = languages.map(lang => [lang, url(lang)]);
  alternates.push(["x-default", page.path ? url("en") : origin + "/"]);
  const meta = {
    description,
    "og:type": "website",
    "og:site_name": "Caffold",
    "og:locale": language + "_" + region,
    "og:url": canonical,
    "og:title": title,
    "og:description": description,
    "og:image": shareImage,
    "og:image:type": "image/png",
    "og:image:width": "1200",
    "og:image:height": "630",
    "og:image:alt": alt,
    "twitter:card": "summary_large_image",
    "twitter:title": title,
    "twitter:description": description,
    "twitter:image": shareImage,
    "twitter:image:alt": alt,
  };
  return { title, canonical, alternates, meta };
}
