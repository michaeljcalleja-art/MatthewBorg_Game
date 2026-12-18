// Microsoft Rocketbox, MIT. World-space bone transforms sampled at 30 Hz.
// Rasterise the deformed mesh into a local depth buffer so mobile browsers
// and devices without a GPU can use the very same geometry and animation.
const Cast = (() => {
  let renderClose,
    dressed,
    mainBase,
    mainMid,
    plain,
    info,
    motion,
    people,
    ready,
    cache = new Map(),
    pixels = 0;
  // Collapse spatial clusters once in bind space for the small running
  // figures. Split at UV islands to avoid stretching shirt ink over skin.
  function lod(source) {
    const { vertices: v, indices: t } = source;
    const bins = new Map(),
      vertices = [],
      indices = [],
      which = [];
    for (let i = 0; i < v.length; i += 11) {
      const head = v[i + 4] >= 1;
      const neck = v[i + 2] > 1.45 && v[i + 2] < 1.59 && Math.abs(v[i]) < 0.115;
      const f = neck ? 10000 : head ? 24 : 20;
      const key = [
        Math.round(v[i] * f),
        Math.round(v[i + 1] * f),
        Math.round(v[i + 2] * f),
        Math.floor(v[i + 3] * 4),
        Math.floor(v[i + 4] * 4),
      ].join("/");
      if (!bins.has(key)) {
        bins.set(key, vertices.length / 11);
        vertices.push(...v.subarray(i, i + 11));
      }
      which.push(bins.get(key));
    }
    for (let i = 0; i < t.length; i += 3) {
      let a = which[t[i]],
        b = which[t[i + 1]],
        d = which[t[i + 2]];
      if (a !== b && a !== d && b !== d) indices.push(a, b, d);
    }
    return {
      ...source,
      vertices: new Float32Array(vertices),
      indices: new Uint16Array(indices),
    };
  }
  async function load() {
    let completed = 0;
    const progress = (value) => {
      completed++;
      document.getElementById("start").textContent =
        "Loading squad " + Math.floor((100 * completed) / 11) + "%";
      return value;
    };
    const get = async (path) => {
      let r = await fetch("cast/" + path);
      if (!r.ok) throw Error(path);
      return r;
    };
    const atlas = async (name, size, count, cols) => {
      const image = new Image();
      image.src = "cast/" + name + (name.includes(".") ? "" : ".jpg");
      await image.decode();
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = size;
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      return Array.from({ length: count }, (_, i) => {
        ctx.drawImage(image, -(i % cols) * size, -Math.floor(i / cols) * size);
        return ctx.getImageData(0, 0, size, size).data;
      });
    };
    let file, bodies, heads, extra, nicky, liam, matt, relief, suit;
    [
      info,
      motion,
      file,
      bodies,
      heads,
      extra,
      nicky,
      liam,
      matt,
      relief,
      suit,
    ] = await Promise.all(
      [
        get("plays.json").then((r) => r.json()),
        get("plays.bin")
          .then((r) => r.arrayBuffer())
          .then((b) => Float32Array.from(new Int16Array(b), (v) => v / 10000)),
        get("squad.bin").then((r) => r.arrayBuffer()),
        atlas("uniforms", 1024, 7, 3),
        atlas("faces", 512, 16, 4),
        get("officials.bin").then((r) => r.arrayBuffer()),
        atlas("nicky", 1024, 1, 1),
        atlas("liam", 1024, 1, 1),
        atlas("main-face.webp", 2048, 1, 1),
        atlas("main-relief.webp", 2048, 1, 1),
        atlas("main-suit.webp", 2048, 1, 1),
      ].map((job) => Promise.resolve(job).then(progress)),
    );
    heads.push(nicky[0], liam[0]);
    if (matt) heads[1] = matt[0];
    let offset = 0;
    // Each squad member has separate facial geometry and a shared kit material.
    people = [0, 1, 2, 3, 4, 5, 5, 5, 0, 0, 0, 0, 0, 0, 0, 6, 6, 6].map(
      (body, id) => {
        if (id === 16) {
          file = extra;
          offset = 0;
        }
        const [n, m] = new Uint32Array(file, offset, 2);
        const vertices = new Float32Array(file, offset + 8, n * 11);
        const indices = new Uint16Array(file, offset + 8 + n * 44, m);
        offset = (offset + 8 + n * 44 + m * 2 + 3) & ~3;
        return { vertices, indices, tex: bodies[body], head: heads[id] };
      },
    );
    people[1] = fitMainHead(people[1]);
    people[1].relief = relief[0];
    people[1].tex = suit[0];
    dressed = people.map(fitNeck);
    for (let i of [16, 17])
      dressed[i].tex = officialKit(people[i].tex, i === 17, bodies[0]);
    for (let i = 0; i < people.length; i++) people[i].far = lod(dressed[i]);
    mainBase = fitMainSuit(dressed[1]);
    dressed[1] = addMainHair(mainBase, info.head);
    mainMid = addMainHair(mainBase, info.head, true, 1);
    // Keep distinct seam vertices and the frame silhouette in the lowest LOD.
    people[1].far = addMainHair(lod(mainBase), info.head, true, 0);
    mainMid.smooth = jointFilter(mainMid.vertices, mainMid.indices, 3);
    for (let id = 0; id < dressed.length; id++) {
      const rig = dressed[id];
      rig.smooth = jointFilter(rig.vertices, rig.indices, 3);
    }
    try {
      renderClose = portraitRenderer();
    } catch (e) {
      if (typeof capture !== "undefined") throw e;
      renderClose = null;
    }
  }
  // Jersey numbers and crest are mapped to the shirt UVs, so they deform with the torso.
  const badges = new Map();
  function jersey(id, kit, shirt) {
    if (!kit) return;
    const number =
      shirt ?? [18, 0, 0, 0, 10, 0, 0, 0, 14, 22, 31, 21, 17, 26, 33][id];
    if (badges.has(number)) return badges.get(number);
    let sheet = document.createElement("canvas");
    sheet.width = sheet.height = 256;
    const brush = sheet.getContext("2d");
    brush.textAlign = "center";
    brush.fillStyle = "white";
    brush.font = "bold 47px Arial";
    brush.save();
    brush.translate(128, 70);
    brush.rotate(Math.PI);
    brush.fillText(number, 0, 16, 65);
    brush.restore();
    brush.font = "bold 11px Arial";
    brush.fillText("SWIEQI", 128, 172, 71);
    brush.fillStyle = "#fff";
    brush.beginPath();
    brush.moveTo(143, 140);
    brush.lineTo(155, 140);
    brush.lineTo(154, 151);
    brush.lineTo(149, 155);
    brush.lineTo(144, 151);
    brush.fill();
    brush.fillStyle = "#172644";
    brush.fillRect(146, 143, 7, 6);
    const data = brush.getImageData(0, 0, 256, 256).data;
    badges.set(number, data);
    return data;
  }
  // Poses are rasterised synchronously. The cache keeps the finished image,
  // so all rigs can share these scratch buffers between draws.
  let scratch = new Float32Array(0),
    depth = new Float32Array(0);
  function pose(
    id,
    clip,
    frame,
    angle,
    scale,
    kit,
    tilt,
    shirt,
    direct,
    performance,
  ) {
    const rig =
      scale <= 62
        ? people[id].far
        : id === 1 && scale < 232
          ? mainMid
          : dressed[id];
    let { vertices: v, indices: tri, tex, head } = rig;
    const texWidth = Math.sqrt(tex.length / 4);
    const print = jersey(id, kit, shirt);
    const wet = Look.light.wet,
      lutR = Look.luts[0],
      lutG = Look.luts[1],
      lutB = Look.luts[2];
    const fine = Look.cfg.actors && scale >= 135,
      hsize = Math.sqrt(head.length * 0.25);
    const distance = typeof tilt === "string" ? portraitDistance(tilt) : 0;
    if (distance) tilt = 0;
    const seated =
      ["sit", "scan", "relaxed", "nervous", "scratch"].includes(clip) ||
      clip.startsWith("sit-");
    const width =
      id === 17
        ? 1.22
        : id === 16
          ? 1.015
          : id === 1
            ? 1.05
            : 1 + 0.022 * (((id * 17) % 7) - 3);
    const height =
      id === 17
        ? 1.079
        : id === 1
          ? 1
          : id === 16
            ? 0.98
            : 1 + 0.013 * (((id * 3) % 9) - 4);
    const mouth = /argue|rant|talk|glare/.test(clip)
      ? Math.abs(Math.sin(frame * 0.39)) * 0.012
      : 0;
    const blink = (frame + id * 11 + 1) % 73 < 4;
    const speaker = clip === "sit-talk";
    if (speaker) clip = "sit";
    const seatedGesture = clip.startsWith("sit-");
    if (seatedGesture) clip = clip.slice(4);
    const stride = info.count * 12,
      offset = info.clips[clip][0] + frame * stride;
    const turn = seated && Math.abs(angle) < 1.53 && angle !== 0;
    const co = turn ? 1 : Math.cos(angle),
      si = turn ? 0 : Math.sin(angle);
    const w = Math.ceil(
        scale *
          (clip === "tumble"
            ? 3.1
            : clip === "run" || clip === "walk"
              ? 1.83
              : ["sit", "scan", "nervous", "idle", "relaxed"].includes(clip)
                ? 1.64
                : 2.12),
      ),
      h = Math.ceil(scale * 2.34),
      ox = w / 2,
      oy = scale * 2.04;
    const count = v.length / 11;
    if (scratch.length < count * 7) scratch = new Float32Array(count * 7);
    const xyz = scratch.subarray(0, count * 3);
    let m = motion;
    // Anchor the animated upper body to the seated pelvis. Bones 72–79 are legs.
    if (seatedGesture) {
      let seated = info.clips.sit[0],
        hip = 0.89518;
      m = motion.slice(offset, offset + stride);
      for (let row = 0; row < 12; row += 4) {
        const difference =
          motion[seated + row + 3] +
          hip * motion[seated + row + 2] -
          m[row + 3] -
          hip * m[row + 2];
        for (let bone = 1; bone < 72; bone++)
          m[bone * 12 + row + 3] += difference;
      }
      m.set(motion.subarray(seated, seated + 12), 0);
      m.set(motion.subarray(seated + 72 * 12, seated + stride), 72 * 12);
    }
    let start = seatedGesture ? 0 : offset;
    // Add a short ease into the forceful upper-body gestures, with legs
    // anchored to the same seated or standing reference as the destination.
    if (
      Look.cfg.motion &&
      frame < 6 &&
      ["argue", "rant", "push", "clap", "talk"].includes(clip)
    ) {
      let f = frame / 6,
        w = f * f * (3 - 2 * f),
        base = info.clips[seatedGesture ? "sit" : "idle"][0];
      const sample = m.slice(start, start + stride);
      for (let j = 0; j < 72 * 12; j++)
        sample[j] = motion[base + j] * (1 - w) + sample[j] * w;
      m = sample;
      start = 0;
    }
    if (turn) {
      m = seatedTurn(m, start, stride, angle, speaker, frame);
      start = 0;
    }
    // Rotate the rig's jaw, lower lip and tongue around their common
    // pivot. The jaw skin and any textured stubble use the same weights.
    if (performance && scale > 62) {
      // Preserve the shared 30 Hz clips. Only this pose receives the
      // expressive jaw, relaxed knuckles and shifts of the shoulders.
      m = m.slice(start, start + stride);
      start = 0;
      rig.performMain ??= mainMotion(v);
      v = rig.performMain(m, 0, performance);
    } else if (fine && Look.cfg.motion && mouth) {
      m = m.slice(start, start + stride);
      start = 0;
      const c = Math.cos(mouth * 9),
        s = Math.sin(mouth * 9);
      for (let bone = 8; bone <= 12; bone++) {
        for (let j = bone * 12; j < (bone + 1) * 12; j += 4) {
          const y = m[j + 1],
            z = m[j + 2];
          m[j + 1] = c * y + s * z;
          m[j + 2] = c * z - s * y;
          m[j + 3] += (y - m[j + 1]) * -0.02537 + (z - m[j + 2]) * 1.6177;
        }
      }
    }
    for (let j = 0, p = 0; j < v.length; j += 11, p += 3) {
      let a = v[j],
        b = v[j + 1],
        d = v[j + 2],
        X = 0,
        Y = 0,
        Z = 0;
      if (id >= 16 && v[j + 4] < 1 && Math.abs(a) > 0.22 && d > 1.015) {
        const fullness =
          Math.min(1, (Math.abs(a) - 0.22) * 10) *
          Math.min(1, Math.max(0, (0.605 - Math.abs(a)) * 8));
        b += (b + 0.011) * 0.18 * fullness;
      }
      if (id === 16 && v[j + 4] > 1) {
        const crown = Math.min(1, Math.max(0, (d - 1.715) * 14));
        a *= 1 + 0.09 * crown;
        d += 0.007 * crown;
      }
      if (id !== 1 && fine && Look.cfg.motion && v[j + 4] > 1 && b < -0.069) {
        const eyes = Math.abs(Math.abs(a) - 0.034);
        if (eyes < 0.023 && Math.abs(d - 1.687) < 0.013) {
          if (blink) d += (1.687 - d) * 0.78;
          else if (b < -0.101) a += 0.0018 * Math.sin((frame >> 3) * 3 + id);
        }
      }
      for (let l = j + 5; l < j + 11 && v[l + 1]; l += 2) {
        let k = start + v[l] * 12,
          s = v[l + 1];
        X += (m[k] * a + m[k + 1] * b + m[k + 2] * d + m[k + 3]) * s;
        Y += (m[k + 4] * a + m[k + 5] * b + m[k + 6] * d + m[k + 7]) * s;
        Z += (m[k + 8] * a + m[k + 9] * b + m[k + 10] * d + m[k + 11]) * s;
      }
      // Keep Liam's shoulders broad without spreading his shoes or
      // taking over a neighbour's arm rest in the narrow bucket row.
      const fit = seated ? Math.max(0, Math.min(1, (Z - 0.6) * 2.65)) : 1;
      X *= 1 + (width - 1) * fit;
      if (seated) {
        // The narrow seat is lower than the motion capture chair.
        Z -= 0.044 * Math.min(1, Math.max(0, Z * 2.35));
        if (Z < 1.19 && Math.abs(X) > 0.24) {
          const sleeve =
            Math.sign(X) *
            (0.24 + 0.062 * Math.tanh((Math.abs(X) - 0.24) / 0.062));
          // Feather the seated arm-rest correction into the upper sleeve.
          X += (sleeve - X) * Math.min(1, (1.19 - Z) / 0.18);
        }
      }
      Y *= 1 + (width - 1) * 0.77 * fit;
      if (seated) Z += Math.max(Z - 0.47, 0) * (height - 1);
      else Z *= height;
      if (
        fine &&
        Look.cfg.motion &&
        v[j + 4] < 1 &&
        d > 0.86 &&
        d < 1.08 &&
        Math.abs(a) < 0.25
      ) {
        Y +=
          0.006 *
          Math.sin(frame * 0.27 + 12 * a + id) *
          Math.sin((d - 0.86) * 14.28);
      }
      let z = -Y * co - X * si;
      xyz[p] = ox + (X * co - Y * si) * scale;
      xyz[p + 1] = oy - (Z - z * tilt) * scale;
      xyz[p + 2] = z * scale;
    }
    if (fine && rig.smooth) rig.smooth(xyz);
    // Keep the whole body above its receiving plane, including the last
    // frames of the forward fall. Retain the vertical motion of the run.
    if (clip === "tumble" && frame >= 25) {
      let lowest = -Infinity;
      for (let i = 1; i < xyz.length; i += 3)
        lowest = Math.max(lowest, xyz[i] - xyz[i + 1] * tilt);
      for (let i = 1; i < xyz.length; i += 3)
        xyz[i] += oy - lowest + 0.007 * scale;
    }
    // Average the face normals on the posed mesh before lighting. Use the
    // depth-buffer projection for both the surface and its per-vertex light.
    const normals = scratch.subarray(count * 3, count * 6).fill(0);
    for (let j = 0; j < tri.length; j += 3) {
      let a = tri[j] * 3,
        b = tri[j + 1] * 3,
        d = tri[j + 2] * 3;
      const x = xyz[b] - xyz[a],
        y = xyz[b + 1] - xyz[a + 1],
        z = xyz[b + 2] - xyz[a + 2],
        u = xyz[d] - xyz[a],
        v = xyz[d + 1] - xyz[a + 1],
        r = xyz[d + 2] - xyz[a + 2],
        dx = y * r - z * v,
        dy = z * u - x * r,
        dz = x * v - y * u;
      for (let l = j; l < j + 3; l++) {
        const i = tri[l] * 3;
        normals[i] += dx;
        normals[i + 1] += dy;
        normals[i + 2] += dz;
      }
    }
    if (scale > 62) rig.blendNormals(normals);
    if (distance) projectPortrait(xyz, ox, oy, scale, distance);
    // Hand attachment for the referee’s card and Matthew’s bottle.
    const k = start + 56 * 12;
    let x = m[k] * -0.615 - m[k + 1] * 0.087 + m[k + 2] * 1.012 + m[k + 3],
      y = m[k + 4] * -0.615 - m[k + 5] * 0.087 + m[k + 6] * 1.012 + m[k + 7],
      z = m[k + 8] * -0.615 - m[k + 9] * 0.087 + m[k + 10] * 1.012 + m[k + 11];
    // A held prop must track the wrist under the same perspective.
    const palm = distance ? distance / (distance + y * co + x * si) : 1;
    const feet = [];
    if (scale >= 96) {
      for (const s of [-1, 1]) {
        let lo = Infinity,
          hi = -Infinity,
          sole = -Infinity;
        for (let i = 0, p = 0; i < v.length; i += 11, p += 3) {
          if (v[i + 2] > 0.062 || v[i] * s <= 0) continue;
          lo = Math.min(lo, xyz[p]);
          hi = Math.max(hi, xyz[p]);
          sole = Math.max(sole, xyz[p + 1]);
        }
        if (isFinite(lo))
          feet.push([((lo + hi) * 0.5 - ox) / scale, (sole - oy) / scale]);
      }
    }
    // Crop transparent margins out of the pose cache.
    let left = w,
      top = h,
      right = 0,
      bottom = 0;
    for (let i = 0; i < xyz.length; i += 3) {
      left = Math.min(left, xyz[i]);
      top = Math.min(top, xyz[i + 1]);
      right = Math.max(right, xyz[i]);
      bottom = Math.max(bottom, xyz[i + 1]);
    }
    let cut = document.createElement("canvas");
    left = Math.max(0, Math.floor(left) - 3);
    top = Math.max(0, Math.floor(top) - 3);
    cut.width = Math.ceil(right) - left + 4;
    cut.height = Math.ceil(bottom) - top + 4;
    const gpu =
      !direct &&
      scale >= 145 &&
      Look.cfg.actors &&
      renderClose &&
      renderClose(
        cut,
        left,
        top,
        ox,
        oy,
        scale,
        xyz,
        normals,
        v,
        tri,
        id,
        head,
        tex,
        kit,
        print,
        people[id].relief,
        rig.lensIndexCount || 0,
      );
    if (!gpu) {
      const lightAt = scratch.subarray(count * 6, count * 7);
      for (let i = 0; i < normals.length; i += 3) {
        const x = normals[i],
          y = normals[i + 1],
          z = normals[i + 2],
          inv = 1 / (Math.sqrt(x * x + y * y + z * z) || 1);
        const front = z < 0 ? -1 : 1;
        lightAt[i / 3] = Look.shade(
          x * inv * front,
          y * inv * front,
          z * inv * front,
        );
      }
      // Preserve the full projection coordinates and clip bounds. Only
      // allocate and upload the visible rectangle, without a second canvas.
      const stride = cut.width,
        size = stride * cut.height;
      const origin = top * stride + left;
      const ctx = cut.getContext("2d"),
        image = ctx.createImageData(stride, cut.height),
        out = image.data;
      if (depth.length < size) depth = new Float32Array(size);
      depth.fill(-100000, 0, size);
      for (let t = 0; t < tri.length - (rig.lensIndexCount || 0); t += 3) {
        let A = tri[t],
          B = tri[t + 1],
          C = tri[t + 2],
          a = A * 3,
          b = B * 3,
          d = C * 3;
        let x = xyz[a],
          y = xyz[a + 1],
          z = xyz[a + 2],
          x1 = xyz[b] - x,
          y1 = xyz[b + 1] - y,
          z1 = xyz[b + 2] - z,
          x2 = xyz[d] - x,
          y2 = xyz[d + 1] - y,
          z2 = xyz[d + 2] - z;
        let det = x1 * y2 - x2 * y1;
        if (Math.abs(det) < 0.0001) continue;
        let sign = 1,
          baseLight = sign * lightAt[A],
          dl = sign * lightAt[B] - baseLight,
          el = sign * lightAt[C] - baseLight;
        let u = v[A * 11 + 3],
          r = v[A * 11 + 4],
          du = v[B * 11 + 3] - u,
          dr = v[B * 11 + 4] - r,
          eu = v[C * 11 + 3] - u,
          er = v[C * 11 + 4] - r;
        let left = Math.max(0, Math.ceil(x + Math.min(0, x1, x2))),
          right = Math.min(w - 1, Math.floor(x + Math.max(0, x1, x2))),
          top = Math.max(0, Math.ceil(y + Math.min(0, y1, y2))),
          bottom = Math.min(h - 1, Math.floor(y + Math.max(0, y1, y2)));
        for (let j = top; j <= bottom; j++)
          for (let i = left; i <= right; i++) {
            let f = ((i - x) * y2 - (j - y) * x2) / det,
              q = ((j - y) * x1 - (i - x) * y1) / det;
            if (f < -0.00001 || q < -0.00001 || f + q > 1.00001) continue;
            let pos = j * stride + i - origin,
              D = z + z1 * f + z2 * q;
            if (D < depth[pos]) continue;
            depth[pos] = D;
            let U = u + du * f + eu * q,
              V = r + dr * f + er * q,
              index =
                V >= 1
                  ? ((((V - 1) * hsize) | 0) * hsize + ((U * hsize) | 0)) * 4
                  : (((V * texWidth) | 0) * texWidth + ((U * texWidth) | 0)) *
                    4;
            let cloth = V >= 1 ? head : tex,
              R = cloth[index],
              G = cloth[index + 1],
              L = cloth[index + 2];
            if (U < 0 && id === 1) {
              const hair = U < -3.5,
                hinge = U === -2;
              R = hair ? 46 : hinge ? 155 : 16;
              G = hair ? 37 : hinge ? 162 : 22;
              L = hair ? 32 : hinge ? 163 : 32;
            }
            let light = baseLight + dl * f + el * q;
            if (kit && V < 1) {
              const center = U > 0.302 && U < 0.698;
              if ((center && V < 0.855) || (V > 0.31 && V < 0.56)) {
                let lum = 0.79 + Math.min(1, G / 165) * 0.24;
                let label =
                  print[(((V * 256) | 0) * 256 + ((U * 256) | 0)) * 4 + 3];
                if (
                  V < 0.049 ||
                  (Math.abs(U - 0.5) > 0.166 && center) ||
                  (!center && (V < 0.332 || V > 0.535))
                ) {
                  R = 21;
                  G = 35;
                  L = 57;
                } else if (label > 75 && (kit === 1 || V < 0.49)) {
                  R = G = L = 246;
                } else if (kit === 1) {
                  R = 242 * lum;
                  G = 95 * lum;
                  L = 19 * lum;
                } else if (kit === 4) {
                  R = 9 * lum;
                  G = 177 * lum;
                  L = 102 * lum;
                } else if (kit === 5) {
                  R = 177 * lum;
                  G = 71 * lum;
                  L = 216 * lum;
                } else if (kit === 2) {
                  R = 24 * lum;
                  G = 90 * lum;
                  L = 193 * lum;
                } else {
                  R = 224 * lum;
                  G = 241 * lum;
                  L = 41 * lum;
                }
              } else if (
                (V < 0.21 || V > 0.86) &&
                G > 135 &&
                Math.abs(R - G) < 30
              ) {
                R = G = 27;
                L = 41;
              } else if (id === 9 || id === 12) {
                R *= id === 9 ? 0.69 : 0.82;
                G *= id === 9 ? 0.65 : 0.79;
                L *= id === 9 ? 0.6 : 0.73;
              }
            } else if (id >= 5 && id <= 7 && V < 1) {
              if ((U < 0.33 || U > 0.67) && V < 0.44) {
                let v = 8 + G * 0.19;
                R = v;
                G = v + 1;
                L = v + 5;
              } else if ((U > 0.33 && U < 0.67) || (V > 0.44 && V < 0.8)) {
                if (G < 104) {
                  R = 14 + G * 0.18;
                  G = 69 + G * 0.49;
                  L = 142 + G * 0.89;
                } else if (
                  R > 100 &&
                  G > 105 &&
                  L > 108 &&
                  Math.abs(U - 0.5) > 0.008
                ) {
                  R *= 0.14;
                  G *= 0.47;
                  L *= 0.94;
                }
              } else if (id !== 5 && V > 0.8 && R > G + 10) {
                R *= 1.21;
                G *= 1.26;
                L *= 1.39;
              }
            }
            if (id === 16 && V >= 1 && v[A * 11 + 2] > 1.745 && R > 63) {
              const hair = Math.max(0.24, 1 - (v[A * 11 + 2] - 1.745) * 25);
              R *= hair;
              G *= hair;
              L *= hair;
            }
            if (fine) {
              const grain =
                ((Math.imul(index >> 2, 2654435761) >>> 24) - 128) * 0.00034;
              if (V >= 1) {
                light = 0.83 * light + 0.155 + grain * 0.46;
                if (R > G + 16 && R > L + 13) {
                  R *= 1.035;
                  L *= 0.96;
                }
                if (wet) light *= 0.9;
                if (V > 1.85 && U < 0.36 && U > 0.18) {
                  light *= 1.075;
                  if (G > 110 && U > 0.25 && U < 0.262) light += 0.14;
                }
              } else {
                const rib =
                  (Math.floor(U * 390) + Math.floor(V * (kit ? 513 : 697))) & 1;
                light += grain * 0.85 + (rib ? 0.016 : -0.016);
                if (wet) light = light * 0.83 + 0.23 * Math.max(0, light - 1);
                if (kit && v[A * 11 + 2] < 0.21) {
                  R *= 0.78 + 0.04 * (id % 5);
                  L *= 0.88 + 0.07 * (id % 4);
                }
              }
            }
            let n = pos * 4;
            const row = Math.min(255, Math.max(0, (light * 140) | 0)) << 8;
            out[n] = lutR[row + Math.min(R | 0, 255)];
            out[n + 1] = lutG[row + Math.min(G | 0, 255)];
            out[n + 2] = lutB[row + Math.min(L | 0, 255)];
            out[n + 3] = 255;
          }
      }
      ctx.putImageData(image, 0, 0);
    }
    return {
      surface: cut,
      feet,
      ox: ox - left,
      oy: oy - top,
      scale,
      hx: (x * co - y * si) * palm,
      hy: distance
        ? (matchLens.eye - z) * palm - matchLens.eye
        : -(z + (y * co + x * si) * tilt),
    };
  }
  function draw(
    ctx,
    x,
    y,
    k,
    id,
    clip,
    time,
    angle,
    kit = 0,
    tilt = 0.22,
    shirt,
  ) {
    const motionName = clip === "sit-talk" ? "sit" : clip.replace("sit-", "");
    const length = info.clips[motionName][1];
    if (["trip", "kick", "bottle", "tumble", "card", "whistle"].includes(clip))
      time = Math.min(time, (length - 1) / 30);
    let far = k < [84, 70, 55, 45][Look.q],
      step = far
        ? [6, 5, 4, 3][Look.q]
        : ["sit", "relaxed", "scan", "nervous", "idle"].includes(clip)
          ? 5
          : Look.q === 0
            ? 3
            : 2;
    if (!far && renderClose?.software) {
      if (
        clip === "sit" ||
        clip === "relaxed" ||
        clip === "scan" ||
        clip === "nervous" ||
        clip === "idle"
      )
        step = 8;
      if (clip === "sit-talk") step = 3;
    }
    let f = Math.floor(((Math.max(0, time) * 30) % length) / step) * step;
    const steps = far ? 4 : 24;
    let a = Math.round((angle * steps) / Math.PI) % (2 * steps);
    const density = ctx.getTransform().a;
    const screen = k * Math.max(1, Math.abs(density));
    const lead = id === 1 || id === 16 || id === 17;
    const limit =
      id === 1
        ? [610, 924, 1104, 1260][Look.q]
        : lead
          ? [455, 745, 875, 1000][Look.q]
          : [304, 491, 620, 778][Look.q];
    // Thumbnail cards and distant runners need no offscreen GL readback.
    let scale = far
      ? k < 38
        ? 38
        : 62
      : screen < 102
        ? 110
        : Math.min(limit, Math.ceil((screen * 1.14) / 48) * 48);
    if (
      ctx.canvas.width === 192 &&
      ctx.canvas.height === 120 &&
      renderClose?.software
    )
      scale = 144;
    if (renderClose?.software && !lead && scale < 250 && clip !== "sit-talk")
      scale = Math.min(scale, 144);
    // On CPU-backed WebGL a depth pass and synchronous readback for
    // every moving player stalls a brawl or camera sweep. Rasterise
    // those poses directly, keeping the high-quality path for the bench,
    // the two speakers, and the red-card close-up.
    const direct = !!(
      renderClose?.software &&
      g &&
      ((g.view && g.chat === null) || (g.scene && g.scene.id !== "exit"))
    );
    if (direct && !far) {
      // The software brawl draws several full rigs every frame. At its
      // widest cut the face is tiny. Keep the 2K map and use fewer ribbons.
      const crowd = g.scene?.id === "trip" && g.scene.t > 1.57;
      const limit =
        id !== 1
          ? [190, 225, 288, 340]
          : crowd
            ? [208, 230, 306, 360]
            : [265, 372, 465, 515];
      scale = Math.min(scale, limit[Look.q]);
    }
    const performance =
      id === 1 && !far ? mainMatchPose(clip, f, angle, g) : null;
    let key = [
      performance?.key,
      direct,
      Look.serial,
      Math.round(Look.view * 4),
      id,
      clip,
      f,
      a,
      scale,
      kit,
      tilt,
      shirt,
    ].join("/");
    let o = cache.get(key);
    if (!o) {
      o = pose(
        id,
        clip,
        f,
        (a * Math.PI) / steps,
        scale,
        kit,
        tilt,
        shirt,
        direct,
        performance,
      );
      pixels += o.surface.width * o.surface.height;
      while (
        pixels > [4200000, 7800000, 12500000, 16700000][Look.q] &&
        cache.size
      ) {
        let key = cache.keys().next().value,
          old = cache.get(key);
        pixels -= old.surface.width * old.surface.height;
        cache.delete(key);
      }
      cache.set(key, o);
    } else {
      cache.delete(key);
      cache.set(key, o);
    }
    const seated =
      ["sit", "relaxed", "scan", "nervous", "scratch", "shrug"].includes(
        clip,
      ) || clip.startsWith("sit-");
    if (
      (ctx.canvas.id === "pitch" || (seated && ctx.canvas.width >= 300)) &&
      clip !== "tumble" &&
      clip !== "exit"
    )
      Look.shadow(ctx, x, y, k, o, seated);
    let s = k / o.scale;
    ctx.drawImage(
      o.surface,
      x - o.ox * s,
      y - o.oy * s,
      o.surface.width * s,
      o.surface.height * s,
    );
    return [x + o.hx * k, y + o.hy * k];
  }
  return {
    prepare: () =>
      (ready ??= load().catch((e) => {
        ready = null;
        throw e;
      })),
    // Share the already decoded bind meshes and skeleton with the office.
    venueRig: () => ({ people, dressed, info, motion, jersey }),
    get closeRenderer() {
      return renderClose ? "webgl2" : "cpu";
    },
    officeRig: (glasses = true) => ({
      matt: glasses
        ? dressed[1]
        : (plain ??= addMainHair(mainBase, info.head, false)),
      polo: people[16],
      info,
      motion,
    }),
    draw,
  };
})();
