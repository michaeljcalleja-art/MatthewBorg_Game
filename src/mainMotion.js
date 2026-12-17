// Named face controls in millimetres. The last two columns set the relaxed
// gape and upper lip lift. Speech replaces the gape while retaining the mood.
const mainMoods = {
  warm: [1.1, 0.3, 4.4, 3.4, 0.246, 4.48],
  neutral: [0, 0, 0.45, 0.8, 0, 0.2],
  protest: [-3.9, 2.8, 1, -2.6, 0.34, 1.65],
  shout: [-5.7, 1.4, 2.4, -2.4, 0.94, 2.7],
  sheepish: [4.6, -1.8, -0.3, -0.9, 0.015, 0],
  amused: [2.4, 2, 4.65, 8.3, 0.35, 4.1],
};

function mainPerformance(t, clip, options = {}) {
  const expression =
    options.expression ||
    (options.portrait
      ? "warm"
      : /rant|kick|push|tumble/.test(clip)
        ? "shout"
        : /argue|glare|trip|bottle/.test(clip)
          ? "protest"
          : /exit|nervous|shrug/.test(clip)
            ? "sheepish"
            : /clap/.test(clip)
              ? "amused"
              : /run|walk|listen/.test(clip)
                ? "neutral"
                : "warm");
  const [inner, outer, cheek, smile, rest, lift] = mainMoods[expression];
  const { beat = 0, talking = 0, portrait = false, target = 0 } = options;
  // Share the President's letter timing and interpolation between shapes.
  const verbal = !!options.line?.length && talking > 0;
  const speech = officePerformance(beat, talking, 1, false, verbal, {
    ...options,
    expression: "neutral",
  });
  const speaking = verbal || !!options.shape;
  const moving = !portrait && options.motion !== false;
  const blink = moving
    ? Math.max(0, 1 - Math.abs(((t + 0.74) % 3.17) - 1.585) * 9.5)
    : 0;
  const drive = moving ? 0.935 + 0.065 * Math.cos(4.4 * t) : 1;
  const animate = speaking ? speech.open : rest * drive;
  return {
    clip,
    expression,
    t,
    open: options.open ?? animate,
    spread: speech.spread,
    round: speech.round,
    inner: inner * drive,
    outer: outer * drive,
    cheek: cheek * drive,
    smile: smile * drive * (1 - 0.79 * speech.round),
    lift: lift * (speaking ? Math.min(1, 1.8 * speech.open) : 1),
    blink: options.blink ?? blink,
    gaze:
      Math.max(-1, Math.min(1, target)) * 1.47 +
      (moving ? 0.46 * Math.sin(Math.floor(t * 2.35) * 5.31) : 0),
    lookDown: expression === "sheepish" ? 1.12 : 0,
    moving,
  };
}

// Read the existing dialogue clock without starting or changing speech. The
// text never enters the sprite cache. Quantised lips share the cached frame.
function mainMatchPose(clip, frame, angle, game) {
  let words = "",
    beat = 0,
    duration = 0;
  const sc = game?.scene;
  if (sc) {
    if (sc.id === "exit" && sc.cue === 4) {
      words = dressingDown()[1];
      beat = sc.t - 3.7;
      duration = 1.26;
    } else if (sc.id !== "exit" && sc.cue === 1) {
      words = pranks[sc.id].quip;
      beat =
        sc.t - (sc.id === "trip" ? 1.42 : sc.id === "lecture" ? 1.12 : 0.48);
      duration = 2.17;
    }
  } else if (game?.answered && game.chat != null) {
    words = $("line").textContent;
    beat = game.sceneTime;
    duration = Math.max(2.2, words.split(" ").length / 2.8);
  } else if (game?.cool > 0 && game.action && game.until > game.t) {
    words = $("line").textContent;
    beat = 2.4 - game.cool;
    duration = 2.4;
  }
  const talks = words && beat >= 0 && beat < duration;
  const pose = mainPerformance(frame / 30, clip, {
    line: talks ? officeLine(words) : undefined,
    target:
      game?.chat != null
        ? Math.sign(angle) * 0.86
        : sc
          ? Math.sign(angle) * 0.56
          : 0,
    beat,
    talking: duration - beat,
    motion: Look.cfg.motion,
  });
  pose.key = talks
    ? [pose.open, pose.spread, pose.round]
        .map((x) => Math.round(x * 5))
        .join(",")
    : "";
  return pose;
}

// The m021 mesh already has two separate curved tooth rows, gums, tongue,
// lips, eyeballs and eyelids. Work in bind coordinates, before skinning. The
// same displacement is applied on both copies of a duplicated UV boundary.
// Never include the added hair and spectacles in the eyelid calculation.
function mainMotion(v) {
  const skin = [],
    eyes = [],
    tongue = [],
    enamel = [];
  const out = v.slice();
  const limit = Math.min(4485 * 11, v.length);
  const clamp01 = (x) => Math.min(1, Math.max(0, x));
  for (let j = 0; j < limit; j += 11) {
    if (v[j + 4] < 1 || v[j + 3] < 0 || v[j + 1] > -0.063) continue;
    const bone = v[j + 5];
    if (bone === 6 || bone === 7) {
      eyes.push(j);
      continue;
    }
    const x = Math.abs(v[j]) * 1000,
      z = v[j + 2] * 1000;
    if (bone === 10) {
      tongue.push([j, clamp01((-v[j + 1] - 0.098) * 50)]);
      continue;
    }
    const u = v[j + 3],
      w = v[j + 4] - 1;
    if (u < 0.2 && w > 0.6 && (bone === 5 || bone === 8)) {
      // Preserve the occlusal plane and round the front of the incisors.
      const upper = bone === 5;
      const tip = clamp01((upper ? 1623 - z : z - 1604) * 0.11);
      const front = clamp01((-v[j + 1] - 0.107) * 90);
      if (front && tip) enamel.push([j, front * tip, upper]);
      continue;
    }
    const bell = (a, b, width, height) =>
      Math.exp(-(((x - a) / width) ** 2) - ((z - b) / height) ** 2);
    const eye =
      clamp01((24 - Math.abs(x - 32)) * 0.19) *
      clamp01((14 - Math.abs(z - 1685)) * 0.17);
    const lip = bell(0, 1614, 33, 16);
    const upperLip =
      bone === 15 || bone === 20 || bone === 21 || (z > 1615 && z < 1633);
    skin.push([
      j,
      bell(17, 1708, 16, 10),
      bell(48, 1707, 18, 11),
      bell(47, 1657, 25, 24),
      bell(29, 1615, 15, 16),
      lip,
      upperLip ? bell(0, 1616, 23, 10) : 0,
      eye,
      (1685.2 - z) * eye,
    ]);
  }
  return (bones, start, pose) => {
    const sample = bones.subarray(start, start + 960);
    officeHinge(sample, pose.open);
    mainPosture(sample, pose);
    const {
      inner,
      outer,
      cheek,
      smile,
      lift,
      spread,
      round,
      blink,
      gaze,
      lookDown,
    } = pose;
    for (const [
      j,
      inside,
      outside,
      blush,
      corner,
      lip,
      upper,
      eye,
      close,
    ] of skin) {
      const curve = smile * corner;
      out[j] =
        v[j] +
        (0.21 * spread * Math.max(lip, 0.83 * corner) * v[j] +
          Math.sign(v[j]) * 0.00044 * curve);
      out[j + 1] =
        v[j + 1] +
        (0.35 * curve -
          3.6 * round * lip -
          0.43 * cheek * blush -
          0.7 * blink * eye) *
          0.001;
      out[j + 2] =
        v[j + 2] +
        0.001 *
          (inner * inside +
            outer * outside +
            cheek * blush +
            curve +
            lift * upper +
            close *
              (blink + (-0.079 + 0.014 * Math.max(0, cheek)) * (1 - blink)));
    }
    for (const j of eyes) {
      out[j] = v[j] + gaze * 0.001;
      out[j + 1] = v[j + 1] + blink * 0.005;
      out[j + 2] = v[j + 2] - lookDown * 0.001;
    }
    for (const [j, w] of tongue) {
      out[j + 1] = v[j + 1] - 0.0022 * w * pose.open * (1 - round);
      out[j + 2] = v[j + 2] + 0.0035 * w * pose.open;
    }
    for (const [j, w, upper] of enamel) {
      out[j + 1] = v[j + 1] - 0.0009 * w;
      out[j + 2] = v[j + 2] + (upper ? -0.00072 : 0.00048) * w;
    }
    return out;
  };
}

// Relax the knuckles instead of scaling a hand toward the thigh. The
// finger axes are mirrored in the rig. Rotate each chain about its own
// proximal and middle joints using local transforms, never stretching it.
function mainPosture(bones, pose) {
  const seat = /^(sit|sit-talk|scan|nervous|relaxed|shrug)$/.test(pose.clip);
  if (!seat && pose.clip !== "idle") return;
  const phase = pose.moving ? Math.sin(pose.t * Math.PI * 0.5) : 0;
  if (seat) {
    // One wrist rests higher, the opposite shoulder settles towards it.
    // The leg chains and pelvis are unchanged, including in bench chats.
    for (let b = 1; b < 72; b++) {
      const weight = b === 1 ? 0.26 : b === 2 ? 0.62 : 1;
      bones[12 * b + 3] += 0.0058 * phase * weight;
      bones[12 * b + 11] += 0.0027 * phase * weight;
      if (b >= 34) {
        const left = b >= 53,
          limb = b - (left ? 53 : 34);
        const rise = left ? 0.009 + 0.003 * phase : 0.003 - 0.002 * phase;
        bones[12 * b + 11] += rise * Math.min(1, limb / 3);
        if (limb >= 2) bones[12 * b + 7] += left ? -0.007 : 0.004;
      }
    }
  }
  for (const s of [-1, 1]) {
    const base = s > 0 ? 41 : 60;
    const relax = seat ? (s > 0 ? 0.95 : 0.76) : 0.37;
    for (let finger = 0; finger < 4; finger++) {
      const digit = base + 3 * finger;
      const amount = (0.101 + 0.028 * finger) * relax * (1 + 0.1 * phase * s);
      for (let joint = 0; joint < 2; joint++) {
        const a = s * amount * (joint === 0 ? 0.81 : 1.26),
          c = Math.cos(a),
          r = Math.sin(a);
        const x = s * ([0.625, 0.633, 0.632, 0.624][finger] + joint * 0.017);
        const z = [0.986, 0.978, 0.978, 0.974][finger] - joint * 0.036;
        for (let id = digit + joint; id < digit + 3; id++) {
          for (let k = 12 * id; k < 12 * id + 12; k += 4) {
            const u = bones[k],
              w = bones[k + 2];
            bones[k] = u * c - w * r;
            bones[k + 2] = w * c + u * r;
            bones[k + 3] += (u - bones[k]) * x + (w - bones[k + 2]) * z;
          }
        }
      }
    }
  }
}
