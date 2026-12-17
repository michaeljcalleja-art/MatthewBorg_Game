function world(canvas){
const T=THREE,scene=new T.Scene(),cam=new T.PerspectiveCamera(53,1,.05,240),renderer=new T.WebGLRenderer({canvas,antialias:true}),pi=Math.PI
$('game').prepend(renderer.domElement)
function size(){cam.aspect=innerWidth/innerHeight;cam.fov=cam.aspect<1?64:50;cam.updateProjectionMatrix();renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.setSize(innerWidth,innerHeight)}
size();addEventListener('resize',size)
const mats={},cube=new T.BoxGeometry(),orb=new T.SphereGeometry(1,14,10),tube=new T.CylinderGeometry(.9,1,1,12)
function put(p,o,x,y,z){p.add(o);o.position.set(x,y,z);return o}
function group(p,x,y,z){return put(p,new T.Group(),x,y,z)}
function mesh(p,c,x,y,z,w,h,d,g=cube){let m=typeof c==='object'?c:(mats[c]??=new T.MeshStandardMaterial({color:c})),o=put(p,new T.Mesh(g,m),x,y,z);o.scale.set(w,h,d);return o}
scene.background=new T.Color(0x82acdb)
scene.add(new T.HemisphereLight(0xfff6ee,0xb0b6aa,1.38));let sun=put(scene,new T.DirectionalLight(0xffdfa3,2.45),-10,11,-8)
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
sun.castShadow=true;sun.shadow.mapSize.set(1024,1024)
Object.assign(sun.shadow.camera,{left:-13,right:13,top:13,bottom:-13,near:.2,far:43});sun.shadow.normalBias=.018
scene.fog=new T.FogExp2(0xffdfbb,.006)
let skies=[0,1].map(i=>{let tex=new T.TextureLoader().load('ground'+i+'.jpg');tex.colorSpace=T.SRGBColorSpace;return tex})
let stand=mesh(scene,new T.MeshBasicMaterial({map:skies[0]}),0,14.8,-65,120,40,1,new T.PlaneGeometry())
for(let s of [-1,1]){let side=mesh(scene,stand.material,s*120,14.8,-65,120,40,1,new T.PlaneGeometry());side.scale.x=-120;stand.material.side=T.DoubleSide}
let roof=group(scene,0,0,-62)
mesh(roof,0x797a7d,0,12.85,0,54,.19,5)
for(let x of [-26,-17,-8,8,17,26])mesh(roof,0x565459,x,7.9,0,.11,10,.11)
let fence=group(scene,0,0,-61)
for(let x=-51;x<=51;x+=3)mesh(fence,0x3e5364,x,1.02,0,.085,2.04,.085)
for(let y of [.36,1.96])mesh(fence,0x607b8e,0,y,0,102,.07,.07)
let tex=document.createElement('canvas');tex.width=tex.height=512;let ctx=tex.getContext('2d')
for(let i=0;i<512*512;i++){let k=Math.random()*47+(i%512>256?14:0);ctx.fillStyle='rgb('+(52+k)+','+(94+k)+','+(25+k*.6)+')';ctx.fillRect(i%512,i>>9,1,1)}
let grass=new T.CanvasTexture(tex)
let turf=new Image();turf.onload=()=>{ctx.globalAlpha=.85;ctx.drawImage(turf,0,0,512,512);ctx.globalAlpha=1;ctx.globalCompositeOperation='overlay';ctx.fillStyle='#65a643';ctx.fillRect(0,0,512,512);ctx.fillStyle='#aeae99';ctx.fillRect(0,0,256,512);grass.needsUpdate=true};turf.src='turf.jpg'
grass.colorSpace=T.SRGBColorSpace;grass.wrapS=grass.wrapT=T.RepeatWrapping;grass.repeat.set(14,7);grass.anisotropy=4
const field=mesh(scene,new T.MeshLambertMaterial({map:grass}),0,-.06,-28,140,.12,76)
field.receiveShadow=true
const white=0xfafafa,navy=0x122441,black=0x171925,orange=0xff5400
function stripe(x,z,w,d){mesh(scene,white,x,.005,z,w,.01,d)}
stripe(0,-1,110,.1);stripe(6,-33,.1,64)
function ring(p,c,x,z,r,t){let a=mesh(p,new T.MeshBasicMaterial({color:c}),x,.021,z,1,1,1,new T.RingGeometry(r-t,r,64));a.rotation.x=-pi/2;return a}
ring(scene,white,6,-33,9,.12)
for(let x=-6;x<6;x+=.6)for(let z of [0,5])stripe(x+.2,z,.37,.055)
for(let z=0;z<5;z+=.6)for(let x of [-6,6])stripe(x,z,.055,.37)
for(let s of [-1,1]){
for(let i=0;i<10;i++){let x=(6.6+i*.61)*s;mesh(scene,navy,x,.24,4.4,.08,.48,.1);mesh(scene,orange,x,.48,4.4,.57,.1,.5);mesh(scene,orange,x,.81,4.65,.55,.67,.09).rotation.x=.16}
for(let x of [6.25,12.5])mesh(scene,navy,x*s,1.1,4.99,.09,2.2,.09)
mesh(scene,navy,9.38*s,2.24,4.34,6.4,.11,1.65)
}
let shadow=new T.MeshBasicMaterial({color:0x10131a,transparent:true,opacity:.38})
function person(c,x,z,suit=false,skin=0xc48460){
let root=group(scene,x,0,z),body=group(root,0,0,0),limbs=[]
mesh(root,shadow,-.53,.018,.27,.81,.003,.21,orb).rotation.y=.48
let shorts=suit?navy:black
mesh(body,shorts,0,.887,0,.208,.145,.137,orb)
mesh(body,c,0,1.21,0,.232,.62,.156,tube).rotation.z=pi
mesh(body,c,0,1.47,0,.265,.105,.155,orb)
mesh(body,skin,0,1.57,0,.083,.21,.083,tube)
mesh(body,skin,0,1.738,0,.144,.185,.158,orb)
mesh(body,0x291f20,0,1.842,-.018,.151,.104,.16,orb)
mesh(body,0x291f20,0,1.766,-.077,.142,.14,.102,orb)
mesh(body,skin,0,1.717,.153,.026,.034,.027,orb)
if(suit){mesh(body,white,0,1.524,0,.111,.065,.103,tube);mesh(body,white,0,1.35,.142,.095,.36,.018);mesh(body,black,0,1.76,.158,.055,.014,.013)}
for(let s of [-1,1]){
mesh(body,skin,s*.14,1.73,0,.024,.04,.026,orb)
mesh(body,black,s*.06,1.76,.142,.015,.01,.01,orb)
if(suit){mesh(body,black,s*.14,1.77,.08,.014,.018,.16);mesh(body,black,s*.074,1.76,.153,.11,.068,.02);mesh(body,0x465265,s*.074,1.76,.163,.089,.048,.01);mesh(body,0x213754,s*.095,1.34,.133,.077,.4,.04).rotation.z=-s*.22}
let leg=group(body,s*.108,.89,0),knee=group(leg,0,-.425,0)
mesh(leg,shorts,0,-.193,0,.102,.425,.103,tube)
mesh(knee,suit?navy:skin,0,-.02,0,.078,.098,.08,orb)
mesh(knee,suit?navy:c,0,-.207,0,.073,.38,.076,tube)
mesh(knee,black,0,-.386,.056,.079,.062,.146,orb)
let arm=group(body,s*.232,1.445,0),elbow=group(arm,0,-.327,0)
mesh(arm,c,0,0,0,.085,.089,.094,orb)
mesh(arm,c,0,-.16,0,.082,.334,.09,tube)
mesh(elbow,suit?c:skin,0,-.134,0,.063,.312,.07,tube)
mesh(elbow,skin,0,-.33,.01,.054,.093,.057,orb)
limbs.push({leg,knee,arm,elbow,s})
}
if(z>-5)body.traverse(o=>{if(o.isMesh)o.castShadow=true});root.rotation.y=pi
return {root,body,limbs,pose(t,speed,act){
body.position.y=.022*speed*Math.abs(Math.sin(t))+.005*Math.sin(t*.6)
for(let {leg,knee,arm,elbow,s} of limbs){
let a=Math.sin(t)*s*speed
leg.rotation.x=a*.52-.08*speed;knee.rotation.x=Math.max(0,-a)*.67
arm.rotation.x=-a*.43;arm.rotation.z=s*.14;elbow.rotation.x=-.25-speed*.4;elbow.rotation.z=0
if(act==='clap'){arm.rotation.x=-1.13;arm.rotation.z=s*.09;elbow.rotation.x=-.92;elbow.rotation.z=-s*(.42+.42*Math.cos(t*2))}
if(act==='rant'){arm.rotation.z=s*(1.85+.22*Math.sin(t));elbow.rotation.x=-.58}
if(act==='card'&&s===1){arm.rotation.z=3;elbow.rotation.x=0}
}}}}
let matt=person(navy,0,3,true),official=person(0xe4ff00,0,-2),card=mesh(official.limbs[1].elbow,0xffdf00,0,-.46,.05,.15,.22,.02)
let boss=person(0x245bac,6.9,1.5),assistant=person(0x252934,-6.85,1.9)
boss.root.rotation.y=-1.45;assistant.root.rotation.y=2.5
let players=Array.from({length:18},(_,i)=>person(i%2?orange:0x2572ec,0,0,false,[0x905641,0xcd8967,0x6f3926,0xe2ad87][i%4]))
let ball=mesh(scene,white,0,.12,0,.124,.124,.124,orb)
let target=group(scene,0,0,0);ring(target,0x31ffdd,0,0,.88,.085);mesh(target,new T.MeshBasicMaterial({color:0x29ffda,transparent:true,opacity:.22}),0,.025,0,.84,.01,.84,tube)
let walk=0
return function(g,dt,speed,angle){
roof.visible=!g.venue;fence.visible=!!g.venue;stand.material.map=skies[g.venue];stand.position.y=g.venue?12.7:14.8;
let {x,z,t,watch,action,tx,tz}=g
walk+=dt*10*speed;matt.root.position.set(x,0,z);matt.root.rotation.y=angle;matt.pose(action?t*8:walk,speed,action)
target.position.set(tx,0,tz);target.scale.setScalar(1+.05*Math.sin(t*5))
official.root.position.x=3.8*Math.sin(t*.67);official.root.rotation.y=watch?Math.atan2(x-official.root.position.x,z+2):pi;official.pose(t*8,.45,g.booking>0?'card':'');card.visible=g.booking>0;card.material.color.set(g.cards>1?0xff1010:0xffdc00)
let bx=11*Math.sin(t*.46),bz=-13+6*Math.sin(t*.75)
ball.position.set(bx,.15+Math.abs(Math.sin(t*4))*.36,bz)
players.forEach((p,i)=>{let u=i<2?bx+i*1.4-.7:(i%6-2.5)*6+bx*.52+Math.sin(t+i)*2,v=i<2?bz-.6:-7-Math.floor(i/6)*8+Math.cos(t+i)*3;p.root.position.set(u,0,v);p.root.rotation.y=Math.atan2(bx-u,bz-v);p.pose(9*t+i,.85)})
boss.pose(t*4,0,t>68||g.action?"rant":"");assistant.pose(t*3,0,t>74?"clap":"");let narrow=cam.aspect<1
cam.position.set(x*.79,3.25,z+(narrow?5.1:5.35));cam.lookAt(x*.88,narrow?1.05:1.8,z-1.4)
renderer.render(scene,cam)
let v=new T.Vector3(tx,.53,tz).project(cam),left=(v.x+1)*innerWidth/2,top=(1-v.y)*innerHeight/2,m=$('marker')
markTarget(g,left,top)
}}
