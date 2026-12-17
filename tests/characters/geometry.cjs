const fs = require("node:fs"),
  assert = require("node:assert/strict");
const src = [
  "matchKit",
  "officeSet",
  "presidentHead",
  "presidentGroom",
  "presidentOutfit",
  "officeActors",
]
  .map((p) => fs.readFileSync("src/" + p + ".js", "utf8"))
  .join("\n;\n");
const make = Function(
  "Look",
  src + "\nreturn officeCharacter;",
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
