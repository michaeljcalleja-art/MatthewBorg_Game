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
  ];
  fitHeadField(bind, v, anchors, 1564, 0.08);
}
