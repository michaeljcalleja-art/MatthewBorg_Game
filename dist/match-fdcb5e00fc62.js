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

;
// Touchline camera. Coordinates in metres, with the touchline at z = -1.
function pitch() {
  const canvas = document.createElement("canvas"),
    c = canvas.getContext("2d", { alpha: false });
  $("game").prepend(canvas);
  const load = (src) => {
    let i = new Image();
    i.src = src;
    return i;
  };
  const bench = load("bench.jpg");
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
  function project(x, y, z) {
    let k = F / Math.max(0.1, cz - z);
    return [W / 2 + (x - cx) * k, horizon + (cy - y) * k, k];
  }
  function poly(points, color) {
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
    let edge = project(0, 0, -66)[1],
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
      if (lastX !== cx || lastZ !== cz) {
        let w = layer.width,
          h = layer.height;
        for (let row = 0, j = 0; row < h; row++) {
          let k = (row + 0.5) / h,
            depth = (cy * F) / (k * (H - horizon)),
            scale = (depth / F) * 48,
            base = (((cz - depth) * 48) & 511) * 512;
          let red = 127 - 84 * k,
            green = 148 - 72 * k,
            blue = 54 - 28 * k;
          for (let i = 0; i < w; i++, j += 4) {
            let index =
              4 * (base + (((i / w - 0.5) * W * scale + cx * 48) & 511));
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
          [x + 5, 0, cz - 0.2],
          [x, 0, cz - 0.2],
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
      for (let i = -6; i < 6; i += 0.65)
        for (let z of [0, 5]) line(i, z, i + 0.38, z, 0.065);
      for (let i = 0; i < 5; i += 0.65)
        for (let x of [-6, 6]) line(x, i, x, i + 0.38, 0.065);
    }
  }
  function segment(a, b, color, width) {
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
    for (let i = -4; i <= 4; i++) {
      let x = center + i * 0.85,
        z = 4.65,
        u = x - 0.36,
        v = x + 0.36;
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
          [v, 1.04, z - 0.3],
          [v - 0.09, 1.14, z - 0.3],
          [u + 0.09, 1.14, z - 0.3],
          [u, 1.04, z - 0.3],
        ],
        "#de5014",
      );
      segment(
        [u + 0.05, 1.07, z - 0.29],
        [v - 0.05, 1.07, z - 0.29],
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
  }) {
    let [px, py, k] = project(x, 0, z);
    if (px < -k || px > W + k) return;
    c.save();
    c.translate(px, py);
    c.scale(k, k);
    c.save();
    c.transform(1, 0, 0.75, 0.21, 0, 0);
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
      Cast.draw(c, px, py, k, id, clip, time, angle, kit, k > 85 ? 0.22 : 0.09);
      if (card) {
        c.fillStyle = "#ffe511";
        c.fillRect(px - k * 0.05, py - k * 2.03, k * 0.12, k * 0.19);
      }
      return;
    }
    c.restore();
  }
  function scene(g, dt, speed, angle) {
    const { t, watch, action } = g;
    let narrow = W < H,
      place = sideAt(g.x),
      x = place[1],
      z = g.z,
      close = g.sitting || g.chat !== null;
    side = place[0];
    half = place[2];
    phase += dt * speed;
    cx = x;
    cz = z + (narrow ? 5.6 : 5.16);
    horizon = H * (narrow ? 0.362 : 0.306);
    cy = narrow ? 2.95 : 2.67;
    const tx = x + delta(g.tx, g.x),
      tz = g.tz;
    if (!g.sitting) {
      let bg = skies[g.venue],
        edge = project(0, 0, -66)[1],
        w = Math.max(W * 1.16, H * 1.78),
        bh = w / 3;
      c.fillStyle = "#89bbe3";
      c.fillRect(0, 0, W, H);
      if (bg.complete && bg.naturalWidth) {
        let shift = (-cx * w) / 140;
        for (let i = -1; i <= 1; i++) {
          c.save();
          c.translate(
            W / 2 + shift + i * w,
            edge - bh * (g.venue ? 0.815 : 0.868),
          );
          if (i) c.scale(-1, 1);
          c.drawImage(bg, -w / 2, 0, w, bh);
          c.restore();
        }
      }
      turf();
      if (half === 52) {
        goal(-52, -34, -1);
        goal(52, -34, 1);
      }
      if (side === 0 && z > 2.2 && !close) {
        dugout(false);
        dugout(false, 11);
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

      if (!close && Math.abs(x - tx) < 20) {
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
          clip: id === -1 ? "idle" : "run",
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
        match(u, v, i % 2 ? 4 : 0, 1 + (i % 2), i);
      }
      castList.forEach(([name, u, v, id, kit, clip], i) => {
        if (
          sideAt(u)[0] !== side ||
          (close && (clip === "sit" || i === g.chat)) ||
          (clip === "sit" && z < 2.2)
        )
          return;
        let a = i === 11 ? 1.7 + Math.sin(t * 0.8) * 1.35 : sideAt(u)[1];
        actors.push({
          x: a,
          z: v,
          id,
          kit,
          clip: i === 11 && g.booking > 0 ? "rant" : clip,
          time: t + i * 0.41,
          angle:
            clip === "sit" || (i === 11 && !watch)
              ? Math.PI
              : Math.atan2(x - a, z - v),
          card: i === 11 && g.booking > 0,
        });
      });
      if (!close && side === 0 && z > 2.2) {
        for (let j of [-2, 0, 2])
          actors.push({
            x: 11 + j * 0.85,
            z: 4.65,
            id: 4,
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
            action ||
            (speed > 0.1
              ? g.route !== null || keys.shift
                ? "run"
                : "walk"
              : "idle"),
          time: action ? 2.4 - g.cool + 0.37 : speed > 0.1 ? phase * 1.42 : t,
          angle: action ? 2.38 : angle,
        });
      actors.sort((a, b) => a.z - b.z).forEach(actor);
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
      let k = Math.min(
          H * (chatting ? 0.4 : 0.39),
          W * (chatting ? 0.49 : 0.56),
        ),
        base = H * (chatting ? 0.88 : 0.84);
      if (narrow) base = H * (chatting ? 0.625 : 0.775);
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
          for (let i = -1; i <= 1; i++)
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
          g.sitting ? "shrug" : g.answered ? "talk" : "idle",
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
          g.sitting ? "sit" : g.answered ? "idle" : "talk",
          g.sceneTime,
          -0.78,
          p[4],
          0.03,
        );
      } else {
        for (let i of [0, 1, 2]) {
          let p = castList[i];
          Cast.draw(
            c,
            W / 2 + (p[1] - g.x) * k,
            base,
            k,
            p[3],
            "sit",
            t + i,
            0.11,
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
    $("marker").hidden = close || g.route !== null;
    let p = project(tx, 0.45, tz);
    if (!$("marker").hidden) markTarget(g, p[0], p[1]);
  }
  return scene;
}
function markTarget(g, left, top) {
  let m = $("marker"),
    w = innerWidth,
    h = innerHeight;
  let dx = delta(g.tx, g.x),
    dz = g.tz - g.z,
    off = left < 75 || left > w - 75 || top > h * 0.77;
  let direction = Math.atan2(dz, dx);
  m.style.left =
    clamp(left, Math.min(w * 0.25, 85), w - Math.min(w * 0.25, 85)) + "px";
  m.style.top = (off ? h * 0.54 : Math.min(h * 0.71, top)) + "px";
  let label = off ? Math.hypot(dx, dz).toFixed(1) + " m" : g.task;
  if (m.textContent !== label) m.textContent = label;
  m.classList.toggle("off", off);
  m.style.setProperty("--direction", direction + "rad");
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
  if (vocal && !muted && window.speechSynthesis) {
    speechSynthesis.cancel();
    let u = new SpeechSynthesisUtterance(msg);
    u.lang = "en-GB";
    u.pitch = 0.9;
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
  if (muted) window.speechSynthesis?.cancel();
  audioIcon();
  beep(550);
};
$("full").onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    if (active) pauseGame();
    else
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
  document.body.append($("nav"));
}
$("help").onclick = () =>
  modal(
    "How to play",
    "Survive 90 match minutes in 90 seconds. Use <b>WASD, arrows or the joystick</b> to move Matthew. Keep off the playing surface. Follow the mint marker to cool down.<br><br><b>E · Sit or stand</b> at the dugout. <b>T · Talk</b> to the nearest person. Choose a reply with 1 or 2. <b>G · Walk</b> to a spot around the ground.<br><br><b>C · Clap</b> or <b>B · Berate</b> to vent. Wait until the ref looks away. He can still hear you shout!<br><br>Full rage triggers an outburst. Full suspicion earns a booking. Two yellows and you’re off. Press Esc or the pause icon to pause.",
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
  $("game").classList.remove("chatting");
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
    story: "Talk to the manager or stand up and walk the touchline.",
    cause: "",
    hits: 0,
    venue,
  };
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
  if (k === "escape") {
    if (active) pauseGame();
    else if (!$("game").hidden && $("go")?.textContent === "Resume") resume();
  }
  if (!active || e.ctrlKey || e.metaKey || e.altKey) return;
  if (g.chat !== null) {
    if (k === "1" && !g.answered) $("nice").click();
    if (k === "2" && !g.answered) $("rude").click();
    if (k === "enter" && g.answered) {
      e.preventDefault();
      $("continue").click();
    }
    return;
  }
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
  if (drag !== null || !active) return;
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
  if (!active || g.cool > 0 || g.booking > 0) return;
  let clap = k === "c";
  g.action = clap ? "clap" : "rant";
  g.cool = 2.4;
  g.rage = Math.max(0, g.rage - (clap ? 24 : 50));
  g.ref += clap ? (g.watch ? 57 : 0) : g.watch ? 100 : 29;
  g.cause = clap
    ? "Sarcastic applause. Apparently the referee knows what irony is."
    : g.goals === 8
      ? "Berating the opposition bench at 8–0. A genuine threat to the result."
      : "Offering the opposition bench some unsolicited professional development.";
  say(
    clap
      ? [
          "Oh, splendid. Absolutely bloody splendid.",
          "Bravo, sir. A triumph of incompetence.",
          "Magnificent. Have you considered refereeing?",
        ][g.next % 3]
      : g.goals === 8
        ? "You’re eight nil down, you insufferable little bellend!"
        : [
            "You absolute, unmitigated buffoon!",
            "Sit down, you pompous little shit.",
            "I shall be putting this in the bloody minutes.",
          ][g.next % 3],
  );
}
function end(win) {
  beep(win ? 1750 : 290, 0.65);
  modal(
    win ? "Against all odds" : "Sent off!",
    win
      ? "Matthew has completed 90 minutes. The disciplinary committee has cancelled lunch."
      : "<b>" + Math.floor(g.t) + "′ · SECOND YELLOW</b><br>" + g.cause,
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
    " cool-downs · " +
    g.chats +
    " conversations";
}
function step(dt) {
  if (g.chat !== null) {
    g.sceneTime += dt;
    draw(g, dt, 0, g.angle);
    return;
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
  if (d > 0.1) g.route = null;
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
    g.z = clamp(g.z + dz * v, -1.6, Math.abs(g.x) < 4 ? 3.75 : 5.25);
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
  $("talk").disabled = g.booking > 0;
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
    g.cause =
      "Lost his temper and demanded a parliamentary inquiry into a throw-in.";
    say("This is a constitutional bloody crisis!");
  }
  if (g.ref >= 100 && g.booking <= 0) {
    g.cards++;
    g.booking = 2.6;
    g.ref = 0;
    beep(2100, 0.5);
    if (g.cards === 1) say("Yellow card · One more and you’re off!", false);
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
  if (g.cards >= 2) end(false);
  else if (g.t >= 90) end(true);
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
  ["Swieqi substitute", 2.55, 4.65, 0, 1, "sit"],
  ["Fourth official", -3.6, 1.3, 4, 3, "idle"],
  ["Swieqi captain", 3.8, 0.25, 0, 1, "idle"],
  ["Opposition coach", 12.35, 1.65, 3, 0, "idle"],
  ["Opposition striker", 8, 0.2, 4, 2, "idle"],
  ["Assistant referee", -12, 0.15, 0, 3, "idle"],
  ["Swieqi keeper", 86.45, 1.2, 0, 1, "idle"],
  ["Club treasurer", 171.45, 2, 2, 0, "idle"],
  ["Opposition keeper", 256.45, 1.3, 4, 2, "idle"],
  ["Referee", 0, -1.6, 0, 3, "idle"],
];
const seats = [-2.55, 0, 1.7];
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
];
function nearby() {
  if (g.sitting) return [0, 1, 2][g.seatIndex];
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
  if (!active) return;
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
      "Quiet end",
      () => take(0),
    );
    for (let [i, label] of [
      [1, "Beside the chairman"],
      [2, "Beside the players"],
      [-1, "Keep standing"],
    ]) {
      let b = document.createElement("button");
      b.textContent = label;
      b.onclick = () => (i < 0 ? resume() : take(i));
      $("panel").append(b);
    }
  } else take(index);
  function take(i) {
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
  if (!active) return;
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
  if (!active || g.booking > 0 || g.chat !== null) return;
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
    g.cause =
      "Dissent towards the " + person[0].toLowerCase() + ". “" + sharp + "”";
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
