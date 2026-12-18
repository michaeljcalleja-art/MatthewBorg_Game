// The hearing uses metres and a right-handed, Y-up room. The table is the origin.
// Mesh vertices contain world position, normal, UV, surface selector and tint.
const OfficeMath = (() => {
  const add = (a, b) => a.map((x, i) => x + b[i]),
    sub = (a, b) => a.map((x, i) => x - b[i]),
    mul = (a, s) => a.map((x) => x * s);
  const cross = (a, b) => [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
    unit = (a) => mul(a, 1 / (Math.hypot(...a) || 1));
  const mix = (a, b, w) => a.map((x, i) => x + (b[i] - x) * w);
  function view(eye, focus, fovy, aspect, shift = 0, span = 0) {
    const z = unit(sub(eye, focus)),
      x = unit(cross([0, 1, 0], z)),
      y = cross(z, x);
    const f = span ? 1 / span : 1 / Math.tan((fovy * Math.PI) / 360),
      n = 0.042,
      far = 11;
    const rows = [
      mul(x, f / aspect),
      mul(y, f),
      mul(z, span ? -2 / (far - n) : -(far + n) / (far - n)),
      span ? [0, 0, 0] : mul(z, -1),
    ];
    for (let a of rows) a.push(-dot(a, eye));
    rows[2][3] += span ? -(far + n) / (far - n) : (-2 * far * n) / (far - n);
    if (span) rows[3][3] = 1;
    for (let i = 0; i < 4; i++) rows[1][i] += rows[3][i] * shift;
    return new Float32Array(
      Array.from({ length: 16 }, (_, i) => rows[i % 4][i >> 2]),
    );
  }
  return { add, sub, mul, cross, dot, unit, mix, view };
})();
function officeMesh() {
  const { add, sub, mul, cross, unit } = OfficeMath;
  const data = [],
    indices = [];
  // Surfaces 1–4 are the actors. 5 is the print atlas, 6 wood, 7 metal,
  // 8 self-lit, 9 cloth, 10 timber flooring, 11 daylight.
  const rgb = (color) => [
    (color >> 16) / 255,
    ((color >> 8) & 255) / 255,
    (color & 255) / 255,
  ];
  function vertex(p, n, color, s = 0, u = 0, v = 0) {
    data.push(...p, ...n, u, v, s, ...rgb(color));
    return data.length / 12 - 1;
  }
  function quad(a, b, d, e, color, s = 0, tile = -1, normal = null) {
    const n = normal || unit(cross(sub(b, a), sub(e, a)));
    const u = tile < 0 ? 0 : (tile % 4) * 0.25 + 0.001,
      v = tile < 0 ? 0 : (tile >> 2) * 0.25 + 0.001,
      w = tile < 0 ? 1 : 0.248;
    const i = vertex(a, n, color, s, u, v + w);
    vertex(b, n, color, s, u + w, v + w);
    vertex(d, n, color, s, u + w, v);
    vertex(e, n, color, s, u, v);
    indices.push(i, i + 1, i + 2, i, i + 2, i + 3);
  }
  function box(x, y, z, w, h, d, col, s = 0, theta = 0) {
    let a = Math.cos(theta),
      b = Math.sin(theta);
    let at = (X, Y, Z) => [
      x + (X * w * a + Z * d * b) * 0.5,
      y + Y * h * 0.5,
      z + (Z * d * a - X * w * b) * 0.5,
    ];
    for (let k of [-1, 1]) {
      quad(at(-k, -1, k), at(k, -1, k), at(k, 1, k), at(-k, 1, k), col, s);
      quad(at(k, -1, k), at(k, -1, -k), at(k, 1, -k), at(k, 1, k), col, s);
      quad(at(-1, k, k), at(1, k, k), at(1, k, -k), at(-1, k, -k), col, s);
    }
  }
  function pipe(a, b, ra, rb, col, s = 0, count = 12, caps = true) {
    const dir = unit(sub(b, a)),
      side = unit(cross(dir, Math.abs(dir[0]) > 0.92 ? [0, 1, 0] : [1, 0, 0])),
      up = cross(side, dir);
    let c0, c1;
    if (caps) {
      c0 = vertex(a, mul(dir, -1), col, s);
      c1 = vertex(b, dir, col, s);
    }
    for (let i = 0; i <= count; i++) {
      let t = (2 * Math.PI * i) / count,
        r = add(mul(side, Math.cos(t)), mul(up, Math.sin(t)));
      const n = unit(
        add(r, mul(dir, (ra - rb) / (Math.hypot(...sub(b, a)) || 1))),
      );
      let p = add(a, mul(r, ra)),
        q = add(b, mul(r, rb));
      let j = vertex(p, n, col, s);
      vertex(q, n, col, s);
      const stride = caps ? 4 : 2;
      if (i)
        indices.push(j - stride, j, j + 1, j - stride, j + 1, j - stride + 1);
      if (caps) {
        vertex(p, mul(dir, -1), col, s);
        vertex(q, dir, col, s);
        if (i) indices.push(c0, j + 2, j - 2, c1, j - 1, j + 3);
      }
    }
  }
  function round(x, y, z, rx, ry, rz, col, s = 0, sides = 14) {
    let r = Math.max(4, sides >> 1);
    for (let j = 0; j <= r; j++)
      for (let i = 0; i <= sides; i++) {
        let a = (j * Math.PI) / r,
          b = (i * 2 * Math.PI) / sides,
          X = Math.sin(a) * Math.cos(b),
          Y = Math.cos(a),
          Z = Math.sin(a) * Math.sin(b);
        let k = vertex(
          [x + rx * X, y + ry * Y, z + rz * Z],
          unit([X / rx, Y / ry, Z / rz]),
          col,
          s,
        );
        let step = sides + 1;
        if (i && j)
          indices.push(k - step - 1, k - step, k, k - step - 1, k, k - 1);
      }
  }
  function tile(x, y, z, w, h, index, side = 1, type = 5) {
    let at = (u, v) => [x + (w * side * u) / 2, y + (h * v) / 2, z];
    quad(at(-1, -1), at(1, -1), at(1, 1), at(-1, 1), 0xffffff, type, index);
  }
  function onDesk(x, y, z, w, h, index, angle = 0) {
    let p = (i, j) => [
      x + i * w * 0.5 * Math.cos(angle) + j * h * 0.5 * Math.sin(angle),
      y,
      z + j * h * 0.5 * Math.cos(angle) - i * w * 0.5 * Math.sin(angle),
    ];
    quad(p(-1, 1), p(1, 1), p(1, -1), p(-1, -1), 0xffffff, 5, index);
  }
  return {
    data,
    indices,
    vertex,
    box,
    quad,
    round,
    pipe,
    tile,
    onDesk,
    pack: () => ({
      data: new Float32Array(data),
      indices: new Uint32Array(indices),
    }),
  };
}

function officePrints(match, images) {
  const sheet = document.createElement("canvas");
  sheet.width = sheet.height = 2048;
  const c = sheet.getContext("2d");
  const ink = "#17253e",
    cream = "#fff4de",
    orange = "#f67d2b";
  function card(i, bg) {
    c.setTransform(1, 0, 0, 1, 512 * (i % 4), 512 * (i >> 2));
    c.fillStyle = bg;
    c.fillRect(0, 0, 512, 512);
  }
  function text(s, x, y, px, col = ink, align = "left", w = 462) {
    c.fillStyle = col;
    c.font = "bold " + px + "px Arial";
    c.textAlign = align;
    c.fillText(s, x, y, w);
  }
  function crest(x, y, size) {
    c.save();
    c.translate(x, y);
    c.scale(size / 228, size / 228);
    c.beginPath();
    c.moveTo(0, 116);
    c.bezierCurveTo(-91, 67, -101, 14, -101, -99);
    c.quadraticCurveTo(0, -128, 101, -99);
    c.bezierCurveTo(101, 14, 91, 67, 0, 116);
    c.fillStyle = cream;
    c.fill();
    c.lineWidth = 7;
    c.strokeStyle = ink;
    c.stroke();
    text("SWIEQI", 0, -53, 36, ink, "center", 176);
    text("UNITED  F.C.", 0, -30, 18, ink, "center", 158);
    c.fillStyle = orange;
    c.fillRect(-78, -17, 156, 5);
    for (let sign of [-1, 1]) {
      c.save();
      c.scale(sign, 1);
      c.beginPath();
      c.moveTo(0, 13);
      c.lineTo(74, 0);
      c.lineTo(55, 20);
      c.lineTo(68, 17);
      c.lineTo(16, 59);
      c.lineTo(0, 82);
      c.fillStyle = ink;
      c.fill();
      c.fillStyle = orange;
      c.beginPath();
      c.ellipse(20, 27, 13, 8, -0.4, 0, 7);
      c.fill();
      c.restore();
    }
    c.restore();
  }
  card(0, "#eee8d9");
  c.fillStyle = ink;
  c.fillRect(0, 0, 512, 85);
  crest(54, 42, 65);
  text("SWIEQI UNITED FC", 104, 39, 30, cream);
  text("SECRETARY’S OFFICE     /     MATCHDAY", 105, 62, 14, orange);
  text("DISCIPLINARY REPORT", 25, 133, 34);
  text(grounds[match.venue], 26, 164, 19);
  c.fillStyle = ink;
  c.fillRect(25, 179, 462, 3);
  text("SWIEQI    " + match.goals + " – 0    VISITORS", 25, 216, 24);
  text(Math.floor(match.t) + "′", 485, 219, 30, "#ae2821", "right");
  text("OFFICIAL     Matthew    /    Club Secretary", 25, 256, 19);
  text(
    match.straight ? "STRAIGHT RED" : "SECOND YELLOW",
    25,
    296,
    22,
    "#ad261f",
  );
  let line = "",
    Y = 333;
  for (let word of (
    match.cause || "Unsporting conduct in the technical area."
  ).split(" ")) {
    if ((line + word).length > 43) {
      text(line, 25, Y, 19);
      Y += 24;
      line = "";
    }
    line += word + " ";
  }
  text(line, 25, Y, 19);
  c.fillStyle = "#a19b8b";
  c.fillRect(25, 456, 462, 2);
  text("PRESIDENT  /  JUSTIN FENECH", 25, 481, 14);
  text("SUFC   01", 486, 481, 15, ink, "right");
  card(1, ink);
  c.fillStyle = orange;
  c.fillRect(0, 0, 512, 13);
  crest(256, 213, 327);
  text("SWIEQI UNITED", 256, 428, 48, cream, "center");
  text("F O O T B A L L   C L U B", 256, 469, 21, orange, "center");
  card(2, "#275346");
  c.strokeStyle = "#dce7d8";
  c.lineWidth = 3;
  c.strokeRect(36, 34, 440, 444);
  c.beginPath();
  c.moveTo(36, 256);
  c.lineTo(476, 256);
  c.stroke();
  c.beginPath();
  c.arc(256, 256, 53, 0, 7);
  c.stroke();
  for (let y of [34, 392]) c.strokeRect(151, y, 210, 86);
  for (let [x, y] of [
    [256, 452],
    [86, 366],
    [204, 364],
    [314, 364],
    [413, 363],
    [221, 283],
    [301, 283],
    [99, 211],
    [255, 206],
    [415, 211],
    [256, 106],
  ]) {
    c.fillStyle = orange;
    c.beginPath();
    c.arc(x, y, 13, 0, 7);
    c.fill();
    c.stroke();
  }
  for (let x of [135, 316, 390, 214]) {
    c.fillStyle = "white";
    c.beginPath();
    c.arc(x, 155, 9, 0, 7);
    c.fill();
  }
  card(3, ink);
  if (images.ground.naturalWidth) c.drawImage(images.ground, 0, 0, 512, 512);
  card(4, "#171c21");
  text("J. FENECH", 256, 262, 190, "#f9d496", "center", 450);
  text("P R E S I D E N T", 256, 415, 75, cream, "center", 402);
  card(5, "#dfd9ca");
  for (let j = 0; j < 18; j++) {
    c.fillStyle = j === 0 ? "#445672" : "#979ba1";
    c.fillRect(40, 26 + j * 23, 385 - (j % 3) * 47, 5);
  }
  text("M. Borg", 290, 474, 35);
  card(6, "#121e33");
  text("HOME", 256, 75, 36, cream, "center");
  c.fillStyle = orange;
  c.beginPath();
  for (let [x, y] of [
    [179, 104],
    [105, 123],
    [38, 221],
    [124, 264],
    [150, 235],
    [150, 431],
    [362, 431],
    [362, 235],
    [388, 264],
    [474, 221],
    [407, 123],
    [333, 104],
  ])
    c.lineTo(x, y);
  c.fill();
  text("SWIEQI", 256, 212, 30, ink, "center");
  text("8", 256, 364, 171, cream, "center");
  card(7, "#83a8c1");
  if (images.window.naturalWidth)
    c.drawImage(
      images.window,
      0,
      0,
      images.window.naturalWidth,
      images.window.naturalHeight * 0.62,
      0,
      0,
      512,
      512,
    );
  card(8, "#aa6639");
  let seed = 15;
  const rand = () =>
    (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const noise = c.createImageData(512, 512);
  for (let j = 0; j < 512; j++)
    for (let i = 0; i < 512; i++) {
      let y =
        j +
        3 * Math.sin(0.037 * j + 0.013 * i) +
        Math.cos(i * 0.042 + j * 0.029);
      let a =
        175 +
        9 * Math.sin(y * 0.49) +
        6 * Math.sin(1.45 * y) +
        4 * Math.sin(3.77 * y + 0.035 * i) +
        5 * Math.cos(0.112 * y) +
        18 * rand();
      let k = 4 * (j * 512 + i);
      noise.data[k] = a;
      noise.data[k + 1] = a;
      noise.data[k + 2] = a;
      noise.data[k + 3] = 255;
    }
  c.putImageData(noise, 0, 1024);
  card(9, cream);
  c.fillStyle = ink;
  c.fillRect(0, 0, 512, 90);
  text("MATCH FILES", 256, 64, 53, cream, "center");
  text("01", 256, 336, 228, ink, "center");
  text("SEASON", 256, 446, 60, ink, "center");
  card(10, "#fffafa");
  text("SWIEQI", 256, 210, 123, ink, "center");
  text("UNITED", 256, 343, 102, orange, "center");
  return sheet;
}
function makeOffice() {
  const mesh = officeMesh(),
    { box, pipe, round, quad, tile, onDesk } = mesh;
  const wood = 0x774429,
    dark = 0x57321e,
    oak = 0xa2663a,
    leather = 0x1c2630,
    cream = 0xeee1c7,
    metal = 0x353b43,
    brass = 0xcc9445,
    blue = 0x15233c;
  const cyl = (x, y, z, r, h, c, m = 0, segments = 24) =>
    pipe([x, y, z], [x, y + h, z], r, r, c, m, segments);
  box(0, -0.05, 0, 5.2, 0.1, 4.6, 0x9c6644, 10);
  box(0, 2.83, 0, 5.2, 0.1, 4.6, cream);
  box(0, 1.39, -2.27, 5.2, 2.8, 0.12, 0xa15434);
  box(0, 1.39, 2.27, 5.2, 2.8, 0.12, 0x425362);
  box(2.52, 1.39, 0, 0.12, 2.8, 4.54, 0xc9b798);
  for (let dir of [-1, 1]) {
    box(0, 0.05, 2.18 * dir, 5, 0.106, 0.054, dark, 6);
    box(0, 2.7, 2.18 * dir, 5, 0.11, 0.062, cream);
    box(2.435 * dir, 0.05, 0, 0.052, 0.105, 4.37, dark, 6);
    box(2.435 * dir, 2.7, 0, 0.064, 0.11, 4.37, cream);
    box(0, 2.742, dir * 0.83, 1.24, 0.048, 0.32, 0x353a3d, 7);
    box(0, 2.714, dir * 0.83, 1.19, 0.016, 0.29, 0xffeaca, 8);
  }
  // Window looking over Ħamrun. Individual slats cast bars across the office.
  box(-2.52, 0.415, 0, 0.12, 0.83, 4.52, cream);
  box(-2.52, 2.58, 0, 0.12, 0.43, 4.52, cream);
  for (let s of [-1, 1]) box(-2.52, 1.58, s * 1.79, 0.12, 1.57, 0.97, cream);
  quad(
    [-2.59, 0.8, 1.51],
    [-2.59, 0.8, -1.51],
    [-2.59, 2.38, -1.51],
    [-2.59, 2.38, 1.51],
    0xffffff,
    11,
    7,
  );
  for (let y of [0.85, 2.354]) box(-2.447, y, 0, 0.121, 0.075, 2.7, cream);
  for (let z of [-1.29, 0, 1.29]) box(-2.45, 1.59, z, 0.09, 1.55, 0.057, cream);
  for (let i = 0; i < 15; i++)
    box(-2.37, 2.27 - i * 0.054, 0, 0.11, 0.017, 2.65, 0x9c8667, 6);
  for (let z of [-1.12, 1.12])
    box(-2.326, 1.91, z, 0.008, 0.808, 0.006, 0x625444);
  box(-2.41, 0.815, 0, 0.26, 0.07, 2.74, oak, 6);
  const startOfCasters = mesh.indices.length;
  // A portrait rail and club displays fixed to opposite walls.
  function frame(x, y, z, w, h, id, dir = 1) {
    box(x, y, z, w + 0.065, h + 0.065, 0.044, 0x36251e, 6);
    box(x, y, z + dir * 0.021, w + 0.024, h + 0.024, 0.012, 0xd3ac71, 7);
    tile(x, y, z + 0.03 * dir, w, h, id, dir);
  }
  frame(-0.117, 1.446, -2.177, 0.553, 0.681, 1);
  frame(-1.112, 1.49, -2.176, 0.94, 0.49, 3);
  frame(1.123, 1.49, 2.177, 1.1, 0.9, 2, -1);
  frame(-1.04, 1.62, 2.176, 0.74, 0.84, 6, -1);
  frame(-0.1, 1.53, 2.176, 0.767, 0.445, 3, -1);
  // Floor to ceiling files, engraved cups, metallic handles and book spines.
  function cup(x, y, z, h) {
    let r = h * 0.234;
    cyl(x, y, z, r * 0.82, h * 0.137, 0x252227, 6);
    box(x, y + h * 0.072, z + r * 0.813, r * 0.78, h * 0.069, 0.004, brass, 7);
    cyl(x, y + 0.13 * h, z, r * 0.39, h * 0.068, brass, 7);
    pipe(
      [x, y + 0.19 * h, z],
      [x, y + 0.521 * h, z],
      r * 0.2,
      r * 0.125,
      brass,
      7,
    );
    pipe(
      [x, y + 0.45 * h, z],
      [x, y + 0.61 * h, z],
      r * 0.15,
      r * 0.79,
      brass,
      7,
      24,
    );
    pipe([x, y + 0.605 * h, z], [x, y + h, z], r * 0.79, r, brass, 7, 28);
    cyl(x, y + h, z, r * 1.062, h * 0.03, 0xfdda85, 7);
    cyl(x, y + 1.032 * h, z, r * 0.91, 0.001, 0x66401e);
    for (let sign of [-1, 1]) {
      let a = [x + sign * r * 0.62, y + 0.6 * h, z];
      for (let i = 0; i <= 12; i++) {
        let b = [
          x + sign * r * (0.84 + 0.98 * Math.sin(i * 0.257)),
          y + h * (0.76 - 0.18 * Math.cos(i * 0.2618)),
          z,
        ];
        pipe(a, b, r * 0.065, r * 0.067, brass, 7, 7);
        a = b;
      }
    }
  }
  const palette = [0x26324a, 0x1b3448, 0x963d29, 0xabb5b4, 0x402e2d];
  function files(x, y, z, n) {
    for (let i = 0; i < n; i++) {
      let h = 0.308 + 0.013 * Math.sin(i * 21),
        u = x + i * 0.074;
      box(u, y + 0.5 * h, z, 0.067, h, 0.245, palette[(i * 11 + 1) % 5], 9);
      tile(u, y + 0.188, z + 0.123, 0.04, 0.113, 9);
      round(u, y + 0.067, z + 0.124, 0.014, 0.014, 0.003, 0x15151b, 7, 8);
    }
  }
  for (let k of [-1, 1]) {
    let x = k < 0 ? -1.97 : 1.69;
    box(x, 1.19, -2.171, 0.98, 2.38, 0.06, 0x3d2114, 6);
    for (let s of [-1, 1])
      box(x + s * 0.5, 1.19, -1.98, 0.062, 2.38, 0.45, dark, 6);
    for (let y of [0.066, 0.75, 1.16, 1.66, 2.12, 2.354])
      box(x, y, -1.98, 1.04, 0.058, 0.45, wood, 6);
    for (let sign of [-1, 1]) {
      box(x + 0.235 * sign, 0.39, -1.79, 0.46, 0.63, 0.06, wood, 6);
      box(x + 0.066 * sign, 0.523, -1.748, 0.014, 0.122, 0.026, brass, 7);
    }
    files(x - 0.416, 0.779, -1.94, 11);
    files(x - 0.42, 1.19, -1.95, 5);
    for (let i = 0; i < 3; i++)
      cup(x - 0.29 + i * 0.29, 1.69, -1.94, [0.29, 0.379, 0.33][i]);
    cup(x + 0.21, 1.19, -1.94, 0.34);
    for (let j = 0; j < 4; j++)
      box(
        x + 0.191,
        2.17 + 0.035 * j,
        -1.974,
        0.37,
        0.032,
        0.25,
        palette[j],
        9,
      );
    box(x, 2.089, -1.813, 0.82, 0.011, 0.022, 0xffd27f, 8);
  }
  box(-0.09, 0.417, -1.956, 2.28, 0.8, 0.45, dark, 6);
  box(-0.09, 0.843, -1.956, 2.34, 0.063, 0.479, oak, 6);
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 2; j++) {
      let x = -0.923 + 0.555 * i,
        y = 0.258 + 0.367 * j;
      box(x, y, -1.721, 0.54, 0.35, 0.033, wood, 6);
      box(x, y + 0.054, -1.686, 0.114, 0.016, 0.041, brass, 7);
    }
  for (let n = 0; n < 4; n++)
    box(
      -0.05,
      0.894 + n * 0.039,
      -1.905,
      0.32,
      0.038,
      0.236,
      palette[n],
      9,
      n * 0.074,
    );
  // Warm desk lamp and potted plant.
  cyl(0.823, 0.875, -1.91, 0.12, 0.035, brass, 7);
  cyl(0.823, 0.9, -1.91, 0.015, 0.34, brass, 7);
  pipe(
    [0.823, 1.179, -1.91],
    [0.823, 1.395, -1.91],
    0.165,
    0.102,
    0xffd48c,
    8,
    32,
  );
  cyl(0.823, 1.171, -1.91, 0.169, 0.009, brass, 7);
  cyl(0.823, 1.394, -1.91, 0.105, 0.006, brass, 7);
  cyl(0.823, 0.904, -1.91, 0.062, 0.009, brass, 7);
  cyl(0.823, 0.911, -1.91, 0.033, 0.023, brass, 7);
  cyl(0.905, 1.088, -1.91, 0.002, 0.093, brass, 7, 6);
  round(0.905, 1.088, -1.91, 0.006, 0.009, 0.006, brass, 7, 8);
  pipe([-0.94, 0.875, -1.91], [-0.94, 1.076, -1.91], 0.092, 0.13, cream, 0, 20);
  for (let i = 0; i < 25; i++) {
    let a = i * 2.4,
      r = 0.139 + 0.125 * Math.sin(3 * i),
      h = 1.1 + 0.33 * (1 - r / 0.32);
    let x = -0.94 + Math.cos(a) * r,
      z = -1.91 + Math.sin(a) * r;
    pipe([-0.94, 1.04, -1.91], [x, h, z], 0.004, 0.001, 0x394321, 0, 5);
    round(
      x,
      h,
      z,
      0.024,
      0.078,
      0.034,
      [0x405632, 0x718140, 0x263d21][i % 3],
      0,
      8,
    );
  }
  // Door, jamb and lever, with a low radiator next to the window.
  box(2.438, 1.055, 0.54, 0.054, 2.11, 0.96, dark, 6);
  box(2.407, 1.05, 0.54, 0.018, 2.04, 0.865, wood, 6);
  for (let z of [0.064, 1.016])
    box(2.385, 1.055, z, 0.095, 2.11, 0.075, 0x482d1f, 6);
  box(2.385, 2.112, 0.54, 0.095, 0.076, 1.03, dark, 6);
  pipe([2.39, 1, 0.198], [2.328, 1, 0.198], 0.026, 0.02, brass, 7);
  pipe([2.328, 1, 0.198], [2.328, 1, 0.32], 0.014, 0.013, brass, 7);
  for (let j = 0; j < 24; j++)
    box(-2.36, 0.413, -0.861 + j * 0.069, 0.139, 0.53, 0.062, 0xddd7c6);
  // 1.08 m board-room table, black pedestal and restrained brass inlay.
  cyl(0, 0.016, 0, 0.342, 0.037, metal, 7, 48);
  cyl(0, 0.053, 0, 0.082, 0.64, metal, 7);
  cyl(0, 0.667, 0, 0.246, 0.029, metal, 7);
  cyl(0, 0.683, 0, 0.535, 0.062, dark, 6, 88);
  cyl(0, 0.731, 0, 0.539, 0.006, brass, 7, 88);
  cyl(0, 0.744, 0, 0.54, 0.012, oak, 6, 96);
  for (let side of [-1, 1]) {
    let z = 0.821 * side;
    cyl(0, 0.074, z, 0.041, 0.36, metal, 7);
    for (let i = 0; i < 5; i++) {
      let x = 0.306 * Math.cos(i * 1.25664),
        u = z + 0.306 * Math.sin(i * 1.25664);
      pipe([0, 0.135, z], [x, 0.074, u], 0.026, 0.017, metal, 7, 8);
      round(x, 0.041, u, 0.043, 0.044, 0.033, metal, 0, 8);
    }
    box(0, 0.45, z, 0.492, 0.086, 0.435, leather, 9);
    round(0, 0.479, z, 0.31, 0.065, 0.28, leather, 9, 24);
    for (let sign of [-1, 1])
      pipe(
        [sign * 0.182, 0.44, z + 0.195 * side],
        [sign * 0.182, 1.05, z + 0.227 * side],
        0.017,
        0.016,
        metal,
        7,
      );
    round(0, 0.914, z + 0.211 * side, 0.298, 0.337, 0.078, leather, 9, 28);
    for (let i = 0; i < 6; i++)
      round(
        0,
        0.721 + 0.074 * i,
        z + 0.166 * side,
        0.26,
        0.078,
        0.046,
        0x29333e,
        9,
        16,
      );
  }
  // Items sit just above the veneer, separate objects at real size.
  box(0.004, 0.771, 0.065, 0.285, 0.005, 0.36, 0x212e42, 9, -0.115);
  box(0.004, 0.775, 0.065, 0.245, 0.0037, 0.329, cream, 0, -0.115);
  onDesk(0.004, 0.7776, 0.065, 0.245, 0.329, 0, -0.115);
  box(-0.183, 0.761, -0.099, 0.216, 0.007, 0.285, cream, 0, 0.28);
  onDesk(-0.183, 0.765, -0.099, 0.216, 0.285, 5, 0.28);

  pipe([0.187, 0.766, 0.136], [0.231, 0.766, -0.047], 0.006, 0.006, blue, 7);
  pipe([0.218, 0.766, 0.005], [0.232, 0.766, -0.053], 0.007, 0.007, brass, 7);
  cyl(0.325, 0.757, 0.079, 0.052, 0.111, 0xede7d7, 0, 40);
  cyl(0.325, 0.868, 0.079, 0.046, 0.002, 0x301912, 0, 36);
  let prev = [0.368, 0.853, 0.079];
  for (let i = 1; i <= 12; i++) {
    let p = [
      0.367 + 0.043 * Math.sin(i * 0.2618),
      0.815 + 0.038 * Math.cos(i * 0.2618),
      0.079,
    ];
    pipe(prev, p, 0.0068, 0.0068, cream, 0, 9);
    prev = p;
  }
  for (let i = 0; i < 10; i++) {
    const p = (j, y) => [
      0.325 + 0.0525 * Math.sin((j - 5) * 0.187),
      y,
      0.079 + 0.0525 * Math.cos((j - 5) * 0.187),
    ];
    let base = mesh.data.length / 12;
    quad(
      p(i, 0.783),
      p(i + 1, 0.783),
      p(i + 1, 0.841),
      p(i, 0.841),
      0xffffff,
      5,
      10,
    );
    for (let q = 0; q < 4; q++)
      mesh.data[(base + q) * 12 + 6] =
        0.501 + (i + (q === 1 || q === 2 ? 1 : 0)) * 0.0248;
  }
  box(0.216, 0.772, -0.297, 0.274, 0.029, 0.063, 0x2a231d, 6);
  box(0.216, 0.818, -0.297, 0.256, 0.078, 0.012, brass, 7);
  tile(0.216, 0.817, -0.289, 0.244, 0.068, 4);
  return { ...mesh.pack(), startOfCasters };
}

// Independent piece of geometry so the card can slide beneath the folder.
function officeCard() {
  const mesh = officeMesh();
  mesh.box(-0.178, 0.7668, -0.079, 0.082, 0.002, 0.118, 0xe31722, 0, 0.214);
  const card = mesh.pack(),
    original = card.data.slice();
  card.slide = (fraction) => {
    const f = fraction * fraction * (3 - 2 * fraction);
    for (let i = 0; i < card.data.length; i += 12) {
      card.data[i] = original[i] + 0.093 * f;
      card.data[i + 2] = original[i + 2] + 0.09 * f;
    }
  };
  return card;
}
