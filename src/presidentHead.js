// Coordinates in the original Rocketbox bind pose, in mm. Each row pins a
// landmark and its displacement. Depth is estimated from the frontal view.
// Shared by skin, eyeballs, oral cavity and every subsequent expression.
function fitPresident(bind, v) {
  const anchors = [
    // Bridge, nose tip, outer nostrils, lips, mouth corners
    [0, -133, 1677, 0, 0, 0],
    [0, -149, 1654, 0, -1, -1],
    [16, -133, 1642, -0.2, -1, 0],
    [0, -133, 1615, 0, -2, -3.2],
    [27, -120, 1614, -3.4, -3, 0.6],
    // Orbit, brows, cheeks and ear
    [34, -111, 1686, -2.6, -2, 0],
    [36, -111, 1708, -1.6, -0.8, -0.6],
    [58, -92, 1635, 8, -9, 2],
    [64, -65, 1662, 7, -4, 0],
    [89, -4, 1676, -3, 0, 0],
    [67, -33, 1620, 6, -3, -3],
    // Jaw, mandibular angle, chin, throat
    [49, -85, 1599, 9, -9, -9.5],
    [56, -60, 1596, 9, -6, -10],
    [33, -103, 1582, 8, -12, -18],
    [0, -127, 1582, 0, -8, -24],
    [0, -107, 1568, 0, -9, -27],
    [0, -75, 1563, 0, -6, -12],
    [58, -23, 1550, 5, -2, 0],
    // Forehead, cranium
    [0, -116, 1734, 0, 0, -1],
    [66, -45, 1741, 3, -2, -1],
    [0, -70, 1804, 0, 1, -1],
    [0, 70, 1700, 0, 1, 0],
  ].flatMap(([x, y, z, dx, dy, dz]) =>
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
    const neck = Math.min(1, Math.max(0, (1564 - z) / 34));
    bind[j] += (dx * (1 - neck) + x * 0.08 * neck) / 1000;
    bind[j + 1] += (dy * (1 - neck) + y * 0.08 * neck) / 1000;
    bind[j + 2] += (dz * (1 - neck)) / 1000;
  }
}
