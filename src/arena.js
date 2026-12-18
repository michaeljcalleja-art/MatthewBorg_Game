// Distant seats are baked in two layers. The people on the front rail move
// independently, with the rest of the block rising on a goal or dismissal.
function Arena(load) {
  const signs = load("signs.webp"),
    fans = load("crowd.webp"),
    cache = new Map();
  const bands = [0, 129, 257, 389, 512, 637, 750, 880, 1024];
  function banner(c, id, x, y, w, h) {
    if (signs.naturalWidth)
      c.drawImage(
        signs,
        0,
        bands[id] + 4,
        1536,
        bands[id + 1] - bands[id] - 9,
        x,
        y,
        w,
        h,
      );
  }
  function fan(c, id, x, y, w) {
    if (fans.naturalWidth)
      c.drawImage(
        fans,
        (id % 4) * 240,
        Math.floor(id / 4) * 240,
        240,
        240,
        x - w / 2,
        y - w,
        w,
        w,
      );
  }
  function plate(venue, up) {
    const key = [Look.serial, venue, up].join("-");
    if (cache.has(key)) return cache.get(key);
    let canvas = document.createElement("canvas");
    canvas.width = 2480;
    canvas.height = 828;
    let c = canvas.getContext("2d");
    c.scale(4, 4);
    let seed = 4081,
      rand = () =>
        (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
    const rows = venue ? 9 : 7,
      booked = Look.cfg.attendance * [0.72, 0.86, 1, 1][Look.q];
    for (let row = 0; row < rows; row++) {
      let y = venue ? 130 + row * 3.89 : 141 + row * 3.6;
      for (let x = 0; x < 116; x++) {
        const u = 310 + (x - 58) * (4.23 + row * 0.026);
        const gap = venue
          ? [120, 181, 252, 326, 358, 404, 444, 512]
          : [94, 150, 204, 255, 292, 345, 374, 429, 480, 526];
        if (
          gap.some(
            (a) => Math.abs(u - a + (rows - row) * (a - 310) * 0.006) < 3.7,
          ) ||
          (venue &&
            ((u > 361 && u < 402 && y > 139) ||
              (u > 309 && u < 328 && y < 140))) ||
          (!venue && u > 283 && u < 346 && y < 149)
        )
          continue;
        let quarter = Math.sin(x * 0.43 + row * 0.22) * 0.25;
        if (rand() > booked * (1 + quarter)) continue;
        const home = u < 403;
        const id = home
          ? (up ? 8 : 0) + Math.floor(rand() * 4)
          : 4 + Math.floor(rand() * (up ? 4 : 2));
        const w = 5.8 + rand() * 1.55;
        c.fillStyle = "#15192d66";
        c.fillRect(u - 2.8, y - 4, 5.4, 4);
        fan(c, id, u + rand() * 0.5, y, up ? w + 1 : w);
        c.fillStyle = Look.light.cold
          ? "#101c4270"
          : (x + row) % 5
            ? "#22193926"
            : "#efa23324";
        c.fillRect(u - 2, y - 4, 4, 3.9);
      }
    }
    c.fillStyle = "#1e293ac9";
    let base = venue ? 162 : 164;
    c.fillRect(55, base - 1, venue ? 303 : 510, 1.5);
    if (venue) c.fillRect(411, base - 1, 159, 1.5);
    for (let i = 0; i < 4; i++) {
      let x = [84, 229, 329, 476][i];
      banner(c, i % 2 ? 7 : 2, x, base - 2, 43, 5.4);
    }
    if (cache.size > 4) cache.clear();
    cache.set(key, canvas);
    return canvas;
  }
  function stand(c, w, h, venue, t, g, flipped) {
    if (!Look.cfg.extras || !fans.naturalWidth || !signs.naturalWidth) return;
    c.save();
    c.translate(-w / 2, 0);
    c.scale(w / 620, h / 207);
    const up =
      g.booking > 0 ||
      g.scene?.id === "exit" ||
      g.scene?.id === "trip" ||
      g.t - g.lastGoal < 2;
    if (flipped) {
      c.translate(620, 0);
      c.scale(-1, 1);
    }
    const base = venue ? 169 : 180;
    c.drawImage(plate(venue, up), 0, 0, 620, 207);
    for (let i = 0; i < 27; i++) {
      let x = 71 + i * 18.2;
      if ((venue && x > 356 && x < 414) || i / 27 > Look.cfg.attendance)
        continue;
      fan(
        c,
        up ? 8 + (i % 4) : i % 5,
        x,
        (venue ? 160 : 162) + Math.sin(i + t * 4) * 0.61,
        6.35,
      );
    }
    for (let j of [0, 1, 2, 3]) {
      const x = [116, 224, 355, 514][j],
        y = venue ? 152 : 156;
      if (!Look.cfg.attendance) continue;
      c.fillStyle = "#f8f6ede3";
      c.fillRect(x, y - 14, 0.42, 15);
      const band = j > 1 ? 7 : 2;
      for (let i = 0; i < 12; i++)
        c.drawImage(
          signs,
          128 * i,
          bands[band] + 4,
          128,
          116,
          x + i * 1.4,
          y - 14 + Math.sin(t * 5 - i * 0.48) * 0.76,
          1.5,
          6,
        );
    }
    let x0 = venue ? 283 : 281,
      y0 = venue ? 93 : 111;
    c.fillStyle = "#1a2336";
    c.fillRect(x0 - 2, y0 - 1, 62, 12);
    c.fillStyle = "#050d17";
    c.fillRect(x0, y0, 58, 10);
    c.fillStyle = "#ecf2e8";
    c.font = "bold 5px sans-serif";
    c.fillText("SWI", x0 + 2, y0 + 7);
    c.fillText("VIS", x0 + 31, y0 + 7);
    c.fillStyle = "#f8ad52";
    c.fillText(g.goals + " - 0", x0 + 15, y0 + 7);
    c.fillText(Math.floor(g.t) + "′", x0 + 46, y0 + 7);
    if (!venue) {
      c.fillStyle = "#10192985";
      c.fillRect(51, 165, 517, 3);
    }
    for (let i = 0; i < 11; i++) {
      if (venue && i === 7) continue;
      let u = 6 + i * 55.4;
      c.fillStyle = "#171c24c9";
      c.fillRect(u - 0.5, base - 5.65, 56, 6.7);
      let step = i % 3 === 1 ? Math.floor(t / 7) : 0;
      banner(
        c,
        [0, 1, 3, 4, 6][(i + (i % 3 === 1 ? step * 3 : 0)) % 5],
        u,
        base - 5.35,
        54.8,
        5.4,
      );
      c.fillStyle = "#ffffff31";
      c.fillRect(u, base - 5.35, 54.8, 0.4);
      c.fillStyle = "#020c1577";
      c.fillRect(u, base, 56, 0.7);
    }
    if (Look.light.lamps) {
      c.fillStyle = "#09132755";
      c.fillRect(0, 0, 620, base - 6);
      for (let x of venue ? [32, 588] : [37, 582]) {
        let y = venue ? 20 : 29;
        const glow = c.createRadialGradient(x, y, 1, x, y, 55);
        glow.addColorStop(0, "#fffef8");
        glow.addColorStop(0.2, "#e5f3ff77");
        glow.addColorStop(1, "#dcefff00");
        c.fillStyle = glow;
        c.fillRect(x - 55, y - 55, 110, 110);
        c.fillStyle = "white";
        for (let i = -2; i <= 2; i++)
          for (let j = -2; j <= 2; j++)
            c.fillRect(x + i * 4 - 1.4, y + j * 3.1 - 1.2, 2.8, 2.4);
      }
    }
    c.restore();
  }
  function tunnel(c, w, h, x, y, u) {
    if (!Look.cfg.extras) return;
    c.save();
    c.translate(x, y);
    c.scale(w / 620, h / 349);
    if (Look.cfg.attendance)
      for (let row = 0; row < 3; row++)
        for (let i = 0; i < 7; i++) {
          let k = 16 + i * 19;
          if (k + row * 10 > 132) continue;
          if (i / 8 <= Look.cfg.attendance) {
            fan(c, ((i + 2 * row) % 4) + 8, k, 62 + row * 19, 25);
            fan(c, ((i + 1 + row) % 4) + 4, 620 - k, 62 + row * 19, 25);
          }
        }
    banner(c, 5, 248, 55, 124, 11);
    for (let i of [0, 1]) {
      let left = i === 0 ? 146 : 428;
      c.fillStyle = "#242838";
      c.fillRect(left - 2, 121, 52, 52);
      if (signs.naturalWidth)
        c.drawImage(signs, 34, 262, 124, 122, left, 123, 48, 48);
      c.fillStyle = "#eee5cb";
      c.font = "bold 7px sans-serif";
      c.fillText(i ? "AWAY   02" : "HOME   01", left + 6, 185);
    }
    let L = c.createRadialGradient(310, 155, 10, 310, 155, 186);
    L.addColorStop(0, "#020611ed");
    L.addColorStop(0.48, "#08102689");
    L.addColorStop(0.65, "#19172b33");
    L.addColorStop(1, "#ffda9a16");
    c.fillStyle = L;
    c.fillRect(0, 0, 620, 349);
    for (let i = 0; i < 5; i++) {
      c.shadowColor = "#ffd996";
      c.shadowBlur = 13;
      c.fillStyle = "#fff1c7";
      c.fillRect(306 + i, 106 + 12 * i - i * i, 8 - 1.2 * i, 2);
    }
    c.shadowBlur = 0;
    for (let a = 214; a < 327; a += 3) {
      const dx = 148 + (a - 214) * 1.3;
      c.fillStyle = "#30121c33";
      c.fillRect(310 - dx, a, dx * 2, 0.72);
    }
    c.fillStyle = "rgba(255,226,181," + 0.08 * (1 - u) ** 3 + ")";
    c.fillRect(0, 0, 620, 349);
    c.restore();
  }
  return { stand, tunnel, banner };
}
