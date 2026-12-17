// Bake an independent pose per neighbour once. Keep heads and uniforms in
// the same rig and colour space as the touchline actors. Atlas pixels are
// sourced from the already decoded kit, not from reference photography.
function stadiumLineup(scene, images) {
  const { people, dressed, info, motion, jersey } = Cast.venueRig();
  const d = CentenarySpec.dugout,
    half = d.seats >> 1;
  const atlas = document.createElement("canvas"),
    cell = Look.q > 1 ? 512 : 256;
  atlas.width = 8 * cell;
  atlas.height = 4 * cell;
  const out = atlas.getContext("2d", { willReadFrequently: true });
  const tmp = document.createElement("canvas");
  const tiles = new Map();
  function put(tex, key, kit) {
    if (tiles.has(key)) return tiles.get(key);
    const id = tiles.size;
    if (id >= 32) throw Error("Line-up atlas capacity exceeded");
    const size = Math.sqrt(tex.length / 4);
    tmp.width = tmp.height = size;
    const src = tmp.getContext("2d");
    src.putImageData(new ImageData(tex, size), 0, 0);
    const x = (id % 8) * cell,
      y = (id >> 3) * cell;
    out.drawImage(tmp, x, y, cell, cell);
    if (kit) {
      const img = out.getImageData(x, y, cell, cell),
        a = img.data;
      const logo = kit <= 5 ? jersey(0, kit, 18) : null;
      const uniform = [
        [0],
        [242, 95, 19],
        [24, 90, 193],
        [219, 240, 49],
        [9, 177, 102],
        [177, 71, 216],
      ][kit];
      for (let j = 0; j < cell; j++)
        for (let i = 0; i < cell; i++) {
          const u = i / cell,
            v = j / cell,
            center = u > 0.302 && u < 0.698,
            o = (j * cell + i) * 4;
          if (kit === 6) {
            const G = a[o + 1];
            if ((u < 0.33 || u > 0.67) && v < 0.44) {
              a[o] = a[o + 1] = 8 + G * 0.19;
              a[o + 2] = 13 + G * 0.19;
            } else if ((u > 0.33 && u < 0.67) || (v > 0.44 && v < 0.8)) {
              if (G < 104) {
                a[o] = 14 + G * 0.18;
                a[o + 1] = 69 + G * 0.49;
                a[o + 2] = 142 + G * 0.89;
              } else if (a[o] > 100 && a[o + 2] > 108) {
                a[o] *= 0.14;
                a[o + 1] *= 0.47;
                a[o + 2] *= 0.94;
              }
            }
            continue;
          }
          if (!((center && v < 0.855) || (v > 0.31 && v < 0.56))) continue;
          const trim =
            v < 0.049 ||
            (Math.abs(u - 0.5) > 0.166 && center) ||
            (!center && (v < 0.332 || v > 0.535));
          const label =
            logo[(((v * 256) | 0) * 256 + ((u * 256) | 0)) * 4 + 3] > 75;
          const color = trim ? [21, 35, 57] : label ? [246, 246, 246] : uniform;
          const l = 0.79 + Math.min(1, a[o + 1] / 165) * 0.24;
          for (let k = 0; k < 3; k++) a[o + k] = color[k] * l;
        }
      out.putImageData(img, x, y);
    }
    tiles.set(key, id);
    return id;
  }
  const bodySlots = new Map();
  function pose(id, kit, clip, phase, far, lap = false) {
    const key = [id, kit, clip, phase, far, lap].join("/");
    if (scene.shapes[key]) return key;
    let {
      vertices: v,
      indices: t,
      lensIndexCount = 0,
      head,
      tex,
    } = far ? people[id].far : dressed[id];
    const fabric = id >= 16 ? dressed[id].tex : tex;
    if (!bodySlots.has(fabric)) bodySlots.set(fabric, bodySlots.size);
    if (!kit) kit = id >= 5 && id <= 7 ? 6 : 0;
    // The first-person cut contains only the jacket, sleeves, hands and legs.
    // Share the decoded 2K suit pixels without drawing through a small atlas cell.
    if (lap)
      images.lapSuit = new ImageData(fabric, Math.sqrt(fabric.length / 4));
    const body = lap
      ? 0
      : put(fabric, "body" + bodySlots.get(fabric) + "-" + kit, kit);
    const face = lap ? 0 : put(head, "face" + id);
    const [base, count] = info.clips[clip],
      start = base + 12 * info.count * (phase % count);
    let sample = motion;
    if (id === 1 && !far) {
      sample = motion.slice(start, start + info.count * 12);
      v = mainMotion(v)(sample, 0, mainPerformance(phase / 30, clip));
    }
    const data = new Float32Array((v.length / 11) * 12);
    for (let j = 0, p = 0; j < v.length; j += 11, p += 12) {
      const a = v[j],
        b = v[j + 1],
        c = v[j + 2];
      for (let i = j + 5; i < j + 11 && v[i + 1]; i += 2) {
        const m = (sample === motion ? start : 0) + 12 * v[i],
          s = v[i + 1];
        for (let axis = 0; axis < 3; axis++) {
          const n = m + axis * 4;
          data[p + (axis === 0 ? 0 : 3 - axis)] +=
            (axis === 1 ? -s : s) *
            (sample[n] * a +
              sample[n + 1] * b +
              sample[n + 2] * c +
              sample[n + 3]);
        }
      }
      data[p + 1] -= 0.044 * Math.min(1, Math.max(0, data[p + 1] * 2.35));
      if (lap) {
        data[p + 6] = v[j + 3];
        data[p + 7] = v[j + 4];
        continue;
      }
      const isHead = v[j + 4] >= 1,
        tile = isHead ? face : body;
      const rim = v[j + 3] < 0;
      // The stadium atlas has no frame material. Sample a dark patch
      // of the suit for the same head-mounted geometry used in chats.
      const u = rim ? 0.5 : v[j + 3],
        r = rim ? 0.24 : v[j + 4] - (isHead ? 1 : 0);
      data[p + 6] = ((tile % 8) + clamp(u, 0.003, 0.997)) / 8;
      data[p + 7] = ((tile >> 3) + clamp(r, 0.003, 0.997)) / 4;
    }
    const indices = [];
    // The atlas has no refraction pass. Omit the clear panes so eyes stay visible.
    for (let j = 0; j < t.length - lensIndexCount; j += 3) {
      const a = t[j] * 12,
        b = t[j + 1] * 12,
        c = t[j + 2] * 12;
      if (lap && Math.max(data[a + 1], data[b + 1], data[c + 1]) > 0.925)
        continue;
      indices.push(t[j], t[j + 1], t[j + 2]);
      const x = data[b] - data[a],
        y = data[b + 1] - data[a + 1],
        z = data[b + 2] - data[a + 2];
      const u = data[c] - data[a],
        v = data[c + 1] - data[a + 1],
        w = data[c + 2] - data[a + 2];
      for (const k of [a, b, c]) {
        data[k + 3] += y * w - z * v;
        data[k + 4] += z * u - x * w;
        data[k + 5] += x * v - y * u;
      }
    }
    if (!far) dressed[id].blendNormals(data, 12, 3);
    for (let p = 3; p < data.length; p += 12) {
      const length = Math.hypot(data[p], data[p + 1], data[p + 2]);
      if (length === 0) data[p + 1] = 1;
      else for (let i = 0; i < 3; i++) data[p + i] /= length;
    }
    scene.shapes[key] = { data, indices: Uint32Array.from(indices) };
    return key;
  }
  // Actors facing +Z. Split near and far by physical distance rather than
  // projected size so two cube faces agree at their common edge.
  function add(zone, key, x, y, z, angle, level = 0, width = 1, height = 1) {
    const c = Math.cos(angle),
      s = Math.sin(angle);
    const data = new Float32Array([
      c * width,
      0,
      -s * width,
      0,
      height,
      0,
      s,
      0,
      c,
      x,
      y,
      z,
      255,
      255,
      255,
      zone.startsWith("lap") ? 26 + 1 / 1024 : 26,
    ]);
    scene.groups.push({
      zone,
      key,
      level,
      alpha: false,
      data,
      lo: [x - 0.55, y, z - 0.39],
      hi: [x + 0.55, y + 2, z + 0.81],
    });
  }
  const home = stadiumBench(half);
  for (let b = 0; b < 2; b++)
    for (let index = 0; index < d.seats; index++) {
      const slot = home[index];
      const [id, kit] = b
        ? slot === -1
          ? [1, 0]
          : castList[slot].slice(3, 5)
        : [
            index % 6 === 0 ? 5 : [0, 8, 9, 10, 11, 12, 13, 14][index % 8],
            index % 6 === 0 ? 0 : 2,
          ];
      const clip =
        b && slot !== -1
          ? seatPose(slot)
          : ["relaxed", "scan", "sit"][index % 3];
      const x = stadiumSeatX(b, index);
      const angle =
        b && slot === 23
          ? 0.219
          : b && slot === 24
            ? -0.232
            : 0.079 * Math.sin(index * 9);
      for (let level of [1, 2]) {
        const key = pose(id, kit, clip, (index * 15) % 67, level === 2);
        add(
          "person" + b + "-" + index,
          key,
          x,
          0.055,
          d.seatZ,
          angle,
          level,
          id === 17 ? 1.12 : 0.974,
          id === 17 ? 1.035 : 1,
        );
        if (b && index !== half && level === 1)
          add("fill" + index, key, d.centres[1], 0.055, d.seatZ, angle);
      }
      add(
        "lap" + b + "-" + index,
        pose(1, 0, "sit", 0, false, true),
        x,
        0.055,
        d.seatZ,
        0,
      );
    }
  add("fourth", pose(0, 3, "sit", 40, true), 0, 0.054, d.seatZ, 0);
  images.people = atlas;
  // The development camera can dress a corner with a fictional match lineup.
  return { add, pose };
}
