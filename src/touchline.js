// Distance along the four sides of a 104 m × 66 m pitch, measured from halfway.
const lap = 340,
  wrap = (x) => ((((x + 52) % lap) + lap) % lap) - 52,
  delta = (a, b) => wrap(a - b + 118) - 118;
function sideAt(x) {
  let s = wrap(x);
  if (s < 52) return [0, s, 52, "Main touchline"];
  if (s < 118)
    return [1, s - 85, 33, g?.venue === 0 ? "West goal" : "East goal"];
  if (s < 222) return [2, s - 170, 52, "Far touchline"];
  return [3, s - 255, 33, g?.venue === 0 ? "East goal" : "West goal"];
}
const castList = [
  ["Club chairman", -7.65, 4.65, 2, 0, "sit"],
  ["Team manager", 8.5, 4.65, 3, 0, "sit"],
  ["No. 18 · Striker", 1.7, 4.65, 0, 1, "sit"],
  ["Fourth official", -3.6, 1.3, 4, 3, "idle"],
  ["Swieqi captain", 3.8, 0.25, 0, 1, "idle"],
  ["Opposition coach", 12.35, 1.65, 3, 0, "idle"],
  ["Opposition striker", 8, 0.2, 4, 2, "idle"],
  ["Assistant referee", -12, 0.15, 12, 3, "idle"],
  ["Swieqi keeper", 86.45, 1.2, 11, 4, "idle"],
  ["Club treasurer", 171.45, 2, 2, 0, "idle"],
  ["Opposition keeper", 256.45, 1.3, 13, 5, "idle"],
  ["Referee", 0, -1.6, 0, 3, "idle"],
  ["Assistant coach", -1.7, 4.65, 5, 0, "sit"],
  ["Keeper coach", -3.4, 4.65, 6, 0, "sit"],
  ["Physio", -4.25, 4.65, 7, 0, "sit"],
  ["No. 10 · Playmaker", 3.4, 4.65, 4, 1, "sit"],
  ["No. 14 · Left back", 4.25, 4.65, 8, 1, "sit"],
  ["No. 22 · Winger", 5.1, 4.65, 9, 1, "sit"],
  ["No. 31 · Keeper", 5.95, 4.65, 10, 1, "sit"],
  ["No. 21 · Midfielder", 6.8, 4.65, 11, 1, "sit"],
  ["No. 17 · Forward", 7.65, 4.65, 12, 1, "sit"],
  ["No. 26 · Centre back", -5.95, 4.65, 13, 1, "sit"],
  ["No. 33 · Right back", -6.8, 4.65, 14, 1, "sit"],
  ["Nicky Farrugia", -0.85, 4.65, 16, 0, "sit"],
  ["Liam · Head coach", 0.85, 4.65, 17, 0, "sit"],
];
const seats = [-2.55, 0, 2.55, -5.1],
  seatMates = [12, 23, 2, 14];
const reserves = [2, 15, 16, 17, 18, 19, 20, 21, 22],
  technical = [12, 13, 14],
  benchCrew = [...reserves, ...technical, 0, 1, 23, 24];
function seatPose(i) {
  return i === 23
    ? "relaxed"
    : i === 24
      ? "scan"
      : i === 1
        ? "sit"
        : ["sit", "relaxed", "scan", "nervous", "sit", "relaxed", "scan"][
            i % 7
          ];
}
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
  [
    [
      "Matt, I need the substitution board.",
      "Here. I’ll tell the fourth official.",
      "I’ve put his IQ on it. Hold it up.",
      "He’s asking why both sides say zero.",
    ],
  ],
  [
    [
      "Will you leave the keeper alone at corners?",
      "Of course. Let him concentrate.",
      "He flaps more than the bloody flag. Shall we tether him?",
      "That’s my son, Matthew.",
    ],
  ],
  [
    [
      "Are you actually injured or just wasting time?",
      "A touch of cramp. I’ll sit down.",
      "I’ve strained my dignity carrying this bloody club.",
      "Ice it. For the rest of the season.",
    ],
  ],
  [
    [
      "Shall I warm up, Matt?",
      "Yes, we need a little invention.",
      "Try inventing a pass that finds a team-mate.",
      "I’ll aim for the technical area.",
    ],
  ],
  [
    [
      "Their right winger’s quick, isn’t he?",
      "Show him onto his weaker foot.",
      "You’d know. You’ve watched him disappear often enough.",
      "Fancy a race in those brogues?",
    ],
  ],
  [
    [
      "I can beat their full back.",
      "Good lad. Get the ball across early.",
      "You couldn’t beat an egg with a bloody whisk.",
      "Manager says you’re on omelette duty.",
    ],
  ],
  [
    [
      "Any advice for the shoot-out?",
      "Stand tall. Wait for the kick.",
      "Take a book. At this rate their penalty lands on Tuesday.",
      "The referee wants a word about your timing.",
    ],
  ],
  [
    [
      "They’re man-marking me already.",
      "Drag him wide and make room.",
      "How touching. Someone’s finally noticed you.",
      "I’ll put you down as my emergency contact.",
    ],
  ],
  [
    [
      "The lino says my first touch is poor.",
      "Let the ball do the talking.",
      "He can see that from here but missed an entire handball?",
      "That’s him coming over now.",
    ],
  ],
  [
    [
      "Should we hold a high line?",
      "Yes, step up together.",
      "By all means. Bring a chair for their permanently offside striker.",
      "He’d like the one you’re about to vacate.",
    ],
  ],
  [
    [
      "Their coach says I look nervous.",
      "Watch his winger and you’ll be fine.",
      "His tactics are on a napkin. I’d be nervous eating there.",
      "He’s just asked for your table number.",
    ],
  ],
  [
    [
      "Matt, did Inter really ask for my match report? I sent it recorded delivery.",
      "No, Nick. I’m sorry. How much was the postage?",
      "I said send it to Inter. You’ve sent it to the internet.",
      "Funny. I put your name on the invoice.",
      "Two euros. And a Juventus stamp. I’ll call us even.",
    ],
    [
      "Keep it down, Matt. I’m counting the subs.",
      "Nine, Nick. I’ve checked your sheet.",
      "Nine. Ten if Juventus get their usual penalty.",
      "I counted you too. You’re always first down the tunnel.",
      "Cheers. Keep an eye on number 14 for me.",
    ],
    [
      "Your Inter mug’s under the bench. I washed it.",
      "You’re a gentleman, Nick. Even for a Juventino.",
      "I wondered why it smelled of Turin and disappointment.",
      "That’s your coffee, Matt. I haven’t put any in yet.",
      "I’ve put the handle on the left. In case you start clapping.",
    ],
  ],
  [
    [
      "Matt, I’ve called a change three times. My winger can only hear you.",
      "Sorry, Liam. I’ll get him ready.",
      "I do project beautifully, don’t I?",
      "He needs a number. You need a seat.",
      "Good. Get the board and stay by me.",
    ],
    [
      "If those two square up again, you stay here. Understood?",
      "Understood. You take the lads, I’ll get the official.",
      "Shall I take my blazer off, just in case?",
      "You’ll be taking it home. I’m here to coach, Matt.",
      "Exactly. We get our lads out of it. No pushing.",
    ],
    [
      "What did I say about coaching from the bench?",
      "One voice. Yours. Quite right.",
      "I assumed that was directed at the chap losing eight nil.",
      "It’s directed at the chap blocking my view.",
      "Thank you. Watch the far post with me.",
    ],
  ],
];
function nearby() {
  if (g.sitting) return seatMates[g.seatIndex];
  let best = Infinity,
    id = 0;
  castList.forEach((p, i) => {
    if (p[5] === "field") return;
    let d = Math.hypot(delta(p[1], g.x), p[2] - g.z);
    if (d < best) {
      best = d;
      id = i;
    }
  });
  return id;
}
function sit(index) {
  if (!canPlay()) return;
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
      "Beside the coach",
      () => take(0),
    );
    for (let [i, label] of [
      [1, "Between Nicky and Liam"],
      [2, "Beside the players"],
      [3, "Beside the physio"],
      [-1, "Keep standing"],
    ]) {
      let b = document.createElement("button");
      b.textContent = label;
      b.onclick = () => (i < 0 ? resume() : take(i));
      $("panel").append(b);
    }
  } else take(index);
  function take(i) {
    resetView();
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
  if (!canPlay()) return;
  modal(
    "Walk the ground",
    "Choose a destination. Steer at any time to take control.",
    "Home bench",
    () => go(0),
  );
  for (let [label, x] of [
    ["Away bench", 11],
    ["East goal", g.venue === 0 ? 255 : 85],
    ["Far side", 170],
    ["West goal", g.venue === 0 ? 85 : 255],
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
  if (!canPlay() || g.booking > 0) return;
  const person = castList[i];
  let [opening, polite, sharp, reply, kind] = nextExchange(i);
  if (person[5] === "field")
    opening =
      (company.home.includes(i) ? "Swieqi" : "Visitors") + " · " + opening;
  if (i === 5 && g.goals === 8 && !g.quips.eightReply) {
    g.quips.eightReply = true;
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
  $("speaker").className = i === 23 ? "nick" : i === 24 ? "liam" : "";
  $("speaker").textContent = person[0];
  $("words").textContent = opening;
  $("nice").textContent = "1   “" + polite + "”";
  $("rude").textContent = "2   “" + sharp + "”";
  $("nice").hidden = $("rude").hidden = false;
  $("continue").hidden = true;
  function answer(risky) {
    if (g.answered) return;
    g.answered = true;
    if (i === 23 && risky && /Inter|Turin|Juventus/.test(sharp))
      g.nickPrank = true;
    if (i === 24 && risky) g.coachClash = true;
    g.sceneTime = 0;
    g.rage = Math.max(0, g.rage - (risky ? 39 : 18));
    let cost =
      i === 23
        ? -15
        : risky
          ? i === 11 || i === 3 || i === 7
            ? 100
            : g.watch
              ? 62
              : 30
          : -15;
    g.ref = clamp(g.ref + cost, 0, 100);
    if (risky && i !== 23) {
      g.reason = i === 5 && g.goals === 8 ? "eight" : "dissent";
      g.cause =
        "Dissent towards the " + person[0].toLowerCase() + ". “" + sharp + "”";
    }
    say(risky ? sharp : polite);
    g.until = 0;
    $("nice").hidden = $("rude").hidden = true;
    $("continue").hidden = false;
    $("words").textContent = risky
      ? reply
      : kind ||
        [
          "Fair enough, Matthew.",
          "Very diplomatic. Are you feeling all right?",
          "See? That’s all I was asking.",
        ][g.chats % 3];
    $("continue").textContent =
      (i === 23 ? "Quiet banter" : risky ? "Suspicion +" + cost : "Rage −18") +
      "  ·  Back to match";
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

// A second route into bench conversations makes every seat reachable on touch.
function squad() {
  if (!canPlay() || g.booking > 0) return;
  modal(
    "Matchday squad",
    "Pick someone for a word at the next break in play.",
    "Back to match",
    resume,
  );
  $("panel").classList.add("roster");
  for (let [label, ids] of [
    ["At the dugout", [23, 24, 0, 1, 9]],
    ["Match officials", [11, 3, 7]],
    ["Reserves · 9", reserves],
    ["Technical staff", technical],
    ["Swieqi", [4, 8]],
    ["Visitors", company.opposition],
    ["Around the ground", company.crew],
    ["Swieqi · On the pitch", company.home],
    ["Visitors · On the pitch", company.away],
  ]) {
    const heading = document.createElement("h3");
    heading.textContent = label;
    const list = document.createElement("div");
    list.className = "portraits";
    $("go").before(heading, list);
    for (let i of ids) {
      const [name, , , id, kit] = castList[i];
      const b = document.createElement("button"),
        thumb = document.createElement("canvas");
      thumb.width = 192;
      thumb.height = 120;
      const portrait = () =>
        Cast.draw(
          thumb.getContext("2d"),
          96,
          407,
          218,
          id,
          "idle",
          i * 0.07,
          i % 2 ? 0.26 : -0.26,
          kit,
          0.03,
          castList[i][6],
        );
      if (i === 23 || i === 24) {
        const photo = document.createElement("div");
        photo.className = "staffFace " + (i === 24 ? "liam" : "");
        b.append(photo, name);
      } else {
        b.append(thumb, name);
        if (i > 24 && typeof IntersectionObserver !== "undefined") {
          let observer = new IntersectionObserver(
            (e) => {
              if (e[0].isIntersecting) {
                portrait();
                observer.disconnect();
              }
            },
            { root: $("panel"), rootMargin: "140px" },
          );
          observer.observe(thumb);
        } else portrait();
      }
      b.onclick = () => {
        resume();
        chat(i);
      };
      list.append(b);
    }
  }
}
$("squad").onclick = squad;
