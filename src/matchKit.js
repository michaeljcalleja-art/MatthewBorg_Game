function shortSleeves(tex, arms) {
  let polo = new Uint8ClampedArray(tex);
  // The original shirt has one rolled sleeve and one long sleeve.
  // The athlete's matching arm UVs carry full-length bare forearms.
  // Leave the wristbands, individual finger charts and boot islands alone.
  for (let y = 640; y < 866; y++)
    for (let x = 0; x < 1024; x++) {
      const p = (y * 1024 + x) * 4;
      const r = polo[p],
        g = polo[p + 1];
      // Shoe islands abut the sleeve islands at the cuff.
      const left = x < 325,
        right = x >= 755;
      if (y > 709 && r <= g && g > 0) continue;
      if (left || (right && (y <= 850 || r > g * 1.6))) {
        if (left && y >= 829) continue;
        const u = Math.max(41, Math.min(232, left ? x : 1023 - x));
        const v = arms ? y : 746 + Math.round(0.337 * (y - 640));
        const src = (v * 1024 + (arms && !left ? 1023 - u : u)) * 4;
        for (let i = 0; i < 3; i++)
          polo[p + i] =
            (arms || tex)[src + i] *
            (arms ? 0.93 : 1) *
            (0.87 + Math.min(1, (y - 639) / 18) * 0.13);
      }
    }
  return polo;
}
function poloCollar(c, coach = false) {
  c.save();
  // A darker knitted layer just inside the open collar.
  const neck = c.createLinearGradient(0, 498, 0, 550);
  neck.addColorStop(0, "#111318");
  neck.addColorStop(0.59, "#1a1b1e");
  neck.addColorStop(1, "#101217");
  c.fillStyle = neck;
  c.beginPath();
  c.moveTo(476, 487);
  c.lineTo(549, 487);
  c.lineTo(512, 549);
  c.fill();

  const collar = c.createLinearGradient(0, 492, 0, 555);
  collar.addColorStop(0, coach ? "#003068" : "#0f1115");
  collar.addColorStop(0.55, coach ? "#2575bc" : "#27292f");
  collar.addColorStop(1, coach ? "#134883" : "#1d2025");
  c.fillStyle = collar;
  c.shadowBlur = 6;
  c.shadowOffsetY = 3;
  c.shadowColor = "#000e";
  c.beginPath();
  c.moveTo(450, 510);
  c.lineTo(480, 493);
  c.lineTo(512, 556);
  c.lineTo(544, 493);
  c.lineTo(577, 510);
  c.lineTo(553, 554);
  c.lineTo(520, 544);
  c.lineTo(519, 600);
  c.lineTo(505, 600);
  c.lineTo(505, 544);
  c.lineTo(470, 554);
  c.fill();
  c.shadowColor = "transparent";
  c.strokeStyle = coach ? "#092e52" : "#0f1013";
  c.lineWidth = 1.5;
  c.stroke();
  for (let k = 0; k < 2; k++) {
    c.fillStyle = coach ? "#c8dcec" : "#414045";
    c.beginPath();
    c.arc(512, 555 + k * 25, 3, 0, 7);
    c.fill();
  }
  c.restore();
}
// The two officials share the cut of the shirt but have different fabric,
// finishes and insignia. Draw the embroidery in UV space once at load.
function officialKit(tex, coach, arms) {
  const n = 1024,
    canvas = document.createElement("canvas");
  canvas.width = canvas.height = n;
  const c = canvas.getContext("2d", { willReadFrequently: true });
  const buf = new ImageData(shortSleeves(tex, arms), n),
    a = buf.data;
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      let i = (y * n + x) * 4,
        r = a[i],
        g = a[i + 1],
        b = a[i + 2];
      let sleeves = x <= 318 || x >= 706;
      if ((x > 318 && x < 706 && y < 897) || (r > g && y > 442 && y < 640)) {
        const f = Math.max(0.16, (r - 34) / 127);
        const seam =
          (sleeves && y > 625) ||
          (!sleeves && Math.abs(x - 512) > 110 && y > 554);
        const rib = seam ? 0.55 : 1;
        a[i] = (coach ? 12 : 26) * rib * f;
        a[i + 1] = (coach ? 94 : 30) * rib * f;
        a[i + 2] = (coach ? 177 : 35) * rib * f;
      } else if (sleeves && y >= 640 && r > g * 1.06) {
        a[i] *= coach ? 0.95 : 0.98;
        a[i + 1] *= coach ? 0.84 : 0.88;
        a[i + 2] *= coach ? 0.77 : 0.79;
      } else if (y < 437 || (!sleeves && y > 920)) {
        const l = 0.25 * r + 0.57 * g + 0.18 * b;
        a[i] = l * (coach ? 0.36 : 0.52);
        a[i + 1] = l * (coach ? 0.42 : 0.61);
        a[i + 2] = l * (coach ? 0.56 : 0.71);
      }
    }
  c.putImageData(buf, 0, 0);
  poloCollar(c, coach);
  c.save();
  c.translate(561, 605);
  c.scale(0.83, 1);
  c.fillStyle = "#fcf6ec";
  c.strokeStyle = "#ed732d";
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(-20, -20);
  c.quadraticCurveTo(0, -24, 20, -20);
  c.quadraticCurveTo(19, 12, 0, 21);
  c.quadraticCurveTo(-19, 12, -20, -20);
  c.fill();
  c.stroke();
  c.textAlign = "center";
  c.font = "900 8px Arial";
  c.fillStyle = "#081833";
  c.fillText("SWIEQI", 0, -9, 34);
  c.beginPath();
  c.moveTo(-15, -4);
  c.lineTo(15, -4);
  c.lineTo(0, 13);
  c.fill();
  for (let x of [-5, 5]) {
    c.beginPath();
    c.arc(x, 0, 2.3, 0, Math.PI * 2);
    c.fillStyle = "#fa7923";
    c.fill();
  }
  c.restore();
  c.fillStyle = "#e0e5ef";
  c.font = "bold 14px Arial";
  c.textAlign = "center";
  c.fillText(coach ? "HC" : "NF", 461, 604);
  return c.getImageData(0, 0, n, n).data;
}

function jointFilter(v, tri, spacing, president = false) {
  const count = v.length / 11;
  // Build adjacency by position to retain the UV seam while fairing each
  // angular elbow, knuckle and jaw after skinning. The eyes and lips stay put.
  const groups = new Map(),
    neighbors = [];
  for (let i = 0; i < count; i++) {
    const j = i * 11,
      key = v[j] + " " + v[j + 1] + " " + v[j + 2];
    if (!groups.has(key)) groups.set(key, new Set());
    neighbors.push(groups.get(key));
  }
  for (let j = 0; j < tri.length; j += 3)
    for (let d = 0; d < 3; d++) {
      neighbors[tri[j + d]]
        .add(tri[j + ((d + 1) % 3)])
        .add(tri[j + ((d + 2) % 3)]);
    }
  const smooth = [],
    dest = [];
  for (let i = 0; i < count; i++) {
    let j = i * 11,
      x = Math.abs(v[j]),
      z = v[j + 2];
    const w =
      v[j + 4] >= 1
        ? president && z > 1.536 && z < 1.6
          ? 0.43
          : 0
        : x > 0.18 && z > 1.01
          ? 0.32
          : 0;
    if (w > 0 && neighbors[i].size) {
      smooth.push({
        p: i * spacing,
        near: Array.from(neighbors[i], (k) => k * spacing),
        w,
      });
      dest.push(0, 0, 0);
    }
  }
  return function smoothJoints(data) {
    let i = 0;
    for (const { p, near, w } of smooth) {
      for (let d = 0; d < 3; d++) {
        let v = 0;
        for (const q of near) v += data[q + d];
        dest[i++] = data[p + d] * (1 - w) + v * (w / near.length);
      }
    }
    i = 0;
    for (const { p } of smooth)
      for (let d = 0; d < 3; d++) data[p + d] = dest[i++];
  };
}

// Some kit swaps pair different neck and shirt openings. Keep the two UV
// charts and fit the lower neck to the collar before any pose is sampled.
// The winding is monotone around the neck. Use the smaller ring's count,
// interpolating the surplus points on straight edges of the shared polygon.
function fitNeck(source) {
  const { vertices: v, indices: t } = source;
  const points = new Map(),
    ids = new Int32Array(v.length / 11);
  const corners = [null];
  for (let j = 0; j < v.length; j += 11) {
    if (v[j + 2] < 1.39 || v[j + 2] > 1.65 || Math.abs(v[j]) > 0.145) continue;
    const key = [v[j], v[j + 1], v[j + 2], v[j + 4] >= 1].join("/");
    if (!points.has(key)) points.set(key, corners.push([]) - 1);
    const id = (ids[j / 11] = points.get(key));
    corners[id].push(j / 11);
  }
  const boundary = new Map();
  for (let i = 0; i < t.length; i += 3) {
    for (let d = 0; d < 3; d++) {
      const a = ids[t[i + d]],
        b = ids[t[i + ((d + 1) % 3)]];
      if (!a || !b || a === b) continue;
      const key = Math.min(a, b) * corners.length + Math.max(a, b);
      if (boundary.has(key)) boundary.delete(key);
      else boundary.set(key, a);
    }
  }
  const rings = [[], []];
  for (const id of boundary.values()) {
    const group = corners[id],
      j = group[0] * 11;
    const a = Math.atan2(v[j], -v[j + 1]);
    rings[+(v[j + 4] >= 1)].push({
      group,
      j,
      theta: a < -0.001 ? a + 2 * Math.PI : a,
    });
  }
  for (const ring of rings) ring.sort((a, b) => a.theta - b.theta);
  const [body, head] = rings;
  if (!body.length || !head.length) return { ...source, blendNormals() {} };
  const size = Math.min(body.length, head.length);
  const step = (ring, i) => Math.round((i * ring.length) / size);
  const vertices = v.slice(),
    smooth = [];
  // Only the suit's flattened neckline uses the tall folded UV cap.
  const mixed = head.length === 28;
  // Identical weights keep every edge subdivision collinear after skinning.
  const weights = mixed ? [3, 0.84, 4, 0.16, 0, 0] : [3, 1, 0, 0, 0, 0];
  const anchor = (i, k) => {
    const x = v[body[step(body, i % size)].j + k],
      y = v[head[step(head, i % size)].j + k];
    const shirt = mixed ? 0.7 : 0.9;
    return x * shirt + y * (1 - shirt);
  };
  for (let i = 0; i < size; i++) {
    smooth.push([...body[step(body, i)].group, ...head[step(head, i)].group]);
    for (const ring of rings) {
      const start = step(ring, i),
        end = step(ring, i + 1);
      for (let j = start; j < end; j++) {
        const f = (j - start) / (end - start);
        for (const p of ring[j].group) {
          for (let k = 0; k < 3; k++)
            vertices[p * 11 + k] =
              (1 - f) * anchor(i, k) + f * anchor(i + 1, k);
          vertices.set(weights, p * 11 + 5);
        }
      }
    }
  }
  // Relax the displacement over several edge rings. This avoids
  // folding a stiff neck backwards into a high shirt collar.
  const fixed = new Set([...rings[0], ...rings[1]].map((row) => row.group));
  for (const group of corners) {
    if (!group || fixed.has(group)) continue;
    const j = group[0] * 11;
    const ring = rings[+(v[j + 4] >= 1)];
    let sum = 0,
      x = 0,
      y = 0,
      z = 0;
    for (const a of ring) {
      const k = a.j,
        dx = v[k] - v[j],
        dy = v[k + 1] - v[j + 1],
        dz = v[k + 2] - v[j + 2];
      const r2 = (dx * dx + dy * dy + dz * dz) / 0.0049;
      if (r2 >= 1) continue;
      const weight = (1 - r2) ** 2 / (r2 + 0.012);
      sum += weight;
      x += weight * (vertices[k] - v[k]);
      y += weight * (vertices[k + 1] - v[k + 1]);
      z += weight * (vertices[k + 2] - v[k + 2]);
    }
    const free =
      v[j + 4] >= 1
        ? Math.max(
            0,
            Math.min(
              1,
              mixed ? (1.57 - v[j + 2]) * 25 : (1.59 - v[j + 2]) * 20,
            ),
          )
        : 1;
    const f = free / (sum + 1.5);
    for (const p of group) {
      vertices[11 * p] += x * f;
      vertices[11 * p + 1] += y * f;
      vertices[11 * p + 2] += z * f;
    }
  }
  // The formal shirt has a raised inner fold above the shared seam.
  // Leave the seam in place and tuck the nape under that fold. Taper
  // smoothly into the jaw to preserve the head outline above the collar.
  if (mixed) {
    for (const group of corners) {
      if (!group || fixed.has(group)) continue;
      const k = group[0] * 11;
      if (v[k + 4] < 1) continue;
      const z = vertices[k + 2];
      const inset =
        Math.max(0, Math.min(1, (vertices[k + 1] + 0.035) * 55)) *
        Math.max(0, Math.min(1, (z - 1.551) * 130, (1.589 - z) * 69));
      for (const p of group) {
        vertices[11 * p] *= 1 - inset * 0.16;
        vertices[11 * p + 1] *= 1 - inset * 0.22;
      }
    }
  }
  // Sports Male 01's throat was compressed into one plane for the
  // formal shirt. Redistribute the interior of that patch between
  // the fitted rim and the underside of the jaw. Keep UV twins and
  // the two edge rings fixed as a unit. Do this once in bind space.
  if (mixed && body.length === 22 && v.length === 4485 * 11) {
    const patch = new Map();
    for (const group of corners) {
      if (!group || fixed.has(group)) continue;
      const j = group[0] * 11;
      if (v[j + 4] < 1 || v[j + 2] >= 1.55) continue;
      patch.set(ids[group[0]], { group, near: new Set(), faces: [] });
    }
    const cross = (a, b, c, data) => {
      const x = data[b] - data[a],
        y = data[b + 1] - data[a + 1],
        z = data[b + 2] - data[a + 2],
        u = data[c] - data[a],
        w = data[c + 1] - data[a + 1],
        r = data[c + 2] - data[a + 2];
      return [y * r - z * w, z * u - x * r, x * w - y * u];
    };
    for (let i = 0; i < t.length; i += 3) {
      for (let l = 0; l < 3; l++) {
        const a = t[i + l],
          b = t[i + ((l + 1) % 3)],
          c = t[i + ((l + 2) % 3)];
        const node = patch.get(ids[a]);
        if (!node) continue;
        node.near.add(corners[ids[b]][0] * 11);
        node.near.add(corners[ids[c]][0] * 11);
        node.faces.push([b * 11, c * 11, ...cross(a * 11, b * 11, c * 11, v)]);
      }
    }
    for (let pass = 0; pass < 12; pass++) {
      for (const { group, near, faces } of patch.values()) {
        const j = group[0] * 11;
        let x = 0,
          y = 0,
          z = 0,
          neck = 0,
          head = 0;
        for (const k of near) {
          x += vertices[k];
          y += vertices[k + 1];
          z += vertices[k + 2];
          for (let l = k + 5; l < k + 11; l += 2) {
            if (vertices[l] === 4) neck += vertices[l + 1];
            if (vertices[l] === 5) head += vertices[l + 1];
          }
        }
        let dx = x / near.size - vertices[j],
          dy = y / near.size - vertices[j + 1],
          dz = z / near.size - vertices[j + 2];
        // Retain the thickness of the throat as the rings relax.
        const reach = Math.min(1, Math.max(0, (-vertices[j + 1] - 0.008) * 60));
        const radius = Math.hypot(vertices[j], vertices[j + 1]) || 1;
        const outward = 0.28 * Math.max(0, 0.055 - radius) * reach;
        dx += (vertices[j] * outward) / radius;
        dy += (vertices[j + 1] * outward) / radius;
        // Clip the proposed displacement to the unflipped side of
        // every incident triangle, leaving a small numerical margin.
        for (let sweep = 0; sweep < 9; sweep++) {
          let safe = true;
          for (const [b, c, nx, ny, nz] of faces) {
            const ux = vertices[b] - vertices[c],
              uy = vertices[b + 1] - vertices[c + 1],
              uz = vertices[b + 2] - vertices[c + 2];
            const gx = uy * nz - uz * ny,
              gy = uz * nx - ux * nz,
              gz = ux * ny - uy * nx;
            const margin =
              (vertices[j] + dx - vertices[b]) * gx +
              (vertices[j + 1] + dy - vertices[b + 1]) * gy +
              (vertices[j + 2] + dz - vertices[b + 2]) * gz -
              0.003 * (nx * nx + ny * ny + nz * nz);
            if (margin < 0) {
              const d = margin / (gx * gx + gy * gy + gz * gz + 1e-28);
              dx -= gx * d;
              dy -= gy * d;
              dz -= gz * d;
              safe = false;
            }
          }
          if (safe) break;
        }
        neck /= near.size;
        head *= 0.96 / near.size;
        for (const i of group) {
          vertices.set([3, 1 - neck - head, 4, neck, 5, head], 11 * i + 5);
          vertices[11 * i] += dx * 0.7;
          vertices[11 * i + 1] += dy * 0.7;
          vertices[11 * i + 2] += dz * 0.7;
        }
      }
    }
  }
  // UV cuts on an otherwise smooth head and hand need one shading normal.
  // Leave the two mouth rows, the fitted collar and garment folds independent.
  const cuts = new Map();
  for (let j = 0; j < v.length; j += 11) {
    if (v[j + 4] >= 1 ? v[j + 4] > 1.69 : Math.abs(v[j]) < 0.58) continue;
    if (fixed.has(corners[ids[j / 11]])) continue;
    const key = [v[j], v[j + 1], v[j + 2], v[j + 4] >= 1].join("/");
    if (!cuts.has(key)) cuts.set(key, []);
    cuts.get(key).push(j / 11);
  }
  for (const seam of cuts.values()) if (seam.length > 1) smooth.push(seam);
  function blendNormals(normals, stride = 3, offset = 0) {
    for (const seam of smooth) {
      let x = 0,
        y = 0,
        z = 0;
      for (const index of seam) {
        const p = index * stride + offset;
        x += normals[p];
        y += normals[p + 1];
        z += normals[p + 2];
      }
      const inv = 1 / (Math.sqrt(x * x + y * y + z * z) || 1);
      for (const index of seam) {
        const p = index * stride + offset;
        normals[p] = x * inv;
        normals[p + 1] = y * inv;
        normals[p + 2] = z * inv;
      }
    }
  }
  return { ...source, vertices, blendNormals };
}
