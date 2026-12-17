// Three islands in a single 2K map. The original, asymmetric shirt atlas
// supplies the fold pattern. Both arms share a continuous high-density island
// with independent skin grain, wrist and fingertip detail, without a watch.
function presidentClothMap(rig) {
  const cv = document.createElement("canvas"),
    c = cv.getContext("2d");
  cv.width = cv.height = 2048;
  const atlas = c.createImageData(2048, 2048),
    dst = atlas.data,
    src = rig.polo.tex;
  let seed = 162844;
  const rand = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296 - 0.5;
  for (let y = 0; y < 1024; y++) {
    for (let x = 0; x < 1024; x++) {
      const i = 4 * (y * 2048 + x),
        k = 4 * (1024 * y + x),
        r = src[k];
      const body = x > 320 && x < 704 && y < 898;
      const l = body
        ? Math.min(49, Math.max(12, (r - 78) * 0.271 + 9))
        : r * 0.26;
      const f = l + rand() * 3;
      dst[i] = f;
      dst[i + 1] = f + 1;
      dst[i + 2] = f + 3;
      dst[i + 3] = 255;
    }
  }
  // Old UVs over the sleeve were stretched onto a 77-pixel arm sample.
  // Paint hairs and pores in the remapped sleeve and palm chart instead.
  const marbling = Float32Array.from({ length: 4096 }, (_, i) =>
    Math.sin((i * Math.PI) / 2048),
  );
  for (let y = 0; y < 2048; y++) {
    const row = (y - 15) / 3.52 + 443;
    const cuff = row < 633;
    const finger = Math.max(0, Math.min(1, (row - 881) / 43));
    const contact = 0.7 + 0.3 * Math.min(1, Math.max(0, (row - 633) / 14));
    for (let x = 0; x < 1024; x++) {
      const sx = (x - 8) / 3.42;
      const k =
        4 *
        (Math.min(1023, Math.floor(row)) * 1024 + Math.max(0, Math.floor(sx)));
      const i = 4 * (y * 2048 + 1024 + x);
      if (cuff) {
        const edge = row > 622;
        const f =
          (edge
            ? 19 + (x % 9 < 4 ? 3 : 0)
            : Math.max(14, Math.min(44, 8 + (src[k] - 78) * 0.27))) +
          3 * rand();
        dst[i] = f;
        dst[i + 1] = f + 1;
        dst[i + 2] = f + 3;
      } else {
        const anatomy =
          finger * Math.max(-26, Math.min(32, (src[k] - 182) * 0.65));
        const l =
          anatomy +
          10 * rand() +
          2.1 * marbling[(41 * x + 23 * y) & 4095] +
          2.5 * marbling[(11 * x - 32 * y) & 4095];
        dst[i] = (180 + l) * contact;
        dst[i + 1] = (130 + l - finger * 1.5) * contact;
        dst[i + 2] = (103 + l + finger * 4) * contact;
      }
      dst[i + 3] = 255;
    }
  }
  c.putImageData(atlas, 0, 0);
  c.beginPath();
  for (let k = 0; k < 2650; k++) {
    const x = 1110 + 790 * (rand() + 0.5),
      y = 697 + 776 * (rand() + 0.5);
    c.moveTo(x, y);
    c.quadraticCurveTo(
      x + rand() * 16,
      y + 7,
      x + rand() * 19,
      y + 10 + 15 * rand(),
    );
  }
  c.strokeStyle = "rgba(82,51,29,.27)";
  c.lineWidth = 0.85;
  c.stroke();
  // Inner V, partly shaded by the rolled edge. Reserve the lower-left
  // quadrant for the raised badge and the rib-knit collar and button band.
  c.beginPath();
  c.moveTo(474, 483);
  c.lineTo(550, 483);
  c.lineTo(512, 548);
  c.closePath();
  const chest = c.createLinearGradient(0, 490, 0, 549);
  chest.addColorStop(0, "#b68567");
  chest.addColorStop(0.64, "#b68567");
  chest.addColorStop(1, "#946549");
  c.fillStyle = chest;
  c.fill();
  c.save();
  c.translate(0, 1024);
  c.fillStyle = "#252628";
  c.fillRect(0, 0, 1024, 1024);
  const collar = c.createLinearGradient(809, 0, 1016, 0);
  collar.addColorStop(0, "#17171b");
  collar.addColorStop(0.21, "#2c2d30");
  collar.addColorStop(0.75, "#222428");
  collar.addColorStop(1, "#141417");
  c.fillStyle = collar;
  c.fillRect(800, 0, 224, 1024);
  c.fillStyle = "#13131666";
  for (let x = 809; x < 1024; x += 4) c.fillRect(x, 0, 1.5, 1024);
  c.strokeStyle = "#707073";
  c.lineWidth = 2.25;
  c.setLineDash([6, 3]);
  c.strokeRect(818, 15, 186, 992);
  c.setLineDash([]);
  // Vector trace of the in-game Swieqi shield, independent of atlas mip.
  c.fillStyle = "#f6f2e7";
  c.strokeStyle = "#e87532";
  c.lineWidth = 19;
  c.beginPath();
  c.moveTo(53, 78);
  c.quadraticCurveTo(394, 30, 735, 78);
  c.bezierCurveTo(764, 485, 671, 754, 394, 910);
  c.bezierCurveTo(117, 754, 24, 485, 53, 78);
  c.closePath();
  c.fill();
  c.stroke();
  c.fillStyle = "#0d2032";
  c.font = "900 151px Arial";
  c.textAlign = "center";
  c.fillText("SWIEQI", 394, 256, 598);
  c.font = "900 84px Arial";
  c.fillText("UNITED F.C.", 394, 361, 540);
  c.beginPath();
  c.moveTo(106, 451);
  c.quadraticCurveTo(394, 523, 682, 451);
  c.lineTo(581, 550);
  c.lineTo(637, 532);
  c.quadraticCurveTo(429, 724, 394, 829);
  c.quadraticCurveTo(359, 724, 151, 532);
  c.lineTo(207, 550);
  c.closePath();
  c.fill();
  c.fillStyle = "#f58431";
  for (let x of [324, 464]) {
    c.beginPath();
    c.ellipse(x, 589, 47, 31, x < 394 ? 0.65 : -0.65, 0, 2 * Math.PI);
    c.fill();
  }
  // Reserved swatch for the stitched seam. Fade under the back collar.
  const skirt = c.createLinearGradient(36, 0, 124, 0);
  skirt.addColorStop(0, "#96684e");
  skirt.addColorStop(0.38, "#92644a");
  skirt.addColorStop(0.7, "#232124");
  skirt.addColorStop(1, "#202023");
  c.fillStyle = skirt;
  c.fillRect(0, 945, 190, 75);
  c.restore();
  return cv;
}

function presidentOutfit(bind, v, data, tri) {
  const sat = (x) => Math.max(0, Math.min(1, x)),
    sq = (x) => x * x;
  const count = v.length / 11,
    watch = new Set(),
    joints = new Map();
  for (let i = 0; i < count; i++) {
    const k = i * 11,
      p = i * 12,
      x = v[k],
      y = v[k + 1],
      z = v[k + 2],
      U = v[k + 3],
      V = v[k + 4],
      h = Math.abs(x);
    if (z > 0.86 && V < 1) {
      const key = x + " " + y + " " + z;
      if (!joints.has(key)) joints.set(key, []);
      joints.get(key).push(p);
    }
    if (V >= 1) continue;
    if (V > 0.93 && U > 0.5 && U < 0.57 && x < -0.5) {
      watch.add(i);
      continue;
    }
    const arm = z > 0.86 && V > 0.455 && (U < 0.3 || U > 0.7);
    data[p + 6] = arm
      ? (1032 + 3.42 * 1024 * (x > 0 ? 1 - U : U)) / 2048
      : U / 2;
    data[p + 7] = arm ? (15 + 3.52 * (1024 * V - 443)) / 2048 : V / 2;
    if (arm && V > 0.624) data[p + 8] = 12;
    if (z < 0.86) continue;
    // Fuller collarbone and chest. Move both UV copies at the shoulder.
    const chest =
      sat((z - 0.96) * 4) * sat((1.53 - z) * 9) * sat((0.275 - h) * 12);
    const neck = sat((z - 1.42) * 12) * sat((0.16 - h) * 16);
    bind[k] = x * (1 + 0.086 * chest + 0.08 * neck);
    bind[k + 1] = y * (1 + 0.125 * chest + 0.08 * neck);
    if (h < 0.2) continue;
    // Relax the elbow weights across the shortened sleeve. Smoothing
    // limits pinching as the forearm rises for the reprimand.
    if (h > 0.305 && h < 0.513) {
      const blend = sat(
        ((h - 0.416) * 0.7 - (z - 1.23) * 0.71 + 0.075) / 0.148,
      );
      bind.set(
        [x < 0 ? 54 : 35, 1 - blend, x < 0 ? 55 : 36, blend, 0, 0],
        k + 5,
      );
      if (blend === 1) bind.set([x < 0 ? 55 : 36, 1, 0, 0], k + 5);
    }

    // Project on the upper-arm and forearm axes in bind space. Thicken
    // radially to keep elbows, wrists and fingertips at their rig lengths.
    const t = (h - 0.21) * 0.72 - (z - 1.428) * 0.693,
      fore = (h - 0.416) * 0.63 - (y - 0.019) * 0.368 - (z - 1.23) * 0.675;
    const weight = sat((t - 0.186) * 8),
      past = sat((fore - 0.194) * 12);
    const cx =
      (0.21 + 0.72 * t) * (1 - weight) + (0.416 + 0.63 * fore) * weight;
    const cy =
      (0.025 - 0.02 * t) * (1 - weight) + (0.019 - 0.368 * fore) * weight;
    const cz =
      (1.428 - 0.693 * t) * (1 - weight) + (1.23 - 0.675 * fore) * weight;
    const width =
      sat((h - 0.2) * 14) * (0.15 + 0.102 * sat((t - 0.05) * 6) - 0.18 * past);
    // Round the legacy rolled cuffs into the muscle belly, preserving
    // the taper to the wrist. The authored hand retains its bone weights.
    const r = Math.sqrt(sq(h - cx) + sq(y - cy) + sq(z - cz)) || 1;
    const target = 0.058 - 0.026 * sat((fore - 0.079) / 0.18);
    const relax = sat((fore + 0.014) * 15) * sat((0.279 - fore) * 21);
    const growth = width * (1 - relax) + (target / r - 1) * relax;
    const f0 = x < 0 ? 60 : 41;
    const finger = sat((0.998 - z) * 14);
    if (finger && v[k + 5] >= f0 && v[k + 5] < f0 + 12) {
      const digit = Math.floor((v[k + 5] - f0) / 3);
      bind[k + 1] += (digit - 1.5) * 0.008 * finger;
      bind[k] += Math.sign(x) * (0.004 - 0.004 * digit) * finger;
    }
    bind[k] += (h - cx) * growth * Math.sign(x);
    bind[k + 1] += (y - cy) * growth;
    bind[k + 2] += (z - cz) * growth;
  }
  // The watch is a disconnected component. The arm is closed underneath.
  for (let k = 0; k < tri.length; k += 3)
    if (watch.has(tri[k])) tri.fill(0, k, k + 3);
  const seams = [...joints.values()].filter((g) => g.length > 1);
  // Anchor the new garment pieces to the original torso triangles by UV.
  // Precompute barycentrics once so they follow the skinned and seated body.
  const surfaces = [];
  for (let k = 0; k < tri.length; k += 3) {
    const a = tri[k] * 11,
      b = tri[k + 1] * 11,
      c = tri[k + 2] * 11;
    if (
      v[a + 4] >= 1 ||
      v[a + 1] > 0.075 ||
      v[a + 2] < 1.05 ||
      Math.abs(v[a]) > 0.2
    )
      continue;
    const x = v[a + 3] * 1024,
      y = v[a + 4] * 1024;
    const bx = v[b + 3] * 1024 - x,
      by = v[b + 4] * 1024 - y,
      cx = v[c + 3] * 1024 - x,
      cy = v[c + 4] * 1024 - y;
    const det = bx * cy - cx * by;
    if (Math.abs(det) > 0.01)
      surfaces.push([
        x,
        y,
        bx,
        by,
        cx,
        cy,
        det,
        (a / 11) * 12,
        (b / 11) * 12,
        (c / 11) * 12,
      ]);
  }
  const weights = [],
    output = [],
    indices = [];
  function pin(x, y, lift, u, t, material = 2, color = 1) {
    let best = -Infinity,
      match;
    for (const [x0, y0, bx, by, cx, cy, det, a, b, c] of surfaces) {
      const wb = ((x - x0) * cy - (y - y0) * cx) / det,
        wc = ((y - y0) * bx - (x - x0) * by) / det,
        wa = 1 - wb - wc;
      const score = Math.min(wa, wb, wc);
      if (score > best) {
        best = score;
        match = [a, b, c, wa, wb, wc, lift];
        if (best >= -1e-6) break;
      }
    }
    weights.push(match);
    output.push(
      0,
      0,
      0,
      0,
      0,
      1,
      u / 2048,
      (t + 1024) / 2048,
      material,
      color,
      color,
      color,
    );
  }
  function patch(rows, cols, fn) {
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i <= cols; i++) {
        const k = weights.length,
          d = k - cols - 1;
        fn(i / cols, j / rows);
        if (i && j) indices.push(d - 1, k - 1, d, d, k - 1, k);
      }
  }
  // Each collar leaf rolls out from the neck to a pointed tip. Separate
  // placket and gently convex buttons catch light as his shoulders shift.
  for (const side of [-1, 1]) {
    patch(10, 8, (u, t) => {
      const x = 512 + side * ((28 + 26 * u) * (1 - t) + (2 + 36 * u) * t);
      const y = (492 + 14 * u) * (1 - t) + (546 + 9 * u) * t;
      const lift =
        0.004 + 0.015 * (1 - t) * Math.sin(u * Math.PI) + 0.008 * (1 - u);
      pin(x, y, lift, 811 + 199 * u, 8 + 1008 * t);
    });
  }
  patch(12, 4, (u, t) =>
    pin(
      505 + 14 * u,
      543 + 54 * t,
      0.004 + 0.0015 * Math.sin(u * Math.PI),
      811 + 199 * u,
      8 + 1008 * t,
    ),
  );
  for (let y of [555, 581]) {
    patch(4, 12, (u, t) => {
      const a = u * Math.PI * 2;
      pin(
        512 + t * 2.45 * Math.cos(a),
        y + t * 2.7 * Math.sin(a),
        0.007 + 0.0018 * (1 - t * t),
        900,
        200,
        9,
        0.19,
      );
    });
  }
  // Place the shield on his left, following the slope of the chest.
  patch(10, 8, (u, t) => {
    const outline = 1 - 0.92 * Math.pow(t, 3.8);
    const h = (u - 0.5) * outline;
    pin(565 + 27 * h, 558 + 41 * t, 0.0034, 394 + 756 * h, 21 + 921 * t);
  });
  // The head and the shirt are separately unwrapped. These are the two
  // open loops in officials.bin, in order from the Adam's apple around
  // the nape. Stitch every edge, including the two extra neck vertices.
  const neckRim = [
    2925, 2924, 2922, 2908, 2909, 2912, 2939, 2938, 2937, 2936, 2935, 2599,
    2309, 2303, 2934, 2933, 2931, 2932, 2930, 2929, 2892, 2928, 2927, 2926,
  ];
  const shirtRim = [
    452, 614, 584, 582, 576, 579, 603, 604, 605, 606, 607, 445, 444, 443, 442,
    441, 440, 405, 404, 414, 416, 453,
  ];
  const joinAt = weights.length;
  for (const id of [...neckRim, ...shirtRim]) {
    const k = id * 12;
    weights.push([k, k, k, 1, 0, 0, 0]);
    const around = sat((v[id * 11 + 1] + 0.065) * 50);
    output.push(
      0,
      0,
      0,
      0,
      0,
      1,
      (32 + 103 * around) / 2048,
      2003 / 2048,
      12,
      1,
      1,
      1,
    );
  }
  for (let i = 0, j = 0; i < neckRim.length || j < shirtRim.length; ) {
    const p = joinAt + (i % neckRim.length),
      q = joinAt + neckRim.length + (j % shirtRim.length);
    if ((i + 0.5) / neckRim.length < (j + 0.5) / shirtRim.length) {
      indices.push(p, q, joinAt + (++i % neckRim.length));
    } else {
      indices.push(p, q, joinAt + neckRim.length + (++j % shirtRim.length));
    }
  }
  // Soften the exposed V of the open neck. This gently convex patch starts
  // on the exact ring of the head and tucks under the collar and button band.
  const inner = [2892, 2928, 2927, 2926, 2925, 2924, 2922, 2908, 2909];
  patch(8, 8, (u, t) => {
    const a = 12 * inner[Math.round(8 * u)];
    const b = 12 * 485,
      c = 12 * 484;
    const h = 0.49 * t * t;
    const lift = 0.004 * Math.sin(Math.PI * t);
    weights.push([a, b, c, 1 - t, t - h, h, lift]);
    output.push(
      0,
      0,
      0,
      0,
      0,
      1,
      (507 + u * 10) / 2048,
      (510 + t * 17) / 2048,
      12,
      1,
      1,
      1,
    );
  });
  // Fold a standing collar around the nape, descending to both leaves.
  const roll = neckRim.slice(5, 20);
  const neckline = shirtRim.slice(4, 19);
  patch(4, roll.length - 1, (u, t) => {
    const i = Math.round(u * (roll.length - 1)),
      a = 12 * roll[i],
      b = 12 * neckline[i];
    const blend = t * 1.03;
    const extra = 0.001 + 0.005 * Math.sin(t * Math.PI);
    weights.push([a, b, b, 1 - blend, blend, 0, extra]);
    output.push(
      0,
      0,
      0,
      0,
      0,
      1,
      (811 + u * 199) / 2048,
      (1031 + 1008 * t) / 2048,
      2,
      1,
      1,
      1,
    );
  });
  const cut = [],
    byVertex = new Map();
  for (let i = 0; i < count; i++) {
    const k = 11 * i,
      x = Math.abs(v[k]),
      z = v[k + 2];
    if (x < 0.3 || z < 0.92 || watch.has(i)) continue;
    const axis = (x - 0.416) * 0.7 - (z - 1.23) * 0.71;
    const r = sat((0.14 - Math.abs(axis)) / 0.056);
    if (!r) continue;
    const links = joints.get(v[k] + " " + v[k + 1] + " " + z);
    if (!links || links[0] !== 12 * i) continue;
    const row = { links, near: new Set(), r: 0.48 * r };
    cut.push(row);
    for (const k of links) byVertex.set(k, row);
  }
  for (let i = 0; i < tri.length; i += 3)
    for (let j = i; j < i + 3; j++) {
      const row = byVertex.get(12 * tri[j]);
      if (row)
        for (let q = i; q < i + 3; q++) {
          const n = tri[q] * 12;
          if (byVertex.get(n) !== row) row.near.add(n);
        }
    }
  for (const row of cut) row.near = [...row.near];
  const relaxed = new Float32Array(3 * cut.length);
  const result = new Float32Array(output);
  function update(d) {
    // Smooth only the flexing elbow and the old rolled cuff. Keep UV seams
    // welded while redistributing the high-curvature folds of each pose.
    for (let pass = 0; pass < 3; pass++) {
      let i = 0;
      for (const row of cut)
        for (let j = 0; j < 3; j++) {
          let n = 0;
          for (const p of row.near) n += d[p + j];
          relaxed[i++] =
            d[row.links[0] + j] * (1 - row.r) + (row.r * n) / row.near.length;
        }
      i = 0;
      for (const row of cut) {
        for (const p of row.links)
          for (let j = 0; j < 3; j++) d[p + j] = relaxed[i + j];
        i += 3;
      }
    }
    for (const ps of seams) {
      let x = 0,
        y = 0,
        z = 0;
      for (const p of ps) {
        x += d[p + 3];
        y += d[p + 4];
        z += d[p + 5];
      }
      const l = Math.sqrt(sq(x) + sq(y) + sq(z)) || 1;
      const q = ps[ps.length - 1];
      for (const p of ps) {
        d[p] = d[q];
        d[p + 1] = d[q + 1];
        d[p + 2] = d[q + 2];
        d[p + 3] = x / l;
        d[p + 4] = y / l;
        d[p + 5] = z / l;
      }
    }
    for (const row of cut) {
      let x = 0,
        y = 0,
        z = 0;
      for (const p of row.near) {
        x += d[p + 3];
        y += d[p + 4];
        z += d[p + 5];
      }
      const l = Math.sqrt(x * x + y * y + z * z) || 1;
      for (const p of row.links) {
        d[p + 3] = d[p + 3] * (1 - row.r) + (row.r * x) / l;
        d[p + 4] = d[p + 4] * (1 - row.r) + (row.r * y) / l;
        d[p + 5] = d[p + 5] * (1 - row.r) + (row.r * z) / l;
      }
    }
    for (let k = 0; k < weights.length; k++) {
      const [a, b, c, wa, wb, wc, lift] = weights[k],
        p = k * 12;
      for (let j = 0; j < 3; j++) {
        const n = d[a + 3 + j] * wa + d[b + 3 + j] * wb + d[c + 3 + j] * wc;
        result[p + j] =
          d[a + j] * wa + d[b + j] * wb + d[c + j] * wc + n * lift;
        result[p + 3 + j] = 0;
      }
    }
    for (let i = 0; i < indices.length; i += 3) {
      const a = indices[i] * 12,
        b = indices[i + 1] * 12,
        c = indices[i + 2] * 12;
      const x = result[b] - result[a],
        y = result[b + 1] - result[a + 1],
        z = result[b + 2] - result[a + 2];
      const m = result[c] - result[a],
        n = result[c + 1] - result[a + 1],
        o = result[c + 2] - result[a + 2];
      for (let j = i; j < i + 3; j++) {
        const k = indices[j] * 12;
        result[k + 3] += y * o - z * n;
        result[k + 4] += z * m - x * o;
        result[k + 5] += x * n - y * m;
      }
    }
    for (let p = 3; p < result.length; p += 12) {
      if (result[p] === 0 && result[p + 1] === 0 && result[p + 2] === 0)
        result[p + 2] = 1;
      const l = Math.sqrt(
        sq(result[p]) + sq(result[p + 1]) + sq(result[p + 2]),
      );
      result[p] /= l;
      result[p + 1] /= l;
      result[p + 2] /= l;
    }
    // Match the head's interpolated edge normals exactly where the exposed
    // chest and neck join, then turn gradually into the chest normals.
    for (let i = 0; i < neckRim.length; i++) {
      const p = 12 * (joinAt + i),
        q = 12 * neckRim[i];
      for (let j = 3; j < 6; j++) result[p + j] = d[q + j];
    }
    for (let row = 0; row < 5; row++)
      for (let i = 0; i < inner.length; i++) {
        const p =
            12 *
            (joinAt +
              neckRim.length +
              shirtRim.length +
              row * inner.length +
              i),
          q = 12 * inner[i];
        for (let j = 3; j < 6; j++)
          result[p + j] =
            d[q + j] * (1 - row * 0.2) + result[p + j] * (row * 0.2);
      }
  }
  return { data: result, indices: new Uint32Array(indices), update };
}
