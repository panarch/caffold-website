// Projection stays on the original 1672×941 plate. Only the moving actor
// crosses its matte, using the desk and return plates as references.
const mask = document.createElement("canvas"),
  layer = document.createElement("canvas");
mask.width = layer.width = 780;
mask.height = layer.height = 1080;
const matte = mask.getContext("2d"),
  actor = layer.getContext("2d");
const pixels = matte.createImageData(mask.width, 1080);
for (let y = 0; y < 1080; y++) {
  const below = ease(((y * 480) / 1080 - 363) / 6);
  for (let x = 0; x < mask.width; x++) {
    const ref = (x * 848) / 1916;
    pixels.data[(y * mask.width + x) * 4 + 3] = Math.round(
      255 * Math.max(ease((194 - ref) / 5), below * ease((343 - ref) / 19)),
    );
  }
}
matte.putImageData(pixels, 0, 0);
let framePic = null,
  loaded = "";
function drawForeground(f, take) {
  if (f < take.start || f >= take.end) return;
  actor.globalCompositeOperation = "copy";
  actor.drawImage(framePic, 0, 0);
  actor.globalCompositeOperation = "destination-in";
  actor.drawImage(mask, 0, 0);
  ctx.drawImage(layer, 0, 3.375, 780, 1073.25, 0, 0, (1672 * 780) / 1916, 941);
}
function drawTake() {
  ctx.resetTransform();
  ctx.drawImage(framePic, 0, 1.125, 1916, 1077.75, 0, 0, width, height);
}
const takeList = ["desk", "lane", "wide", "profile", "return"].map((k) => media[k]);
const lang = media.lang;
const alphabet = media.captions[lang]
  .map((row) => row[2])
  .concat(media.heading[lang])
  .join("");
async function initFilm() {
  await Promise.all([
    preload(),
    ...["geist", lang]
      .filter((k) => media.fonts[k])
      .map((k) => document.fonts.load('600 54px "' + media.fonts[k] + '"', alphabet + " Caffold PM")),
  ]);
  await document.fonts.ready;
  const cues = media.captions[lang];
  const layouts = cues.map((_, i) => dialogueLayout(i, lang));
  const levels = media.dialogue.levels[lang];
  window.draw = async (f) => {
    const take = takeList.find((t) => t.start <= f && t.end > f);
    if (take) {
      const index = take.first + Math.round(((f - take.start) * 24 * take.speed) / 30);
      const path =
        (take.name === "return" ? "back" : take.name) + "/" + String(index).padStart(3, "0") + ".png";
      if (loaded !== path) {
        framePic?.close();
        const r = await fetch(path);
        if (!r.ok) throw Error(path);
        framePic = await createImageBitmap(await r.blob());
        loaded = path;
      }
    }
    drawFrame(f, lang);
    const index = cues.findIndex(([a, b]) => a <= f / 30 && f / 30 < b);
    if (index >= 0) drawDialogue(ctx, f, layouts, index);
  };
  return {
    min: Math.min(...layouts.map((a) => a.size)),
    bad: layouts.filter((a) => a.x - a.align * a.w < 25 || a.x + (1 - a.align) * a.w > 1895).map((a) => a.i),
    levels: levels.length,
  };
}
