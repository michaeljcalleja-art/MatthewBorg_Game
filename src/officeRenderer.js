// One shared perspective scene, with a WebGL 2 depth pass for the key light.
// The world, rigs and camera are also consumable by the CPU renderer below.
function officeGPU(canvas, meshes, textures) {
  const gl = canvas.getContext("webgl2", {
    alpha: false,
    antialias: Look.q > 0,
    depth: true,
    powerPreference: "low-power",
  });
  if (!gl) return null;
  const trash = [];
  function own(resource, free) {
    trash.push(() => gl[free](resource));
    return resource;
  }
  function build(vert, frag) {
    const prog = own(gl.createProgram(), "deleteProgram");
    for (let [src, type] of [
      [vert, gl.VERTEX_SHADER],
      [frag, gl.FRAGMENT_SHADER],
    ]) {
      let shader = gl.createShader(type);
      gl.shaderSource(shader, "#version 300 es\n" + src);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS))
        throw Error(gl.getShaderInfoLog(shader));
      gl.attachShader(prog, shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS))
      throw Error(gl.getProgramInfoLog(prog));
    return prog;
  }
  const depth = build(
    "layout(location=0) in vec3 p;uniform mat4 light; void main(){gl_Position=light*vec4(p,1.);}",
    "precision mediump float;void main(){}",
  );
  const vertexSource = `
 layout(location=0) in vec3 pos;
 layout(location=1) in vec3 normal;
 layout(location=2) in vec3 tex;
 layout(location=3) in vec3 color;
 uniform mat4 projection,light;
 out vec3 P,N,tint,S;
 out vec2 uv;
 flat out int kind;
 void main(){
  P=pos;N=normal;tint=color;uv=tex.xy;kind=int(tex.z+.5);
  S=(light*vec4(pos,1.)).xyz*.5+.5;
  gl_Position=projection*vec4(pos,1.);
 }`;
  const fragmentSource = `
 precision highp float;
 precision highp sampler2DShadow;
 uniform sampler2D justin,polo,matt,suit,art,relief,mainRelief;
 ${skinSurfaceGLSL}
 uniform sampler2DShadow occluders;
 uniform vec3 eye,key;
 uniform vec2 viewport;
 uniform int quality;
 in vec3 P,N,tint,S;
 in vec2 uv;
 flat in int kind;
 out vec4 pixel;
 float hash(vec2 v){
   vec3 p=fract(vec3(v.xyx)*vec3(.1031,.1030,.0973));
   p+=dot(p,p.yzx+33.33);
   return fract((p.x+p.y)*p.z);
 }
 float visibility(float cosine){
   if(quality==0 || S.x<=0.||S.x>=1.||S.y<=0.||S.y>=1.)return 1.;
   vec3 p=S-vec3(0.,0.,.00039+.00052*(1.-cosine));
   if(quality==1)return texture(occluders,p);
   vec2 stepSize=vec2(.00138,.00138);
   if(quality==2){
     vec2 o=.61*stepSize;
     return .25*(texture(occluders,p+vec3(o,0.))+texture(occluders,p-vec3(o,0.))
      +texture(occluders,p+vec3(o.x,-o.y,0.))+texture(occluders,p+vec3(-o.x,o.y,0.)));
   }
   float v=0.;
   for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)v+=texture(occluders,p+vec3(vec2(float(i),float(j))*stepSize,0.));
   return v/9.;
 }
 vec3 surface(){
   if(kind==1)return texture(justin,uv,-.62).rgb;
   if(kind==2||kind==12)return texture(polo,uv,-.44).rgb;
   if(kind==3)return texture(matt,uv,-.62).rgb;
   if(kind==4)return texture(suit,uv,-.44).rgb;
   return tint;
 }
 void main(){
   vec3 V=normalize(eye-P),n=normalize(N);
   if(dot(n,V)<0.)n=-n;
   if(kind==13||kind==16||kind==17){
     float coverage;
     vec3 L=normalize(key-P),H=normalize(L+V),albedo=tint;
     float cosine=max(0.,dot(n,L)),vis=1.;
     float braid=uv.x+.052*sin(11.*uv.y+25.*tint.r);
     float thread=hash(vec2(floor(braid*10.),tint.r));
     float fray=1.-.19*thread;

     float strand=.5+.5*cos(31.4159*braid);
     float edge=min(uv.x,1.-uv.x);
     coverage=smoothstep(.0,.27,edge)*smoothstep(.0,.23,fray-uv.y)*smoothstep(.0,.22,uv.y)*(.68+.39*strand+.29*thread);
     ${
       gl.getContextAttributes().antialias
         ? "if(coverage<.14){pixel=vec4(0.);return;}"
         : "if(coverage<.32)discard;"
     }
     // Tangent from the ribbon parametrisation, with a broad anisotropic lobe.
     vec3 tangent=dFdy(P)*dFdx(uv.x)-dFdx(P)*dFdy(uv.x);
     float hv=dot(normalize(tangent+vec3(1.e-13)),H);
     float gloss=pow(max(0.,1.-hv*hv),18.)*pow(max(0.,dot(H,n)),7.);
     vec3 rgb=albedo*albedo*(.62+.77*cosine)*(.64+.54*strand)+
       vec3(.016,.014,.013)*gloss*strand*vis;
     if(kind==13){
       vec2 hairUV=vec2(.045+1.6*tint.r*.48+braid*.061,.035+uv.y*.13);
       vec3 fibre=texture(justin,hairUV).rgb;
       rgb=mix(rgb,fibre*fibre*(.6+.7*cosine),.34);
     }else{
       float salt=kind==17 ? 0. : step(.79,thread);
       rgb*=.86+salt*.93;
     }
        pixel=vec4(sqrt(max(rgb,0.)),kind==17 ? smoothstep(.08,.47,coverage) : coverage);
     return;
   }
   vec3 albedo=surface();
   float rough=.64;
   bool mapped=(kind==1 && textureSize(relief,0).x>=2048)||(kind==3 && textureSize(mainRelief,0).x>=2048);
   if(mapped && uv.y<.68) {
     vec3 map=kind==1?texture(relief,uv).rgb:texture(mainRelief,uv).rgb;
     rough=map.b;
     n=skinRelief(n,P,uv,map.rg);
   }
   if(kind==4 && albedo.b>albedo.r) n=woolNormal(n,uv);
   vec3 L=normalize(key-P),D=normalize(vec3(1.29,1.3,-1.58)-P);
   float cosine=max(dot(n,L),0.);
   float vis=visibility(cosine);
   float shadow= .083+.917*vis;
   float occlusion= .75+.25*smoothstep(0.,.23,P.y);
   occlusion*=.83+.17*smoothstep(0.,.28,min(2.47-abs(P.x),2.23-abs(P.z)));
   float desk=length(P.xz);
   if(P.y<.69)occlusion*=.57+.43*smoothstep(.16,.84,desk);
   if(P.y<.08){
     occlusion*=.55+.45*smoothstep(.12,.54,length(vec2(P.x,abs(P.z)-.821)));
     occlusion*=.62+.38*smoothstep(.3,.45,desk);
   }
   if(abs(P.y-.756)<.002){
     occlusion*=.38+.62*smoothstep(.035,.093,length(P.xz-vec2(.325,.079)));
     occlusion*=.57+.43*smoothstep(.01,.064,length(max(abs(P.xz-vec2(.215,-.297))-vec2(.143,.021),0.)));
     occlusion*=.64+.36*smoothstep(.104,.173,max(abs(P.x),abs(P.z-.06)*.8));
   }
   float diffuse=cosine*shadow;
   bool bare=kind==12||(kind==4&&(uv.x<.25||uv.x>.75)&&uv.y>.822&&albedo.r>albedo.b)||(kind==2&&uv.x>.5&&uv.y>.33389);
   bool skin=kind==1||kind==3||bare;
   bool eyes=(kind==1||kind==3)&&uv.y>.84&&uv.x>.202;
   if(skin)diffuse=max(.0,dot(n,L)*.78+.22)*(.36+.64*vis);
   if(eyes)albedo*=vec3(.86,.85,.82);
   vec3 lamp=vec3(.823,1.22,-1.91)-P;
   float tungsten=.168*max(.1,dot(n,normalize(lamp)))/(.08+dot(lamp,lamp));
   float daylight=smoothstep(-2.2,-.36,P.z)*.35+.79;
   vec3 lights=vec3(.23,.248,.278)+vec3(.11,.12,.15)*n.y+
       vec3(1.14,1.10,1.02)*diffuse*daylight+
       vec3(1.12,.51,.21)*tungsten+
       vec3(.22,.15,.106)*max(0.,dot(n,D));
   if(skin || kind==2) {
     vec3 fill=normalize(vec3(.85,.44,1.66));
     float cool=max(0.,dot(n,fill));
     // Broad neutral bounce with a small warm wrap at terminators.
     float wrap=clamp(.42-dot(n,L),0.,1.)*smoothstep(-.8,.22,dot(n,L));
     lights=vec3(.32,.33,.346)+n.y*.079+vec3(.89,.875,.84)*diffuse+
       vec3(.225,.227,.232)*cool+vec3(.30,.321,.344)*max(0.,dot(n,D));
     if(skin)lights+=vec3(.154,.057,.032)*wrap;
     if(eyes)lights*=.93-.21*smoothstep(.932,.964,1.864-uv.y);
   }
   if(!bare&&(kind==2||kind==4)) {
     // Broad occlusion across the lower shirt, inside the sleeves and
     // beneath the chin, independent of the key-light shadow map.
     occlusion*=.59+.41*smoothstep(.61,.991,P.y);
     if(kind==2)occlusion*=1.-.49*exp(-34.*abs(P.y-1.159)-11.*abs(P.x));
   }
   if(kind==1||bare)occlusion*=1.-.22*exp(-20.*abs(P.y-1.135)-25.*abs(P.x));
   vec3 rgb=albedo*albedo*max(lights,.02)*occlusion;
   float gloss=kind==7?.47:kind==6?.041:skin?.105*(1.-rough):kind==9?.014:kind==2?.017:.016;
   float f=pow(1.-max(dot(n,V),0.),3.);
   vec3 H=normalize(L+V);
   rgb+=vec3(.94,.88,.75)*gloss*pow(max(dot(n,H),0.),kind==7?54.:31.)*shadow;
   rgb+=vec3(.91,.56,.29)*f*max(0.,dot(n,D))*(kind==7?.67:skin?.102:.044);
   if(eyes)rgb+=vec3(.94,.97,1.)*.63*pow(max(0.,dot(n,H)),190.);
   if(kind==9)rgb+=.003*hash(floor(P.xy*640.));
   if(!bare&&(kind==2||kind==4)) {
     vec3 thread=vec3(.032,.036,.042);
     vec2 weave=uv*vec2(1780.,1350.);
     float fade=1.-smoothstep(.19,.62,length(fwidth(weave)));
     float yarn=sin(weave.x*6.283)*cos(weave.y*6.283);
     rgb*=1.+.094*yarn*fade;
     rgb+=thread*f*(.12+.66*max(0.,dot(n,L)))*smoothstep(.66,1.14,P.y);
   }
   if(!bare&&(kind==2||kind==4))rgb*=.95+.098*hash(floor(uv*1200.));
   float coverage=1.;
   if(kind==15)rgb=albedo*albedo*(.55+diffuse)+.10*pow(max(dot(H,n),0.),33.);
   if(kind==14){
     float pane=pow(max(0.,dot(reflect(-V,n),normalize(vec3(-.72,.45,1.)))),12.);
     coverage=.024+.096*pane;
     rgb=vec3(.87,.92,.99);
   }
   vec2 screen=gl_FragCoord.xy/viewport-.5;
   float vignette=skin||kind==2||kind==13||kind==16||kind==17?1.:1.-.53*dot(screen,screen);
   vec3 display=sqrt(max(rgb,0.))*vignette;
   display= (display-.41)*1.042+.41;
   // Soft shoulder retains gradients in lamps and bright skin.
   vec3 high=max(display-.79,0.);
   display=display-high+high/(1.+high*3.86);
   display+=.013*(hash(gl_FragCoord.xy)-.5);
   pixel=vec4(display,coverage);
 }`;
  const main = build(vertexSource, fragmentSource);
  const room = build(
    vertexSource,
    `
 precision highp float;
 precision highp sampler2DShadow;
 uniform vec3 eye,key;
 uniform sampler2D art;
 uniform sampler2DShadow occluders;
 uniform vec2 viewport;
 uniform int quality;
 in vec3 P,N,tint,S;
 in vec2 uv;
 flat in int kind;
 out vec4 pixel;
 float hash(vec2 v){
   vec3 p=fract(vec3(v.xyx)*vec3(.1031,.1030,.0973));
   p+=dot(p,p.yzx+33.33);
   return fract((p.x+p.y)*p.z);
 }
 float visibility(float cosine){
   if(quality==0 || S.x<=0.||S.x>=1.||S.y<=0.||S.y>=1.)return 1.;
   vec3 p=S-vec3(0.,0.,.00039+.00052*(1.-cosine));
   if(quality==1)return texture(occluders,p);
   vec2 stepSize=vec2(.00138,.00138);
   if(quality==2){
     vec2 o=.61*stepSize;
     return .25*(texture(occluders,p+vec3(o,0.))+texture(occluders,p-vec3(o,0.))
      +texture(occluders,p+vec3(o.x,-o.y,0.))+texture(occluders,p+vec3(-o.x,o.y,0.)));
   }
   float v=0.;
   for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)v+=texture(occluders,p+vec3(vec2(float(i),float(j))*stepSize,0.));
   return v/9.;
 }

 vec3 surface(){
 if(kind==5||kind==11)return texture(art,uv,-.38).rgb;
   if(kind==6||kind==10){
     vec2 q=vec2(P.x+.7*P.z,.86*P.z+P.y*1.91);
     if(kind==10){
       vec2 v=vec2(P.x*.54+floor(P.z*6.)*.33,P.z*6.);
       q=vec2(v.x,v.y*.36);
       if(min(fract(v.x)*8.,fract(v.y))<.018)return tint*.54;
     }
     float grain=textureLod(art,vec2(.002,.502)+fract(q)*.246,0.).r;
     return tint*(.24+grain*1.04);
   }
   return tint;
 }

 void main(){
   vec3 V=normalize(eye-P),n=normalize(N);
   if(dot(n,V)<0.)n=-n;
   vec3 albedo=surface();
   vec3 L=normalize(key-P),D=normalize(vec3(1.29,1.3,-1.58)-P);
   float cosine=max(dot(n,L),0.);
   float vis=visibility(cosine);
   float shadow= .083+.917*vis;
   float occlusion= .75+.25*smoothstep(0.,.23,P.y);
   occlusion*=.83+.17*smoothstep(0.,.28,min(2.47-abs(P.x),2.23-abs(P.z)));
   float desk=length(P.xz);
   if(P.y<.69)occlusion*=.57+.43*smoothstep(.16,.84,desk);
   if(P.y<.08){
     occlusion*=.55+.45*smoothstep(.12,.54,length(vec2(P.x,abs(P.z)-.821)));
     occlusion*=.62+.38*smoothstep(.3,.45,desk);
   }
   if(abs(P.y-.756)<.002){
     occlusion*=.38+.62*smoothstep(.035,.093,length(P.xz-vec2(.325,.079)));
     occlusion*=.57+.43*smoothstep(.01,.064,length(max(abs(P.xz-vec2(.215,-.297))-vec2(.143,.021),0.)));
     occlusion*=.64+.36*smoothstep(.104,.173,max(abs(P.x),abs(P.z-.06)*.8));
   }
   float diffuse=cosine*shadow;

   vec3 lamp=vec3(.823,1.22,-1.91)-P;
   float tungsten=.168*max(.1,dot(n,normalize(lamp)))/(.08+dot(lamp,lamp));
   float daylight=smoothstep(-2.2,-.36,P.z)*.35+.79;
   if(kind==0||kind==6||kind==10){
    float band=P.y+P.x*.45+P.z*.22;
    daylight+=.27*smoothstep(.078,.132,abs(fract(band*6.1)-.5))*smoothstep(-1.2,.3,P.x);
   }
   vec3 lights=vec3(.23,.248,.278)+vec3(.11,.12,.15)*n.y+
       vec3(1.14,1.10,1.02)*diffuse*daylight+
       vec3(1.12,.51,.21)*tungsten+
       vec3(.22,.15,.106)*max(0.,dot(n,D));

   vec3 rgb=albedo*albedo*max(lights,.02)*occlusion;
   vec3 H=normalize(L+V);
   rgb+=vec3(.94,.88,.75)*(kind==7?.47:kind==6?.041:.016)*pow(max(dot(n,H),0.),31.)*shadow;
   if(kind==7){
     vec3 r=reflect(-V,n);
     float window=smoothstep(.63,.98,-r.x);
     float ceiling=.34*pow(abs(r.y),9.);
     float blind=.034+.049*cos(31.*r.y);
     rgb=rgb*.7+albedo*(.041+ceiling+window*(.72+blind));
   }
   if(kind==8){
     float cloth=1.-.065*pow(abs(sin(72.*atan(n.z,n.x))),4.);
     float rim=1.-.19*smoothstep(.034,.12,abs(P.y-1.29));
     rgb=albedo*vec3(1.88,1.24,.81)*(.71+.4*max(0.,dot(n,V)))*rim*cloth;
   }
   if(kind==0||kind==6||kind==10){
     if(P.z< -1.51&&P.y>.84){
       float shelfDistance=abs(P.x)-1.17;
       float alcove=clamp((-P.z-1.754)*1.68,0.,.6);
       rgb*=1.-alcove*smoothstep(-.13,.05,shelfDistance);
       rgb+=vec3(.097,.049,.012)*exp(-6.*length(lamp));
     }
     rgb*=.96+.08*hash(floor((P.xy+P.zy)*530.));
   }
   if(kind==11)rgb=albedo*vec3(1.18,1.31,1.46)+.19;
   if(kind==9)rgb+=.003*hash(floor(P.xy*640.));

   if(kind==6&&P.y>.743&&P.y<.757){
     // The tabletop catches a broad, rough reflection of the window.
     vec3 r=reflect(-V,n);
     float gleam=smoothstep(.35,.91,-r.x)*smoothstep(.0,.44,r.y);
     rgb+=vec3(.079,.081,.094)*gleam;
   }

   vec2 screen=gl_FragCoord.xy/viewport-.5;
   vec3 display=sqrt(max(rgb,0.))*(1.-.53*dot(screen,screen));
   display=(display-.41)*1.042+.41;
   vec3 high=max(display-.79,0.);
   pixel=vec4(display-high+high/(1.+high*3.86),1.);
 }`,
  );
  const loc = (p, name) => gl.getUniformLocation(p, name);
  const size = [512, 768, 1024, 1536][Look.q],
    key = [-3.25, 3.76, 1.94],
    light = OfficeMath.view(key, [0, 0.87, 0], 0, 1, 0, 2.55);
  const blocker = own(gl.createTexture(), "deleteTexture");
  gl.activeTexture(gl.TEXTURE7);
  gl.bindTexture(gl.TEXTURE_2D, blocker);
  gl.texImage2D(
    gl.TEXTURE_2D,
    0,
    gl.DEPTH_COMPONENT24,
    size,
    size,
    0,
    gl.DEPTH_COMPONENT,
    gl.UNSIGNED_INT,
    null,
  );
  const param = (k, v) => gl.texParameteri(gl.TEXTURE_2D, k, v);
  param(gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
  param(gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
  param(gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  param(gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  param(gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  param(gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const fbo = own(gl.createFramebuffer(), "deleteFramebuffer");
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
  gl.framebufferTexture2D(
    gl.FRAMEBUFFER,
    gl.DEPTH_ATTACHMENT,
    gl.TEXTURE_2D,
    blocker,
    0,
  );
  gl.drawBuffers([gl.NONE]);
  gl.readBuffer(gl.NONE);
  if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE)
    throw Error("Office depth target unavailable");
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.useProgram(main);
  const anisotropic = gl.getExtension("EXT_texture_filter_anisotropic");
  const upload = textures.map((pic, i) => {
    const tex = own(gl.createTexture(), "deleteTexture");
    gl.activeTexture(gl.TEXTURE0 + i);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    param(gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    if (anisotropic && (i === 6 || i === 0 || i === 5 || i === 1 || i === 4)) {
      const samples = Math.min(
        Look.q === 0 ? 2 : 8,
        gl.getParameter(anisotropic.MAX_TEXTURE_MAX_ANISOTROPY_EXT),
      );
      gl.texParameterf(
        gl.TEXTURE_2D,
        anisotropic.TEXTURE_MAX_ANISOTROPY_EXT,
        samples,
      );
    }
    param(gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    param(gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    param(gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.uniform1i(
      loc(
        main,
        ["justin", "polo", "matt", "suit", "art", "relief", "mainRelief"][i],
      ),
      i,
    );
    function write(source) {
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        source,
      );
      gl.generateMipmap(gl.TEXTURE_2D);
    }
    write(pic);
    return write;
  });
  gl.uniform1i(loc(main, "occluders"), 7);
  gl.uniform3fv(loc(main, "key"), key);
  gl.uniformMatrix4fv(loc(main, "light"), false, light);
  gl.useProgram(room);
  gl.uniformMatrix4fv(loc(room, "light"), false, light);
  gl.uniform3fv(loc(room, "key"), key);
  gl.uniform1i(loc(room, "art"), 4);
  gl.uniform1i(loc(room, "occluders"), 7);
  gl.useProgram(depth);
  gl.uniformMatrix4fv(loc(depth, "light"), false, light);
  const batches = meshes.map((m, i) => {
    let order = m.indices,
      clear = 0;
    if (i === 1 || i === 2) {
      let solid = [],
        glass = [];
      for (let k = 0; k < order.length; k += 3)
        (m.data[order[k] * 12 + 8] === 14 ? glass : solid).push(
          order[k],
          order[k + 1],
          order[k + 2],
        );
      clear = glass.length;
      order = new Uint32Array([...solid, ...glass]);
    }
    let vao = own(gl.createVertexArray(), "deleteVertexArray");
    gl.bindVertexArray(vao);
    let vb = own(gl.createBuffer(), "deleteBuffer");
    gl.bindBuffer(gl.ARRAY_BUFFER, vb);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      m.data,
      i ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW,
    );
    for (let j = 0; j < 4; j++) {
      gl.vertexAttribPointer(j, 3, gl.FLOAT, false, 48, 12 * j);
      gl.enableVertexAttribArray(j);
    }
    gl.bindBuffer(
      gl.ELEMENT_ARRAY_BUFFER,
      own(gl.createBuffer(), "deleteBuffer"),
    );
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, order, gl.STATIC_DRAW);
    return { m, vao, vb, clear };
  });
  gl.enable(gl.DEPTH_TEST);
  gl.depthFunc(gl.LEQUAL);
  function draw(lightPass = false) {
    for (let b of lightPass ? batches : batches.slice(1)) {
      // The architectural shell receives daylight, but must not eclipse
      // the area light from outside the edge of the orthographic frustum.
      const first = lightPass ? b.m.startOfCasters || 0 : 0;
      gl.bindVertexArray(b.vao);
      gl.drawElements(
        gl.TRIANGLES,
        b.m.indices.length - first - b.clear,
        gl.UNSIGNED_INT,
        first * 4,
      );
    }
  }
  const vp = loc(main, "projection"),
    pos = loc(main, "eye"),
    res = loc(main, "viewport"),
    q = loc(main, "quality");
  // Keep just one GPU frame in flight. A stalled driver must never block input
  // by accumulating expensive submissions from camera drag events.
  let fence = null,
    submitted = 0;
  function backlog() {
    if (!fence) return 0;
    if (gl.clientWaitSync(fence, 0, 0) === gl.TIMEOUT_EXPIRED)
      return Math.max(1, performance.now() - submitted);
    gl.deleteSync(fence);
    fence = null;
    return 0;
  }
  function render(camera) {
    for (let b of batches.slice(1)) {
      gl.bindBuffer(gl.ARRAY_BUFFER, b.vb);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, b.m.data);
    }
    if (Look.cfg.shadows && Look.q > 0) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.viewport(0, 0, size, size);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.useProgram(depth);
      gl.enable(gl.POLYGON_OFFSET_FILL);
      gl.polygonOffset(1.35, 2);
      draw(true);
      gl.disable(gl.POLYGON_OFFSET_FILL);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0.095, 0.103, 0.12, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.useProgram(room);
    gl.uniformMatrix4fv(loc(room, "projection"), false, camera.matrix);
    gl.uniform3fv(loc(room, "eye"), camera.eye);
    gl.uniform2f(loc(room, "viewport"), canvas.width, canvas.height);
    gl.uniform1i(loc(room, "quality"), Look.cfg.shadows ? Look.q : 0);
    gl.bindVertexArray(batches[0].vao);
    gl.drawElements(
      gl.TRIANGLES,
      batches[0].m.indices.length,
      gl.UNSIGNED_INT,
      0,
    );
    gl.useProgram(main);
    gl.uniformMatrix4fv(vp, false, camera.matrix);
    gl.uniform3fv(pos, camera.eye);
    gl.uniform2f(res, canvas.width, canvas.height);
    gl.uniform1i(q, Look.cfg.shadows ? Look.q : 0);
    gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);
    draw();
    gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
    for (const actor of batches)
      if (actor.clear) {
        gl.bindVertexArray(actor.vao);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        gl.depthMask(false);
        gl.drawElements(
          gl.TRIANGLES,
          actor.clear,
          gl.UNSIGNED_INT,
          (actor.m.indices.length - actor.clear) * 4,
        );
        gl.depthMask(true);
        gl.disable(gl.BLEND);
      }
    fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    submitted = performance.now();
    gl.flush();
  }
  return {
    render,
    upload,
    backlog,
    destroy() {
      if (fence) gl.deleteSync(fence);
      gl.bindVertexArray(null);
      gl.useProgram(null);
      for (let free of trash) free();
    },
  };
}

// The pitch also supports browsers without WebGL. Keep the same vertices,
// cameras and UVs on those devices, using reciprocal depth for both the
// visibility buffer and perspective-correct interpolation.
function officeCPU(canvas, meshes, textures) {
  const context = canvas.getContext("2d", { alpha: false });
  let frame, depth, background, baseDepth, last;
  const maps = [];
  const upload = textures.map((img, i) => {
    function write(source) {
      const tmp = document.createElement("canvas");
      tmp.width = source.width;
      tmp.height = source.height;
      const c = tmp.getContext("2d");
      c.drawImage(source, 0, 0);
      maps[i] = {
        rgba: c.getImageData(0, 0, tmp.width, tmp.height).data,
        w: tmp.width,
        h: tmp.height,
      };
      last = null;
    }
    write(img);
    return write;
  });
  let w, h, pixels;
  const near = 0.042;
  // Screen-space half planes outside the triangle are rejected before sampling.
  function fill(a, b, c, kind, r, g, blue) {
    let ax = a[0],
      ay = a[1],
      bx = b[0],
      by = b[1],
      cx = c[0],
      cy = c[1];
    let minX = Math.max(0, Math.ceil(Math.min(ax, bx, cx))),
      maxX = Math.min(w - 1, Math.floor(Math.max(ax, bx, cx)));
    let minY = Math.max(0, Math.ceil(Math.min(ay, by, cy))),
      maxY = Math.min(h - 1, Math.floor(Math.max(ay, by, cy)));
    if (minX > maxX || minY > maxY) return;
    const area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
    if (Math.abs(area) < 0.00001) return;
    let d1 = (by - cy) / area,
      d2 = (cy - ay) / area,
      e1 = (cx - bx) / area,
      e2 = (ax - cx) / area;
    let line1 = (minX - cx) * d1 + (minY - cy) * e1,
      line2 = (minX - cx) * d2 + (minY - cy) * e2;
    if (kind === 14) return;
    const map =
      kind === 12
        ? maps[1]
        : kind === 11
          ? maps[4]
          : kind <= 5
            ? maps[kind - 1]
            : null;
    if (kind === 8) {
      r *= 1.45;
      g *= 1.34;
      blue *= 1.2;
    }
    if (kind === 7) {
      r += 26;
      g += 24;
      blue += 18;
    }
    for (let y = minY; y <= maxY; y++, line1 += e1, line2 += e2) {
      let u = line1,
        v = line2;
      for (
        let x = minX, i = y * w + minX;
        x <= maxX;
        x++, i++, u += d1, v += d2
      ) {
        let t = 1 - u - v;
        if (u < -0.00001 || v < -0.00001 || t < -0.00001) continue;
        const z = u * a[2] + v * b[2] + t * c[2];
        if (z <= depth[i]) continue;
        depth[i] = z;
        const p = i * 4,
          bright = kind === 11 ? 1.2 : u * a[5] + v * b[5] + t * c[5];
        if (map) {
          const U = (u * a[3] + v * b[3] + t * c[3]) / z,
            V = (u * a[4] + v * b[4] + t * c[4]) / z;
          const k =
            4 *
            (Math.min(map.w - 1, Math.max(0, (U * map.w) | 0)) +
              map.w * Math.min(map.h - 1, Math.max(0, (V * map.h) | 0)));
          pixels[p] = map.rgba[k] * bright;
          pixels[p + 1] = map.rgba[k + 1] * bright;
          pixels[p + 2] = map.rgba[k + 2] * bright;
        } else {
          pixels[p] = r * bright;
          pixels[p + 1] = g * bright;
          pixels[p + 2] = blue * bright;
        }
      }
    }
  }
  function project(point) {
    const q = 1 / point[2];
    point[0] = (1 + point[0] * q) * w * 0.5 - 0.5;
    point[1] = (1 - point[1] * q) * h * 0.5 - 0.5;
    point[2] = q;
    point[3] *= q;
    point[4] *= q;
    return point;
  }
  // Clip walls, floor and close props in homogeneous space before dividing by W.
  function clipped(a, b, c, s, r, g, blue) {
    const out = [];
    let prev = c;
    for (let next of [a, b, c]) {
      if (prev[2] < near !== next[2] < near) {
        const f = (near - prev[2]) / (next[2] - prev[2]);
        out.push(project(OfficeMath.mix(prev, next, f)));
      }
      if (next[2] >= near) out.push(project(next.slice()));
      prev = next;
    }
    for (let i = 2; i < out.length; i++)
      fill(out[0], out[i - 1], out[i], s, r, g, blue);
  }
  const batches = meshes.map(({ data, indices }) => {
    const raw = Array.from(
      { length: data.length / 12 },
      () => new Float32Array(6),
    );
    const screen = raw.map((v) => v.slice());
    return function draw(camera) {
      const m = camera.matrix;
      for (let i = 0, p = 0; p < data.length; i++, p += 12) {
        const x = data[p],
          y = data[p + 1],
          z = data[p + 2],
          v = raw[i];
        v[0] = m[0] * x + m[4] * y + m[8] * z + m[12];
        v[1] = m[1] * x + m[5] * y + m[9] * z + m[13];
        v[2] = m[3] * x + m[7] * y + m[11] * z + m[15];
        v[3] = data[p + 6];
        v[4] = data[p + 7];
        const nx = data[p + 3],
          ny = data[p + 4],
          nz = data[p + 5];
        const sign =
          nx * (camera.eye[0] - x) +
            ny * (camera.eye[1] - y) +
            nz * (camera.eye[2] - z) >
          0
            ? 1
            : -1;
        v[5] =
          (0.716 +
            0.47 * Math.max(0, sign * (-0.71 * nx + 0.56 * ny + 0.41 * nz)) +
            0.068 * ny * sign) *
          (y < 0.5 ? 0.78 : 1);
        if (v[2] >= near) {
          screen[i].set(v);
          project(screen[i]);
        }
      }
      for (let i = 0; i < indices.length; i += 3) {
        let a = indices[i],
          b = indices[i + 1],
          c = indices[i + 2],
          p = a * 12;
        if (raw[a][2] < near && raw[b][2] < near && raw[c][2] < near) continue;
        const s = data[p + 8],
          r = 255 * data[p + 9],
          g = 255 * data[p + 10],
          blue = 255 * data[p + 11];
        if (raw[a][2] < near || raw[b][2] < near || raw[c][2] < near)
          clipped(raw[a], raw[b], raw[c], s, r, g, blue);
        else fill(screen[a], screen[b], screen[c], s, r, g, blue);
      }
    };
  });
  function render(camera) {
    if (w !== canvas.width || h !== canvas.height) {
      w = canvas.width;
      h = canvas.height;
      frame = context.createImageData(w, h);
      pixels = frame.data;
      depth = new Float32Array(w * h);
      baseDepth = depth.slice();
      background = pixels.slice();
      last = null;
    }
    if (last && last.every((v, i) => v === camera.matrix[i])) {
      depth.set(baseDepth);
      pixels.set(background);
    } else {
      depth.fill(0);
      pixels.fill(255);
      batches[0](camera);
      baseDepth.set(depth);
      background.set(pixels);
      last = camera.matrix;
    }
    for (let i = 1; i < batches.length; i++) batches[i](camera);
    context.putImageData(frame, 0, 0);
  }
  return {
    render,
    upload,
    destroy() {
      maps.length = 0;
      batches.length = 0;
      frame = pixels = depth = baseDepth = background = null;
    },
  };
}
