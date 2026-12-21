// Preserve the application's Geist and Nerd Font. Supply only fallback glyphs
// inside the isolated browser, before layout and screenshot measurements.
import { locales, localFont } from "./prepare.mjs";
import lock from "./fonts.lock.json" with {type:"json"};

export async function captureFonts(locale) {
  if (!locales.includes(locale)) return async () => {};
  const {css, files, family} = await localFont(locale);
  return async page => {
    await page.route("**/assets/files/*.woff2", route => {
      const name = new URL(route.request().url()).pathname.split("/").pop();
      return files.has(name) ? route.fulfill({body:files.get(name), contentType:"font/woff2"}) : route.fallback();
    });
    await page.route("**/assets/styles.css*", async route => {
      const response = await route.fetch();
      const body = await response.text() + "\n" + css + `
        :root {
          --font-ui: "Caffold Geist Sans", "${family}", sans-serif !important;
          --font-code: "Caffold GeistMono Nerd Font", "${family}", monospace !important;
        }`;
      await route.fulfill({response,body});
    });
  };
}

export async function renderedFonts(page, locator, locale) {
  const client = await page.context().newCDPSession(page);
  try {
    await client.send("DOM.enable");
    await client.send("CSS.enable");
    // Playwright resolves through the application's open shadow roots.
    await locator.evaluate(el => { window.__fontProbe = el; });
    await client.send("DOM.getDocument", {depth:-1, pierce:true});
    const {result} = await client.send("Runtime.evaluate", {expression:"window.__fontProbe"});
    const {nodeId} = await client.send("DOM.requestNode", {objectId:result.objectId});
    const {fonts} = await client.send("CSS.getPlatformFontsForNode", {nodeId});
    const family = (lock[locale] ?? lock.geist).family.replace(" Variable", "");
    if (!fonts.some(f => f.familyName.startsWith(family)) || !fonts.every(f => f.isCustomFont)) {
      throw Error("Unexpected fonts for " + locale + ": " + JSON.stringify(fonts));
    }
    return fonts;
  } finally {
    await client.detach();
    await page.evaluate(() => { delete window.__fontProbe; });
  }
}
