// Pre-project the glass inserts in photographic coordinates. The camera can
// move freely afterwards without introducing a new resampling seam per frame.
import { productFor } from "../../tools/product.mjs";
const { productRequire } = productFor("walk");
const sharp = productRequire("sharp");
const scale = 2;
// Map the unit square to the measured TL, TR, BR, BL corners.
function inverse([x, y, X, Y, P, Q, S, T]) {
  const dx = X - P,
    dy = Y - Q,
    ex = S - P,
    ey = T - Q,
    u = x - X + P - S,
    v = y - Y + Q - T;
  const g = (u * ey - v * ex) / (dx * ey - dy * ex),
    h = (dx * v - dy * u) / (dx * ey - dy * ex);
  const a = X - x + g * X,
    b = S - x + h * S,
    d = Y - y + g * Y,
    e = T - y + h * T;
  return [
    e - y * h,
    x * h - b,
    b * y - x * e,
    y * g - d,
    a - x * g,
    x * d - a * y,
    d * h - e * g,
    b * g - a * h,
    a * e - b * d,
  ];
}
async function project(input, path, corners, bounds, radius = 0) {
  const {
    data,
    info: { width: w, height: h },
  } = await input.removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const [x0, y0, W, H] = bounds,
    width = W * scale,
    height = H * scale;
  const rgba = Buffer.alloc(width * height * 4);
  const [A, B, C, D, E, F, G, H1, I] = inverse(corners);
  for (let j = 0; j < height; j++) {
    const y = y0 + (j + 0.5) / scale;
    for (let i = 0; i < width; i++) {
      const x = x0 + (i + 0.5) / scale,
        z = G * x + H1 * y + I;
      const a = (A * x + B * y + C) / z,
        b = (D * x + E * y + F) / z;
      if (a < 0 || a > 1 || b < 0 || b > 1) continue;
      let alpha = 255;
      if (radius) {
        const vx = radius - Math.min(a, 1 - a) * w,
          vy = radius - Math.min(b, 1 - b) * h;
        if (vx > 0 && vy > 0) alpha = 255 * Math.max(0, Math.min(1, radius + 0.5 - Math.hypot(vx, vy)));
      }
      const sx = Math.min(w - 1.001, Math.max(0, a * w - 0.5)),
        sy = Math.min(h - 1.001, Math.max(0, b * h - 0.5));
      const ix = Math.floor(sx),
        iy = Math.floor(sy),
        tx = sx - ix,
        ty = sy - iy,
        o = 4 * (j * width + i);
      for (let k = 0; k < 3; k++) {
        const p = 3 * (iy * w + ix) + k,
          q = p + 3 * w;
        const c =
          (data[p] * (1 - tx) + data[p + 3] * tx) * (1 - ty) + (data[q] * (1 - tx) + data[q + 3] * tx) * ty;
        rgba[o + k] = Math.round(c * 0.969 + (radius ? 5 : 3) * (1 - b) + 1);
      }
      rgba[o + 3] = Math.round(alpha);
    }
  }
  await sharp(rgba, { raw: { width, height, channels: 4 } })
    .webp({ quality: 96, alphaQuality: 100 })
    .toFile(path);
}
const phone = [735, 39, 1100, 58, 1018, 850, 641, 825];
const glass = [638, 32, 468, 826];
export async function handset(file, out, status, button) {
  const face =
    Buffer.from(`<svg width="740" height="1568" viewBox="0 0 370 784" xmlns="http://www.w3.org/2000/svg">
 <text x="39" y="28" fill="#f5f5f6" font-family="Helvetica Neue,Arial,sans-serif" font-size="14" font-weight="600">16:15</text>
 <rect x="144" y="9" width="82" height="23" rx="12" fill="#040508"/>
 <circle cx="211" cy="20" r="4.5" fill="#141725"/><circle cx="210.5" cy="19.5" r="2" fill="#20293d"/>
 <path stroke="#eee" stroke-width="2.7" d="M269 27v-4m4 4v-6m4 6v-9m4 9V16"/>
 <path stroke="#eee" stroke-width="2.3" d="M286 19Q293 13 300 19M288.5 22Q293 18 297.5 22M291 25Q293 23 295 25" fill="none"/>
 <rect x="305" y="16" width="21" height="11" rx="3" stroke="#ddd" fill="none"/>
 <path d="M328 20v4" stroke="#ccc" stroke-width="1.5"/><rect x="306.7" y="17.6" width="15" height="7.7" rx="1.5" fill="#eee"/>
 </svg>`);
  const layers = [
    { input: file, top: 84, left: 0 },
    { input: face, top: 0, left: 0 },
  ];
  if (button)
    layers.push({
      input: Buffer.from(
        `<svg width="740" height="1568" viewBox="0 0 370 784" xmlns="http://www.w3.org/2000/svg"><rect x="${button.x}" y="${button.y + 42}" width="${button.width}" height="${button.height}" fill="#bcffe6" fill-opacity=".31" rx="8"/></svg>`,
      ),
      top: 0,
      left: 0,
    });
  const input = await sharp({
    create: { width: 740, height: 1568, channels: 3, background: status ? "#18332a" : "#191919" },
  })
    .composite(layers)
    .png()
    .toBuffer();
  await project(sharp(input), out, phone, glass, 96);
}
export async function deskPanel(file, out, end) {
  // 900/1380 of the display belongs to Caffold, adjacent to the pixel editor.
  const corners = end ? [795, 78, 1546, 72, 1546, 687, 795, 687] : [795, 77, 1547, 72, 1547, 692, 795, 690];
  await project(sharp(file), out, corners, [790, 68, 764, 628]);
}
