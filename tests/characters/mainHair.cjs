// Run from the repository root. Every attached vertex must inherit a
// single, full head weight, and only the final two lens fans may be clear.
const fs = require("node:fs");
const assert = require("node:assert/strict");
const groom = Function(
  fs.readFileSync(process.argv[2] || "src/mainHair.js", "utf8") +
    ";return addMainHair",
)();
const b = fs.readFileSync("dist/cast/squad.bin");
const { head } = JSON.parse(fs.readFileSync("dist/cast/plays.json", "utf8"));
const p = (8 + b.readUInt32LE(0) * 44 + b.readUInt32LE(4) * 2 + 3) & ~3;
const n = b.readUInt32LE(p),
  m = b.readUInt32LE(p + 4);
const vertices = new Float32Array(b.buffer, b.byteOffset + p + 8, n * 11);
const indices = new Uint16Array(b.buffer, b.byteOffset + p + 8 + n * 44, m);
const source = { vertices, indices };
for (let detail = 0; detail <= 2; detail++) {
  const full = groom(source, head, true, detail);
  const bare = groom(source, head, false, detail);
  assert.equal(bare.lensIndexCount, 0);
  assert.equal(full.lensIndexCount, [0, 144, 216][detail]);
  for (const g of [bare, full]) {
    assert(g.vertices.every(Number.isFinite));
    assert.deepEqual(g.vertices.subarray(0, n * 11), vertices);
    assert.deepEqual(g.indices.subarray(0, m), indices);
    for (let j = m; j < g.indices.length; j++) {
      const i = g.indices[j];
      assert(i >= n && i < g.vertices.length / 11);
      const u = g.vertices[11 * i + 3];
      assert.equal(g.vertices[11 * i + 5], head);
      assert.equal(g.vertices[11 * i + 6], 1);
      assert.equal(u === -3, j >= g.indices.length - g.lensIndexCount);
      if (g === bare) assert(u >= -5 && u <= -4);
    }
  }
}
console.log(
  "Head weights, clear lens sorting, bare portrait and all three detail levels passed",
);
