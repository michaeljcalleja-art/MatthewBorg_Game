// This is injected by the test server only. Never bundle it for game clients.
window.AudioContext = undefined;
const query = new URLSearchParams(location.search);
const originalRAF = window.requestAnimationFrame.bind(window);
let seed = 51203;
Math.random = () =>
  (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
window.requestAnimationFrame = () => 0;
window.cancelAnimationFrame = () => {};
const capture = {
  scene: query.get("scene") || "bench",
  preset: query.get("preset") || "golden",
  tier: query.get("tier") || "high",
  frame: Number(query.get("frame") || 0),
  camera: query.get("camera") || "fixed",
  tone: query.get("tone") || "aces",
  images: [],
  calls: 0,
  triangles: 0,
  pixels: 0,
  ready: false,
};
const NativeImage = Image;
window.Image = class extends NativeImage {
  constructor(...args) {
    super(...args);
    capture.images.push(this);
  }
};
for (const method of [
  "drawImage",
  "putImageData",
  "fill",
  "fillRect",
  "stroke",
  "fillText",
  "strokeText",
  "strokeRect",
  "clearRect",
]) {
  const proto = CanvasRenderingContext2D.prototype,
    old = proto[method];
  proto[method] = function (...args) {
    capture.calls++;
    return old.call(this, ...args);
  };
}
const nextPaint = () => new Promise((resolve) => originalRAF(resolve));
async function loadImages() {
  await Promise.all(capture.images.filter((i) => i.src).map((i) => i.decode()));
  await document.fonts.ready;
}
async function setup(name = capture.scene) {
  seed = 51203;
  muted = true;
  await Cast.prepare();
  venue = Number(query.get("venue") || (/away|east|far/.test(name) ? 1 : 0));
  start();
  const offset = capture.frame / 30;
  Object.assign(g, {
    surprises: [],
    t: 28.25 + offset,
    next: 4,
    goals: 3,
    story: "Their manager asks if your blazer came with the clipboard.",
    x: 0,
    sceneTime: 0.95 + offset,
  });
  if (!["bench", "wide", "chat", "nicky", "liam", "squad"].includes(name))
    Object.assign(g, { x: 1.1, z: 1.75, sitting: false, angle: 2.86 });
  if (name === "wide") Object.assign(g, { yaw: 3.45, view: true });
  if (name === "orbit") Object.assign(g, { yaw: -0.81, view: true });
  if (name === "solo") g.x = 25;
  if (name === "away") g.x = 11;
  if (name === "east") g.x = 85;
  if (name === "far") g.x = 170;
  if (name === "west") g.x = 255;
  if (name === "gantry") g.x = -9;
  if (capture.camera !== "fixed" && Number.isFinite(Number(capture.camera)))
    Object.assign(g, {
      yaw: (Number(capture.camera) * Math.PI) / 180,
      view: true,
    });
  if (name === "booking") Object.assign(g, { booking: 1.3, cards: 1 });
  await loadImages();
  step(0);
  await loadImages();
  step(0);
  if (["chat", "nicky", "liam", "argument"].includes(name)) {
    const who = { chat: 1, nicky: 23, liam: 24, argument: 5 }[name];
    chat(castList[who] ? who : 0);
    g.sceneTime = 1.53 + offset;
  }
  if (name === "squad") squad();
  if (name === "title") home();
  if (["verdict", "reply", "office"].includes(name)) {
    g.reason = "trip";
    g.cause = pranks.trip.cause;
    g.straight = true;
    office();
    if (name !== "office") $("excuse").click();
    if (name === "verdict") $("officeNext").click();
  }
  if (name === "pause") pauseGame();
  if (name === "menu") mischief();
  if (name === "map") travel();
  if (name === "seats") sit();
  if (name === "result") end(true);
  if (name === "card" || name === "tunnel" || name === "coach") {
    g.reason = "trip";
    g.cause = pranks.trip.cause;
    dismiss(true);
    g.scene.t =
      { card: 1.23, tunnel: tunnelStart + 1.03, coach: 2.79 }[name] + offset;
  } else if (pranks[name]) {
    stage(name);
    g.scene.t =
      {
        trip: 3.56,
        kick: 0.93,
        throw: 1.23,
        lecture: 4.15,
        whistle: 0.85,
        award: 2.1,
      }[name] + offset;
  }
  if (g.scene) sceneStep(0);
  await loadImages();
  capture.render = (d = 0) => {
    if (g.hearing) {
      Hearing.freeze(0.96 + offset, capture.camera);
      return;
    }
    if (!active) return;
    if (g.scene) g.scene.t += d;
    else if (g.chat !== null) g.sceneTime += d;
    else g.t += d;
    draw(g, d, 0, g.angle);
  };
  if (!g.hearing) capture.render();
  await loadImages();
  capture.render();
  await nextPaint();
  await nextPaint();
}
capture.measure = async function (count = 15) {
  const times = [],
    frames = [],
    prim = [],
    calls = [];
  const imgBytes = this.images.reduce(
    (sum, i) => sum + 4 * i.naturalWidth * i.naturalHeight,
    0,
  );
  for (let j = 0; j < count + 2; j++) {
    this.calls = this.triangles = 0;
    const t = performance.now();
    this.render(1 / 60);
    const ms = performance.now() - t;
    await nextPaint();
    if (j >= 2) {
      times.push(ms);
      frames.push(performance.now() - t);
      prim.push(this.triangles);
      calls.push(this.calls);
    }
  }
  const mean = (a) =>
    Number((a.reduce((s, x) => s + x, 0) / a.length).toFixed(2));
  return {
    cpuMs: mean(times),
    frameMs: mean(frames),
    fps: Number((1000 / Math.max(0.1, mean(frames))).toFixed(1)),
    drawOps: mean(calls),
    triangles: mean(prim),
    sourceMiB: +(imgBytes / 1048576).toFixed(2),
    poseCacheMiB: +((this.pixels * 4) / 1048576).toFixed(2),
  };
};
window.addEventListener("load", () =>
  setup().then(() => (capture.ready = true)),
);
