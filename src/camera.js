// Orbit in pitch space. Screen-relative movement uses the inverse rotation.
let orbitPointer = null;
function resetView() {
  g.auto = false;
  g.view = false;
  g.yaw = 0;
  orbitPointer = null;
  $("orbit").textContent = "360°";
  $("orbit").classList.remove("selected");
  $("compass").hidden = true;
}
function enableView() {
  if (!g.view) {
    g.view = true;
    g.yaw = g.sitting ? Math.PI : 0;
    $("orbit").classList.add("selected");
    $("orbit").textContent = "Reset";
    $("compass").hidden = false;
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
  }
  if (!g.view) return;
  g.yaw = (g.yaw + dt * (dir * 1.56 + (g.auto ? 0.56 : 0))) % (Math.PI * 2);
  const degrees = (Math.round((g.yaw * 180) / Math.PI) + 360) % 360;
  $("compass").textContent = degrees + "°  ·  Drag to turn";
}
$("orbit").onclick = toggleView;
function wireView(canvas) {
  canvas.onpointerdown = (e) => {
    if (!canPlay() || orbitPointer || e.button > 0) return;
    orbitPointer = { id: e.pointerId, x: e.clientX };
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove = (e) => {
    if (!canPlay() || orbitPointer?.id !== e.pointerId) return;
    let d = e.clientX - orbitPointer.x;
    if (!g.view && Math.abs(d) < 4) return;
    enableView();
    g.auto = false;
    g.yaw += (d * 2 * Math.PI) / Math.max(500, innerWidth);
    orbitPointer.x = e.clientX;
  };
  canvas.onpointerup =
    canvas.onpointercancel =
    canvas.onlostpointercapture =
      (e) => {
        if (e.pointerId === orbitPointer?.id) orbitPointer = null;
      };
}
