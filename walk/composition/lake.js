// Original pixel scene. The desktop and the imagined game share one renderer.
function nightLake(W) {
  const H = 270,
    shore = 117;
  const canvas = Object.assign(document.createElement("canvas"), { width: W, height: H });
  const c = canvas.getContext("2d", { alpha: false, willReadFrequently: true });
  let seed = 17007;
  const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const { round: R, sin: S, cos: C } = Math;
  const a = (v) => Math.min(1, Math.max(0, v)),
    ease = (q) => a(q) ** 2 * (3 - 2 * a(q));
  const rect = (x, y, w, h, col) => {
    c.fillStyle = col;
    c.fillRect(R(x), R(y), R(w), R(h));
  };
  function line(x, y, u, v, col) {
    const len = Math.max(1, Math.ceil(Math.hypot(u - x, v - y)));
    for (let i = 0; i <= len; i++) rect(x + ((u - x) * i) / len, y + ((v - y) * i) / len, 1, 1, col);
  }
  function glow(x, y, r, col) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, col);
    g.addColorStop(1, "transparent");
    rect(x - r, y - r, r * 2, r * 2, g);
  }
  const ramp = c.createLinearGradient(0, 0, 0, shore);
  for (const [k, h] of [
    [0, "#0b1234"],
    [0.4, "#202e63"],
    [0.85, "#515995"],
    [1, "#dc9091"],
  ])
    ramp.addColorStop(k, h);
  rect(0, 0, W, H, ramp);
  for (let i = 0; i < 3200; i++) rect(rand() * W, rand() * 110, 1 + rand() * 4, 1, "#afabff0a");
  for (let n = 0; n < 25; n++) {
    const x = rand() * W,
      y = 42 + rand() * 53;
    for (let i = 0; i < 17; i++) rect(x + (rand() - 0.5) * 65, y + rand() * 5, rand() * 30, 1, "#aa8fdf12");
  }
  for (let n = 0; n < W * 0.51; n++)
    rect(rand() * W, rand() * 91, 1, 1, ["#9bb3efaa", "#cfcafe88", "#ffffff58", "#d9ddff"][n % 4]);
  function pine(x, y, h, col) {
    rect(x, y - h, 1, h, col);
    for (let i = 1; i < h; i++) {
      const u = i * (0.1 + rand() * 0.12);
      rect(x - u, y - h + i, 2 * u, 1, col);
    }
  }
  for (let layer = 0; layer < 4; layer++) {
    const col = ["#303c74", "#212f60", "#17234e", "#0e183c"][layer];
    let noise = 0;
    for (let x = 0; x < W; x++) {
      noise = noise * 0.93 + (rand() - 0.5) * 1.6;
      const h = R(
        67 +
          layer * 15 +
          noise +
          (15 - layer * 1.3) * C((x / W) * 10 + layer * 1.6) +
          5 * S(x / 15 + layer * 12),
      );
      rect(x, h, 1, shore - h, col);
      if (layer > 0 && rand() < 0.36) pine(x, h + 3, 2 + rand() * layer * 4, col);
    }
  }
  rect(0, 110, W, 9, "#101937");
  const windows = [];
  for (let j = 0; j < 16; j++) {
    const x = R((0.55 + rand() * 0.48) * W),
      y = R(96 + rand() * 14),
      w = 7 + R(rand() * 11);
    rect(x, y, w, shore - y, "#111935");
    for (let k = 0; k < 5; k++) rect(x - 2 + k, y - k, w + 4 - 2 * k, 1, "#0a1330");
    for (let u = 2; u < w - 2; u += 5)
      if (rand() < 0.62) {
        const color = rand() < 0.58 ? "#ffc37d" : "#f39662";
        rect(x + u, y + 2, 2, 3, color);
        glow(x + u + 1, y + 3, 6, "#eb8f4a6b");
        windows.push([x + u, y]);
      }
  }
  for (let x = 0; x < W * 0.34; x += 3) pine(x, 114, (1 - x / (W * 0.37)) * (rand() * 39 + 32), "#0a1330");
  rect(0, 114, W, 3, "#090e26");
  const water = c.createLinearGradient(0, shore, 0, H);
  water.addColorStop(0, "#132651");
  water.addColorStop(0.52, "#203061");
  water.addColorStop(1, "#0c1739");
  rect(0, shore, W, H - shore, water);
  c.globalAlpha = 0.54;
  for (let y = shore; y < 190; y++)
    c.drawImage(canvas, 0, shore - 1 - (y - shore), W, 1, R((rand() - 0.5) * (y - shore) * 0.18), y, W, 1);
  c.globalAlpha = 1;
  for (let i = 0; i < 1100; i++)
    rect(rand() * W, shore + rand() * (H - shore), 2 + rand() * 13, 1, i % 3 ? "#8295fa0b" : "#0e163127");
  const waves = Array.from({ length: 360 }, () => [
    rand() * W,
    shore + rand() * (H - shore),
    rand() * 8,
    rand() * 6,
  ]);
  const sx = [0.435, 0.613, 0.791].map((q) => R(W * q)),
    sy = 184;
  const head = R(W * 0.177),
    deck = head + 26;
  function sparkle(x, y, r, core = "#fffbd5", rim = "#ffcf64") {
    rect(x - r, y, 2 * r + 1, 1, rim);
    rect(x, y - r, 1, 2 * r + 1, rim);
    rect(x - 1, y - 1, 3, 3, core);
    if (r >= 5) {
      rect(x - 2, y, 5, 1, core);
      rect(x, y - 2, 1, 5, core);
    }
  }
  function ripple(x, y, t, scale = 1) {
    for (const delay of [0, 0.29]) {
      const d = t - delay;
      if (d <= 0 || d > 2.1) continue;
      const radius = scale * (4 + 25 * (1 - Math.exp(-1.38 * d)));
      c.globalAlpha = (1 - d / 2.1) ** 1.3;
      for (let p = 0; p < 6.283; p += 0.031)
        if (S(8 * p + t * 1.8) > 0.04 || S(p) > 0.77)
          rect(x + C(p) * radius, y + S(p) * radius * 0.22, 2, 1, d < 0.22 ? "#fff3bc" : "#9abcdc");
    }
    c.globalAlpha = 1;
  }
  function branch(x, y, len, ang, depth) {
    const u = x + C(ang) * len,
      v = y + S(ang) * len;
    for (let k = 0; k <= depth; k++) line(x, y + k, u, v + k * 0.7, "#080f23");
    if (depth === 0) {
      for (let i = 0; i < 12; i++)
        rect(u + rand() * 15 - 8, v + rand() * 12 - 6, 1 + rand() * 5, 2 + rand() * 4, "#0a122b");
    } else
      for (const rot of [-0.37, 0.36])
        branch(u, v, len * (0.5 + rand() * 0.28), ang + rot + rand() * 0.4 - 0.2, depth - 1);
  }
  branch(-8, 4, 42, -0.05, 4);
  branch(-8, 12, 32, 0.67, 4);
  // Hand-placed 1px character sprite with the rod animated separately.
  const sprite = [
    "      ccccccc      ",
    "     coooooooc     ",
    "    cooggggggoc    ",
    "    coooooooooo    ",
    "    cbbbbbbbbbb    ",
    "  cgggggggggggggc  ",
    " ccccccccccccccccc ",
    "    kkkkkkksssss   ",
    "   kkkkkckssssks   ",
    "   kkkksssosssks   ",
    "    kkkkkoossssss  ",
    "    kkkkoossssss   ",
    "     kkbbboosss    ",
    "    bbbwwwwbbb     ",
    "   bgggooobbbb     ",
    "  bbbbbbbbbbbbl    ",
    " bbbbdlllllllbl    ",
    " bbdllllldlldbl    ",
    " bbdllllldlllbl    ",
    " bbddlllldlllld    ",
    " bbddlllldllllbb   ",
    " bbddllllddllllllls",
    " bddllllddddddlllss",
    " bddlllddddbbbbbbbb",
    " bdddddddbbbbbeeeee",
    " bbbbbbbbbbbbbdddde",
    " bbbbbbbbbbbbbbbdde",
    "              bbbee",
    "              bbbee",
    "              bbbee",
    "              kkkkk",
    "              kkkkkkk",
  ];
  const pal = {
    c: "#784136",
    g: "#ffdf87",
    o: "#d99451",
    k: "#120f21",
    b: "#12162e",
    w: "#ef8f45",
    s: "#ffc494",
    l: "#596591",
    d: "#333957",
    e: "#645565",
  };
  function fisherman(t, play) {
    for (let n = 0; n < 3; n++) {
      const x = deck - 13 - n * 39;
      rect(x, 161, 8, 43, "#121129");
      rect(x + 1, 164, 2, 36, "#865541");
      rect(x + 4, 166, 2, 35, "#382239");
      rect(x - 1, 160, 10, 3, "#ffc37b");
      for (let k = 0; k < 6; k++) rect(x + S(t + 2 * k) * 2, 205 + 2 * k, 8, 1, "#13152b");
      rect(x - 6, 202, 22, 1, "#5165a4");
    }
    rect(0, 169, deck, 10, "#0c1026");
    rect(0, 166, deck, 4, "#8d503b");
    for (let k = 0; k < deck; k += 11) {
      rect(k, 165, 10, 2, "#dc9161");
      rect(k, 168, 8, 1, "#b17150");
    }
    const sx = head - 10,
      sy = 138;
    for (let y = 0; y < sprite.length; y++)
      for (let x = 0; x < sprite[y].length; x++) {
        const h = pal[sprite[y][x]];
        if (h) rect(x + sx, sy + y + (y < 14 && S(t * 1.7) > 0.74 ? 1 : 0), 1, 1, h);
      }
    const hand = head + 9;
    const angle =
      -0.79 +
      (play
        ? -1.33 * ease((t - 37.29) / 0.55) + 1.83 * ease((t - 37.84) / 0.28) - 0.28 * ease((t - 38.12) / 0.46)
        : 0) +
      0.018 * S(2 * t);
    let px = hand,
      py = 160;
    for (let i = 1; i <= 45; i++) {
      const dir = angle + 0.6 * (i / 45) ** 2;
      const x = px + C(dir),
        y = py + S(dir);
      line(px, py, x, y, i < 8 ? "#d88c58" : "#efbe79");
      px = x;
      py = y;
    }
    return [px, py];
  }
  // Start every seek and playback frame from the same opaque pixels.
  const background = c.getImageData(0, 0, W, H);
  return function draw(t, play) {
    c.putImageData(background, 0, 0);
    for (const [x, y, w, p] of waves) {
      c.globalAlpha = 0.12 + 0.11 * C(p + t * 2);
      rect(x + S(p + t) * 4, y, 1 + w * (y - 84) * 0.013, 1, "#97baf3");
    }
    c.globalAlpha = 1;
    for (const [x, y] of windows) {
      for (let i = 0; i < 7; i++) {
        c.globalAlpha = 0.18 + 0.16 * S(i + 2 * t + x);
        rect(x + S(t * 2 + i) * 3, 2 * shore - y + 2 * i, 2 + i / 2, 1, "#efac68");
      }
    }
    c.globalAlpha = 1;
    if (play && typeof nightFish === "function") nightFish(c, t, sx, sy);
    for (const [i, x] of sx.entries()) {
      const y = 50;
      glow(x, y, 12, "#ffca6855");
      sparkle(x, y, 3);
      const d = play ? t - [33, 34, 99][i] : -99;
      if (d < 0.2) {
        const fade = 1 - ease(d / 0.2);
        c.globalAlpha = fade;
        glow(x, sy, 24 + 2 * S(t * 3 + i), "#ffc74878");
        glow(x, sy, 10, "#ffab21bc");
        sparkle(x, sy + S(t * 2 + i) * 0.65, d > 0 ? 8 : 5);
        for (let q = 1; q < 18; q++) {
          const n = 1 + Math.abs(C(q * 2 + t)) * (14 - q * 0.68);
          c.globalAlpha = fade * Math.max(0, (1 - q / 18) * (0.72 + 0.28 * S(q + t * 2)));
          rect(x - n + S(t + q * 2) * 2, sy + 2 * q, n * 2, 1, q % 3 ? "#ffbd4d" : "#fff19b");
        }
        c.globalAlpha = 1;
      }
      if (d >= 0) ripple(x, sy, d);
    }
    const [rx, ry] = fisherman(t, play);
    const u = play ? ease((t - 37.96) / 0.92) : 0;
    const impact = t - 38.88;
    const x = rx + (sx[2] - rx) * u + S(t * 3) * 2 * (1 - u);
    const y =
      (ry + 13) * (1 - u) +
      sy * u -
      99 * 4 * u * (1 - u) +
      (play && impact >= 0 ? S(impact * 18) * 4 * Math.exp(-3 * impact) : 0);
    for (let j = 0; j <= 300; j++) {
      const q = j / 300;
      rect(rx + (x - rx) * q, ry + (y - ry) * q + q * (1 - q) * u * (18 - 95 * (1 - u)), 1, 1, "#d8d6edaa");
    }
    if (play && impact >= 0) {
      ripple(x, sy, impact, 1.2);
      if (impact < 0.55)
        for (let i = 0; i < 9; i++) {
          const k = impact / 0.55;
          rect(x + (i - 4) * 6 * k, sy - 4 * k * (1 - k) * (8 + 16 * Math.abs(S(i))), 2, 2, "#ecf5ff");
        }
    }
    rect(x - 1, y - 6, 3, 6, "#eef2ff");
    rect(x - 1, y - 7, 3, 4, "#ff5236");
    rect(x, y - 10, 1, 3, "#ff9460");
    return canvas;
  };
}
