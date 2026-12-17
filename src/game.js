const $ = (id) => document.getElementById(id),
  clamp = (n, l, h) => Math.min(h, Math.max(l, n));
let raf, ambient;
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
  if (vocal) speak(msg);
}
function speak(msg, president = false) {
  if (!muted && window.speechSynthesis) {
    speechSynthesis.cancel();
    let u = new SpeechSynthesisUtterance(msg);
    u.lang = "en-GB";
    u.pitch = president ? 0.74 : 0.94;
    u.rate = president ? 1.06 : 1;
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
  if (muted) {
    window.speechSynthesis?.cancel();
    if (ambient) ambient.gain.value = 0;
  }
  audioIcon();
  beep(550);
};
$("full").onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    if (active) pauseGame();
    else if (!g?.hearing)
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
  $("panel").className = "";
  $("panel").scrollTop = 0;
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
  $("office").hidden = true;
  document.body.append($("nav"));
}
$("help").onclick = () =>
  modal(
    "How to play",
    "Survive 90 match minutes in 90 seconds. Use <b>WASD, arrows or the joystick</b> to move Matthew. Keep off the playing surface. Follow the mint marker to cool down.<br><br><b>E · Sit or stand</b> at the dugout. <b>T · Talk</b> to the nearest person. Choose a reply with 1 or 2. <b>G · Walk</b> to a spot around the ground.<br><br><b>C · Clap</b> or <b>B · Berate</b> to vent. Wait until the ref looks away. He can still hear you shout!<br><br>Press <b>M · Mischief</b> for more ways to get into trouble. Two cautions or one red means a trip to the president’s office. There, drag to look around, tap a speaker or use <b>V · Wide</b> and <b>F · Report</b>. Full rage triggers an outburst. Full suspicion earns a caution.<br><br>Drag the view or hold Q/R to orbit. Press V or tap 360° for a hands-free spin. Press again to reset. <b>F · Squad</b> lets you speak to both teams, the officials or anyone around the ground. Esc pauses play.",
    "Kick off",
    choose,
    true,
  );
function choose() {
  if ($("start").textContent !== "Kick off") {
    home();
    return;
  }
  modal(
    "Choose a ground",
    "Play as Matthew, club secretary. Explore the ground, talk to the benches and avoid a second yellow.",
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
  if (typeof Hearing !== "undefined") Hearing.stop();
  if (!draw) draw = pitch();
  $("game").classList.remove("chatting", "sequence", "hearing");
  $("office").hidden = $("strip").hidden = true;
  $("dialogue").hidden = true;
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
    scene: null,
    hearing: false,
    quips: {},
    reason: "",
    view: false,
    yaw: 0,
    auto: false,
    surprises: [
      2 + Math.floor(Math.random() * 3),
      6 + Math.floor(Math.random() * 3),
      10,
    ],
    chat: null,
    turns: {},
    chats: 0,
    route: null,
    sitting: true,
    seatIndex: 1,
    sceneTime: 0,
    answered: false,
    x: 0,
    z: 4.65,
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
    story: "Talk to Nicky or open Squad to call someone over.",
    cause: "",
    hits: 0,
    venue,
  };
  resetView();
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
      "<br><br>Move into the rings to lower rage. Walk around the perimeter or sit with the team. Hold Shift to run. Clap when the ref looks away. Berating always raises suspicion.",
    "Resume",
    resume,
    true,
  );
  if (typeof Look !== "undefined") {
    let b = document.createElement("button");
    b.textContent = "Graphics settings";
    b.onclick = Look.panel;
    $("back").before(b);
  }
}
$("pause").onclick = pauseGame;
function reset() {
  keys = {};
  orbitPointer = null;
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
  if (
    g?.hearing &&
    !e.ctrlKey &&
    !e.metaKey &&
    !e.altKey &&
    typeof Hearing !== "undefined" &&
    Hearing.key(k)
  ) {
    e.preventDefault();
    return;
  }
  if (e.repeat) return;
  if (g?.hearing) {
    if (!$("answerJustin").hidden && (k === "1" || k === "2")) {
      e.preventDefault();
      $(k === "1" ? "sorry" : "excuse").click();
    } else if (k === "enter" && !$("officeNext").hidden) {
      e.preventDefault();
      $("officeNext").click();
    }
    return;
  }
  if (k === "escape") {
    if (active) pauseGame();
    else if (!$("game").hidden && $("go")?.textContent === "Resume") resume();
  }
  if (!active || e.ctrlKey || e.metaKey || e.altKey) return;
  if (g.scene) return;
  if (g.chat !== null) {
    if (k === "1" && !g.answered) $("nice").click();
    if (k === "2" && !g.answered) $("rude").click();
    if (k === "enter" && g.answered) {
      e.preventDefault();
      $("continue").click();
    }
    return;
  }
  if (k === "m") return mischief();
  if (k === "v") return toggleView();
  if (k === "f") return squad();
  if (k === "e") return sit();
  if (k === "t") return chat();
  if (k === "g") return travel();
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
  if (drag !== null || !canPlay()) return;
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
  if (!canPlay() || g.cool > 0 || g.booking > 0) return;
  let clap = k === "c";
  g.action = clap ? "clap" : "rant";
  g.cool = 2.4;
  g.rage = Math.max(0, g.rage - (clap ? 24 : 50));
  g.ref += clap ? (g.watch ? 57 : 0) : g.watch ? 100 : 29;
  g.reason = clap ? "clap" : g.goals === 8 ? "eight" : "rant";
  const quip = remark(g.reason);
  g.cause =
    (clap
      ? "Sarcastic applause. "
      : g.goals === 8
        ? "Berating the opposition bench at 8–0. "
        : "Dissent. ") +
    "“" +
    quip +
    "”";
  say(quip);
}
function end(win) {
  beep(win ? 1750 : 290, 0.65);
  modal(
    win ? "Against all odds" : "Sent off!",
    win
      ? "Matthew has completed 90 minutes. The disciplinary committee has cancelled lunch."
      : "<b>" +
          Math.floor(g.t) +
          (g.straight ? "′ · STRAIGHT RED" : "′ · SECOND YELLOW") +
          "</b><br>" +
          g.cause +
          "<br><br><b>Justin’s verdict</b><br>" +
          g.assignment,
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
    (g.hits === 1 ? " cool-down · " : " cool-downs · ") +
    g.chats +
    (g.chats === 1 ? " conversation" : " conversations");
}
function step(dt) {
  if (g.scene) {
    sceneStep(dt);
    return;
  }
  if (g.hearing) return;
  if (g.chat !== null) {
    g.sceneTime += dt;
    draw(g, dt, 0, g.angle);
    return;
  }
  updateView(dt);
  if (g.ref >= 100 && g.booking <= 0) {
    book();
    if (g.scene) return;
  }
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
    if (g.goals !== a[1]) g.lastGoal = g.t;
    g.goals = a[1];
    g.story = a[2];
    g.rage += g.t < 60 ? 16 : 23;
    if (g.surprises.includes(g.next) && g.booking <= 0) {
      chat(
        g.next === 10
          ? 5
          : g.next >= 5
            ? g.cards || g.ref > 40
              ? 24
              : [4, 6, 23, 24, 25, 29][Math.floor(Math.random() * 6)]
            : [3, 11, 23, 24, 12, 15][Math.floor(Math.random() * 6)],
      );
      return;
    }
    beep(1150);
  }
  g.watch = g.booking > 0 || g.t % 7 < (g.t < 60 ? 3.9 : 5);
  let dx =
      jx + (keys.d || keys.arrowright || 0) - (keys.a || keys.arrowleft || 0),
    dz = jz + (keys.s || keys.arrowdown || 0) - (keys.w || keys.arrowup || 0),
    d = Math.hypot(dx, dz);
  if (d > 0.1) {
    g.route = null;
    if (g.view) {
      g.auto = false;
      const a = Math.cos(g.yaw),
        b = Math.sin(g.yaw);
      [dx, dz] = [dx * a + dz * b, -dx * b + dz * a];
    }
  }
  if (g.sitting && d > 0.2) {
    g.sitting = false;
    g.z = 2.15;
  }
  if (g.route !== null) {
    dx = delta(g.route, g.x);
    dz = 2.6 - g.z;
    d = Math.hypot(dx, dz);
    if (d < Math.max(0.25, dt * 5.5)) {
      g.x = g.route;
      g.z = 2.6;
      g.route = null;
      d = dx = dz = 0;
    }
  }
  let v =
    (dt * (g.route !== null ? 5.5 : keys.shift ? 4.5 : 2.2)) / Math.max(1, d);
  if (!g.sitting) {
    g.x = wrap(g.x + dx * v);
    g.z = clamp(g.z + dz * v, -1.6, g.x > -8.3 && g.x < 15 ? 3.75 : 5.25);
  }
  let ang = d > 0.1 ? Math.atan2(dx, dz) : g.angle;
  g.angle +=
    Math.atan2(Math.sin(ang - g.angle), Math.cos(ang - g.angle)) *
    Math.min(1, dt * 11);
  if (!g.sitting && g.route === null && Math.abs(g.x) < 6) {
    if (g.t > 68 && g.t < 74) {
      g.x = clamp(g.x + 0.98 * dt, -6.4, 6.4);
      g.story = "8–0. Their bench calls it luck. Move LEFT to resist!";
    }
    if (g.t > 34 && g.t < 38) {
      g.z = Math.max(-1.6, g.z - dt * 0.86);
      g.story = "Penalty denied! Pull BACK from the pitch!";
    }
  }
  let outside = g.z < -1;
  if (g.sitting) g.rage = Math.max(0, g.rage - 1.85 * dt);
  let who = nearby();
  let label = g.sitting ? "Stand · E" : "Sit · E";
  if ($("sit").textContent !== label) $("sit").textContent = label;
  $("talk").disabled = $("squad").disabled = g.booking > 0;
  $("squad").hidden = false;
  $("mischief").disabled = g.cool > 0 || g.booking > 0;
  let destination =
    g.route === null
      ? g.sitting
        ? "Home dugout"
        : sideAt(g.x)[3]
      : "Walking · " + Math.ceil(Math.abs(delta(g.route, g.x))) + " m";
  let tag = destination + "  /  " + castList[who][0];
  if ($("zone").textContent !== tag) $("zone").textContent = tag;
  if (!g.sitting && Math.abs(delta(g.tx, g.x)) > 12) {
    g.tx = wrap(g.x + 3);
    g.tz = 1.5;
  }

  g.rage += dt * (1.45 + g.t * 0.012);
  if (outside) {
    g.reason = "invasion";
    g.ref += dt * 65;
    g.cause =
      "Invading the pitch in a blazer. No warm-up, no shin pads, no invitation.";
  } else if (g.ref < 100) g.ref = Math.max(0, g.ref - dt * 1.65);
  if (!g.sitting && Math.hypot(delta(g.x, g.tx), g.z - g.tz) < 0.89) {
    g.hits++;
    g.tx = wrap(g.x + (g.hits % 2 ? 1 : -1) * (4 + Math.random() * 2));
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
    g.reason = "rage";
    const outburst = remark("rage");
    g.cause = "Lost his temper. “" + outburst + "”";
    say(outburst);
  }
  if (g.ref >= 100 && g.booking <= 0) {
    book();
    if (g.scene) return;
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
      ? "Get off the pitch!"
      : g.watch
        ? "Ref watching · Stay calm"
        : "Ref looking away · Safe to clap") +
    "</small><br>" +
    (g.booking > 0
      ? "Liam · Matt! My players are watching you. Sit down."
      : g.cool > 1.5 && g.ref > 25
        ? "Liam · Pack it in. I’m trying to make a change."
        : g.story);
  if (notice !== g.notice) {
    $("event").innerHTML = notice;
    g.notice = notice;
  }
  $("line").hidden = g.t > g.until;
  $("clap").disabled = $("rant").disabled = g.cool > 0 || g.booking > 0;
  if (g.t >= 90) end(true);
}
function frame(now) {
  if (!active) return;
  step(Math.max(0, Math.min(0.4, (now - last) / 1000)));
  last = now;
  if (active) raf = requestAnimationFrame(frame);
}

$("help").disabled = false;
function loadCast() {
  $("start").disabled = true;
  $("start").textContent = "Loading squad…";
  $("venue").onclick = null;
  Cast.prepare()
    .then(() => {
      $("start").textContent = "Kick off";
      $("start").onclick = choose;
      $("venue").onclick = choose;
      $("start").disabled = false;
    })
    .catch(() => {
      $("start").textContent = "Retry loading";
      $("start").disabled = false;
      $("start").onclick = loadCast;
    });
}
loadCast();
