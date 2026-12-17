// Y up. +X and +Z have true bearings of 104.458 and 194.458 degrees.
// Mesh templates share the office's metre scale, vertex format and projection.
function centenaryScene(s = CentenarySpec) {
  const { add, sub, cross, unit, mul } = OfficeMath;
  const shapes = {},
    groups = new Map(),
    white = 0xffffff,
    steel = 0x93999e,
    slate = 0x393d42;
  const mat = {
    base: 0,
    steel: 1,
    paint: 2,
    glass: 3,
    shell: 4,
    seat: 5,
    turf: 6,
    rubber: 7,
    stone: 8,
    net: 9,
    chain: 10,
    trees: 11,
    screen: 12,
    board: 13,
    lamp: 14,
    decal: 15,
    roof: 16,
    apron: 17,
    concrete: 18,
    leaf: 19,
    ground: 20,
    lines: 21,
    shade: 22,
    cloud: 23,
    wood: 24,
    fan: 25,
  };
  let zone = "site",
    level = 0,
    seed = s.stand.seed;
  const rand = () => (seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296;
  const tint = (c, w) =>
    ((Math.min(255, (c >> 16) * w) | 0) << 16) |
    ((Math.min(255, ((c >> 8) & 255) * w) | 0) << 8) |
    (Math.min(255, (c & 255) * w) | 0);
  function template(key, build) {
    const mesh = officeMesh();
    build(mesh);
    shapes[key] = mesh.pack();
  }
  template("box", (m) => m.box(0, 0, 0, 1, 1, 1, white));
  template("bar", (m) =>
    m.pipe([0, -0.5, 0], [0, 0.5, 0], 1, 1, white, 0, 8, false),
  );
  template("post", (m) =>
    m.pipe([0, -0.5, 0], [0, 0.5, 0], 1, 0.63, white, 0, 12, true),
  );
  template("panel", (m) =>
    m.quad(
      [-0.5, -0.5, 0],
      [0.5, -0.5, 0],
      [0.5, 0.5, 0],
      [-0.5, 0.5, 0],
      white,
    ),
  );
  template("tri", (m) => {
    m.vertex([0, 0, 0], [0, 0, 1], white);
    m.vertex([1, 0, 0], [0, 0, 1], white);
    m.vertex([0, 1, 0], [0, 0, 1], white);
    m.indices.push(0, 1, 2);
  });
  const material = (colour, kind, slot) => [
    (colour >> 16) & 255,
    (colour >> 8) & 255,
    colour & 255,
    kind + slot / 1024,
  ];
  // Per instance: three local basis vectors, translation, RGB and surface slot.
  function emit(key, p, X, Y, Z, colour, kind = 0, slot = 0) {
    const alpha =
      kind === mat.shell || kind === mat.glass || kind === mat.shade;
    const name = [zone, key, level, alpha].join("/");
    if (!groups.has(name))
      groups.set(name, {
        zone,
        key,
        level,
        alpha,
        data: [],
        lo: [1e4, 1e4, 1e4],
        hi: [-1e4, -1e4, -1e4],
      });
    const set = groups.get(name);
    set.data.push(...X, ...Y, ...Z, ...p, ...material(colour, kind, slot));
    for (let i = 0; i < 3; i++) {
      let r = 0.52 * (Math.abs(X[i]) + Math.abs(Y[i]) + Math.abs(Z[i]));
      set.lo[i] = Math.min(set.lo[i], p[i] - r);
      set.hi[i] = Math.max(set.hi[i], p[i] + r);
    }
  }
  function block(x, y, z, w, h, d, col, k = 0, a = 0, key = "box", slot = 0) {
    const c = Math.cos(a),
      sn = Math.sin(a);
    emit(
      key,
      [x, y, z],
      [c * w, 0, -sn * w],
      [0, h, 0],
      [sn * d, 0, c * d],
      col,
      k,
      slot,
    );
  }
  function panel(x, y, z, w, h, col, k = 0, a = 0, slot = 0) {
    block(x, y, z, w, h, 1, col, k, a, "panel", slot);
  }
  function sheet(p, X, Y, col, k = 0, slot = 0) {
    emit("panel", p, X, Y, unit(cross(X, Y)), col, k, slot);
  }
  function floor(x, y, z, w, d, col, k = 0, slot = 0) {
    sheet([x, y, z], [w, 0, 0], [0, 0, -d], col, k, slot);
  }
  function beam(a, b, r, col = steel, k = mat.steel, key = "bar") {
    const Y = sub(b, a),
      X = unit(
        cross(
          Y,
          Math.abs(Y[1]) > 0.84 * Math.hypot(...Y) ? [1, 0, 0] : [0, 1, 0],
        ),
      ),
      Z = unit(cross(X, Y));
    emit(key, mul(add(a, b), 0.5), mul(X, r), Y, mul(Z, r), col, k);
  }
  function post(x, y, z, h, r, col = steel, k = mat.steel, key = "bar") {
    beam([x, y, z], [x, y + h, z], r, col, k, key);
  }
  function group(name, lod = 0) {
    zone = name;
    level = lod;
  }
  function chain(points, height, w, colour, y = 0, k = mat.stone) {
    for (let i = 1; i < points.length; i++) {
      const [x, z] = points[i - 1],
        [X, Z] = points[i],
        a = Math.atan2(z - Z, X - x);
      block(
        (x + X) / 2,
        y + height * 0.5,
        (z + Z) * 0.5,
        Math.hypot(X - x, Z - z),
        height,
        w,
        colour,
        k,
        a,
      );
    }
  }
  function tree(x, z, h, type = 0) {
    panel(
      x,
      h * 0.5,
      z,
      h * (type === 1 ? 0.31 : type === 2 ? 1.44 : 1.08),
      h,
      tint(0xeeeeef, 0.71 + rand() * 0.36),
      mat.trees,
      0,
      type * 4 + Math.floor(rand() * 4),
    );
  }
  function mast(x, z, h, main = false, aim = [0, 0]) {
    let a = Math.atan2(aim[0] - x, aim[1] - z),
      c = Math.cos(a),
      sn = Math.sin(a);
    const { bank, pole } = s.perimeter,
      scale = main ? 1 : h > 35 ? 1.49 : 0.54,
      w = bank[0] * scale,
      b = bank[1] * scale;
    post(x, 0, z, h, 0.985 * pole[1] * scale, 0xb2b2aa, mat.steel, "post");
    const tilt = 0.32,
      ct = Math.cos(tilt),
      st = Math.sin(tilt);
    const X = [c, 0, -sn],
      Y = [st * sn, ct, st * c],
      Z = [ct * sn, -st, ct * c];
    const mid = [x, h, z];
    emit("box", mid, mul(X, w), mul(Y, b), mul(Z, 0.24), 0x616464, mat.steel);
    sheet(
      add(mid, mul(Z, 0.128)),
      mul(X, w * 0.982),
      mul(Y, b * 0.96),
      white,
      mat.lamp,
    );
    if (main) {
      for (let i = 0; i < 2; i++)
        post(
          x + c * (i - 0.5) * 0.47,
          0,
          z - sn * (i - 0.5) * 0.47,
          h - 0.6,
          0.026,
          0x5f6262,
        );
      for (let i = 0; i < h - 2; i += 0.45)
        beam(
          [x - c * 0.241, i, z + sn * 0.241],
          [x + c * 0.241, i, z - sn * 0.241],
          0.019,
        );
    }
  }
  function rural() {
    const q = s.site,
      L = q.radius,
      R = q.ridgeDistance;
    group("horizon");
    floor(0, -0.16, 0, 2.25 * R, 2.25 * R, 0xa99c77, mat.ground);
    const point = (i, y) => {
      const a = ((i * q.ridgeStep - s.origin.bearing) * Math.PI) / 180;
      return [R * Math.cos(a), y, R * Math.sin(a)];
    };
    const alt = (i) =>
      R * Math.tan((q.ridgeDegrees[i % q.ridgeDegrees.length] * Math.PI) / 180);
    for (let i = 0; i < q.ridgeDegrees.length; i++) {
      let left = point(i, alt(i)),
        right = point(i + 1, alt(i + 1)),
        mid = mul(add(left, right), 0.5);
      const wall = [0, 92, 0];
      sheet(
        sub(mid, mul(wall, 0.5)),
        sub(right, left),
        wall,
        tint(0x7c8868, 0.95 + 0.08 * rand()),
        mat.ground,
      );
    }
    group("country");
    for (let i = 0; i < 142; i++) {
      let a = rand() * 6.283,
        r = L * (0.9 + rand() * 0.83),
        x = r * Math.cos(a),
        z = r * Math.sin(a);
      let h = Math.max(0.5, (-x * 0.038 + z * 0.013) * (0.36 + 0.46 * rand()));
      block(
        x,
        h / 2 - 0.22,
        z,
        38 + rand() * 50,
        h,
        29 + rand() * 55,
        tint(0xb5a578, 0.68 + 0.46 * rand()),
        mat.ground,
        0.1,
      );
      block(x, h - 0.27, z - 16, 42, 0.69, 0.55, 0xb6a88d, mat.stone);
      if (rand() < 0.17)
        block(x, h + 1.6, z, 10 + rand() * 16, 3.5, 9, 0xdccbaa, mat.stone);
      tree(x + 12, z - 15, h + 3 + rand() * 3, 2);
    }
    group("grounds");
    floor(0, -0.085, 0, L * 2, L * 2, 0xcaba98, mat.ground);
    for (let path of q.paths)
      chain(path, 0.05, 4.72, 0x908d82, -0.08, mat.concrete);
    for (let wall of q.walls) chain(wall, 1.88, 0.38, 0xcab78c);
    const [yardX, yardZ, yardW, yardD] = q.yard;
    floor(yardX, -0.018, yardZ, yardW, yardD, 0xd9cbb1, mat.ground);
    for (let [x, z, w, h, d] of [...q.buildings, q.kiosk]) {
      block(x, h * 0.5, z, w, h, d, 0xe0cfa9, mat.stone);
      block(x, h, z, w + 0.22, 0.27, d + 0.22, 0xddd3bf, mat.paint);
      for (let j = -w * 0.34; j < w * 0.41; j += 3.51)
        block(x + j, 1.8, z + d * 0.5, 1.51, 1.18, 0.08, 0x3d4645);
    }
    for (let [a, b, z, h, d] of [q.cypress, q.pines]) {
      for (let k = 0; k < (h > 5 ? 3 : 1); k++)
        for (let x = a; x < b; x += d * (0.8 + rand() * 0.53)) {
          tree(
            x,
            z - rand() * (h > 5 ? 13 : 1) - k * 14,
            h * (0.7 + 0.48 * rand()),
            h > 5 ? 0 : 1,
          );
        }
    }
    for (let j = 0; j < 93; j++) {
      tree(-208 + rand() * 17, rand() * 253 - 163, 5 + rand() * 8, 2);
      tree(rand() * 260 - 130, 82 + rand() * 24, 6 + rand() * 8);
    }
    let [cx, cz, ch, span] = q.crane;
    block(cx, ch * 0.5, cz, 0.68, ch, 0.74, 0xb59360);
    block(cx - span * 0.24, ch, cz, span, 0.61, 0.61, 0xb19976);
    beam([cx - span * 0.72, ch, cz], [cx, ch + 3.7, cz], 0.074);
    beam([cx + span * 0.22, ch, cz], [cx, ch + 3.7, cz], 0.074);
    block(cx + span * 0.2, ch - 0.6, cz, 2.5, 1.3, 1.33, 0xa99673);
    let [px, pz, w, d] = q.parking;
    floor(px, -0.024, pz, w, d, 0x847f76, mat.concrete);
    for (let i = 0; i < 28; i++) {
      let x = i * 3.52 - 51,
        z = pz + (i % 2 ? 6 : -4),
        c = [0x5f6268, 0xb2aca3, 0xbd5143, 0x25354a][i % 4];
      block(x, 0.65, z, 1.81, 0.72, 4, c, mat.paint);
      block(x, 1.21, z, 1.65, 0.56, 2.29, 0x50565a);
    }
    for (let [x, z, len, w, rot] of q.neighbours) {
      const W = rot ? w : len,
        D = rot ? len : w;
      floor(x, 0.009, z, W + 2, D + 2, 0x488344, mat.turf, 1);
      for (let sign of [-1, 1]) {
        floor(x, 0.017, z + (sign * D) / 2, W, 0.131, white);
        floor(x + (sign * W) / 2, 0.018, z, 0.131, D, white);
        for (let m of [-1, 1])
          post(x + sign * (W * 0.5 + 1), 0, z + (D * 0.5 + 1) * m, 5, 0.08);
        panel(x, 2.25, z + sign * (D * 0.5 + 1), W + 2, 4.5, 0x686f66, mat.net);
        panel(
          x + sign * (W * 0.5 + 1),
          2.25,
          z,
          D + 2,
          4.5,
          0x686f66,
          mat.net,
          Math.PI / 2,
        );
        const scale = len / 100;
        for (let j of [-1, 1]) {
          let u = (sign * len) / 2,
            v = j * 3.66 * scale;
          post(
            x + (rot ? v : u),
            0,
            z + (rot ? u : v),
            2.44 * scale,
            0.075,
            white,
          );
          floor(
            x + (rot ? j * 20 * scale : sign * (len / 2 - 8.25 * scale)),
            0.02,
            z + (rot ? sign * (len / 2 - 8.25 * scale) : j * 20 * scale),
            rot ? 0.139 : 16.5 * scale,
            rot ? 16.5 * scale : 0.139,
            white,
          );
        }
        floor(
          x + (rot ? 0 : sign * (len / 2 - 16.5 * scale)),
          0.02,
          z + (rot ? sign * (len / 2 - 16.5 * scale) : 0),
          rot ? 40 * scale : 0.135,
          rot ? 0.135 : 40 * scale,
          white,
        );
        block(
          x + (rot ? 0 : (sign * len) / 2),
          2.44 * scale,
          z + (rot ? (sign * len) / 2 : 0),
          rot ? 7.42 * scale : 0.115,
          0.115,
          rot ? 0.115 : 7.42 * scale,
          white,
        );
      }
      floor(x, 0.022, z, rot ? W : 0.125, rot ? 0.125 : D, white);
      for (let j = 0; j < 36; j++) {
        let a = (Math.PI * j) / 18,
          r = len * 0.0915;
        block(
          x + r * Math.sin(a),
          0.024,
          z + r * Math.cos(a),
          r * 0.18,
          0.018,
          0.134,
          white,
          0,
          a,
        );
      }
    }
    for (let [x, z] of q.shortMasts) mast(x, z, 15.8);
    group("national");
    let [nx, nz, nw, nd, nh] = q.national;
    for (let i = 0; i < 40; i++) {
      const a = (Math.PI * i) / 20,
        b = Math.sin(a),
        c = Math.cos(a),
        h = nh * (0.87 + 0.16 * Math.abs(b));
      block(
        nx + b * nw,
        h * 0.5,
        nz + c * nd,
        20,
        h,
        17,
        0xbba68f,
        mat.paint,
        a,
      );
      block(nx + b * nw, h, nz + c * nd, 21, 0.95, 24, 0x888b8c, mat.steel, a);
      block(
        nx + b * (nw + 8.5),
        h - 4,
        nz + c * (nd + 8.5),
        19,
        3.5,
        0.28,
        0x705c5a,
        0,
        a,
      );
    }
    for (let [x, z] of q.nationalLights)
      mast(x, z, q.nationalMastHeight, false, [nx, nz]);
    group("grounds");
    for (let i = 0; i < 16; i++)
      tree(-45 + i * 5 + rand() * 2, 63 + rand() * 5, 7.2 + rand() * 5, 2);
    for (let i = 0; i < 31; i++) {
      let x = -71 + rand() * 142,
        z = -57 - rand() * 49;
      block(
        x,
        0.39,
        z,
        4 + rand() * 9,
        0.79,
        0.69,
        tint(0xb8aa88, 1 + rand() * 0.11),
        mat.stone,
        rand() * 0.4 - 0.2,
      );
    }
    group("towers");
    for (let [x, z] of s.perimeter.masts) mast(x, z, s.perimeter.pole[0], true);
  }
  rural();
  const tools = {
    s,
    template,
    emit,
    block,
    panel,
    sheet,
    floor,
    beam,
    post,
    group,
    chain,
    tree,
    mast,
    mat,
    white,
    steel,
    slate,
    rand,
    tint,
  };
  if (typeof buildCentenary === "function") buildCentenary(tools);
  return {
    shapes,
    groups: [...groups.values()].map((b) => ({
      ...b,
      data: Float32Array.from(b.data),
    })),
    mat,
  };
}
