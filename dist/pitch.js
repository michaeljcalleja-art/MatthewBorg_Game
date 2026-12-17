// Touchline camera. Coordinates in metres, with the touchline at z = -1.
function pitch(){
 const canvas=document.createElement('canvas'),c=canvas.getContext('2d',{alpha:false})
 $('game').prepend(canvas)
 const load=src=>{let i=new Image();i.src=src;return i}
 const skies=[0,1].map(i=>load('ground'+i+'.jpg')),kits=[0,1].map(i=>load('team'+i+'.webp')),grass=load('turf.jpg')
 const frames=[
 [50,6,220,602],[308,19,340,586],[688,6,204,603],[926,15,328,592],
 [68,620,200,618],[360,660,207,576],[623,696,313,536],[940,689,306,545]]
 let W,H,F,horizon,cx,cy,cz,phase=0,ratio,ground
 function resize(){
  W=innerWidth;H=innerHeight;ratio=Math.min(1.5,devicePixelRatio,Math.sqrt(2250000/(W*H)))
  canvas.width=W*ratio;canvas.height=H*ratio;c.setTransform(ratio,0,0,ratio,0,0)
  F=H*(W<H?.78:1.02);cy=W<H?3.25:2.94;horizon=H*(W<H?.353:.322)
 }
 resize();addEventListener('resize',resize)
 // Off-axis perspective frustum keeps the architecture vertical.
 function project(x,y,z){let k=F/Math.max(.1,cz-z);return [W/2+(x-cx)*k,horizon+(cy-y)*k,k]}
 function poly(points,color){
  c.beginPath();for(let p of points){let [x,y]=project(...p);c.lineTo(x,y)}c.closePath();c.fillStyle=color;c.fill()
 }
 function line(x,z,u,v,w=.085,col='#ffffffe6'){
  let len=Math.hypot(u-x,v-z),a=(v-z)*w/(2*len),b=(x-u)*w/(2*len)
  poly([[x-a,0,z-b],[x+a,0,z+b],[u+a,0,v+b],[u-a,0,v-b]],col)
 }
 function circle(x,z,r,col,width=0){
  c.beginPath()
  for(let i=0;i<=64;i++){let t=i*Math.PI/32,p=project(x+r*Math.cos(t),.01,z+r*Math.sin(t));c.lineTo(p[0],p[1])}
  if(width){c.lineWidth=width;c.strokeStyle=col;c.stroke()}else{c.fillStyle=col;c.fill()}
 }
 function turf(){
  let edge=project(0,0,-66)[1],grad=c.createLinearGradient(0,edge,0,H)
  grad.addColorStop(0,'#8b9c40');grad.addColorStop(.48,'#537727');grad.addColorStop(1,'#314c20')
  c.fillStyle=grad;c.fillRect(0,edge-1,W,H)
  if(grass.naturalWidth){
   if(!ground){
    ground=document.createElement('canvas');ground.width=4096;ground.height=1024
    let gc=ground.getContext('2d');for(let i=0;i<4;i++)gc.drawImage(grass,i*1024,0)
   }
   c.globalCompositeOperation='overlay';c.globalAlpha=.83
   for(let y=Math.floor(edge);y<H;y+=2){
    let depth=cy*F/(y-horizon),scale=depth/F*86,span=Math.min(3050,W*scale)
    let sx=((cx*86-span/2)%1024+1024)%1024,sy=((cz-depth)*86%1024+1024)%1024
    c.drawImage(ground,sx,sy,span,Math.min(1024-sy,Math.max(1,scale*2*depth/cy)),0,y,W,2.2)
   }
   c.globalCompositeOperation='source-over';c.globalAlpha=1
  }
  for(let x=-56;x<56;x+=10)poly([[x,0,-66],[x+5,0,-66],[x+5,0,cz-.2],[x,0,cz-.2]],'#fff99c12')
  line(-46,-1,58,-1,.105);line(6,-66,6,-1);circle(6,-33,9.15,'#fff9',1.3)
  for(let i=-6;i<6;i+=.65)for(let z of [0,5])line(i,z,i+.38,z,.065)
  for(let i=0;i<5;i+=.65)for(let x of [-6,6])line(x,i,x,i+.38,.065)
 }
 function bench(s){
  let a=s*6.3,b=s*14
  poly([[a,0,5],[b,0,5],[b,2.1,5],[a,2.1,5]],'#273548')
  poly([[a,2.1,5],[b,2.1,5],[b,2.24,3.4],[a,2.24,3.4]],'#172532')
  for(let j=10;j>=0;j--){
   let x=a+s*(.14+j*.67),u=x+s*.59
   poly([[x,.5,4.5],[u,.5,4.5],[u,1.13,4.64],[x,1.13,4.64]],'#c14413')
   poly([[x,.5,4.5],[u,.5,4.5],[u,.53,3.98],[x,.53,3.98]],'#fd7622')
   poly([[x,.5,3.98],[u,.5,3.98],[u,.35,3.98],[x,.35,3.98]],'#912706')
  }
 }
 function actor({x,z,id,flip,h=1.82,lift=0}){
  let [px,py,k]=project(x,0,z)
  if(px<-k||px>W+k)return
  c.save();c.translate(px,py);c.scale(k,k)
  c.save();c.transform(1,0,.75,.21,0,0);c.fillStyle='#0c150b65';c.beginPath();c.ellipse(.02,.69,.22,.94,0,0,7);c.fill();c.restore()
  c.translate(0,-lift)
  if(id===-1){
   let grad=c.createRadialGradient(-.04,-.05,0,0,0,.117);grad.addColorStop(0,'white');grad.addColorStop(1,'#888')
   c.fillStyle=grad;c.beginPath();c.arc(0,0,.117,0,7);c.fill()
   c.rotate(lift*26);c.fillStyle='#162239';for(let i=0;i<5;i++){c.rotate(1.257);c.fillRect(-.022,.052,.045,.046)}
  }else{
   let im=kits[id>>3],r=frames[id]
   if(!im.naturalWidth||!r){im=kits[0];r=frames[id%8]}
   if(im.naturalWidth){
    let w=h*r[2]/r[3];if(flip)c.scale(-1,1)
    c.drawImage(im,...r,-w*(id===3?.63:.5),-h,w,h)
    if(id===4){c.fillStyle='#ffdf15';c.rotate(.13);c.fillRect(-.27,-h,.093,.138)}
   }
  }
  c.restore()
 }
 frames.push([21,5,254,622],[355,6,206,612],[673,6,204,617],[977,6,254,620],[49,659,210,595],[388,654,120,600],[582,677,321,486],[918,668,310,565])
 return function(g,dt,speed,angle){
  let {x,z,t,watch,tx,tz,action}=g,narrow=W<H
  phase+=dt*speed*10
  cx=x*.8;cz=z+(narrow?6.18:5.84)
  let bg=skies[g.venue],edge=project(0,0,-66)[1],w=Math.max(W*1.09,H*1.66),bh=w/3
  c.fillStyle='#7fb4f4';c.fillRect(0,0,W,H)
  if(bg.naturalWidth)c.drawImage(bg,(W-w)/2-cx*F/72,edge-bh*(g.venue?.815:.868),w,bh)
  turf();bench(-1);bench(1)
  circle(tx,tz,.87,'#0aeac041');circle(tx,tz,.87,'#75ffdd',3);circle(tx,tz,.66+.08*Math.sin(t*4),'#c5fff2a0',1)
  let bx=12*Math.sin(.43*t),bz=-14+5*Math.sin(.78*t),dx=Math.cos(.43*t)
  let actors=[{x:bx,z:bz,id:-1,lift:.12+.38*Math.abs(Math.sin(t*3.2))}]
  for(let i=0;i<20;i++){
   let u=i<2?bx+(i?1:-1)*.92:(i%6-2.5)*6+bx*.51+2*Math.sin(t+i),v=i<2?bz-.7:-10-Math.floor((i-2)/6)*9+3*Math.cos(t+i)
   let right=(i<2?dx:dx*2.6+2*Math.cos(t+i))>0
   let stride=Math.sin(11*t+i*4)>0
   actors.push({x:u,z:v,flip:right!==!!(i%2),id:6+i%2+(stride?8:0),lift:stride?.09:0,h:stride?1.62:1.74})
  }
  actors.push({x:g.booking>0?x+1.65:3.9*Math.sin(t*.44),z:-2.8,id:g.booking>0?4:watch?12:5,h:g.booking>0?2.04:1.82})
  let side=Math.abs(Math.sin(angle))>.64,id=action==='clap'?(Math.sin(t*17)>0?2:10):action==='rant'?3:speed<.12?0:side?(Math.sin(phase*1.6)>0?1:9):Math.cos(angle)>0?11:8
  actors.push({x,z,id,flip:action?x<0:side?Math.sin(angle)<0:Math.sin(phase)<0,h:1.84,lift:.025*speed*Math.abs(Math.sin(phase))})
  actors.sort((a,b)=>a.z-b.z).forEach(actor)
  let light=c.createLinearGradient(0,0,W,H);light.addColorStop(0,'#ffd88022');light.addColorStop(.54,'#00000000');light.addColorStop(1,'#00172950');c.fillStyle=light;c.fillRect(0,0,W,H)
  let p=project(tx,.45,tz);markTarget(g,p[0],p[1])
 }
}
function markTarget(g,left,top){
 let m=$('marker'),w=innerWidth,h=innerHeight
 let dx=g.tx-g.x,dz=g.tz-g.z,off=left<75||left>w-75||top>h*.77
 let arrow=['→','↘','↓','↙','←','↖','↑','↗'][(Math.round(Math.atan2(dz,dx)*4/Math.PI)+8)%8]
 m.style.left=clamp(left,Math.min(w*.25,85),w-Math.min(w*.25,85))+'px'
 m.style.top=(off?h*.54:Math.min(h*.73,top))+'px'
 m.textContent=off?arrow+' '+Math.hypot(dx,dz).toFixed(1)+' m':g.task
}
