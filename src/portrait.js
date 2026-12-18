// One reusable, tightly cropped WebGL surface for near-field characters.
// Pose vertices are shared with the CPU path, including the hand sockets.
// Lighting and self-shadow are evaluated at the actual display resolution.
function portraitRenderer() {
  const target = document.createElement("canvas");
  const gl = target.getContext("webgl2", {
    alpha: true,
    antialias: true,
    premultipliedAlpha: true,
    depth: true,
  });
  if (!gl) return null;
  let lost = false;
  target.addEventListener("webglcontextlost", () => (lost = true));
  const vert = `
precision highp float;
layout(location=0) in vec3 position;
layout(location=1) in vec3 normal;
layout(location=2) in vec2 st;
uniform vec2 size,corner;
uniform vec3 origin,light;
uniform bool shadow;
out vec3 N,P,S;
out vec2 uv;
void main(){
  vec3 p=(position-vec3(origin.xy,0.))/origin.z;
  p.y=-p.y;
  vec3 right=normalize(cross(vec3(0,1,0),light));
  vec3 up=cross(light,right);
  vec3 d=p-vec3(0,.98,0);
  vec3 lens=vec3(dot(d,right),dot(d,up),-dot(d,light))*.85;
  vec2 xy=((position.xy-corner)/size*2.-1.)*vec2(1.,-1.);
  gl_Position=shadow ? vec4(lens,1.) : vec4(xy,-p.z*.51,1.);
  P=p;N=normal*vec3(1.,-1.,1.);
  S=lens*.5+.5;uv=st;
}`;
  const frag = `
precision highp float;
precision highp sampler2DShadow;
in vec3 N,P,S;
in vec2 uv;
uniform vec3 light,grade;
uniform float key,wet,contrast;
uniform int actor,kit;
uniform sampler2D faceMap,clothMap,labels,relief;
${skinSurfaceGLSL}
uniform sampler2DShadow blockers;
out vec4 color;
float shadows(float nl){
  if(any(lessThan(S,vec3(0.)))||any(greaterThan(S,vec3(1.))))return 1.;
  vec3 p=S-vec3(0.,0.,.0016+.0025*(1.-nl));
  vec2 d=vec2(.0019,.0008);
  return .25*(texture(blockers,p+vec3(d,0.))+texture(blockers,p-vec3(d,0.))
      +texture(blockers,p+vec3(d.y,-d.x,0.))+texture(blockers,p-vec3(d.y,-d.x,0.)));
}
vec3 film(vec3 x){
  return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);
}
vec3 team(vec3 c){
  float u=uv.x,v=uv.y;
  bool centre=u>.302&&u<.698;
  if(kit>0){
    float label=texture(labels,uv).a;
    if((centre&&v<.855)||(v>.31&&v<.56)){
      float l=.78+min(1.,c.g*1.55)*.27;
      if(v<.049||(centre&&abs(u-.5)>.166)||(!centre&&(v<.332||v>.535)))return vec3(.07,.105,.17)*l;
      vec3 base=kit==1 ? vec3(.968,.366,.06) : kit==2 ? vec3(.095,.33,.73) :
        kit==4 ? vec3(.04,.69,.38) : kit==5 ? vec3(.7,.27,.85) : vec3(.88,.94,.13);
      if(centre && v>.54 && v<.835) l*=.965+.035*sin(uv.x*147.);
      return l*mix(base,vec3(.97),kit==1||v<.49 ? label:0.);
    }
    if((v<.21||v>.86)&&c.g>.53&&abs(c.r-c.g)<.12)return vec3(.1,.11,.17);
    // These players share a bare arm atlas. Calibrate exposed skin to
    // the cheek samples from their individual heads.
    if(actor==9)c*=vec3(.69,.65,.6);
    if(actor==12)c*=vec3(.82,.79,.73);
  }else if(actor>=5&&actor<=7){
    if((u<.33||u>.67)&&v<.44)c=vec3(.032,.036,.051)+c.g*.19;
    else if((u>.33&&u<.67)||(v>.44&&v<.8)){
      if(c.g<.408)c=vec3(.055,.271,.555)+c.g*vec3(.18,.49,.89);
      else if(c.r>.4&&c.g>.412&&c.b>.425&&abs(u-.5)>.008)c*=vec3(.14,.47,.94);
    } else if(actor!=5&&v>.8&&c.r>c.g+.04)c*=vec3(1.21,1.26,1.39);
  }
  return c;
}
void main(){
  vec3 n=normalize(N);
  if(n.z<0.)n=-n;
  bool head=uv.y>=1.,rim=uv.x<0.;
  vec2 faceUV=uv-vec2(0,1);
  if(actor==16&&faceUV.y<.22){
    // Fit the crown above the temples, reducing stretching at the UV pole.
    float falloff=1.-smoothstep(.085,.218,faceUV.y);
    float seam=1.-smoothstep(.0,.13,abs(faceUV.x-.5));
    faceUV.x+=(faceUV.x<.5?-.055:.055)*falloff*seam;
    faceUV.y=max(.018,faceUV.y-.026*falloff);
  }
  vec3 face=texture(faceMap,faceUV,-.48).rgb;
  if(actor==16&&head&&uv.y<1.17){
    vec3 crown=texture(faceMap,vec2(.315+.58*(uv.x-.5),.05+.24*(uv.y-1.)),.0).rgb;
    face=mix(face,crown,1.-smoothstep(1.111,1.158,uv.y));
  }
  vec3 cloth=team(texture(clothMap,uv,-.33).rgb);
  vec3 base=head?face:cloth;
  float rough=.64;
  if(actor==1&&head&&faceUV.y<.68){
    vec3 surface=texture(relief,faceUV).rgb;
    n=skinRelief(n,P,faceUV,surface.rg);
    rough=surface.b;
  }
  bool wool=actor==1&&!head&&!rim&&base.b>base.r;
  if(wool)n=woolNormal(n,uv);
  if(rim)base=uv.x< -3.5?vec3(.18,.145,.12):uv.x< -1.5?vec3(.59,.62,.65):vec3(.05,.074,.12);
  bool eyes=head&&uv.y>1.85&&uv.x>.177&&uv.x<.36;
  float skin=smoothstep(.03,.12,base.r-base.b)*smoothstep(.19,.48,base.r);
  if(kit!=0&&!head)skin=0.;
  if(head&&actor>=16)base*=vec3(.99,1.056,1.092);

  float nl=max(0.,dot(n,light));
  float vis=shadows(nl);
  vec3 halfV=normalize(light+vec3(0,0,1));
  float spec=max(dot(n,halfV),0.);
  float edge=pow(1.-clamp(n.z,0.,1.),3.);
  vec3 sky=mix(vec3(.43,.36,.33),vec3(.76,.876,1.03),n.y*.5+.5);
  vec3 diffuse=sky*(.72+.14*n.z)+vec3(1.,.945,.84)*key*vis*(nl+.085*skin);
  float bounce=max(0.,dot(n,vec3(.77,.25,-.58)));
  diffuse+=vec3(.22,.235,.255)*bounce;
  float ao=mix(.38,1.,smoothstep(.035,.38,P.y));
  if(!head)ao*=1.-.24*(1.-smoothstep(.24,.56,P.y))*(1.-smoothstep(.02,.23,abs(P.x)));
  vec3 albedo=pow(max(base,vec3(0.)),vec3(2.16));
  float sheen=(.006+skin*.078*(1.-rough)+wet*.034)*pow(spec,20.+18.*skin);
  if(eyes||rim)sheen=.31*pow(spec,65.);
  vec3 result=(albedo*diffuse+sheen*vis+(.007+.012*bounce)*edge*vec3(.87,.94,1.)) * grade*ao;
  if(eyes)result*=actor>=16?vec3(1.,.85,.71):vec3(1.12);
  result=mix(result,mix(result,film(result*.71),.37),contrast);
  if(wool)result+=vec3(.024,.031,.047)*edge;
  float opacity=1.;
  if(actor==1&&uv.x< -3.5){
    float hair=uv.x+5.;
    float edgeProfile=min(hair,1.-hair);
    opacity=smoothstep(.0,.2,edgeProfile)*smoothstep(.0,.17,min(uv.y,.95-uv.y));
    opacity*=.83+.24*cos(hair*31.+sin(uv.y*8.));
    if(opacity<.14)discard;
  }
  if(actor==1 && abs(uv.x+3.)<.1) {
    float pane=pow(max(0.,dot(n,normalize(vec3(.29,.32,.9)))),14.);
    color=vec4(.88,.93,.97,.014+.085*pane);
    return;
  }
  color=vec4(pow(max(vec3(0.),result),vec3(1./2.2)),opacity);
}`;
  const program = gl.createProgram();
  for (const [type, src] of [
    [gl.VERTEX_SHADER, vert],
    [gl.FRAGMENT_SHADER, frag],
  ]) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, "#version 300 es\n" + src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS))
      throw Error(gl.getShaderInfoLog(sh));
    gl.attachShader(program, sh);
    gl.deleteShader(sh);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS))
    throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const u = {};
  for (
    let i = 0;
    i < gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS);
    i++
  ) {
    let n = gl.getActiveUniform(program, i).name;
    u[n] = gl.getUniformLocation(program, n);
  }
  const pos = gl.createBuffer(),
    norm = gl.createBuffer(),
    uv = gl.createBuffer(),
    index = gl.createBuffer();
  const af = gl.getExtension("EXT_texture_filter_anisotropic");
  const maps = new Map(),
    T = gl.TEXTURE_2D;
  // Bound GPU copies on mobile. Never evict a texture currently sampled
  // by this draw, even when changing the entire squad in one frame.
  let texels = 0;
  function texture(pixels, unit) {
    gl.activeTexture(gl.TEXTURE0 + unit);
    let obj = maps.get(pixels);
    if (!obj) {
      const w = Math.sqrt(pixels.length / 4);
      obj = gl.createTexture();
      gl.bindTexture(T, obj);
      gl.texImage2D(T, 0, gl.RGBA, w, w, 0, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
      gl.texParameteri(T, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(T, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(T, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      if (af && w >= 1024)
        gl.texParameterf(
          T,
          af.TEXTURE_MAX_ANISOTROPY_EXT,
          Math.min(4, gl.getParameter(af.MAX_TEXTURE_MAX_ANISOTROPY_EXT)),
        );
      gl.generateMipmap(T);
      texels += pixels.length / 4;
      maps.set(pixels, obj);
      while (texels > 18350080 && maps.size > 4) {
        const old = maps.keys().next().value;
        gl.deleteTexture(maps.get(old));
        maps.delete(old);
        texels -= old.length / 4;
      }
    } else {
      maps.delete(pixels);
      maps.set(pixels, obj);
      gl.bindTexture(T, obj);
    }
  }
  gl.uniform1i(u.faceMap, 0);
  gl.uniform1i(u.clothMap, 1);
  gl.uniform1i(u.labels, 2);
  gl.uniform1i(u.blockers, 3);
  gl.uniform1i(u.relief, 4);
  const depth = gl.createTexture(),
    fb = gl.createFramebuffer(),
    D = 512;
  gl.activeTexture(gl.TEXTURE3);
  gl.bindTexture(T, depth);
  gl.texStorage2D(T, 1, gl.DEPTH_COMPONENT24, D, D);
  for (let a of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER])
    gl.texParameteri(T, a, gl.LINEAR);
  gl.texParameteri(T, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, T, depth, 0);
  gl.drawBuffers([gl.NONE]);
  gl.readBuffer(gl.NONE);
  if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE)
    return null;
  gl.enable(gl.DEPTH_TEST);
  const empty = new Uint8Array(4);
  const shadowProg = gl.createProgram();
  for (const [type, src] of [
    [gl.VERTEX_SHADER, vert],
    [gl.FRAGMENT_SHADER, "precision highp float; void main(){}"],
  ]) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, "#version 300 es\n" + src);
    gl.compileShader(sh);
    gl.attachShader(shadowProg, sh);
    gl.deleteShader(sh);
  }
  gl.linkProgram(shadowProg);
  if (!gl.getProgramParameter(shadowProg, gl.LINK_STATUS))
    throw Error(gl.getProgramInfoLog(shadowProg));
  const su = {};
  for (const name of ["shadow", "light", "origin"])
    su[name] = gl.getUniformLocation(shadowProg, name);
  function attrib(slot, b, data, n, step = 0, skip = 0) {
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STREAM_DRAW);
    gl.enableVertexAttribArray(slot);
    gl.vertexAttribPointer(slot, n, gl.FLOAT, false, step, skip);
  }
  const render = (
    cut,
    left,
    top,
    ox,
    oy,
    scale,
    xyz,
    normals,
    v,
    tri,
    id,
    head,
    tex,
    kit,
    print,
    relief,
    glass,
  ) => {
    if (lost || gl.isContextLost()) return false;
    const w = cut.width,
      h = cut.height;
    if (target.width < w || target.height < h) {
      target.width = Math.max(target.width, Math.ceil(w / 128) * 128);
      target.height = Math.max(target.height, Math.ceil(h / 128) * 128);
    }
    attrib(0, pos, xyz, 3);
    attrib(1, norm, normals, 3);
    attrib(2, uv, v, 2, 44, 12);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, index);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, tri, gl.STREAM_DRAW);
    const sun = Look.light,
      view = Look.view,
      az = -0.87 - view;
    const light = [Math.sin(az) * 0.8, 0.6, Math.cos(az) * 0.8];
    const project = (p) => {
      gl.uniform3fv(p.light, light);
      gl.uniform3f(p.origin, ox, oy, scale);
    };
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.viewport(0, 0, D, D);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    if (Look.cfg.shadows) {
      gl.useProgram(shadowProg);
      project(su);
      gl.uniform1i(su.shadow, 1);
      gl.drawElements(gl.TRIANGLES, tri.length - glass, gl.UNSIGNED_SHORT, 0);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, w, h);
    gl.useProgram(program);
    project(u);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniform2f(u.size, w, h);
    gl.uniform2f(u.corner, left, top);
    gl.uniform3fv(
      u.grade,
      sun.tint.map((a) => a * sun.ev),
    );
    gl.uniform1i(u.actor, id);
    gl.uniform1i(u.kit, kit);
    gl.uniform1f(
      u.key,
      sun.lamps ? 1.12 : 0.59 + (0.62 * sun.lux) / (sun.lux + 17000),
    );
    gl.uniform1f(u.wet, sun.wet ? 1 : 0);
    gl.uniform1f(
      u.contrast,
      Look.cfg.grade && Look.cfg.tone === "aces" ? 1 : 0,
    );
    texture(head, 0);
    texture(tex, 1);
    texture(print || empty, 2);
    texture(relief || empty, 4);
    if (id === 1) gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);
    gl.drawElements(gl.TRIANGLES, tri.length - glass, gl.UNSIGNED_SHORT, 0);
    if (id === 1) gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
    if (glass) {
      gl.enable(gl.BLEND);
      gl.blendFuncSeparate(
        gl.SRC_ALPHA,
        gl.ONE_MINUS_SRC_ALPHA,
        gl.ONE,
        gl.ONE_MINUS_SRC_ALPHA,
      );
      gl.depthMask(false);
      gl.drawElements(
        gl.TRIANGLES,
        glass,
        gl.UNSIGNED_SHORT,
        (tri.length - glass) * 2,
      );
      gl.depthMask(true);
      gl.disable(gl.BLEND);
    }
    cut
      .getContext("2d")
      .drawImage(target, 0, target.height - h, w, h, 0, 0, w, h);
    return !gl.isContextLost();
  };
  const gpuInfo = gl.getExtension("WEBGL_debug_renderer_info");
  render.software =
    !!gpuInfo &&
    /swiftshader|llvmpipe|software|lavapipe/i.test(
      gl.getParameter(gpuInfo.UNMASKED_RENDERER_WEBGL),
    );
  return render;
}
