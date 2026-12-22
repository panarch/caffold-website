import assert from "node:assert/strict";
import { preferredDisplayLocale } from "../.build/app/locales.js";
import { waitForFonts } from "./offline-fonts.mjs";

for (const [tag, expected] of Object.entries({
  "en-GB":"en", "ko-KR":"ko", "ja-JP":"ja", "es-MX":"es", "pt-BR":"pt",
  "fr-CA":"fr", "de-DE":"de", "it-IT":"it", "ru-RU":"ru", "ar-EG":"ar",
  "zh-CN":"zh-Hans", "zh-TW":"zh-Hant", "zh-HK":"zh-Hant", "zh-Hans-TW":"zh-Hans",
})) assert.equal(preferredDisplayLocale([tag]), expected, tag);
assert.equal(preferredDisplayLocale(["nl-NL", "ja-JP", "de-DE"]), "ja");
assert.equal(preferredDisplayLocale([]), "en");

export async function checkEntryLanguage(browser, base) {
  for (const [locale, expected] of [["ja-JP", "ja"], ["nl-NL", "en"], ["zh-TW", "zh-Hant"]]) {
    const page = await browser.newPage({locale});
    page.setDefaultTimeout(5000);
    const visit = async (path, lang, suffix = "") => {
      await page.goto(base + path);
      await page.locator("h1").first().waitFor();
      assert.equal(page.url(), base + "/" + lang + "/" + suffix, locale);
      assert.equal(await page.locator("html").getAttribute("lang"), lang);
      assert.equal(await page.locator("html").getAttribute("dir"), lang === "ar" ? "rtl" : "ltr");
    };
    try {
      await visit("/", expected);
      assert.equal(await page.evaluate(() => localStorage.getItem("site-language")), null);
      if (locale === "ja-JP") {
        await page.click(".preferences");
        await page.click('.language-grid a[lang="ar"]');
        await page.waitForURL(base + "/ar/");
        await visit("/ko/docs/board/#create", "ko", "docs/board/#create");
        await visit("/?from=test#anywhere", "ar", "?from=test#anywhere");
        const suffix = "?from=share&view=reader#subscribe";
        await visit("/ko/docs/subscriptions/index.html"+suffix, "ko", "docs/subscriptions/index.html"+suffix);
        await waitForFonts(page);
        await page.click(".preferences");
        // Scroll events can arrive behind the modal as the browser settles.
        await page.evaluate(() => window.scrollTo(0, 0));
        await page.click('.language-grid a[lang="ar"]');
        await page.waitForURL(base+"/ar/docs/subscriptions/"+suffix);
        await page.reload();
        await page.locator("#subscribe").waitFor();
        assert.equal(page.url(), base+"/ar/docs/subscriptions/"+suffix);
        assert.equal(await page.locator('link[rel="canonical"]').getAttribute("href"),
          "https://caffold.dev/ar/docs/subscriptions/");
        await page.evaluate(() => localStorage.setItem("site-language", "invalid"));
        await visit("/", "ja");
      }
    } finally {
      await page.close();
    }
  }
  console.log(browser.browserType().name(), "entry language, saved choice, explicit links and fallback OK");
}
