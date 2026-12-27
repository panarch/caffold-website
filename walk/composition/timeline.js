// One clock, nine cuts. Plate coordinates use a 1672 × 941 reference.
const shots = media.shots.map((f) => f / 30);
const width = 1920,
  height = 1080,
  canvas = document.querySelector("#film");
const ctx = canvas.getContext("2d", { alpha: false, willReadFrequently: true });
const game = nightLake(480),
  windowGame = nightLake(300);
const ease = (x) => ((x = Math.min(1, Math.max(0, x))), x * x * (3 - 2 * x));
const mix = (v, w, u) => v + (w - v) * u;
const stills = {};
async function preload() {
  const keys = media.plates.concat(media.screens.map((s) => media.lang + "-" + s));
  // Keep the review host's socket queue short, including on two simultaneous opens.
  async function next() {
    while (keys.length) {
      const k = keys.shift();
      for (let n = 0; n < 3; n++) {
        try {
          const response = await fetch(k + ".webp");
          if (!response.ok) throw Error(response.status);
          stills[k] = await createImageBitmap(await response.blob());
          break;
        } catch (e) {
          if (n === 2) throw Error("Loading " + k + ": " + e.message);
          await new Promise((r) => setTimeout(r, 200 * (n + 1)));
        }
      }
    }
  }
  await Promise.all([next(), next()]);
}
const shotAt = (t) => shots.findLastIndex((v) => v <= t);
function camera(x, y, z) {
  const h = ((1672 / z) * 9) / 16,
    w = 1672 / z;
  x = Math.max(w / 2, Math.min(1672 - w / 2, x));
  y = Math.max(h / 2, Math.min(941 - h / 2, y));
  ctx.setTransform(width / w, 0, 0, height / h, width / 2 - (x * width) / w, height / 2 - (y * height) / h);
}
function plane(corners, w, h, redraw) {
  const [x, y, x1, y1, x2, y2] = corners;
  ctx.save();
  ctx.transform((x1 - x) / w, (y1 - y) / w, (x2 - x) / h, (y2 - y) / h, x, y);
  ctx.beginPath();
  ctx.rect(0, 0, w, h);
  ctx.clip();
  redraw();
  ctx.restore();
}
function reflection(points, end, power = 1) {
  const [x, y, x1, y1, x2, y2, x3, y3] = points;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.lineTo(x3, y3);
  ctx.closePath();
  ctx.clip();
  ctx.globalAlpha = power;
  const g = ctx.createLinearGradient(x, y, x2, y2);
  g.addColorStop(0, end ? "#96b6ed13" : "#ffe9c712");
  g.addColorStop(0.36, end ? "#9bbef209" : "#fad09a08");
  g.addColorStop(0.8, "#15152312");
  g.addColorStop(1, "#131b300d");
  ctx.fillStyle = g;
  ctx.fill();
  ctx.restore();
}
function callTitle(t, lang) {
  const amount = ease((t - 4.86) / 0.46) * (1 - ease((t - 6.65) / 0.53));
  if (amount === 0) return;
  ctx.save();
  ctx.resetTransform();
  ctx.globalAlpha = amount;
  const g = ctx.createLinearGradient(0, 0, 826, 0);
  g.addColorStop(0, "rgba(12,11,14,.72)");
  g.addColorStop(0.68, "rgba(12,11,16,.40)");
  g.addColorStop(1, "rgba(12,11,16,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 830, 1080);
  ctx.translate(127, 454 + 12 * (1 - amount));
  ctx.font = "600 39px -apple-system,BlinkMacSystemFont,sans-serif";
  ctx.fillStyle = "#ffdfa0";
  ctx.fillText("Caffold", 2, -35);
  ctx.font = "700 85px -apple-system,BlinkMacSystemFont,sans-serif";
  ctx.fillStyle = "#fff8ed";
  ctx.letterSpacing = "-2px";

  const titles = media.heading[lang];
  let size = 85;
  do {
    setFont(ctx, lang, size--, 700);
  } while (Math.max(...titles.map((s) => ctx.measureText(s).width)) > 645);
  ctx.direction = lang === "ar" ? "rtl" : "ltr";
  ctx.textAlign = lang === "ar" ? "right" : "left";
  titles.forEach((s, i) => ctx.fillText(s, lang === "ar" ? 568 : 0, 73 + i * 101));
  ctx.restore();
}
function drawFrame(frame, lang) {
  const now = frame / 30,
    n = shotAt(now);
  // Local picture time preserves the board, fish, cast and return cues as a unit.
  const t = now - (n >= 5 ? media.lakeDelay : n === 4 ? media.boardDelay : 0);
  const s = (name) => stills[lang + "-" + name];
  ctx.globalAlpha = 1;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "medium";
  function photo(key) {
    ctx.drawImage(stills[key], 0, 0, 1672, 941);
  }
  if (n === 0 || n === 8) {
    const end = n === 8;
    const k = end ? 1 - ease((t - 42.98) / 1.2) : ease((t - 0.85) / 2);
    camera(
      mix(876, end ? (lang === "ar" ? 1026 : 1316) : 1171, k),
      mix(435, end ? 188 : 238, k),
      mix(1.07, end ? 3.15 : 2.08, k),
    );
    photo(end ? "return" : "desk");
    drawForeground(frame, end ? media.return : media.desk);
    plane(end ? [399, 80, 796, 77, 399, 687] : [399, 79, 796, 76, 399, 690], 480, 737, () => editor(t, end));
    ctx.drawImage(s(end ? "proof" : "chat"), 790, 68, 764, 628);
    if (end && t > 41.96) {
      ctx.globalAlpha = ease((t - 41.96) / 0.24);
      ctx.drawImage(s("report"), 790, 68, 764, 628);
      ctx.globalAlpha = 1;
    }
    reflection(
      end ? [399, 80, 1546, 72, 1546, 687, 399, 687] : [399, 79, 1547, 72, 1547, 692, 399, 690],
      end,
    );
    plane([1596, 70, 2700, 47, 1595, 694], 1424, 770, () => board(t, lang, end));
  } else if (n === 1) {
    // The phone, its apertures and screen share one camera, even during the tap.
    const f = ease((t - 6.05) / 1.99);
    camera(823, mix(449, 298, f), mix(1.02, 1.63, f));
    photo("phone");
    const tm = t - 6.38;
    const live = t < 5.54 ? "contacts" : tm < 0 ? "dial" : "live" + Math.min(3, Math.floor(tm));
    ctx.drawImage(s(live), 638, 32, 468, 826);
    if (tm < 0 && t > 5.89) {
      ctx.globalAlpha = Math.sin((Math.PI * (t - 5.89)) / 0.49);
      ctx.drawImage(s("press"), 638, 32, 468, 826);
      ctx.globalAlpha = 1;
    }
    reflection([746, 61, 1085, 77, 1006, 823, 658, 814], false, 0.44);
    callTitle(t, lang);
  } else if (n === 2 || n === 3) {
    drawTake();
  } else if (n === 4) {
    // Let the vacant chair register. Cross the room once and settle before QA starts.
    const k = ease((now - 16.55) / 5.03),
      go = ease((t - 19.65) / 2.66);
    camera(mix(834, 1203, k) + 77 * go, mix(471, 446, k) - 32 * go, 1.01 + 2.23 * k + 2.04 * go);
    photo("studio");
    plane([506, 329, 951, 329, 506, 573], 1380, 737, () => {
      editor(t, false);
      // The screen in the wide studio uses the same app at its native aspect.
      ctx.drawImage(s("workspace"), 480, 0, 900, 737);
    });
    reflection([506, 329, 951, 329, 951, 572, 506, 573], false);
    plane([968, 328, 1433, 326, 968, 575], 1424, 770, () => board(t, lang));
    reflection([968, 328, 1433, 326, 1433, 575, 968, 573], false);
  } else if (frame < media.profile.end) {
    drawTake();
  } else if (t < 30.8) {
    streamToLake(t);
  } else {
    const z = 1 + 0.09 * ease((t - 29.5) / 5.7) + 0.11 * ease((t - 35.2) / 3.6);
    ctx.resetTransform();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(game(t, true), -width * (z - 1) * 0.515, -height * (z - 1) * 0.57, width * z, height * z);
  }
  ctx.resetTransform();
}
