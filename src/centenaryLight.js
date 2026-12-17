// A NOAA fractional-year solar position projected into the pitch basis.
// Time in the spec is UTC so the summer time offset is never applied twice.
function centenaryLight(name, s = CentenarySpec) {
  const [time, cover, exposure] = s.conditions[name] || s.conditions.summer;
  const date = new Date(time),
    yr = date.getUTCFullYear(),
    hours = date.getUTCHours() + date.getUTCMinutes() / 60;
  const day = (date - Date.UTC(yr, 0, 1)) / 86400000;
  const a = ((2 * Math.PI) / 365) * (day - 0.5),
    c = Math.cos,
    b = Math.sin,
    d = Math.PI / 180;
  const e =
    229.18 *
    (0.000075 +
      0.001868 * c(a) -
      0.032077 * b(a) -
      0.014615 * c(2 * a) -
      0.040849 * b(2 * a));
  const decl =
    0.006918 -
    0.399912 * c(a) +
    0.070257 * b(a) -
    0.006758 * c(2 * a) +
    0.000907 * b(2 * a) -
    0.002697 * c(3 * a) +
    0.00148 * b(3 * a);
  const h = d * (15 * hours + e / 4 + s.origin.lon - 180),
    lat = d * s.origin.lat;
  const N = c(lat) * b(decl) - b(lat) * c(decl) * c(h),
    E = -c(decl) * b(h);
  const bearing = d * s.origin.bearing;
  const sun = [
    E * b(bearing) + N * c(bearing),
    b(lat) * b(decl) + c(lat) * c(decl) * c(h),
    E * c(bearing) - N * b(bearing),
  ];
  return { sun, cover, exposure, night: name === "night" ? 1 : 0 };
}
function stadiumCamera(
  eye,
  target,
  fov,
  aspect,
  shift = 0,
  span = 0,
  up = [0, 1, 0],
) {
  const { unit, sub, cross, dot, mul } = OfficeMath;
  const f = unit(sub(target, eye)),
    right = unit(cross(f, up)),
    above = unit(cross(right, f)),
    [closeClip, far] = CentenarySpec.lens.clip;
  // Maximise depth precision for decals seen across the full pitch. Keep
  // the short near distance inside either shelter and the lower terrace.
  const near = eye[1] > 3.2 || Math.abs(eye[2]) < 29 ? 0.22 : closeClip;
  const k = span ? 1 / span : 1 / Math.tan((fov * Math.PI) / 360);
  const rows = [
    mul(right, k / aspect),
    mul(above, k),
    mul(f, span ? 2 / (far - near) : (far + near) / (far - near)),
    span ? [0, 0, 0] : f.slice(),
  ];
  for (let row of rows) row.push(-dot(row, eye));
  rows[2][3] -= span
    ? (far + near) / (far - near)
    : (2 * far * near) / (far - near);
  if (span) rows[3][3] = 1;
  for (let i = 0; i < 4; i++) rows[1][i] += shift * rows[3][i];
  return {
    eye,
    f,
    right,
    above,
    lens: [aspect / k, 1 / k, shift],
    span,
    matrix: new Float32Array(
      Array.from({ length: 16 }, (_, i) => rows[i % 4][i >> 2]),
    ),
  };
}
function stadiumSigns() {
  const cv = document.createElement("canvas");
  cv.width = 4096;
  cv.height = 1024;
  const c = cv.getContext("2d");
  const list = CentenarySpec.artwork;
  for (let i = 0; i < list.length; i++) {
    const [word, bg, fg] = list[i];
    c.setTransform(1, 0, 0, 1, 512 * (i % 8), 128 * (i >> 3));
    c.fillStyle = bg;
    c.fillRect(0, 0, 512, 128);
    c.textAlign = "center";
    c.fillStyle = fg;
    if (i === 0) {
      c.save();
      c.scale(2.92, 1);
      c.beginPath();
      c.arc(88, 64, 52, 0, 7);
      c.fill();
      c.fillStyle = bg;
      c.font = "bold 44px Arial";
      c.fillText(word, 88, 79);
      c.restore();
    } else {
      c.font = "italic 900 " + (i === 2 ? 86 : 71) + "px Arial";
      c.fillText(word, 256, 88, 461);
      if (i > 2) {
        c.fillStyle = fg;
        c.fillRect(10, 10, 9, 108);
        c.fillRect(493, 10, 9, 108);
      }
    }
  }
  return cv;
}
const stadiumVertex = `
layout(location=0) in vec3 point;
layout(location=1) in vec3 normal;
layout(location=2) in vec2 uv;
layout(location=3) in vec3 A;
layout(location=4) in vec3 B;
layout(location=5) in vec3 C;
layout(location=6) in vec3 origin;
layout(location=7) in vec4 pigment;
uniform vec3 eye;
uniform mat4 vp;
out vec3 P,N,base;
out vec2 U;
flat out int kind,slot;
void main(){
 kind=int(pigment.w);
 slot=int(fract(pigment.w)*1024.+.5);
 base=pigment.rgb/255.;
 U=uv;
 P=origin+A*point.x+B*point.y+C*point.z;
 N=normalize(normal.x*normalize(A)+normal.y*normalize(B)+normal.z*normalize(C));
 if(kind==11||kind==25){
    vec3 l=eye-origin;
    vec3 side=normalize(vec3(l.z,0.,-l.x));
    P=origin+side*length(A)*point.x+B*point.y;
    N=normalize(l);
 }
 gl_Position=vp*vec4(P,1.);
}`;
const stadiumSky = `
uniform sampler2D air;
uniform vec3 sun;
uniform vec3 weather;
float sat(float x){return clamp(x,0.,1.);}
vec3 sky(vec3 ray){
 float height=max(0.,ray.y);
 float glow=max(dot(ray,sun),0.);
 float noon=smoothstep(.01,.6,sun.y);
 float dusk=(1.-noon)*(1.-weather.z);
 float grey=weather.x;
 vec3 blue=mix(vec3(.21,.51,.79),vec3(.48,.58,.68),grey);
 vec3 horizon=mix(vec3(.834,.895,.919),vec3(1.,.747,.551),dusk);
 vec3 day=mix(horizon,blue,pow(height,.5));
 day+=vec3(.17,.109,.092)*pow(glow,9.);
 vec2 coord=ray.xz*.038/(height+.112)+vec2(.22,.37);
 float f=texture(air,coord).r;
 float m=texture(air,coord*3.32+.441).r;
 float density=smoothstep(.644-.296*grey,.751-.231*grey,f*.81+m*.19);
 float shadow=sat((f-.47)*1.37);
 vec3 cloud=mix(vec3(1.,.985,.967),vec3(.502,.551,.598),shadow*grey);
 cloud*=1.+.06*m;
 day=mix(day,cloud,sat(density+smoothstep(.48,.99,grey)*.79));
 day+=vec3(1.,.97,.82)*smoothstep(.99972,.99995,glow)*(1.-grey);
 return mix(day,vec3(.019,.047,.094)+.09*(1.-height)+.041*density,weather.z);
}
`;
const stadiumFragment =
  stadiumSky +
  `
uniform sampler2D grain,plants,signs,scores,crowd,people,lapSuit;
uniform vec3 eye;
uniform vec4 roof,deck,pitchInfo;
uniform vec2 dugouts;
uniform vec4 shelter,fabrication,course,boxes,circles;
uniform float paintWidth;
uniform mat4 shadowMatrix;
uniform highp sampler2DShadow shelterShadow;
uniform float goalWidth,cut;
uniform vec3 towers[4];
in vec3 P,N,base;
in vec2 U;
flat in int kind,slot;
out vec4 frag;
float hash(vec2 a){
 vec3 p=fract(vec3(a.xyx)*vec3(.1031,.103,.0973));p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);
}
float edge(vec2 uv,float width){
 vec2 q=abs(fract(uv-.5)-.5);
 vec2 aa=max(vec2(.0001),fwidth(uv));
 vec2 wire=1.-smoothstep(vec2(width)-aa*.5,vec2(width)+aa*.5,q);
 return max(wire.x,wire.y)*(1.-smoothstep(.28,1.03,max(aa.x,aa.y)));
}
// Hardware comparison taps cover about 25 mm in the technical area.
float frameShadow(vec3 p,vec3 n) {
 vec3 q=(shadowMatrix*vec4(p+n*.012,1.)).xyz;
 q.z-=.002;
 if(any(lessThan(q,vec3(0.)))||any(greaterThan(q,vec3(1.))))return 0.;
 vec2 dt=.53/vec2(textureSize(shelterShadow,0));
 float sum=texture(shelterShadow,q+vec3(dt,0.))+
           texture(shelterShadow,q-vec3(dt,0.))+
           texture(shelterShadow,q+vec3(-dt.x,dt.y,0.))+
           texture(shelterShadow,q+vec3(dt.x,-dt.y,0.));
 return 1.-sum*.25;
}
// Derive a softly changing normal from multiscale paving and masonry grain.
vec3 relief(vec3 n,float h,float strength){
 vec3 a=dFdx(P), b=dFdy(P);
 vec3 s=cross(b,n), t=cross(n,a);
 float area=dot(a,s);
 vec3 slope=sign(area)*(s*dFdx(h)+t*dFdy(h));
 return normalize(max(abs(area),.0000001)*n-strength*slope);
}
// Analytic field markings in metres. Fold about the centre, then
// integrate narrow markings over a pixel footprint at shallow angles.
float stripe(float d){
 float dx=clamp(fwidth(d),.001,4.);
 float width=max(paintWidth,.89*dx);
 return sat(.5+(.5*width-abs(d))/dx)*clamp(2.*paintWidth/dx,.327,1.);
}
float fieldPaint(vec2 p){
 vec2 a=abs(p);
 vec2 corner=pitchInfo.xy-a;
 vec2 goal=vec2(corner.x,a.y);
 float arc=length(goal-vec2(circles.y,0.));
 float line=max(stripe(p.x),stripe(length(p)-circles.x));
 line=max(line,stripe(max(goal.x-boxes.x,goal.y-boxes.y)));
 line=max(line,stripe(max(goal.x-boxes.z,goal.y-boxes.w)));
 line=max(line,stripe(arc-circles.x)*step(boxes.x,goal.x));
 line=max(line,stripe(length(corner)-circles.z));
 line=max(line,step(min(length(p),arc),circles.w));
 float border=min(corner.x,corner.y);
 return max(line*step(0.,border),stripe(border));
}
float castRoof(vec3 p){
 vec3 hit=p+sun*((roof.z-p.y)/max(.04,sun.y));
 float inside=min(roof.x*.5-abs(hit.x),min(hit.z-roof.y,roof.y+roof.w-hit.z));
 return (1.-step(roof.z-.12,p.y))*smoothstep(-.052,.052,inside);
}
void main(){
 vec3 V=normalize(eye-P),n=normalize(N);
 if(dot(n,V)<0.)n=-n;
 float dist=length(eye-P);
 if(cut>0. && P.y>.08 && dist<cut)discard;
 vec3 c=base;
 float alpha=1.;
 float gloss=0.;
 float emissive=0.;
 float glow=0.;
 vec2 xy=P.xy+vec2(P.z*.78,P.z*.24);
 vec2 world=abs(n.y)>.67?P.xz:(abs(n.x)>.68?P.zy:P.xy);
 vec2 tiled=world*.39;
 float noise=texture(grain,tiled).r-.5;
 float grit=texture(grain,world*1.236).g-.5;
 float flash=weather.z;
 vec3 key=mix(sun,normalize(vec3(-.54,.88,-.33)),flash);
 float direct=clamp((1.-weather.x)*1.34,.047,1.);
 float shade=castRoof(P);
 float lx=abs(P.x)-dugouts.x;
 float inRow=1.-smoothstep(dugouts.y-.13,dugouts.y+.14,abs(lx));
 float benchDepth=P.z-fabrication.z;
 float seatOcclusion=inRow*(1.-smoothstep(.05,.81,abs(benchDepth)));
 float grainMicro=texture(grain,world*.461,-1.).b-.5;
 float nearField=1.-smoothstep(5.,30.,dist);
 float ambient=1.;
 float diff=max(0.,dot(n,key));
 if(kind==6){
    vec3 fibre=texture(grain,P.xz*.6).rgb;
    vec2 tu=P.xz*vec2(.088,.104);
    float tufts=texture(grain,tu).b-.5;
    float angle=dot(normalize(V.xz+vec2(.001)),key.xz);
    float contrast=(.75+.48*abs(angle))*(.054+.033*direct);
    float roll=sin(3.14159265*(P.x/pitchInfo.w+.5));
    float sheen=sign(roll)*contrast*(.53+.47*abs(angle));
    float seam=smoothstep(.0,.032,abs(roll));
    c=mix(vec3(.202,.349,.144),vec3(.183,.359,.127),.28+.58*direct);
    // Vary the pile on three scales. Fine fibres merge into the broken
    // streaks left by brushing the pitch at a low, grazing angle.
    vec3 pile=texture(grain,P.xz*vec2(.17,.089),-1.42).rgb-.5;
    float brush=texture(grain,P.xz*vec2(.056,.014),-1.).g-.5;
    float patches=texture(grain,P.xz*.0089).r-.5;
    c*=1.+sheen+tufts*.28+noise*.153+pile.b*.42+brush*.33+pile.g*.29+grainMicro*.29;
    c*=vec3(1.)+patches*vec3(.61,.26,.12);
    c*=.933+.067*seam;
    float closeup=1.-smoothstep(3.,21.,dist);
    c*=1.+.218*(texture(grain,P.xz*vec2(.87,.49)).g-.5)*closeup;
    c*=1.+closeup*(.48*(fibre.b-.52)-.28*step(fibre.b,.235));
    float rake=texture(grain,vec2(P.x*.042,P.z*.12)).g-.5;
    c*=1.+rake*.23;
    if(slot==1)c*=vec3(.86,.94,.91);
    c*=1.-.197*(1.-smoothstep(.035,.51,V.y))*step(.1,key.y)*step(.35,direct)*(1.-direct);
    // Grazing sheen on the synthetic fibres, brightest toward the sun.
    c+=vec3(.282,.195,.074)*pow(max(.0,dot(-V,key)),4.)*direct;
    c+=vec3(.15,.079,.027)*direct*pow(max(0.,angle*-1.),2.)*(1.-smoothstep(.0,.52,V.y));
    if(slot==0){
      float paint=fieldPaint(P.xz);
      vec3 chalk=vec3(.91,.922,.889)*(1.+noise*.103+grainMicro*.181);
      c=mix(c,chalk,paint);
    }
    diff=max(0.,key.y+.24*(fibre.b-.5)*closeup);
    // Masts, goal supports and their crossbars projected onto the pile.
    vec2 foot=P.xz;
    vec2 dir=normalize(key.xz);
    vec2 side=vec2(-dir.y,dir.x);
    for(int j=0;j<4;j++){
      vec2 v=towers[j].xz-foot;
      float s=dot(dir,v);
      if(s>0.&&s<towers[j].y*length(key.xz)/max(.035,key.y))shade=max(shade,1.-smoothstep(.105,.229,abs(dot(side,v))));
    }
    vec2 hit=foot+key.xz*2.44/max(.03,key.y);
    if(abs(hit.y)<goalWidth*.5)shade=max(shade,1.-smoothstep(.038,.091,abs(abs(hit.x)-pitchInfo.x)));
    for(int i=-1;i<=1;i+=2)for(int j=-1;j<=1;j+=2){
      vec2 v=vec2(float(i)*pitchInfo.x,float(j)*goalWidth*.5)-foot;
      if(dot(dir,v)>0.&&dot(dir,v)<2.44*length(key.xz)/max(.03,key.y))shade=max(shade,1.-smoothstep(.033,.08,abs(dot(side,v))));
    }
    if(abs(P.x)<pitchInfo.x+3.&&P.z>pitchInfo.y)ambient*=.66+.34*smoothstep(.0,2.3,deck.x-P.z);
    // Long, soft contact under the stand. Trace the sightline to the sun.
    if(P.z>pitchInfo.y-19.&&key.z>.05&&abs(P.x)<pitchInfo.x+4.){
      float y=(deck.x-P.z)*key.y/key.z;
      shade=max(shade,1.-smoothstep(2.6,3.8,y));
    }
 }else if(kind==1||kind==5){
    gloss=kind==1?.185:.101;
    c*=1.+grit*.081+noise*.066+grainMicro*.137;
    if(kind==5&&P.z>deck.x){
       c*=1.143; ambient=.72+.28*smoothstep(0.,.61,U.y);
    }else if(kind==5){
       // The moulded seat back catches a cool, broad highlight at its lip.
       float up=smoothstep(.34,.79,P.y);
       ambient*=.7+.3*up;
       c+=vec3(.09,.061,.042)*pow(up,4.);
       c+=vec3(.13,.135,.14)*pow(1.-sat(dot(n,V)),3.);
       c*=.86+.14*smoothstep(.0,.13,length(vec2(benchDepth+.145,P.y-.399)));
       // A broad occlusion under the sitter, avoiding free-floating thighs.
       float lateral=abs(fract(lx/fabrication.w+.5)-.5);
       ambient*=.66+.34*smoothstep(.12,.43,lateral);
    }else{
       vec3 reflected=reflect(-V,n);
       float skyLight=smoothstep(-.28,.63,reflected.y);
       c=mix(c,mix(vec3(.17,.13,.142),vec3(.92,.958,.985),skyLight),.23);
       c+=vec3(.171,.178,.184)*pow(1.-sat(dot(n,V)),4.);
       c*=.71+.29*smoothstep(.01,.28,P.y);
    }
 }else if(kind==3||kind==4){
    float rim=pow(1.-sat(abs(dot(n,V))),3.);
    float runs=texture(grain,world*vec2(1.7,.083)).r;
    if(kind==4&&abs(n.x)<.01){
      float cylBase=shelter.z-fabrication.y;
      float cylCentre=shelter.x-shelter.y+fabrication.y;
      if(P.y>cylBase && P.z<cylCentre && abs(lx)<dugouts.y+.01){
        n=normalize(P-vec3(P.x,cylBase,cylCentre));
        if(dot(n,V)<0.)n=-n;
        rim=pow(1.-sat(dot(n,V)),3.);
      }
    }
    vec3 ref=reflect(-V,n);
    float clouds=texture(air,ref.xz*.093).r;
    vec3 reflected=mix(vec3(.41,.57,.64),vec3(.93,.96,.98),clouds);
    float scratches=texture(grain,world*.67).g;
    float dust=smoothstep(.529,.79,runs*.45+scratches*.55);
    float streak=texture(grain,vec2(world.x*2.1,world.y*.072)).r;
    dust+=.47*smoothstep(.59,.85,streak)*smoothstep(.39,.68,scratches);
    float horizon=smoothstep(-.02,.16,ref.y);
    reflected=mix(vec3(.144,.21,.152),reflected,horizon);
    c=mix(c,reflected,.78+.21*rim)*mix(1.,.48,flash);
    float seal=0.;
    if(kind==4){
      float rib=abs(fract((lx+dugouts.y)/fabrication.x+.5)-.5)*fabrication.x;
      seal=1.-smoothstep(.024,.068,rib);
      c*=1.-.53*seal;
    }
    alpha=clamp((kind==3?.24:.124)+rim*.47+dust*.32+grit*.135+.18*seal,.04,.81);
    float reflection=pow(max(dot(ref,key),0.),135.);
    c+=vec3(.86,.85,.73)*reflection;alpha+=.38*reflection;
    emissive=1.;
 }else if(kind==8||kind==18||kind==17||kind==20||kind==16||kind==2){
    float runs=texture(grain,world*vec2(.85,.087)).r-.5;
    c*=1.+noise*.226+grit*.14+runs*.109;
    if(kind==8||kind==18){
      c*=.69+.31*smoothstep(.0,.55+noise*.25,P.y);
      c*=1.-.28*smoothstep(.048,.404,runs)*smoothstep(.05,.82,fract(P.y*.35));
    }
    if(kind==8 && nearField>0.){
      // Alternating courses have a worn edge and dark, recessed mortar.
      float row=floor(P.y/course.y);
      vec2 uv=vec2((P.x+course.w)/course.x-.5*mod(row,2.)+.5,P.y/course.y);
      vec2 gap=(.5-abs(fract(uv)-.5))*course.xy;
      float edgeDist=min(gap.x,gap.y)+grit*.007;
      float lip=smoothstep(.003,.018,edgeDist);
      float stain=texture(grain,world*vec2(.32,.048)).r;
      float pores=texture(grain,world*.83,-1.2).g-.5;
      float pits=smoothstep(.171,.383,-pores);
      float h=lip*.002+noise*.007+pores*.00037;
      n=relief(n,h,nearField);
      diff=max(0.,dot(n,key));
      if(P.y<course.z-.06) c*=.88+.12*lip;
      float seep=smoothstep(.17,.74,stain)*smoothstep(.37,course.z,P.y);
      c*=1.076-.175*seep-.133*pits+.175*pores+.047*noise;
      c*=.91+.09*smoothstep(0.,.15,abs(P.y-course.z+.048));
      c*=.62+.38*smoothstep(.06,1.52,P.y+noise*.174);
    }
    if(kind==16)c*=.914+.086*cos(P.x*48.+P.z*39.);
    if(kind==17){
      ambient*=1.-.54*seatOcclusion;
      vec2 slab=world*1.35;
      float grout=edge(slab,.006);
      float colourShift=hash(floor(slab))-.5;
      float aggregate=texture(grain,world*.415,-1.3).g-.5;
      c*=.922+.095*colourShift-.186*grout+.44*aggregate+.44*grainMicro;
      c=mix(c,vec3(.74,.595,.567),smoothstep(.11,.29,grit+noise*.38)*.17);
      n=relief(n,aggregate*.0009-grout*.0018+noise*.0015,nearField);
      diff=max(0.,dot(n,key));
      if(weather.x>.98)gloss=.152;
      vec2 canopy=P.xz+key.xz*(shelter.z/max(.075,key.y));
      if(abs(abs(canopy.x)-dugouts.x)<dugouts.y&&abs(canopy.y-shelter.x)<shelter.y)
        shade=max(shade,.182);
    }
    if(kind==20&&dist>500.)c*=.93+.092*sin(P.y*1.7+P.x*.078);
 }else if(kind==7){
    c*=.98+grainMicro*.32+grit*.27;
    gloss=.031;ambient*=.82+.18*n.y;
 }else if(kind==9||kind==10){
    vec2 cell=world*(slot==1?1./pitchInfo.z:kind==10?14.1:6.415);
    if(kind==10)cell=mat2(.707,.707,-.707,.707)*cell;
    float grid=edge(cell,slot==1?.027:.014);
    if(grid<.061)discard;
    alpha=grid;
    if(slot==1)c=vec3(1.22);
 }else if(kind==11||kind==25){
    vec2 stride=vec2(4.,3.);
    vec2 tc=(vec2(float(slot%4),float(slot/4))+clamp(U,.004,.996))/stride;
    vec4 cut=kind==11?texture(plants,tc):texture(crowd,tc);
    if(cut.a<.29)discard;
    alpha=smoothstep(.27,.69,cut.a);
    c*=cut.rgb;
    diff=.644;
 }else if(kind==12){
    c=texture(scores,U).rgb;
    emissive=1.;
 }else if(kind==13||kind==15){
    int id=slot+(kind==13?2:0);
    c=texture(signs,(vec2(float(id%8),float(id/8))+clamp(U,.009,.991))/8.).rgb;
    if(kind==15&&slot==1)c=mix(vec3(.741,.135,.433),c,smoothstep(.63,.87,c.g));
 }else if(kind==14){
    vec2 g=fract(U*vec2(6.,5.))-.5;
    float spot=1.-smoothstep(.33,.437,length(g));
    c=mix(vec3(.158),mix(vec3(.64,.68,.69),vec3(1.74,1.78,1.94),flash),spot);
    emissive=1.;
 }else if(kind==21){
    c*=.924+grit*.15+grainMicro*.24+noise*.171;
 }else if(kind==22){
    c=vec3(.042,.028,.029);alpha=.52*(1.-smoothstep(.28,.51,length(U-.5)));emissive=1.;
 }else if(kind==26){
    c=(slot==1 ? texture(lapSuit,U).rgb : texture(people,U).rgb)*base;
    gloss=.037;
    ambient*=.78+.22*smoothstep(.21,1.1,P.y);
 }
 if(P.z>deck.x-.5&&P.z<deck.x+deck.y&&P.y<roof.z-.2&&abs(P.x)<roof.x*.5){
    ambient*=.69+.146*(1.-smoothstep(1.,9.,P.z-deck.x));shade=max(shade,.76);
 }
 if(P.z< -33.&&P.z> -41.&&P.y<3.&&abs(P.x)<19.8){
    float inShade=inRow*(1.-smoothstep(-.21,1.4,benchDepth));
    ambient*=1.-(.107+.156*(1.-smoothstep(.14,1.36,P.y)))*inShade;
    if(kind!=4&&kind!=22&&kind!=9&&kind!=10){
      float blocker=frameShadow(P,n);
      shade=max(shade,blocker);
      ambient*=1.-(.071+.064*direct)*blocker;
    }
 }
 vec3 warm=mix(vec3(1.14,.848,.641),vec3(1.024,1.019,.984),smoothstep(.015,.58,sun.y));
 vec3 indirect=mix(vec3(.789,.827,.875),vec3(.571,.653,.744),direct)+.161*n.y;
 vec3 energy=(indirect+direct*(1.-shade)*warm*diff*.57)*ambient;
 energy+=vec3(.097,.068,.032)*(1.-max(n.y,0.))*(.43+direct);
 vec3 halfVec=normalize(key+V);
 vec3 lit=c*energy+gloss*(1.-shade)*pow(max(0.,dot(n,halfVec)),32.);
 vec3 night=vec3(.193,.239,.341)+vec3(.64,.671,.701)*(.57+.43*n.y)*(1.-smoothstep(43.,102.,length(P.xz)));
 lit=mix(lit,night*c*ambient*(1.-.245*shade),flash);
 vec3 rgb=mix(lit,c,emissive);
 float haze=1.-exp(-max(dist-9.,0.)*(.00074+.00069*weather.x));
 haze=min(haze,.58);
 rgb=mix(rgb,mix(vec3(.814,.86,.885),vec3(.069,.102,.156),flash),haze);
 frag=vec4(rgb,alpha);
}`;
