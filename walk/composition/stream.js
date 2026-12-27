// The developer stops. A ripple breaks the light on an ordinary winter river.
// The glints settle onto the same pixels as the three reflections in Night Lake.
function streamToLake(t) {
  const time = t - 27.6,
    k = ease(time / 3.2),
    dissolve = ease((t - 29.86) / 0.94);
  camera(848 + 21 * k, 470 + 41 * k, 1.03 + 0.075 * k);
  ctx.drawImage(stills.stream, 0, 0, 1672, 941);
  ctx.resetTransform();
  const zoom = 1 + 0.09 * ease((t - 29.5) / 5.7);
  ctx.save();
  ctx.translate(-width * (zoom - 1) * 0.515, -height * (zoom - 1) * 0.57);
  ctx.scale(zoom, zoom);
  ctx.globalCompositeOperation = "screen";
  const { sin, cos } = Math;
  for (const [i, px] of [209, 294, 380].entries()) {
    const phase = i * 2.83;
    const x = 4 * (px + 0.5) + ((i - 1) * 21 + 6 * sin(phase + time * 2)) * (1 - k);
    const y = 4 * (184.5 + sin(t * 2 + i) * 0.65) + [13, -20, -6][i] * (1 - k);
    const strength =
      (0.83 + 0.15 * cos(phase + time * 4)) *
      (i === 0 ? 1 : 0.14 + 0.86 * ease((time - 0.15 - i * 0.31) / 1.2));
    ctx.save();
    ctx.translate(x, y);
    ctx.globalAlpha = strength;
    const haze = ctx.createRadialGradient(0, 0, 0, 0, 0, 114);
    haze.addColorStop(0, "#ffc0538a");
    haze.addColorStop(0.35, "#ffb54a39");
    haze.addColorStop(1, "#ee8c2d00");
    ctx.fillStyle = haze;
    ctx.fillRect(-114, -114, 228, 228);
    for (let j = -39; j <= 53; j++) {
      const p = j * 19.75 + phase,
        drift = sin(1.7 * time + p);
      const distance = j * 3.35 + 1.62 * drift;
      const size = Math.exp(-Math.abs(distance) / 58);
      const glint = 0.5 + 0.5 * sin(p * 8 + time * 3 + cos(time + p));
      const w = (1 + glint * glint * 39) * (0.26 + 0.74 * size);
      const offset = sin(p * 3.9 + time) * 18 + cos(p * 9) * 29 * (1 - size);
      ctx.globalAlpha = strength * size * (0.03 + 0.97 * glint * glint);
      ctx.fillStyle = glint > 0.84 ? "#fff3bd" : "#ffb653";
      ctx.fillRect(offset - w / 2, distance, w, 0.69 + glint * 2.18);
    }
    // A disturbance reaches the first glint before the other two catch the eye.
    if (i === 0) {
      ctx.lineWidth = 1.65;
      for (let m = 0; m < 4; m++) {
        const d = (time - 0.14 * m) / 2.1;
        if (d < 0 || d >= 1) continue;
        const r = 9 + 190 * (1 - (1 - d) ** 2);
        ctx.globalAlpha = 0.58 * (1 - d) ** 1.3;
        for (let j = 0; j < 7; j++) {
          const angle = j * 0.91 + 0.05 * sin(j + time * 2);
          ctx.beginPath();
          ctx.ellipse(-7, 2, r, 0.2 * r, -0.025, angle, angle + 0.32 + 0.19 * sin(j + 3 * d));
          ctx.strokeStyle = j % 3 ? "#f3d4a5" : "#d1e6f2";
          ctx.stroke();
        }
      }
    }
    ctx.restore();
  }
  ctx.restore();
  if (dissolve > 0) {
    ctx.save();
    ctx.globalAlpha = dissolve;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(
      game(t, true),
      -width * (zoom - 1) * 0.515,
      -height * (zoom - 1) * 0.57,
      width * zoom,
      height * zoom,
    );
    ctx.restore();
  }
}

// A submerged version of the sprite on the designer's monitor. Give the viewer
// a wake to follow, then leave the third light alone for the cast.
function nightFish(c, t, stars, water) {
  if (t < 31.96 || t > 35.15) return;
  const { sin, round } = Math;
  const [first, second] = stars;
  const approach = t < 33;
  const phase = approach ? t - 32 : t - 33;
  const p = approach ? phase : Math.min(1, phase);
  const x = approach ? first - 79 * (1 - p) : t < 34 ? mix(first, second, p) : second + 62 * (phase - 1);
  const depthAt = (q) => (q < 0 ? 26 * q * q : q < 1 ? 16 * sin(Math.PI * q) ** 2 : 39 * ease((q - 1) / 1.1));
  const depth = depthAt(t - 33);
  const slope = (depthAt(t - 33.12) - depthAt(t - 32.88)) / 12;
  const y = water + depth;
  const surface = ease(1 - depth / 20);
  const visibility = ease((t - 31.96) / 0.51) * (1 - ease((t - 34.14) / 0.67));
  const pixel = (x, y, w, h, color) => {
    c.fillStyle = color;
    c.fillRect(round(x), round(y), w, h);
  };
  c.save();
  const tail = sin(23 * t);
  // Work in the 480-pixel game grid. The nose is the contact point.
  const body = [
    "       t     ",
    "      tt     ",
    "w    ccccc   ",
    "wwbbttcccccc ",
    "wwwbbccccwkcc",
    "ww bcccccwww ",
    "w    wwwww   ",
    "       t     ",
  ];
  const palette = { b: "#29557c", c: "#65adc6", t: "#ffbd6d", w: "#ffefd2", k: "#09112a" };
  for (const [row, str] of body.entries()) {
    for (let col = 0; col < str.length; col++) {
      const ch = str[col];
      if (ch === " ") continue;
      const lag = (13 - col) / 13;
      const flex = lag * lag * (tail * 3 + 2 * sin(12 * t));
      const yy = y + 2 * (row - 4) + flex + lag * 9 * slope;
      c.globalAlpha = visibility * (1 - surface) * 0.65;
      pixel(x - lag * 26, yy, 2, 2, "#0c1739");
      c.globalAlpha = visibility * surface;
      pixel(x - lag * 26, yy, 2, 2, palette[ch]);
    }
  }
  for (let i = 0; i < 10; i++) {
    c.globalAlpha = visibility * (0.19 + 0.22 * surface);
    pixel(
      x - 20 - i * 3,
      y - 2 + (i % 2 ? 1 : -1) * (3 + i * 0.7) + sin(i + t * 12),
      2 + (i % 4),
      1,
      "#a6e5ff",
    );
  }
  for (let i = 0; i < 2; i++) {
    const d = (t - 33 - i) / 0.46;
    if (d < 0 || d >= 1) continue;
    c.globalAlpha = 1 - d * d;
    for (let j = -3; j <= 3; j++) {
      const h = 5 + 10 * Math.abs(Math.cos(j * 7.9 + i));
      pixel(
        stars[i] + j * 7 * d,
        water - 4 * h * d * (1 - d),
        2,
        j % 2 ? 1 : 2,
        j % 2 ? "#badaff" : "#ffe7a2",
      );
    }
  }
  c.restore();
}
