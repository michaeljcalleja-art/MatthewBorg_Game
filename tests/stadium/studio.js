// Dev-only integration with the served production bundle. No shipping test route.
let study;
async function prepareVenue() {
  await Cast.prepare();
  const images = await stadiumImages();
  await Promise.all(
    Object.values(images)
      .filter((im) => im instanceof Image)
      .map((im) => im.decode()),
  );
  const canvas = document.createElement("canvas"),
    scene = centenaryScene();
  const { add, pose } = stadiumLineup(scene, images);
  // Generic squad models in a corner drill. No photographic figures.
  const lineup = [
    [48, 1, 4],
    [38, 5, 1],
    [40, 3, 2],
    [41, 1, 1],
    [45, -2, 1],
    [42, -5, 2],
    [37, -6, 2],
    [35, 3, 1],
    [41, 8, 2],
    [32, 1, 3],
    [39, 4, 1],
    [44, 4, 2],
    [36, -7, 1],
    [36, 6, 2],
  ];
  lineup.forEach(([x, z, kit], i) => {
    const key = pose(
      [0, 8, 9, 10, 11, 12, 13, 14][i % 8],
      kit,
      i === 0 ? "idle" : "run",
      i * 13,
      true,
    );
    add("corner", key, x, 0.024, z, i === 0 ? -1 : 1.2 + i * 0.21);
  });
  const ball = officeMesh();
  ball.round(0, 0, 0, 0.11, 0.11, 0.11, 0xffffff, 0, 12);
  scene.shapes.ball = ball.pack();
  add("corner", "ball", 42, 2.86, 3, 0);
  scene.groups.at(-1).data[15] = 0;
  const renderer = stadiumRenderer(canvas, scene, images);
  study = { canvas, renderer };
}
async function studioFrame(args) {
  const { canvas, renderer } = study;
  const {
    width,
    height,
    eye,
    target,
    fov,
    weather,
    up,
    people,
    away,
    span,
    plan,
  } = args;
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;
  const cam = stadiumCamera(eye, target, fov, width / height, 0, span || 0, up);
  renderer.render(
    cam,
    { t: 34.5, goals: 2 },
    { weather, people, away, plan, seat: args.seat ?? 8, corner: args.corner },
  );
  return [
    canvas
      .toDataURL(args.png ? "image/png" : "image/jpeg", 0.946)
      .split(",")[1],
    renderer.record,
  ];
}
