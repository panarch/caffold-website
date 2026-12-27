// All marks live in picture space. A cue has one anchor even across a camera cut.
// x, y (fraction of the film), horizontal alignment, and maximum width.
const placement = [
  [0.055, 0.398, 0, 0.322], // Phone. Keep the call and the camera clear.
  [0.055, 0.445, 0, 0.315],
  [0.362, 0.368, 1, 0.24], // Lane
  [0.057, 0.475, 0, 0.335],
  [0.36, 0.257, 0, 0.59], // Cross the street into the empty studio
  [0.905, 0.788, 1, 0.634], // One report, two phrases
  [0.905, 0.788, 1, 0.634],
  [0.085, 0.795, 0, 0.626], // Leave the new QA card visible on the right.
  [0.085, 0.795, 0, 0.626],
  [0.9, 0.8, 1, 0.4],
  [0.606, 0.421, 0, 0.352], // Clear of the developer's face
  [0.635, 0.327, 0.5, 0.57],
  [0.515, 0.327, 0.5, 0.634],
  [0.598, 0.32, 0.5, 0.594], // Between sky and water, clear of the cast
  [0.095, 0.817, 0, 0.631], // Hold through the cut to chat.
  [0.362, 0.368, 1, 0.31],
  [0.606, 0.421, 0, 0.352],
];
const breaks = {
  ko: {
    0: "그것도",
    3: "던져요?",
    4: "어떻게",
    6: "것도",
    7: "테스트도",
    10: "먹으면",
    12: "별을",
    14: "기획",
    16: "기획",
  },
  en: {
    0: "Let’s",
    3: "do I",
    4: "event",
    6: "double",
    7: "to try",
    8: "in chat.",
    10: "ate",
    12: "in the water.",
    14: "in the design",
    16: "fishing",
  },
};
const mint = "#99f0df";
function setFont(c, lang, size, weight) {
  c.font =
    weight + " " + size + "px " + ('"' + (media.fonts[lang] || media.fonts.geist) + '"') + ",sans-serif";
  if ("letterSpacing" in c)
    c.letterSpacing = lang === "ar" ? "0px" : -size * (lang === "ko" ? 0.022 : 0.021) + "px";
}
function dialogueLayout(index, l) {
  const [from, to, phrase, i] = media.captions[l][index];
  const [x, y, align, span] = placement[i];
  const pm = media.dialogue.botTurns.includes(i);
  const lake = i >= 11 && i <= 13;
  const name = pm && i < 10;
  const pad = 36;
  const icon = pm && !name ? (lake ? 96 : 87) : 0;
  const limit = Math.floor(width * span) - 2 * pad - icon;
  let size = 51 + (l === "en" ? -1 : 0);
  let lines = [phrase];
  ctx.save();
  const ink = (s) => ctx.measureText(s).width;
  setFont(ctx, l, size, 580);
  if (ink(phrase) > limit) {
    const split = breaks[l]?.[i];
    const at = split ? phrase.indexOf(" " + split) : -1;
    if (at < 0 && !breaks[l]) {
      const options = Array.from(new Intl.Segmenter(l, { granularity: "word" }).segment(phrase))
        .filter((v) => v.index > 0 && v.isWordLike)
        .map((v) => [phrase.slice(0, v.index).trim(), phrase.slice(v.index).trim()]);
      const cost = (p) => Math.max(...p.map(ink));
      if (options.length) lines = options.sort((a, b) => cost(a) - cost(b))[0];
    }
    if (at > 0) lines = [phrase.slice(0, at), phrase.slice(at + 1)];
  }
  while (Math.max(...lines.map(ink)) > limit && size > 34) setFont(ctx, l, --size, 580);
  const hLine = Math.round(size * 1.26);
  const copyWidth = Math.ceil(Math.max(...lines.map(ink)));
  const nameSize = 32;
  const gap = name ? Math.round(nameSize * 1.38) : 0;
  setFont(ctx, "en", nameSize, 610);
  const nameW = name ? Math.ceil(ink("Caffold PM")) + nameSize * 1.26 + 108 : 0;
  const w = Math.ceil(2 * pad + Math.max(nameW, copyWidth + icon));
  const h = 2 * (name ? 24 : 21) + gap + hLine * lines.length;
  ctx.restore();
  return {
    i,
    l,
    from,
    to,
    x: x * width,
    y: y * height,
    w,
    h,
    align,
    pm,
    lake,
    name,
    nameSize,
    pad,
    size,
    gap,
    hLine,
    icon,
    lines,
  };
}

// The curves are part of the picture, separate from the controls and product UI.
function plate(c, b, w, h, f) {
  // Let the water and dusk sky show through the final delivery.
  if (b.i === 13) return;
  c.save();
  if (b.pm) {
    const r = Math.min(34, h * 0.42);
    c.beginPath();
    c.roundRect(0, 0, w, h, [r, r, r * 0.43, r]);
    c.closePath();
  } else voiceShape(c, w, h, b.i, f);
  c.shadowColor = "#050c1e49";
  c.shadowBlur = 31;
  c.shadowOffsetY = 11;
  c.fillStyle = b.pm ? (b.lake ? "#101e31dc" : "#102328f5") : b.lake ? "#fff1ddeb" : "#fff6e7f8";
  c.fill();
  c.shadowColor = "transparent";
  c.shadowBlur = 0;
  c.shadowOffsetY = 0;
  c.strokeStyle = b.pm ? "#b1ffec6b" : "#fffffff0";
  c.lineWidth = b.pm ? 1.8 : 1.4;
  c.stroke();
  c.restore();
}

// Seven samples from the dialogue bus travel through the mark. No live analyser,
// microphone, wall clock or music bleed. Pausing, seeking and muting agree.
function wave(c, x, y, f, b) {
  const levels = media.dialogue.levels;
  const samples = levels[b.l];
  function amplitude(frame) {
    if (frame < b.from * 30 || frame >= b.to * 30) return 0;
    return (samples[frame - levels.start] || 0) / 255;
  }
  c.fillStyle = mint;
  for (let k = 0; k < 7; k++) {
    const g = f + k - 4;
    const a = (amplitude(g - 1) + 2 * amplitude(g) + amplitude(g + 1)) / 4;
    const h = 6 + a * [9, 19, 34, 22, 29, 17, 7][k];
    c.beginPath();
    c.roundRect(x + k * 10, y - h / 2, 6, h, 3);
    c.fill();
  }
}

function words(c, b, h, alpha) {
  c.save();
  c.globalAlpha *= alpha;
  const x = b.pad + b.icon;
  const y = (h - b.h + 2 * (b.name ? 24 : 21)) / 2 + b.gap;
  setFont(c, b.l, b.size, 580);
  c.textBaseline = "alphabetic";
  c.fillStyle = b.pm ? "#fffdf6" : "#26201d";
  b.lines.forEach((line, i) => {
    const m = c.measureText(line);
    const at = y + (i + 0.5) * b.hLine + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2;
    if (b.l === "ar") {
      c.direction = "rtl";
      c.textAlign = "right";
      c.fillText(line, b.w - b.pad, at);
    } else c.fillText(line, x, at);
  });
  c.restore();
}
function drawDialogue(c, f, layouts, index) {
  const b = layouts[index];
  const { from, to } = b;
  const t = f / 30;
  // Allow a pause to clear the frame even if the same person starts again.
  const neighbor = (other) =>
    other?.pm === b.pm && other.x === b.x && Math.max(other.from, from) - Math.min(other.to, to) < 0.05;
  const sharedIn = neighbor(layouts[index - 1]);
  const sharedOut = neighbor(layouts[index + 1]);
  const span = to - from;
  const enter = sharedIn ? 1 : 1 - (1 - Math.min(1, (t - from) / Math.min(0.22, span * 0.2))) ** 3;
  const leave = sharedOut ? 1 : ease((to - t) / Math.min(b.i === 13 ? 0.33 : 0.2, span * 0.18));
  const handoff = sharedIn || sharedOut;
  const exiting = sharedOut && (!sharedIn || t > (from + to) / 2);
  const u = exiting ? t - to : t - from;
  const a = exiting || !sharedIn ? b : layouts[index - 1],
    d = exiting ? layouts[index + 1] : b;
  // Grow before a longer line, contract after a shorter one. Anchor the name
  // and never paint two phrases on the same frame, even when seeking.
  const dimension = (key) => {
    const duration = key === "w" ? 0.225 : 0.16;
    return mix(a[key], d[key], ease(u / duration + (d[key] > a[key] ? 1 : 0)));
  };
  const w = dimension("w"),
    h = dimension("h");
  const half = 17;
  const drift = b.i === 4 ? -56 * (1 - ease((f - 429) / 33)) : 0;
  const x = b.x - Math.max(a.w, d.w) * b.align + (b.pm ? 1 : -1) * half * (1 - enter) + drift;
  const y = b.y - h / 2 + half * (1 - enter) - 9 * (1 - leave);
  c.save();
  c.resetTransform();
  c.translate(Math.round(x), Math.round(y));
  c.globalAlpha = enter * leave;
  plate(c, b, w, h, f);
  if (b.i === 13) {
    c.shadowColor = "#10132e";
    c.shadowOffsetY = 3;
    c.shadowBlur = 10;
  }
  if (b.name) {
    const cy = 23 + b.gap * 0.43;
    c.textBaseline = "middle";
    c.font = b.nameSize + 'px "Apple Color Emoji","Segoe UI Emoji",sans-serif';
    c.fillText("📋", b.pad - 3, cy);
    setFont(c, "en", b.nameSize, 610);
    c.fillStyle = mint;
    c.fillText("Caffold PM", b.pad + b.nameSize * 1.26, cy);
    wave(c, b.pad + b.nameSize * 1.26 + c.measureText("Caffold PM").width + 23, cy - 2, f, b);
  } else if (b.pm) {
    wave(c, b.pad, h / 2, f, b);
  }
  // Hold contrast at the edit. A shallow dip reads as a breath even when the
  // player pauses exactly on the incoming line.
  words(c, b, h, handoff ? 0.7 + 0.3 * ease(Math.abs(u) / 0.1) : 1);
  c.restore();
}
