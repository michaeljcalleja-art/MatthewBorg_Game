// Distance along the four sides of a 104 m × 66 m pitch, measured from halfway.
const lap = 340,
  wrap = (x) => ((((x + 52) % lap) + lap) % lap) - 52,
  delta = (a, b) => wrap(a - b + 118) - 118;
function sideAt(x) {
  let s = wrap(x);
  if (s < 52) return [0, s, 52, "Main touchline"];
  if (s < 118) return [1, s - 85, 33, "East goal"];
  if (s < 222) return [2, s - 170, 52, "Far touchline"];
  return [3, s - 255, 33, "West goal"];
}
const castList = [
  ["Club chairman", -0.85, 4.65, 2, 0, "sit"],
  ["Team manager", 0.85, 4.65, 3, 0, "sit"],
  ["Swieqi substitute", 2.55, 4.65, 0, 1, "sit"],
  ["Fourth official", -3.6, 1.3, 4, 3, "idle"],
  ["Swieqi captain", 3.8, 0.25, 0, 1, "idle"],
  ["Opposition coach", 12.35, 1.65, 3, 0, "idle"],
  ["Opposition striker", 8, 0.2, 4, 2, "idle"],
  ["Assistant referee", -12, 0.15, 0, 3, "idle"],
  ["Swieqi keeper", 86.45, 1.2, 0, 1, "idle"],
  ["Club treasurer", 171.45, 2, 2, 0, "idle"],
  ["Opposition keeper", 256.45, 1.3, 4, 2, "idle"],
  ["Referee", 0, -1.6, 0, 3, "idle"],
];
const seats = [-2.55, 0, 1.7];
const exchanges = [
  [
    [
      "Did you put “referee is a pillock” in the official minutes?",
      "I’ll amend it to “a difference of opinion”.",
      "I’ll underline it and have it notarised.",
      "Lovely. I’ll tell the lawyer to keep Saturday free.",
    ],
    [
      "The league wants a written apology by Monday.",
      "I’ll get the good stationery.",
      "Would they accept a framed photograph of my arse?",
      "I’m taking the club stamp off you.",
    ],
    [
      "We’ve had a quote for a padded seat. Interested?",
      "Yes. The bench has done wonders for my blood pressure.",
      "Put it in the disciplinary hearing room. I’m there more often.",
      "They already know your tea order.",
    ],
  ],
  [
    [
      "Matt, can you give the lads a word of encouragement?",
      "Chins up, gentlemen. Keep the ball moving.",
      "Score another or I’m coming on in these bloody loafers.",
      "That’s certainly got them running.",
    ],
    [
      "Stop writing a resignation letter every time we lose possession.",
      "Quite right. I’ll save it as a draft.",
      "It’s yours, actually. Sign at the bottom.",
      "You’ve even had it laminated.",
    ],
  ],
  [
    [
      "Boss, am I going on or am I here to hold your jacket?",
      "Get warm. I’ll have a word with the manager.",
      "You’re marking the fourth official. Take him out of the game.",
      "He heard that, Matt.",
    ],
    [
      "Can I borrow your phone? Mum wants to know if I’m playing.",
      "Here. Tell her I’m rooting for you.",
      "Tell her to bring boots. We’re short at left-back.",
      "She’s got a better left foot than you have.",
    ],
  ],
  [
    [
      "Was that applause for the decision, Mr Secretary?",
      "For your composure under considerable pressure.",
      "No, for finally getting the whistle out of your backside.",
      "I can write rather quickly, you know.",
    ],
    [
      "One more step and I’ll have to report you.",
      "I shall stand here like a very expensive bollard.",
      "Fetch a tape measure, you officious little terrier.",
      "That’s going in quotation marks.",
    ],
    [
      "Why have you brought a folder marked “Exhibit A”?",
      "Just the team sheet. Nothing sinister.",
      "It’s a pop-up book explaining handball.",
      "I’m afraid you’ve just made Exhibit B.",
    ],
  ],
  [
    [
      "Skipper here. What do I say to the ref?",
      "Ask him politely to watch the holding.",
      "Ask if his guide dog fancies a run on the wing.",
      "I’ll paraphrase that. Extensively.",
    ],
    [
      "They’re pulling my shirt at every corner.",
      "Let the referee know before the next one.",
      "Send them an invoice. That’s bespoke polyester.",
      "I’ll put VAT on it.",
    ],
  ],
  [
    [
      "You lot have been awfully lucky today.",
      "We’ve had the rub of the green, I grant you.",
      "Lucky? Your back four have the structural integrity of a trifle.",
      "At least our secretary lasts the full ninety.",
    ],
    [
      "Is that accent from London or the Sliema ferry?",
      "A little of both. Lovely crossing, isn’t it?",
      "It’s from the finishing school that rejected you.",
      "Ferry it is, then.",
    ],
  ],
  [
    [
      "Your centre-half hasn’t won a header all afternoon.",
      "I’ll pass on your detailed analysis.",
      "Neither have you. You’ve spent it horizontal.",
      "Ref! He’s doing it again!",
    ],
    [
      "That was a penalty all day, mate.",
      "We’ll let the referee decide.",
      "An exquisite dive. Do you do weddings?",
      "Only if your keeper catches the bouquet.",
    ],
  ],
  [
    [
      "Do you know the offside law, Matthew?",
      "Second-last opponent, moment the ball is played. Shall we carry on?",
      "Yes. Shall I explain it using your little flag?",
      "Keep your hands off the flag.",
    ],
    [
      "My flag went up. What more do you want?",
      "Fair point. I missed it from here.",
      "Preferably during the same calendar year.",
      "I’ll make a note of the time.",
    ],
  ],
  [
    [
      "I haven’t touched the ball for twenty minutes.",
      "Stay sharp. I’ll bring water.",
      "Bring a deckchair next week.",
      "Can I borrow yours when you’re sent off?",
    ],
  ],
  [
    [
      "Another fine comes out of the Christmas party fund.",
      "I’ll behave. The lads deserve a good night.",
      "Cancel the prosecco. I’ve got a point to make.",
      "I’m moving the party to the car park.",
    ],
  ],
  [
    [
      "Can you stop standing behind my goal?",
      "Of course. Best of luck.",
      "I’m just checking whether the net needs replacing.",
      "Go and count your own goals.",
    ],
  ],
  [
    [
      "Anything you’d like to say to me, Matthew?",
      "A beautifully ironed shirt, referee. Carry on.",
      "Yes. Who exactly is refereeing this bloody match?",
      "You can see the colour of the card from there, I trust.",
    ],
    [
      "I heard the slow clap.",
      "My hands were cold. My sincerest apologies.",
      "Excellent. That’s one sense working.",
      "I heard that too.",
    ],
    [
      "Is there a problem with my timekeeping?",
      "No problem. I’ll reset my watch.",
      "Your watch appears to be on a different geological timescale.",
      "I can always add another six minutes.",
    ],
  ],
];
function nearby() {
  if (g.sitting) return [0, 1, 2][g.seatIndex];
  let best = Infinity,
    id = 0;
  castList.forEach((p, i) => {
    let d = Math.hypot(delta(p[1], g.x), p[2] - g.z);
    if (d < best) {
      best = d;
      id = i;
    }
  });
  return id;
}
function sit(index) {
  if (!active) return;
  if (g.sitting) {
    g.sitting = false;
    g.z = 2.15;
    g.angle = Math.PI;
    reset();
    return;
  }
  if (index === undefined) {
    modal(
      "Take a seat",
      "Pick your spot in the home dugout. Sitting slows the rise in rage.",
      "Quiet end",
      () => take(0),
    );
    for (let [i, label] of [
      [1, "Beside the chairman"],
      [2, "Beside the players"],
      [-1, "Keep standing"],
    ]) {
      let b = document.createElement("button");
      b.textContent = label;
      b.onclick = () => (i < 0 ? resume() : take(i));
      $("panel").append(b);
    }
  } else take(index);
  function take(i) {
    g.seatIndex = i;
    g.x = seats[i];
    g.z = 4.65;
    g.sitting = true;
    g.angle = Math.PI;
    g.action = "";
    g.route = null;
    resume();
  }
}
function travel() {
  if (!active) return;
  modal(
    "Walk the ground",
    "Choose a destination. Steer at any time to take control.",
    "Home bench",
    () => go(0),
  );
  for (let [label, x] of [
    ["Away bench", 11],
    ["East goal", 85],
    ["Far side", 170],
    ["West goal", 255],
    ["Stay here", null],
  ]) {
    let b = document.createElement("button");
    b.textContent = label;
    b.onclick = () => go(x);
    $("panel").append(b);
  }
  function go(x) {
    if (g.sitting && x !== null) {
      g.sitting = false;
      g.z = 2.65;
    }
    g.route = x;
    resume();
  }
}
function chat(i = nearby()) {
  if (!active || g.booking > 0 || g.chat !== null) return;
  const person = castList[i],
    lines = exchanges[i];
  let n = g.turns[i] ?? Math.floor(Math.random() * lines.length);
  g.turns[i] = (n + 1) % lines.length;
  let [opening, polite, sharp, reply] = lines[n];
  if (i === 5 && g.goals === 8) {
    opening = "Eight lucky goals. You’ve been absolutely gifted this.";
    polite = "Quite. Shall we leave it at eight?";
    sharp = "Eight nil, and your best defender is the bloody crossbar.";
    reply = "Referee! He’s come all the way over to tell me that!";
  }
  reset();
  g.chat = i;
  g.until = 0;
  g.sceneTime = 0;
  $("game").classList.add("chatting");
  $("dialogue").hidden = false;
  $("speaker").textContent = person[0];
  $("words").textContent = opening;
  $("nice").textContent = "1   “" + polite + "”";
  $("rude").textContent = "2   “" + sharp + "”";
  $("nice").hidden = $("rude").hidden = false;
  $("continue").hidden = true;
  function answer(risky) {
    if (g.answered) return;
    g.answered = true;
    g.sceneTime = 0;
    g.rage = Math.max(0, g.rage - (risky ? 39 : 18));
    let cost = risky
      ? i === 11 || i === 3 || i === 7
        ? 100
        : g.watch
          ? 62
          : 30
      : -15;
    g.ref = clamp(g.ref + cost, 0, 100);
    g.cause =
      "Dissent towards the " + person[0].toLowerCase() + ". “" + sharp + "”";
    say(risky ? sharp : polite);
    g.until = 0;
    $("nice").hidden = $("rude").hidden = true;
    $("continue").hidden = false;
    $("words").textContent = risky
      ? reply
      : [
          "Fair enough, Matthew.",
          "Very diplomatic. Are you feeling all right?",
          "See? That’s all I was asking.",
        ][g.chats % 3];
    $("continue").textContent =
      (risky ? "Suspicion +" + cost : "Rage −18") + "  ·  Back to match";
  }
  $("nice").onclick = () => answer(false);
  $("rude").onclick = () => answer(true);
  $("continue").onclick = () => {
    g.chat = null;
    g.answered = false;
    g.chats++;
    $("game").classList.remove("chatting");
    $("dialogue").hidden = true;
    reset();
  };
}
$("sit").onclick = () => sit();
$("talk").onclick = () => chat();
$("walk").onclick = travel;
