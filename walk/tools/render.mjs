// Local, deterministic frame server. No calls to product or generation services.
import { productFor } from "../../tools/product.mjs";
import { readFile, writeFile, mkdir, rename, access } from "node:fs/promises";
import { createServer } from "node:http";
import { join, resolve, extname } from "node:path";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { createReadStream } from "node:fs";
const { productRequire, commit } = productFor("walk");
const root = resolve(import.meta.dirname, "..");
const out = join(root, ".captures/render"),
  dest = join(root, ".captures/encoded");
const { chromium } = productRequire("playwright");
const media = JSON.parse(await readFile(join(out, "media.json"), "utf8"));
if (media.commit !== commit) throw Error("Prepare frames for the locked Caffold revision first");
const smoke = process.argv.includes("--smoke");
const locales = process.argv.slice(2).filter((k) => k !== "--smoke");
if (!locales.length) locales.push(...Object.keys(media.captions));
if (new Set(locales).size !== locales.length || locales.some((l) => !Object.hasOwn(media.meta, l)))
  throw Error("Expected distinct Walk locales");
const jobs = Number(process.env.JOBS || 3);
if (!Number.isInteger(jobs) || jobs < 1 || jobs > 12) throw Error("JOBS must be between 1 and 12");

// The layers share one canvas with a fresh lexical scope for each language.
const layers = ["lake", "editor", "timeline", "dialogue", "stream", "voice", "picture", "board"];
const bundle = (
  await Promise.all(layers.map((f) => readFile(join(root, "composition", f + ".js"), "utf8")))
).join("\n");
await mkdir(dest, { recursive: true });
const server = createServer((req, res) => {
  const file = req.url.slice(1);
  if (!/^[\w.-]+(\/[\w.-]+)?$/.test(file) || file.includes("..")) return res.writeHead(403).end();
  if (file === "film")
    return res
      .writeHead(200, { "Content-Type": "text/html" })
      .end("<meta charset=utf-8><canvas width=1920 height=1080 id=film></canvas>");
  const mime = { ".css": "text/css", ".woff2": "font/woff2", ".png": "image/png", ".webp": "image/webp" }[
    extname(file)
  ];
  if (!mime) return res.writeHead(404).end();
  res.setHeader("Content-Type", mime);
  createReadStream(join(out, file))
    .on("error", () => res.writeHead(404).end())
    .pipe(res);
});
server.listen(0, "127.0.0.1");
await once(server, "listening");
const browser = await chromium.launch({
  args: ["--disable-background-timer-throttling", "--disable-renderer-backgrounding"],
});
async function run(lang) {
  const t = Date.now();
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  page.on("pageerror", (e) => console.error(lang, e.message));
  await page.goto("http://127.0.0.1:" + server.address().port + "/film");
  for (const k of ["geist", lang]) if (media.fonts[k]) await page.addStyleTag({ url: k + ".css" });
  const info = await page.evaluate(
    async ({ lang, media, bundle }) => {
      return await Function("media", bundle + "\nreturn initFilm()")({ ...media, lang });
    },
    { lang, media, bundle },
  );
  console.log(lang, info);
  if (info.levels !== 1185 || info.bad.length) throw Error("Invalid layout " + lang);
  const wav = join(root, "assets/audio", lang + ".wav");
  const file = "the-third-star-" + lang + ".mp4";
  const temp = join(out, file);
  const stills = [
    0, 109, 161, 177, 184, 191, 192, 243, 333, 437, 557, 600, 601, 618, 621, 642, 651, 665, 717, 760, 761,
    766, 771, 778, 800, 812, 816, 899, 989, 1124, 1221, 1359, 1360, 1380, 1399, 1465,
  ];
  let proc, done;
  if (!smoke) {
    await access(wav);
    proc = spawn(
      process.env.FFMPEG || "ffmpeg",
      [
        "-v",
        "error",
        "-xerror",
        "-nostdin",
        "-y",
        "-threads",
        "2",
        "-f",
        "image2pipe",
        "-framerate",
        "30",
        "-vcodec",
        "mjpeg",
        "-i",
        "pipe:0",
        "-i",
        wav,
        "-map",
        "0:v:0",
        "-map",
        "1:a:0",
        "-vf",
        "scale=in_range=pc:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p",
        "-c:v",
        "libx264",
        "-preset",
        "veryfast",
        "-threads",
        "3",
        "-crf",
        "16",
        "-g",
        "60",
        "-color_range",
        "tv",
        "-colorspace",
        "bt709",
        "-color_primaries",
        "bt709",
        "-color_trc",
        "bt709",
        "-c:a",
        "aac",
        "-b:a",
        "224k",
        "-ar",
        "48000",
        "-movflags",
        "+faststart",
        temp,
      ],
      { stdio: ["pipe", "ignore", "inherit"] },
    );
    done = once(proc, "exit");
  }
  try {
    for (const f of smoke ? stills : Array.from({ length: media.duration * 30 }, (_, i) => i)) {
      const jpeg = await page.evaluate(async (f) => {
        await window.draw(f);
        return document.getElementById("film").toDataURL("image/jpeg", 0.983).split(",")[1];
      }, f);
      const data = Buffer.from(jpeg, "base64");
      if (stills.includes(f)) await writeFile(join(out, lang + "-" + f + ".jpg"), data);
      if (proc && !proc.stdin.write(data)) await once(proc.stdin, "drain");
    }
    if (proc) {
      proc.stdin.end();
      const [code] = await done;
      if (code !== 0) throw Error("Encode failed " + lang);
      await rename(temp, join(dest, file));
    }
  } finally {
    if (proc && !proc.stdin.writableEnded) proc.kill();
    await page.close();
  }
  console.log(lang, "done", ((Date.now() - t) / 1000).toFixed(2));
}
try {
  await Promise.all(
    Array.from({ length: jobs }, async () => {
      while (locales.length) await run(locales.shift());
    }),
  );
} finally {
  server.close();
  await browser.close();
}
