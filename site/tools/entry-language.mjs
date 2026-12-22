import assert from "node:assert/strict";
import { preferredDisplayLocale } from "../.build/app/locales.js";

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
        await page.evaluate(() => localStorage.setItem("site-language", "invalid"));
        await visit("/", "ja");
      }
    } finally {
      await page.close();
    }
  }
  console.log(browser.browserType().name(), "entry language, saved choice, explicit links and fallback OK");
}
