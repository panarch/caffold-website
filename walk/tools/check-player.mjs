// Exercise the same HTML and assets a reviewer receives over loopback.
import assert from "node:assert/strict";
import { createReadStream } from "node:fs";
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { once } from "node:events";
import { resolve, extname } from "node:path";
import { productFor } from "../../tools/product.mjs";

const { productRequire } = productFor("walk");
const dir = resolve(import.meta.dirname, "../preview");
const rows = JSON.parse(await readFile(resolve(dir, "mp4.json"), "utf8"));
assert.equal(rows.length, 12);
const allowed = new Set(["index.html", "mp4.json", ...rows.flatMap((r) => [r.file, r.vtt])]);
const mime = {
  ".html": "text/html; charset=UTF-8",
  ".mp4": "video/mp4",
  ".vtt": "text/vtt",
  ".json": "application/json",
};
const server = createServer((req, res) => {
  const name = new URL(req.url, "http://127.0.0.1").pathname.slice(1) || "index.html";
  if (!allowed.has(name)) return res.writeHead(404).end();
  res.setHeader("Content-Type", mime[extname(name)]);
  createReadStream(resolve(dir, name))
    .on("error", () => res.writeHead(404).end())
    .pipe(res);
});
const { chromium } = productRequire("playwright");
const browser = await chromium.launch({ channel: "chrome", args: ["--mute-audio"] });
try {
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const base = "http://127.0.0.1:" + server.address().port;
  for (const width of [1440, 390]) {
    const mobile = width === 390;
    const page = await browser.newPage({
      viewport: { width, height: mobile ? 844 : 940 },
      isMobile: mobile,
      hasTouch: mobile,
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(base + "/?lang=ko&t=20.6");
    await page.waitForFunction(
      () => film.readyState >= 3 && !film.seeking && Math.abs(film.currentTime - 20.6) < 0.05,
    );
    for (const row of rows) {
      if ((await page.inputValue("#lang")) !== row.locale) await page.selectOption("#lang", row.locale);
      await page.waitForFunction(
        (r) =>
          film.readyState >= 3 &&
          !film.seeking &&
          film.lang === r.locale &&
          film.videoWidth === r.width &&
          film.videoHeight === r.height &&
          film.duration === r.seconds &&
          Math.abs(film.currentTime - 20.6) < 0.05,
        row,
      );
      assert.equal(await page.locator("#mp4").getAttribute("download"), row.file);
      assert.equal(await page.locator("#vtt").getAttribute("download"), row.vtt);
      assert(await page.evaluate(() => document.body.scrollWidth <= innerWidth), row.locale);
    }
    await page.evaluate(() => film.play());
    await page.waitForFunction(() => film.currentTime > 20.85);
    await page.evaluate(() => film.pause());
    for (const t of [4.7, 15.5, 22.6, 29, 39, 44.5, 0]) {
      await page.locator('[data-t="' + t + '"]').click();
      await page.waitForFunction(
        (t) => film.paused && !film.seeking && Math.abs(film.currentTime - t) < 0.05,
        t,
      );
    }
    await page.click("#loop");
    await page.evaluate(async () => {
      film.currentTime = 48.6;
      await film.play();
    });
    await page.waitForFunction(() => film.currentTime < 1 && !film.paused && film.loop);
    assert.deepEqual(errors, []);
    console.log(width, "passed all languages, time retention, playback, pause, chapter seeks and loop");
    await page.close();
  }
} finally {
  server.close();
  await browser.close();
}
