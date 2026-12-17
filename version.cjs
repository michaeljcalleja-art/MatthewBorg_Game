// Serve a single immutable script. Some intermediary caches discard query strings.
const fs = require("node:fs"),
  crypto = require("node:crypto");
const path = "dist/index.html";
let js = [
  "avatars",
  "pitch",
  "game",
  "touchline",
  "incidents",
  "camera",
  "staging",
]
  .map((name) => fs.readFileSync("src/" + name + ".js", "utf8"))
  .join("\n;\n");
let file =
  "match-" +
  crypto.createHash("sha256").update(js).digest("hex").slice(0, 12) +
  ".js";
let page = fs
  .readFileSync(path, "utf8")
  .replace(/ *<link rel="preload" href="[^"]+" as="script" \/>\n/g, "")
  .replace(/ *<script src="[^"]+"><\/script>\n/g, "");
page = page
  .replace(
    "  <style>",
    '  <link rel="preload" href="' + file + '" as="script" />\n  <style>',
  )
  .replace("  </body>", '    <script src="' + file + '"></script>\n  </body>');
fs.writeFileSync(path, page);
fs.writeFileSync("dist/" + file, js);
