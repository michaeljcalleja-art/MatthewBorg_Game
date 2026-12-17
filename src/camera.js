// The seated rotation keeps its legacy π offset in the match state so that
// leaving the bench and the existing orbit controls still agree.
let orbitPointer = null,
  pinchPointer = null,
  motionListener,
  sensorStart;
let driftX = 0,
  driftY = 0,
  driftZoom = 0;
function seatedView() {
  return g?.venue === 0 && g.sitting && g.view;
}
function seatLens() {
  return typeof CentenarySpec === "undefined"
    ? { fov: 60, range: [-70, 80], zoom: [27, 83] }
    : CentenarySpec.lens;
}
function stopMotion() {
  if (motionListener)
    window.removeEventListener("deviceorientation", motionListener);
  motionListener = sensorStart = null;
  $("motion").classList.remove("selected");
}
function seatTools() {
  const visible = seatedView();
  $("otherBench").hidden = !visible;
  $("compass").tabIndex = visible ? 0 : -1;
  $("motion").hidden = !visible || !window.DeviceOrientationEvent;
  if (visible)
    $("otherBench").textContent = g.awayView ? "Home view" : "Away view";
  else if (motionListener) stopMotion();
}
function resetView() {
  g.auto = false;
  g.view = false;
  g.yaw = 0;
  g.lookPitch = 0;
  g.seatFov = seatLens().fov;
  g.awayView = false;
  g.endSeat = false;
  driftX = driftY = driftZoom = 0;
  orbitPointer = pinchPointer = null;
  $("orbit").textContent = "360°";
  $("orbit").classList.remove("selected");
  $("compass").hidden = true;
  seatTools();
}
function enableView() {
  if (!g.view) {
    g.view = true;
    g.yaw = g.sitting ? Math.PI : 0;
    $("orbit").classList.add("selected");
    $("orbit").textContent = "Reset";
    $("compass").hidden = false;
    seatTools();
  }
}
function toggleView() {
  if (!canPlay()) return;
  if (g.view) {
    resetView();
    return;
  }
  enableView();
  g.auto = true;
}
function updateView(dt) {
  const dir = (keys.r || 0) - (keys.q || 0);
  if (dir) {
    enableView();
    g.auto = false;
    stopMotion();
  }
  if (!g.view) return;
  const seated = seatedView();
  if (!seated && !$("otherBench").hidden) seatTools();
  if (seated) {
    const { range, zoom } = seatLens(),
      k = 1 - Math.exp(-dt * 18);
    g.yaw += driftX * k;
    g.lookPitch = clamp(g.lookPitch + driftY * k, ...range);
    g.seatFov = clamp(g.seatFov + driftZoom * k, ...zoom);
    const fade = (d) => (Math.abs(d) < 0.00025 ? 0 : d * (1 - k));
    driftX = fade(driftX);
    driftY = fade(driftY);
    driftZoom = fade(driftZoom);
  }
  g.yaw = (g.yaw + dt * (dir * 1.56 + (g.auto ? 0.56 : 0))) % (Math.PI * 2);
  const degrees =
    (Math.round((g.yaw * 180) / Math.PI) + (seated ? 540 : 360)) % 360;
  const text =
    degrees +
    "°  ·  " +
    (seated
      ? (g.awayView ? "West" : "East") +
        (g.endSeat ? " · Back to seat ↩" : " · End seat →")
      : "Drag to turn");
  if ($("compass").textContent !== text) $("compass").textContent = text;
}
$("orbit").onclick = toggleView;
$("otherBench").onclick = () => {
  if (!canPlay() || !seatedView()) return;
  g.awayView = !g.awayView;
  if (g.endSeat) {
    g.yaw = Math.PI + ((g.awayView ? -1 : 1) * Math.PI * 100) / 180;
    stopMotion();
    driftX = 0;
  }
  g.auto = false;
  seatTools();
};
$("compass").onclick = () => {
  if (!seatedView() || !canPlay()) return;
  stopMotion();
  g.endSeat = !g.endSeat;
  driftX = driftY = driftZoom = 0;
  g.auto = false;
  g.lookPitch = g.endSeat ? 17 : 0;
  g.yaw =
    Math.PI + (g.endSeat ? ((g.awayView ? -1 : 1) * Math.PI * 100) / 180 : 0);
};
$("compass").onkeydown = (e) => {
  if (e.key === "Enter" || e.key === " ") {
    e.preventDefault();
    e.stopPropagation();
    $("compass").click();
  }
};
$("motion").onclick = async () => {
  if (!canPlay() || !seatedView()) return;
  if (motionListener) {
    stopMotion();
    return;
  }
  const device = window.DeviceOrientationEvent;
  try {
    if (
      device.requestPermission &&
      (await device.requestPermission()) !== "granted"
    )
      throw Error();
    if (!seatedView()) return;
    g.auto = false;
    $("motion").classList.add("selected");
    // Back-facing camera direction, projected into the horizontal plane.
    // The phone's roll cancels out in portrait and landscape.
    motionListener = (e) => {
      if (
        !seatedView() ||
        !canPlay() ||
        [e.alpha, e.beta, e.gamma].some((v) => v == null)
      )
        return;
      const d = Math.PI / 180,
        a = e.alpha * d,
        b = e.beta * d,
        c = e.gamma * d;
      const x =
        -Math.cos(a) * Math.sin(c) - Math.sin(a) * Math.sin(b) * Math.cos(c);
      const y =
        -Math.sin(a) * Math.sin(c) + Math.cos(a) * Math.sin(b) * Math.cos(c);
      const heading = Math.atan2(x, y),
        tilt = Math.asin(clamp(-Math.cos(b) * Math.cos(c), -1, 1)) / d;
      sensorStart ??= { heading, tilt, yaw: g.yaw, pitch: g.lookPitch };
      const angle = sensorStart.yaw + heading - sensorStart.heading - g.yaw;
      driftX = Math.atan2(Math.sin(angle), Math.cos(angle));
      driftY = sensorStart.pitch + tilt - sensorStart.tilt - g.lookPitch;
    };
    window.addEventListener("deviceorientation", motionListener);
  } catch {
    stopMotion();
    $("motion").textContent = "Blocked";
    setTimeout(() => ($("motion").textContent = "Gyro"), 1750);
  }
};
function wireView(canvas) {
  const pair = () =>
    Math.max(
      2,
      Math.hypot(
        orbitPointer.x - pinchPointer.x,
        orbitPointer.y - pinchPointer.y,
      ),
    );
  canvas.onpointerdown = (e) => {
    if (!canPlay() || e.button > 0) return;
    const touch = { id: e.pointerId, x: e.clientX, y: e.clientY || 0 };
    if (!orbitPointer) orbitPointer = touch;
    else if (!pinchPointer && g.sitting && !g.venue) {
      pinchPointer = touch;
      enableView();
      g.auto = false;
    } else return;
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove = (e) => {
    if (!canPlay() || !orbitPointer) return;
    const p =
      orbitPointer.id === e.pointerId
        ? orbitPointer
        : pinchPointer?.id === e.pointerId
          ? pinchPointer
          : null;
    if (!p) return;
    const x = e.clientX,
      y = e.clientY || 0;
    if (pinchPointer) {
      const before = pair();
      p.x = x;
      p.y = y;
      if (seatedView()) driftZoom += g.seatFov * Math.log(before / pair());
      return;
    }
    const dx = x - p.x,
      dy = y - p.y;
    if (!g.view && Math.hypot(dx, g.sitting && !g.venue ? dy : 0) < 4) return;
    enableView();
    g.auto = false;
    const turn = (dx * 2 * Math.PI) / Math.max(500, innerWidth);
    if (seatedView()) {
      if (motionListener) stopMotion();
      const speed = g.seatFov / seatLens().fov;
      driftX += turn * speed * 0.57;
      driftY -= (dy * speed * 111) / Math.max(450, canvas.clientHeight || 600);
    } else g.yaw += turn;
    p.x = x;
    p.y = y;
  };
  canvas.onwheel = (e) => {
    if (!seatedView() || !canPlay()) return;
    e.preventDefault();
    g.auto = false;
    driftZoom += clamp(e.deltaY * (e.deltaMode ? 2 : 0.048), -20, 20);
  };
  canvas.onpointerup =
    canvas.onpointercancel =
    canvas.onlostpointercapture =
      (e) => {
        if (e.pointerId === orbitPointer?.id) {
          orbitPointer = pinchPointer;
          pinchPointer = null;
        } else if (e.pointerId === pinchPointer?.id) pinchPointer = null;
      };
}
