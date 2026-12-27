// Point only at the visible developer. Start folding before the cut so the
// same caption stays in place while the picture changes underneath it.
function voiceTail(slot, f) {
  if ((slot === 2 || slot === 15) && f >= media.shots[2] && f < media.shots[3])
    return { side: "right", amount: 1 };
  if (slot === 4 && f >= media.shots[3] && f < media.shots[4])
    return { side: "below", amount: ease((media.shots[4] - f) / 7) };
  if (slot === 16 && f >= media.shots[5] && f < media.profile.end)
    return { side: "left", amount: ease((media.profile.end - f) / 7) };
  return { side: "none", amount: 0 };
}

function voiceShape(c, w, h, slot, f) {
  const r = Math.min(43, h * 0.36);
  const { side, amount } = voiceTail(slot, f);
  c.beginPath();
  if (!amount) {
    c.roundRect(0, 0, w, h, r);
    return;
  }
  if (side === "right") {
    c.translate(w, 0);
    c.scale(-1, 1);
  }
  c.moveTo(0, r);
  c.arcTo(0, 0, r, 0, r);
  c.lineTo(w - r, 0);
  c.arcTo(w, 0, w, r, r);
  c.lineTo(w, h - r);
  c.arcTo(w, h, w - r, h, r);
  if (side === "below") {
    const x = r + 28;
    c.lineTo(x + 20, h);
    c.bezierCurveTo(x + 5, h, x - 2, h + 18 * amount, x - 24, h + 20 * amount);
    c.bezierCurveTo(x - 32, h + 20 * amount, x - 12, h + 9 * amount, x - 20, h);
  }
  c.lineTo(r, h);
  c.arcTo(0, h, 0, h - r, r);
  if (side !== "below") {
    const y = h * 0.51;
    c.lineTo(0, y + 12);
    c.bezierCurveTo(0, y + 6, -23 * amount, y + 12, -23 * amount, y + 7);
    c.bezierCurveTo(-23 * amount, y + 3, 0, y - 2, 0, y - 13);
  }
  c.lineTo(0, r);
  c.closePath();
}
