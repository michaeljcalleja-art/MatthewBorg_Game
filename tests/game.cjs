const fs = require("node:fs"),
  assert = require("node:assert/strict");
const els = {},
  document = {
    getElementById(id) {
      return (els[id] ??= {
        style: {},
        classList: { add() {}, remove() {} },
        append() {},
        before() {},
        querySelector() {
          return {};
        },
        click() {
          this.onclick();
        },
      });
    },
    createElement() {
      return {};
    },
  };
const innerWidth = 900,
  window = {},
  requestAnimationFrame = () => 1,
  cancelAnimationFrame = () => {},
  Cast = { prepare: async () => {} };
let onkeydown, onkeyup;
function pitch() {
  return () => {};
}
eval(
  ["game", "touchline", "voices", "incidents", "camera"]
    .map((p) => fs.readFileSync("src/" + p + ".js", "utf8"))
    .join("\n") +
    `
start()
assert(g.sitting)
onkeydown({key:'a'});step(.1);assert(g.x<0&&!g.sitting)
releaseStick();assert(keys.a);onkeyup({key:'a'})
pauseGame();assert(!active);resume();assert(active)
for(let i=0;i<seats.length;i++){
 sit(i);assert.equal(g.x,seats[i]);assert.equal(nearby(),seatMates[i]);sit();assert(!g.sitting)
}
console.log('Movement, pause, stand and four seats passed')
for(let i=0;i<castList.length;i++){
 chat(i);let t=g.t;step(.1);assert.equal(g.t,t);assert.equal(g.chat,i)
 els.nice.click();els.continue.click();assert.equal(g.chat,null)
}
assert.equal(g.chats,54)
chat(3);els.rude.click();els.continue.click();step(.1);assert.equal(g.cards,1)
console.log('All speakers, match clock and dissent passed')
start();g.surprises=[];sit();g.route=85
for(let i=0;i<180;i++)step(.1)
assert.equal(g.x,85);assert.equal(nearby(),8);assert.equal(g.route,null)
assert.equal(delta(-51,287),2);assert.equal(delta(287,-51),-2)
console.log('Travel and perimeter wrap passed')
start();g.surprises=[];step(.05);vent('b');step(.05);assert.equal(g.cards,1)
for(let i=0;i<60;i++)step(.05);vent('b');step(.05);assert.equal(g.cards,2);assert.equal(g.scene.id,"exit");assert(!g.straight);
function hearing(reason,sharp){
 const before=g.t;for(let i=0;i<115&&active;i++)step(.1)
 assert(g.hearing&&!active);assert.equal(g.t,before);assert.equal(els.officeWords.textContent,complaints[reason]);
 assert(els.officeSpeaker.textContent.includes("Justin Fenech"));
 els[sharp?"excuse":"sorry"].click();assert.equal(els.office.className,"defence");
 if(sharp)assert.equal(els.officeWords.textContent,defences[reason]);
 els.officeNext.click();assert.equal(els.office.className,"warningShot");assert(els.officeWords.textContent.includes("season"));
 els.officeNext.click();assert(!g.hearing);assert(els.office.hidden);
 assert(g.assignment.includes(sharp?"bibs":"personal"))
}
hearing("rant",false);
console.log("Two cautions, tunnel, office and apology passed")
start();chat(23);els.rude.click();els.continue.click();assert.equal(g.ref,0);
g.cards=1;chat(23);assert(els.words.textContent.includes("yellow"));els.nice.click();els.continue.click()
chat(24);assert(els.words.textContent.includes("watching you"));els.nice.click();els.continue.click()
stage("trip");dismiss(true);sceneStep(2.4);assert(els.stripTitle.textContent.includes("Liam"));assert(els.stripText.textContent.includes("fight"))
sceneStep(1.5);assert(els.stripTitle.textContent.includes("Matthew"));sceneStep(1.7);assert(els.stripText.textContent.includes("Tunnel"))
assert.equal(company.home.length,11);assert.equal(company.away.length,11)
console.log("Quiet banter, callbacks, both elevens and red-card argument passed")
assert.equal(reserves.length,9);assert.equal(technical.length,3);
assert.equal(new Set(reserves.map(i=>castList[i][3])).size,9);
assert.equal(new Set([...benchCrew.map(i=>castList[i][1]),...seats]).size,20)
assert(benchCrew.every(i=>castList[i][5]==="sit"))
for(let id of Object.keys(pranks)){
 start();g.surprises=[];stage(id);let stalled=g.t;
 pauseGame();assert(!active);resume();
 for(let n=0;n<80&&g.scene?.id===id;n++)step(.1)
 assert.equal(g.t,stalled)
 if(pranks[id].red){
  assert(g.straight);assert.equal(g.scene.id,"exit");hearing(id,true)
 }else{
  assert.equal(g.cards,pranks[id].cost===100?1:0);
  if(id==="award")assert.equal(g.ref,65);
  start();g.cards=1;g.ref=41;stage(id);
  for(let n=0;n<80&&g.scene?.id===id;n++)step(.1)
  assert.equal(g.scene.id,"exit");assert(!g.straight);hearing(id,true)
 }
}
console.log("Nine distinct reserves, all six incidents and conditional verdicts passed")
start();toggleView();assert(g.view&&g.auto);step(.1);assert(g.yaw>Math.PI);
toggleView();assert(!g.view);let cv={setPointerCapture(){}}
wireView(cv);cv.onpointerdown({button:0,pointerId:8,clientX:0});
cv.onpointermove({pointerId:8,clientX:450});assert(g.view&&!g.auto);
cv.onpointercancel({pointerId:8});assert.equal(orbitPointer,null)
resetView();sit();g.yaw=Math.PI;g.view=true;
onkeydown({key:'d'});step(.1);assert(g.x<0);onkeyup({key:'d'})
let bank=lines.clap.map(()=>remark("clap"));assert.equal(new Set(bank).size,bank.length);
console.log("Auto camera, drag, movement inversion, reset and fresh remarks passed")
start();sit();for(let i=0;active&&i<2000;i++){
 if(g.chat!==null){els.nice.click();els.continue.click()}
 let a=Math.atan2(g.tz-g.z,delta(g.tx,g.x));jx=Math.cos(a);jz=Math.sin(a);step(.05)
}
assert.equal(g.chats,3);assert(g.t>=90);assert.equal(g.cards,0);assert.equal(g.goals,8)
console.log('Full match with three interruptions passed')
`,
);
