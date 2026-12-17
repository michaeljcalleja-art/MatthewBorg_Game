// Touchline camera. Coordinates in metres, with the touchline at z = -1.
function pitch() {
  const canvas = document.createElement("canvas"),
    screen = canvas.getContext("2d", { alpha: false }),
    still = document.createElement("canvas"),
    grounding = still.getContext("2d", { alpha: false });
  let c = screen,
    previousPlate = "",
    loaded = 0;
  // Rebuild static architecture only if the lens, scene or source changes.
  // Scrolling, wind and reactions advance independently of skeletal animation.
  function plate(key, paint) {
    key = key.join("/") + "/" + loaded + "/" + Look.serial;
    if (previousPlate !== key) {
      c = grounding;
      try {
        paint();
        previousPlate = key;
      } finally {
        c = screen;
      }
    }
    c.save();
    c.resetTransform();
    c.drawImage(still, 0, 0);
    c.restore();
  }
  canvas.id = "pitch";
  $("game").prepend(canvas);
  wireView(canvas);
  const load = (src) => {
    let i = new Image();
    i.onload = () => loaded++;
    i.src = src;
    return i;
  };
  const lens = Lens();
  let venueArt, grass, soil;
  let highCamera = false;
  let bench;
  const centenary = stadiumPass();
  function architecture(g, view, opts = {}, cast) {
    const frame = centenary(c, W, H, ratio, g, view, opts);
    if (!frame) return false;
    plate(["centenary", ...frame.id, !!cast, g.chat, g.seatIndex], () => {
      c.drawImage(frame.canvas, 0, 0, W, H);
      if (cast) cast(true, 0, true);
    });
    return true;
  }
  function walkingCamera(x, z) {
    const s = CentenarySpec,
      p = s.pitch;
    const edge = (side % 2 ? p.length : p.width) * 0.5 + 1 + z;
    const u = stadiumAlong(x, side);
    const [X, Z] = [
      [-u, -edge],
      [-edge, u],
      [u, edge],
      [edge, -u],
    ][side];
    const bearing = (side * Math.PI) / 2 + yaw;
    const eye = [
      X - dist * Math.sin(bearing),
      cy,
      Z - dist * Math.cos(bearing),
    ];
    return stadiumCamera(
      eye,
      [X, cy, Z],
      (Math.atan((0.5 * H) / F) * 360) / Math.PI,
      W / H,
      1 - (2 * horizon) / H,
    );
  }
  let tunnel;
  function afterCard() {
    if (tunnel) return;
    tunnel = load("tunnel.webp");
    Hearing.preload();
  }
  let yaw = 0,
    co = 1,
    si = 0,
    dist = 5,
    lastYaw;
  const skies = [];
  let side = 0,
    half = 52;
  let layer, buffer, lastX, lastZ, map, painted;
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
  const container = $("game");
  canvas.style.position = "absolute";
  let pixelRatio;
  function resize() {
    // At kick-off #game is still hidden. The observer below also catches
    // controls shifting the parent, mobile browser chrome and rotation.
    const width = container.clientWidth || innerWidth,
      height = container.clientHeight || innerHeight;
    if (!width || !height) return;
    pixelRatio = devicePixelRatio || 1;
    const density = Math.min(
      pixelRatio,
      Look.q === 0 ? 2 : 3,
      Math.sqrt(8294400 / (width * height)),
    );
    // Dynamic resolution applies to the expensive 3D stadium pass only.
    // The final composite and the actors stay at their native density.
    ratio = Math.min(density, density * Look.ratio);
    if (
      W === width &&
      H === height &&
      canvas.width === Math.round(width * density) &&
      canvas.height === Math.round(height * density)
    )
      return;
    W = width;
    H = height;
    layer = null;
    canvas.width = Math.round(W * density);
    canvas.height = Math.round(H * density);
    previousPlate = "";
    still.width = canvas.width;
    still.height = canvas.height;
    for (const context of [screen, grounding]) {
      context.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
      context.imageSmoothingQuality = "medium";
    }
    F = H * (W < H ? 0.78 : 1.02);
    cy = W < H ? 3.25 : 2.94;
    horizon = H * (W < H ? 0.353 : 0.322);
  }
  resize();
  addEventListener("resize", resize);
  addEventListener("orientationchange", resize);
  new ResizeObserver(resize).observe(container);
  // Off-axis perspective frustum keeps the architecture vertical.
  let seatCamera;
  function depth(x, z) {
    if (seatCamera) {
      const { eye, f } = seatCamera;
      return (x - eye[0]) * f[0] - eye[1] * f[1] + (z - eye[2]) * f[2];
    }
    return dist - ((x - cx) * si + (z - cz + dist) * co);
  }
  function project(x, y, z) {
    if (seatCamera) {
      const { eye, f, right, above, lens } = seatCamera;
      const vector = [x - eye[0], y - eye[1], z - eye[2]];
      const k =
        (H * 0.5) / (lens[1] * Math.max(0.018, OfficeMath.dot(vector, f)));
      return [
        W * 0.5 + OfficeMath.dot(vector, right) * k,
        H * 0.5 - OfficeMath.dot(vector, above) * k,
        k,
      ];
    }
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
  function line(x, z, u, v, w = 0.085, col = painted || "#ffffffdf") {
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
    grass ??= load("leaf.webp");
    soil ??= load("field.webp");
    if (grass.naturalWidth && soil.naturalWidth) {
      if (!map || map.version !== Look.serial) {
        map = Sward(grass, soil, side);
        painted = c.createPattern(map.paint, "repeat");
      }
      if (!layer) {
        layer = document.createElement("canvas");
        layer.width = Math.min([620, 800, 1240, 1710][Look.q], W);
        layer.height = Math.min(
          [340, 450, 660, 900][Look.q],
          Math.ceil(H - horizon),
        );
        ground = layer.getContext("2d");
        buffer = ground.createImageData(layer.width, layer.height);
        lastX = NaN;
      }
      if (
        lastX !== cx ||
        lastZ !== cz ||
        lastYaw !== yaw ||
        map.side !== side
      ) {
        map.draw(buffer, cx, cz, cy, dist, F, W, H, horizon, co, si, side);
        ground.putImageData(buffer, 0, 0);
        lastX = cx;
        lastZ = cz;
        lastYaw = yaw;
      }
      let y = (layer.height * (edge - horizon)) / (H - horizon);
      c.drawImage(
        layer,
        0,
        y,
        layer.width,
        layer.height - y,
        0,
        edge - 1,
        W,
        H - edge + 1,
      );
    }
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
      for (let i = -9.075; i < 9.925; i += 0.65)
        for (let z of [0, 5]) line(i, z, i + 0.38, z, 0.081);
      for (let i = 0; i < 5; i += 0.65)
        for (let x of [-9.075, 9.925]) line(x, i, x, i + 0.38, 0.081);
    }
    if (Look.cfg.detail) {
      for (let z of [5.36, 5.49]) line(-half, z, half, z, 0.065, "#394839");
      for (let x = -half; x < half; x += 0.22)
        if (depth(x, 5.43) > 1.1) {
          const point = project(x, 0, 5.43);
          if (point[0] > -15 && point[0] < W + 15 && point[1] < H + 10)
            line(x, 5.35, x, 5.5, 0.055, "#c5c6b7b9");
        }
      for (let i = -half + 3; i < half; i += 16) {
        circle(i, -0.18, 0.087, "#142619aa");
        circle(i, -0.18, 0.062, "#63783d");
        circle(i, -0.18, 0.029, "#192119");
      }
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
    if (
      center[0] < -center[2] * 5 ||
      center[0] > W + center[2] * 5 ||
      depth(x, z) < -4
    )
      return;
    function pt(u, y, d) {
      return dir ? [x + d * dir, y, z + u] : [x + u, y, z + d];
    }
    let width = Math.max(1.2, center[2] * 0.09);
    let flutter =
      0.16 *
      Math.sin(g.t * 13) *
      Math.max(0, 1 - (g.t - (g.lastGoal ?? -2))) *
      ((dir === 1 && side === 0) || (side === 1 && !dir) ? 1 : 0);
    for (let i = -3.66; i < 3.7; i += Look.q < 2 ? 0.33 : 0.19) {
      let mid = pt(i, 1.13, 1.44 + 0.09 * Math.cos(i * 0.43) + flutter);
      segment(pt(i, 0, 1.6), mid, "#ffffff70", 0.73);
      segment(mid, pt(i, 2.44, 1), "#ffffff70", 0.73);
      segment(pt(i, 2.44, 1), pt(i, 2.44, 0), "#ffffff63", 0.73);
    }
    for (let i = 0; i <= 2.45; i += Look.q < 2 ? 0.31 : 0.16)
      for (let j = 0; j < 8; j++) {
        let a = -3.66 + 0.915 * j;
        const net = (u) =>
          pt(
            u,
            i,
            1.6 -
              i * 0.246 +
              (0.23 + 0.09 * Math.cos(u * 0.43) + flutter) * Math.sin(i * 1.29),
          );
        segment(net(a), net(a + 0.915), "#ffffff63", 0.73);
      }
    for (let s of [-3.66, 3.66]) {
      segment(pt(s, 0, 0), pt(s, 2.44, 0), "#fcfff9", width);
      segment(pt(s, 2.44, 0), pt(s, 2.44, 1), "#fff", width * 0.5);
      segment(pt(s, 0, 1.6), pt(s, 2.44, 1), "#ddd", width * 0.45);
    }
    segment(pt(-3.66, 2.44, 0), pt(3.66, 2.44, 0), "#fff", width);
  }
  function dugout(front, center = 0) {
    for (let i = center ? -3 : -9; i <= (center ? 3 : 10); i++) {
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
    if (id === -1) {
      c.fillStyle = "#0716165a";
      c.beginPath();
      c.ellipse(0.01, 0, 0.155, 0.042, 0, 0, 7);
      c.fill();
    }
    c.translate(0, -lift);
    if (id === -1) {
      let grad = c.createRadialGradient(-0.04, -0.05, 0, 0, 0, 0.11);
      grad.addColorStop(0, "white");
      grad.addColorStop(1, "#888");
      c.fillStyle = grad;
      c.beginPath();
      c.arc(0, 0, 0.11, 0, 7);
      c.fill();
      c.rotate(time * 7);
      c.strokeStyle = "#263352aa";
      c.lineWidth = 0.004;
      c.beginPath();
      c.arc(0, 0, 0.053, 0, 7);
      c.stroke();
      c.fillStyle = "#162239";
      for (let i = 0; i < 5; i++) {
        c.rotate(1.257);
        c.beginPath();
        for (let n = 0; n < 5; n++)
          c.lineTo(
            Math.sin(n * 1.2566) * 0.024,
            0.074 + Math.cos(n * 1.2566) * 0.025,
          );
        c.fill();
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
    seatCamera = null;
    let { t, watch, action } = g;
    if (g.venue) {
      skies[g.venue] ??= load("ground" + g.venue + ".jpg");
      bench ??= load("bench.jpg");
    }
    const sc = g.scene;
    if (g.cards > 0 || sc) afterCard();
    if (sc?.id === "exit" && sc.t >= tunnelStart) {
      throughTunnel(
        c,
        W,
        H,
        sc.t - tunnelStart,
        tunnel,
        (venueArt ??= Arena(load)),
      );
      return;
    }
    if (sc) t += sc.t;
    const seatedHere =
      g.sitting && (g.chat === null || benchCrew.includes(g.chat));
    const orbit = g.view && g.chat === null && !sc;
    yaw = orbit ? g.yaw : 0;
    Look.begin(yaw + (sideAt(g.x)[0] * Math.PI) / 2);
    co = Math.cos(yaw);
    si = Math.sin(yaw);
    let narrow = W < H,
      place = sideAt(g.x),
      x = place[1],
      z = g.z,
      close = (seatedHere && !orbit) || g.chat !== null;
    side = place[0];
    half = place[2];
    // Advance the foot cycle in step with the existing movement speed.
    // Ground-contact samples cover 1.43 m/s walking and 2.94 m/s running.
    phase += dt * speed * (g.route !== null ? 1.87 : 1.54);
    cx = x;
    dist = orbit ? (narrow ? 5.95 : 5.56) : narrow ? 5.6 : 5.16;
    const high =
      (Look.cfg.gantry ||
        (typeof capture !== "undefined" && capture.scene === "gantry")) &&
      !seatedHere &&
      !sc &&
      !orbit &&
      !close;
    if (high !== highCamera) {
      highCamera = high;
      lastX = NaN;
    }
    F = focal(narrow ? 28 : 24, W, H);
    if (!narrow) F = Math.min(F, 1.2 * H);
    cz = z + dist;
    horizon = H * (narrow ? 0.362 : 0.306);
    cy = narrow ? 2.95 : 2.67;
    if (high) {
      dist = narrow ? 23 : 40;
      cz = z + dist;
      F = narrow ? focal(33, W, H) : Math.min(H * 2.02, focal(41, W, H));
      cy = narrow ? 15.2 : 16.1;
      horizon = H * (narrow ? 0.17 : 0.045);
    }
    const tx = x + delta(g.tx, g.x),
      tz = g.tz;
    let surveyed = false;
    if (!seatedHere || orbit) {
      if (orbit && seatedHere && !g.venue) {
        const d = CentenarySpec.dugout,
          a = g.yaw - Math.PI;
        const tilt = ((g.lookPitch || 0) * Math.PI) / 180;
        const seat = g.endSeat
          ? g.awayView
            ? d.seats - 1
            : 0
          : g.awayView
            ? 8
            : stadiumSeat(g);
        const eye = [
          stadiumSeatX(g.awayView ? 0 : 1, seat),
          d.eye,
          d.seatZ + d.eyeForward,
        ];
        const f = [
          -Math.sin(a) * Math.cos(tilt),
          Math.sin(tilt),
          Math.cos(a) * Math.cos(tilt),
        ];
        const view = stadiumCamera(
          eye,
          OfficeMath.add(eye, f),
          g.seatFov,
          W / H,
        );
        surveyed = architecture(g, view, {
          people: true,
          away: !!g.awayView,
          seat,
        });
        if (surveyed) {
          seatCamera = view;
          dist = 0;
          yaw = -a;
          Look.begin(yaw);
        }
      }
      if (!g.venue && !surveyed)
        surveyed = architecture(g, walkingCamera(x, z), {
          cut: high ? 0 : dist - 0.44,
          omit: high ? "perimeterNet" : "",
        });
      if (!surveyed)
        plate(
          [
            "field",
            g.venue,
            side,
            cx,
            cz,
            yaw,
            F,
            cy,
            high,
            close,
            g.goals,
            Math.floor(g.t),
            g.booking > 0,
            sc?.id,
            Math.floor(t * [5, 7, 9, 12][Look.q]),
          ],
          () => {
            let bg = (skies[g.venue] ??= load("ground" + g.venue + ".jpg")),
              edge = horizon + (cy * F) / (cz + 66),
              w = Math.max(W * 1.16, H * 1.78),
              bh = w / 3;
            c.fillStyle = Look.light.sky;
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
                if (Math.abs(shift + i * w) < (w + W) * 0.5) {
                  c.drawImage(bg, -w / 2, 0, w, bh);
                  (venueArt ??= Arena(load)).stand(
                    c,
                    w,
                    bh,
                    g.venue,
                    t,
                    g,
                    i % 2 !== 0,
                  );
                }
                c.restore();
              }
            }
            lens.air(c, W, edge, t);
            if (Look.light.lamps && Look.cfg.extras) {
              const y = edge - bh * (g.venue ? 0.36 : 0.314);
              for (let x of [W * 0.17, W * 0.83]) {
                if (y < 0) continue;
                c.save();
                c.shadowBlur = 14;
                c.shadowColor = "#c6e2ff";
                c.fillStyle = "#e0f5ff";
                for (let col = -4; col <= 4; col++) {
                  c.fillRect(x + col * W * 0.006, y, W * 0.004, H * 0.005);
                  c.fillRect(
                    x + col * W * 0.006,
                    y + H * 0.007,
                    W * 0.004,
                    H * 0.005,
                  );
                }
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
              dugout(orbit, 12.05);
            }
            for (let s of [-1, 1]) {
              let a = half * s;
              segment([a, 0, -1], [a, 1.55, -1], "#fbfbec", 2);
              poly(
                [
                  [a, 1.55, -1],
                  [
                    a + 0.4 + 0.065 * Math.sin(t * 3.6),
                    1.45 + 0.064 * Math.sin(t * 5),
                    -1 - 0.11 * Math.cos(t * 3),
                  ],
                  [a, 1.29, -1],
                ],
                "#ff6a1a",
              );
            }

            if (Look.cfg.extras && side === 0 && !sc && !close) {
              for (let a of [-6.7, -5.75, 4.9, 6.1, 7.4]) {
                if (depth(a, 3.28) < 1.2) continue;
                const [px, py, k] = project(a, 0, 3.28);
                c.save();
                c.translate(px, py);
                c.scale(k, k);
                c.fillStyle = "#15191488";
                c.beginPath();
                c.ellipse(0.05, 0.01, 0.19, 0.037, 0, 0, 7);
                c.fill();
                if (a < 0) {
                  water(c, 0, -0.13, 1, 0.02);
                } else if (a === 4.9) {
                  c.fillStyle = "#161a27";
                  c.fillRect(-0.22, -0.3, 0.55, 0.3);
                  c.fillStyle = "#bc392d";
                  c.fillRect(-0.18, -0.26, 0.46, 0.22);
                  c.fillStyle = "white";
                  c.fillRect(-0.023, -0.225, 0.046, 0.15);
                  c.fillRect(-0.075, -0.17, 0.15, 0.046);
                } else {
                  c.fillStyle = "#f67322";
                  c.beginPath();
                  c.moveTo(-0.1, 0);
                  c.lineTo(-0.018, -0.25);
                  c.lineTo(0.018, -0.25);
                  c.lineTo(0.1, 0);
                  c.fill();
                  c.fillStyle = "#fff1d8";
                  c.fillRect(-0.052, -0.14, 0.104, 0.034);
                }
                c.restore();
              }
            }
          },
        );
      if (!sc && !seatedHere && !close && Math.abs(x - tx) < 20) {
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
        if (seatCamera) {
          xx = (-u * CentenarySpec.pitch.length) / 104;
          zz = (-v * CentenarySpec.pitch.width) / 66;
        } else if (surveyed) {
          xx += cx - stadiumAlong(cx, side);
          xx -=
            (side % 2 ? 0.5 / 33 : 2 / 52) * (xx - cx + stadiumAlong(cx, side));
          zz = -1 + (zz + 1) * (side % 2 ? 100 / 104 : 65 / 66);
        }
        actors.push({
          x: xx,
          z: zz,
          id,
          kit,
          clip:
            id === -1 || i >= 20
              ? "idle"
              : i === 0 &&
                  nextGoal &&
                  nextGoal[0] - t < 2.48 &&
                  nextGoal[0] - t > 1.61
                ? "kick"
                : "run",
          shirt: i >= 20 ? 1 : Math.floor(i / 2) + 2,
          time:
            i === 0 &&
            nextGoal &&
            nextGoal[0] - t < 2.48 &&
            nextGoal[0] - t > 1.61
              ? 2.48 - (nextGoal[0] - t)
              : t + (i % 4) * 0.15,
          angle:
            ((Math.cos(0.39 * t + i * 0.15) > 0 ? 1 : -1) * Math.PI) / 2 +
            (side * Math.PI) / 2,
          lift:
            id === -1
              ? 0.103 +
                0.15 * Math.abs(Math.sin(t * 5)) +
                Math.sin(kick * 2.8) * 1.6
              : 0,
        });
      }
      let bx = 20 * Math.sin(t * 0.39),
        bz = 11 + 14 * Math.sin(t * 0.32);
      const nextGoal = incidents.find((a) => a[0] > t && a[1] > g.goals);
      const shoot = Look.cfg.motion
        ? clamp(
            Math.max(
              g.t - (g.lastGoal ?? -3) < 1 ? 1 - (g.t - g.lastGoal) : 0,
              nextGoal ? 1 - (nextGoal[0] - t) * 0.5 : 0,
            ),
            0,
            1,
          )
        : 0;
      const kick = shoot * shoot * (3 - 2 * shoot);
      match(bx + (53 - bx) * kick, bz + (1.2 - bz) * kick, -1, 0, 0);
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
      if (seatCamera) {
        actors.sort((a, b) => depth(b.x, b.z) - depth(a.x, a.z)).forEach(actor);
        $("marker").hidden = true;
        return;
      }
      if (Look.cfg.extras) {
        for (let j = 0; j < (Look.q > 0 ? 9 : 5); j++) {
          let warming = j === 2 || j === 6;
          actors.push({
            x: (j - 4) * half * 0.194 + (warming ? Math.sin(t * 0.8) * 3 : 0),
            z: half === 52 ? -68 : -106,
            id: [0, 6, 14, 4, 5, 2, 11, 12, 3][j],
            kit: [3, 0, 1, 2, 0, 0, 2, 3, 0][j],
            time: t + j,
            angle: warming ? (Math.cos(t * 0.8) > 0 ? 1.57 : -1.57) : 0,
            clip: warming ? "run" : j % 2 ? "idle" : "scan",
          });
        }
      }
      if (sc) {
        actors.sort((a, b) => a.z - b.z).forEach(actor);
        lens.background(c, W, H, 1.21);
        incidentShot(c, W, H, sc);
        return;
      }
      castList.forEach(([name, u, v, id, kit, clip], i) => {
        if (
          clip === "field" ||
          sideAt(u)[0] !== side ||
          (close &&
            (clip === "sit" ||
              i === g.chat ||
              Math.abs(sideAt(u)[1] - x) < 4)) ||
          (clip === "sit" && z < 2.2 && !orbit)
        )
          return;
        let a = i === 11 ? 1.7 + Math.sin(t * 0.8) * 1.35 : sideAt(u)[1];
        if (i === 11 && Math.abs(a - x) < 0.91) a = x + 0.92;
        actors.push({
          x: a,
          z: v,
          id,
          kit,
          shirt: castList[i][6],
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
      if (!close)
        actors.push({
          x,
          z,
          id: 1,
          clip:
            (seatedHere ? (action ? "sit-" + action : "sit") : action) ||
            (speed > 0.1
              ? g.route !== null || keys.shift
                ? "run"
                : "walk"
              : "idle"),
          time: action ? 2.4 - g.cool + 0.37 : speed > 0.1 ? phase : t,
          angle: seatedHere ? Math.PI : action ? 2.38 : angle,
        });
      actors.sort((a, b) => depth(b.x, b.z) - depth(a.x, a.z)).forEach(actor);
      if (!surveyed && half === 33) goal(0, -1, 0);
      if (!surveyed) {
        let shade = c.createLinearGradient(0, 0, W, H);
        shade.addColorStop(0, "#ffd88020");
        shade.addColorStop(0.54, "#00000000");
        shade.addColorStop(1, "#00172949");
        c.fillStyle = shade;
        c.fillRect(0, 0, W, H);
      }
    }
    function floorUnderSeats() {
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
      const index = stadiumSeat(g),
        row = stadiumBench(index);
      // A reverse angle keeps Nicky to Matt's left and Liam to his right.
      // Guests called over from elsewhere take the adjacent seat for the chat.
      const partner = chatting ? castList[g.chat] : null;
      const side =
        seatedHere && chatting
          ? (g.venue
              ? Math.sign(partner[1] - g.x)
              : Math.sign(row.indexOf(g.chat) - index)) || 1
          : 1;
      const shot = !chatting ? "bench" : seatedHere ? "portrait" : "dialogue";
      let k = Math.min(H * 0.403, W * 0.502),
        // On tall phones keep the feet clear of the controls. Leave enough
        // headroom above the coach for the header on squarer devices.
        base = narrow
          ? Math.min(H * 0.81, Math.max(H * 0.713, H * 0.237 + 1.56 * k))
          : H * 0.843;
      if (chatting) {
        const portraitLimit = seatedHere ? 0.76 : 0.48;
        k = Math.min(
          H * (seatedHere ? (narrow ? 0.378 : 0.49) : narrow ? 0.28 : 0.386),
          W * portraitLimit,
        );
        base =
          H * (seatedHere ? (narrow ? 0.731 : 0.887) : narrow ? 0.659 : 0.865);
      }
      if (chatting && seatedHere) {
        const adjacent = index + side,
          old = row.indexOf(g.chat);
        [row[adjacent], row[old]] = [row[old], row[adjacent]];
      }
      function neighbours(real, clock, outer = false) {
        for (let i of benchCrew) {
          if (chatting && (i === g.chat || !Look.cfg.extras)) continue;
          if (
            !chatting &&
            real &&
            outer !== Math.abs(row.indexOf(i) - index) > 1
          )
            continue;
          let p = castList[i];
          const offset =
            real || chatting
              ? (row.indexOf(i) - index - (chatting ? side * 0.5 : 0)) *
                (real ? CentenarySpec.dugout.seatPitch : 0.85)
              : p[1] - g.x;
          if (Math.abs(offset * k) > W / 2 + 0.41 * k) continue;
          Cast.draw(
            c,
            W / 2 + offset * k,
            base,
            k,
            p[3],
            seatPose(i),
            benchClock(i, clock),
            i === 23
              ? 0.31
              : i === 24
                ? -0.26
                : i % 4 === 2
                  ? -0.24
                  : i % 3 === 0
                    ? 0.22
                    : 0,
            p[4],
            shot,
          );
        }
      }
      if (seatedHere && !g.venue) {
        const d = CentenarySpec.dugout;
        const x =
          stadiumSeatX(1, index) + (chatting ? side * 0.5 * d.seatPitch : 0);
        const radius = portraitDistance(shot),
          y = matchLens.eye;
        // A fixed plate during dialogue lets the conversation camera breathe
        // without rebuilding the entire stadium every animation tick.
        const size = k;
        const foot = base;
        const cam = stadiumCamera(
          [x, y, d.seatZ + radius],
          [x, y, d.seatZ],
          (Math.atan((0.5 * H) / (size * radius)) * 360) / Math.PI,
          W / H,
          1 - (2 * (foot - y * size)) / H,
        );
        // The two immediate neighbours breathe on their own clocks. The
        // outer row shares the cached plate, avoiding a full GL readback
        // for every change in a substitute's seated pose.
        surveyed = architecture(g, cam, {}, neighbours);
      }
      if (seatedHere && !surveyed) {
        skies[g.venue] ??= load("ground" + g.venue + ".jpg");
        bench ??= load("bench.jpg");
        plate(["bench", g.venue, g.x, k, base, chatting], () => {
          floorUnderSeats();
          let width = 6.96 * k,
            height = width / 3;
          let center = W / 2 - (chatting ? side * 0.425 * k : g.x * k);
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
          if (Look.cfg.extras) {
            let l = c.createLinearGradient(0, top, 0, base);
            l.addColorStop(0, "#08204580");
            l.addColorStop(0.25, "#e4f2ff1a");
            l.addColorStop(0.63, "#0613241b");
            l.addColorStop(1, "#02091950");
            c.fillStyle = l;
            c.fillRect(0, top, W, base - top);
            if (!narrow)
              for (let sign of [-1, 1])
                (venueArt ??= Arena(load)).banner(
                  c,
                  sign > 0 ? 2 : 4,
                  W / 2 + sign * W * 0.31 - W * 0.077,
                  base - k * 1.955,
                  W * 0.154,
                  W * 0.013,
                );
            for (let i = 0; i < 6; i++) {
              let a = base - 0.29 * k + i * 0.002 * k;
              c.fillStyle = "#060d1930";
              c.fillRect(0, a, W, 0.112 * k);
            }
          }
          c.fillStyle = "#09142955";
          c.fillRect(0, 0, W, Math.max(0, top));
        });
      }
      if (chatting) {
        if (seatedHere && !surveyed) neighbours(false, t);
        if (!seatedHere) lens.background(c, W, H, 1.14);
        let p = castList[g.chat],
          space =
            side *
            (seatedHere
              ? k * (surveyed ? CentenarySpec.dugout.seatPitch / 2 : 0.425)
              : Math.min(W * 0.219, k * 0.63));
        Cast.draw(
          c,
          W / 2 - space,
          base,
          k,
          1,
          seatedHere
            ? g.answered
              ? "sit-talk"
              : "sit"
            : g.answered
              ? "talk"
              : "idle",
          g.sceneTime,
          seatedHere ? side * 0.98 : 0.93,
          0,
          shot,
        );
        Cast.draw(
          c,
          W / 2 + space,
          base,
          k,
          p[3],
          seatedHere
            ? g.answered
              ? "sit"
              : "sit-talk"
            : g.answered
              ? "idle"
              : "talk",
          g.sceneTime,
          seatedHere ? -side * 0.98 : -0.93,
          p[4],
          shot,
          p[6],
        );
        if (!seatedHere)
          lens.breath(
            c,
            W / 2 + (g.answered ? -1 : 1) * (space - 0.09 * k),
            base - 1.6 * k,
            k,
            g.answered ? 1 : -1,
            g.sceneTime,
          );
      } else {
        neighbours(surveyed, t);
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
          shot,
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
  return (g, dt, speed, angle) => {
    if (Look.adapt(dt * 1000) || (devicePixelRatio || 1) !== pixelRatio)
      resize();
    scene(g, dt, speed, angle);
    if (g.venue) Look.tint(c, W, H, g.t);
    lens.outdoors(
      c,
      W,
      H,
      g.t + (g.scene?.t || 0) + (g.chat === null ? 0 : g.sceneTime),
      (g.sitting &&
        !g.view &&
        (g.chat === null || benchCrew.includes(g.chat))) ||
        (g.scene?.id === "exit" && g.scene.t >= tunnelStart),
    );
  };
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
