// Deterministic wavy locks. Use the same head-local transform as the cranium.
// U is strand cross-section, V runs from the buried root to the tip.
function presidentDetails() {
  const m = officeMesh(),
    { vertex, indices, pipe, round } = m;
  const { unit } = OfficeMath;
  let seed = 7164;
  function rnd() {
    return (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  }
  const tau = Math.PI * 2;
  // Hooks, hinge blocks, pads, rectangular rims and optically clear inserts.
  const metal = 0x251e1a;
  for (const side of [-1, 1]) {
    const centre = vertex(
      [0.0313 * side, -0.132, 1.685],
      [side * 0.14, -1, 0],
      0xffffff,
      14,
    );
    let last, previous;
    for (let i = 0; i <= 36; i++) {
      const a = (tau * i) / 36;
      const x =
        side *
        (0.0313 +
          0.024 * Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.45);
      const z =
        1.6845 + 0.014 * Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** 0.52;
      const point = [
        x,
        -0.1335 + 0.0115 * (x / 0.06) ** 2 + (0.002 * (1.686 - z)) / 0.016,
        z,
      ];
      const k = vertex(point, [x * 3.1, -1, 0.16], 0xffffff, 14);
      if (last) {
        pipe(last, point, 0.00103, 0.00103, metal, 15, 7, false);
        indices.push(centre, previous, k);
      }
      last = point;
      previous = k;
    }
    round(side * 0.009, -0.13, 1.679, 0.002, 0.0058, 0.004, 0x806552, 15, 8);
    const arm = [
      [0.055, -0.124, 1.691],
      [0.063, -0.118, 1.691],
      [0.073, -0.079, 1.69],
      [0.081, -0.029, 1.685],
      [0.081, -0.01, 1.678],
      [0.079, 0.004, 1.66],
    ];
    for (let i = 1; i < arm.length; i++) {
      const a = arm[i - 1].slice(),
        b = arm[i].slice();
      a[0] *= side;
      b[0] *= side;
      pipe(
        a,
        b,
        i === 1 ? 0.0025 : 0.0016,
        i === 1 ? 0.0029 : 0.00165,
        metal,
        15,
        8,
      );
    }
    round(side * 0.061, -0.12, 1.691, 0.002, 0.003, 0.0013, 0xb6a084, 15, 8);
  }
  pipe(
    [-0.008, -0.133, 1.691],
    [0, -0.134, 1.692],
    0.0013,
    0.0013,
    metal,
    15,
    8,
  );
  pipe(
    [0.008, -0.133, 1.691],
    [0, -0.134, 1.692],
    0.0013,
    0.0013,
    metal,
    15,
    8,
  );
  function scalp(u, theta, extra = 0) {
    const s = Math.sin(u),
      c = Math.cos(u),
      a = Math.sin(theta),
      b = Math.cos(theta);
    const lift =
      0.0022 * Math.cos(u * 11 + theta * 6) * a +
      0.003 * Math.sin(u * 6 - theta * 2) * a;
    const d = extra + lift;
    const point = [
      (0.086 + d) * s * a - 0.003 * (1 - a),
      -0.017 - (0.109 + d) * c * a,
      1.709 + (0.104 + d) * b + 0.004 * s * a,
    ];
    return [point, unit([s * a, -c * a, b])];
  }
  function edge(u) {
    const c = Math.cos(u);
    return (
      2.376 -
      1.129 * Math.max(0, c) ** 0.99 -
      0.082 * Math.sin(3 * u + 0.2) -
      0.024 * Math.sin(7 * u)
    );
  }
  for (let i = 0; i <= 19; i++)
    for (let j = 0; j <= 60; j++) {
      const u = (tau * j) / 60,
        phi = (i / 19) * (edge(u) - 0.2 - 0.16 * Math.max(0, Math.cos(u)));
      const [p, n] = scalp(u, phi, -0.001);
      const k = vertex(
        p,
        n,
        0x261e19,
        1,
        0.135 + 0.05 * Math.sin(u),
        0.072 + (0.102 * i) / 19,
      );
      if (i && j) indices.push(k - 62, k - 61, k, k - 62, k, k - 1);
    }
  // Interleaved bands overlap from nape to crown. The texture of each card
  // is generated in the shader so the fine strands survive a close zoom.
  for (let layer = 0; layer < 5; layer++)
    for (let i = 0; i < 116; i++) {
      const u = (tau * (i + rnd())) / 116,
        limit = edge(u),
        fringe = Math.max(0, Math.cos(u)) ** 6;
      const stop =
        limit * (1 - 0.18 * layer) + 0.175 * (rnd() - 0.5) + 0.012 * fringe;
      const start = Math.max(-0.15, stop - 0.49 - rnd() * 0.44);
      const w = 0.043 + rnd() * 0.045,
        bend = (rnd() - 0.46) * 0.26 + fringe * 0.71;
      const col = [
        0x30231c, 0x382a23, 0x241914, 0x251c19, 0x483831, 0x352921, 0x211a16,
      ][Math.floor(rnd() * 7)];
      const curl = rnd() * tau;
      for (let s = 0; s <= 5; s++) {
        const t = s / 5;
        const phi = start + (stop - start) * t;
        const wave = Math.sin(t * Math.PI);
        const theta =
          u + bend * (t - 1) + 0.072 * Math.sin(t * 5 + curl) * wave;
        const thick =
          0.005 +
          0.005 * wave +
          0.002 * Math.cos(curl) -
          0.01 * (1 - t) ** 4 -
          0.005 * t ** 5;
        for (let e of [-1, 1]) {
          const [p, n] = scalp(
            theta + e * w * (1 - 0.75 * t ** 5),
            phi,
            thick + 0.003 * e * Math.sin(curl + 3 * t),
          );
          const k = vertex(p, n, col, 13, (e + 1) * 0.5, t);
          if (s && e === 1) indices.push(k - 3, k - 2, k, k - 3, k, k - 1);
        }
      }
    }
  return m.pack();
}

// Every facial lock is rooted in a specific triangle of the *animated* face.
// Roots inherit the exact final deformation, including the jaw and smoothing.
function presidentWhiskers(bind, tri) {
  const m = officeMesh(),
    roots = [],
    { vertex, indices } = m;
  let seed = 597;
  const random = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  for (let i = 0; i < tri.length; i += 3) {
    const ia = tri[i] * 11,
      ib = tri[i + 1] * 11,
      ic = tri[i + 2] * 11;
    if (bind[ia + 4] < 1 || bind[ia + 4] > 1.65) continue;
    const sub = (k) => [0, 1, 2].map((j) => bind[k + j] - bind[ia + j]);
    const area = Math.hypot(...OfficeMath.cross(sub(ib), sub(ic))) * 0.5;
    const count = Math.floor(area * 104000 + random());
    for (let j = 0; j < count; j++) {
      let a = random(),
        b = random();
      if (a + b > 1) {
        a = 1 - a;
        b = 1 - b;
      }
      const c = 1 - a - b;
      const at = (k) => a * bind[ia + k] + b * bind[ib + k] + c * bind[ic + k];
      const x = at(0),
        y = at(1),
        z = at(2),
        u = Math.abs(at(3) - 0.5),
        v = at(4) - 1,
        h = Math.abs(x);
      if (y > -0.027 || v > 0.535 || v < 0.327 || z < 1.536 || u > 0.225)
        continue;
      const lip = h < 0.031 && z > 1.613 && z < 1.636 - h * 0.18 && y < -0.12;
      if (
        !lip &&
        (z > 1.603 + Math.max(0, h - 0.018) * 0.8 + 0.012 * random() ||
          (z < 1.578 && y > -0.101 + 0.44 * h) ||
          (h < 0.026 && z > 1.599))
      )
        continue;
      const chin = h < 0.039 && z < 1.59;
      const gray = random() < (chin ? 0.29 : lip ? 0.075 : 0.068);
      const color = (
        gray
          ? [0x473e38, 0x564f49, 0x534a46, 0x726760]
          : [0x2d221e, 0x43332a, 0x352826, 0x251d1a]
      )[Math.floor(4 * random())];
      const len = lip ? 0.004 + random() * 0.005 : 0.008 + random() * 0.008;
      const width = lip ? 0.0012 : 0.00068 + random() * 0.00109;
      const lean = lip ? x * 0.19 : (random() - 0.5) * 0.007 - x * 0.067;
      roots.push([
        tri[i] * 12,
        tri[i + 1] * 12,
        tri[i + 2] * 12,
        a,
        b,
        c,
        width,
        len,
        lean,
      ]);
      for (let s = 0; s < 3; s++)
        for (let e = 0; e < 2; e++) {
          const k = vertex([0, 0, 0], [0, 0, 0], color, 16, e, s * 0.5);
          if (e && s) indices.push(k - 3, k - 2, k, k - 3, k, k - 1);
        }
    }
  }
  let out = m.pack();
  function update(d, right) {
    let p = 0;
    for (let j = 0; j < roots.length; j++) {
      const [a, b, c, wa, wb, wc, width, len, lean] = roots[j];
      const at = (k) => wa * d[a + k] + wb * d[b + k] + wc * d[c + k];
      const nx = at(3),
        ny = at(4),
        nz = at(5);
      const X = at(0),
        Y = at(1),
        Z = at(2);
      const dx = nz,
        dz = -nx;
      for (let s = 0; s < 3; s++) {
        const t = 0.5 * s,
          lift = len * (s === 0 ? -0.045 : s === 1 ? 0.26 : 0.3);
        for (let e = -1; e <= 1; e += 2) {
          const w =
            e * width * (0.66 + 0.37 * Math.sin(t * 3.14) - 0.54 * t * t) +
            Math.sin(j) * 0.00098 * (s === 1);
          const arr = out.data;
          arr[p] = X + lift * nx + dx * w + right[0] * lean * t;
          arr[p + 1] = Y + lift * ny - len * t * 0.72 + right[1] * lean * t;
          arr[p + 2] = Z + lift * nz + dz * w + right[2] * lean * t;
          arr[p + 3] = nx;
          arr[p + 4] = ny;
          arr[p + 5] = nz;
          p += 12;
        }
      }
    }
  }
  return { ...out, update };
}
