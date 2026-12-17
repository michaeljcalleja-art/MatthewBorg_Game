// Repeated parts are built just once and positioned by the site survey.
function buildCentenary(v) {
  const {
    s,
    block: B,
    panel: P,
    sheet: Q,
    floor: F,
    beam: L,
    post: T,
    group: G,
    template,
    emit,
    mat: M,
    white: W,
    steel: S,
    slate: D,
    rand,
    tint,
  } = v;
  const { pitch: p, stand: a, dugout: d, perimeter: e } = s,
    pi = Math.PI,
    r = pi / 2;
  const black = 0x1a2024,
    light = 0xd1d6d4,
    red = 0xb5272a;
  const box = (x, y, z, w, h, l, c, k = 0) => B(x, y + h / 2, z, w, h, l, c, k);
  const quad = (u, v, w, c, m = 0) => {
    const { sub, unit, cross } = OfficeMath,
      X = sub(v, u),
      Y = sub(w, u);
    emit("tri", u, X, Y, unit(cross(X, Y)), c, m);
  };
  const sides = [-1, 1];
  const half = p.length / 2,
    sideline = p.width / 2;
  G("field");
  F(0, 0, 0, e.fenceX * 2, a.front * 2, 0x3f833b, M.turf);
  // Paint is integrated into the pitch shader so lines narrower than one
  // pixel at seated height remain continuous across the field.
  function goal(x, z, dir, scale = 1) {
    let [mouth, h, depth, thick] = p.goal;
    mouth *= scale;
    h *= scale;
    depth *= scale;
    const rear = x + dir * depth;
    for (let i of sides) {
      let Z = z + i * (mouth + thick) * 0.5;
      T(x, 0, Z, h + 0.09, thick / 2, W, M.paint);
      T(rear, 0, Z, h, 0.029, light);
      L([x, h + 0.04, Z], [rear, h, Z], 0.036, W);
      L([x, 0.03, Z], [rear, 0.03, Z], 0.04, W);
      P((x + rear) / 2, h * 0.5, Z, depth, h, 0xfaf9eb, M.net, 0, 1);
    }
    for (let X of [x, rear])
      L(
        [X, h + 0.05, z - mouth / 2 - 0.093],
        [X, h + 0.05, z + mouth / 2 + 0.093],
        X === x ? thick / 2 : 0.032,
        W,
        M.paint,
      );
    P(rear, h * 0.5, z, mouth, h, W, M.net, r, 1);
    F((x + rear) * 0.5, h, z, depth, mouth, W, M.net, 1);
  }
  for (let j of sides) {
    goal(j * half, 0, j);
    for (let i of sides) {
      const X = j * half,
        Z = i * sideline;
      T(X, 0, Z, p.flag, 0.022, 0xf8f8f5);
      quad(
        [X, p.flag, Z],
        [X + 0.44, p.flag - 0.09, Z - 0.22],
        [X, p.flag - 0.32, Z],
        0xff5822,
      );
    }
  }
  const [apron, apronEnd, kerb] = p.apron;
  F(
    0,
    0.018,
    (apron + apronEnd) / 2,
    2 * e.fenceX,
    apronEnd - apron,
    0xa44a3f,
    M.apron,
  );
  box(0, 0, apronEnd - 0.178, 2 * e.fenceX, kerb, 0.345, 0x86847b, M.concrete);
  let [tw, , , sideZ] = p.technical;
  F(
    0,
    0.016,
    -(sideZ + p.zone[2]) / 2,
    2 * tw,
    sideZ - p.zone[2],
    0xb65f64,
    M.apron,
  );
  for (let j of sides) {
    for (let i = p.zone[0]; i < p.zone[1]; i += 0.81)
      F(j * i, 0.03, -p.zone[2], 0.45, 0.081, W, M.lines);
    for (let x of p.zone.slice(0, 2))
      for (let i = p.zone[2]; i < p.zone[3]; i += 0.81)
        F(j * x, 0.03, -i, 0.081, 0.44, W, M.lines);
  }
  // The distant stand stays inexpensive. Each dugout chair has a continuous
  // moulded pan and lumbar curve with returned edges and a rolled front.
  template("bucket", (m) => {
    m.box(0, 0.64, 0.03, 0.98, 0.123, 0.78, W);
    m.box(0, 0.34, 0.13, 0.17, 0.63, 0.39, W);
    function edge(u, b) {
      return [
        u * 0.496,
        0.69 + b * (0.74 - 0.102 * u ** 4),
        0.36 + 0.125 * b - 0.22 * u * u,
      ];
    }
    for (let i of [-1, 0])
      m.quad(edge(i, 0), edge(i + 1, 0), edge(i + 1, 1), edge(i, 1), W);
  });
  template("chair", (m) => {
    const { sub, unit, cross } = OfficeMath;
    const profile = [
      // height, depth, half width, side rise, back wrap
      [0.61, -0.37, 0.43, 0.045, 0.041],
      [0.638, -0.413, 0.456, 0.044, 0.049],
      [0.688, -0.399, 0.478, 0.051, 0.044],
      [0.716, -0.32, 0.488, 0.063, 0.028],
      [0.69, -0.045, 0.49, 0.093, 0.025],
      [0.683, 0.191, 0.491, 0.11, -0.069],
      [0.713, 0.306, 0.49, 0.094, -0.146],
      [0.798, 0.359, 0.484, 0.045, -0.178],
      [0.962, 0.352, 0.477, 0.017, -0.158],
      [1.223, 0.441, 0.459, -0.024, -0.157],
      [1.385, 0.46, 0.45, -0.083, -0.155],
      [1.418, 0.469, 0.412, -0.084, -0.126],
      [1.418, 0.506, 0.41, -0.083, -0.124],
      [1.393, 0.524, 0.41, -0.083, -0.124],
    ];
    const segments = 14,
      stride = segments + 1,
      edges = [];
    const at = (i, j) => {
      const [y, z, w, rise, wrap] = profile[j];
      const u = (i / segments) * 2 - 1;
      return [
        u * w,
        y + rise * (0.52 * u ** 2 + 0.48 * u ** 6),
        z + wrap * u ** 2,
      ];
    };
    for (let j = 0; j < profile.length; j++)
      for (let i = 0; i <= segments; i++) {
        const a = at(i, j),
          du = sub(at(i + 1, j), at(i - 1, j)),
          dv = sub(
            at(i, Math.min(j + 1, profile.length - 1)),
            at(i, Math.max(j - 1, 0)),
          ),
          n = unit(cross(dv, du));
        const v = m.vertex(a, n, W);
        if (i && j)
          m.indices.push(
            v - stride - 1,
            v - 1,
            v,
            v - stride - 1,
            v,
            v - stride,
          );
        if (!j || (i && i !== segments)) continue;
        const b = at(i, j - 1);
        const reverse = ([x, y, z]) => [x * 0.964, y - 0.018, z + 0.028];
        edges.push([a, b, reverse(b), reverse(a)]);
        // Keep a regular vertex grid for indexed strips. Return faces
        // are appended once the main shell is complete.
      }
    for (const edge of edges) m.quad(...edge, W);
    m.box(0, 0.619, 0.002, 0.724, 0.105, 0.459, W);
  });
  // South stand, in ascending height.
  const wall = a.front,
    deck = a.podium,
    hall = wall + a.depth / 2;
  G("podium");
  box(0, 0, hall, a.length, deck, a.depth, 0x95999c, M.concrete);
  box(0, deck - 0.153, wall - 0.076, a.length, 0.166, 0.31, 0x707779, M.steel);
  let [ww, wh, wy, spacing, bars] = a.barred;
  for (let k = -20; k <= 20; k++) {
    let x = k * spacing;
    if (!k || a.doors.some((q) => Math.abs(q - x) < 0.97)) continue;
    B(x, wy, wall - 0.027, ww + 0.14, wh + 0.12, 0.112, 0x555652);
    P(x, wy, wall - 0.092, ww, wh, 0x373d3e);
    B(x, wy - wh / 2, wall - 0.096, ww + 0.19, 0.073, 0.21, 0x787b74);
    for (let i = 0; i < bars; i++)
      B(
        x + ww * ((i + 0.5) / bars - 0.5),
        wy,
        wall - 0.12,
        0.033,
        wh,
        0.03,
        0x767978,
        M.steel,
      );
  }
  for (let x of [0, ...a.doors]) {
    let w = x ? 1.14 : a.gate[0],
      h = x ? 2.13 : a.gate[1];
    box(x, 0, wall - 0.043, w + 0.19, h + 0.066, 0.095, 0x555757);
    box(x, 0, wall - 0.096, w, h, 0.07, x ? 0x493d31 : 0x17181b);
    for (let j = 0; j < (x ? 6 : 20); j++)
      box(x - w / 2 + j * 0.16, 0, wall - 0.151, 0.023, h, 0.03, 0x59554e);
    box(x, 0, wall - 0.154, 0.065, h, 0.031, D);
    if (!x) B(0, 1.15, wall - 0.172, w, 0.065, 0.054, 0x545758);
  }
  for (let x of a.fire) {
    B(x, 1.16, wall - 0.148, 0.366, 0.771, 0.243, red, M.paint);
    B(x, 1.31, wall - 0.275, 0.236, 0.156, 0.02, W);
  }
  const [rail, rung, bar] = a.glass;
  P(0, deck + rail / 2, wall - 0.115, a.length, rail, 0xb1ccd0, M.glass);
  for (let x = -a.length / 2; x <= a.length / 2; x += rung)
    T(x, deck - 0.035, wall - 0.162, rail + 0.055, bar, 0x727d7e);
  B(0, deck + rail, wall - 0.149, a.length, 0.066, 0.083, S, M.steel);
  const [depth, rise] = a.step,
    [vipW, lower, vipTop, vipDepth] = a.vip;
  const [roofWidth, lip, span, height, fascia] = a.roof;
  const top = deck + rise * a.rows,
    first = wall + a.aisleStart;
  box(
    0,
    deck,
    wall + a.depth - 0.23,
    a.length,
    top - deck + 0.61,
    0.34,
    0x5b6066,
    M.concrete,
  );
  const counts = [],
    full = a.blockPitch * a.blocks;
  for (let row = 0; row < a.rows; row++) {
    let y = deck + row * rise,
      z = first + row * depth;
    B(0, y, z + depth * 0.5, full + 0.35, 0.046, depth, 0x65676b, M.concrete);
    box(0, y, z + depth, full + 0.35, rise, 0.055, 0x424448, M.concrete);
    for (let i = 0; i <= a.blocks; i++) {
      let x = (i - a.blocks / 2) * a.blockPitch;
      box(
        x,
        y,
        z + 0.75 * depth,
        a.blockPitch - a.seats * a.seatPitch,
        rise * 0.5,
        depth * 0.5,
        0x898b8b,
        M.concrete,
      );
    }
  }
  for (let b = 0; b < a.blocks; b++) {
    const center = (b + 0.5 - a.blocks / 2) * a.blockPitch;
    G("terrace" + Math.floor(b / 4));
    const rows = Math.abs(center) < vipW * 0.5 ? lower : a.rows;
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < a.seats; i++) {
        let x = center + (i - (a.seats - 1) * 0.5) * a.seatPitch,
          y = deck + rise * j,
          z = first + (j + 0.57) * depth;
        let t = rand(),
          id = 0;
        while (id < 5 && (t -= a.fractions[id]) > 0) id++;
        const col = parseInt(a.seatColors[id].slice(1), 16);
        B(
          x,
          y,
          z,
          a.bucket[0],
          a.bucket[1],
          a.bucket[2],
          tint(col, 0.82 + rand() * 0.245),
          M.seat,
          0,
          "bucket",
        );
        counts.push([x, y, z, rand(), rand()]);
      }
  }
  G("crowd");
  let attendance =
    typeof Look === "undefined" ? a.seatingFraction : Look.cfg.centenaryCrowd;
  for (let [x, y, z, u, v] of counts) {
    let cluster =
      0.8 + 0.32 * Math.sin(x * 1.77 + 0.25 * z) + 0.27 * Math.sin(z * 3);
    if (
      u <
      attendance *
        (attendance > 0.6
          ? 1
          : Math.abs(x) < roofWidth * 0.5
            ? 1.79
            : z > first + depth * 2
              ? 0.04
              : 0.26) *
        cluster
    )
      P(x, y + 0.779, z - 0.112, 0.58, 1.07, W, M.fan, 0, Math.floor(v * 12));
  }
  G("press");
  const press = first + lower * depth,
    low = deck + lower * rise;
  box(0, low, press + 2.47, vipW, vipTop - low, 4.42, 0x626e74, M.concrete);
  for (let j of [0, 1]) {
    let y = low + 0.98 + j * vipDepth,
      w = j ? 4.98 : vipW - 0.45,
      z = press - (j ? 0.39 : 0.14);
    B(0, y, z, w + 0.22, 1.39, 0.167, 0x454d54);
    P(0, y, z - 0.105, w, 1.196, 0x4b5960, M.steel);
    P(0, y + 0.19, z - 0.109, w, 0.77, 0xbfced6, M.steel);
    for (let x = -w * 0.5; x <= w * 0.5; x += 1.144)
      B(x, y, z - 0.132, 0.054, 1.213, 0.056, D);
    B(0, y - 0.776, z - 0.071, w + 0.31, 0.174, 0.28, 0xafb1ad);
  }
  // Upper gallery and projecting broadcast booth, clear of the terrace.
  B(
    0,
    vipTop - 0.52,
    press - 0.21,
    vipW - 0.22,
    1.026,
    0.31,
    0x485058,
    M.steel,
  );
  for (let i = -3; i <= 3; i++) {
    P(
      i * 1.38,
      vipTop - 0.526,
      press - 0.381,
      1.31,
      0.812,
      i % 2 ? 0x8c9c9f : 0x697b80,
      M.steel,
    );
  }
  B(
    0,
    vipTop + 0.052,
    press - 0.22,
    vipW + 0.17,
    0.128,
    0.69,
    0xaaaead,
    M.paint,
  );
  B(0, vipTop + 0.484, press + 0.71, 4.96, 1.012, 2.69, 0x596268, M.concrete);
  P(0, vipTop + 0.394, press - 0.646, 4.45, 0.647, 0x343c42, M.steel);
  for (let i = -2; i <= 2; i++)
    B(0.9 * i, vipTop + 0.45, press - 0.664, 0.065, 0.798, 0.067, S);
  B(0, vipTop + 1, press + 0.61, 5.29, 0.14, 3.02, 0xabadab, M.steel);
  box(0, low, press - 0.223, 1.27, 2.105, 0.12, 0x202325);
  const [landing, deep, landY] = a.landing;
  B(0, landY - 0.29, press - 0.52, landing, 0.58, deep, 0xadaeab, M.concrete);
  for (let i of sides) {
    const x = i * landing * 0.5;
    for (let k = 0; k < 8; k++) {
      let u = (i * (k + 0.5) * landing) / 16,
        y = landY + 0.155 * k;
      box(
        u,
        landY - 0.04,
        press - 0.581,
        landing / 16,
        0.156 * (k + 1),
        deep * 0.72,
        0x777a7c,
      );
      T(u, y, press - 1.2, 0.823, 0.022, W);
    }
    L([0, landY + 0.77, press - 1.2], [x, landY + 2, press - 1.2], 0.037, W);
  }
  for (let i of sides) {
    box(
      i * (a.length - a.wing[0]) * 0.5,
      deck,
      hall,
      a.wing[0],
      a.wing[1] - deck,
      a.depth,
      0x8c9296,
      M.concrete,
    );
  }
  // Cantilever ends, triangulated webs, corrugations and arched centre.
  G("roof");
  let mid = lip + span * 0.5;
  B(0, height, mid, roofWidth, fascia, span, 0x565e60, M.roof);
  B(0, height - 0.16, lip, roofWidth, 0.095, 0.15, D, M.steel);
  for (let z = lip; z <= lip + span; z += 1.44)
    B(0, height - 0.285, z, roofWidth, 0.198, 0.19, 0x4e5352, M.steel);
  for (let x of a.columns) {
    let z = wall + 1.29;
    T(x, deck, z, height - deck, a.post, 0x757d7c);
    T(x, top, z + 7.57, height - top, a.post, 0x6b6f71);
    for (let i of sides)
      L([x, height - a.brace, z], [x + i * a.brace, height - 0.19, z], 0.061);
    B(x, height - 0.44, mid, 0.124, 0.184, span, D, M.steel);
  }
  for (let i of sides) {
    let x = i * roofWidth * 0.5;
    B(x, height - 0.621, mid, 0.092, 0.09, span, D, M.steel);
    for (let j = 0; j < 16; j++)
      L(
        [x, height - (j % 2 ? 0.62 : 0.12), lip + (j * span) / 16],
        [x, height - (j % 2 ? 0.12 : 0.62), lip + ((j + 1) * span) / 16],
        0.052,
        0x404951,
      );
  }
  const [vw, vh, n, poles] = a.vault;
  function crown(i, z) {
    let u = (2 * i) / n - 1;
    return [u * vw * 0.5, height + 0.176 + vh * (1 - u * u), z];
  }
  for (let i = 0; i < n; i++) {
    let A = crown(i, lip - 0.015),
      Z = crown(i + 1, lip - 0.015);
    Q(
      [(A[0] + Z[0]) * 0.5, (A[1] + Z[1]) * 0.5, mid],
      [Z[0] - A[0], Z[1] - A[1], 0],
      [0, 0, -span],
      0xbec1bf,
      M.steel,
    );
    for (let z of [lip, lip + span]) {
      let y = (A[1] + Z[1]) / 2;
      P(
        (A[0] + Z[0]) / 2,
        (y + height) * 0.5,
        z - 0.021,
        vw / n + 0.004,
        y - height + 0.061,
        0xc2c5be,
        M.paint,
      );
      L(crown(i, z - 0.035), crown(i + 1, z - 0.035), 0.056, light);
      if (!(i % 2))
        T(
          A[0],
          height + 0.14,
          z - 0.052,
          A[1] - height - 0.131,
          0.011,
          0x939b9c,
        );
    }
  }
  for (let i = 0; i < poles; i++) {
    let x = (i - (poles - 1) / 2) * 2.11;
    T(x, height + 1, lip + 2.17, a.antenna + 0.81, 0.028, light);
  }
  P(
    0,
    height + vh * 0.486,
    lip - 0.104,
    a.emblem * 1.61,
    a.emblem,
    0xe4e0d4,
    M.decal,
    pi,
    0,
  );
  B(0, 7.289, wall + a.depth, full, 0.85, 0.11, 0x4a5359);
  for (let i of sides)
    B(
      i * vipW * 0.39,
      low + vipDepth * 0.5,
      press - 0.16,
      2.01,
      0.097,
      0.193,
      light,
    );
  G("boundary");
  const [zWall, wallH, thick] = e.wall,
    [bw, bh, joint] = e.block;
  const [gate, gw, gh] = d.gate;
  box(0, 0, zWall - 0.029, e.fenceX * 2, wallH, thick, 0x948167, M.stone);
  for (let row = 0; row < wallH / bh - 0.2; row++) {
    for (let x = -e.fenceX + (row % 2) * bw * 0.5; x < e.fenceX; x += bw) {
      B(
        x,
        row * bh + bh / 2,
        zWall,
        bw - joint,
        bh - joint,
        thick + rand() * 0.018,
        tint(0xdac096, 0.917 + 0.151 * rand()),
        M.stone,
      );
    }
  }
  B(0, wallH, zWall, e.fenceX * 2, 0.121, 0.428, 0xc2b493, M.stone);
  box(gate, 0, zWall + 0.26, gw, gh, 0.129, 0x757b7a, M.steel);
  for (let x = 0; x < 9; x++)
    box(
      gate - gw / 2 + (gw * x) / 9,
      0.04,
      zWall + 0.338,
      0.014,
      gh - 0.08,
      0.018,
      D,
    );
  B(gate - 0.404, 1, zWall + 0.361, 0.269, 0.048, 0.041, D);
  const [binW, binH, binD] = d.bin;
  for (let x of d.bins) {
    let z = zWall + 0.52;
    B(x, binH * 0.54, z, binW, binH * 0.87, binD, 0x25292c, M.steel);
    B(x, binH, z, binW + 0.062, 0.115, binD + 0.062, 0x151a1a);
    for (let i of sides)
      L(
        [x + i * 0.19, 0.105, z - 0.18],
        [x + i * 0.275, 0.105, z - 0.18],
        0.104,
        0x101314,
      );
  }
  const [adW, adH, run, goalEnd] = e.board;
  let slot = 0;
  for (let i of sides) {
    for (let j = 0; j < 9; j++) {
      const x = i * (tw + (j + 0.5) * adW);
      B(x, adH / 2, run - 0.044, adW, adH, 0.088, D);
      P(x, adH / 2, run + 0.031, adW - 0.016, adH, W, M.board, 0, ++slot);
    }
    for (let j = 0; j < 16; j++) {
      const z = (j - 7.5) * adW;
      B((goalEnd + 0.05) * i, adH / 2, z, 0.088, adH, adW, D);
      P(
        i * (goalEnd - 0.031),
        adH / 2,
        z,
        adW - 0.016,
        adH,
        W,
        M.board,
        -i * r,
        ++slot,
      );
    }
    const x = i * e.fenceX,
      H = e.netHeight;
    P(x, H / 2, 0, 2 * 37.44, H, 0x7f8784, M.net, r);
    P(x - i * 0.042, 1.37, 0, 74.81, 2.74, 0x565d60, M.chain, r);
    if (i > 0) {
      box(x + 0.12, 0, 0, 0.123, e.blueHeight, 73.5, 0xb0bfca, M.roof);
      for (let j = -36; j <= 36; j += 2)
        T(x - 0.03, 0, j, e.blueHeight, 0.038, S);
      box(x - 1, 0, 33, 4.1, 5.15, 6.05, 0x97a9b5, M.roof);
    }
    for (let j = -6; j <= 6; j++)
      T(x, 0, j * e.poleSpacing, H + 0.18, 0.066, light);
    for (let y of [2.65, H * 0.59, H])
      L([x, y, -37.11], [x, y, 37.11], 0.026, S);
    box(i * 59.97, -0.014, -1.01, 2, 0.02, 75, 0xc0b49d, M.concrete);
  }
  for (let [x, z] of e.spares) goal(x, z, Math.sign(x), 0.67);
  G("perimeterNet");
  const stop = e.fenceZ;
  P(0, e.netHeight / 2, stop, 2 * e.fenceX, e.netHeight, 0x707a73, M.net);
  P(0, wallH + 1.05, stop + 0.037, 2 * e.fenceX, 2.16, 0x5e6965, M.chain);
  for (let j = -10; j <= 10; j++) {
    T(j * e.poleSpacing, 0, stop, e.netHeight + 0.184, 0.057, S);
    T((j + 0.5) * e.poleSpacing, wallH, zWall, 2.37, 0.027, D);
  }
  for (let sign of sides) {
    P(
      sign * e.fenceX,
      e.netHeight / 2,
      -38.34,
      2.1,
      e.netHeight,
      0x707a73,
      M.net,
      r,
    );
  }
  for (let y of [wallH + 2.14, e.netHeight * 0.65, e.netHeight])
    L([-e.fenceX, y, stop], [e.fenceX, y, stop], 0.019, D);
  // Scoreboard and the independent fourth official shelter.
  G("score");
  const [sx, sz, sw, sh, bottom, sd] = d.screen,
    front = sz + sd * 0.5;
  const magenta = 0xbe2474;
  for (let i of sides)
    T(sx + i * (sw * 0.5 - 0.18), 0, sz, bottom + 0.13, 0.108, 0x606872);
  box(sx, bottom, sz, sw, sh, sd, magenta, M.paint);
  let [ew, eh] = d.display;
  B(
    sx,
    bottom + sh * 0.648,
    front + 0.03,
    ew + 0.269,
    eh + 0.197,
    0.115,
    black,
  );
  P(sx, bottom + sh * 0.648, front + 0.124, ew, eh, W, M.screen);
  P(sx, bottom + 0.98, front + 0.036, 3.23, 1.42, W, M.decal, 0, 1);
  B(
    0,
    d.banner[1] * 0.5,
    d.banner[2] - 0.061,
    d.banner[0],
    d.banner[1],
    0.058,
    0x524b4b,
  );
  P(
    0,
    d.banner[1] * 0.5,
    d.banner[2] - 0.122,
    d.banner[0],
    d.banner[1],
    W,
    M.decal,
    pi,
    2,
  );
  P(
    0,
    d.banner[1] * 0.5,
    d.banner[2],
    d.banner[0],
    d.banner[1],
    W,
    M.decal,
    0,
    2,
  );
  const [fw, fd, fh] = d.fourth;
  B(0, fh, d.seatZ, fw, 0.083, fd, 0xbabfc0, M.shell);
  for (let j of sides)
    T(j * (fw / 2 - 0.03), 0, d.seatZ - 0.593, fh, 0.047, light);
  B(0, 0.546, d.seatZ, fw - 0.25, 0.12, 0.48, D);
  for (let j of sides) {
    T(j * 1.14, 0.02, d.seatZ, 0.531, 0.055, S);
    B(j * 1.14, 0.06, d.seatZ, 0.126, 0.083, 0.79, S, M.steel);
    L(
      [j * (fw / 2 - 0.03), fh - 0.058, d.seatZ - 0.593],
      [j * (fw / 2 - 0.03), fh - 0.058, d.seatZ + 0.7],
      0.032,
      S,
    );
  }
  for (let j = -1; j <= 1; j++)
    B(
      j * 0.68,
      0.047,
      d.seatZ,
      0.57,
      0.57,
      0.53,
      0x773d4e,
      M.seat,
      pi,
      "chair",
    );
  G("kit");
  template("drum", (m) =>
    m.pipe([0, -0.5, 0], [0, 0.5, 0], 1, 1, W, 0, 14, true),
  );
  for (let index = 0; index < 2; index++) {
    let center = d.centres[index],
      back = d.front - d.depth,
      cy = d.height - d.curveRadius;
    G("bench" + index);
    let skin = (j) => {
      let a = (j / d.curveSteps) * r;
      return [
        cy + d.curveRadius * Math.sin(a),
        back + d.curveRadius * (1 - Math.cos(a)),
      ];
    };
    // The shelter is unsealed at the front. Draw both sides of the perspex.
    P(center, cy * 0.5, back, d.length, cy, 0x91b6bf, M.shell);
    for (let j = 0; j < d.curveSteps; j++) {
      let [y, z] = skin(j),
        [Y, Z] = skin(j + 1);
      Q(
        [center, (y + Y) / 2, (z + Z) / 2],
        [d.length, 0, 0],
        [0, Y - y, Z - z],
        0x88aebc,
        M.shell,
      );
    }
    F(
      center,
      d.height,
      d.front - (d.depth - d.curveRadius) / 2,
      d.length,
      d.depth - d.curveRadius,
      0x8eb6c0,
      M.shell,
    );
    for (let sign of sides) {
      let x = center + (sign * d.length) / 2;
      P(x, cy / 2, back + d.depth * 0.5, d.depth, cy, 0xacc7c9, M.shell, r);
      P(
        x,
        cy + d.curveRadius / 2,
        d.front - (d.depth - d.curveRadius) / 2,
        d.depth - d.curveRadius,
        d.curveRadius,
        0xacc7c9,
        M.shell,
        r,
      );
      for (let j = 0; j < d.curveSteps; j++)
        quad(
          [x, cy, back + d.curveRadius],
          [x, ...skin(j)],
          [x, ...skin(j + 1)],
          0x96b3bd,
          M.shell,
        );
      T(x, 0, d.front, d.height, 0.035, light);
      B(x, 0.137, back + d.depth * 0.5, 0.064, 0.133, d.depth, light, M.steel);
    }
    for (let i = 0; i < d.posts; i++) {
      const x = center + d.length * (i / (d.posts - 1) - 0.5),
        radius = d.steel * 0.58;
      T(x, 0.013, back, cy, radius, light);
      for (let k = 0; k < d.curveSteps; k++)
        L([x, ...skin(k)], [x, ...skin(k + 1)], radius, light);
      L(
        [x, d.height, back + d.curveRadius],
        [x, d.height, d.front],
        radius,
        light,
      );
      for (let y of [0.25, 0.85, cy]) {
        B(x, y, back + 0.018, 0.088, 0.115, 0.029, S, M.steel);
        for (const dy of [-0.033, 0.033]) {
          L(
            [x, y + dy, back + 0.031],
            [x, y + dy, back + 0.041],
            d.bolt * 1.4,
            D,
          );
          L(
            [x, y + dy, back + 0.038],
            [x, y + dy, back + 0.048],
            d.bolt,
            light,
          );
        }
      }
      B(x, 0.04, back, 0.171, 0.05, 0.213, S, M.steel);
    }
    for (let [y, z] of [
      [0.14, back],
      [cy, back],
      skin(9),
      [d.height, d.front],
      [d.height, back + d.curveRadius],
    ]) {
      B(center, y, z, d.length + 0.043, 0.044, 0.053, 0xc6c9c7, M.steel);
      B(center, y - 0.026, z, d.length, 0.008, 0.045, D, M.rubber);
      B(center, y + 0.019, z + 0.027, d.length, 0.006, 0.003, W, M.steel);
    }
    B(center, 0.306, d.seatZ, d.length - 0.19, 0.112, 0.203, D, M.steel);
    B(center, 0.155, d.seatZ - 0.456, d.length - 0.16, 0.23, 0.036, 0x8a4353);
    for (let j = 0; j < d.seats; j++) {
      let x = center + (j - (d.seats - 1) * 0.5) * d.seatPitch;
      B(
        x,
        0.052,
        d.seatZ,
        ...d.seat,
        tint(0xbd4d62, 0.8 + rand() * 0.27),
        M.seat,
        pi,
        "chair",
      );
      B(x, 0.164, d.seatZ, 0.094, 0.314, 0.178, D, M.steel);
      B(x, 0.034, d.seatZ, 0.148, 0.036, 0.245, black, M.steel);
      F(x, 0.018, d.seatZ, 0.431, 0.534, 0x411925, M.shade);
      // Leave space for the knees and feet of each animated player.
      const aisle = x + d.seatPitch * 0.5;
      if (j % 3 === 2 && j % 4 !== 1 && j < d.seats - 1) {
        const [rad, h] = d.bottle,
          bz = d.seatZ + 0.118;
        const bottle = (lo, hi, r, color, surface = M.paint) =>
          B(
            aisle,
            0.017 + 0.5 * (lo + hi) * h,
            bz,
            rad * r,
            (hi - lo) * h,
            rad * r,
            color,
            surface,
            0,
            "drum",
          );
        bottle(0, 0.82, 1, 0xc0dfeb, M.steel);
        bottle(0.055, 0.096, 1.05, 0x6da6b6);
        bottle(0.217, 0.594, 1.029, 0x1e6b9b);
        bottle(0.52, 0.569, 1.035, W);
        bottle(0.79, 0.856, 0.91, 0x88afba, M.steel);
        bottle(0.85, 0.895, 0.73, 0xa9d2df);
        bottle(0.89, 0.959, 0.68, 0x003e62);
        bottle(0.95, 1, 0.419, 0xf17327);
        F(aisle, 0.02, bz, 0.17, 0.18, black, M.shade);
      }
      if (j % 4 === 1) {
        const [w, h, l] = d.bag,
          Z = d.seatZ + 0.006;
        const width = w * 0.93,
          depth = l * 0.48;
        B(
          aisle,
          0.018 + h * 0.45,
          Z,
          width,
          h * 0.9,
          depth * 2,
          0x22334c,
          M.rubber,
        );
        B(
          aisle,
          0.021 + h * 0.39,
          Z + depth,
          width * 0.89,
          h * 0.55,
          0.027,
          0x374963,
          M.rubber,
        );
        B(
          aisle,
          0.021 + h * 0.649,
          Z + depth + 0.014,
          width * 0.834,
          0.008,
          0.004,
          0x80969b,
          M.steel,
        );
        for (const sign of sides) {
          const X = aisle + sign * 0.117;
          B(
            X,
            0.129,
            Z,
            0.034,
            h * 0.916,
            depth * 2 + 0.038,
            0x101623,
            M.rubber,
          );
        }
        B(aisle, 0.233, Z + depth + 0.028, 0.256, 0.02, 0.021, black);
        F(aisle, 0.019, Z, 0.79, 0.506, black, M.shade);
      }
    }
  }
}
