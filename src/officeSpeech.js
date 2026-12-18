// Dialogue timing is estimated locally from the written line. There is no
// dependency on the browser's optional speech synthesis or on an audio stream.
const officeShapes = {
  rest: [0, 0, 0],
  closed: [0.018, 0, 0],
  open: [1, 0.25, 0],
  wide: [0.46, 1, 0],
  round: [0.78, -0.91, 1],
  pursed: [0.26, -1, 1],
  teeth: [0.18, 0.58, 0.08],
  dental: [0.32, 0.2, 0.17],
};
function officeLine(text) {
  return Array.from(text.toLowerCase(), (c) =>
    /[mbp]/.test(c)
      ? "closed"
      : /[ah]/.test(c)
        ? "open"
        : /[eiy]/.test(c)
          ? "wide"
          : /o/.test(c)
            ? "round"
            : /[uwq]/.test(c)
              ? "pursed"
              : /[fvsz]/.test(c)
                ? "teeth"
                : /[a-z]/.test(c)
                  ? "dental"
                  : "rest",
  );
}
function officePerformance(beat, talking, phase, cheeky, verbal, options) {
  const line = options.line || [];
  const frame = verbal
    ? (line.length * beat) / Math.max(0.001, talking + beat)
    : 0;
  const index = Math.floor(frame),
    t = frame - index,
    w = t * t * (3 - 2 * t);
  const first = officeShapes[options.shape || line[index]] || officeShapes.rest;
  const last =
    officeShapes[options.shape || line[index + 1]] || officeShapes.rest;
  const mix = (i) => first[i] * (1 - w) + last[i] * w;
  const active = verbal || options.shape;
  const open = options.open ?? (active ? mix(0) : 0);
  const expression =
    options.expression ||
    (phase === 2
      ? cheeky
        ? "angry"
        : "stern"
      : phase === 1
        ? cheeky
          ? "exasperated"
          : "neutral"
        : !verbal
          ? "neutral"
          : beat < 1.6
            ? "angry"
            : Math.sin(beat * 2.7) > 0.24
              ? "exasperated"
              : "stern");
  const [inner, outer, cheek, smile] = {
    neutral: [1.65, 0.35, 1.9, 4.7],
    stern: [-3, 0.6, 0, -1.7],
    angry: [-6.3, 1.9, 1.6, -2.7],
    exasperated: [5.3, 3.6, -1.2, -2.4],
    amused: [1.6, 2.1, 3.9, 6.1],
  }[expression];
  const drive = options.expression ? 1 : 0.86 + 0.14 * Math.sin(beat * 4.2);
  return {
    open,
    spread: active ? mix(1) : 0,
    round: active ? mix(2) : 0,
    inner: inner * drive,
    outer: outer * drive,
    cheek: cheek * drive,
    smile: smile * drive,
    expression,
  };
}
// Rotate the actual lower mouth bones in bind space. Their relative weights
// describe the soft transition from jaw to cheek. Upper teeth remain fixed.
function officeHinge(bones, open) {
  const turn = open * 0.144,
    c = Math.cos(turn),
    s = Math.sin(turn);
  for (let id = 8; id <= 12; id++)
    for (let j = id * 12; j < id * 12 + 12; j += 4) {
      const y = bones[j + 1],
        z = bones[j + 2];
      bones[j + 1] = c * y + s * z;
      bones[j + 2] = c * z - s * y;
      bones[j + 3] +=
        (y - bones[j + 1]) * -0.02537 + (z - bones[j + 2]) * 1.6177;
    }
}
// Precompute muscle influence in the original coordinates once per hearing.
// Repeated vertices at UV cuts get identical offsets.
function presidentMuscles(v) {
  const masks = new Float32Array(v.length);
  for (let j = 0; j < v.length; j += 11) {
    if (v[j + 4] < 1 || v[j + 1] > -0.063) continue;
    const x = Math.abs(v[j]) * 1000,
      z = v[j + 2] * 1000;
    const bell = (a, b, u, h) =>
      Math.exp(-(((x - a) / u) ** 2) - ((z - b) / h) ** 2);
    masks[j] = bell(17, 1707, 17, 11);
    masks[j + 1] = bell(46, 1706, 19, 10);
    masks[j + 2] = bell(46, 1659, 21, 24);
    masks[j + 3] = bell(27, 1615, 13, 16);
    masks[j + 4] = bell(0, 1614, 33, 16);
    masks[j + 5] = bell(32, 1686, 21, 10);
  }
  return masks;
}
