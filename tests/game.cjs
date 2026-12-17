const fs = require("fs"),
  assert = require("assert"),
  THREE = require(process.cwd() + "/dist/three.js");
const els = {},
  document = {
    getElementById(id) {
      return (els[id] ??= {
        style: { setProperty() {} },
        classList: { toggle() {} },
        before() {},
        prepend() {},
        append() {},
        querySelector() {
          return {};
        },
      });
    },
    createElement() {
      return {
        addEventListener() {},
        getContext() {
          return { fillRect() {}, fillText() {} };
        },
      };
    },
  },
  window = {},
  innerWidth = 1366,
  innerHeight = 768,
  devicePixelRatio = 1,
  addEventListener = () => {},
  requestAnimationFrame = () => {};
const cancelAnimationFrame = () => {},
  Image = class {};
let onkeydown, onkeyup;
THREE.WebGLRenderer = class {
  shadowMap = {};
  setPixelRatio() {}
  setSize() {}
  render(s, c) {
    c.updateMatrixWorld();
  }
};
THREE.TextureLoader = class {
  load() {
    return new THREE.Texture();
  }
};
eval(
  fs.readFileSync("dist/pitch.js", "utf8") +
    fs.readFileSync("dist/world.js", "utf8") +
    fs.readFileSync("dist/game.js", "utf8") +
    `
start();onkeydown({key:'a'});step(.1);assert(g.x<0);releaseStick();assert(keys.a);onkeyup({key:'a'});assert(!keys.a);pauseGame();assert(!active);resume();assert(active);console.log('movement and pause passed')
start();step(.04);assert(active);assert(!els.marker.style.left.includes("NaN"));while(active&&g.t<91)step(.05);console.log('idle',g.t,g.cards);assert.equal(g.cards,2)
venue=1;start();while(active&&g.t<91){let a=Math.atan2(g.tz-g.z,g.tx-g.x);jx=Math.cos(a);jz=Math.sin(a);step(.05)}console.log('moving',g.t,g.cards,g.hits);assert.equal(g.cards,0);assert.equal(g.goals,8)
start();step(.05);vent('b');step(.05);assert.equal(g.cards,1);for(let i=0;i<60;i++)step(.05);vent('b');step(.05);assert.equal(g.cards,2);console.log('booking tests passed')`,
);
