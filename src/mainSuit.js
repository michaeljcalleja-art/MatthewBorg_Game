// Adapt the original m021 suit in bind space. Keep the 11-float source record
// and vertex order. All dimensions below are metres, UV landmarks use pixels
// in the original 1024-square atlas, including its mirrored wrist islands.
function fitMainSuit(source) {
  const { vertices: v, indices: t } = source;
  const w = v.slice(),
    seams = new Map(),
    palms = new Map();
  const sat = (x) => Math.min(1, Math.max(0, x));
  const ease = (x) => sat(x) ** 2 * (3 - 2 * sat(x));
  const bell = (x, s) => Math.exp(-((x / s) ** 2));
  function bones(i, a, b, p) {
    if (p === 0 || p === 1) w.set([p ? b : a, 1, 0, 0, 0, 0], i + 5);
    else w.set([a, 1 - p, b, p, 0, 0], i + 5);
  }
  for (let i = 0; i < v.length; i += 11) {
    const x = v[i],
      y = v[i + 1],
      z = v[i + 2],
      h = Math.abs(x),
      s = Math.sign(x),
      a = x > 0 ? 34 : 53;
    if (v[i + 4] >= 1 || (z >= 1.5 && h < 0.115)) continue;
    const key = x + "/" + y + "/" + z;
    if (!seams.has(key)) seams.set(key, []);
    seams.get(key).push(i / 11);
    if (h > 0.53 && v[i + 4] > 0.83)
      palms.set(i / 11, { near: new Set(), faces: [] });

    // Keep soles and seat contacts in place. Taper gently above the thighs
    // and through the vest. The collar rings remain locked to fitNeck.
    const chest =
      ease((z - 0.785) / 0.275) *
      ease((1.523 - z) / 0.166) *
      ease((0.256 - h) / 0.082);
    const waist =
      ease((z - 0.724) / 0.127) *
      ease((1.149 - z) / 0.25) *
      ease((0.223 - h) / 0.039);
    const shoulder =
      ease((z - 1.225) / 0.17) *
      ease((1.546 - z) / 0.056) *
      ease((h - 0.104) / 0.082) *
      ease((0.347 - h) / 0.111);
    w[i] = x * (1 + 0.14 * chest + 0.063 * waist) + s * 0.018 * shoulder;
    w[i + 1] = y * (1 + 0.162 * chest + 0.085 * waist + 0.05 * shoulder);
    // Keep lapel ridges clear of the shirt. The lapels, facing, folds of the
    // collar, pocket flaps, lined cuffs and tie knot are separate UV islands
    // on one closed body. Change their shared outline before splitting normals.
    if (z > 1.28 && h < 0.127 && y < -0.048) {
      const silk =
        ease((0.044 - h) / 0.018) *
        ease((z - 1.386) / 0.07) *
        ease((1.517 - z) / 0.018);
      w[i] += x * silk * 0.06;
      w[i + 1] -=
        0.003 * silk + 0.006 * bell(h - 0.075, 0.026) * bell(z - 1.412, 0.079);
    }
    // Preserve a small amount of thigh influence on the bottom of the coat.
    // The hem moves with the hip without following a raised leg into the lap.
    if (h < 0.201 && z > 0.78 && z < 0.945 && v[i + 5] === 0) {
      for (let j = i + 7; j < i + 11; j += 2) {
        if (v[j] === 72 || v[j] === 76) {
          const delta = w[j + 1] * 0.27 * ease((z - 0.78) / 0.055);
          w[i + 6] += delta;
          w[j + 1] -= delta;
        }
      }
    }
    if (h < 0.18 || z < 0.87 || (h < 0.46 && z < 0.925)) continue;
    // Smooth the upper-arm transition around the clavicle. Rigid creases
    // beyond the shoulder stay soft when the palm turns to clap or protest.
    const upper = (h - 0.197) * 0.727 - (z - 1.43) * 0.686;
    const elbow = (h - 0.416) * 0.68 - (z - 1.23) * 0.733;
    const fore = (h - 0.416) * 0.63 - (y - 0.019) * 0.368 - (z - 1.23) * 0.675;
    if (h > 0.18 && h < 0.36 && z > 1.22) {
      const target = ease((upper + 0.082) / 0.255);
      let p = 0,
        q = 0;
      for (let j = i + 5; j < i + 11; j += 2) {
        if (v[j] === a + 1) p = v[j + 1];
        if (v[j] === a) q = v[j + 1];
      }
      if (p + q > 0.992) bones(i, a, a + 1, p * 0.59 + target * 0.41);
    }
    if (h > 0.305 && h < 0.51 && Math.abs(elbow) < 0.145) {
      const f = ease((elbow + 0.099) / 0.172);
      bones(i, a + 1, a + 2, f);
    }
    // Reduce wrist twist in the thick sleeve edge, letting the shirt cuff
    // rotate progressively into the hand. Match every duplicate on a UV cut.
    if (h > 0.49 && fore > 0.205 && fore < 0.318) {
      const blend =
        ease((fore - 0.207) / 0.032) * (1 - ease((fore - 0.294) / 0.024));
      let forearm = 0,
        hand = 0;
      for (let j = i + 5; j < i + 11; j += 2) {
        if (v[j] === a + 2) forearm = v[j + 1];
        if (v[j] === a + 3) hand = v[j + 1];
      }
      if (forearm + hand > 0.998)
        bones(
          i,
          a + 2,
          a + 3,
          hand * (1 - blend) + blend * ease((fore - 0.235) / 0.087),
        );
    }
    const blend = ease((upper - 0.17) / 0.124);
    const taper = 1 - ease((fore - 0.168) / 0.078);
    const length = ease((upper - 0.116) / 0.293);
    const slim =
      0.1 * ease((h - 0.193) / 0.115) * taper -
      0.08 * bell(fore - 0.269, 0.014) * ease((h - 0.459) / 0.05);
    const cx =
      (0.197 + 0.727 * upper) * (1 - blend) + (0.416 + 0.63 * fore) * blend;
    const cy =
      (0.022 - 0.024 * upper) * (1 - blend) + (0.019 - 0.368 * fore) * blend;
    const cz =
      (1.43 - 0.686 * upper) * (1 - blend) + (1.23 - 0.675 * fore) * blend;
    w[i] -= s * ((h - cx) * slim + 0.0094 * length);
    w[i + 1] -= (y - cy) * slim - 0.0055 * length;
    w[i + 2] -= (z - cz) * slim - 0.0101 * length;
    // A small taper from the palm to the fingertip softens the stiff
    // splayed hand. Use one field across all five knuckles and UV cuts.
    const tip = ease((0.998 - z) / 0.103);
    w[i] -= s * 0.003 * tip;
    w[i + 1] -= (y + 0.109) * 0.07 * tip;
    w[i + 2] += 0.004 * tip;
  }

  // Relax crowded finger charts with inverse-edge-length weights. The wrist
  // border and all outer island edges remain fixed. Reject moves that would
  // flip or collapse any incident UV triangle.
  for (let i = 0; i < t.length; i += 3) {
    if (!palms.has(t[i]) || !palms.has(t[i + 1]) || !palms.has(t[i + 2]))
      continue;
    for (let j = 0; j < 3; j++) {
      const row = palms.get(t[i + j]);
      const a = t[i + ((j + 1) % 3)],
        b = t[i + ((j + 2) % 3)];
      row.faces.push([a, b]);
      row.near.add(a).add(b);
    }
  }
  for (let pass = 0; pass < 3; pass++) {
    for (const [id, row] of palms) {
      if (row.near.size !== row.faces.length || row.near.size < 3) continue;
      const i = id * 11;
      let u = 0,
        l = 0,
        n = 0;
      for (const j of row.near) {
        const k = j * 11;
        const f =
          1 /
          Math.max(
            0.0008,
            Math.hypot(v[k] - v[i], v[k + 1] - v[i + 1], v[k + 2] - v[i + 2]),
          );
        u += w[k + 3] * f;
        l += w[k + 4] * f;
        n += f;
      }
      const du = 0.28 * (u / n - w[i + 3]),
        dv = 0.28 * (l / n - w[i + 4]);
      if (
        row.faces.every(([a, b]) => {
          const x = w[a * 11 + 3] - w[i + 3],
            y = w[a * 11 + 4] - w[i + 4],
            X = w[b * 11 + 3] - w[i + 3],
            Y = w[b * 11 + 4] - w[i + 4];
          return (
            ((x - du) * (Y - dv) - (y - dv) * (X - du)) / (x * Y - y * X) > 0.76
          );
        })
      ) {
        w[i + 3] += du;
        w[i + 4] += dv;
      }
    }
  }
  for (const id of palms.keys()) {
    const k = 11 * id;
    const sign = v[k] > 0 ? 1 : -1;
    w[k + 3] = 0.5 + sign * (0.379 + 1.083 * (sign * (w[k + 3] - 0.5) - 0.38));
    w[k + 4] = 0.91 + 1.06 * (w[k + 4] - 0.91);
    // Keep a mip gutter between the heel and pinkie near each corner.
    const inset =
      ease((w[k + 4] - 0.905) / 0.064) *
      ease((0.39 - Math.abs(w[k + 3] - 0.5)) / 0.084);
    w[k + 3] += sign * 0.019 * inset;
  }

  // Locate the new hardware and chest welt on the front of the coat.
  // Barycentrics interpolate both position and up to three bone influences.
  const vertices = Array.from(w),
    indices = Array.from(t);
  const surface = [];
  for (let i = 0; i < t.length; i += 3) {
    const a = 11 * t[i],
      b = 11 * t[i + 1],
      c = 11 * t[i + 2];
    if (
      v[a + 4] >= 1 ||
      v[a + 1] > -0.03 ||
      v[a + 2] < 0.9 ||
      Math.abs(v[a]) > 0.21
    )
      continue;
    const u = (j) => 1024 * v[j + 3],
      r = (j) => 1024 * v[j + 4];
    const x = u(a),
      y = r(a),
      bx = u(b) - x,
      by = r(b) - y,
      cx = u(c) - x,
      cy = r(c) - y,
      det = bx * cy - cx * by;
    if (Math.abs(det) > 0.01)
      surface.push({ a, b, c, x, y, bx, by, cx, cy, det });
  }
  function pin(u, r, lift, s, t) {
    let best = -Infinity,
      links;
    for (const { a, b, c, x, y, bx, by, cx, cy, det } of surface) {
      const wb = ((u - x) * cy - (r - y) * cx) / det,
        wc = ((r - y) * bx - (u - x) * by) / det,
        wa = 1 - wb - wc;
      const score = Math.min(wa, wb, wc);
      if (score > best) {
        best = score;
        links = [
          [a, wa],
          [b, wb],
          [c, wc],
        ];
        if (score >= -1e-6) break;
      }
    }
    const p = [0, -lift, 0, s / 1024, t / 1024, 0, 0, 0, 0, 0, 0],
      weights = new Map();
    for (const [j, f] of links) {
      for (let k = 0; k < 3; k++) p[k] += w[j + k] * f;
      for (let k = 5; k < 11; k += 2)
        if (w[j + k + 1] > 0)
          weights.set(
            w[j + k],
            (weights.get(w[j + k]) || 0) + f * w[j + k + 1],
          );
    }
    // A pin can straddle two sets of spine weights. Fold the minor
    // clavicle influence into the upper chest to prevent abrupt switches
    // in the third influence across the welt when a shoulder rises.
    if (weights.has(34)) {
      weights.set(3, (weights.get(3) || 0) + weights.get(34));
      weights.delete(34);
    }
    const rows = [...weights]
      .filter((a) => a[1] > 0)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3);
    const norm = rows.reduce((n, row) => n + row[1], 0);
    rows.forEach(([bone, f], j) => {
      p[5 + 2 * j] = bone;
      p[6 + 2 * j] = f / norm;
    });
    vertices.push(...p);
  }
  function patch(rows, cols, fn) {
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i <= cols; i++) {
        const k = vertices.length / 11,
          d = k - cols - 1;
        fn(i / cols, j / rows);
        if (i && j) indices.push(d - 1, k - 1, d, d, k - 1, k);
      }
  }
  for (const [x, y] of [
    [520, 626],
    [520, 683],
    [520, 739],
  ]) {
    const center = vertices.length / 11;
    pin(x, y, 0.005, 465, 988);
    for (let j = 1; j <= 4; j++)
      for (let i = 0; i < 16; i++) {
        const h = (-Math.PI * 2 * i) / 16,
          l = Math.min(1, j / 3);
        const dx = l * Math.cos(h),
          dy = l * Math.sin(h);
        const k = vertices.length / 11,
          next = i === 15 ? k - 15 : k + 1;
        pin(
          x + 4.4 * dx,
          y + 4.4 * dy,
          [0, 0.005, 0.006, 0.0053, 0.0009][j],
          465 + 21 * dx,
          988 + 21 * dy,
        );
        if (j === 1) indices.push(center, k, next);
        else indices.push(k - 16, k, next - 16, next - 16, k, next);
      }
  }
  patch(4, 9, (u, t) => {
    pin(
      559 + 42 * u,
      594 - 12 * u + t * 9,
      0.0009 +
        0.0045 * Math.sin(Math.PI * t) * (0.68 + 0.32 * Math.sin(Math.PI * u)),
      523 + 90 * u,
      948 + 14 * t,
    );
  });
  const merge = [...seams.values()].filter((a) => a.length > 1);
  function blendNormals(array, stride = 3, offset = 0) {
    // Avoid a hard line where the sleeve unwrap meets the jacket.
    for (const group of merge) {
      let x = 0,
        y = 0,
        z = 0;
      for (const id of group) {
        const k = id * stride + offset;
        x += array[k];
        y += array[k + 1];
        z += array[k + 2];
      }
      const n = Math.hypot(x, y, z);
      if (n < 1e-8) continue;
      for (const id of group) {
        const k = id * stride + offset;
        array[k] = x / n;
        array[k + 1] = y / n;
        array[k + 2] = z / n;
      }
    }
    source.blendNormals?.(array, stride, offset);
  }
  return {
    ...source,
    vertices: new Float32Array(vertices),
    indices: new Uint16Array(indices),
    blendNormals,
  };
}
