// Dependency-free script parse and a few distribution invariants.
const fs = require("node:fs"),
  { Script } = require("node:vm"),
  assert = require("node:assert/strict"),
  crypto = require("node:crypto");
const paths = [
  "version.cjs",
  "tests/game.cjs",
  "tests/graphics/harness.js",
  "tests/graphics/probe.cjs",
  ...fs
    .readdirSync("src")
    .filter((p) => p.endsWith(".js"))
    .map((p) => "src/" + p),
];
for (let path of paths) {
  const source = fs.readFileSync(path, "utf8");
  new Script(source, { filename: path });
  assert(!/\bdebugger\s*;|^<<<<<<< /m.test(source), path);
}
const find = fs.readdirSync("dist").filter((x) => /^match-.*\.js$/.test(x));
assert.equal(find.length, 1);
const file = find[0],
  code = fs.readFileSync("dist/" + file, "utf8"),
  html = fs.readFileSync("dist/index.html", "utf8");
new Script(code);
assert.equal(
  file,
  "match-" +
    crypto.createHash("sha256").update(code).digest("hex").slice(0, 12) +
    ".js",
);
assert.equal(html.split(file).length, 3);
assert(
  !code.includes("window.requestAnimationFrame="),
  "dev harness must stay out of production",
);
const ids = Array.from(html.matchAll(/\sid="([^"]+)"/g), (m) => m[1]);
assert.equal(new Set(ids).size, ids.length, "HTML identifiers must be unique");
for (let s of fs.readdirSync("dist", { recursive: true })) {
  assert(fs.statSync("dist/" + s).size < 50e6, s);
}
console.log(
  "Source parse, bundle digest, unique DOM ids and file sizes passed",
);
