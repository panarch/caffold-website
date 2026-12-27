// Product #840 sizes the list bodies and lower rows around the tallest card.
// All rectangles below are in CSS coordinates, sampled from 2x captures.
function board(t, lang, after) {
  const data = media.meta[lang].board;
  const image = (k) => stills[lang + "-" + k];
  const advance = (at, d) => ease((t - at) / d);
  const slide = advance(17.03, 1.38),
    fixed = advance(18.68, 0.43);
  const saved = advance(20.05, 0.35),
    request = advance(22.36, 0.57),
    active = advance(23.68, 0.38);
  const W = 1424,
    H = 770;
  function rect(key, x, y, w, h, dx = x, dy = y, alpha = 1, dh = h) {
    if (alpha <= 0 || w <= 0 || h <= 0) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.drawImage(image(key), 2 * x, 2 * y, 2 * w, 2 * h, dx, dy, w, dh);
    ctx.restore();
  }
  function run(b, x = 0, y = 0, alpha = 1) {
    if (!b || alpha <= 0 || b.x < 0 || b.x > W || b.y > H || b.y < 0) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.lineWidth = b.stroke;
    ctx.strokeStyle = b.color;
    ctx.lineCap = "round";
    const theta = t * 7.6 + 0.93 * b.n;
    ctx.beginPath();
    ctx.arc(b.x + x, b.y + y, b.r - b.stroke / 2, theta, theta + 4.73);
    ctx.stroke();
    ctx.restore();
  }
  const full = (n) => rect("board" + n, 0, 0, W, H);
  if (after) {
    full(5);
    return;
  }
  if (slide === 0) {
    full(0);
    for (const s of data[0].spin) run(s);
    return;
  }
  if (slide < 1) {
    const [a, b] = data;
    full(0);
    const progress = advance(17.24, 0.92);
    for (const shelf of a.items) {
      const { x, y, w, h } = shelf;
      rect("shelves", x, y, w, h);
      rect("board1", x, y + h, w, 40, x, y + h, progress);
      ctx.save();
      ctx.beginPath();
      ctx.rect(x, y, w, h);
      ctx.clip();
      for (const n of [1, 2, 27, 29, 3, 4, 28]) {
        const p = a.cards[n],
          q = b.cards[n];
        if (p.x !== x) continue;
        const top = mix(p.y, q.y, progress);
        // The fifth row starts below the overflow fade. Use its unobscured end pose.
        rect("board1", q.x, q.y, q.w, q.h, x, top);
        run(
          b.spin.find((s) => s.n === n),
          0,
          top - q.y,
        );
      }
      ctx.restore();
    }
    const p = a.cards[0],
      q = b.cards[0],
      lift = Math.sin(Math.PI * slide);
    const x = mix(p.x, q.x, slide),
      y = mix(p.y, q.y, progress) - 29 * lift;
    const done = advance(18.18, 0.22);
    ctx.save();
    ctx.shadowColor = "#0008";
    ctx.shadowBlur = 12 * lift;
    ctx.shadowOffsetY = 5 * lift;
    ctx.beginPath();
    ctx.roundRect(x, y, p.w, p.h, 7);
    ctx.fillStyle = "#333";
    ctx.fill();
    ctx.restore();
    rect("board0", p.x, p.y, p.w, p.h, x, y);
    rect("board1", q.x, q.y, q.w, q.h, x, y, done);
    for (const s of a.spin) if (s.n !== 0 && s.n !== 2) run(s);
    run(
      a.spin.find((s) => s.n === 0),
      x - p.x,
      y - p.y,
      1 - advance(17.03, 0.11),
    );
    return;
  }
  const before = data[2].cards,
    afterQA = data[3].cards;
  const patch = (n, state, alpha) => {
    const { x, y, w, h } = data[state].cards[n];
    rect("board" + state, x - 1, y - 1, w + 2, h + 2, x - 1, y - 1, alpha);
  };
  if (request === 0) {
    full(1);
    patch(5, 2, fixed);
    patch(10, 2, saved);
    for (const s of data[1].spin) run(s, 0, 0, s.n === 5 ? 1 - fixed : s.n === 10 ? 1 - saved : 1);
    return;
  }
  if (request < 1) {
    full(2);
    rect("board3", 0, 0, W, 203, 0, 0, request);
    // Move the whole row including shadows and the in-product connecting wires.
    // Only the empty gap above it grows. Keep list text and the outer boxes fixed.
    const dy = afterQA[7].y - before[7].y;
    const shift = dy * request;
    const divider = before[5].x - 26;
    const expand = (x, y, w) => {
      rect("board3", x, y + dy, w, H - y - dy, x, y + shift);
      rect("board2", x, y - 4, w, 4, x, y - 4, 1, 4 + shift);
    };
    const shelf = data[2].items[0];
    expand(shelf.x - 43, shelf.y + shelf.h - 13, divider - shelf.x + 43);
    expand(divider, before[7].y - 15, W - divider);
    const card = afterQA[6],
      start = afterQA[5].x + afterQA[5].w;
    const end = card.x - 6;
    rect("board3", start, card.y - 6, (end - start) * Math.min(1, 2 * request), card.h + 12);
    const appear = advance(22.53, 0.4);
    ctx.save();
    ctx.translate(card.x + card.w / 2, card.y + card.h / 2);
    ctx.scale(0.92 + 0.08 * appear, 0.92 + 0.08 * appear);
    rect("board3", end, card.y - 7, card.w + 17, card.h + 21, -card.w / 2 - 6, -card.h / 2 - 7, appear);
    ctx.restore();
    for (const s of data[2].spin) run(s, 0, (afterQA[s.n].y - before[s.n].y) * request);
    return;
  }
  full(3);
  patch(6, 4, active);
  for (const s of data[4].spin) run(s, 0, 0, s.n === 6 ? active : 1);
}
