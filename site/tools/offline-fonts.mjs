// Tests use the locked local files even when jsDelivr is unreachable.
import { localFont, locales, url } from "../../fonts/prepare.mjs";
import lock from "../../fonts/fonts.lock.json" with {type:"json"};
import {readFile} from "node:fs/promises";

export async function waitForFonts(page) {
  // A pending regional sheet can leave fonts.ready describing only the fallback layout.
  await page.waitForFunction(() => !document.querySelector('link[data-font][media="print"]'));
  await page.evaluate(async () => {
    await new Promise(requestAnimationFrame);
    await document.fonts.ready;
  });
}

export async function offlineFonts() {
  const assets = new Map();
  let shell = await readFile(new URL("../dist/index.html", import.meta.url), "utf8");
  for(const code of locales) {
    const {css, files} = await localFont(code);
    const prefix = "/fonts/"+code+"/";
    shell = shell.replace(url(lock[code],"web"), prefix+"index.css");
    assets.set(prefix+"index.css", Buffer.from(css));
    for (const [name, data] of files) assets.set(prefix+"files/"+name, data);
  }
  assets.set("/index.html", Buffer.from(shell));
  return assets;
}
