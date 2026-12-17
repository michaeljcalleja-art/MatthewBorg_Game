// 36 mm horizontal gate in landscape. Use the long sensor side on phones.
function focal(mm, w, h) {
  return (mm * Math.max(w, h)) / 36;
}
// Framing in metres across a 24 mm gate at each subject plane. These
// distances stay fixed when the phone turns. The sensor crop and the
// subject's placement within the composition may change, never its shape.
const matchLens = {
  focal: 85,
  gate: 24,
  eye: 1.21,
  span: { bench: 1.98, portrait: 1.3, dialogue: 2.08, coach: 1.44 },
};
function portraitDistance(shot) {
  return (matchLens.focal / matchLens.gate) * matchLens.span[shot];
}

// The two rasterisers share these projected vertices. Keep the original
// depths for visibility and compute the lighting normals before projection.
function projectPortrait(points, ox, oy, scale, distance) {
  const centre = oy - scale * matchLens.eye,
    d = scale * distance;
  for (let i = 0; i < points.length; i += 3) {
    const perspective = d / (d - points[i + 2]);
    points[i] = ox + (points[i] - ox) * perspective;
    points[i + 1] = centre + (points[i + 1] - centre) * perspective;
  }
}

function Lens() {
  const scratch = document.createElement("canvas"),
    buffer = scratch.getContext("2d", { alpha: false });
  function background(c, w, h, amount) {
    if (!Look.cfg.focus || !Look.q) return;
    const short = Math.min(w, h),
      scale = Math.min(1, 545 / short) / amount;
    let x = Math.max(8, (w * scale) | 0),
      y = Math.max(8, (h * scale) | 0);
    if (scratch.width !== x || scratch.height !== y) {
      scratch.width = x;
      scratch.height = y;
    }
    buffer.imageSmoothingQuality = "low";
    buffer.drawImage(c.canvas, 0, 0, x, y);
    c.save();
    c.imageSmoothingQuality = "low";
    c.drawImage(scratch, 0, 0, w, h);
    c.restore();
  }
  function air(c, w, edge, t) {
    let top =
      Look.cfg.preset === "night"
        ? "#041126e6"
        : Look.light.wet
          ? "#253850bc"
          : Look.cfg.preset === "cloud"
            ? "#a4b0bfab"
            : "#f8d38b12";
    let mist = c.createLinearGradient(0, 0, 0, edge + 6);
    mist.addColorStop(0, top);
    mist.addColorStop(0.92, Look.light.air + (Look.light.lamps ? "35" : "1d"));
    mist.addColorStop(1, "#dee5ee00");
    c.fillStyle = mist;
    c.fillRect(0, 0, w, edge + 6);
    if (!Look.cfg.weather || Look.light.lamps || !Look.q) return;
    for (let i = 0; i < 5; i++) {
      let x = ((w * 1.4 * i * 0.39 + t * 2) % (w * 1.4)) - 0.2 * w;
      c.save();
      c.translate(x, edge * (0.065 + 0.039 * (i % 3)));
      c.scale(1, 0.13);
      let glow = c.createRadialGradient(0, 0, 0, 0, 0, w * 0.19);
      glow.addColorStop(0, "#fff3dd4b");
      glow.addColorStop(1, "#fff8e700");
      c.fillStyle = glow;
      c.fillRect(-w * 0.19, -w * 0.19, w * 0.38, w * 0.38);
      c.restore();
    }
  }
  function outdoors(c, w, h, t, inside) {
    if (!Look.cfg.weather || inside) return;
    c.save();
    if (Look.light.wet) {
      let n = [68, 135, 228, 354][Look.q];
      c.strokeStyle = "#deefff73";
      c.lineWidth = Math.max(0.7, w / 1900);
      c.beginPath();
      for (let i = 0; i < n; i++) {
        let life = (t * (1.31 + (i % 5) * 0.074) + i * 0.3791) % 1;
        let x = ((i * 0.61803 + 1.3 - life * 0.12) % 1) * w,
          y = life * h;
        c.moveTo(x, y);
        c.lineTo(x - w * 0.0022, y + h * 0.015);
      }
      c.stroke();
      c.strokeStyle = "#e6f7ff60";
      c.beginPath();
      for (let i = 1; i <= n / 5; i++) {
        let u = (t * 3.6 + i * 0.037) % 1,
          x = ((i * 71.233) % 1) * w,
          y = (0.46 + 0.54 * ((i * 0.3513) % 1)) * h;
        c.moveTo(x + u * 6, y);
        c.ellipse(x, y, 6 * u, 2 * u, 0, 0, 6.29);
      }
      c.stroke();
    }
    c.restore();
  }
  function breath(c, x, y, k, dir, t) {
    if (!Look.light.cold || !Look.cfg.weather || !Look.q) return;
    let u = (t * 0.56) % 1;
    let glow = c.createRadialGradient(
      x + dir * k * 0.26 * u,
      y - k * 0.08 * u,
      0,
      x + dir * k * 0.26 * u,
      y - k * 0.08 * u,
      k * (0.08 + 0.17 * u),
    );
    glow.addColorStop(
      0,
      "rgba(237,246,247," + 0.21 * Math.sin(Math.PI * u) + ")",
    );
    glow.addColorStop(1, "#e5ece900");
    c.fillStyle = glow;
    c.fillRect(x - k * 0.54, y - k * 0.4, 1.08 * k, 0.75 * k);
  }
  return { background, air, outdoors, breath };
}
