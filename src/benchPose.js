// Poses are in metres with Z up and -Y forward. The root and both leg
// chains stay in the seat. Rotate the spine around the pelvis and turn
// the face independently at the neck. Hands follow the forearms.
function seatedTurn(bones, start, stride, angle, speaker, frame) {
  const out = bones.slice(start, start + stride);
  function pivot(bone, x, y, z) {
    return [0, 4, 8].map((row) => {
      const i = bone * 12 + row;
      return out[i] * x + out[i + 1] * y + out[i + 2] * z + out[i + 3];
    });
  }
  function rotate(first, last, axis, centre, radians) {
    let c = Math.cos(radians),
      s = Math.sin(radians);
    for (let b = first; b <= last; b++) {
      for (let j = 0; j < 4; j++) {
        const a = b * 12 + axis * 4 + j,
          k = a + 4;
        const x = j === 3 ? centre[axis] : 0,
          y = j === 3 ? centre[axis + 1] : 0;
        const u = out[a] - x,
          v = out[k] - y;
        out[a] = x + c * u - s * v;
        out[k] = y + s * u + c * v;
      }
    }
  }
  const time = frame / 30;
  const hip = pivot(0, 0, 0, 0.89518);
  if (speaker) {
    // Lift one forearm off the lap during a phrase. Keeping the other
    // hand on the knee avoids the standing talk clip's dangling wrists.
    const left = angle > 0,
      elbow = left ? 36 : 55;
    const wave =
      Math.sin((time * Math.PI) / 4) ** 2 *
      (0.65 + 0.17 * Math.sin(6.7 * time));
    rotate(
      elbow,
      elbow + 16,
      1,
      pivot(elbow, left ? 0.41615 : -0.41615, 0.01921, 1.22987),
      -wave,
    );
  }
  const twist = angle * 0.245;
  rotate(1, 1, 0, hip, twist * 0.45);
  rotate(2, 2, 0, hip, twist * 0.82);
  rotate(3, 71, 0, hip, twist);
  const neck = pivot(5, 0, -0.008, 1.587);
  rotate(4, 4, 0, neck, angle * 0.24);
  rotate(5, 33, 0, neck, angle * 0.67);
  if (speaker) rotate(5, 33, 1, neck, 0.044 * Math.sin(time * 5.7));
  return out;
}
