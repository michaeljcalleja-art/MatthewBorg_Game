// Geometry probes for the actual m021 face and the original motion bank.
// Run from the repository root after building the likeness branch.
const fs = require("node:fs"),
  assert = require("node:assert/strict");
const src = [
  "matchKit",
  "headField",
  "mainHead",
  "mainSuit",
  "mainHair",
  "officeSpeech",
  "mainMotion",
]
  .map((n) => fs.readFileSync("src/" + n + ".js", "utf8"))
  .join("\n;\n");
const { prepare, mainPerformance, mainMotion, moods, shapes } = Function(
  src +
    `
return {prepare:rig=>addMainHair(fitMainSuit(fitNeck(fitMainHead(rig))),5),mainPerformance,mainMotion,moods:Object.keys(mainMoods),shapes:Object.keys(officeShapes)};
`,
)();
const bytes = fs.readFileSync("dist/cast/squad.bin");
const o = (8 + bytes.readUInt32LE(0) * 44 + bytes.readUInt32LE(4) * 2 + 3) & ~3;
const count = bytes.readUInt32LE(o);
const original = new Float32Array(
  bytes.buffer,
  bytes.byteOffset + o + 8,
  count * 11,
);
const { vertices: v } = prepare({
  vertices: original,
  indices: new Uint16Array(
    bytes.buffer,
    bytes.byteOffset + o + 8 + 44 * count,
    bytes.readUInt32LE(o + 4),
  ),
});
const info = JSON.parse(fs.readFileSync("dist/cast/plays.json"));
const clips = fs.readFileSync("dist/cast/plays.bin");
const raw = Float32Array.from(
  new Int16Array(clips.buffer, clips.byteOffset, clips.byteLength / 2),
  (x) => x / 10000,
);
const make = mainMotion(v),
  matches = new Map(),
  seams = [];
for (let j = 0; j < count * 11; j += 11) {
  if (original[j + 4] < 1) continue;
  const key = original.slice(j, j + 3).join();
  if (matches.has(key)) seams.push([matches.get(key), j]);
  else matches.set(key, j);
}
assert(seams.length > 100);
let tested = 0,
  frames = 0;
const bind = v.slice();
for (const expression of moods)
  for (const shape of shapes)
    for (const open of [undefined, 1]) {
      const start = info.clips.sit[0];
      const bones = raw.slice(start, start + 960);
      const out = make(
        bones,
        0,
        mainPerformance(0, "sit", { portrait: true, expression, shape, open }),
      );
      assert(out.every(Number.isFinite));
      for (const [a, b] of seams)
        for (let k = 0; k < 3; k++)
          assert.equal(
            out[a + k],
            out[b + k],
            "UV split moved at vertices " + [a / 11, b / 11],
          );
      assert.deepEqual(
        out.subarray(count * 11),
        v.subarray(count * 11),
        "expression deformed additional geometry",
      );
      tested++;
    }
assert.deepEqual(bind, v, "face animation accumulated into bind mesh");
for (const [clip, [base, length]] of Object.entries(info.clips)) {
  for (let frame = 0; frame < length; frame++) {
    const offset = base + frame * 960;
    const source = raw.subarray(offset, offset + 960);
    const bones = source.slice();
    const out = make(bones, 0, mainPerformance(frame / 30, clip));
    assert(bones.every(Number.isFinite));
    assert.deepEqual(bones.subarray(0, 12), source.subarray(0, 12));
    assert.deepEqual(bones.subarray(72 * 12), source.subarray(72 * 12));
    // Finger phalanges may turn, never scale the animated joint transforms.
    for (let i = 37 * 12; i < 72 * 12; i += 4) {
      const norm = (b) => Math.hypot(b[i], b[i + 1], b[i + 2]);
      assert(
        Math.abs(norm(bones) - norm(source)) < 1e-6,
        "hand matrix changed scale",
      );
    }
    for (const i of [3620, 3740, 3816, 4209, 4371])
      assert(Number.isFinite(out[i * 11 + 2]));
    frames++;
  }
}
console.log(
  tested,
  "expression and speech combinations,",
  seams.length,
  "UV splits,",
  frames,
  "frames across",
  Object.keys(info.clips).length,
  "clips. Root, leg chains and hand matrix lengths preserved.",
);
