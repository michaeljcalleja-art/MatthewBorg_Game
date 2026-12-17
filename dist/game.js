const $ = (id) => document.getElementById(id),
  clamp = (n, l, h) => Math.min(h, Math.max(l, n));
let raf,
  graphics,
  photoMode = false,
  ambient;
let g,
  draw,
  active = false,
  muted = false,
  venue = 0,
  ac,
  keys = {},
  jx = 0,
  jz = 0,
  drag = null,
  last = 0;
const grounds = [
  "Centenary Stadium · Ta’ Qali",
  "Victor Tedesco Stadium · Ħamrun",
];
const incidents = [
  [6, 0, "The ref gives a throw-in. The ball is still in play."],
  [13, 1, "“Sit down, Gareth Southgate!” A child has clocked the accent."],
  [20, 2, "Their striker is so far offside he’s in Gozo. Flag stays down."],
  [27, 3, "Their manager asks if your blazer came with the clipboard."],
  [34, 3, "Penalty denied. Their centre-back caught it with both hands."],
  [41, 4, "The fourth official calls you “the admin lady”."],
  [47, 5, "A fan offers you a pastizz if you get sent off. It’s still warm."],
  [54, 6, "The linesman asks you to explain offside. In Maltese."],
  [61, 7, "Their number nine dives. The ref books gravity."],
  [68, 8, "EIGHT–NIL. Their bench says you’ve been lucky."],
  [74, 8, "Their assistant is slow-clapping YOU."],
  [80, 8, "The referee tells you to “calm down, mate”."],
  [85, 8, "Their bench asks if you’d like the red card gift-wrapped."],
];
function audioIcon() {
  $("sound").innerHTML =
    '<svg viewBox="0 0 24 24"><path d="M3 9H7L12 5V19L7 15H3Z M' +
    (muted ? "16 9L22 15M16 15L22 9" : "16 8Q20 12 16 16M19 5Q26 12 19 19") +
    '"/></svg>';
}
audioIcon();
function beep(f, d = 0.13) {
  if (!ac || muted) return;
  let o = ac.createOscillator(),
    a = ac.createGain();
  o.frequency.value = f;
  o.connect(a);
  a.connect(ac.destination);
  a.gain.value = 0.05;
  a.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + d);
  o.start();
  o.stop(ac.currentTime + d);
}
function say(msg, vocal = true) {
  $("line").hidden = false;
  $("line").textContent = msg;
  g.until = g.t + 3;
  if (vocal && !muted && window.speechSynthesis) {
    speechSynthesis.cancel();
    let u = new SpeechSynthesisUtterance(msg);
    u.lang = "en-GB";
    u.pitch = 0.9;
    let voices = speechSynthesis.getVoices().filter((v) => v.lang === "en-GB");
    u.voice =
      voices.find((v) => /Daniel|George|Ryan|Arthur|Male\b/.test(v.name)) ||
      voices[0] ||
      null;
    speechSynthesis.speak(u);
  }
}
$("sound").onclick = () => {
  muted = !muted;
  if (muted) window.speechSynthesis?.cancel();
  audioIcon();
  beep(550);
};
$("full").onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    if (active) pauseGame();
    else
      modal(
        "Full screen",
        "On this device, use your browser’s Add to Home Screen option for a larger view.",
        "Back",
        home,
      );
  }
};
function modal(title, body, label, fn, back = false) {
  active = false;
  if (ambient) ambient.gain.value = 0;
  cancelAnimationFrame(raf);
  reset();
  $("shade").hidden = false;
  $("panel").innerHTML =
    "<small><b>SWIEQI UNITED FC</b></small><h2>" +
    title +
    "</h2><p>" +
    body +
    "</p><button class=primary id=go>" +
    label +
    "</button>" +
    (back ? "<button id=back>Title screen</button>" : "");
  $("go").onclick = fn;
  if (back) $("back").onclick = home;
}
function home() {
  active = false;
  window.speechSynthesis?.cancel();
  $("shade").hidden = $("game").hidden = $("pause").hidden = true;
  $("home").hidden = false;
  document.body.append($("nav"));
}
$("help").onclick = () =>
  modal(
    "How to play",
    "Survive 90 match minutes in 90 seconds. Use <b>WASD, arrows or the joystick</b> to move Matthew. Stay inside the dashed box. Step into each turquoise ring to cool down.<br><br><b>C · Clap</b> or <b>B · Berate</b> to vent. Wait until the ref looks away. He can still hear you shout!<br><br>Full rage triggers an outburst. Full suspicion earns a booking. Two yellows and you’re off. Press Esc or the pause icon to pause.",
    "Kick off",
    choose,
    true,
  );
function choose() {
  modal(
    "Choose a ground",
    "Play as Matthew, club secretary. Keep him in the technical area for 90 minutes.",
    "Centenary · Ta’ Qali",
    () => {
      venue = 0;
      start();
    },
    true,
  );
  let b = document.createElement("button");
  b.textContent = grounds[1];
  b.onclick = () => {
    venue = 1;
    start();
  };
  $("back").before(b);
}
$("venue").onkeydown = (e) => {
  if (e.key === "Enter") choose();
};
$("start").onclick = choose;
$("venue").onclick = choose;
function start() {
  if (!draw) {
    try {
      let probe = document.createElement("canvas");
      if (
        typeof THREE !== "undefined" &&
        probe.getContext("webgl2", { antialias: true })
      ) {
        try {
          graphics = draw = world(probe);
          probe.addEventListener("webglcontextlost", (e) => {
            e.preventDefault();
            probe.remove();
            graphics = null;
            draw = photoDraw || pitch();
            $("game").querySelector("canvas").hidden = false;
          });
        } catch {
          probe.remove();
        }
      }
      if (!draw) draw = pitch();
    } catch (e) {
      console.error(e);
      modal(
        "3D unavailable",
        "This browser could not start WebGL. Try opening the game in Chrome or Safari with hardware acceleration enabled.",
        "Back",
        home,
      );
      return;
    }
  }
  if (window.AudioContext)
    try {
      ac ??= new AudioContext();
      ac.resume();
      if (!ambient) {
        let buffer = ac.createBuffer(1, ac.sampleRate * 5, ac.sampleRate),
          samples = buffer.getChannelData(0),
          v = 0;
        for (let i = 0; i < samples.length; i++) {
          v = 0.945 * v + 0.055 * (Math.random() * 2 - 1);
          samples[i] = v;
        }
        let source = ac.createBufferSource();
        source.buffer = buffer;
        source.loop = true;
        ambient = ac.createGain();
        ambient.gain.value = 0;
        source.connect(ambient).connect(ac.destination);
        source.start();
      }
    } catch {
      ac = null;
    }
  window.speechSynthesis?.cancel();
  g = {
    t: 0,
    x: 0,
    z: 3,
    tx: -3,
    tz: 1.4,
    task: "COOL DOWN",
    rage: 32,
    ref: 0,
    watch: true,
    action: "",
    booking: 0,
    cards: 0,
    goals: 0,
    next: 0,
    angle: Math.PI,
    until: 0,
    cool: 0,
    story: "Move with WASD, arrows or joystick. Reach the turquoise ring.",
    cause: "",
    hits: 0,
    venue,
  };
  $("home").hidden = true;
  $("game").hidden = $("pause").hidden = false;
  $("game").append($("nav"));
  $("line").hidden = true;
  beep(1800, 0.45);
  resume();
}
function resume() {
  reset();
  $("shade").hidden = true;
  active = true;
  last = performance.now();
  raf = requestAnimationFrame(frame);
}
function pauseGame() {
  if (!active) return;
  window.speechSynthesis?.cancel();
  modal(
    "Match paused",
    grounds[venue] +
      "<br><br>Move into the rings to lower rage. Stay inside the dashed lines. Clap when the ref looks away. Berating always raises suspicion.",
    "Resume",
    resume,
    true,
  );
  if (graphics) {
    let button = document.createElement("button");
    button.textContent = photoMode ? "Use 3D models" : "Use photo mode";
    button.onclick = () => {
      photoMode = !photoMode;
      if (photoMode && !photoDraw) photoDraw = pitch();
      draw = photoMode ? photoDraw : graphics;
      let all = $("game").querySelectorAll("canvas");
      all[0].hidden = !photoMode;
      all[1].hidden = photoMode;
      resume();
    };
    $("back").before(button);
  }
}
let photoDraw;
$("pause").onclick = pauseGame;
function reset() {
  keys = {};
  releaseStick();
}
function releaseStick(e) {
  if (e && e.pointerId !== drag) return;
  jx = jz = 0;
  drag = null;
  $("stick").style.transform = "";
}
window.onblur = () => {
  reset();
  pauseGame();
};
document.onvisibilitychange = () => {
  if (document.hidden) pauseGame();
};
onkeydown = (e) => {
  let k = e.key.toLowerCase();
  if (e.repeat) return;
  if (k === "escape") {
    if (active) pauseGame();
    else if (!$("game").hidden && $("go")?.textContent === "Resume") resume();
  }
  if (!active || e.ctrlKey || e.metaKey || e.altKey) return;
  if (k.startsWith("arrow")) e.preventDefault();
  keys[k] = 1;
  if (k === "c" || k === "b") vent(k);
};
onkeyup = (e) => delete keys[e.key.toLowerCase()];
function move(e) {
  if (drag !== e.pointerId) return;
  let r = $("joy").getBoundingClientRect(),
    x = e.clientX - r.left - r.width / 2,
    z = e.clientY - r.top - r.height / 2,
    d = Math.max(32, Math.hypot(x, z));
  jx = x / d;
  jz = z / d;
  $("stick").style.transform = "translate(" + jx * 30 + "px," + jz * 30 + "px)";
}
$("joy").onpointerdown = (e) => {
  if (drag !== null || !active) return;
  drag = e.pointerId;
  $("joy").setPointerCapture(drag);
  move(e);
};
$("joy").onpointermove = move;
$("joy").onpointerup =
  $("joy").onpointercancel =
  $("joy").onlostpointercapture =
    releaseStick;
$("clap").onclick = () => vent("c");
$("rant").onclick = () => vent("b");
function vent(k) {
  if (!active || g.cool > 0 || g.booking > 0) return;
  let clap = k === "c";
  g.action = clap ? "clap" : "rant";
  g.cool = 2.4;
  g.rage = Math.max(0, g.rage - (clap ? 24 : 50));
  g.ref += clap ? (g.watch ? 57 : 0) : g.watch ? 100 : 29;
  g.cause = clap
    ? "Sarcastic applause. Apparently the referee knows what irony is."
    : g.goals === 8
      ? "Berating the opposition bench at 8–0. A genuine threat to the result."
      : "Offering the opposition bench some unsolicited professional development.";
  say(
    clap
      ? [
          "Oh, splendid. Absolutely bloody splendid.",
          "Bravo, sir. A triumph of incompetence.",
          "Magnificent. Have you considered refereeing?",
        ][g.next % 3]
      : g.goals === 8
        ? "You’re eight nil down, you insufferable little bellend!"
        : [
            "You absolute, unmitigated buffoon!",
            "Sit down, you pompous little shit.",
            "I shall be putting this in the bloody minutes.",
          ][g.next % 3],
  );
}
function end(win) {
  beep(win ? 1750 : 290, 0.65);
  modal(
    win ? "Against all odds" : "Sent off!",
    win
      ? "Matthew has completed 90 minutes. The disciplinary committee has cancelled lunch."
      : "<b>" + Math.floor(g.t) + "′ · SECOND YELLOW</b><br>" + g.cause,
    "Play again",
    start,
    true,
  );
  $("panel").querySelector("p").innerHTML +=
    "<br><br>Swieqi United " +
    g.goals +
    "–0 Visitors<br>" +
    grounds[venue] +
    " · " +
    g.hits +
    " cool-downs";
}
function step(dt) {
  g.t += dt;
  if (ambient)
    ambient.gain.value = muted
      ? 0
      : 0.11 +
        0.025 * Math.sin(g.t * 1.7) +
        (g.next
          ? 0.15 * Math.max(0, 1 - (g.t - incidents[g.next - 1][0]) / 2)
          : 0);
  g.cool -= dt;
  g.booking -= dt;
  if (g.cool < 1.1) g.action = "";
  let a = incidents[g.next];
  if (a && g.t >= a[0]) {
    g.next++;
    g.goals = a[1];
    g.story = a[2];
    g.rage += g.t < 60 ? 16 : 23;
    beep(1150);
  }
  g.watch = g.booking > 0 || g.t % 7 < (g.t < 60 ? 3.9 : 5);
  let dx =
      jx + (keys.d || keys.arrowright || 0) - (keys.a || keys.arrowleft || 0),
    dz = jz + (keys.s || keys.arrowdown || 0) - (keys.w || keys.arrowup || 0),
    d = Math.hypot(dx, dz),
    v = (dt * 3.55) / Math.max(1, d);
  g.x = clamp(g.x + dx * v, -6.4, 6.4);
  g.z = clamp(g.z + dz * v, -1.6, 5.45);
  let ang = d > 0.1 ? Math.atan2(dx, dz) : Math.PI;
  g.angle +=
    Math.atan2(Math.sin(ang - g.angle), Math.cos(ang - g.angle)) *
    Math.min(1, dt * 11);

  if (g.t > 68 && g.t < 74) {
    g.x = clamp(g.x + 0.98 * dt, -6.4, 6.4);
    g.story = "8–0. Their bench calls it luck. Move LEFT to resist!";
  }
  if (g.t > 34 && g.t < 38) {
    g.z = Math.max(-1.6, g.z - dt * 0.86);
    g.story = "Penalty denied! Pull BACK from the pitch!";
  }
  let outside = g.z < 0 || g.z > 5 || Math.abs(g.x) > 6;
  g.rage += dt * (1.45 + g.t * 0.012);
  if (outside) {
    g.ref += dt * (g.z < -1 ? 85 : 39);
    g.cause =
      "Invading the pitch in a blazer. No warm-up, no shin pads, no invitation.";
  } else if (g.ref < 100) g.ref = Math.max(0, g.ref - dt * 1.65);
  if (Math.hypot(g.x - g.tx, g.z - g.tz) < 0.89) {
    g.hits++;
    g.tx = (g.tx < 0 ? 1 : -1) * (2 + Math.random() * 3);
    g.tz = 0.95 + Math.random() * 3;
    g.task = ["SIP WATER", "COUNT TO TEN", "DEEP BREATH", "CHECK NOTES"][
      g.hits % 4
    ];
    g.rage = Math.max(0, g.rage - 19);
    beep(675);
    if (g.until < g.t) say("−19 rage · Dignity restored", false);
  }
  if (g.rage >= 100) {
    g.ref = 100;
    g.rage = 32;
    g.action = "rant";
    g.cool = 2.4;
    g.cause =
      "Lost his temper and demanded a parliamentary inquiry into a throw-in.";
    say("This is a constitutional bloody crisis!");
  }
  if (g.ref >= 100 && g.booking <= 0) {
    g.cards++;
    g.booking = 2.6;
    g.ref = 0;
    beep(2100, 0.5);
    if (g.cards === 1) say("Yellow card · One more and you’re off!", false);
  }
  draw(g, dt, Math.min(d, 1), g.angle);
  let scoreboard =
    Math.min(90, Math.floor(g.t)) +
    "′ &nbsp; SWI &nbsp;<b>" +
    g.goals +
    " – 0</b>&nbsp; VIS " +
    (g.cards ? '<span aria-label="Booked" class=card></span>' : "");
  if (g.scoreboard !== scoreboard) {
    $("hud").innerHTML = scoreboard;
    g.scoreboard = scoreboard;
  }
  $("ref").value = g.ref;
  $("rage").value = g.rage;
  let notice =
    '<small style="color:' +
    (outside || g.watch ? "#ff9767" : "#55ffe1") +
    '">' +
    (outside
      ? "Get back inside the dashed box!"
      : g.watch
        ? "Ref watching · Stay calm"
        : "Ref looking away · Safe to clap") +
    "</small><br>" +
    g.story;
  if (notice !== g.notice) {
    $("event").innerHTML = notice;
    g.notice = notice;
  }
  $("line").hidden = g.t > g.until;
  $("clap").disabled = $("rant").disabled = g.cool > 0 || g.booking > 0;
  if (g.cards >= 2) end(false);
  else if (g.t >= 90) end(true);
}
function frame(now) {
  if (!active) return;
  step(Math.max(0, Math.min(0.4, (now - last) / 1000)));
  last = now;
  if (active) raf = requestAnimationFrame(frame);
}

$("start").disabled = $("help").disabled = false;
