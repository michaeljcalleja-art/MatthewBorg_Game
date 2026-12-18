// Dark acetate, clear lenses and close-cropped hair all use the same head
// joint as the scalp. Work in bind-space millimetres until packing the rig.
// Negative U marks acetate (-1.05), pins (-2), lenses (-3) or hair (-5..-4).
function addMainHair(source, bone, glasses = true, quality = 2) {
  const { vertices: v, indices: tri } = source;
  const start = v.length / 11,
    verts = [],
    opaque = [],
    lenses = [];
  const acetate = -1.05;
  function vertex(x, y, z, u = acetate, t = 0.5) {
    const index = start + verts.length / 11;
    verts.push(x / 1000, y / 1000, z / 1000, u, t, bone, 1, 0, 0, 0, 0);
    return index;
  }
  const quad = (a, b, c, d) => opaque.push(a, b, c, a, c, d);
  // A shallow wrap around the brow places the front at the nose root.
  const depth = (x, z) => -133.7 + 11.6 * (x / 63) ** 2 - 0.043 * (z - 1684);
  const smoothBox = (x, power) => Math.sign(x) * Math.abs(x) ** power;
  // Closed rectangular sweeps around the bend over each ear.
  function strip(side, path, u = acetate) {
    let a;
    for (const [x, y, z, halfWidth, halfHeight] of path) {
      const i = vertex(side * (x - halfWidth), y, z - halfHeight, u);
      vertex(side * (x + halfWidth), y, z - halfHeight, u);
      vertex(side * (x + halfWidth), y, z + halfHeight, u);
      vertex(side * (x - halfWidth), y, z + halfHeight, u);
      if (a === undefined) quad(i, i + 1, i + 2, i + 3);
      else
        for (let j = 0; j < 4; j++)
          quad(a + j, i + j, i + ((j + 1) % 4), a + ((j + 1) % 4));
      a = i;
    }
    quad(a + 3, a + 2, a + 1, a);
  }
  function frame(side) {
    const n = [12, 24, 36][quality];
    const centre = quality ? vertex(side * 33.9, -132.3, 1683, -3) : 0;
    const stride = quality === 0 ? 2 : 5;
    const base = start + verts.length / 11;
    for (let i = 0; i < n; i++) {
      const t = (Math.PI * 2 * i) / n,
        a = smoothBox(Math.cos(t), 0.55),
        b = smoothBox(Math.sin(t), 0.61);
      // A heavier top bar, slight flare at each temple, gentler lower edge.
      const x = 33.9 + 27.35 * a + b * (0.16 + 3.05 * a),
        z = 1681.3 + 18.1 * b - 0.75 * a;
      const X = x + (2.55 + 0.86 * b) * a,
        Z = z + (3.48 + 1.42 * b) * b;
      const y = depth(x, z),
        Y = depth(X, Z);
      vertex(side * x, y - 1.6, z);
      vertex(side * X, Y - 1.6, Z);
      if (quality) {
        vertex(side * X, Y + 2.25, Z);
        vertex(side * x, y + 2.25, z);
        vertex(side * x, y, z, -3);
      }
      const k = base + stride * i,
        j = base + stride * ((i + 1) % n);
      quad(k, k + 1, j + 1, j);
      if (quality) {
        quad(k + 1, k + 2, j + 2, j + 1);
        quad(k + 2, k + 3, j + 3, j + 2);
        quad(k + 3, k, j, j + 3);
        lenses.push(centre, k + 4, j + 4);
      }
    }
    // Saddle bridge, with a return from the rim to the nose.
    const corners = [
      [0, -133, 1696.5, 2.4],
      [3, -132.9, 1696.7, 2.48],
      [6, -132.8, 1697.2, 2.7],
      [8.6, -132.6, 1698.2, 2.23],
      [11, -132.4, 1699.4, 1.65],
    ];
    let last;
    for (const [x, y, z, h] of corners) {
      const i = vertex(side * x, y - 1.8, z - h);
      vertex(side * x, y + 2.7, z - h);
      vertex(side * x, y + 2.7, z + h);
      vertex(side * x, y - 1.8, z + h);
      if (last !== undefined)
        for (let j = 0; j < 4; j++)
          quad(i + j, last + j, last + ((j + 1) % 4), i + ((j + 1) % 4));
      last = i;
    }
    if (quality)
      strip(side, [
        [5.1, -132.8, 1685.6, 0.96, 3.5],
        [5.55, -129.7, 1684, 1.06, 3.9],
        [6.55, -126.2, 1682.2, 1.05, 2.8],
        [6.9, -124.5, 1681.5, 0.8, 1.4],
      ]);
    strip(side, [
      [62, -124.4, 1694, 1.55, 2.45],
      [65, -121.4, 1694, 2.9, 4.2],
      [67, -114, 1694.7, 2, 3.6],
      [75, -85, 1696, 1.9, 3.05],
      [81.6, -53, 1697, 1.8, 2.65],
      [83, -29, 1698.2, 1.6, 2.3],
      [83, -12, 1698, 1.4, 2.1],
      [82, 1, 1692, 1.5, 2.3],
      [80, 8, 1680, 1.6, 2.6],
    ]);
    if (quality)
      strip(
        side,
        [
          [64, -122, 1694.6, 3.87, 1.57],
          [66, -118, 1694.6, 3.2, 1.38],
          [68.2, -111, 1695, 1.9, 1.12],
        ],
        -2,
      );
  }
  if (glasses) {
    frame(-1);
    frame(1);
  }

  // The clipped sides and nape are part of the continuous underlying
  // texture. Place short tapered cards directly on the fitted triangles.
  let seed = 81257;
  const random = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const line = [
    [0, 0.113],
    [0.032, 0.121],
    [0.07, 0.133],
    [0.094, 0.136],
    [0.125, 0.154],
    [0.14, 0.179],
    [0.165, 0.222],
    [0.186, 0.276],
    [0.2, 0.336],
    [0.215, 0.326],
    [0.22, 0.291],
    [0.244, 0.272],
    [0.255, 0.271],
    [0.283, 0.29],
    [0.315, 0.331],
    [0.335, 0.377],
    [0.369, 0.392],
    [0.438, 0.384],
    [0.5, 0.376],
  ];
  function edge(u) {
    for (let i = 1; i < line.length; i++) {
      const [x0, y0] = line[i - 1],
        [x1, y1] = line[i];
      if (u <= x1) return y0 + ((y1 - y0) * (u - x0)) / (x1 - x0);
    }
    return 0;
  }
  const cross = (a, b) => [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
  const unit = (p) => {
    const r = Math.hypot(...p) || 1;
    return p.map((x) => x / r);
  };
  const sat = (x) => Math.max(0, Math.min(1, x));
  if (quality)
    for (let k = 0; k < tri.length; k += 3) {
      const i = 11 * tri[k],
        j = 11 * tri[k + 1],
        l = 11 * tri[k + 2];
      if (v[i + 4] < 1 || v[i + 4] > 1.45 || v[i + 2] < 1.58 || v[i + 3] < 0)
        continue;
      const diff = (p) => [0, 1, 2].map((d) => 1000 * (v[p + d] - v[i + d]));
      const plane = cross(diff(j), diff(l)),
        area = 0.5 * Math.hypot(...plane);
      const density = quality === 2 ? 0.021 : 0.0033;
      const count = Math.floor(area * density + random());
      for (let card = 0; card < count; card++) {
        let a = random(),
          b = random();
        if (a + b > 1) {
          a = 1 - a;
          b = 1 - b;
        }
        const at = (d) => a * v[i + d] + b * v[j + d] + (1 - a - b) * v[l + d];
        const x = at(0) * 1000,
          y = at(1) * 1000,
          z = at(2) * 1000;
        const longEdge = z > 1750 || y > 0;
        const s = edge(Math.abs(at(3) - 0.5)) - (at(4) - 1);
        if (s < (longEdge ? 0.0005 : 0.008) || z < 1604 || (z < 1705 && y < 19))
          continue;
        const long = sat((z - 1711) / 54) * sat((49 - y) / 68);
        if (long < 0.15 && random() > 0.33) continue;
        // Root buried by 0.4 mm. The front is brushed up, the crown a
        // little forward. Short tapered strands lie flat down the back.
        const normal = unit([x * 1.22, y + 17, z - 1696]);
        const fringe = sat((-y - 64) / 22) * long;
        const comb = [
          0.4 + (random() - 0.5) * 0.51,
          0.26 - 1.25 * long + 0.88 * fringe,
          -1 + 1.35 * long + 0.74 * fringe,
        ];
        const across = unit(cross(comb, normal)),
          along = cross(normal, across);
        const full = sat((s + 0.005) * 40);
        const temple =
          1 -
          sat((Math.abs(x) - 39) / 16) * sat(-y / 18) * (1 - sat(s / 0.029));
        const hw =
          (1.0 + 0.9 * long) *
          (quality === 1 ? 1.32 : 1) *
          (0.73 + 0.55 * random());
        const length =
          (5.4 + 10.1 * long) *
          (0.77 + 0.42 * random()) *
          (0.62 + 0.38 * full) *
          temple;
        const rise =
          (1.1 + 4.0 * long) *
          (0.79 + 0.39 * random()) *
          (0.63 + 0.37 * full) *
          temple;
        const sweep = (random() - 0.5) * 2.5;
        const steps = quality === 2 && long > 0.3 ? 2 : 1;
        for (let d = 0; d <= steps; d++) {
          const t = d / steps;
          const lift = -0.4 + rise * t * (1.9 - 0.9 * t);
          for (let e of [-1, 1]) {
            const width = e * hw * (1 - 0.93 * t * t) + sweep * t * t;
            const p = [x, y, z].map(
              (c, r) =>
                c +
                normal[r] * lift +
                along[r] * length * t +
                across[r] * width,
            );
            const idx = vertex(...p, e === -1 ? -5 : -4, t * 0.95);
            if (d && e === 1) quad(idx - 3, idx - 2, idx, idx - 1);
          }
        }
      }
    }
  const vertices = new Float32Array(v.length + verts.length);
  vertices.set(v);
  vertices.set(verts, v.length);
  const indices = new Uint16Array(tri.length + opaque.length + lenses.length);
  indices.set(tri);
  indices.set(opaque, tri.length);
  indices.set(lenses, tri.length + opaque.length);
  return { ...source, vertices, indices, lensIndexCount: lenses.length };
}
