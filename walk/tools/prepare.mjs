// Turn the locked source assets and the current product captures into render inputs.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFile, writeFile, mkdir, copyFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { productFor } from "../../tools/product.mjs";
import { localFont } from "../../fonts/prepare.mjs";
import { deskPanel, handset } from "../composition/optics.mjs";
import edit from "../composition/edit.json" with { type: "json" };
import text from "../locales/dialogue.json" with { type: "json" };
import timing from "../locales/timing.json" with { type: "json" };
import levels from "../locales/levels.json" with { type: "json" };
import manifest from "../assets/manifest.json" with { type: "json" };

const { checkBuild, checkProduct, commit, productRequire } = productFor("walk");
const sharp = productRequire("sharp");
const root = resolve(import.meta.dirname, "..");
const out = join(root, ".captures/render");
const asset = (path) => join(root, "assets", path);
const locales = Object.keys(text);
const plates = ["desk", "phone", "studio", "stream", "return"];
const takes = ["desk", "lane", "wide", "profile", "back"];
const boards = ["board0", "shelves", "board1", "board2", "board3", "board4", "board5"];
const mobile = ["contacts", "dial", "press", "live0", "live1", "live2", "live3"];
const screens = ["workspace", "chat", "proof", "report", ...boards, ...mobile];
const media = {
  ...edit,
  commit,
  plates,
  screens,
  meta: {},
  fonts: {},
  heading: {},
  captions: {},
  dialogue: { levels, botTurns: timing.pmSlots },
};
const sha = (bytes) => createHash("sha256").update(bytes).digest("hex");
checkProduct();
assert.equal(locales.length, 12);
const expected = [
  ...plates.map((p) => "plates/" + p + ".png"),
  ...takes.map((t) => "footage/" + t + ".mp4"),
  ...locales.map((l) => "audio/" + l + ".wav"),
];
assert.deepEqual(Object.keys(manifest.files).sort(), expected.sort());
for (const [name, entry] of Object.entries(manifest.files)) {
  const data = await readFile(asset(name));
  assert.equal(data.length, entry.bytes, name);
  assert.equal(sha(data), entry.sha256, name);
}

await mkdir(join(out, "files"), { recursive: true });
for (const lang of ["geist", "ko", "ja", "zh-Hans", "zh-Hant", "ar"]) {
  const { css, files, family } = await localFont(lang);
  for (const [file, data] of files) await writeFile(join(out, "files", file), data);
  await writeFile(join(out, lang + ".css"), css);
  media.fonts[lang] = family;
}
for (const name of plates) {
  await sharp(asset("plates/" + name + ".png"))
    .webp({ quality: 94 })
    .toFile(join(out, name + ".webp"));
}
for (const name of takes) {
  const dir = join(out, name);
  await mkdir(dir, { recursive: true });
  execFileSync(
    process.env.FFMPEG || "ffmpeg",
    [
      "-v",
      "error",
      "-nostdin",
      "-xerror",
      "-y",
      "-i",
      asset("footage/" + name + ".mp4"),
      "-map",
      "0:v:0",
      "-an",
      "-fps_mode",
      "passthrough",
      "-pix_fmt",
      "rgb24",
      "-start_number",
      "0",
      join(dir, "%03d.png"),
    ],
    { stdio: "inherit" },
  );
}

function stamp(ms) {
  return new Date(ms).toISOString().slice(11, 23);
}
async function captions(lang) {
  const { lines, heading, developer } = text[lang];
  const spans = lang === "en" ? timing.englishMs : timing.defaultMs;
  assert.equal(lines.length, 20);
  assert.equal(spans.length, lines.length);
  assert.equal(timing.slots.length, lines.length);
  assert.equal(levels[lang].length, 1185);
  assert(levels[lang].every((x) => Number.isInteger(x) && x >= 0 && x <= 255));
  media.heading[lang] = heading;
  const cues = [];
  media.captions[lang] = lines.map((line, i) => {
    const [a, b] = spans[i],
      slot = timing.slots[i];
    assert(
      line.trim() && a >= (spans[i - 1]?.[1] ?? 0) && b > a && b <= edit.duration * 1000,
      lang + " cue " + i,
    );
    const speaker = timing.pmSlots.includes(slot) ? "Caffold PM" : developer;
    cues.push(stamp(a) + " --> " + stamp(b) + "\n<v " + speaker + ">" + line + "</v>");
    return [a / 1000, b / 1000, line, slot];
  });
  await writeFile(join(out, lang + ".vtt"), "WEBVTT\n\n" + cues.join("\n\n") + "\n");
}

for (const lang of locales) {
  const src = (key) => join(root, ".captures/product", commit, lang, key);
  const to = (key) => join(out, lang + "-" + key + ".webp");
  const meta = JSON.parse(await readFile(src("take.json"), "utf8"));
  await captions(lang);
  assert.equal(meta.commit, commit);
  assert.equal(meta.locale, lang);
  checkBuild(meta.build);
  assert.equal(meta.board.length, 6);
  const [a, b, c, d, e] = meta.board;
  const step = d.cards[7].y - c.cards[7].y;
  assert.ok(step >= 0 && step < 35);
  for (const n of [8, 9, 10]) assert.equal(d.cards[n].y - c.cards[n].y, step);
  for (const i of [0, 1]) {
    assert.deepEqual(a.items[i], b.items[i]);
    assert.equal(d.items[i].h - c.items[i].h, step);
  }
  for (const n of [0, 1, 2, 3, 4, 27, 28, 29]) {
    const row = b.cards[n];
    assert.ok(b.items.some((r) => r.x === row.x && row.y >= r.y && row.y + row.h <= r.y + r.h));
  }
  assert.ok(e.spin.some((v) => v.n === 6) && !d.spin.some((v) => v.n === 6));
  const { x, y, width, height } = meta.start;
  assert.ok(x >= 0 && x + width <= 370 && y >= 0 && y + height <= 722);
  for (const key of boards) await copyFile(src(key + ".webp"), to(key));
  await copyFile(src("chat.webp"), to("workspace"));
  for (const key of ["chat", "report", "proof"]) await deskPanel(src(key + ".webp"), to(key), key !== "chat");
  for (const key of mobile) {
    await handset(
      src((key === "press" ? "dial" : key) + ".webp"),
      to(key),
      key.startsWith("live"),
      key === "press" && meta.start,
    );
  }
  media.meta[lang] = meta;
  console.log(lang, meta.build, "QA row offset", step);
}
await writeFile(join(out, "media.json"), JSON.stringify(media));
