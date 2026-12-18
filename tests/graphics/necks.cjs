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
    // At the nape, the folded white collar sits above the shared seam.
    // These are paired skin and inner shirt landmarks on the m021 suit.
    for (const [skin, shirt] of [[2838, 535], [2848, 537], [2849, 539]]) {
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
