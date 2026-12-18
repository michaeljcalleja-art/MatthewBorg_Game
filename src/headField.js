// Symmetric landmark constraints in bind space. Keep duplicated UV points
// coincident by evaluating the same field on each copy. All units are mm.
function fitHeadField(bind, v, points, neckStart, neckWidth) {
  const anchors = points.flatMap(([x, y, z, dx, dy, dz]) =>
    x
      ? [
          [x, y, z, dx, dy, dz],
          [-x, y, z, -dx, dy, dz],
        ]
      : [[x, y, z, dx, dy, dz]],
  );
  // Compactly supported Wendland RBF. Solve the three displacements together.
  function basis(x, y, z, a) {
    const r =
      Math.sqrt((x - a[0]) ** 2 + (y - a[1]) ** 2 + (z - a[2]) ** 2) / 107;
    return r < 1 ? (1 - r) ** 4 * (4 * r + 1) : 0;
  }
  const n = anchors.length;
  const rows = anchors.map(([x, y, z, ...delta]) => [
    ...anchors.map((a) => basis(x, y, z, a)),
    ...delta,
  ]);
  for (let i = 0; i < n; i++) {
    const row = rows[i],
      m = row[i];
    for (let k = i; k < n + 3; k++) row[k] /= m;
    for (let j = 0; j < n; j++)
      if (i !== j) {
        const f = rows[j][i];
        for (let k = i; k < n + 3; k++) rows[j][k] -= f * row[k];
      }
  }
  for (let j = 0; j < v.length; j += 11) {
    if (v[j + 4] < 1) continue;
    const x = v[j] * 1000,
      y = v[j + 1] * 1000,
      z = v[j + 2] * 1000;
    let dx = 0,
      dy = 0,
      dz = 0;
    for (let i = 0; i < n; i++) {
      const w = basis(x, y, z, anchors[i]);
      dx += w * rows[i][n];
      dy += w * rows[i][n + 1];
      dz += w * rows[i][n + 2];
    }
    const neck = Math.min(1, Math.max(0, (neckStart - z) / 34));
    bind[j] += (dx * (1 - neck) + x * neckWidth * neck) / 1000;
    bind[j + 1] += (dy * (1 - neck) + y * neckWidth * neck) / 1000;
    bind[j + 2] += (dz * (1 - neck)) / 1000;
  }
}
