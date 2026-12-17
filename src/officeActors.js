// Use the same rig, skin weights, UVs and 30 Hz clips as the touchline.
// Attach geometry in head space so the spectacles follow gaze and nods.
function headDetails(president) {
  if (president) return presidentDetails();
  const extra = officeMesh(),
    { pipe, round } = extra;
  const tint = 0x111824,
    r = 0.00273;
  for (let side of [-1, 1]) {
    let last;
    for (let j = 0; j <= 32; j++) {
      const a = (j * Math.PI) / 16;
      const p =
          side *
          (0.036 +
            0.0295 * Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.48),
        y =
          1.685 +
          0.017 * Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** 0.57;
      const point = [p, -0.136 + 0.021 * Math.pow(p / 0.073, 2), y];
      if (last) pipe(last, point, r, r, tint, 7, 6, false);
      last = point;
    }
    pipe(
      [side * 0.066, -0.117, 1.694],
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
    round(side * 0.066, -0.117, 1.694, 0.003, 0.003, 0.003, 0x9b846c, 7, 6);
  }
  pipe([-0.01, -0.137, 1.694], [0.01, -0.137, 1.694], r, r, tint, 7, 8);
  // Fit the bridge to the secretary's brow. Leave the hooks at the ears.
  for (let i = 0; i < extra.data.length; i += 12)
    extra.data[i + 1] +=
      0.0065 *
      Math.max(0, Math.min(1, (-extra.data[i + 1] - 0.02) * 11)) *
      Math.min(1, Math.max(0.22, (extra.data[i + 2] - 1.67) * 50));
  return extra.pack();
}
function officeCharacter(rig, president) {
  const source = president ? rig.polo : fitNeck(rig.matt);
  const { vertices: v } = source,
    tri = source.indices.slice(),
    { motion, info } = rig;
  const details = headDetails(president),
    count = v.length / 11;
  const side = president ? 1 : -1,
    offset = 12 * count;
  let data = new Float32Array(offset);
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
  }
  if (president) fitPresident(bind, v);
  const outfit = president && presidentOutfit(bind, v, data, tri, rig);
  const beard = president && presidentWhiskers(bind, tri);
  const parts = [
    { data, indices: tri },
    details,
    ...(president ? [outfit, beard] : []),
  ];
  const indices = new Uint32Array(
    parts.reduce((n, p) => n + p.indices.length, 0),
  );
  data = new Float32Array(parts.reduce((n, p) => n + p.data.length, 0));
  let baseIndex = 0,
    baseVertex = 0;
  for (const part of parts) {
    part.start = baseVertex;
    data.set(part.data, baseVertex);
    for (const id of part.indices) indices[baseIndex++] = id + baseVertex / 12;
    baseVertex += part.data.length;
  }
  const smoothJoints = jointFilter(v, tri, 12, president);
  const masks = president && presidentMuscles(v);
  function animate(t, beat, phase, cheeky, talking, options = {}) {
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
    const pose = officePerformance(
      beat,
      talking,
      phase,
      cheeky,
      verbal,
      options,
    );
    officeHinge(bones, pose.open);
    // Angle the neck and shoulders towards the other speaker, plus small
    // head tilts and gaze changes independent of the lower body.
    const intensity = verbal ? (president ? 1 : 0.7) : 0.16;
    const lean = president
      ? 0.1 + (phase === 2 ? 0.115 : phase === 0 ? 0.05 : 0)
      : cheeky
        ? 0.02
        : 0.11;
    const az =
      (president && !options.portrait ? -0.149 : 0) +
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
    const width = president ? 1.15 : 1.05;
    const blink =
      gesture *
      Math.max(0, Math.cos((t + (president ? 1.32 : 0)) * 1.876) * 100 - 99);
    const glance = options.portrait
      ? 0
      : -0.0014 + gesture * 0.00043 * Math.sin(Math.floor(t * 2.14) * 5);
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
          ? 0.73 + 0.841 * lift
          : cheeky
            ? 0.78 + 0.98 * lift
            : 0.49 + 0.85 * lift);
    // Use the bind-space elbow attachment stored on each forearm.
    const elbowAt = president
      ? pivot(55, -0.41615, 0.01921, 1.22987)
      : pivot(36, 0.41615, 0.01921, 1.22987);
    const wrist = president
      ? pivot(56, -0.58765, -0.08089, 1.04557)
      : pivot(37, 0.595, -0.074, 1.033);
    const bendWrist = activity * (0.39 - 0.26 * lift);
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
      // Tuck the chin towards the collar and allow the shoulders to settle.
      if (president) z -= 0.033 * saturate((z - 1.1) * 9);
      let bend =
        Math.max(0, z - 0.65) * (lean + gesture * 0.007 * Math.sin(t * 2.55));
      y -= bend;
      z -= bend * 0.107;
      const depth = president ? 1.05 : 1.04;
      const torso = president
        ? saturate((1.23 - z) * 5) * saturate((z - 0.5) * 7)
        : 0;
      x *= 1 + torso * (0.131 + 0.192 * saturate((0.23 - Math.abs(x)) * 17));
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
        palm = 0,
        arm = 0;
      if (bind[j + 4] >= 1 && b < -0.063) {
        const ball = bind[j + 5] === 6 || bind[j + 5] === 7;
        if (president) {
          if (ball) {
            // Shift the iris in the socket instead of distorting the eyeball.
            data[p + 6] = bind[j + 3] - Math.sign(a) * glance * 3.1;
            data[p + 7] = bind[j + 4] - 1 + 0.001 * Math.sin(t * 2.33);
          } else {
            const lips = masks[j + 4];
            d +=
              0.001 *
              (pose.inner * masks[j] +
                pose.outer * masks[j + 1] +
                pose.cheek * masks[j + 2] +
                pose.smile * masks[j + 3]);
            b -=
              0.001 *
              (2.5 * pose.round * lips + pose.cheek * 0.45 * masks[j + 2]);
            a += pose.spread * 0.18 * lips * a;
            if (d > 1.685) d -= 0.00025 * pose.cheek * masks[j + 5];
          }
        }
        if (
          Math.abs(d - 1.687) < 0.014 &&
          Math.abs(Math.abs(a) - 0.034) < 0.023
        ) {
          if (ball) b += blink * 0.005;
          else d += (1.6865 - d) * blink * 0.97;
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
        if (president ? id >= 55 && id < 72 : id >= 36 && id < 53) {
          arm += s;
          if (id !== (president ? 55 : 36)) palm += s;
        }
      }
      if (president && bind[j + 4] < 1 && Y < 0)
        Y -=
          0.032 *
          saturate((Z - 0.68) * 4) *
          saturate((1.16 - Z) * 6) *
          saturate((0.23 - Math.abs(X)) * 16);
      if (palm && bendWrist) {
        const c = Math.cos(bendWrist) - 1,
          s = Math.sin(bendWrist);
        const y = Y - wrist[1],
          z = Z - wrist[2];
        Y += palm * (c * y + s * z);
        Z += palm * (c * z - s * y);
      }
      put(p, X, Y, Z, weight, arm);
      data[p + 3] = data[p + 4] = data[p + 5] = 0;
    }
    smoothJoints(data);
    const axes = [0, 1, 2].map((i) => {
      const x = bones[60 + i],
        y = bones[64 + i],
        z = bones[68 + i],
        u = a2 * x + a1 * y;
      return [
        (a1 * x - a2 * y) * side,
        u * v2 + z * v1,
        (-u * v1 + z * v2) * side,
      ];
    });
    for (let p = 0; p < details.data.length; p += 12) {
      const g = details.data,
        x = g[p],
        y = g[p + 1],
        z = g[p + 2];
      put(
        p + offset,
        bones[60] * x + bones[61] * y + bones[62] * z + bones[63],
        bones[64] * x + bones[65] * y + bones[66] * z + bones[67],
        bones[68] * x + bones[69] * y + bones[70] * z + bones[71],
        1,
        0,
      );
      for (let j = 0; j < 3; j++)
        data[p + offset + 3 + j] =
          axes[0][j] * g[p + 3] + axes[1][j] * g[p + 4] + axes[2][j] * g[p + 5];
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
    if (!president) source.blendNormals(data, 12, 3);
    if (president) {
      outfit.update(data);
      beard.update(data, axes[0]);
      data.set(outfit.data, outfit.start);
      data.set(beard.data, beard.start);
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
  const black = presidentClothMap(rig);
  const blue = new Uint8ClampedArray(rig.matt.tex);
  for (let p = 0; p < blue.length; p += 4)
    if (blue[p] < 80 && blue[p + 1] < 80) {
      blue[p] *= 0.8;
      blue[p + 2] *= 1.36;
    }
  return {
    black,
    blue: from(blue, 1024),
    relief: from(rig.matt.relief,2048),
    face: from(rig.matt.head, Math.sqrt(rig.matt.head.length / 4)),
  };
}
