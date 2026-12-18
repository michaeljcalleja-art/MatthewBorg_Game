function shortSleeves(tex) {
  let polo = new Uint8ClampedArray(tex);
  // The original shirt has one rolled sleeve and one long sleeve.
  // Project the bare arm swatch onto both forearms at the same cuff line.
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
        const u = Math.max(42, Math.min(236, left ? x : 1024 - x));
        const v = 746 + Math.round(0.337 * (y - 640));
        const src = (v * 1024 + u) * 4;
        for (let i = 0; i < 3; i++)
          polo[p + i] =
            tex[src + i] * (0.87 + Math.min(1, (y - 639) / 18) * 0.13);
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
function officialKit(tex, coach) {
  const n = 1024,
    canvas = document.createElement("canvas");
  canvas.width = canvas.height = n;
  const c = canvas.getContext("2d", { willReadFrequently: true });
  const buf = new ImageData(shortSleeves(tex), n),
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
        a[i] *= coach ? 0.976 : 0.94;
        a[i + 1] *= coach ? 0.85 : 0.78;
        a[i + 2] *= coach ? 0.79 : 0.69;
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

// Attach the same solid rims used in the office to the animated head bone.
// A reserved negative U identifies the frames for the close-range shader.
function fitSpectacles(matt, bone) {
  const detail = headDetails(false),
    n = matt.vertices.length / 11;
  const vertices = new Float32Array(
    matt.vertices.length + (11 * detail.data.length) / 12,
  );
  vertices.set(matt.vertices);
  const indices = new Uint16Array(matt.indices.length + detail.indices.length);
  indices.set(matt.indices);
  indices.set(
    detail.indices.map((i) => n + i),
    matt.indices.length,
  );
  for (
    let i = 0, p = matt.vertices.length;
    i < detail.data.length;
    i += 12, p += 11
  ) {
    vertices.set(
      [
        detail.data[i],
        detail.data[i + 1],
        detail.data[i + 2],
        -1,
        0.5,
        bone,
        1,
      ],
      p,
    );
  }
  return { ...matt, vertices, indices };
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
