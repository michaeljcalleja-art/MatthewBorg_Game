const fs = require("node:fs"),
  assert = require("node:assert/strict");
const src = [
  "matchKit",
  "officeSet",
  "headField",
  "presidentHead",
  "presidentGroom",
  "presidentOutfit",
  "officeSpeech",
  "officeActors",
]
  .map((p) => fs.readFileSync("src/" + p + ".js", "utf8"))
  .join("\n;\n");
const make = Function(
  "Look",
  src
    .replace("return { ...out, update };", "return { ...out, update,roots };")
    .replace(
      "return { indices, data, animate };",
      "return { indices, data, animate, beard };",
    ) + "\nreturn officeCharacter;",
)({ cfg: { motion: true } });
const buf = fs.readFileSync("dist/cast/officials.bin"),
  n = buf.readUInt32LE(0),
  m = buf.readUInt32LE(4);
const vertices = new Float32Array(buf.buffer, buf.byteOffset + 8, n * 11),
  indices = new Uint16Array(buf.buffer, buf.byteOffset + 8 + 44 * n, m);
const motion = fs.readFileSync("dist/cast/plays.bin");
const rig = {
  polo: { vertices, indices },
  info: JSON.parse(fs.readFileSync("dist/cast/plays.json")),
  motion: Float32Array.from(
    new Int16Array(motion.buffer, motion.byteOffset, motion.length / 2),
    (v) => v / 10000,
  ),
};
const actor = make(rig, true);
const post = actor.indices.slice(m),
  d = actor.data;
const seamIds = [
  2925, 2924, 2922, 2908, 2909, 2912, 2939, 2938, 2937, 2936, 2935, 2599, 2309,
  2303, 2934, 2933, 2931, 2932, 2930, 2929, 2892, 2928, 2927, 2926, 452, 614,
  584, 582, 576, 579, 603, 604, 605, 606, 607, 445, 444, 443, 442, 441, 440,
  405, 404, 414, 416, 453,
];
const ring = Array.from({ length: d.length / 12 }, (_, i) => i).filter(
  (i) => d[12 * i + 8] === 12 && d[12 * i + 7] === 2003 / 2048,
);
assert.equal(ring.length, seamIds.length);
assert(post.every((i) => i < d.length / 12));
for (let f = 0; f < 120; f++) {
  actor.animate(f / 23, f / 23, 0, false, 5);
  for (let i = 0; i < ring.length; i++)
    for (let j = 0; j < 3; j++)
      assert.equal(d[12 * seamIds[i] + j], d[12 * ring[i] + j]);
  assert(d.every(Number.isFinite));
}
console.log(
  "Passed 120 seated frames × 46 exact neck-to-shirt anchors. Both shirt materials, pose data and index buffers finite.",
);
const { beard } = actor;
assert(beard.roots.length > 500);
const norm = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const xyz = (i) => d.slice(12 * i, 12 * i + 3);
actor.animate(0.5, 0, 0, false, 0, { portrait: true, expression: "neutral" });
const base = d.slice();
let distance = 0,
  movement = 0;
for (const expression of [
  "neutral",
  "stern",
  "angry",
  "exasperated",
  "amused",
]) {
  for (const shape of [
    "rest",
    "closed",
    "open",
    "wide",
    "round",
    "pursed",
    "teeth",
    "dental",
  ]) {
    for (const open of [undefined, 1]) {
      actor.animate(0.5, 0, 0, false, 0, {
        portrait: true,
        expression,
        shape,
        open,
      });
      assert(d.every(Number.isFinite));
      for (let i = 0; i < n; i++) {
        if (vertices[i * 11 + 4] < 1) continue;
        movement = Math.max(
          movement,
          norm(xyz(i), base.subarray(12 * i, 12 * i + 3)),
        );
      }
      for (let j = 0; j < beard.roots.length; j++) {
        const [a, b, c, x, y, z] = beard.roots[j],
          p = beard.start + 72 * j;
        const root = (k) => x * d[a + k] + y * d[b + k] + z * d[c + k];
        const delta = (k) => (d[p + k] + d[p + 12 + k]) * 0.5 - root(k);
        distance = Math.max(distance, Math.hypot(delta(0), delta(1), delta(2)));
      }
    }
  }
}
assert(distance < 0.001, "A beard card left its jaw triangle");
assert(movement < 0.022, "Excessive facial stretch");
assert(movement > 0.008, "Jaw did not open");
console.log(
  beard.roots.length,
  "locks x 80 poses, maximum root distance in mm",
  distance * 1000,
  "and facial movement in mm",
  movement * 1000,
);
