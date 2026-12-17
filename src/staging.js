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
function throughTunnel(c, W, H, t, tunnel, art) {
  const u = clamp(t / 4.45, 0, 1);
  const h = Math.max(H, (W * 9) / 16) * (Look.cfg.cinema ? 1 + u * 0.095 : 1),
    w = (h * 16) / 9;
  c.fillStyle = "#0d0f15";
  c.fillRect(0, 0, W, H);
  if (tunnel.naturalWidth)
    c.drawImage(tunnel, (W - w) * 0.5, (H - h) * 0.5, w, h);
  art.tunnel(c, w, h, (W - w) * 0.5, (H - h) * 0.5, u);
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
  if (Look.cfg.extras) {
    c.shadowBlur = 5;
    c.shadowColor = "#ffdca482";
    c.shadowOffsetX = -2;
  }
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
      H * 0.293 * (Look.cfg.cinema ? 1 + 0.042 * clamp(t / 3, 0, 1) : 1),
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
    if (t >= 1.78) {
      let matt = t >= 3.7 && t < 4.96;
      if (Look.cfg.cinema) {
        let near =
            Math.min(H * 0.47, W * 0.68) *
            (1 + 0.025 * Math.sin((t - 1.78) * 1.1)),
          base = W < H ? H * 0.15 + 1.98 * near : H * 1.067;
        let a = matt ? 1 : -1;
        Cast.draw(
          c,
          W * 0.5 - a * near * 0.29,
          base,
          near,
          matt ? 1 : 17,
          "argue",
          t - 1.78,
          0.76 * a,
          0,
          "coach",
        );
        Cast.draw(
          c,
          W * 0.5 + a * near * 0.72,
          base + near * (matt ? 0.79 : 0.55),
          near * 1.28,
          matt ? 17 : 1,
          "idle",
          t,
          -2.43 * a,
          0,
          "coach",
        );
      } else {
        person(1, 0, -0.58, 0.04, 1.19, matt ? "argue" : "glare", t - 1.78);
        person(17, 0, 0.59, -0.03, -1.2, matt ? "idle" : "argue", t - 1.76);
      }
      vignette(c, W, H, 0.62);
      return;
    }
    person(1, 0, -0.64, 0, right, t < 1.5 ? "argue" : "glare", t + 0.65);
    const hand = person(8, 3, 0.6, 0.06, left, "card", t);
    if (t > 0.31) cardInHand(c, hand, k, true);
  } else if (id === "trip") {
    let knocked = t >= 1.39;
    const arrival = ease(1.63, 3.05),
      split = ease(4.16, 5.44);
    const passing = -4.67 + 3.09 * t;
    const runner = knocked ? -0.375 + 0.87 * ease(1.39, 2.23) : passing;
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
      knocked
        ? t > 4.6
          ? Math.max(0.47, 1.42 - (t - 4.6) * 0.78)
          : t - 1.39
        : t,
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
      if (Look.cfg.motion && a > 0) {
        c.fillStyle = "#c5f2ffb3";
        for (let i = 1; i <= 21; i++) {
          const b = (a + i * 0.061) % 0.59,
            dy = y + b * ((i % 6) * 0.43 - 4.905 * b);
          if (dy < 0 || b > a) continue;
          c.beginPath();
          c.arc(
            px + k * (b * ((i % 7) - 4) * 0.55 - 0.05),
            base - k * dy,
            0.006 * k,
            0,
            7,
          );
          c.fill();
        }
      }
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
