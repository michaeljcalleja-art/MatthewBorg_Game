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
  if (typeof stadiumLineup === "function") stadiumLineup(scene, images, 8);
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
    { weather, people, away, plan, seat: 8 },
  );
  return [
    canvas
      .toDataURL(args.png ? "image/png" : "image/jpeg", 0.946)
      .split(",")[1],
    renderer.record,
  ];
}
