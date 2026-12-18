const fs = require("node:fs"),
  assert = require("node:assert/strict");
const s = require("../../stadiums/centenary.spec.json");
const code = ["officeSet", "centenarySite", "centenaryGround"]
  .filter((p) => fs.existsSync("src/" + p + ".js"))
  .map((p) => fs.readFileSync("src/" + p + ".js", "utf8"))
  .join("\n");
const scene = Function("s", code + ";return centenaryScene(s)")(s);
assert.equal(s.site.ridgeDegrees.length * s.site.ridgeStep, 360);
assert.deepEqual([s.pitch.length, s.pitch.width], [100, 65]);
for (const g of scene.groups) {
  assert(g.data.every(Number.isFinite), g.zone);
  assert.equal(g.data.length % 16, 0);
  const shape = scene.shapes[g.key];
  assert(shape.data.every(Number.isFinite), g.key);
  assert(shape.indices.every((i) => 12 * i < shape.data.length));
}
console.log(
  scene.groups.length,
  "finite stadium batches",
  scene.groups.reduce((n, g) => n + g.data.length / 16, 0),
  "instances",
);
function instances(key, zone) {
  return scene.groups
    .filter((g) => g.key === key && g.zone.startsWith(zone))
    .reduce((n, g) => n + g.data.length / 16, 0);
}
assert.equal(instances("bucket", "terrace"), 1692);
assert.equal(instances("chair", "bench"), 34);
assert.equal(s.perimeter.masts.length, 4);
assert.equal(s.stand.columns.length, 6);

// Compare independently built batches, sponsor bindings and eye directions.
const source = [
  "officeSet",
  "centenaryLight",
  "centenarySite",
  "centenaryGround",
]
  .map((name) => fs.readFileSync("src/" + name + ".js", "utf8"))
  .join("\n");
const { camera, solar, other } = Function(
  "CentenarySpec",
  source +
    ";return {camera:stadiumCamera,solar:centenaryLight,other:centenaryScene()}",
)(s);
const ids = [];
for (let [i, b] of scene.groups.entries()) {
  assert.deepEqual(b.data, other.groups[i].data);
  for (let j = 15; j < b.data.length; j += 16) {
    let code = b.data[j],
      k = Math.floor(code);
    if (k === 13 || k === 15) ids.push((code - k) * 1024 + (k === 13 ? 2 : 0));
  }
}
assert.deepEqual(
  [...new Set(ids)].sort((a, b) => a - b),
  s.artwork.map((_, i) => i),
);
assert(solar("night").sun[1] < 0);
assert(solar("summer").sun[1] > solar("winter").sun[1]);
assert(solar("winter").sun[2] > 0.5);
const d = s.dugout;
for (let x of d.centres) {
  const eye = [x, d.eye, d.seatZ + d.eyeForward];
  assert(eye[2] < d.front && eye[2] > d.front - d.depth);
  for (let yaw = 0; yaw < 360; yaw += 5)
    for (let tilt of [-70, 0, 80]) {
      const y = (yaw * Math.PI) / 180,
        t = (tilt * Math.PI) / 180;
      const f = [
        -Math.sin(y) * Math.cos(t),
        Math.sin(t),
        Math.cos(y) * Math.cos(t),
      ];
      const p = camera(
        eye,
        eye.map((n, i) => n + f[i]),
        60,
        16 / 9,
      );
      assert(p.matrix.every(Number.isFinite));
      assert(Math.abs(p.right[0] + Math.cos(y)) < 1e-6);
      assert(Math.abs(p.right[2] + Math.sin(y)) < 1e-6);
    }
}
console.log(
  "Deterministic instance positions, independent sign slots, solar angles and both seated cameras passed",
);
