// Microsoft Rocketbox, MIT. World-space bone transforms sampled at 30 Hz.
// Rasterise the deformed mesh into a local depth buffer so mobile browsers
// and devices without a GPU can use the very same geometry and animation.
const Cast = (() => {
  let info,
    motion,
    people,
    ready,
    cache = new Map(),
    pixels = 0;
  async function load() {
    const get = async (path) => {
      let r = await fetch("cast/" + path);
      if (!r.ok) throw Error(path);
      return r;
    };
    const loadActor = async (name, id) => {
      let img = new Image();
      img.src = "cast/" + name + ".jpg";
      let file = await (await get(id + ".bin")).arrayBuffer(),
        count = new Uint32Array(file, 0, 1)[0];
      await img.decode();
      let canvas = document.createElement("canvas");
      canvas.width = 1024;
      canvas.height = 2048;
      let ctx = canvas.getContext("2d");
      ctx.drawImage(img, 0, 0);
      return {
        vertices: new Float32Array(file, 4, count * 11),
        indices: new Uint16Array(file, 4 + count * 44),
        tex: ctx.getImageData(0, 0, 1024, 2048).data,
      };
    };
    [info, motion, people] = await Promise.all([
      get("motion.json").then((r) => r.json()),
      get("motion.bin")
        .then((r) => r.arrayBuffer())
        .then((b) => new Float32Array(b)),
      Promise.all(["301", "008", "020", "016", "300"].map(loadActor)),
    ]);
  }
  function pose(id, clip, frame, angle, scale, kit, tilt) {
    const { vertices: v, indices: tri, tex } = people[id];
    const seatedGesture = clip.startsWith("sit-");
    if (seatedGesture) clip = clip.slice(4);
    const stride = info.count * 12,
      offset = info.clips[clip][0] + frame * stride;
    const co = Math.cos(angle),
      si = Math.sin(angle);
    const w = Math.ceil(scale * 2.12),
      h = Math.ceil(scale * 2.34),
      ox = w / 2,
      oy = scale * 2.04;
    let xyz = new Float32Array((v.length / 11) * 3),
      m = motion;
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
    for (let j = 0, p = 0; j < v.length; j += 11, p += 3) {
      let a = v[j],
        b = v[j + 1],
        d = v[j + 2],
        X = 0,
        Y = 0,
        Z = 0;
      for (let l = j + 5; l < j + 11 && v[l + 1]; l += 2) {
        let k = start + v[l] * 12,
          s = v[l + 1];
        X += (m[k] * a + m[k + 1] * b + m[k + 2] * d + m[k + 3]) * s;
        Y += (m[k + 4] * a + m[k + 5] * b + m[k + 6] * d + m[k + 7]) * s;
        Z += (m[k + 8] * a + m[k + 9] * b + m[k + 10] * d + m[k + 11]) * s;
      }
      let z = -Y * co - X * si;
      xyz[p] = ox + (X * co - Y * si) * scale;
      xyz[p + 1] = oy - (Z - z * tilt) * scale;
      xyz[p + 2] = z * scale;
    }
    let depth = new Float32Array(w * h);
    depth.fill(-100000);
    let surface = document.createElement("canvas");
    surface.width = w;
    surface.height = h;
    let ctx = surface.getContext("2d"),
      image = ctx.createImageData(w, h),
      out = image.data;
    for (let t = 0; t < tri.length; t += 3) {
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
      let nx = y1 * z2 - z1 * y2,
        ny = z1 * x2 - x1 * z2;
      let sun =
        ((0.48 * nx + 0.72 * ny + 0.4 * det) * Math.sign(det)) /
        Math.sqrt(nx * nx + ny * ny + det * det);
      let light = 0.85 + 0.36 * Math.max(-0.45, sun);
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
          let pos = j * w + i,
            D = z + z1 * f + z2 * q;
          if (D < depth[pos]) continue;
          depth[pos] = D;
          let U = u + du * f + eu * q,
            V = r + dr * f + er * q,
            index = (((V * 1024) | 0) * 1024 + ((U * 1024) | 0)) * 4;
          let R = tex[index],
            G = tex[index + 1],
            L = tex[index + 2];
          if (
            kit &&
            V < 1 &&
            ((U > 0.28 && U < 0.72 && V < 0.87) || (V > 0.3 && V < 0.55))
          ) {
            let lum = 0.68 + G / 510;
            if (V < 0.3 && G > 118 && U > 0.39 && U < 0.61) {
              R = G = L = 240;
            } else if (kit === 1) {
              R = 238 * lum;
              G = 86 * lum;
              L = 12 * lum;
            } else if (kit === 2) {
              R = 23 * lum;
              G = 99 * lum;
              L = 226 * lum;
            } else {
              R = 211 * lum;
              G = 240 * lum;
              L = 20 * lum;
            }
          }
          if (id === 1 && V < 1 && R < 75 && G < 75) {
            R *= 0.84;
            G *= 1.02;
            L *= 1.53;
          }
          let n = pos * 4;
          out[n] = R * light * 1.06;
          out[n + 1] = G * light * 1.02;
          out[n + 2] = L * light;
          out[n + 3] = 255;
        }
    }
    ctx.putImageData(image, 0, 0);
    // Frames attached to the head bone, with temples visible in profile.
    if (id === 1) {
      let k = start + info.head * 12;
      function pt(a, b, d) {
        let X = m[k] * a + m[k + 1] * b + m[k + 2] * d + m[k + 3],
          Y = m[k + 4] * a + m[k + 5] * b + m[k + 6] * d + m[k + 7],
          Z = m[k + 8] * a + m[k + 9] * b + m[k + 10] * d + m[k + 11];
        return [
          ox + (X * co - Y * si) * scale,
          oy - (Z + (Y * co + X * si) * tilt) * scale,
        ];
      }
      ctx.strokeStyle = "#111620";
      ctx.lineWidth = Math.max(1, scale * 0.007);
      ctx.lineJoin = "round";
      for (let s of [-1, 1]) {
        if (co > 0) {
          ctx.beginPath();
          for (let [a, d] of [
            [0.009, 1.704],
            [0.073, 1.705],
            [0.067, 1.67],
            [0.014, 1.67],
            [0.009, 1.704],
          ])
            ctx.lineTo(...pt(s * a, -0.113, d));
          ctx.stroke();
        }
        if (s * si < 0) {
          ctx.beginPath();
          ctx.moveTo(...pt(s * 0.073, -0.11, 1.699));
          ctx.lineTo(...pt(s * 0.085, 0.002, 1.693));
          ctx.stroke();
        }
      }
      if (co > 0) {
        ctx.beginPath();
        ctx.moveTo(...pt(-0.01, -0.114, 1.693));
        ctx.lineTo(...pt(0.01, -0.114, 1.693));
        ctx.stroke();
      }
    }
    return { surface, ox, oy, scale };
  }
  function draw(ctx, x, y, k, id, clip, time, angle, kit = 0, tilt = 0.22) {
    let far = k < 66,
      step = far ? 3 : clip === "idle" || clip === "sit" ? 4 : 2;
    let f =
      Math.floor(
        ((time * 30) % info.clips[clip.replace("sit-", "")][1]) / step,
      ) * step;
    let a = Math.round((angle * (far ? 4 : 12)) / Math.PI),
      scale = far ? 62 : k < 155 ? 150 : 280;
    let key = [id, clip, f, a, scale, kit, tilt].join("/");
    let o = cache.get(key);
    if (!o) {
      o = pose(id, clip, f, (a * Math.PI) / (far ? 4 : 12), scale, kit, tilt);
      pixels += o.surface.width * o.surface.height;
      while (pixels > 12500000 && cache.size) {
        let key = cache.keys().next().value,
          old = cache.get(key);
        pixels -= old.surface.width * old.surface.height;
        cache.delete(key);
      }
      cache.set(key, o);
    }
    let s = k / o.scale;
    ctx.drawImage(
      o.surface,
      x - o.ox * s,
      y - o.oy * s,
      o.surface.width * s,
      o.surface.height * s,
    );
  }
  return {
    prepare: () =>
      (ready ??= load().catch((e) => {
        ready = null;
        throw e;
      })),
    draw,
  };
})();
