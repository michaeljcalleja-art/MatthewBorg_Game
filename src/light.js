// Scene-linear lighting for the software rasteriser. Sky irradiance is baked from
// Kloppenheim 06. Lux sets the key/fill ratio before camera exposure adaptation.
const Look=(()=>{
 const presets={
  afternoon:{title:"Bright afternoon",lux:85000,ev:1.02,tint:[1.01,1,.96],sky:"#7fb1e6",air:"#e2ebee",length:.74,shadow:.37},
  golden:{title:"Golden hour",lux:36000,ev:.99,tint:[1.11,.985,.915],sky:"#f7c584",air:"#ffdfa3",length:1.26,shadow:.34},
  cloud:{title:"Overcast",lux:9800,ev:1.1,tint:[.94,.99,1.04],sky:"#8495a8",air:"#becdd7",length:.42,shadow:.14,cold:true},
  night:{title:"Floodlit night",lux:1800,ev:.96,tint:[.88,.98,1.14],sky:"#06122a",air:"#557092",length:.76,shadow:.25,lamps:true,cold:true},
  rain:{title:"Rain",lux:5200,ev:1.04,tint:[.82,.94,1.1],sky:"#47586e",air:"#8bafc1",length:.54,shadow:.15,lamps:true,cold:true,wet:true}
 };
 const levels=["low","medium","high","ultra"],test=typeof capture!=="undefined"?capture:null;
 const cfg={preset:test?.preset||"golden",tier:test?.tier||"auto",tone:test?.tone||"aces",stripes:"stripes",attendance:.73,
  shadows:true,grade:true,focus:true,detail:true,actors:true,extras:true,weather:true,motion:true,cinema:true,autoScale:true,gantry:false};
 const luts=Array.from({length:3},()=>new Uint8ClampedArray(65536));
 const linear=Float32Array.from({length:256},(_,c)=>c<11?c/3294.6:((c/255+.055)/1.055)**2.4);
 const srgb=t=>255*(t<=.0031308?12.92*t:1.055*t**(1/2.4)-.055);
 function film(x){
  if(cfg.tone==="agx"){
   // AgX base-contrast sigmoid applied per channel, contrast fit over log exposure.
   let a=Math.min(1,Math.max(0,(Math.log2(Math.max(x,1e-6))+12.47393)/16.5));
   return Math.max(0,15.5*a**6-40.14*a**5+31.96*a**4-6.868*a**3+.4298*a*a+.1191*a-.00232)**2.2;
  }
  return x*(2.51*x+.03)/(x*(2.43*x+.59)+.14)
 }
 function bench(){
  let sample=0,t=performance.now();
  for(let i=0;i<450000;i++)sample+=Math.sqrt(i+.35)*.001;
  const ms=performance.now()-t; if(!sample)return 0;
  return ms>14||navigator.hardwareConcurrency<=2?0:ms>7||Math.min(innerWidth,innerHeight)<650?1:ms<3&&navigator.hardwareConcurrency>=8?3:2
 }
 const auto=bench();
 let q,light,serial=0,scale=1,view=0;
 function setup(){
  q=cfg.tier==="auto"?auto:Math.max(0,levels.indexOf(cfg.tier));
  light=presets[cfg.preset]||presets.golden;
  for(let ch=0;ch<3;ch++)for(let l=0;l<256;l++){
   const energy=light.ev*light.tint[ch]*(l/140)**1.62;
   for(let b=0;b<256;b++){
    const x=linear[b]*energy;
    luts[ch][l*256+b]=cfg.grade?srgb(film(x*.86)*.71+.29*Math.min(1,x)):(b*l/140);
   }
  }
  scale=1;serial++;
 }
 setup();
 function begin(angle){view=angle}
 function shade(x,y,z){
  // Camera-to-world rotation about the vertical.
  const a=(Math.round(view*16/Math.PI)%32)*Math.PI/16,co=Math.cos(a),si=Math.sin(a);
  const X=x*co+z*si,Z=z*co-x*si;
  const i=(Math.round(8*Math.atan2(Z,X)/Math.PI)+16)%16;
  const j=Math.min(7,Math.floor(Math.acos(Math.min(1,Math.max(-1,-y)))*8/Math.PI));
  const sample=outdoorProbe.light[j*16+i],direct=light.lux/(light.lux+13000);
  const ndl=Math.max(-.32,-.63*X-.64*y+.44*Z);
  return .755+.18*(sample[1]-.17)+(.23+.26*direct)*ndl+.06*sample[4];
 }
 function tint(c,w,h,t){
  if(!cfg.grade)return;
  const dark=cfg.preset==="night", wet=cfg.preset==="rain";
  c.save();
  let shade=c.createLinearGradient(0,0,0,h);
  shade.addColorStop(0,dark?"#02132ac4":wet?"#23375387":cfg.preset==="cloud"?"#a5b8ca68":"#35192c12");
  shade.addColorStop(.48,dark?"#1326443d":"#061b2900");
  shade.addColorStop(1,"#00132c29");
  c.fillStyle=shade;c.fillRect(0,0,w,h);
  c.restore()
 }
 // Project each cached actor silhouette onto its receiving plane. A shared
 // contact lobe keeps the sole in contact even when the sun is behind it.
 function shadow(ctx,x,y,k,o,seated){
  if(!cfg.shadows||k<4)return;
  ctx.save();ctx.translate(x,y);ctx.scale(k,k);
  const contact=ctx.createRadialGradient(0,0,0,0,0,.49);
  contact.addColorStop(0,"#0a0b11a8");contact.addColorStop(1,"#090d1000");
  ctx.save();ctx.scale(1.15,.27);ctx.fillStyle=contact;ctx.fillRect(-.45,-.45,.9,.9);ctx.restore();
  if(seated){ctx.restore();return}
  if(!o.mask){
    let mask=document.createElement("canvas"),r=Math.min(1,[36,52,74,104][q]/o.scale);
    mask.width=Math.max(2,o.surface.width*r);mask.height=Math.max(2,o.surface.height*r);
    const a=mask.getContext("2d");a.drawImage(o.surface,0,0,mask.width,mask.height);a.globalCompositeOperation="source-in";a.fillStyle="#071522";a.fillRect(0,0,mask.width,mask.height);o.mask=mask;
  }
  for(let n=0;n<(light.lamps?2:1);n++){
    let az=.59-view+n*2.34;
    ctx.save();ctx.globalAlpha=light.shadow*(n?.54:1);
    ctx.transform(1,0,-Math.cos(az)*light.length,-Math.sin(az)*light.length*.21,0,0);
    if(q>0){ctx.globalAlpha*=.5; ctx.drawImage(o.mask,-o.ox/o.scale+.024,-o.oy/o.scale-.017,o.surface.width/o.scale,o.surface.height/o.scale)}ctx.drawImage(o.mask,-o.ox/o.scale,-o.oy/o.scale,o.surface.width/o.scale,o.surface.height/o.scale);
    ctx.restore();
  }
  ctx.restore();
 }
 function panel(){
  const playing=active,paused=!playing&&!$("game").hidden;
  const back=()=>{setup();dispatchEvent(new Event("resize"));if(playing||paused)resume();else home()};
  modal("Match pictures","Changes apply to this session.","Apply",back);
  const form=document.createElement('div');form.className="looks";
  const list=(key,title,items)=>{
   let label=document.createElement('label');label.textContent=title;let s=document.createElement("select");
   for(let [id,text] of Object.entries(items)){let opt=new Option(text,id);opt.selected=id===cfg[key];s.add(opt)}
   s.onchange=()=>cfg[key]=s.value;label.append(s);form.append(label)
  };
  list("preset","Conditions",Object.fromEntries(Object.entries(presets).map(([id,p])=>[id,p.title])));
  list("tier","Quality",{auto:"Auto · "+levels[auto],low:"Low",medium:"Medium",high:"High",ultra:"Ultra"});
  list("tone","Filmic curve",{aces:"ACES fit",agx:"AgX fit"});
  list("stripes","Mowing",{stripes:"Stripes",checks:"Checks",circles:"Circles",off:"Off"});
  let l=document.createElement("label");l.textContent="Attendance";let slider=document.createElement("input");slider.type="range";slider.min=0;slider.max=1;slider.step=.05;slider.value=cfg.attendance;slider.oninput=()=>cfg.attendance=+slider.value;l.append(slider);form.append(l);
  for(let [id,title] of Object.entries({shadows:"Cast shadows",grade:"Colour grade",detail:"Grass detail",focus:"Lens blur",extras:"Stadium details",actors:"Fine materials",motion:"Extra gestures",cinema:"TV cuts",weather:"Atmosphere",autoScale:"Dynamic resolution",gantry:"Gantry camera"})){
   let box=document.createElement("input");box.type="checkbox";box.checked=cfg[id];box.onchange=()=>cfg[id]=box.checked;
   let label=document.createElement("label");label.append(title,box);form.append(label)
  }
  $("go").before(form);
 }
 document.getElementById("pictures").onclick=panel;
 return {cfg,setup,shade,begin,shadow,panel,luts,tint,get q(){return q},get light(){return light},get view(){return view},get serial(){return serial},get ratio(){return scale*[.74,.88,1,1.2][q]}}
})();
