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
const window = {},
  requestAnimationFrame = () => 1,
  cancelAnimationFrame = () => {},
  Cast = { prepare: async () => {} };
let onkeydown, onkeyup;
function pitch() {
  return () => {};
}
eval(
  ["game", "touchline"]
    .map((p) => fs.readFileSync("dist/" + p + ".js", "utf8"))
    .join("\n") +
    `
start()
assert(g.sitting)
onkeydown({key:'a'});step(.1);assert(g.x<0&&!g.sitting)
releaseStick();assert(keys.a);onkeyup({key:'a'})
pauseGame();assert(!active);resume();assert(active)
for(let i=0;i<3;i++){
 sit(i);assert.equal(g.x,seats[i]);assert.equal(nearby(),i);sit();assert(!g.sitting)
}
console.log('Movement, pause, stand and three seats passed')
for(let i=0;i<castList.length;i++){
 chat(i);let t=g.t;step(.1);assert.equal(g.t,t);assert.equal(g.chat,i)
 els.nice.click();els.continue.click();assert.equal(g.chat,null)
}
assert.equal(g.chats,12)
chat(3);els.rude.click();els.continue.click();step(.1);assert.equal(g.cards,1)
console.log('All speakers, match clock and dissent passed')
start();g.surprises=[];sit();g.route=85
for(let i=0;i<180;i++)step(.1)
assert.equal(g.x,85);assert.equal(nearby(),8);assert.equal(g.route,null)
assert.equal(delta(-51,287),2);assert.equal(delta(287,-51),-2)
console.log('Travel and perimeter wrap passed')
start();g.surprises=[];step(.05);vent('b');step(.05);assert.equal(g.cards,1)
for(let i=0;i<60;i++)step(.05);vent('b');step(.05);assert.equal(g.cards,2);assert(!active)
console.log('Two cautions passed')
start();sit();for(let i=0;active&&i<2000;i++){
 if(g.chat!==null){els.nice.click();els.continue.click()}
 let a=Math.atan2(g.tz-g.z,delta(g.tx,g.x));jx=Math.cos(a);jz=Math.sin(a);step(.05)
}
assert.equal(g.chats,3);assert(g.t>=90);assert.equal(g.cards,0);assert.equal(g.goals,8)
console.log('Full match with three interruptions passed')
`,
);
