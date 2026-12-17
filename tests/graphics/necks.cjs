// Test the kit adapters against all 18 loaded heads. Duplicate vertices at
// UV cuts count as one position. Collinear extra points must land on the
// opposite ring even when the head and shirt have different edge counts.
const fs = require("node:fs"),
  assert = require("node:assert/strict");
const fit = Function(
  fs.readFileSync("src/matchKit.js", "utf8") + "; return fitNeck",
)();
const point = (v, i) => Array.from(v.subarray(11 * i, 11 * i + 3));
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const sub = (a, b) => a.map((x, i) => x - b[i]);
function normal(v, a, b, c) {
  const x = point(v, a),
    p = sub(point(v, b), x),
    q = sub(point(v, c), x);
  return [
    p[1] * q[2] - p[2] * q[1],
    p[2] * q[0] - p[0] * q[2],
    p[0] * q[1] - p[1] * q[0],
  ];
}
let count = 0,
  edges = 0;
function check(vertices, indices, suit) {
  const source = vertices.slice();
  const { vertices: v, blendNormals } = fit({ vertices, indices });
  assert.deepEqual(vertices, source);
  if (suit) {
    const prepare = Function(
      ["matchKit", "headField", "mainHead", "mainSuit"]
        .map((n) => fs.readFileSync("src/" + n + ".js", "utf8"))
        .join("\n") + ";return rig=>fitMainSuit(fitNeck(fitMainHead(rig)))",
    )();
    const fitted = prepare({ vertices: source, indices }).vertices;
    checkNeckMotion(source, indices, fitted);
    // The compressed m021 throat used to fold back on itself above the tie
    // even with the two rim loops coincident. Follow its central meridian.
    const throat = [
      2730, 2731, 2733, 2734, 2747, 2744, 2716, 2717, 2762, 2779, 2780, 3448,
      3443,
    ];
    for (let i = 1; i < throat.length; i++) {
      const j = throat[i] * 11;
      assert(v[j + 2] > v[throat[i - 1] * 11 + 2] + 0.0005, "Folded throat");
      assert(v[j + 1] < -0.046, "Hollow throat");
      const weights = [v[j + 6], v[j + 8], v[j + 10]];
      assert(
        weights.every((w) => w >= 0),
        "Negative neck weight",
      );
      assert(Math.abs(weights.reduce((a, b) => a + b) - 1) < 1e-6);
    }
    // At the nape, the folded white collar sits above the shared seam.
    // These are paired skin and inner shirt landmarks on the m021 suit.
    for (const [skin, shirt] of [
      [2838, 535],
      [2848, 537],
      [2849, 539],
    ]) {
      const radius = (i) => Math.hypot(v[11 * i], v[11 * i + 1]);
      assert(radius(skin) + 0.002 < radius(shirt), "Nape pierces the collar");
    }
  }
  const seams = [new Map(), new Map()];
  for (let i = 0; i < indices.length; i += 3) {
    const tri = indices.subarray(i, i + 3);
    assert(
      dot(normal(v, ...tri), normal(vertices, ...tri)) >= 0,
      "folded triangle",
    );
    for (let j = 0; j < 3; j++) {
      const a = tri[j],
        b = tri[(j + 1) % 3];
      const p = point(vertices, a),
        q = point(vertices, b);
      if (
        [p, q].some(([x, , z]) => Math.abs(x) > 0.115 || z < 1.39 || z > 1.59)
      )
        continue;
      const side = seams[+(vertices[11 * a + 4] >= 1)];
      const key = [p.join(), q.join()].sort().join("/");
      if (!side.delete(key)) side.set(key, [a, b]);
    }
  }
  for (const s of [0, 1]) {
    const ring = seams[s];
    assert(ring.size >= 20 && ring.size <= 28);
    edges += ring.size;
    for (const [a] of ring.values()) {
      const p = point(v, a);
      let best = Infinity;
      for (const [b, c] of seams[1 - s].values()) {
        const x = point(v, b),
          d = sub(point(v, c), x),
          delta = sub(p, x);
        const t = Math.max(0, Math.min(1, dot(d, delta) / dot(d, d)));
        best = Math.min(
          best,
          Math.hypot(
            ...sub(
              delta,
              d.map((a) => a * t),
            ),
          ),
        );
      }
      assert(best < 0.000001, "open seam");
    }
  }
  const normals = new Float32Array((v.length / 11) * 3).fill(1);
  blendNormals(normals);
  assert(normals.every(Number.isFinite));
  count++;
}
for (const [file, n] of [
  ["squad", 16],
  ["officials", 2],
]) {
  const bytes = fs.readFileSync("dist/cast/" + file + ".bin");
  for (let i = 0, o = bytes.byteOffset; i < n; i++) {
    const [a, b] = new Uint32Array(bytes.buffer, o, 2);
    check(
      new Float32Array(bytes.buffer, o + 8, a * 11),
      new Uint16Array(bytes.buffer, o + 8 + a * 44, b),
      file === "squad" && i === 1,
    );
    o = (o + 8 + a * 44 + b * 2 + 3) & ~3;
  }
}
console.log(
  count,
  "rigs,",
  edges,
  "neck and shirt edges aligned. No inverted bind triangles.",
);
// Test the actual throat triangles, just above the shirt rim. A seam can
// stay closed even if an adjacent triangle turns through the skin. Compare
// its deformed normal with the bind normal rotated by the mean joint blend.
function checkNeckMotion(vertices, indices, fitted) {
  const local = new Map(),
    faces = [];
  for (let i = 0; i < indices.length; i += 3) {
    const tri = [...indices.subarray(i, i + 3)];
    if (
      vertices[tri[0] * 11 + 4] < 1 ||
      tri.every((p) => vertices[p * 11 + 2] >= 1.55)
    )
      continue;
    for (const p of tri) if (!local.has(p)) local.set(p, local.size);
    faces.push({
      ids: tri.map((p) => local.get(p)),
      n: normal(fitted, ...tri),
    });
  }
  assert(faces.length > 200);
  const posed = new Float64Array(11 * local.size),
    transforms = new Float64Array(12 * local.size);
  function checkFrame(m, label) {
    for (const [p, i] of local) {
      const j = 11 * p,
        t = 12 * i;
      for (let k = 0; k < 12; k++) {
        let v = 0;
        for (let l = j + 5; l < j + 11; l += 2)
          v += m[fitted[l] * 12 + k] * fitted[l + 1];
        transforms[t + k] = v;
      }
      for (let k = 0; k < 3; k++) {
        const a = t + 4 * k;
        posed[11 * i + k] =
          transforms[a] * fitted[j] +
          transforms[a + 1] * fitted[j + 1] +
          transforms[a + 2] * fitted[j + 2] +
          transforms[a + 3];
      }
    }
    for (const { ids, n } of faces) {
      const surface = normal(posed, ...ids);
      let alignment = 0;
      for (const i of ids)
        for (let k = 0; k < 3; k++) {
          const a = 12 * i + 4 * k;
          alignment +=
            surface[k] *
            (transforms[a] * n[0] +
              transforms[a + 1] * n[1] +
              transforms[a + 2] * n[2]);
        }
      assert(alignment > 0, "Inverted throat in " + label);
    }
  }
  const bytes = fs.readFileSync("dist/cast/plays.bin");
  const { count, clips } = JSON.parse(
    fs.readFileSync("dist/cast/plays.json", "utf8"),
  );
  for (const [clip, [offset, frames]] of Object.entries(clips)) {
    for (let i = 0; i < frames; i++) {
      const m = new Int16Array(
        bytes.buffer,
        bytes.byteOffset + 2 * (offset + i * count * 12),
        count * 12,
      );
      // A common positive matrix scale does not change alignment sign.
      checkFrame(m, clip + " " + i);
    }
  }
  // Stress the bind pose with synthetic rotations about the base of the
  // skull. The spine remains still and the neck takes 45% of head rotation.
  for (const yaw of [-65, -45, 0, 45, 65])
    for (const pitch of [-30, 0, 30]) {
      const m = new Float64Array(12 * count),
        pivot = [0, -0.008, 1.587];
      for (let i = 0; i < count; i++) {
        const f = (Math.PI / 180) * (i === 4 ? 0.45 : i === 5 ? 1 : 0);
        const c = Math.cos(f * yaw),
          s = Math.sin(f * yaw),
          p = Math.cos(f * pitch),
          q = Math.sin(f * pitch);
        const rows = [
          [c, -s * p, s * q],
          [s, c * p, -c * q],
          [0, q, p],
        ];
        rows.forEach((row, k) =>
          m.set([...row, pivot[k] - dot(row, pivot)], i * 12 + k * 4),
        );
      }
      checkFrame(m, yaw + "/" + pitch);
    }
}
