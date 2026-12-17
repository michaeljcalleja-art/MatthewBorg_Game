// 36 mm horizontal gate in landscape. Use the long sensor side on phones.
function focal(mm,w,h){return mm*Math.max(w,h)/36}
function Lens(){
 const scratch=document.createElement("canvas"),buffer=scratch.getContext("2d",{alpha:false});
 function background(c,w,h,amount){
   if(!Look.cfg.focus||!Look.q)return;
   const short=Math.min(w,h),scale=Math.min(1,545/short)/amount;
   let x=Math.max(8,w*scale|0),y=Math.max(8,h*scale|0);
   if(scratch.width!==x||scratch.height!==y){scratch.width=x;scratch.height=y}
   buffer.imageSmoothingQuality="low";buffer.drawImage(c.canvas,0,0,x,y);
   c.save();c.imageSmoothingQuality="low";c.drawImage(scratch,0,0,w,h);c.restore()
 }
 function air(c,w,edge,t){
   let top=Look.cfg.preset==="night"?"#041126e6":Look.light.wet?"#253850bc":Look.cfg.preset==="cloud"?"#a4b0bfab":"#f8d38b12";
   let mist=c.createLinearGradient(0,0,0,edge+6);
   mist.addColorStop(0,top);mist.addColorStop(.92,Look.light.air+(Look.light.lamps?"35":"1d"));mist.addColorStop(1,"#dee5ee00");
   c.fillStyle=mist;c.fillRect(0,0,w,edge+6);
   if(!Look.cfg.weather||Look.light.lamps||!Look.q)return;
   for(let i=0;i<5;i++){
     let x=((w*1.4*i*.39+t*2)%(w*1.4))-.2*w;
     c.save();c.translate(x,edge*(.065+.039*(i%3)));c.scale(1,.13);
     let glow=c.createRadialGradient(0,0,0,0,0,w*.19);
     glow.addColorStop(0,"#fff3dd4b");glow.addColorStop(1,"#fff8e700");
     c.fillStyle=glow;c.fillRect(-w*.19,-w*.19,w*.38,w*.38);c.restore()
   }
 }
 function outdoors(c,w,h,t,inside){
   if(!Look.cfg.weather||inside)return;
   c.save();
   if(Look.light.wet){
    let n=[68,135,228,354][Look.q];
    c.strokeStyle="#deefff73";c.lineWidth=Math.max(.7,w/1900);c.beginPath();
    for(let i=0;i<n;i++){
      let life=(t*(1.31+(i%5)*.074)+i*.3791)%1;
      let x=((i*.61803+1.3-life*.12)%1)*w,y=life*h;
      c.moveTo(x,y);c.lineTo(x-w*.0022,y+h*.015)
    }
    c.stroke();c.strokeStyle="#e6f7ff60";c.beginPath();
    for(let i=1;i<=n/5;i++){
      let u=(t*3.6+i*.037)%1,x=(i*71.233%1)*w,y=(.46+.54*((i*.3513)%1))*h;
      c.moveTo(x+u*6,y);c.ellipse(x,y,6*u,2*u,0,0,6.29)
    }
    c.stroke()
   }
   c.restore()
 }
 function breath(c,x,y,k,dir,t){
   if(!Look.light.cold||!Look.cfg.weather||!Look.q)return;
   let u=(t*.56)%1;
   let glow=c.createRadialGradient(x+dir*k*.26*u,y-k*.08*u,0,x+dir*k*.26*u,y-k*.08*u,k*(.08+.17*u));
   glow.addColorStop(0,"rgba(237,246,247,"+.21*Math.sin(Math.PI*u)+")");glow.addColorStop(1,"#e5ece900");
   c.fillStyle=glow;c.fillRect(x-k*.54,y-k*.4,1.08*k,.75*k)
 }
 return {background,air,outdoors,breath}
}
