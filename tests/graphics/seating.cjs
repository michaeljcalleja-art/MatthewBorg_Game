// Play every captured seated frame, from both sides of Matt. A speaker can
// nod or move his hand but must not swing his knees through the next seat.
const fs = require("node:fs");
const assert = require("node:assert/strict");
const seatedTurn = Function(
  fs.readFileSync("src/benchPose.js", "utf8") + ";return seatedTurn",
)();
const info = require("../../dist/cast/plays.json");
const { seatPitch } = require("../../stadiums/centenary.spec.json").dugout;
const file = fs.readFileSync("dist/cast/plays.bin");
const frames = Float32Array.from(
  new Int16Array(file.buffer, file.byteOffset, file.byteLength / 2),
  (n) => n / 10000,
);
const stride = info.count * 12;
const [start, length] = info.clips.sit;
let tested = 0;
for (let frame = 0; frame < length; frame++) {
  const offset = start + stride * frame;
  for (let dir of [-1, 1])
    for (let speaker of [false, true]) {
      const pose = seatedTurn(
        frames,
        offset,
        stride,
        (dir * Math.PI) / 3,
        speaker,
        frame,
      );
      assert.deepEqual(
        pose.subarray(0, 12),
        frames.subarray(offset, offset + 12),
      );
      assert.deepEqual(
        pose.subarray(72 * 12),
        frames.subarray(offset + 72 * 12, offset + stride),
      );
      assert.notDeepEqual(
        pose.subarray(5 * 12, 6 * 12),
        frames.subarray(offset + 5 * 12, offset + 6 * 12),
      );
      assert(pose.every(Number.isFinite));
      for (let i of [72, 73, 74, 75, 76, 77, 78, 79]) {
        const k = i * 12;
        const x =
          pose[k] * (i < 76 ? 0.095 : -0.095) +
          pose[k + 2] * [0.88, 0.5, 0.1, 0.047][i % 4] +
          pose[k + 3];
        assert(
          Math.abs(x) + 0.09 < seatPitch / 2,
          "leg crossed the centre of the gap",
        );
      }
      tested++;
    }
}
console.log(
  tested,
  "seated poses keep hips and both leg chains on their chair",
);
