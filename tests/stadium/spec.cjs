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
