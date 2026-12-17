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
    const atlas = async (name, size, count, cols) => {
      const image = new Image();
      image.src = "cast/" + name + ".jpg";
      await image.decode();
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = size;
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      return Array.from({ length: count }, (_, i) => {
        ctx.drawImage(image, -(i % cols) * size, -Math.floor(i / cols) * size);
        return ctx.getImageData(0, 0, size, size).data;
      });
    };
    let file, bodies, heads;
    [info, motion, file, bodies, heads] = await Promise.all([
      get("plays.json").then((r) => r.json()),
      get("plays.bin")
        .then((r) => r.arrayBuffer())
        .then((b) => Float32Array.from(new Int16Array(b), (v) => v / 10000)),
      get("squad.bin").then((r) => r.arrayBuffer()),
      atlas("uniforms", 1024, 7, 3),
      atlas("faces", 512, 16, 4),
    ]);
    let offset = 0;
    // Each squad member has separate facial geometry and a shared kit material.
    people = [0, 1, 2, 3, 4, 5, 5, 5, 0, 0, 0, 0, 0, 0, 0, 6].map(
      (body, id) => {
        const [n, m] = new Uint32Array(file, offset, 2);
        const vertices = new Float32Array(file, offset + 8, n * 11);
        const indices = new Uint16Array(file, offset + 8 + n * 44, m);
        offset = (offset + 8 + n * 44 + m * 2 + 3) & ~3;
        return { vertices, indices, tex: bodies[body], head: heads[id] };
      },
    );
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
  function pose(id, clip, frame, angle, scale, kit, tilt, shirt) {
    const { vertices: v, indices: tri, tex, head } = people[id];
    const print = jersey(id, kit, shirt);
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
      if (id === 1) {
        X *= 1.055;
        Y *= 1.04;
      }
      let z = -Y * co - X * si;
      xyz[p] = ox + (X * co - Y * si) * scale;
      xyz[p + 1] = oy - (Z - z * tilt) * scale;
      xyz[p + 2] = z * scale;
    }
    // Average the face normals on the posed mesh before lighting. Use the
    // depth-buffer projection for both the surface and its per-vertex light.
    let normals = new Float32Array(xyz.length),
      lightAt = new Float32Array(xyz.length / 3);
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
    for (let i = 0; i < normals.length; i += 3) {
      const x = normals[i],
        y = normals[i + 1],
        z = normals[i + 2],
        inv = 1 / (Math.sqrt(x * x + y * y + z * z) || 1);
      lightAt[i / 3] = (0.46 * x + 0.72 * y + 0.56 * z) * inv;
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
      let sign = Math.sign(det),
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
          let pos = j * w + i,
            D = z + z1 * f + z2 * q;
          if (D < depth[pos]) continue;
          depth[pos] = D;
          let U = u + du * f + eu * q,
            V = r + dr * f + er * q,
            index =
              V >= 1
                ? (((V * 512 - 512) | 0) * 512 + ((U * 512) | 0)) * 4
                : (((V * 1024) | 0) * 1024 + ((U * 1024) | 0)) * 4;
          let cloth = V >= 1 ? head : tex,
            R = cloth[index],
            G = cloth[index + 1],
            L = cloth[index + 2];
          const light =
            0.87 + 0.35 * Math.max(-0.52, baseLight + dl * f + el * q);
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
            } else if (id === 4 || id === 9 || id === 12) {
              R *= 0.81;
              G *= 0.78;
              L *= 0.73;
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
              R *= 1.32;
              G *= 1.46;
              L *= 1.55;
            }
          }
          if (id === 1 && V < 1 && R < 75 && G < 75) {
            R *= 0.78;
            G *= 1.02;
            L *= 1.36;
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
    // Hand attachment for the referee’s card and Matthew’s bottle.
    const k = start + 56 * 12;
    let x = m[k] * -0.615 - m[k + 1] * 0.087 + m[k + 2] * 1.012 + m[k + 3],
      y = m[k + 4] * -0.615 - m[k + 5] * 0.087 + m[k + 6] * 1.012 + m[k + 7],
      z = m[k + 8] * -0.615 - m[k + 9] * 0.087 + m[k + 10] * 1.012 + m[k + 11];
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
    cut.getContext("2d").drawImage(surface, -left, -top);
    surface.width = surface.height = 1;
    return {
      surface: cut,
      ox: ox - left,
      oy: oy - top,
      scale,
      hx: x * co - y * si,
      hy: -(z + (y * co + x * si) * tilt),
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
    const motionName = clip.replace("sit-", "");
    const length = info.clips[motionName][1];
    if (["trip", "kick", "bottle", "tumble", "card", "whistle"].includes(clip))
      time = Math.min(time, (length - 1) / 30);
    let far = k < 65,
      step = far
        ? 3
        : ["sit", "relaxed", "scan", "nervous", "idle"].includes(clip)
          ? 5
          : 2;
    let f = Math.floor(((Math.max(0, time) * 30) % length) / step) * step;
    let a = Math.round((angle * (far ? 4 : 12)) / Math.PI) % (far ? 8 : 24),
      scale = far ? 62 : k < 111 ? 110 : k < 198 ? 198 : k < 320 ? 302 : 375;
    let key = [id, clip, f, a, scale, kit, tilt, shirt].join("/");
    let o = cache.get(key);
    if (!o) {
      o = pose(
        id,
        clip,
        f,
        (a * Math.PI) / (far ? 4 : 12),
        scale,
        kit,
        tilt,
        shirt,
      );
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
    return [x + o.hx * k, y + o.hy * k];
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

;
// Touchline camera. Coordinates in metres, with the touchline at z = -1.
function pitch() {
  const canvas = document.createElement("canvas"),
    c = canvas.getContext("2d", { alpha: false });
  $("game").prepend(canvas);
  wireView(canvas);
  const load = (src) => {
    let i = new Image();
    i.src = src;
    return i;
  };
  const bench = load("bench.jpg"),
    tunnel = load("tunnel.webp");
  for (const name of ["office", "reply", "warning"]) load(name + ".webp");
  let yaw = 0,
    co = 1,
    si = 0,
    dist = 5,
    lastYaw;
  const skies = [0, 1].map((i) => load("ground" + i + ".jpg")),
    grass = load("turf.jpg");
  let side = 0,
    half = 52;
  let layer, buffer, pixels, lastX, lastZ, map;
  let W,
    H,
    F,
    horizon,
    cx,
    cy,
    cz,
    phase = 0,
    ratio,
    ground;
  function resize() {
    layer = null;
    W = innerWidth;
    H = innerHeight;
    ratio = Math.min(1.5, devicePixelRatio, Math.sqrt(2250000 / (W * H)));
    canvas.width = W * ratio;
    canvas.height = H * ratio;
    c.setTransform(ratio, 0, 0, ratio, 0, 0);
    F = H * (W < H ? 0.78 : 1.02);
    cy = W < H ? 3.25 : 2.94;
    horizon = H * (W < H ? 0.353 : 0.322);
  }
  resize();
  addEventListener("resize", resize);
  // Off-axis perspective frustum keeps the architecture vertical.
  function depth(x, z) {
    return dist - ((x - cx) * si + (z - cz + dist) * co);
  }
  function project(x, y, z) {
    let k = F / Math.max(0.08, depth(x, z));
    return [
      W / 2 + ((x - cx) * co - (z - cz + dist) * si) * k,
      horizon + (cy - y) * k,
      k,
    ];
  }
  // Clip polygons against the rotating camera before dividing by depth.
  function clip(points) {
    let result = [],
      a = points[points.length - 1],
      da = depth(a[0], a[2]) - 0.22;
    for (let b of points) {
      let db = depth(b[0], b[2]) - 0.22;
      if (da < 0 !== db < 0) {
        let t = da / (da - db);
        result.push(a.map((n, i) => n + t * (b[i] - n)));
      }
      if (db >= 0) result.push(b);
      a = b;
      da = db;
    }
    return result;
  }
  function poly(points, color) {
    if (yaw) points = clip(points);
    c.beginPath();
    for (let p of points) {
      let [x, y] = project(...p);
      c.lineTo(x, y);
    }
    c.closePath();
    c.fillStyle = color;
    c.fill();
  }
  function line(x, z, u, v, w = 0.085, col = "#ffffffe6") {
    let len = Math.hypot(u - x, v - z),
      a = ((v - z) * w) / (2 * len),
      b = ((x - u) * w) / (2 * len);
    poly(
      [
        [x - a, 0, z - b],
        [x + a, 0, z + b],
        [u + a, 0, v + b],
        [u - a, 0, v - b],
      ],
      col,
    );
  }
  function circle(x, z, r, col, width = 0) {
    if (depth(x, z) < -r) return;
    if (yaw && width && depth(x, z) < r + 0.22) {
      for (let i = 0; i < 48; i++) {
        const a = (i * Math.PI) / 24,
          b = ((i + 1) * Math.PI) / 24;
        line(
          x + Math.cos(a) * r,
          z + Math.sin(a) * r,
          x + Math.cos(b) * r,
          z + Math.sin(b) * r,
          r > 0.9 ? 0.1 : 0.027,
          col,
        );
      }
      return;
    }
    c.beginPath();
    for (let i = 0; i <= 64; i++) {
      let t = (i * Math.PI) / 32,
        p = project(x + r * Math.cos(t), 0.01, z + r * Math.sin(t));
      c.lineTo(p[0], p[1]);
    }
    if (width) {
      c.lineWidth = width;
      c.strokeStyle = col;
      c.stroke();
    } else {
      c.fillStyle = col;
      c.fill();
    }
  }
  function turf() {
    let edge = horizon + (cy * F) / (cz + 66),
      grad = c.createLinearGradient(0, edge, 0, H);
    grad.addColorStop(0, "#8b9c40");
    grad.addColorStop(0.48, "#537727");
    grad.addColorStop(1, "#314c20");
    c.fillStyle = grad;
    c.fillRect(0, edge - 1, W, H);
    // Sample a tiled turf mip at the camera's ground intersection. Cache idle frames.
    if (grass.complete && grass.naturalWidth) {
      if (!map) {
        let tex = document.createElement("canvas");
        tex.width = tex.height = 512;
        let tx = tex.getContext("2d");
        tx.drawImage(grass, 0, 0, 512, 512);
        const data = tx.getImageData(0, 0, 512, 512).data;
        if (data[3] === 255) map = data;
        else return;
      }
      if (!layer) {
        layer = document.createElement("canvas");
        layer.width = Math.min(1050, W);
        layer.height = Math.min(590, Math.ceil(H - horizon));
        ground = layer.getContext("2d");
        buffer = ground.createImageData(layer.width, layer.height);
        pixels = buffer.data;
        lastX = NaN;
      }
      if (lastX !== cx || lastZ !== cz || lastYaw !== yaw) {
        let w = layer.width,
          h = layer.height;
        for (let row = 0, j = 0; row < h; row++) {
          let k = (row + 0.5) / h,
            depth = (cy * F) / (k * (H - horizon)),
            scale = (depth / F) * 48,
            originX = (cx + (dist - depth) * si) * 48 - W * 0.5 * scale * co,
            originZ =
              (cz - dist + (dist - depth) * co) * 48 + W * 0.5 * scale * si,
            stepX = (W * scale * co) / w,
            stepZ = (-W * scale * si) / w;
          let red = 127 - 84 * k,
            green = 148 - 72 * k,
            blue = 54 - 28 * k;
          for (let i = 0; i < w; i++, j += 4) {
            let index =
              4 *
              (((originZ + i * stepZ) & 511) * 512 +
                ((originX + i * stepX) & 511));
            let v = (map[index + 1] - 81) * (0.42 + 0.75 * k);
            pixels[j] = red + v;
            pixels[j + 1] = green + v;
            pixels[j + 2] = blue + v * 0.65;
            pixels[j + 3] = 255;
          }
        }
        ground.putImageData(buffer, 0, 0);
        lastX = cx;
        lastZ = cz;
        lastYaw = yaw;
      }
      c.drawImage(
        layer,
        0,
        Math.floor(((edge - horizon) / (H - horizon)) * layer.height),
        layer.width,
        Math.ceil(((H - edge) / (H - horizon)) * layer.height),
        0,
        edge - 1,
        W,
        H - edge + 1,
      );
    }
    for (let x = -56; x < 56; x += 10)
      poly(
        [
          [x, 0, -66],
          [x + 5, 0, -66],
          [x + 5, 0, yaw ? -1 : cz - 0.2],
          [x, 0, yaw ? -1 : cz - 0.2],
        ],
        "#fff99c12",
      );

    let far = half === 52 ? -67 : -105;
    line(-half, -1, half, -1, 0.11);
    line(-half, far, half, far);
    for (let sign of [-1, 1]) {
      let x = half * sign;
      line(x, -1, x, far);
      if (half === 52) {
        for (let [length, width] of [
          [16.5, 20.16],
          [5.5, 9.16],
        ]) {
          let u = x - sign * length;
          line(u, -34 - width, u, -34 + width);
          for (let j of [-1, 1]) line(x, -34 + j * width, u, -34 + j * width);
        }
      } else {
        for (let [length, width] of [
          [16.5, 20.16],
          [5.5, 9.16],
        ]) {
          line(-width, -1 - length, width, -1 - length);
          line(width, -1 - length, width, -1);
          line(-width, -1 - length, -width, -1);
        }
      }
    }
    if (half === 52) {
      line(0, far, 0, -1);
      circle(0, -34, 9.15, "#fff9", 1.6);
    } else {
      line(-33, -53, 33, -53);
      circle(0, -53, 9.15, "#fff9", 1.4);
    }
    if (side === 0) {
      for (let i = -7.5; i < 8.2; i += 0.65)
        for (let z of [0, 5]) line(i, z, i + 0.38, z, 0.065);
      for (let i = 0; i < 5; i += 0.65)
        for (let x of [-7.5, 8.2]) line(x, i, x, i + 0.38, 0.065);
    }
  }
  function segment(a, b, color, width) {
    if (yaw) {
      const da = depth(a[0], a[2]) - 0.35,
        db = depth(b[0], b[2]) - 0.35;
      if (da < 0 && db < 0) return;
      if (da < 0 || db < 0) {
        const cut = a.map((n, i) => n + ((b[i] - n) * da) / (da - db));
        if (da < 0) a = cut;
        else b = cut;
      }
    }
    let p = project(...a),
      q = project(...b);
    c.beginPath();
    c.moveTo(p[0], p[1]);
    c.lineTo(q[0], q[1]);
    c.strokeStyle = color;
    c.lineWidth = width;
    c.stroke();
  }
  function goal(x, z, dir) {
    let center = project(x, 0, z);
    if (center[0] < -W || center[0] > W * 2) return;
    function pt(u, y, d) {
      return dir ? [x + d * dir, y, z + u] : [x + u, y, z + d];
    }
    let width = Math.max(1.5, center[2] * 0.095);
    for (let i = -3.66; i < 3.7; i += 0.19)
      segment(pt(i, 0, 1.6), pt(i, 2.44, 1), "#ffffff5e", 0.7);
    for (let i = 0; i <= 2.45; i += 0.16)
      segment(
        pt(-3.66, i, 1.6 - i * 0.246),
        pt(3.66, i, 1.6 - i * 0.246),
        "#ffffff5e",
        0.7,
      );
    for (let s of [-3.66, 3.66]) {
      segment(pt(s, 0, 0), pt(s, 2.44, 0), "#fcfff9", width);
      segment(pt(s, 2.44, 0), pt(s, 2.44, 1), "#fff", width * 0.5);
      segment(pt(s, 0, 1.6), pt(s, 2.44, 1), "#ddd", width * 0.45);
    }
    segment(pt(-3.66, 2.44, 0), pt(3.66, 2.44, 0), "#fff", width);
  }
  function dugout(front, center = 0) {
    for (let i = center ? -3 : -8; i <= (center ? 3 : 9); i++) {
      let x = center + i * 0.85,
        z = 4.65,
        u = x - 0.36,
        v = x + 0.36;
      if (depth(x, z) < 2.3) continue;
      if (front && co < -0.18 && bench.naturalWidth) {
        // Project a seat-width strip of the curved shelter into each bay.
        const slices = 26,
          sw = (bench.naturalWidth * 0.122) / slices;
        for (let j = 0; j < slices; j++) {
          const u = x - 0.425 + (j * 0.85) / slices,
            p = project(u, 0, 4.74),
            q = project(u + 0.85 / slices, 0, 4.74);
          const left = Math.min(p[0], q[0]),
            width = Math.abs(p[0] - q[0]);
          if (left > W || left + width < 0) continue;
          let k = (p[2] + q[2]) / 2,
            yy = (p[1] + q[1]) / 2;
          c.drawImage(
            bench,
            (0.439 + (((i + 14) % 7) - 3) * 0.122) * bench.naturalWidth +
              sw * (slices - j - 1),
            0,
            sw + 0.2,
            bench.naturalHeight,
            left,
            yy - k * 2.07,
            width + 0.85,
            2.26 * k,
          );
        }
        continue;
      }
      poly(
        [
          [u, 0.48, z],
          [v, 0.48, z],
          [v, 0.1, z],
          [u, 0.1, z],
        ],
        "#192435",
      );
      poly(
        [
          [u, 0.48, z - 0.22],
          [v, 0.48, z - 0.22],
          [v, 0.51, z + 0.24],
          [u, 0.51, z + 0.24],
        ],
        "#ff812d",
      );
      poly(
        [
          [u, 0.52, z - 0.22],
          [v, 0.52, z - 0.22],
          [v, 0.39, z - 0.22],
          [u, 0.39, z - 0.22],
        ],
        "#b94410",
      );
      if (!front) continue;
      poly(
        [
          [u, 0.5, z - 0.2],
          [v, 0.5, z - 0.2],
          [v, 1.04, z + 0.3],
          [v - 0.09, 1.14, z + 0.3],
          [u + 0.09, 1.14, z + 0.3],
          [u, 1.04, z + 0.3],
        ],
        "#de5014",
      );
      segment(
        [u + 0.05, 1.07, z + 0.29],
        [v - 0.05, 1.07, z + 0.29],
        "#ffa555",
        3,
      );
    }
  }
  function actor({
    x,
    z,
    id,
    clip = "idle",
    angle = 0,
    time = 0,
    kit = 0,
    lift = 0,
    card = false,
    shirt,
  }) {
    if (depth(x, z) < 2.12) return;
    let [px, py, k] = project(x, 0, z);
    if (px < -k * 0.68 || px > W + k * 0.68 || py - 2 * k > H) return;
    if (
      id !== 1 &&
      depth(x, z) < dist - 0.48 &&
      Math.abs(px - W * 0.5) < 0.44 * k &&
      py - 1.65 * k < H * 0.72
    )
      return;
    c.save();
    c.translate(px, py);
    c.scale(k, k);
    c.save();
    c.transform(1, 0, 0.68 * co - 0.5 * si, 0.21, 0, 0);
    c.fillStyle = "#0c150b65";
    c.beginPath();
    c.ellipse(0.02, 0.69, 0.22, 0.94, 0, 0, 7);
    c.fill();
    c.restore();
    c.translate(0, -lift);
    if (id === -1) {
      let grad = c.createRadialGradient(-0.04, -0.05, 0, 0, 0, 0.117);
      grad.addColorStop(0, "white");
      grad.addColorStop(1, "#888");
      c.fillStyle = grad;
      c.beginPath();
      c.arc(0, 0, 0.117, 0, 7);
      c.fill();
      c.rotate(lift * 26);
      c.fillStyle = "#162239";
      for (let i = 0; i < 5; i++) {
        c.rotate(1.257);
        c.fillRect(-0.022, 0.052, 0.045, 0.046);
      }
    } else {
      c.restore();
      const hand = Cast.draw(
        c,
        px,
        py,
        k,
        id,
        clip,
        time,
        angle - yaw,
        kit,
        k > 85 ? 0.19 : 0.09,
        shirt,
      );
      if (card) {
        cardInHand(c, hand, k, false);
      }
      return;
    }
    c.restore();
  }
  function scene(g, dt, speed, angle) {
    let { t, watch, action } = g;
    const sc = g.scene;
    if (sc?.id === "exit" && sc.t >= 2.25) {
      throughTunnel(c, W, H, sc.t - 2.25, tunnel);
      return;
    }
    if (sc) t += sc.t;
    const orbit = g.view && g.chat === null && !sc;
    yaw = orbit ? g.yaw : 0;
    co = Math.cos(yaw);
    si = Math.sin(yaw);
    let narrow = W < H,
      place = sideAt(g.x),
      x = place[1],
      z = g.z,
      close = (g.sitting && !orbit) || g.chat !== null;
    side = place[0];
    half = place[2];
    phase += dt * speed;
    cx = x;
    dist = orbit ? (narrow ? 5.95 : 5.56) : narrow ? 5.6 : 5.16;
    cz = z + dist;
    horizon = H * (narrow ? 0.362 : 0.306);
    cy = narrow ? 2.95 : 2.67;
    const tx = x + delta(g.tx, g.x),
      tz = g.tz;
    if (!g.sitting || orbit) {
      let bg = skies[g.venue],
        edge = horizon + (cy * F) / (cz + 66),
        w = Math.max(W * 1.16, H * 1.78),
        bh = w / 3;
      c.fillStyle = "#89bbe3";
      c.fillRect(0, 0, W, H);
      if (bg.complete && bg.naturalWidth) {
        let shift = (-cx * w) / 140 + (yaw * w) / Math.PI;
        shift -= Math.round(shift / (2 * w)) * w;
        for (let i = -2; i <= 2; i++) {
          c.save();
          c.translate(
            W / 2 + shift + i * w,
            edge - bh * (g.venue ? 0.815 : 0.868),
          );
          if (i % 2) c.scale(-1, 1);
          c.drawImage(bg, -w / 2, 0, w, bh);
          c.restore();
        }
      }
      turf();
      if (half === 52) {
        goal(-52, -34, -1);
        goal(52, -34, 1);
      }
      if (side === 0 && (z > 2.2 || orbit) && !close && !sc) {
        dugout(orbit);
        dugout(orbit, 11);
      }
      for (let s of [-1, 1]) {
        let a = half * s;
        segment([a, 0, -1], [a, 1.55, -1], "#fbfbec", 2);
        poly(
          [
            [a, 1.55, -1],
            [a + 0.36, 1.45, -1],
            [a, 1.29, -1],
          ],
          "#ff6a1a",
        );
      }

      if (!sc && !g.sitting && !close && Math.abs(x - tx) < 20) {
        circle(tx, tz, 0.84, "#08cbba40");
        circle(tx, tz, 0.85, "#80ffdb", 2.6);
        circle(tx, tz, 0.7 + 0.06 * Math.sin(t * 4), "#c5fff2aa", 1);
      }
      let actors = [];
      function match(u, v, id, kit, i) {
        let [xx, zz] = [
          [u, v - 34],
          [-v, u - 53],
          [-u, -v - 34],
          [v, -u - 53],
        ][side];
        actors.push({
          x: xx,
          z: zz,
          id,
          kit,
          clip: id === -1 || i >= 20 ? "idle" : "run",
          shirt: i >= 20 ? 1 : Math.floor(i / 2) + 2,
          time: t + (i % 4) * 0.15,
          angle:
            ((Math.cos(0.39 * t + i * 0.15) > 0 ? 1 : -1) * Math.PI) / 2 +
            (side * Math.PI) / 2,
          lift: id === -1 ? 0.12 + 0.38 * Math.abs(Math.sin(t * 3)) : 0,
        });
      }
      let bx = 20 * Math.sin(t * 0.39),
        bz = 11 + 14 * Math.sin(t * 0.32);
      match(bx, bz, -1, 0, 0);
      for (let i = 0; i < 20; i++) {
        let u =
          i < 2
            ? bx + (i ? 1 : -1) * 0.97
            : ((i % 6) - 2.5) * 12 + bx * 0.45 + 2 * Math.sin(t + i);
        let v =
          i < 2
            ? bz - 0.62
            : 21 - Math.floor((i - 2) / 6) * 20 + Math.cos(t * 0.8 + i) * 5;
        const face = [0, 9, 14, 10, 13, 8, 4, 11, 12][
          (Math.floor(i / 2) + 4 * (i % 2)) % 9
        ];
        match(u, v, face, 1 + (i % 2), i);
      }
      match(-50.5, 2 * Math.sin(t * 0.38), 11, 4, 20);
      match(50.5, 2 * Math.cos(t * 0.38), 13, 5, 21);
      if (sc) {
        actors.sort((a, b) => a.z - b.z).forEach(actor);
        incidentShot(c, W, H, sc);
        return;
      }
      castList.forEach(([name, u, v, id, kit, clip], i) => {
        if (
          sideAt(u)[0] !== side ||
          (close && (clip === "sit" || i === g.chat)) ||
          (clip === "sit" && z < 2.2 && !orbit)
        )
          return;
        let a = i === 11 ? 1.7 + Math.sin(t * 0.8) * 1.35 : sideAt(u)[1];
        actors.push({
          x: a,
          z: v,
          id,
          kit,
          clip:
            i === 11 && g.booking > 0
              ? "card"
              : clip === "sit"
                ? seatPose(i)
                : clip,
          time:
            i === 11 && g.booking > 0
              ? 2.93 - g.booking
              : clip === "sit"
                ? benchClock(i, t)
                : t + i * 0.41,
          angle:
            clip === "sit" || (i === 11 && !watch)
              ? Math.PI
              : Math.atan2(x - a, z - v),
          card: i === 11 && g.booking > 0,
        });
      });
      if (!close && side === 0 && (z > 2.2 || orbit)) {
        for (let j of [-2, 0, 2])
          actors.push({
            x: 11 + j * 0.85,
            z: 4.65,
            id: j === 0 ? 4 : j < 0 ? 9 : 10,
            clip: "sit",
            kit: 2,
            angle: Math.PI,
            time: t + j + 2,
          });
      }
      if (!close)
        actors.push({
          x,
          z,
          id: 1,
          clip:
            (g.sitting ? (action ? "sit-" + action : "sit") : action) ||
            (speed > 0.1
              ? g.route !== null || keys.shift
                ? "run"
                : "walk"
              : "idle"),
          time: action ? 2.4 - g.cool + 0.37 : speed > 0.1 ? phase * 1.42 : t,
          angle: g.sitting ? Math.PI : action ? 2.38 : angle,
        });
      actors.sort((a, b) => depth(b.x, b.z) - depth(a.x, a.z)).forEach(actor);
      if (half === 33) goal(0, -1, 0);
      let shade = c.createLinearGradient(0, 0, W, H);
      shade.addColorStop(0, "#ffd88020");
      shade.addColorStop(0.54, "#00000000");
      shade.addColorStop(1, "#00172949");
      c.fillStyle = shade;
      c.fillRect(0, 0, W, H);
    } else {
      let floor = c.createLinearGradient(0, 0, 0, H);
      floor.addColorStop(0, "#193356");
      floor.addColorStop(0.65, "#193356");
      floor.addColorStop(0.66, "#53752b");
      floor.addColorStop(1, "#203a17");
      c.fillStyle = floor;
      c.fillRect(0, 0, W, H);
    }
    if (close) {
      // Reverse angle facing the bench, with a closer lens for conversations.
      let chatting = g.chat !== null;
      let k = Math.min(H * (chatting ? 0.4 : 0.39), W * 0.49),
        base = H * (chatting ? 0.88 : 0.84);
      if (narrow) base = H * (chatting ? 0.625 : 0.762);
      if (g.sitting && chatting) base -= H * 0.035;
      if (g.sitting) {
        let width = 6.96 * k,
          height = width / 3;
        let center = W / 2 - (chatting ? 0.425 * k : g.x * k);
        let top = base - k * 0.47 - height * 0.685;
        c.fillStyle = "#112035";
        c.fillRect(0, 0, W, base);
        if (top > 0 && skies[g.venue].naturalWidth) {
          c.drawImage(skies[g.venue], 0, 0, 1536, 330, 0, 0, W, top + 1);
        }
        if (bench.complete && bench.naturalWidth) {
          for (let i = -2; i <= 2; i++)
            c.drawImage(
              bench,
              center - width * 0.5 + i * width,
              top,
              width,
              height,
            );
        }
        c.fillStyle = "#09142955";
        c.fillRect(0, 0, W, Math.max(0, top));
      }
      if (chatting) {
        let p = castList[g.chat],
          space = g.sitting ? k * 0.425 : Math.min(W * 0.219, k * 0.63);
        Cast.draw(
          c,
          W / 2 - space,
          base,
          k,
          1,
          g.sitting
            ? g.answered
              ? "sit-talk"
              : "scan"
            : g.answered
              ? "talk"
              : "idle",
          g.sceneTime,
          0.78,
          0,
          0.03,
        );
        Cast.draw(
          c,
          W / 2 + space,
          base,
          k,
          p[3],
          g.sitting
            ? g.answered
              ? "sit"
              : "sit-talk"
            : g.answered
              ? "idle"
              : "talk",
          g.sceneTime,
          -0.78,
          p[4],
          0.03,
        );
      } else {
        for (let i of benchCrew) {
          let p = castList[i];
          if (Math.abs((p[1] - g.x) * k) > W / 2 + 0.51 * k) continue;
          Cast.draw(
            c,
            W / 2 + (p[1] - g.x) * k,
            base,
            k,
            p[3],
            seatPose(i),
            benchClock(i, t),
            i % 4 === 2 ? -0.24 : i % 3 === 0 ? 0.22 : 0,
            p[4],
            0.03,
          );
        }
        Cast.draw(
          c,
          W / 2,
          base,
          k,
          1,
          action ? "sit-" + action : "sit",
          action ? 2.4 - g.cool + 0.36 : t,
          0,
          0,
          0.03,
        );
      }
    }
    $("marker").hidden = close || g.sitting || g.route !== null;
    let p = project(tx, 0.45, tz);
    if (!$("marker").hidden) {
      const a = Math.atan2(tz - z, tx - x) + yaw;
      if (depth(tx, tz) < 1) p[0] = W * (0.5 + Math.cos(a));
      markTarget(g, p[0], p[1], a);
    }
  }
  return scene;
}
function markTarget(g, left, top, direction) {
  let m = $("marker"),
    w = innerWidth,
    h = innerHeight;
  let dx = delta(g.tx, g.x),
    dz = g.tz - g.z,
    off = left < 75 || left > w - 75 || top > h * 0.77;

  m.style.left =
    clamp(left, Math.min(w * 0.25, 85), w - Math.min(w * 0.25, 85)) + "px";
  m.style.top = (off ? h * 0.54 : Math.min(h * 0.71, top)) + "px";
  let label = off ? Math.hypot(dx, dz).toFixed(1) + " m" : g.task;
  if (m.textContent !== label) m.textContent = label;
  m.classList.toggle("off", off);
  m.style.setProperty("--direction", direction + "rad");
}

// Seated breathing needs fewer distinct frames than a sprint, especially on phones.
function benchClock(i, t) {
  return (Math.floor((t + i * 0.41) * 4) % 12) / 4;
}

;
const $ = (id) => document.getElementById(id),
  clamp = (n, l, h) => Math.min(h, Math.max(l, n));
let raf, ambient;
let g,
  draw,
  active = false,
  muted = false,
  venue = 0,
  ac,
  keys = {},
  jx = 0,
  jz = 0,
  drag = null,
  last = 0;
const grounds = [
  "Centenary Stadium · Ta’ Qali",
  "Victor Tedesco Stadium · Ħamrun",
];
const incidents = [
  [6, 0, "The ref gives a throw-in. The ball is still in play."],
  [13, 1, "“Sit down, Gareth Southgate!” A child has clocked the accent."],
  [20, 2, "Their striker is so far offside he’s in Gozo. Flag stays down."],
  [27, 3, "Their manager asks if your blazer came with the clipboard."],
  [34, 3, "Penalty denied. Their centre-back caught it with both hands."],
  [41, 4, "The fourth official calls you “the admin lady”."],
  [47, 5, "A fan offers you a pastizz if you get sent off. It’s still warm."],
  [54, 6, "The linesman asks you to explain offside. In Maltese."],
  [61, 7, "Their number nine dives. The ref books gravity."],
  [68, 8, "EIGHT–NIL. Their bench says you’ve been lucky."],
  [74, 8, "Their assistant is slow-clapping YOU."],
  [80, 8, "The referee tells you to “calm down, mate”."],
  [85, 8, "Their bench asks if you’d like the red card gift-wrapped."],
];
function audioIcon() {
  $("sound").innerHTML =
    '<svg viewBox="0 0 24 24"><path d="M3 9H7L12 5V19L7 15H3Z M' +
    (muted ? "16 9L22 15M16 15L22 9" : "16 8Q20 12 16 16M19 5Q26 12 19 19") +
    '"/></svg>';
}
audioIcon();
function beep(f, d = 0.13) {
  if (!ac || muted) return;
  let o = ac.createOscillator(),
    a = ac.createGain();
  o.frequency.value = f;
  o.connect(a);
  a.connect(ac.destination);
  a.gain.value = 0.05;
  a.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + d);
  o.start();
  o.stop(ac.currentTime + d);
}
function say(msg, vocal = true) {
  $("line").hidden = false;
  $("line").textContent = msg;
  g.until = g.t + 3;
  if (vocal) speak(msg);
}
function speak(msg, president = false) {
  if (!muted && window.speechSynthesis) {
    speechSynthesis.cancel();
    let u = new SpeechSynthesisUtterance(msg);
    u.lang = "en-GB";
    u.pitch = president ? 0.74 : 0.94;
    u.rate = president ? 1.06 : 1;
    let voices = speechSynthesis.getVoices().filter((v) => v.lang === "en-GB");
    u.voice =
      voices.find((v) => /Daniel|George|Ryan|Arthur|Male\b/.test(v.name)) ||
      voices[0] ||
      null;
    speechSynthesis.speak(u);
  }
}
$("sound").onclick = () => {
  muted = !muted;
  if (muted) {
    window.speechSynthesis?.cancel();
    if (ambient) ambient.gain.value = 0;
  }
  audioIcon();
  beep(550);
};
$("full").onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    if (active) pauseGame();
    else if (!g?.hearing)
      modal(
        "Full screen",
        "On this device, use your browser’s Add to Home Screen option for a larger view.",
        "Back",
        home,
      );
  }
};
function modal(title, body, label, fn, back = false) {
  active = false;
  if (ambient) ambient.gain.value = 0;
  cancelAnimationFrame(raf);
  reset();
  $("shade").hidden = false;
  $("panel").className = "";
  $("panel").scrollTop = 0;
  $("panel").innerHTML =
    "<small><b>SWIEQI UNITED FC</b></small><h2>" +
    title +
    "</h2><p>" +
    body +
    "</p><button class=primary id=go>" +
    label +
    "</button>" +
    (back ? "<button id=back>Title screen</button>" : "");
  $("go").onclick = fn;
  if (back) $("back").onclick = home;
}
function home() {
  active = false;
  window.speechSynthesis?.cancel();
  $("shade").hidden = $("game").hidden = $("pause").hidden = true;
  $("home").hidden = false;
  $("office").hidden = true;
  document.body.append($("nav"));
}
$("help").onclick = () =>
  modal(
    "How to play",
    "Survive 90 match minutes in 90 seconds. Use <b>WASD, arrows or the joystick</b> to move Matthew. Keep off the playing surface. Follow the mint marker to cool down.<br><br><b>E · Sit or stand</b> at the dugout. <b>T · Talk</b> to the nearest person. Choose a reply with 1 or 2. <b>G · Walk</b> to a spot around the ground.<br><br><b>C · Clap</b> or <b>B · Berate</b> to vent. Wait until the ref looks away. He can still hear you shout!<br><br>Press <b>M · Mischief</b> for more ways to get into trouble. Two cautions or one red means a trip to the president’s office. Full rage triggers an outburst. Full suspicion earns a caution.<br><br>Drag the view or hold Q/R to orbit. Press V or tap 360° for a hands-free spin. Press again to reset. Open Squad while seated to talk to anyone on the bench. Esc pauses play.",
    "Kick off",
    choose,
    true,
  );
function choose() {
  if ($("start").textContent !== "Kick off") {
    home();
    return;
  }
  modal(
    "Choose a ground",
    "Play as Matthew, club secretary. Explore the ground, talk to the benches and avoid a second yellow.",
    "Centenary · Ta’ Qali",
    () => {
      venue = 0;
      start();
    },
    true,
  );
  let b = document.createElement("button");
  b.textContent = grounds[1];
  b.onclick = () => {
    venue = 1;
    start();
  };
  $("back").before(b);
}
$("venue").onkeydown = (e) => {
  if (e.key === "Enter") choose();
};
$("start").onclick = choose;
$("venue").onclick = choose;
function start() {
  if (!draw) draw = pitch();
  $("game").classList.remove("chatting", "sequence", "hearing");
  $("office").hidden = $("strip").hidden = true;
  $("dialogue").hidden = true;
  if (window.AudioContext)
    try {
      ac ??= new AudioContext();
      ac.resume();
      if (!ambient) {
        let buffer = ac.createBuffer(1, ac.sampleRate * 5, ac.sampleRate),
          samples = buffer.getChannelData(0),
          v = 0;
        for (let i = 0; i < samples.length; i++) {
          v = 0.945 * v + 0.055 * (Math.random() * 2 - 1);
          samples[i] = v;
        }
        let source = ac.createBufferSource();
        source.buffer = buffer;
        source.loop = true;
        ambient = ac.createGain();
        ambient.gain.value = 0;
        source.connect(ambient).connect(ac.destination);
        source.start();
      }
    } catch {
      ac = null;
    }
  window.speechSynthesis?.cancel();
  g = {
    t: 0,
    scene: null,
    hearing: false,
    quips: {},
    reason: "",
    view: false,
    yaw: 0,
    auto: false,
    surprises: [
      2 + Math.floor(Math.random() * 3),
      6 + Math.floor(Math.random() * 3),
      10,
    ],
    chat: null,
    turns: {},
    chats: 0,
    route: null,
    sitting: true,
    seatIndex: 1,
    sceneTime: 0,
    answered: false,
    x: 0,
    z: 4.65,
    tx: -3,
    tz: 1.4,
    task: "COOL DOWN",
    rage: 32,
    ref: 0,
    watch: true,
    action: "",
    booking: 0,
    cards: 0,
    goals: 0,
    next: 0,
    angle: Math.PI,
    until: 0,
    cool: 0,
    story: "Meet the squad, try Mischief or drag to look around.",
    cause: "",
    hits: 0,
    venue,
  };
  resetView();
  $("home").hidden = true;
  $("game").hidden = $("pause").hidden = false;
  $("game").append($("nav"));
  $("line").hidden = true;
  beep(1800, 0.45);
  resume();
}
function resume() {
  reset();
  $("shade").hidden = true;
  active = true;
  last = performance.now();
  raf = requestAnimationFrame(frame);
}
function pauseGame() {
  if (!active) return;
  window.speechSynthesis?.cancel();
  modal(
    "Match paused",
    grounds[venue] +
      "<br><br>Move into the rings to lower rage. Walk around the perimeter or sit with the team. Hold Shift to run. Clap when the ref looks away. Berating always raises suspicion.",
    "Resume",
    resume,
    true,
  );
}
$("pause").onclick = pauseGame;
function reset() {
  keys = {};
  orbitPointer = null;
  releaseStick();
}
function releaseStick(e) {
  if (e && e.pointerId !== drag) return;
  jx = jz = 0;
  drag = null;
  $("stick").style.transform = "";
}
window.onblur = () => {
  reset();
  pauseGame();
};
document.onvisibilitychange = () => {
  if (document.hidden) pauseGame();
};
onkeydown = (e) => {
  let k = e.key.toLowerCase();
  if (e.repeat) return;
  if (g?.hearing) {
    if (!$("answerJustin").hidden && (k === "1" || k === "2")) {
      e.preventDefault();
      $(k === "1" ? "sorry" : "excuse").click();
    } else if (k === "enter" && !$("officeNext").hidden) {
      e.preventDefault();
      $("officeNext").click();
    }
    return;
  }
  if (k === "escape") {
    if (active) pauseGame();
    else if (!$("game").hidden && $("go")?.textContent === "Resume") resume();
  }
  if (!active || e.ctrlKey || e.metaKey || e.altKey) return;
  if (g.scene) return;
  if (g.chat !== null) {
    if (k === "1" && !g.answered) $("nice").click();
    if (k === "2" && !g.answered) $("rude").click();
    if (k === "enter" && g.answered) {
      e.preventDefault();
      $("continue").click();
    }
    return;
  }
  if (k === "m") return mischief();
  if (k === "v") return toggleView();
  if (k === "f") return squad();
  if (k === "e") return sit();
  if (k === "t") return chat();
  if (k === "g") return travel();
  if (k.startsWith("arrow")) e.preventDefault();
  keys[k] = 1;
  if (k === "c" || k === "b") vent(k);
};
onkeyup = (e) => delete keys[e.key.toLowerCase()];
function move(e) {
  if (drag !== e.pointerId) return;
  let r = $("joy").getBoundingClientRect(),
    x = e.clientX - r.left - r.width / 2,
    z = e.clientY - r.top - r.height / 2,
    d = Math.max(32, Math.hypot(x, z));
  jx = x / d;
  jz = z / d;
  $("stick").style.transform = "translate(" + jx * 30 + "px," + jz * 30 + "px)";
}
$("joy").onpointerdown = (e) => {
  if (drag !== null || !canPlay()) return;
  drag = e.pointerId;
  $("joy").setPointerCapture(drag);
  move(e);
};
$("joy").onpointermove = move;
$("joy").onpointerup =
  $("joy").onpointercancel =
  $("joy").onlostpointercapture =
    releaseStick;
$("clap").onclick = () => vent("c");
$("rant").onclick = () => vent("b");
function vent(k) {
  if (!canPlay() || g.cool > 0 || g.booking > 0) return;
  let clap = k === "c";
  g.action = clap ? "clap" : "rant";
  g.cool = 2.4;
  g.rage = Math.max(0, g.rage - (clap ? 24 : 50));
  g.ref += clap ? (g.watch ? 57 : 0) : g.watch ? 100 : 29;
  g.reason = clap ? "clap" : g.goals === 8 ? "eight" : "rant";
  const quip = remark(g.reason);
  g.cause =
    (clap
      ? "Sarcastic applause. "
      : g.goals === 8
        ? "Berating the opposition bench at 8–0. "
        : "Dissent. ") +
    "“" +
    quip +
    "”";
  say(quip);
}
function end(win) {
  beep(win ? 1750 : 290, 0.65);
  modal(
    win ? "Against all odds" : "Sent off!",
    win
      ? "Matthew has completed 90 minutes. The disciplinary committee has cancelled lunch."
      : "<b>" +
          Math.floor(g.t) +
          (g.straight ? "′ · STRAIGHT RED" : "′ · SECOND YELLOW") +
          "</b><br>" +
          g.cause +
          "<br><br><b>Justin’s verdict</b><br>" +
          g.assignment,
    "Play again",
    start,
    true,
  );
  $("panel").querySelector("p").innerHTML +=
    "<br><br>Swieqi United " +
    g.goals +
    "–0 Visitors<br>" +
    grounds[venue] +
    " · " +
    g.hits +
    (g.hits === 1 ? " cool-down · " : " cool-downs · ") +
    g.chats +
    (g.chats === 1 ? " conversation" : " conversations");
}
function step(dt) {
  if (g.scene) {
    sceneStep(dt);
    return;
  }
  if (g.hearing) return;
  if (g.chat !== null) {
    g.sceneTime += dt;
    draw(g, dt, 0, g.angle);
    return;
  }
  updateView(dt);
  if (g.ref >= 100 && g.booking <= 0) {
    book();
    if (g.scene) return;
  }
  g.t += dt;
  if (ambient)
    ambient.gain.value = muted
      ? 0
      : 0.11 +
        0.025 * Math.sin(g.t * 1.7) +
        (g.next
          ? 0.15 * Math.max(0, 1 - (g.t - incidents[g.next - 1][0]) / 2)
          : 0);
  g.cool -= dt;
  g.booking -= dt;
  if (g.cool < 1.1) g.action = "";
  let a = incidents[g.next];
  if (a && g.t >= a[0]) {
    g.next++;
    g.goals = a[1];
    g.story = a[2];
    g.rage += g.t < 60 ? 16 : 23;
    if (g.surprises.includes(g.next) && g.booking <= 0) {
      chat(
        g.next === 10
          ? 5
          : g.next >= 5
            ? Math.random() < 0.5
              ? 4
              : 6
            : Math.random() < 0.5
              ? 3
              : 11,
      );
      return;
    }
    beep(1150);
  }
  g.watch = g.booking > 0 || g.t % 7 < (g.t < 60 ? 3.9 : 5);
  let dx =
      jx + (keys.d || keys.arrowright || 0) - (keys.a || keys.arrowleft || 0),
    dz = jz + (keys.s || keys.arrowdown || 0) - (keys.w || keys.arrowup || 0),
    d = Math.hypot(dx, dz);
  if (d > 0.1) {
    g.route = null;
    if (g.view) {
      g.auto = false;
      const a = Math.cos(g.yaw),
        b = Math.sin(g.yaw);
      [dx, dz] = [dx * a + dz * b, -dx * b + dz * a];
    }
  }
  if (g.sitting && d > 0.2) {
    g.sitting = false;
    g.z = 2.15;
  }
  if (g.route !== null) {
    dx = delta(g.route, g.x);
    dz = 2.6 - g.z;
    d = Math.hypot(dx, dz);
    if (d < Math.max(0.25, dt * 5.5)) {
      g.x = g.route;
      g.z = 2.6;
      g.route = null;
      d = dx = dz = 0;
    }
  }
  let v =
    (dt * (g.route !== null ? 5.5 : keys.shift ? 4.5 : 2.2)) / Math.max(1, d);
  if (!g.sitting) {
    g.x = wrap(g.x + dx * v);
    g.z = clamp(g.z + dz * v, -1.6, g.x > -7.3 && g.x < 15 ? 3.75 : 5.25);
  }
  let ang = d > 0.1 ? Math.atan2(dx, dz) : g.angle;
  g.angle +=
    Math.atan2(Math.sin(ang - g.angle), Math.cos(ang - g.angle)) *
    Math.min(1, dt * 11);
  if (!g.sitting && g.route === null && Math.abs(g.x) < 6) {
    if (g.t > 68 && g.t < 74) {
      g.x = clamp(g.x + 0.98 * dt, -6.4, 6.4);
      g.story = "8–0. Their bench calls it luck. Move LEFT to resist!";
    }
    if (g.t > 34 && g.t < 38) {
      g.z = Math.max(-1.6, g.z - dt * 0.86);
      g.story = "Penalty denied! Pull BACK from the pitch!";
    }
  }
  let outside = g.z < -1;
  if (g.sitting) g.rage = Math.max(0, g.rage - 1.85 * dt);
  let who = nearby();
  let label = g.sitting ? "Stand · E" : "Sit · E";
  if ($("sit").textContent !== label) $("sit").textContent = label;
  $("talk").disabled = $("squad").disabled = g.booking > 0;
  $("squad").hidden = !g.sitting;
  $("mischief").disabled = g.cool > 0 || g.booking > 0;
  let destination =
    g.route === null
      ? g.sitting
        ? "Home dugout"
        : sideAt(g.x)[3]
      : "Walking · " + Math.ceil(Math.abs(delta(g.route, g.x))) + " m";
  let tag = destination + "  /  " + castList[who][0];
  if ($("zone").textContent !== tag) $("zone").textContent = tag;
  if (!g.sitting && Math.abs(delta(g.tx, g.x)) > 12) {
    g.tx = wrap(g.x + 3);
    g.tz = 1.5;
  }

  g.rage += dt * (1.45 + g.t * 0.012);
  if (outside) {
    g.reason = "invasion";
    g.ref += dt * 65;
    g.cause =
      "Invading the pitch in a blazer. No warm-up, no shin pads, no invitation.";
  } else if (g.ref < 100) g.ref = Math.max(0, g.ref - dt * 1.65);
  if (!g.sitting && Math.hypot(delta(g.x, g.tx), g.z - g.tz) < 0.89) {
    g.hits++;
    g.tx = wrap(g.x + (g.hits % 2 ? 1 : -1) * (4 + Math.random() * 2));
    g.tz = 0.95 + Math.random() * 3;
    g.task = ["SIP WATER", "COUNT TO TEN", "DEEP BREATH", "CHECK NOTES"][
      g.hits % 4
    ];
    g.rage = Math.max(0, g.rage - 19);
    beep(675);
    if (g.until < g.t) say("−19 rage · Dignity restored", false);
  }
  if (g.rage >= 100) {
    g.ref = 100;
    g.rage = 32;
    g.action = "rant";
    g.cool = 2.4;
    g.reason = "rage";
    const outburst = remark("rage");
    g.cause = "Lost his temper. “" + outburst + "”";
    say(outburst);
  }
  if (g.ref >= 100 && g.booking <= 0) {
    book();
    if (g.scene) return;
  }
  draw(g, dt, Math.min(d, 1), g.angle);
  let scoreboard =
    Math.min(90, Math.floor(g.t)) +
    "′ &nbsp; SWI &nbsp;<b>" +
    g.goals +
    " – 0</b>&nbsp; VIS " +
    (g.cards ? '<span aria-label="Booked" class=card></span>' : "");
  if (g.scoreboard !== scoreboard) {
    $("hud").innerHTML = scoreboard;
    g.scoreboard = scoreboard;
  }
  $("ref").value = g.ref;
  $("rage").value = g.rage;
  let notice =
    '<small style="color:' +
    (outside || g.watch ? "#ff9767" : "#55ffe1") +
    '">' +
    (outside
      ? "Get off the pitch!"
      : g.watch
        ? "Ref watching · Stay calm"
        : "Ref looking away · Safe to clap") +
    "</small><br>" +
    g.story;
  if (notice !== g.notice) {
    $("event").innerHTML = notice;
    g.notice = notice;
  }
  $("line").hidden = g.t > g.until;
  $("clap").disabled = $("rant").disabled = g.cool > 0 || g.booking > 0;
  if (g.t >= 90) end(true);
}
function frame(now) {
  if (!active) return;
  step(Math.max(0, Math.min(0.4, (now - last) / 1000)));
  last = now;
  if (active) raf = requestAnimationFrame(frame);
}

$("help").disabled = false;
function loadCast() {
  $("start").disabled = true;
  $("start").textContent = "Loading squad…";
  $("venue").onclick = null;
  Cast.prepare()
    .then(() => {
      $("start").textContent = "Kick off";
      $("start").onclick = choose;
      $("venue").onclick = choose;
      $("start").disabled = false;
    })
    .catch(() => {
      $("start").textContent = "Retry loading";
      $("start").disabled = false;
      $("start").onclick = loadCast;
    });
}
loadCast();

;
// Distance along the four sides of a 104 m × 66 m pitch, measured from halfway.
const lap = 340,
  wrap = (x) => ((((x + 52) % lap) + lap) % lap) - 52,
  delta = (a, b) => wrap(a - b + 118) - 118;
function sideAt(x) {
  let s = wrap(x);
  if (s < 52) return [0, s, 52, "Main touchline"];
  if (s < 118) return [1, s - 85, 33, "East goal"];
  if (s < 222) return [2, s - 170, 52, "Far touchline"];
  return [3, s - 255, 33, "West goal"];
}
const castList = [
  ["Club chairman", -0.85, 4.65, 2, 0, "sit"],
  ["Team manager", 0.85, 4.65, 3, 0, "sit"],
  ["No. 18 · Striker", 1.7, 4.65, 0, 1, "sit"],
  ["Fourth official", -3.6, 1.3, 4, 3, "idle"],
  ["Swieqi captain", 3.8, 0.25, 0, 1, "idle"],
  ["Opposition coach", 12.35, 1.65, 3, 0, "idle"],
  ["Opposition striker", 8, 0.2, 4, 2, "idle"],
  ["Assistant referee", -12, 0.15, 0, 3, "idle"],
  ["Swieqi keeper", 86.45, 1.2, 0, 1, "idle"],
  ["Club treasurer", 171.45, 2, 2, 0, "idle"],
  ["Opposition keeper", 256.45, 1.3, 4, 2, "idle"],
  ["Referee", 0, -1.6, 0, 3, "idle"],
  ["Assistant coach", -1.7, 4.65, 5, 0, "sit"],
  ["Keeper coach", -3.4, 4.65, 6, 0, "sit"],
  ["Physio", -4.25, 4.65, 7, 0, "sit"],
  ["No. 10 · Playmaker", 3.4, 4.65, 4, 1, "sit"],
  ["No. 14 · Left back", 4.25, 4.65, 8, 1, "sit"],
  ["No. 22 · Winger", 5.1, 4.65, 9, 1, "sit"],
  ["No. 31 · Keeper", 5.95, 4.65, 10, 1, "sit"],
  ["No. 21 · Midfielder", 6.8, 4.65, 11, 1, "sit"],
  ["No. 17 · Forward", 7.65, 4.65, 12, 1, "sit"],
  ["No. 26 · Centre back", -5.95, 4.65, 13, 1, "sit"],
  ["No. 33 · Right back", -6.8, 4.65, 14, 1, "sit"],
];
const seats = [-2.55, 0, 2.55, -5.1],
  seatMates = [12, 1, 2, 14];
const reserves = [2, 15, 16, 17, 18, 19, 20, 21, 22],
  technical = [12, 13, 14],
  benchCrew = [...reserves, ...technical, 0, 1];
function seatPose(i) {
  return i === 1
    ? "sit"
    : ["sit", "relaxed", "scan", "nervous", "sit", "relaxed", "scan"][i % 7];
}
const exchanges = [
  [
    [
      "Did you put “referee is a pillock” in the official minutes?",
      "I’ll amend it to “a difference of opinion”.",
      "I’ll underline it and have it notarised.",
      "Lovely. I’ll tell the lawyer to keep Saturday free.",
    ],
    [
      "The league wants a written apology by Monday.",
      "I’ll get the good stationery.",
      "Would they accept a framed photograph of my arse?",
      "I’m taking the club stamp off you.",
    ],
    [
      "We’ve had a quote for a padded seat. Interested?",
      "Yes. The bench has done wonders for my blood pressure.",
      "Put it in the disciplinary hearing room. I’m there more often.",
      "They already know your tea order.",
    ],
  ],
  [
    [
      "Matt, can you give the lads a word of encouragement?",
      "Chins up, gentlemen. Keep the ball moving.",
      "Score another or I’m coming on in these bloody loafers.",
      "That’s certainly got them running.",
    ],
    [
      "Stop writing a resignation letter every time we lose possession.",
      "Quite right. I’ll save it as a draft.",
      "It’s yours, actually. Sign at the bottom.",
      "You’ve even had it laminated.",
    ],
  ],
  [
    [
      "Boss, am I going on or am I here to hold your jacket?",
      "Get warm. I’ll have a word with the manager.",
      "You’re marking the fourth official. Take him out of the game.",
      "He heard that, Matt.",
    ],
    [
      "Can I borrow your phone? Mum wants to know if I’m playing.",
      "Here. Tell her I’m rooting for you.",
      "Tell her to bring boots. We’re short at left-back.",
      "She’s got a better left foot than you have.",
    ],
  ],
  [
    [
      "Was that applause for the decision, Mr Secretary?",
      "For your composure under considerable pressure.",
      "No, for finally getting the whistle out of your backside.",
      "I can write rather quickly, you know.",
    ],
    [
      "One more step and I’ll have to report you.",
      "I shall stand here like a very expensive bollard.",
      "Fetch a tape measure, you officious little terrier.",
      "That’s going in quotation marks.",
    ],
    [
      "Why have you brought a folder marked “Exhibit A”?",
      "Just the team sheet. Nothing sinister.",
      "It’s a pop-up book explaining handball.",
      "I’m afraid you’ve just made Exhibit B.",
    ],
  ],
  [
    [
      "Skipper here. What do I say to the ref?",
      "Ask him politely to watch the holding.",
      "Ask if his guide dog fancies a run on the wing.",
      "I’ll paraphrase that. Extensively.",
    ],
    [
      "They’re pulling my shirt at every corner.",
      "Let the referee know before the next one.",
      "Send them an invoice. That’s bespoke polyester.",
      "I’ll put VAT on it.",
    ],
  ],
  [
    [
      "You lot have been awfully lucky today.",
      "We’ve had the rub of the green, I grant you.",
      "Lucky? Your back four have the structural integrity of a trifle.",
      "At least our secretary lasts the full ninety.",
    ],
    [
      "Is that accent from London or the Sliema ferry?",
      "A little of both. Lovely crossing, isn’t it?",
      "It’s from the finishing school that rejected you.",
      "Ferry it is, then.",
    ],
  ],
  [
    [
      "Your centre-half hasn’t won a header all afternoon.",
      "I’ll pass on your detailed analysis.",
      "Neither have you. You’ve spent it horizontal.",
      "Ref! He’s doing it again!",
    ],
    [
      "That was a penalty all day, mate.",
      "We’ll let the referee decide.",
      "An exquisite dive. Do you do weddings?",
      "Only if your keeper catches the bouquet.",
    ],
  ],
  [
    [
      "Do you know the offside law, Matthew?",
      "Second-last opponent, moment the ball is played. Shall we carry on?",
      "Yes. Shall I explain it using your little flag?",
      "Keep your hands off the flag.",
    ],
    [
      "My flag went up. What more do you want?",
      "Fair point. I missed it from here.",
      "Preferably during the same calendar year.",
      "I’ll make a note of the time.",
    ],
  ],
  [
    [
      "I haven’t touched the ball for twenty minutes.",
      "Stay sharp. I’ll bring water.",
      "Bring a deckchair next week.",
      "Can I borrow yours when you’re sent off?",
    ],
  ],
  [
    [
      "Another fine comes out of the Christmas party fund.",
      "I’ll behave. The lads deserve a good night.",
      "Cancel the prosecco. I’ve got a point to make.",
      "I’m moving the party to the car park.",
    ],
  ],
  [
    [
      "Can you stop standing behind my goal?",
      "Of course. Best of luck.",
      "I’m just checking whether the net needs replacing.",
      "Go and count your own goals.",
    ],
  ],
  [
    [
      "Anything you’d like to say to me, Matthew?",
      "A beautifully ironed shirt, referee. Carry on.",
      "Yes. Who exactly is refereeing this bloody match?",
      "You can see the colour of the card from there, I trust.",
    ],
    [
      "I heard the slow clap.",
      "My hands were cold. My sincerest apologies.",
      "Excellent. That’s one sense working.",
      "I heard that too.",
    ],
    [
      "Is there a problem with my timekeeping?",
      "No problem. I’ll reset my watch.",
      "Your watch appears to be on a different geological timescale.",
      "I can always add another six minutes.",
    ],
  ],
  [
    [
      "Matt, I need the substitution board.",
      "Here. I’ll tell the fourth official.",
      "I’ve put his IQ on it. Hold it up.",
      "He’s asking why both sides say zero.",
    ],
  ],
  [
    [
      "Will you leave the keeper alone at corners?",
      "Of course. Let him concentrate.",
      "He flaps more than the bloody flag. Shall we tether him?",
      "That’s my son, Matthew.",
    ],
  ],
  [
    [
      "Are you actually injured or just wasting time?",
      "A touch of cramp. I’ll sit down.",
      "I’ve strained my dignity carrying this bloody club.",
      "Ice it. For the rest of the season.",
    ],
  ],
  [
    [
      "Shall I warm up, Matt?",
      "Yes, we need a little invention.",
      "Try inventing a pass that finds a team-mate.",
      "I’ll aim for the technical area.",
    ],
  ],
  [
    [
      "Their right winger’s quick, isn’t he?",
      "Show him onto his weaker foot.",
      "You’d know. You’ve watched him disappear often enough.",
      "Fancy a race in those brogues?",
    ],
  ],
  [
    [
      "I can beat their full back.",
      "Good lad. Get the ball across early.",
      "You couldn’t beat an egg with a bloody whisk.",
      "Manager says you’re on omelette duty.",
    ],
  ],
  [
    [
      "Any advice for the shoot-out?",
      "Stand tall. Wait for the kick.",
      "Take a book. At this rate their penalty lands on Tuesday.",
      "The referee wants a word about your timing.",
    ],
  ],
  [
    [
      "They’re man-marking me already.",
      "Drag him wide and make room.",
      "How touching. Someone’s finally noticed you.",
      "I’ll put you down as my emergency contact.",
    ],
  ],
  [
    [
      "The lino says my first touch is poor.",
      "Let the ball do the talking.",
      "He can see that from here but missed an entire handball?",
      "That’s him coming over now.",
    ],
  ],
  [
    [
      "Should we hold a high line?",
      "Yes, step up together.",
      "By all means. Bring a chair for their permanently offside striker.",
      "He’d like the one you’re about to vacate.",
    ],
  ],
  [
    [
      "Their coach says I look nervous.",
      "Watch his winger and you’ll be fine.",
      "His tactics are on a napkin. I’d be nervous eating there.",
      "He’s just asked for your table number.",
    ],
  ],
];
function nearby() {
  if (g.sitting) return seatMates[g.seatIndex];
  let best = Infinity,
    id = 0;
  castList.forEach((p, i) => {
    let d = Math.hypot(delta(p[1], g.x), p[2] - g.z);
    if (d < best) {
      best = d;
      id = i;
    }
  });
  return id;
}
function sit(index) {
  if (!canPlay()) return;
  if (g.sitting) {
    g.sitting = false;
    g.z = 2.15;
    g.angle = Math.PI;
    reset();
    return;
  }
  if (index === undefined) {
    modal(
      "Take a seat",
      "Pick your spot in the home dugout. Sitting slows the rise in rage.",
      "Beside the coach",
      () => take(0),
    );
    for (let [i, label] of [
      [1, "Between the club officials"],
      [2, "Beside the players"],
      [3, "Beside the physio"],
      [-1, "Keep standing"],
    ]) {
      let b = document.createElement("button");
      b.textContent = label;
      b.onclick = () => (i < 0 ? resume() : take(i));
      $("panel").append(b);
    }
  } else take(index);
  function take(i) {
    resetView();
    g.seatIndex = i;
    g.x = seats[i];
    g.z = 4.65;
    g.sitting = true;
    g.angle = Math.PI;
    g.action = "";
    g.route = null;
    resume();
  }
}
function travel() {
  if (!canPlay()) return;
  modal(
    "Walk the ground",
    "Choose a destination. Steer at any time to take control.",
    "Home bench",
    () => go(0),
  );
  for (let [label, x] of [
    ["Away bench", 11],
    ["East goal", 85],
    ["Far side", 170],
    ["West goal", 255],
    ["Stay here", null],
  ]) {
    let b = document.createElement("button");
    b.textContent = label;
    b.onclick = () => go(x);
    $("panel").append(b);
  }
  function go(x) {
    if (g.sitting && x !== null) {
      g.sitting = false;
      g.z = 2.65;
    }
    g.route = x;
    resume();
  }
}
function chat(i = nearby()) {
  if (!canPlay() || g.booking > 0) return;
  const person = castList[i],
    lines = exchanges[i];
  let n = g.turns[i] ?? Math.floor(Math.random() * lines.length);
  g.turns[i] = (n + 1) % lines.length;
  let [opening, polite, sharp, reply] = lines[n];
  if (i === 5 && g.goals === 8) {
    opening = "Eight lucky goals. You’ve been absolutely gifted this.";
    polite = "Quite. Shall we leave it at eight?";
    sharp = "Eight nil, and your best defender is the bloody crossbar.";
    reply = "Referee! He’s come all the way over to tell me that!";
  }
  reset();
  g.chat = i;
  g.until = 0;
  g.sceneTime = 0;
  $("game").classList.add("chatting");
  $("dialogue").hidden = false;
  $("speaker").textContent = person[0];
  $("words").textContent = opening;
  $("nice").textContent = "1   “" + polite + "”";
  $("rude").textContent = "2   “" + sharp + "”";
  $("nice").hidden = $("rude").hidden = false;
  $("continue").hidden = true;
  function answer(risky) {
    if (g.answered) return;
    g.answered = true;
    g.sceneTime = 0;
    g.rage = Math.max(0, g.rage - (risky ? 39 : 18));
    let cost = risky
      ? i === 11 || i === 3 || i === 7
        ? 100
        : g.watch
          ? 62
          : 30
      : -15;
    g.ref = clamp(g.ref + cost, 0, 100);
    if (risky) {
      g.reason = i === 5 && g.goals === 8 ? "eight" : "dissent";
      g.cause =
        "Dissent towards the " + person[0].toLowerCase() + ". “" + sharp + "”";
    }
    say(risky ? sharp : polite);
    g.until = 0;
    $("nice").hidden = $("rude").hidden = true;
    $("continue").hidden = false;
    $("words").textContent = risky
      ? reply
      : [
          "Fair enough, Matthew.",
          "Very diplomatic. Are you feeling all right?",
          "See? That’s all I was asking.",
        ][g.chats % 3];
    $("continue").textContent =
      (risky ? "Suspicion +" + cost : "Rage −18") + "  ·  Back to match";
  }
  $("nice").onclick = () => answer(false);
  $("rude").onclick = () => answer(true);
  $("continue").onclick = () => {
    g.chat = null;
    g.answered = false;
    g.chats++;
    $("game").classList.remove("chatting");
    $("dialogue").hidden = true;
    reset();
  };
}
$("sit").onclick = () => sit();
$("talk").onclick = () => chat();
$("walk").onclick = travel;

// A second route into bench conversations makes every seat reachable on touch.
function squad() {
  if (!canPlay() || g.booking > 0 || !g.sitting) return;
  modal(
    "Home dugout",
    "Choose someone to talk to.",
    "Back to the bench",
    resume,
  );
  $("panel").classList.add("roster");
  for (let [label, ids] of [
    ["Reserves · 9", reserves],
    ["Technical staff", technical],
    ["Club officials", [0, 1]],
  ]) {
    const heading = document.createElement("h3");
    heading.textContent = label;
    const list = document.createElement("div");
    list.className = "portraits";
    $("go").before(heading, list);
    for (let i of ids) {
      const [name, , , id, kit] = castList[i];
      const b = document.createElement("button"),
        thumb = document.createElement("canvas");
      thumb.width = 192;
      thumb.height = 120;
      Cast.draw(
        thumb.getContext("2d"),
        96,
        407,
        218,
        id,
        "idle",
        i * 0.07,
        i % 2 ? 0.26 : -0.26,
        kit,
        0.03,
      );
      b.append(thumb, name);
      b.onclick = () => {
        resume();
        chat(i);
      };
      list.append(b);
    }
  }
}
$("squad").onclick = squad;

;
// A booking freezes the explanation on the referee's report. Justin refers to
// the final offence, even if Matthew was already on a yellow for something else.
const lines = {
  clap: [
    "Oh, splendid. Absolutely bloody splendid.",
    "Bravo, sir. A triumph of incompetence.",
    "Magnificent. Have you considered refereeing?",
    "One clap for each correct decision. I’ve overdone it.",
    "A standing ovation. Mainly because I can’t believe I’m seeing this.",
    "The Royal Academy of Bollocks will be in touch.",
    "Marvellous. Do you take requests? I’d like a foul.",
    "A round of applause for the only man here with a worse angle than the car park.",
    "Beautifully done. Even the ball looked confused.",
    "My compliments to the gentleman guessing with such authority.",
  ],
  rant: [
    "You absolute, unmitigated buffoon!",
    "I shall be putting this in the bloody minutes.",
    "With the greatest respect, which is bugger all, sit down.",
    "Do lower your voice. The ferry to Gozo has acknowledged your point.",
    "I’ve seen better organisation at a pastizzi counter on a Sunday.",
    "Your tactical genius appears to have escaped through the sunroof.",
    "My dear fellow, you’re a splendid argument for silent football.",
    "You’d appeal for handball at a bloody christening.",
    "Kindly direct your observations into the nearest bin.",
    "Your back four require planning permission. They’ve been stationary for months.",
    "What an exquisite little tantrum. Shall I fetch your high chair?",
    "I’ve had more coherent correspondence from a parking meter.",
  ],
  eight: [
    "You’re eight nil down, you insufferable little bellend!",
    "Eight nil, and you’re appealing for what, precisely? A recount?",
    "It’s eight. Shall I ask the keeper to sign your condolence book?",
    "One more and we’ll have to borrow a digit from the fourth official.",
    "Eight nil. Even your excuses are playing a high line.",
  ],
  rage: [
    "This is a constitutional bloody crisis!",
    "I demand an emergency general meeting. Bring the linesman and a ruler!",
    "I shall write to the President of Malta about that throw-in!",
    "I withdraw my earlier apology in its entirety!",
  ],
};
function remark(bank) {
  let options = lines[bank],
    n = g.quips[bank] ?? Math.floor(Math.random() * options.length);
  g.quips[bank] = (n + 1) % options.length;
  return options[n];
}
const pranks = {
  kick: {
    title: "Kick the water bottle",
    cost: 100,
    duration: 3.9,
    quip: "There! Finally, a decent bloody clearance.",
    reaction: "Fourth official · That’s my water, Matthew.",
    cause: "Punting the fourth official’s water bottle down the touchline.",
  },
  throw: {
    title: "Throw the water bottle",
    red: true,
    duration: 4.2,
    quip: "Would the gentleman care for some refreshment?",
    reaction: "Referee · That went straight at the visitors’ bench!",
    cause: "Hurling a water bottle at the opposition bench.",
  },
  trip: {
    title: "Trip the jogging sub",
    red: true,
    duration: 5.8,
    quip: "Oh dear. Another dive, was it?",
    reaction: "Both benches pile in. The officials break up the brawl.",
    cause: "Tripping a sub during his warm-up and starting a touchline brawl.",
  },
  lecture: {
    title: "Lecture the ħamallu",
    cost: 100,
    duration: 5.4,
    quip: "My dear ħamallu, the H in Ħamrun is quieter than you are.",
    reaction: "Steward · Enough, Professor. Step away from the railing.",
    cause:
      "Delivering an unsolicited etiquette lecture until a steward intervened.",
  },
  whistle: {
    title: "Blow a spare whistle",
    cost: 100,
    duration: 4.6,
    quip: "That’s full time, gentlemen. I’ve a reservation at eight.",
    reaction: "Referee · Give me that whistle. Both teams have stopped!",
    cause: "Attempting to finish the match early with a spare whistle.",
  },
  award: {
    title: "Present the diving award",
    cost: 65,
    duration: 4.2,
    quip: "For services to amateur dramatics, their number nine!",
    reaction: "Number nine takes a bow. His coach reports you.",
    cause: "Hosting a mock awards ceremony for the opposition striker.",
  },
};
function canPlay() {
  return active && g.chat === null && !g.scene && !g.hearing;
}
function mischief() {
  if (!canPlay() || g.booking > 0 || g.cool > 0) return;
  modal(
    "Mischief",
    "Pick your offence. A caution on a yellow sends you straight to Justin’s office.",
    "Back to match",
    resume,
  );
  $("panel").classList.add("pranks");
  for (const [id, p] of Object.entries(pranks)) {
    let b = document.createElement("button");
    b.innerHTML =
      p.title +
      "<small class=" +
      (p.red ? "danger" : "warning") +
      ">" +
      (p.red ? "Straight red" : p.cost === 100 ? "Caution" : "+65 suspicion") +
      "</small>";
    b.onclick = () => {
      resume();
      stage(id);
    };
    $("go").before(b);
  }
}
$("mischief").onclick = mischief;
function stage(id) {
  reset();
  resetView();
  g.sitting = false;
  g.route = null;
  g.action = "";
  g.z = 1.55;
  g.angle = Math.PI;
  g.scene = { id, t: 0, cue: -1 };
  g.until = 0;
  $("game").classList.add("sequence");
  $("strip").hidden = false;
  if (id !== "exit") {
    g.reason = id;
    g.cause = pranks[id].cause;
    g.rage = Math.max(0, g.rage - 42);
  }
  sceneStep(0);
}
function dismiss(straight = false) {
  g.straight = straight;
  g.cards = 2;
  g.booking = 0;
  g.ref = 0;
  g.scoreboard = "";
  $("hud").innerHTML =
    Math.floor(g.t) +
    "′ &nbsp; SWI &nbsp; <b>" +
    g.goals +
    " – 0</b> &nbsp; VIS <span class='card sent'></span>";
  beep(2100, 0.66);
  stage("exit");
}
function sceneStep(dt) {
  const sc = g.scene,
    id = sc.id,
    t = (sc.t += dt),
    p = pranks[id];
  let cue,
    tag,
    caption,
    vocal = false;
  if (id === "exit") {
    cue = t < 2.25 ? 0 : 1;
    tag = cue
      ? "Off down the tunnel"
      : (g.straight ? "Straight red" : "Second yellow") + " · Sent off";
    caption = cue ? "Justin Fenech wants a word. Now." : g.cause;
  } else {
    const delay = id === "trip" ? 1.42 : id === "lecture" ? 1.12 : 0.48;
    cue = t < delay ? 0 : t < delay + 2.17 ? 1 : 2;
    tag = [p.title, "Matthew · Club Secretary", "Touchline"][cue];
    caption =
      cue === 0
        ? id === "trip"
          ? "An opposition sub jogs past the dugout…"
          : id === "lecture"
            ? "Fan · Oi, Buckingham Palace! Sit down!"
            : ""
        : cue === 1
          ? "“" + p.quip + "”"
          : p.reaction;
    vocal = cue === 1;
  }
  if (cue !== sc.cue) {
    sc.cue = cue;
    $("stripTitle").textContent = tag;
    $("stripText").textContent = caption;
    if (vocal) speak(p.quip);
    if (id === "whistle" && cue === 1) beep(2440, 0.72);
    if (cue === 2) beep(1700, 0.33);
    if (id === "exit" && cue === 1 && ambient)
      ambient.gain.value = muted ? 0 : 0.055;
  }
  draw(g, dt, 0, g.angle);
  if (id === "exit") {
    if (t >= 6.7) office();
    return;
  }
  if (t < p.duration) return;
  if (p.red) {
    dismiss(true);
    return;
  }
  g.ref = clamp(g.ref + p.cost, 0, 100);
  g.scene = null;
  $("strip").hidden = true;
  $("game").classList.remove("sequence");
  g.story = p.reaction;
  if (g.ref === 100) book();
  else say("Suspicion +" + p.cost, false);
}
function book() {
  g.cards++;
  g.booking = 2.6;
  g.ref = 0;
  if (g.cards >= 2) {
    dismiss();
    return;
  }
  beep(2100, 0.5);
  const text =
    g.cool > 1 && g.reason !== "dissent" ? g.cause.split("“")[1] : "";
  say(text ? "🟨  “" + text : "Yellow card · One more and you’re off!", false);
}
// Fictional post-match dialogue. The reply changes both the final warning
// and the secretary's next assignment in the match report.
const complaints = {
  kick: "I’ve had a complaint from the fourth official. His bottle’s in the car park and his car’s got a dent. Why the hell are you taking free kicks in loafers?",
  throw:
    "You threw a full bottle at their bench. I’ve just spent twenty minutes apologising to a man with a wet tracksuit and a very dry solicitor. What the hell were you thinking?",
  trip: "You stuck your foot out, flattened their sub and started a bloody brawl. Our physio had to separate two grown men with an ice box. Explain yourself.",
  lecture:
    "A steward had to pull you away from a bloke in the stand. You called him a ħamallu, then spent five minutes correcting his manners. Have you heard yourself?",
  whistle:
    "You blew for full time. Our keeper was halfway to the showers when play restarted. Who the bloody hell appointed you referee?",
  award:
    "I’ve got a complaint about an awards ceremony for diving. You made the entire bench applaud. Is this a football club or the bloody Oscars?",
  clap: "Three slow claps. Then you looked the referee in the eye and did a fourth. I’ve seen the video, Matthew. Don’t you dare tell me your hands were cold.",
  eight:
    "Eight bloody nil, Matthew. Their coach was putting the cones away and you went over to have a go at him. What score would have made you feel safe?",
  rant: "Their entire bench wants a written apology. You’re the club secretary, Matthew. How the hell do you end up in the referee’s book more often than our centre-halves?",
  invasion:
    "What the hell were you doing on the pitch? I checked the team sheet twice. We haven’t signed a winger in a blazer.",
  rage: "You called for a parliamentary inquiry. Into a throw-in. Do you know who’s getting the phone calls on Monday morning? Me, Matthew. Me.",
  dissent:
    "I’ve read the referee’s report. Page two is entirely in quotation marks. Do you have any bloody idea what it costs the club every time you open your mouth?",
};
const defences = {
  kick: "I thought he’d asked me to clear the technical area.",
  throw: "The poor chap looked frightfully dehydrated.",
  trip: "He went down rather theatrically for a man still warming up.",
  lecture: "I was offering a complimentary finishing-school course.",
  whistle: "In my defence, my table was only held for fifteen minutes.",
  award: "His acceptance speech was rather moving.",
  clap: "I thought a fifth would have been excessive.",
  eight: "Nine, Justin. Nine would have done it.",
  rant: "I did preface it with “with the greatest respect”.",
  rage: "There were serious procedural irregularities.",
  invasion: "I was merely inspecting the quality of the turf.",
  dissent: "I’m delighted they got the punctuation right.",
};
function office() {
  active = false;
  reset();
  cancelAnimationFrame(raf);
  if (ambient) ambient.gain.value = 0;
  g.scene = null;
  g.hearing = true;
  $("strip").hidden = $("pause").hidden = true;
  $("office").hidden = false;
  $("game").classList.add("hearing");
  const reason = complaints[g.reason] ? g.reason : "dissent";
  const room = $("office"),
    reply = $("answerJustin"),
    apology =
      "I’m sorry, Justin. I let the club down. I’ll apologise in person.";
  let cheeky = false;
  function page(n) {
    room.className = ["summons", "defence", "warningShot"][n];
    $("officeSpeaker").textContent =
      n === 1 ? "Matthew · Club Secretary" : "Justin Fenech · Club President";
    const words =
      n === 0
        ? complaints[reason]
        : n === 1
          ? cheeky
            ? defences[reason]
            : apology
          : (cheeky
              ? "Wipe that bloody grin off your face. You’re washing all nine sets of bibs and writing the apology by hand. "
              : "Good. You’ll apologise tomorrow, face to face. ") +
            (reason === "trip"
              ? "Start with that lad you tripped. Keep your hands and feet to yourself. "
              : "") +
            "One more red and you’re out of the dugout for the season. Am I clear, Matthew?";
    $("officeWords").textContent = words;
    speak(words, n !== 1);
    reply.hidden = n !== 0;
    $("sorry").textContent = "1   Apologise";
    $("excuse").textContent = "2   “" + defences[reason] + "”";
    $("officeNext").hidden = n === 0;
    $("officeNext").textContent =
      n === 1 ? "Hear Justin’s verdict" : "Yes, President · Match report";
    $("officeNext").onclick = () => {
      if (n === 1) {
        page(2);
        return;
      }
      window.speechSynthesis?.cancel();
      g.hearing = false;
      g.assignment = cheeky
        ? "Handwritten apology and nine sets of bibs to wash."
        : "A personal apology tomorrow morning.";
      $("office").hidden = true;
      $("game").classList.remove("hearing", "sequence");
      end(false);
    };
  }
  $("sorry").onclick = () => {
    cheeky = false;
    page(1);
  };
  $("excuse").onclick = () => {
    cheeky = true;
    page(1);
  };
  page(0);
}

;
// Orbit in pitch space. Screen-relative movement uses the inverse rotation.
let orbitPointer = null;
function resetView() {
  g.auto = false;
  g.view = false;
  g.yaw = 0;
  orbitPointer = null;
  $("orbit").textContent = "360°";
  $("orbit").classList.remove("selected");
  $("compass").hidden = true;
}
function enableView() {
  if (!g.view) {
    g.view = true;
    g.yaw = g.sitting ? Math.PI : 0;
    $("orbit").classList.add("selected");
    $("orbit").textContent = "Reset";
    $("compass").hidden = false;
  }
}
function toggleView() {
  if (!canPlay()) return;
  if (g.view) {
    resetView();
    return;
  }
  enableView();
  g.auto = true;
}
function updateView(dt) {
  const dir = (keys.r || 0) - (keys.q || 0);
  if (dir) {
    enableView();
    g.auto = false;
  }
  if (!g.view) return;
  g.yaw = (g.yaw + dt * (dir * 1.56 + (g.auto ? 0.56 : 0))) % (Math.PI * 2);
  const degrees = (Math.round((g.yaw * 180) / Math.PI) + 360) % 360;
  $("compass").textContent = degrees + "°  ·  Drag to turn";
}
$("orbit").onclick = toggleView;
function wireView(canvas) {
  canvas.onpointerdown = (e) => {
    if (!canPlay() || orbitPointer || e.button > 0) return;
    orbitPointer = { id: e.pointerId, x: e.clientX };
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove = (e) => {
    if (!canPlay() || orbitPointer?.id !== e.pointerId) return;
    let d = e.clientX - orbitPointer.x;
    if (!g.view && Math.abs(d) < 4) return;
    enableView();
    g.auto = false;
    g.yaw += (d * 2 * Math.PI) / Math.max(500, innerWidth);
    orbitPointer.x = e.clientX;
  };
  canvas.onpointerup =
    canvas.onpointercancel =
    canvas.onlostpointercapture =
      (e) => {
        if (e.pointerId === orbitPointer?.id) orbitPointer = null;
      };
}

;
// Keep a clear sideline shot for each incident on either orientation.
// Stage positions are metres about the mark where the referee stops play.
function vignette(c, W, H, amount) {
  const grad = c.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, "rgba(3,12,27,.33)");
  grad.addColorStop(0.34, "rgba(3,12,27,0)");
  grad.addColorStop(0.61, "rgba(3,12,27,0)");
  grad.addColorStop(1, "rgba(3,12,27," + amount + ")");
  c.fillStyle = grad;
  c.fillRect(0, 0, W, H);
}
function throughTunnel(c, W, H, t, tunnel) {
  const u = clamp(t / 4.45, 0, 1);
  const h = Math.max(H, (W * 9) / 16),
    w = (h * 16) / 9;
  c.fillStyle = "#0d0f15";
  c.fillRect(0, 0, W, H);
  if (tunnel.naturalWidth)
    c.drawImage(tunnel, (W - w) * 0.5, (H - h) * 0.5, w, h);
  let scale = (H * 0.37) / (1 + 3.2 * u),
    x = W * 0.5 + Math.sin(t * 3) * scale * 0.03,
    y = H * 0.47 + scale * 1.11;
  c.save();
  c.translate(x, y);
  const shadow = c.createRadialGradient(0, 0, 0, 0, 0, scale * 0.8);
  shadow.addColorStop(0, "#060503cf");
  shadow.addColorStop(1, "#0f0d0900");
  c.scale(1, 0.23);
  c.fillStyle = shadow;
  c.fillRect(-scale, -scale, 2 * scale, 2 * scale);
  c.restore();
  c.save();
  c.globalAlpha = 1 - 0.95 * clamp((u - 0.5) * 2, 0, 1);
  Cast.draw(c, x, y, scale, 1, "exit", t * 1.14, Math.PI, 0, 0.06);
  c.restore();
  vignette(c, W, H, 0.85);
  c.fillStyle = "rgba(3,8,16," + clamp((u - 0.8) * 5, 0, 1) + ")";
  c.fillRect(0, 0, W, H);
}
function cardInHand(c, hand, k, red) {
  c.save();
  c.translate(...hand);
  c.rotate(-0.12);
  c.fillStyle = red ? "#ff162b" : "#ffe310";
  c.shadowColor = "#210c1155";
  c.shadowBlur = 3;
  c.fillRect(-k * 0.059, -k * 0.17, k * 0.118, k * 0.185);
  c.restore();
}
function water(c, x, y, k, spin) {
  c.save();
  c.translate(x, y);
  c.rotate(spin);
  c.scale(k, k);
  let fill = c.createLinearGradient(-0.054, 0, 0.054, 0);
  fill.addColorStop(0, "#03698e");
  fill.addColorStop(0.38, "#9bffff");
  fill.addColorStop(0.75, "#20b6dc");
  fill.addColorStop(1, "#075479");
  c.fillStyle = fill;
  c.fillRect(-0.053, -0.12, 0.106, 0.245);
  c.fillStyle = "#e6f9ff";
  c.fillRect(-0.054, -0.065, 0.108, 0.1);
  c.fillStyle = "#142848";
  c.fillRect(-0.055, -0.134, 0.11, 0.024);
  c.fillRect(-0.025, -0.155, 0.05, 0.025);
  c.fillStyle = "#fa671e";
  c.fillRect(-0.055, 0.037, 0.11, 0.024);
  c.restore();
}
function incidentShot(c, W, H, scene) {
  const { id, t } = scene,
    k = Math.min(
      W * (id === "trip" || id === "kick" || id === "throw" ? 0.237 : 0.297),
      H * 0.293,
    ),
    base = H * (W < H ? 0.645 : 0.783);
  const ramp = (start, end) => clamp((t - start) / (end - start), 0, 1);
  const ease = (a, b) => {
    let u = ramp(a, b);
    return u * u * (3 - 2 * u);
  };
  function person(id, kit, x, z, face, clip, clock = t) {
    let scale = (k * 6) / (6 - z),
      px = W * 0.5 + x * scale,
      py = base + z * 0.32 * scale;
    if (px < -scale || px > W + scale) return;
    c.save();
    c.translate(px, py);
    const fallen = clip === "tumble" ? ease(1.4, 2.12) : 0;
    c.scale(scale * (1 + fallen * 0.94), (0.21 + 0.1 * fallen) * scale);
    let s = c.createRadialGradient(0, 0, 0, 0, 0, 0.66);
    s.addColorStop(0, "#151708b3");
    s.addColorStop(1, "#13261700");
    c.fillStyle = s;
    c.fillRect(-0.68, -0.68, 1.36, 1.36);
    c.restore();
    return Cast.draw(
      c,
      px,
      py,
      scale,
      id,
      clip,
      Math.max(0, clock),
      face,
      kit,
      fallen ? 0.025 : 0.095,
    );
  }
  const right = 1.05,
    left = -0.98;
  if (id === "exit") {
    person(1, 0, -0.64, 0, right, t < 1.5 ? "argue" : "glare", t + 0.65);
    const hand = person(8, 3, 0.6, 0.06, left, "card", t);
    if (t > 0.31) cardInHand(c, hand, k, true);
  } else if (id === "trip") {
    let knocked = t >= 1.39;
    const arrival = ease(1.63, 3.05),
      split = ease(4.16, 5.44);
    const passing = -4.67 + 3.09 * t;
    const runner = knocked ? -0.375 + 1.05 * ease(1.39, 2.23) : passing;
    if (t > 1.57) {
      person(
        10,
        1,
        -4.1 + 3.63 * arrival - 0.51 * split,
        -1.05,
        right,
        arrival < 0.98 ? "run" : split > 0 ? "argue" : "push",
        t + 0.32,
      );
      person(
        4,
        2,
        4.4 - 3.98 * arrival + 0.6 * split,
        -1.12,
        left,
        arrival < 0.98 ? "run" : split > 0 ? "glare" : "push",
        t + 0.09,
      );
      person(
        5,
        0,
        -4.92 + 3.67 * arrival,
        -0.48,
        right,
        arrival < 0.95 ? "run" : "argue",
        t + 0.24,
      );
    }
    person(
      1,
      0,
      -0.24 - 0.22 * arrival,
      -0.15,
      t < 1.94 ? 0.26 : right,
      t < 0.9 ? "idle" : t < 2.45 ? "trip" : "argue",
      t < 2.45 ? t - 0.88 : t - 1.83,
    );
    if (t > 1.74) {
      person(
        11,
        2,
        4.05 - 3.59 * arrival + 0.39 * split,
        -0.05,
        left,
        arrival < 0.96 ? "run" : split > 0.1 ? "listen" : "push",
        t + 0.68,
      );
    }
    person(
      9,
      2,
      runner,
      0.54 + ease(1.4, 2.2) * 0.3,
      Math.PI / 2,
      knocked ? "tumble" : "run",
      knocked ? t - 1.39 : t,
    );
    if (t > 3.1) {
      let rush = ease(3.1, 4.55);
      person(
        8,
        3,
        -3.9 + 3.69 * rush,
        0.21,
        1.46,
        rush < 0.99 ? "run" : "argue",
        t - 0.4,
      );
    }
  } else if (id === "kick" || id === "throw") {
    const throwing = id === "throw",
      release = throwing ? 0.832 : 0.749;
    const a = Math.max(0, t - release);
    let foot = -0.93;
    const palm = person(
      1,
      0,
      foot,
      0,
      1.43,
      t < 1.64 ? (throwing ? "bottle" : "kick") : "rant",
      t,
    );
    const approach = ease(1.05, 2.7);
    person(
      4,
      throwing ? 2 : 3,
      1.83 - approach * 1.07,
      -0.47,
      -1.16,
      approach < 0.99 ? (approach ? "walk" : "idle") : "argue",
      t,
    );
    if (throwing && t < release) water(c, ...palm, k, t * 2.7);
    else {
      // Ballistic flight in metres. The empty bottle loses most of its speed on impact.
      const y0 = throwing ? 1.72 : 0.128,
        vy = throwing ? 1.98 : 3.93;
      let y = y0 + a * (vy - 4.905 * a),
        distance = a * (throwing ? 2.34 : 2.6);
      if (y < 0.12) {
        const drop = (vy + Math.sqrt(vy * vy + 19.62 * (y0 - 0.12))) / 9.81,
          b = a - drop;
        distance =
          (throwing ? 2.34 : 2.6) * drop + 0.47 * (1 - Math.exp(-2.46 * b));
        y = 0.103 + Math.abs(Math.sin(12 * b)) * 0.32 * Math.exp(-2.65 * b);
      }
      const px = W / 2 + k * (foot + (throwing ? 0.51 : 0.38) + distance);
      c.fillStyle = "#05162573";
      c.beginPath();
      c.ellipse(px, base, 0.105 * k, 0.024 * k, 0, 0, Math.PI * 2);
      c.fill();
      water(c, px, base - k * y, k, Math.min(a * 11, Math.PI * 4.5));
    }
  } else if (id === "lecture") {
    person(15, 0, 0.86, -0.32, left, t < 1.4 ? "argue" : "rant", t + 0.63);
    c.fillStyle = "#dce1dd";
    for (let dx of [0.47, 1.26])
      c.fillRect(W * 0.5 + k * dx, base - k, 0.045 * k, k);
    c.fillRect(W * 0.5 + k * 0.46, base - k, 1.18 * k, 0.057 * k);
    person(
      1,
      0,
      -0.57 - 0.41 * ease(3.4, 4.6),
      0.02,
      right,
      t < 1 ? "glare" : "argue",
      t - 0.4,
    );
    const a = ease(2.3, 3.9);
    if (a)
      person(
        0,
        3,
        3.65 - 3.54 * a,
        0.21,
        left,
        a < 0.97 ? "run" : "push",
        t + 0.42,
      );
  } else if (id === "whistle") {
    person(1, 0, -0.59, 0, 0.53, t < 1.54 ? "whistle" : "talk", t);
    const a = ease(0.8, 2.53);
    person(8, 3, 3.3 - 2.76 * a, 0, left, a < 0.98 ? "run" : "argue", t);
  } else {
    person(1, 0, -0.58, 0, 0.95, "clap", t + 0.23);
    person(4, 2, 0.69, 0, -0.81, "rant", t + 0.7);
  }
  vignette(c, W, H, 0.67);
}
