// Repeated parts are built just once and positioned by the site survey.
function buildCentenary(v){
 const {s,block:B,panel:P,sheet:Q,floor:F,beam:L,post:T,group:G,template,emit,mat:M,white:W,steel:S,slate:D,rand,tint}=v;
 const {pitch:p,stand:a,dugout:d,perimeter:e}=s,pi=Math.PI,r=pi/2;
 const black=0x1a2024,light=0xd1d6d4,red=0xb5272a;
 const box=(x,y,z,w,h,l,c,k=0)=>B(x,y+h/2,z,w,h,l,c,k);
 const quad=(u,v,w,c,m=0)=>{const {sub,unit,cross}=OfficeMath,X=sub(v,u),Y=sub(w,u);emit('tri',u,X,Y,unit(cross(X,Y)),c,m)};
 const sides=[-1,1];
 const half=p.length/2,sideline=p.width/2;
 G('field');
 F(0,0,0,e.fenceX*2,a.front*2,0x3f833b,M.turf);
 const paint=(x,z,w,l)=>F(x,.009,z,w,l,0xf5f4e8,M.lines);
 function ring(x,z,rad,start=0,end=pi*2,width=p.line){
   const n=Math.max(12,Math.ceil((end-start)*rad*2.5)),step=(end-start)/n;
   for(let j=0;j<n;j++){
     let angle=start+(j+.5)*step;
     Q([x+rad*Math.cos(angle),.01,z+rad*Math.sin(angle)],[-Math.sin(angle)*rad*step*1.013,0,Math.cos(angle)*rad*step*1.013],[width*Math.cos(angle),0,width*Math.sin(angle)],0xf5f5ed,M.lines)
   }
 }
 paint(0,0,p.line,p.width);ring(0,0,p.circle);ring(0,0,p.spot/2,0,2*pi,p.spot);
 function goal(x,z,dir,scale=1){
   let [mouth,h,depth,thick]=p.goal;mouth*=scale;h*=scale;depth*=scale;
   const rear=x+dir*depth;
   for(let i of sides){
     let Z=z+i*(mouth+thick)*.5;
     T(x,0,Z,h+.09,thick/2,W,M.paint);T(rear,0,Z,h,.029,light);
     L([x,h+.04,Z],[rear,h,Z],.036,W);
     L([x,.03,Z],[rear,.03,Z],.04,W);
     P((x+rear)/2,h*.5,Z,depth,h,0xfaf9eb,M.net,0,1)
   }
   for(let X of [x,rear])L([X,h+.05,z-mouth/2-.093],[X,h+.05,z+mouth/2+.093],X===x?thick/2:.032,W,M.paint);
   P(rear,h*.5,z,mouth,h,W,M.net,r,1);F((x+rear)*.5,h,z,depth,mouth,W,M.net,1)
 }
 for(let j of sides){
   paint(0,j*sideline,p.length,p.line);
   paint(j*half,0,p.line,p.width);
   for(let [length,width] of [p.box,p.six]){
      paint(j*(half-length),0,p.line,width);
      for(let i of sides)paint(j*(half-length*.5),i*width/2,length,p.line)
   }
   const cx=j*(half-p.penalty),arc=Math.acos((p.box[0]-p.penalty)/p.circle),arg=j>0?pi:0;
   ring(cx,0,p.circle,arg-arc,arg+arc);
   ring(cx,0,p.spot/2,0,2*pi,p.spot);
   goal(j*half,0,j);
   for(let i of sides){
     const X=j*half,Z=i*sideline,u=(j<0?(i<0?0:-r):(i<0?r:pi));
     ring(X,Z,p.corner,u,u+r);
     T(X,0,Z,p.flag,.022,0xf8f8f5);
     quad([X,p.flag,Z],[X+.44,p.flag-.09,Z-.22],[X,p.flag-.32,Z],0xff5822)
   }
 }
 const [apron,apronEnd,kerb]=p.apron;
 F(0,.018,(apron+apronEnd)/2,2*e.fenceX,apronEnd-apron,0xa44a3f,M.apron);
 box(0,0,apronEnd-.178,2*e.fenceX,kerb,.345,0x86847b,M.concrete);
 let [tw,,,sideZ]=p.technical;
 F(0,.016,-(sideZ+p.zone[2])/2,2*tw,sideZ-p.zone[2],0xb65f64,M.apron);
 for(let j of sides){
   for(let i=p.zone[0];i<p.zone[1];i+=.81)F(j*i,.03,-p.zone[2],.45,.081,W,M.lines);
   for(let x of p.zone.slice(0,2))for(let i=p.zone[2];i<p.zone[3];i+=.81)F(j*x,.03,-i,.081,.44,W,M.lines);
 }
 // Hollow bucket backs curve forward at the edges. Lip, pan and pedestal
 // share one instance transform. The coarse mesh omits return edges.
 function bucket(m,fine){
   m.box(0,.64,.03,.98,.123,.78,W);
   m.box(0,.34,.13,.17,.63,.39,W);
   const cnt=fine?8:2;
   function edge(i,b){
      const u=2*i/cnt-1;
      return [u*.496,.69+b*(.74-.102*u**4),.36+.125*b-.22*u*u]
   }
   for(let i=0;i<cnt;i++){
     let pa=edge(i,0),pb=edge(i+1,0),pc=edge(i+1,1),pd=edge(i,1);
     m.quad(pa,pb,pc,pd,W);
     if(fine)m.quad(pd,pc,[pc[0],pc[1]-.021,pc[2]-.082],[pd[0],pd[1]-.021,pd[2]-.082],W)
   }
 }
 template('bucket',m=>bucket(m,false));template('chair',m=>bucket(m,true));
 // South stand, in ascending height.
 const wall=a.front,deck=a.podium,hall=wall+a.depth/2;
 G('podium');
 box(0,0,hall,a.length,deck,a.depth,0x95999c,M.concrete);
 box(0,deck-.153,wall-.076,a.length,.166,.31,0x707779,M.steel);
 let [ww,wh,wy,spacing,bars]=a.barred;
 for(let k=-20;k<=20;k++){
   let x=k*spacing;
   if(!k||a.doors.some(q=>Math.abs(q-x)<.97))continue;
   B(x,wy,wall-.027,ww+.14,wh+.12,.112,0x555652);
   P(x,wy,wall-.092,ww,wh,0x373d3e);
   B(x,wy-wh/2,wall-.096,ww+.19,.073,.21,0x787b74);
   for(let i=0;i<bars;i++)B(x+ww*((i+.5)/bars-.5),wy,wall-.12,.033,wh,.03,0x767978,M.steel)
 }
 for(let x of [0,...a.doors]){
   let w=x?1.14:a.gate[0],h=x?2.13:a.gate[1];
   box(x,0,wall-.043,w+.19,h+.066,.095,0x555757);
   box(x,0,wall-.096,w,h,.07,x?0x493d31:0x17181b);
   for(let j=0;j<(x?6:20);j++)box(x-w/2+j*.16,0,wall-.151,.023,h,.03,0x59554e);
   box(x,0,wall-.154,.065,h,.031,D);
   if(!x)B(0,1.15,wall-.172,w,.065,.054,0x545758)
 }
 for(let x of a.fire){
   B(x,1.16,wall-.148,.366,.771,.243,red,M.paint);
   B(x,1.31,wall-.275,.236,.156,.02,W)
 }
 const [rail,rung,bar]=a.glass;
 P(0,deck+rail/2,wall-.115,a.length,rail,0xb1ccd0,M.glass);
 for(let x=-a.length/2;x<=a.length/2;x+=rung)T(x,deck-.035,wall-.162,rail+.055,bar,0x727d7e);
 B(0,deck+rail,wall-.149,a.length,.066,.083,S,M.steel);
 const [depth,rise]=a.step,[vipW,lower,vipTop,vipDepth]=a.vip;
 const [roofWidth,lip,span,height,fascia]=a.roof;
 const top=deck+rise*a.rows,first=wall+a.aisleStart;
 box(0,deck,wall+a.depth-.23,a.length,top-deck+.61,.34,0x5b6066,M.concrete);
 const counts=[],full=a.blockPitch*a.blocks;
 for(let row=0;row<a.rows;row++){
   let y=deck+row*rise,z=first+row*depth;
   B(0,y,z+depth*.5,full+.35,.046,depth,0x65676b,M.concrete);
   box(0,y,z+depth,full+.35,rise,.055,0x424448,M.concrete);
   for(let i=0;i<=a.blocks;i++){
     let x=(i-a.blocks/2)*a.blockPitch;
     box(x,y,z+.75*depth,a.blockPitch-a.seats*a.seatPitch,rise*.5,depth*.5,0x898b8b,M.concrete)
   }
 }
 for(let b=0;b<a.blocks;b++){
    const center=(b+.5-a.blocks/2)*a.blockPitch;
    G('terrace'+Math.floor(b/4));
    const rows=Math.abs(center)<vipW*.5?lower:a.rows;
    for(let j=0;j<rows;j++)for(let i=0;i<a.seats;i++){
       let x=center+(i-(a.seats-1)*.5)*a.seatPitch,y=deck+rise*j,z=first+(j+.57)*depth;
       let t=rand(),id=0;while(id<5&&(t-=a.fractions[id])>0)id++;
       const col=parseInt(a.seatColors[id].slice(1),16);
       B(x,y,z,a.bucket[0],a.bucket[1],a.bucket[2],tint(col,.82+rand()*.245),M.seat,0,'bucket');
       counts.push([x,y,z,rand(),rand()])
    }
 }
 G('crowd');
 let attendance=typeof Look==='undefined'?a.seatingFraction:Look.cfg.centenaryCrowd;
 for(let [x,y,z,u,v] of counts){
   let cluster=.8+.32*Math.sin(x*1.77+.25*z)+.27*Math.sin(z*3);
   if(u<attendance*(attendance>.6?1:Math.abs(x)<roofWidth*.5?1.52:.41)*cluster)P(x,y+.779,z-.112,.58,1.07,W,M.fan,0,Math.floor(v*12))
 }
 G('press');
 const press=first+lower*depth,low=deck+lower*rise;
 box(0,low,press+2.47,vipW,vipTop-low,4.42,0x626e74,M.concrete);
 for(let j of [0,1]){
   let y=low+.98+j*vipDepth,w=j?4.98:vipW-.45,z=press-(j?.39:.14);
   B(0,y,z,w+.22,1.39,.167,0x454d54);
   P(0,y,z-.105,w,1.196,0x4b5960,M.steel);
   P(0,y+.19,z-.109,w,.77,0xbfced6,M.steel);
   for(let x=-w*.5;x<=w*.5;x+=1.144)B(x,y,z-.132,.054,1.213,.056,D);
   B(0,y-.776,z-.071,w+.31,.174,.28,0xafb1ad)
 }
 box(0,low,press-.223,1.27,2.105,.12,0x202325);
 const [landing,deep,landY]=a.landing;
 B(0,landY-.29,press-.52,landing,.58,deep,0xadaeab,M.concrete);
 for(let i of sides){
   const x=i*landing*.5;
   for(let k=0;k<8;k++){
     let u=i*(k+.5)*landing/16,y=landY+.155*k;
     box(u,landY-.04,press-.581,landing/16,.156*(k+1),deep*.72,0x777a7c);
     T(u,y,press-1.20,.823,.022,W)
   }
   L([0,landY+.77,press-1.20],[x,landY+2,press-1.20],.037,W)
 }
 for(let i of sides){
   box(i*(a.length-a.wing[0])*.5,deck,hall,a.wing[0],a.wing[1]-deck,a.depth,0x8c9296,M.concrete)
 }
 // Cantilever ends, triangulated webs, corrugations and arched centre.
 G('roof');
 let mid=lip+span*.5;
 B(0,height,mid,roofWidth,fascia,span,0x565e60,M.roof);
 B(0,height-.16,lip,roofWidth,.095,.15,D,M.steel);
 for(let z=lip;z<=lip+span;z+=1.44)B(0,height-.285,z,roofWidth,.198,.19,0x4e5352,M.steel);
 for(let x of a.columns){
   let z=wall+1.29;
   T(x,deck,z,height-deck,a.post,0x757d7c);
   T(x,top,z+7.57,height-top,a.post,0x6b6f71);
   for(let i of sides)L([x,height-a.brace,z],[x+i*a.brace,height-.19,z],.061);
   B(x,height-.44,mid,.124,.184,span,D,M.steel)
 }
 for(let i of sides){
   let x=i*roofWidth*.5;
   B(x,height-.621,mid,.092,.09,span,D,M.steel);
   for(let j=0;j<16;j++)L([x,height-(j%2?.62:.12),lip+j*span/16],[x,height-(j%2?.12:.62),lip+(j+1)*span/16],.052,0x404951)
 }
 const [vw,vh,n,poles]=a.vault;
 function crown(i,z){
    let u=2*i/n-1;return [u*vw*.5,height+.176+vh*(1-u*u),z]
 }
 for(let i=0;i<n;i++){
    let A=crown(i,lip-.015),Z=crown(i+1,lip-.015);
    Q([(A[0]+Z[0])*.5,(A[1]+Z[1])*.5,mid],[Z[0]-A[0],Z[1]-A[1],0],[0,0,-span],0xbec1bf,M.steel);
    for(let z of [lip,lip+span]){
       let y=(A[1]+Z[1])/2;
       P((A[0]+Z[0])/2,(y+height)*.5,z-.021,vw/n+.004,y-height+.061,0xc2c5be,M.paint);
       L(crown(i,z-.035),crown(i+1,z-.035),.056,light);
       if(!(i%2))T(A[0],height+.14,z-.052,A[1]-height-.131,.011,0x939b9c)
    }
 }
 for(let i=0;i<poles;i++){
   let x=(i-(poles-1)/2)*2.11;
   T(x,height+1,lip+2.17,a.antenna+.81,.028,light)
 }
 P(0,height+vh*.486,lip-.104,a.emblem*1.61,a.emblem,0xe4e0d4,M.decal,pi,0);
 B(0,7.289,wall+a.depth,full,.85,.11,0x4a5359);
 for(let i of sides)B(i*vipW*.39,low+vipDepth*.5,press-.16,2.01,.097,.193,light);
 G('boundary');
 const [zWall,wallH,thick]=e.wall,[bw,bh,joint]=e.block;
 const [gate,gw,gh]=d.gate;
 box(0,0,zWall-.029,e.fenceX*2,wallH,thick,0x948167,M.stone);
 for(let row=0;row<wallH/bh-.2;row++){
   for(let x=-e.fenceX+(row%2)*bw*.5;x<e.fenceX;x+=bw){
     B(x,row*bh+bh/2,zWall,bw-joint,bh-joint,thick+rand()*.018,tint(0xdec899,.94+.113*rand()),M.stone)
   }
 }
 B(0,wallH,zWall,e.fenceX*2,.121,.428,0xc2b493,M.stone);
 box(gate,0,zWall+.26,gw,gh,.129,0x757b7a,M.steel);
 for(let x=0;x<9;x++)box(gate-gw/2+gw*x/9,.04,zWall+.338,.014,gh-.08,.018,D);
 B(gate-.404,1,zWall+.361,.269,.048,.041,D);
 const [binW,binH,binD]=d.bin;
 for(let x of d.bins){
    let z=zWall+.52;
    B(x,binH*.54,z,binW,binH*.87,binD,0x25292c,M.steel);
    B(x,binH,z,binW+.062,.115,binD+.062,0x151a1a);
    for(let i of sides)L([x+i*.19,.105,z-.18],[x+i*.275,.105,z-.18],.104,0x101314)
 }
 const [adW,adH,run,goalEnd]=e.board;
 let slot=0;
 for(let i of sides){
    for(let j=0;j<9;j++){
       const x=i*(tw+(j+.5)*adW);
       B(x,adH/2,run-.044,adW,adH,.088,D);
       P(x,adH/2,run+.005,adW-.016,adH,W,M.board,0,++slot)
    }
    for(let j=0;j<16;j++){
       const z=(j-7.5)*adW;
       B((goalEnd+.05)*i,adH/2,z,.088,adH,adW,D);
       P(i*goalEnd,adH/2,z,adW-.016,adH,W,M.board,-i*r,++slot)
    }
    const x=i*e.fenceX,H=e.netHeight;
    P(x,H/2,0,2*37.44,H,0x7f8784,M.net,r);
    P(x-i*.042,1.37,0,74.81,2.74,0x565d60,M.chain,r);
    if(i>0){
       box(x+.12,0,0,.123,e.blueHeight,73.5,0xb0bfca,M.roof);
       for(let j=-36;j<=36;j+=2)T(x-.03,0,j,e.blueHeight,.038,S);
       box(x-1,0,33,4.1,5.15,6.05,0x97a9b5,M.roof)
    }
    for(let j=-6;j<=6;j++)T(x,0,j*e.poleSpacing,H+.18,.066,light);
    for(let y of [2.65,H*.59,H])L([x,y,-37.11],[x,y,37.11],.026,S);
    box(i*59.97,-.014,-1.01,2,.02,75,0xc0b49d,M.concrete)
 }
 for(let [x,z] of e.spares)goal(x,z,Math.sign(x),.67);
 G('perimeterNet');
 const stop=e.fenceZ;
 P(0,e.netHeight/2,stop,2*e.fenceX,e.netHeight,0x707a73,M.net);
 P(0,wallH+1.05,stop+.037,2*e.fenceX,2.16,0x5e6965,M.chain);
 for(let j=-10;j<=10;j++){
    T(j*e.poleSpacing,0,stop,e.netHeight+.184,.057,S);
    T((j+.5)*e.poleSpacing,wallH,zWall,2.37,.027,D)
 }
 for(let y of [wallH+2.14,e.netHeight*.65,e.netHeight])L([-e.fenceX,y,stop],[e.fenceX,y,stop],.019,D);
 // Scoreboard and the independent fourth official shelter.
 G('score');
 const [sx,sz,sw,sh,bottom,sd]=d.screen,front=sz+sd*.5;
 const magenta=0xbe2474;
 for(let i of sides)T(sx+i*(sw*.5-.18),0,sz,bottom+.13,.108,0x606872);
 box(sx,bottom,sz,sw,sh,sd,magenta,M.paint);
 let [ew,eh]=d.display;
 B(sx,bottom+sh*.648,front+.03,ew+.269,eh+.197,.115,black);
 P(sx,bottom+sh*.648,front+.091,ew,eh,W,M.screen);
 P(sx,bottom+.98,front+.021,3.23,1.42,W,M.decal,0,1);
 B(0,d.banner[1]*.5,d.banner[2]-.041,d.banner[0],d.banner[1],.072,0x524b4b);
 P(0,d.banner[1]*.5,d.banner[2],d.banner[0],d.banner[1],W,M.decal,0,2);
 const [fw,fd,fh]=d.fourth;
 B(0,fh,d.seatZ,fw,.083,fd,0xbabfc0,M.shell);
 for(let j of sides)T(j*(fw/2-.03),0,d.seatZ-.593,fh,.047,light);
 B(0,.546,d.seatZ,fw-.25,.12,.48,D);
 for(let j=-1;j<=1;j++)B(j*.68,.047,d.seatZ,.57,.57,.53,0x773d4e,M.seat,pi,'chair');
 G('kit');
 template('drum',m=>m.pipe([0,-.5,0],[0,.5,0],1,1,W,0,14,true));
 for(let index=0;index<2;index++){
   let center=d.centres[index],back=d.front-d.depth,cy=d.height-d.curveRadius;
   G('bench'+index);
   let skin=j=>{let a=(j/d.curveSteps)*r;return [cy+d.curveRadius*Math.sin(a),back+d.curveRadius*(1-Math.cos(a))]};
   // The shelter is unsealed at the front. Draw both sides of the perspex.
   P(center,cy*.5,back,d.length,cy,0x91b6bf,M.shell);
   for(let j=0;j<d.curveSteps;j++){
      let [y,z]=skin(j),[Y,Z]=skin(j+1);
      Q([center,(y+Y)/2,(z+Z)/2],[d.length,0,0],[0,Y-y,Z-z],0x88aebc,M.shell)
   }
   F(center,d.height,d.front-(d.depth-d.curveRadius)/2,d.length,d.depth-d.curveRadius,0x8eb6c0,M.shell);
   for(let sign of sides){
     let x=center+sign*d.length/2;
     P(x,cy/2,back+d.depth*.5,d.depth,cy,0xacc7c9,M.shell,r);
     P(x,cy+d.curveRadius/2,d.front-(d.depth-d.curveRadius)/2,d.depth-d.curveRadius,d.curveRadius,0xacc7c9,M.shell,r);
     for(let j=0;j<d.curveSteps;j++)quad([x,cy,back+d.curveRadius],[x,...skin(j)],[x,...skin(j+1)],0x96b3bd,M.shell);
     T(x,0,d.front,d.height,.035,light);
     B(x,.137,back+d.depth*.5,.064,.133,d.depth,light,M.steel)
   }
   for(let i=0;i<d.posts;i++){
     const x=center+d.length*(i/(d.posts-1)-.5),radius=d.steel*.58;
     T(x,.013,back,cy,radius,light);
     for(let k=0;k<d.curveSteps;k++)L([x,...skin(k)],[x,...skin(k+1)],radius,light);
     L([x,d.height,back+d.curveRadius],[x,d.height,d.front],radius,light);
     for(let y of [.25,.85,cy]){
        B(x,y,back+.018,.088,.115,.029,S,M.steel);
        L([x,y,back+.021],[x,y,back+.056],d.bolt,D)
     }
     B(x,.04,back,.171,.05,.213,S,M.steel)
   }
   for(let [y,z] of [[.14,back],[cy,back],skin(9),[d.height,d.front],[d.height,back+d.curveRadius]]){
      B(center,y,z,d.length+.043,.057,.058,0xc6c9c7,M.steel)
   }
   B(center,.306,d.seatZ,d.length-.19,.112,.203,D,M.steel);
   B(center,.155,d.seatZ-.456,d.length-.16,.23,.036,0x8a4353);
   for(let j=0;j<d.seats;j++){
      let x=center+(j-(d.seats-1)*.5)*d.seatPitch;
      B(x,.052,d.seatZ,...d.seat,tint(0xb65e75,.77+rand()*.32),M.seat,pi,'chair');
      B(x,.164,d.seatZ,.094,.314,.178,D,M.steel);
      F(x,.035,d.seatZ,.552,.557,0x411925,M.shade);
      if(j%2===0){
         const [rad,h]=d.bottle,bz=d.seatZ+.684;
         B(x+.206,.04+h/2,bz,rad,h,rad,0x99b6c4,M.steel,0,'drum');
         B(x+.206,.04+h*.55,bz,rad+.001,.097,rad+.001,0x237895,M.paint,0,'drum');
         B(x+.206,.054+h,bz,rad*.61,.031,rad*.61,0x1b5b94,M.paint,0,'drum')
      }
      if(j%4===0){
         const [w,h,l]=d.bag,Z=d.seatZ+.414;
         B(x-.05,.049+h/2,Z,w,h,l,0x202b3a,M.rubber);
         B(x-.05,.049+h/2,Z+l/2,w*.89,h*.64,.027,0x313e51);
         for(let u of [-.148,.048])B(x+u,.171,Z,.044,h+.04,l+.037,0x121820);
         B(x-.051,.321,Z,.218,.025,.027,black)
      }
   }
 }
}
