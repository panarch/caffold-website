// Tests use the locked local files even when jsDelivr is unreachable.
import { localFont, locales, url } from "../../fonts/prepare.mjs";
import lock from "../../fonts/fonts.lock.json" with {type:"json"};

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
  const sheets = new Map();
  for(const code of locales) {
    const {css, files} = await localFont(code);
    const prefix = "/fonts/"+code+"/";
    sheets.set(url(lock[code],"web"), prefix+"index.css");
    assets.set(prefix+"index.css", Buffer.from(css));
    for (const [name, data] of files) assets.set(prefix+"files/"+name, data);
  }
  return {
    assets,
    localize(body) {
      let html = body.toString("utf8");
      for (const [remote, local] of sheets) html = html.replace(remote, local);
      return Buffer.from(html);
    },
  };
}
