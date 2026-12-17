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
uniform sampler2D grain,plants,signs,scores,crowd,people;
uniform vec3 eye;
uniform vec4 roof,deck,pitchInfo;
uniform vec2 dugouts;
uniform vec4 shelter;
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
 float detail=1.;
 float ambient=1.;
 float diff=max(0.,dot(n,key));
 if(kind==6){
    vec3 fibre=texture(grain,P.xz*.6).rgb;
    vec2 tu=P.xz*vec2(.088,.104);
    float tufts=texture(grain,tu).b-.5;
    float angle=dot(normalize(V.xz+vec2(.001)),key.xz);
    float contrast=(.42+.49*abs(angle))*(.032+.019*direct);
    float roll=sin(3.14159265*(P.x/pitchInfo.w+.5));
    float sheen=(sign(roll)*contrast*(.34+angle*.43+V.z*.51));
    float seam=smoothstep(.0,.032,abs(roll));
    c=mix(vec3(.333,.391,.215),vec3(.158,.462,.153),.59+.37*direct);
    c*=1.+sheen+tufts*.162+noise*.043+.045*(fibre.g-.5);
    c*=.984+.016*seam;
    float closeup=1.-smoothstep(3.,21.,dist);
    c*=1.+.218*(texture(grain,P.xz*vec2(.87,.49)).g-.5)*closeup;
    c*=1.+closeup*(.48*(fibre.b-.52)-.28*step(fibre.b,.235));
    float rake=texture(grain,vec2(P.x*.042,P.z*.12)).g-.5;
    c*=1.+rake*.065;
    if(slot==1)c*=vec3(.86,.94,.91);
    c*=1.-.197*(1.-smoothstep(.035,.51,V.y))*step(.1,key.y)*step(.35,direct)*(1.-direct);
    // Grazing sheen on the synthetic fibres, brightest toward the sun.
    c+=vec3(.282,.195,.074)*pow(max(.0,dot(-V,key)),4.)*direct;
    c+=vec3(.15,.079,.027)*direct*pow(max(0.,angle*-1.),2.)*(1.-smoothstep(.0,.52,V.y));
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
    if(abs(P.x)<pitchInfo.x+3.&&P.z>pitchInfo.y)ambient*=.79+.21*smoothstep(.0,2.3,deck.x-P.z);
 }else if(kind==1||kind==5){
    gloss=kind==1?.134:.087; if(kind==5&&P.z>deck.x)c*=1.143;
    c*=1.+grit*.098+noise*.059;
    if(kind==5&&P.z>deck.x)ambient=.68+.32*smoothstep(0.,.61,U.y);
 }else if(kind==3||kind==4){
    float rim=pow(1.-abs(dot(n,V)),3.);
    float runs=texture(grain,world*vec2(1.7,.083)).r;
    vec3 ref=reflect(-V,n);
    float clouds=texture(air,ref.xz*.093).r;
    vec3 reflected=mix(vec3(.41,.57,.64),vec3(.93,.96,.98),clouds);
    float scratches=texture(grain,world*.67).g;
    float dust=smoothstep(.529,.79,runs*.45+scratches*.55);
    float streak=texture(grain,vec2(world.x*2.1,world.y*.072)).r;
    dust+=.47*smoothstep(.59,.85,streak)*smoothstep(.39,.68,scratches);
    c=mix(c,reflected,.49+.46*rim)*mix(1.,.51,flash);
    alpha=clamp((kind==3?.24:.157)+rim*.36+dust*.24+grit*.115,.044,.76);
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
    if(kind==16)c*=.914+.086*cos(P.x*48.+P.z*39.);
    if(kind==17){
      if(P.z < -35.58) {
        float toSeat=abs(P.z+37.17);
        float across=abs(abs(P.x)-dugouts.x);
        ambient*=1.-.49*(1.-smoothstep(.11,.76,toSeat))*(1.-smoothstep(dugouts.y-.12,dugouts.y+.21,across));
      }
      c*=1.-.125*edge(world*1.35,.007);
      vec2 canopy=P.xz+key.xz*(shelter.z/max(.075,key.y));
      if(abs(abs(canopy.x)-dugouts.x)<dugouts.y&&abs(canopy.y-shelter.x)<shelter.y){
        shade=max(shade,.24+.64*edge(canopy*vec2(.46,.55),.02));
      }
    }
    if(kind==20&&dist>500.)c*=.93+.092*sin(P.y*1.7+P.x*.078);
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
    c*=.99+grit*.114;
 }else if(kind==22){
    c=vec3(.042,.028,.029);alpha=.32*(1.-smoothstep(.28,.51,length(U-.5)));emissive=1.;
 }else if(kind==26){
    c=texture(people,U).rgb*base;
    gloss=.037;
    ambient*=.78+.22*smoothstep(.21,1.1,P.y);
 }
 if(P.z>deck.x-.5&&P.z<deck.x+deck.y&&P.y<roof.z-.2&&abs(P.x)<roof.x*.5){
    ambient*=.87;shade=max(shade,.57);
 }
 if(P.z< -34.&&P.z> -39.&&P.y<2.3 && abs(abs(P.x)-dugouts.x)<dugouts.y){
    ambient*=.894+.106*smoothstep(-37.4,-35.6,P.z);
    if(P.y<1.)ambient*=.85+.15*smoothstep(-37.5,-36.4,P.z);
 }
 vec3 warm=mix(vec3(1.14,.848,.641),vec3(1.024,1.019,.984),smoothstep(.015,.58,sun.y));
 vec3 indirect=mix(vec3(.86,.896,.948),vec3(.666,.716,.788),direct)+.102*n.y;
 vec3 energy=(indirect+direct*(1.-shade)*warm*diff*.472)*ambient;
 energy+=vec3(.097,.068,.032)*(1.-max(n.y,0.))*(.43+direct);
 vec3 halfVec=normalize(key+V);
 vec3 lit=c*energy+gloss*(1.-shade)*pow(max(0.,dot(n,halfVec)),32.);
 vec3 night=vec3(.193,.239,.341)+vec3(.64,.671,.701)*(.57+.43*n.y)*(1.-smoothstep(43.,102.,length(P.xz)));
 lit=mix(lit,night*c,flash);
 vec3 rgb=mix(lit,c,emissive);
 float haze=1.-exp(-max(dist-9.,0.)*(.00074+.00069*weather.x));
 haze=min(haze,.58);
 rgb=mix(rgb,mix(vec3(.814,.86,.885),vec3(.069,.102,.156),flash),haze);
 frag=vec4(rgb,alpha);
}`;
