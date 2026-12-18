// Main actor m021. Frontal dimensions estimated by eye with A as the
// primary view. Depth, side and nape are inferred. The collar is fixed.
function fitMainHead(source) {
  const bind = source.vertices.slice();
  const anchors = [
    // Bridge, rounded tip and alar width
    [0, -133, 1677, 0, 0, 0],
    [0, -153, 1645, 0, -0.8, -3.6],
    [18, -134, 1648, 2.4, -2, -3.7],
    // Eyes, brow, cheeks and jaw
    [34, -111, 1687, -2.5, -1, 0],
    [36, -111, 1708, -2, -1, -1],
    [49, -99, 1655, 7.3, -7, 1],
    [66, -65, 1662, 5, -2, 0],
    [62, -75, 1633, 7.5, -6, 1],
    [62, -61, 1613, 7, -4, 0],
    [47, -88, 1597, 8, -5, 0],
    [30, -111, 1590, 6.6, -5, -2],
    [0, -127, 1582, 0, -3, -5],
    [0, -107, 1567, 0, 0, 1.5],
    // Lip line and corners. Apply the same field to teeth, gums and tongue.
    [0, -133, 1615, 0, -1, 0],
    [27, -120, 1616, 1, -2, 0],
    // Maintain temple contact, ear placement, high forehead and cropped nape
    [86, -5, 1676, 0, 0, 0],
    [72, -42, 1703, 1, 0, 0],
    [66, -74, 1715, 2, -1, 0],
    [0, -107, 1762, 0, 0, 0],
    [54, -76, 1761, 2, -1, 0],
    [0, -70, 1804, 0, 0, 0],
    [0, 70, 1700, 0, 0, 0],
  ];
  fitHeadField(bind, source.vertices, anchors, 1584, 0);
  return { ...source, vertices: bind };
}
