// Use the same rig, skin weights, UVs and 30 Hz clips as the touchline.
// Attach geometry in head space so the spectacles follow gaze and nods.
function headDetails(president) {
  const extra = officeMesh(),
    { pipe, round } = extra;
  const tint = president ? 0x393230 : 0x111824,
    r = president ? 0.00129 : 0.0034;
  for (let side of [-1, 1]) {
    let last;
    for (let j = 0; j <= 32; j++) {
      const a = (j * Math.PI) / 16;
      const p =
          side *
          (0.039 +
            0.031 * Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.48),
        y =
          1.685 +
          0.016 * Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** 0.57;
      const point = [p, -0.136 + 0.021 * Math.pow(p / 0.073, 2), y];
      if (last) pipe(last, point, r, r, tint, 7, 6, false);
      last = point;
    }
    pipe(
      [side * 0.068, -0.116, 1.694],
      [side * 0.085, -0.064, 1.694],
      r * 1.28,
      r * 1.45,
      tint,
      7,
      7,
    );
    pipe(
      [side * 0.085, -0.064, 1.694],
      [side * 0.082, 0.014, 1.684],
      r * 1.5,
      r * 1.55,
      tint,
      7,
      7,
    );
    round(side * 0.071, -0.116, 1.694, 0.003, 0.003, 0.003, 0x9b846c, 7, 6);
  }
  pipe([-0.01, -0.137, 1.694], [0.01, -0.137, 1.694], r, r, tint, 7, 8);
  if (president) {
    // A fitted, soft-edged beard under the lip. Its lower rim turns back
    // towards the throat so the jaw reads from the side and from below.
    const { vertex, indices } = extra;
    const { unit } = OfficeMath;
    function grid(rows, cols, sample) {
      for (let i = 0; i <= rows; i++)
        for (let j = 0; j <= cols; j++) {
          const [p, n, u, v] = sample(i / rows, j / cols);
          const k = vertex(p, unit(n), 0xffffff, 1, u, v),
            a = k - cols - 1;
          if (i && j) indices.push(a - 1, a, k, a - 1, k, k - 1);
        }
    }
    grid(18, 52, (t, u) => {
      const a = (u - 0.5) * 3.35,
        ca = Math.cos(a),
        sa = Math.sin(a),
        edge = Math.abs(sa);
      const top = 1.594 + 0.068 * edge ** 1.6;
      const bulge = Math.sin(t * Math.PI);
      const bottom = Math.max(0, (t - 0.677) * 3.096);
      const z =
        top -
        (0.083 + 0.003 * ca) * t +
        0.019 * bottom * bottom +
        0.0013 * Math.sin(56 * a);
      const X =
        (0.061 + 0.021 * bulge - 0.026 * bottom ** 2 - 0.016 * edge ** 9) * sa;
      const Y =
        -0.029 -
        ca * (0.094 + 0.027 * bulge - 0.068 * bottom ** 2) +
        0.0011 * Math.sin(41 * a + 7 * t);
      return [
        [X, Y, z],
        [sa, -ca, 0.34 - 1.67 * t],
        0.5 + 0.155 * sa,
        0.475 - 0.053 * edge + 0.143 * t + 0.004 * Math.sin(17 * a + t * 3),
      ];
    });
    // A swept crown with a soft hairline at the temples.
    grid(18, 48, (t, u) => {
      const theta = Math.PI * 2 * u;
      const c = Math.cos(theta),
        s = Math.sin(theta);
      const turn = t * (1.846 - 0.49 * c + 0.096 * Math.sin(3 * theta + 0.85));
      const r = Math.sin(turn);
      const wave =
        r *
        (0.0025 * Math.sin(19 * theta - 2 * turn) +
          0.003 * Math.sin(9 * theta + 7 * turn));
      const z = 1.712 + (0.123 + 0.009 * s * r + wave) * Math.cos(turn);
      const taper = Math.min(1, Math.max(0, (t - 0.64) * 2.8));
      const X =
        s * r * (0.096 + 0.57 * wave - 0.012 * taper * taper) - 0.008 * (1 - r);
      const Y = -0.018 - c * r * (0.108 + 0.72 * wave - 0.029 * taper * taper);
      return [
        [X, Y, z],
        [s * r, -c * r, Math.cos(turn)],
        0.133 + X * 0.873,
        0.181 + 0.69 * Y + 0.011 * r,
      ];
    });
  }
  return extra.pack();
}
function officeCharacter(rig, president) {
  const source = president ? rig.polo : rig.matt;
  const { vertices: v, indices: tri } = source,
    { motion, info } = rig;
  const details = headDetails(president),
    count = v.length / 11;
  const side = president ? 1 : -1,
    offset = 12 * count;
  const data = new Float32Array(offset + details.data.length);
  const indices = new Uint32Array(tri.length + details.indices.length);
  indices.set(tri);
  indices.set(
    details.indices.map((j) => j + count),
    tri.length,
  );
  data.set(details.data, offset);
  const bind = v.slice(),
    stride = info.count * 12,
    bones = new Float32Array(stride);
  const pivot = (id, x, y, z) => {
    let k = 12 * id;
    return [0, 4, 8].map(
      (j) =>
        bones[k + j] * x +
        bones[k + j + 1] * y +
        bones[k + j + 2] * z +
        bones[k + j + 3],
    );
  };
  const saturate = (x) => Math.max(0, Math.min(x, 1));
  // Give the president a deeper jaw, high crown, round cheeks and broader build.
  for (let j = 0, p = 0; j < bind.length; j += 11, p += 12) {
    let a = v[j],
      b = v[j + 1],
      z = v[j + 2],
      head = v[j + 4] >= 1;
    data[p + 6] = v[j + 3];
    data[p + 7] = v[j + 4] - (head ? 1 : 0);
    data[p + 8] = (president ? 1 : 3) + (head ? 0 : 1);
    data[p + 9] = data[p + 10] = data[p + 11] = 1;
    if (president && head) {
      if (z < 1.564) {
        const neck = saturate((1.564 - z) * 21) * saturate((z - 1.465) * 23);
        bind[j] *= 1 - 0.096 * neck;
        bind[j + 1] *= 1 - 0.12 * neck;
      }
      const beard =
        saturate((1.641 - z) * 17.5) *
        saturate((-b - 0.006) * 20) *
        saturate((z - 1.485) * 19);
      bind[j] *= 1 + beard * 0.235 + 0.105 * saturate((1.688 - z) * 31);
      bind[j + 1] -=
        0.014 * beard +
        0.041 *
          saturate((1.585 - z) * 28) *
          saturate((z - 1.487) * 14) *
          saturate((-b - 0.024) * 35);
      bind[j + 2] -= 0.034 * beard;
      const hair = saturate((z - 1.729) * 17);
      bind[j + 2] +=
        hair *
        (0.016 +
          0.004 * Math.sin(a * 45 + 1.4) +
          0.0015 * Math.sin(a * 206 + z * 79));
      bind[j] *= 1 + 0.202 * hair;
      bind[j + 1] -= hair * 0.005;
      // Move the salt-and-pepper edge onto the jaw and fill in the temples.
      let V = data[p + 7],
        U = data[p + 6];
      if (V < 0.73) {
        data[p + 7] +=
          saturate((V - 0.41) * 10) * 0.092 * saturate((0.715 - V) * 6.6) -
          0.044 * saturate((0.249 - V) * 11) * saturate(V * 13);
        data[p + 6] +=
          Math.sign(U - 0.5) *
          saturate(Math.abs(U - 0.5) * 6) *
          saturate((0.28 - V) * 13) *
          0.027;
      }
      if (b < -0.087 && z > 1.58 && z < 1.665)
        data[p + 7] += 0.014 * Math.max(0, 1 - Math.abs(z - 1.612) * 19);
    }
  }
  function animate(t, beat, phase, cheeky, talking) {
    const speaking = president ? phase !== 1 : phase === 1;
    const verbal = speaking && talking > 0,
      gesture = Look.cfg.motion ? 1 : 0;
    const sample = president
      ? "sit"
      : phase === 1 && cheeky
        ? "shrug"
        : "nervous";
    const [base, len] = info.clips[sample];
    const time = (t * 23 + (president ? 0 : 12)) % (len - 1);
    const index = base + stride * Math.floor(time),
      w = time % 1;
    for (let i = 0; i < stride; i++)
      bones[i] = motion[index + i] * (1 - w) + motion[index + stride + i] * w;
    // Angle the neck and shoulders towards the other speaker, plus small
    // head tilts and gaze changes independent of the lower body.
    const intensity = verbal ? (president ? 1 : 0.7) : 0.16;
    const lean = president
      ? 0.1 + (phase === 2 ? 0.115 : phase === 0 ? 0.05 : 0)
      : cheeky
        ? 0.02
        : 0.11;
    const az =
      gesture *
      (0.043 * Math.sin(1.91 * t) + 0.064 * Math.sin(t * 0.63)) *
      intensity;
    const nod =
      (president ? 0.025 : -0.01) -
      lean * 0.76 +
      gesture *
        (0.034 * Math.sin(t * 3.95) + 0.052 * Math.cos(t * 5.44)) *
        intensity;
    const a1 = Math.cos(az),
      a2 = Math.sin(az),
      v1 = Math.cos(nod),
      v2 = Math.sin(nod);
    const head = pivot(5, 0, 0, 1.575);
    const width = president ? 1.255 : 1.05;
    const blink =
      gesture *
      Math.max(0, Math.cos((t + (president ? 1.32 : 0)) * 1.876) * 100 - 99);
    const mouth = verbal
      ? 0.002 + 0.011 * Math.abs(Math.sin(beat * 10.9) * Math.cos(beat * 4.8))
      : 0.0001;
    const lift =
      gesture *
      intensity *
      (0.63 + 0.2 * Math.cos(3.63 * beat) + 0.17 * Math.sin(beat * 5.16)) *
      Math.min(1, beat * 2.5);
    const activity = verbal
      ? gesture * Math.min(1, beat * 3, talking * 2.7)
      : 0;
    const armTurn =
      0.107 +
      activity *
        (president
          ? 0.68 + 1.18 * lift
          : cheeky
            ? 0.78 + 0.98 * lift
            : 0.49 + 0.85 * lift);
    // Use the bind-space elbow attachment stored on each forearm.
    const elbowAt = president
      ? pivot(55, -0.41615, 0.01921, 1.22987)
      : pivot(36, 0.41615, 0.01921, 1.22987);
    const E = Math.cos(armTurn),
      S = Math.sin(armTurn);
    function put(p, x, y, z, headWeight, armWeight) {
      if (armWeight) {
        let dy = y - elbowAt[1],
          dz = z - elbowAt[2];
        y += armWeight * ((E - 1) * dy + S * dz);
        z += armWeight * ((E - 1) * dz - S * dy);
      }
      if (headWeight) {
        let X = x - head[0],
          Y = y - head[1],
          Z = z - head[2];
        x += headWeight * ((a1 - 1) * X - a2 * Y);
        let yy = a2 * X + a1 * Y;
        y += headWeight * (yy * v1 - Z * v2 - Y);
        z += headWeight * (yy * v2 + Z * v1 - Z);
      }
      let bend =
        Math.max(0, z - 0.65) * (lean + gesture * 0.007 * Math.sin(t * 2.55));
      y -= bend;
      z -= bend * 0.107;
      const depth = president ? 1.098 : 1.04;
      const torso = president
        ? saturate((1.25 - z) * 7) * saturate((z - 0.5) * 7)
        : 0;
      x *= 1 + torso * (0.093 + 0.144 * saturate((0.23 - Math.abs(x)) * 17));
      if (president)
        y -=
          torso *
          0.068 *
          saturate((0.224 - Math.abs(x)) * 13) *
          saturate((-y + 0.025) * 9);
      // Draw the forearm back around the table rim when changing between
      // the lap and a raised hand. Keep a small clearance above the desk.
      if (armWeight && z < 0.784) {
        const radius = Math.max(0.01, 0.821 + y * depth);
        const limit = Math.sqrt(Math.max(0, 0.561 ** 2 - (x * width) ** 2));
        if (radius < limit)
          y +=
            (armWeight *
              saturate((0.784 - z) * 45) *
              saturate((z - 0.622) * 17) *
              (limit - radius)) /
            depth;
      }
      data[p] = x * side * width;
      data[p + 1] = z;
      data[p + 2] = side * (-0.821 - y * depth);
    }
    for (let j = 0, p = 0; j < bind.length; j += 11, p += 12) {
      let a = bind[j],
        b = bind[j + 1],
        d = bind[j + 2],
        X = 0,
        Y = 0,
        Z = 0,
        weight = 0,
        arm = 0;
      if (bind[j + 4] >= 1 && b < -0.068) {
        if (
          Math.abs(d - 1.687) < 0.014 &&
          Math.abs(Math.abs(a) - 0.034) < 0.023
        )
          d += (1.6865 - d) * blink * 0.95;
        if (d < 1.619 && d > 1.5 && Math.abs(a) < 0.059) {
          const part =
            saturate((1.62 - d) * 130) *
            saturate((0.057 - Math.abs(a)) * 38) *
            saturate((d - 1.5) * 16);
          d -= mouth * part;
          b += mouth * 0.18 * part;
        }
      }
      for (let i = j + 5; i < j + 11 && bind[i + 1]; i += 2) {
        let id = bind[i],
          k = 12 * id,
          s = bind[i + 1];
        X +=
          (bones[k] * a + bones[k + 1] * b + bones[k + 2] * d + bones[k + 3]) *
          s;
        Y +=
          (bones[k + 4] * a +
            bones[k + 5] * b +
            bones[k + 6] * d +
            bones[k + 7]) *
          s;
        Z +=
          (bones[k + 8] * a +
            bones[k + 9] * b +
            bones[k + 10] * d +
            bones[k + 11]) *
          s;
        if (id >= 5 && id < 34) weight += s;
        if (president ? id >= 55 && id < 72 : id >= 36 && id < 53) arm += s;
      }
      if (president && bind[j + 4] < 1 && Y < 0)
        Y -=
          0.032 *
          saturate((Z - 0.68) * 4) *
          saturate((1.16 - Z) * 6) *
          saturate((0.23 - Math.abs(X)) * 16);
      put(p, X, Y, Z, weight, arm);
      data[p + 3] = data[p + 4] = data[p + 5] = 0;
    }
    for (let p = 0; p < details.data.length; p += 12) {
      const g = details.data,
        k = 60;
      const jawDrop = g[p + 8] === 1 && g[p + 2] < 1.65 ? mouth * 0.73 : 0;
      const pos = pivot(5, g[p], g[p + 1], g[p + 2] - jawDrop);
      put(p + offset, ...pos, 1, 0);
      for (let j = 0; j < 3; j++) {
        let i = k + [0, 8, 4][j];
        data[p + offset + 3 + j] =
          (bones[i] * g[p + 3] +
            bones[i + 1] * g[p + 4] +
            bones[i + 2] * g[p + 5]) *
          [side, 1, -side][j];
      }
    }
    for (let j = 0; j < tri.length; j += 3) {
      let a = tri[j] * 12,
        b = tri[j + 1] * 12,
        c = tri[j + 2] * 12;
      const x = data[b] - data[a],
        y = data[b + 1] - data[a + 1],
        z = data[b + 2] - data[a + 2],
        u = data[c] - data[a],
        v = data[c + 1] - data[a + 1],
        w = data[c + 2] - data[a + 2];
      let dx = y * w - z * v,
        dy = z * u - x * w,
        dz = x * v - y * u;
      for (let p = j; p < j + 3; p++) {
        let q = tri[p] * 12;
        data[q + 3] += dx;
        data[q + 4] += dy;
        data[q + 5] += dz;
      }
    }
    for (let i = 3; i < offset; i += 12) {
      const m =
        1 /
        (Math.sqrt(
          data[i] * data[i] +
            data[i + 1] * data[i + 1] +
            data[i + 2] * data[i + 2],
        ) || 1);
      data[i] *= m;
      data[i + 1] *= m;
      data[i + 2] *= m;
    }
  }
  return { indices, data, animate };
}
function officeClothes(rig) {
  const from = (data, n) => {
    const cv = document.createElement("canvas");
    cv.width = cv.height = n;
    let c = cv.getContext("2d");
    c.putImageData(new ImageData(data, n, n), 0, 0);
    return cv;
  };
  let polo = new Uint8ClampedArray(rig.polo.tex);
  for (let p = 0; p < polo.length; p += 4) {
    let r = polo[p],
      g = polo[p + 1];
    if (r > g * 1.71 && g < 110) {
      let fold = 9 + (r - 70) * 0.29;
      polo[p] = fold;
      polo[p + 1] = fold + 1;
      polo[p + 2] = fold + 4;
    }
  }
  const black = from(polo, 1024),
    c = black.getContext("2d");
  c.fillStyle = "#17191d";
  c.beginPath();
  c.moveTo(450, 510);
  c.lineTo(477, 495);
  c.lineTo(512, 556);
  c.lineTo(548, 495);
  c.lineTo(577, 510);
  c.lineTo(553, 554);
  c.lineTo(520, 544);
  c.lineTo(519, 600);
  c.lineTo(505, 600);
  c.lineTo(505, 544);
  c.lineTo(470, 554);
  c.fill();
  c.strokeStyle = "#3e4043";
  c.lineWidth = 1.5;
  c.stroke();
  for (let k = 0; k < 2; k++) {
    c.fillStyle = "#414045";
    c.beginPath();
    c.arc(512, 555 + k * 25, 3, 0, 7);
    c.fill();
  }
  c.fillStyle = "#efe9d9";
  c.beginPath();
  c.moveTo(551, 575);
  c.lineTo(579, 575);
  c.quadraticCurveTo(579, 605, 565, 612);
  c.quadraticCurveTo(551, 606, 551, 575);
  c.fill();
  c.strokeStyle = "#ff8330";
  c.stroke();
  c.fillStyle = "#0e2337";
  c.font = "bold 6px Arial";
  c.fillText("SWIEQI", 553, 584);
  c.fillText("UNITED", 554, 591);
  const blue = new Uint8ClampedArray(rig.matt.tex);
  for (let p = 0; p < blue.length; p += 4)
    if (blue[p] < 80 && blue[p + 1] < 80) {
      blue[p] *= 0.8;
      blue[p + 2] *= 1.36;
    }
  return {
    black,
    blue: from(blue, 1024),
    face: from(rig.matt.head, Math.sqrt(rig.matt.head.length / 4)),
  };
}
