// A booking freezes the explanation on the referee's report. Justin refers to
// the final offence, even if Matthew was already on a yellow for something else.
const lines = {
  clap: [
    "Oh, splendid. Absolutely bloody splendid.",
    "Bravo, sir. A triumph of incompetence.",
    "Magnificent. Have you considered refereeing?",
    "One clap for each correct decision. I’ve overdone it.",
    "A standing ovation. Mainly because I can’t believe I’m seeing this.",
    "The Royal Academy of Bollocks will be in touch.",
    "Marvellous. Do you take requests? I’d like a foul.",
    "A round of applause for the only man here with a worse angle than the car park.",
    "Beautifully done. Even the ball looked confused.",
    "My compliments to the gentleman guessing with such authority.",
  ],
  rant: [
    "You absolute, unmitigated buffoon!",
    "I shall be putting this in the bloody minutes.",
    "With the greatest respect, which is bugger all, sit down.",
    "Do lower your voice. The ferry to Gozo has acknowledged your point.",
    "I’ve seen better organisation at a pastizzi counter on a Sunday.",
    "Your tactical genius appears to have escaped through the sunroof.",
    "My dear fellow, you’re a splendid argument for silent football.",
    "You’d appeal for handball at a bloody christening.",
    "Kindly direct your observations into the nearest bin.",
    "Your back four require planning permission. They’ve been stationary for months.",
    "What an exquisite little tantrum. Shall I fetch your high chair?",
    "I’ve had more coherent correspondence from a parking meter.",
  ],
  eight: [
    "You’re eight nil down, you insufferable little bellend!",
    "Eight nil, and you’re appealing for what, precisely? A recount?",
    "It’s eight. Shall I ask the keeper to sign your condolence book?",
    "One more and we’ll have to borrow a digit from the fourth official.",
    "Eight nil. Even your excuses are playing a high line.",
  ],
  rage: [
    "This is a constitutional bloody crisis!",
    "I demand an emergency general meeting. Bring the linesman and a ruler!",
    "I shall write to the President of Malta about that throw-in!",
    "I withdraw my earlier apology in its entirety!",
  ],
};
function remark(bank) {
  let options = lines[bank],
    n = g.quips[bank] ?? Math.floor(Math.random() * options.length);
  g.quips[bank] = (n + 1) % options.length;
  return options[n];
}
const pranks = {
  kick: {
    title: "Kick the water bottle",
    cost: 100,
    duration: 3.9,
    quip: "There! Finally, a decent bloody clearance.",
    reaction: "Fourth official · That’s my water, Matthew.",
    cause: "Punting the fourth official’s water bottle down the touchline.",
  },
  throw: {
    title: "Throw the water bottle",
    red: true,
    duration: 4.2,
    quip: "Would the gentleman care for some refreshment?",
    reaction: "Referee · That went straight at the visitors’ bench!",
    cause: "Hurling a water bottle at the opposition bench.",
  },
  trip: {
    title: "Trip the jogging sub",
    red: true,
    duration: 5.8,
    quip: "Oh dear. Another dive, was it?",
    reaction: "Both benches pile in. The officials break up the brawl.",
    cause: "Tripping a sub during his warm-up and starting a touchline brawl.",
  },
  lecture: {
    title: "Lecture the ħamallu",
    cost: 100,
    duration: 5.4,
    quip: "My dear ħamallu, the H in Ħamrun is quieter than you are.",
    reaction: "Steward · Enough, Professor. Step away from the railing.",
    cause:
      "Delivering an unsolicited etiquette lecture until a steward intervened.",
  },
  whistle: {
    title: "Blow a spare whistle",
    cost: 100,
    duration: 4.6,
    quip: "That’s full time, gentlemen. I’ve a reservation at eight.",
    reaction: "Referee · Give me that whistle. Both teams have stopped!",
    cause: "Attempting to finish the match early with a spare whistle.",
  },
  award: {
    title: "Present the diving award",
    cost: 65,
    duration: 4.2,
    quip: "For services to amateur dramatics, their number nine!",
    reaction: "Number nine takes a bow. His coach reports you.",
    cause: "Hosting a mock awards ceremony for the opposition striker.",
  },
};
function canPlay() {
  return active && g.chat === null && !g.scene && !g.hearing;
}
function mischief() {
  if (!canPlay() || g.booking > 0 || g.cool > 0) return;
  modal(
    "Mischief",
    "Pick your offence. A caution on a yellow sends you straight to Justin’s office.",
    "Back to match",
    resume,
  );
  $("panel").classList.add("pranks");
  for (const [id, p] of Object.entries(pranks)) {
    let b = document.createElement("button");
    b.innerHTML =
      p.title +
      "<small class=" +
      (p.red ? "danger" : "warning") +
      ">" +
      (p.red ? "Straight red" : p.cost === 100 ? "Caution" : "+65 suspicion") +
      "</small>";
    b.onclick = () => {
      resume();
      stage(id);
    };
    $("go").before(b);
  }
}
$("mischief").onclick = mischief;
function stage(id) {
  reset();
  resetView();
  g.sitting = false;
  g.route = null;
  g.action = "";
  g.z = 1.55;
  g.angle = Math.PI;
  g.scene = { id, t: 0, cue: -1 };
  g.until = 0;
  $("game").classList.add("sequence");
  $("strip").hidden = false;
  if (id !== "exit") {
    g.reason = id;
    g.cause = pranks[id].cause;
    g.rage = Math.max(0, g.rage - 42);
  }
  sceneStep(0);
}
function dismiss(straight = false) {
  g.straight = straight;
  g.cards = 2;
  g.booking = 0;
  g.ref = 0;
  g.scoreboard = "";
  $("hud").innerHTML =
    Math.floor(g.t) +
    "′ &nbsp; SWI &nbsp; <b>" +
    g.goals +
    " – 0</b> &nbsp; VIS <span class='card sent'></span>";
  beep(2100, 0.66);
  stage("exit");
}
function sceneStep(dt) {
  const sc = g.scene,
    id = sc.id,
    t = (sc.t += dt),
    p = pranks[id];
  let cue,
    tag,
    caption,
    vocal = false;
  if (id === "exit") {
    cue = t < 2.25 ? 0 : 1;
    tag = cue
      ? "Off down the tunnel"
      : (g.straight ? "Straight red" : "Second yellow") + " · Sent off";
    caption = cue ? "Justin Fenech wants a word. Now." : g.cause;
  } else {
    const delay = id === "trip" ? 1.42 : id === "lecture" ? 1.12 : 0.48;
    cue = t < delay ? 0 : t < delay + 2.17 ? 1 : 2;
    tag = [p.title, "Matthew · Club Secretary", "Touchline"][cue];
    caption =
      cue === 0
        ? id === "trip"
          ? "An opposition sub jogs past the dugout…"
          : id === "lecture"
            ? "Fan · Oi, Buckingham Palace! Sit down!"
            : ""
        : cue === 1
          ? "“" + p.quip + "”"
          : p.reaction;
    vocal = cue === 1;
  }
  if (cue !== sc.cue) {
    sc.cue = cue;
    $("stripTitle").textContent = tag;
    $("stripText").textContent = caption;
    if (vocal) speak(p.quip);
    if (id === "whistle" && cue === 1) beep(2440, 0.72);
    if (cue === 2) beep(1700, 0.33);
    if (id === "exit" && cue === 1 && ambient)
      ambient.gain.value = muted ? 0 : 0.055;
  }
  draw(g, dt, 0, g.angle);
  if (id === "exit") {
    if (t >= 6.7) office();
    return;
  }
  if (t < p.duration) return;
  if (p.red) {
    dismiss(true);
    return;
  }
  g.ref = clamp(g.ref + p.cost, 0, 100);
  g.scene = null;
  $("strip").hidden = true;
  $("game").classList.remove("sequence");
  g.story = p.reaction;
  if (g.ref === 100) book();
  else say("Suspicion +" + p.cost, false);
}
function book() {
  g.cards++;
  g.booking = 2.6;
  g.ref = 0;
  if (g.cards >= 2) {
    dismiss();
    return;
  }
  beep(2100, 0.5);
  const text =
    g.cool > 1 && g.reason !== "dissent" ? g.cause.split("“")[1] : "";
  say(text ? "🟨  “" + text : "Yellow card · One more and you’re off!", false);
}
// Fictional post-match dialogue. The reply changes both the final warning
// and the secretary's next assignment in the match report.
const complaints = {
  kick: "I’ve had a complaint from the fourth official. His bottle’s in the car park and his car’s got a dent. Why the hell are you taking free kicks in loafers?",
  throw:
    "You threw a full bottle at their bench. I’ve just spent twenty minutes apologising to a man with a wet tracksuit and a very dry solicitor. What the hell were you thinking?",
  trip: "You stuck your foot out, flattened their sub and started a bloody brawl. Our physio had to separate two grown men with an ice box. Explain yourself.",
  lecture:
    "A steward had to pull you away from a bloke in the stand. You called him a ħamallu, then spent five minutes correcting his manners. Have you heard yourself?",
  whistle:
    "You blew for full time. Our keeper was halfway to the showers when play restarted. Who the bloody hell appointed you referee?",
  award:
    "I’ve got a complaint about an awards ceremony for diving. You made the entire bench applaud. Is this a football club or the bloody Oscars?",
  clap: "Three slow claps. Then you looked the referee in the eye and did a fourth. I’ve seen the video, Matthew. Don’t you dare tell me your hands were cold.",
  eight:
    "Eight bloody nil, Matthew. Their coach was putting the cones away and you went over to have a go at him. What score would have made you feel safe?",
  rant: "Their entire bench wants a written apology. You’re the club secretary, Matthew. How the hell do you end up in the referee’s book more often than our centre-halves?",
  invasion:
    "What the hell were you doing on the pitch? I checked the team sheet twice. We haven’t signed a winger in a blazer.",
  rage: "You called for a parliamentary inquiry. Into a throw-in. Do you know who’s getting the phone calls on Monday morning? Me, Matthew. Me.",
  dissent:
    "I’ve read the referee’s report. Page two is entirely in quotation marks. Do you have any bloody idea what it costs the club every time you open your mouth?",
};
const defences = {
  kick: "I thought he’d asked me to clear the technical area.",
  throw: "The poor chap looked frightfully dehydrated.",
  trip: "He went down rather theatrically for a man still warming up.",
  lecture: "I was offering a complimentary finishing-school course.",
  whistle: "In my defence, my table was only held for fifteen minutes.",
  award: "His acceptance speech was rather moving.",
  clap: "I thought a fifth would have been excessive.",
  eight: "Nine, Justin. Nine would have done it.",
  rant: "I did preface it with “with the greatest respect”.",
  rage: "There were serious procedural irregularities.",
  invasion: "I was merely inspecting the quality of the turf.",
  dissent: "I’m delighted they got the punctuation right.",
};
function office() {
  active = false;
  reset();
  cancelAnimationFrame(raf);
  if (ambient) ambient.gain.value = 0;
  g.scene = null;
  g.hearing = true;
  $("strip").hidden = $("pause").hidden = true;
  $("office").hidden = false;
  $("game").classList.add("hearing");
  const reason = complaints[g.reason] ? g.reason : "dissent";
  const room = $("office"),
    reply = $("answerJustin"),
    apology =
      "I’m sorry, Justin. I let the club down. I’ll apologise in person.";
  let cheeky = false;
  function page(n) {
    room.className = ["summons", "defence", "warningShot"][n];
    $("officeSpeaker").textContent =
      n === 1 ? "Matthew · Club Secretary" : "Justin Fenech · Club President";
    const words =
      n === 0
        ? complaints[reason]
        : n === 1
          ? cheeky
            ? defences[reason]
            : apology
          : (cheeky
              ? "Wipe that bloody grin off your face. You’re washing all nine sets of bibs and writing the apology by hand. "
              : "Good. You’ll apologise tomorrow, face to face. ") +
            (reason === "trip"
              ? "Start with that lad you tripped. Keep your hands and feet to yourself. "
              : "") +
            "One more red and you’re out of the dugout for the season. Am I clear, Matthew?";
    $("officeWords").textContent = words;
    speak(words, n !== 1);
    reply.hidden = n !== 0;
    $("sorry").textContent = "1   Apologise";
    $("excuse").textContent = "2   “" + defences[reason] + "”";
    $("officeNext").hidden = n === 0;
    $("officeNext").textContent =
      n === 1 ? "Hear Justin’s verdict" : "Yes, President · Match report";
    $("officeNext").onclick = () => {
      if (n === 1) {
        page(2);
        return;
      }
      window.speechSynthesis?.cancel();
      g.hearing = false;
      g.assignment = cheeky
        ? "Handwritten apology and nine sets of bibs to wash."
        : "A personal apology tomorrow morning.";
      $("office").hidden = true;
      $("game").classList.remove("hearing", "sequence");
      end(false);
    };
  }
  $("sorry").onclick = () => {
    cheeky = false;
    page(1);
  };
  $("excuse").onclick = () => {
    cheeky = true;
    page(1);
  };
  page(0);
}
