// Night Lake is a fictional pixel editor. The adjacent workspace is a Caffold capture.
function editor(t, end) {
  const c = ctx;
  c.save();
  c.fillStyle = "#1e2230";
  c.fillRect(0, 0, 480, 737);
  const text = (s, x, y, color = "#daddf0", size = 16) => {
    c.font = "500 " + size + "px Menlo,monospace";
    c.fillStyle = color;
    c.fillText(s, x, y);
  };
  const rect = (x, y, w, h, f) => {
    c.fillStyle = f;
    c.fillRect(x, y, w, h);
  };
  rect(0, 0, 480, 46, "#161921");
  text("▣  Night Lake   /   lake.scene", 17, 29);
  text("▶", 401, 29, "#8edbbd", 22);
  text("Ⅱ", 442, 29, "#9da0b7", 18);
  const lake = windowGame(t, false);
  c.imageSmoothingEnabled = false;
  c.drawImage(lake, 0, 47, 480, 432);
  rect(0, 479, 480, 37, "#161921");
  text("Assets", 15, 503, "#eee");
  text("Inspector", 132, 503, "#999cb4");
  text("100%", 407, 503, "#aaaec5", 14);
  const files = ["▾  sprites", "   night_fish", "   angler", "   lantern", "▸  scripts", "▸  scenes"];
  files.forEach((v, i) => {
    if (i === 1) rect(7, 553, 156, 27, "#384260");
    text(v, 14, 544 + i * 28, i === 1 ? "#ffdd98" : "#9da9c0", 15);
  });
  rect(170, 516, 1, 175, "#444757");
  text("night_fish.png", 187, 546, "#ede3cb");
  // The three sprite thumbnails and a small animation strip identify a work in progress.
  const fish = [
    "    t      ",
    "   tt      ",
    "w bbbbb    ",
    "wbbttbbkbb ",
    "wbbbbbbbbb ",
    "   wwww    ",
    "      t    ",
  ];
  for (let i = 0; i < 3; i++) {
    const x = 187 + i * 94;
    rect(x, 560, 85, 77, Math.floor(t * 2) % 3 === i ? "#ecae63" : "#505575");
    rect(x + 2, 562, 81, 73, "#191c2b");
    fish.forEach((row, y) =>
      [...row].forEach((ch, j) => {
        if (ch === " ") return;
        rect(
          x + 10 + j * 6,
          579 + y * 6 + (j < 3 ? (i - 1) * 3 : 0),
          6,
          6,
          { t: "#ffbd6d", b: "#65adc6", w: "#ffefd2", k: "#141729" }[ch],
        );
      }),
    );
    text("0" + (i + 1), x + 30, 661, "#a6afca", 14);
  }
  rect(0, 695, 480, 42, "#131724");
  text("12 fps    ◀  ▷  ▶", 15, 722, "#abb3ca", 15);
  for (let i = 0; i < 16; i++)
    rect(220 + i * 15, 705, 11, 19, i === Math.floor(t * 6) % 16 ? "#ffc979" : "#3f4968");
  c.restore();
}
