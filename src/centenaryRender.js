// Off-screen stadium pass. The existing match canvas composites the animated
// lineup and incidents over this colour buffer. Reuse static camera frames.
function stadiumRenderer(canvas, scene, images) {
  const s = CentenarySpec,
    gl = canvas.getContext("webgl2", {
      alpha: false,
      depth: true,
      antialias: true,
      preserveDrawingBuffer: true,
      powerPreference: "high-performance",
    });
  if (!gl) return null;
  function program(v, f) {
    const p = gl.createProgram();
    for (const [type, code] of [
      [gl.VERTEX_SHADER, v],
      [gl.FRAGMENT_SHADER, f],
    ]) {
      const shader = gl.createShader(type);
      gl.shaderSource(
        shader,
        "#version 300 es\nprecision highp float;\nprecision highp int;\n" +
          code,
      );
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS))
        throw Error(gl.getShaderInfoLog(shader));
      gl.attachShader(p, shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS))
      throw Error(gl.getProgramInfoLog(p));
    return p;
  }
  const world = program(stadiumVertex, stadiumFragment),
    sky = program(
      `
 out vec2 p;
 void main(){p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(p,1.,1.);}`,
      stadiumSky +
        `
 in vec2 p;
 uniform vec3 forward,right,above,lens;
 out vec4 pixel;
 void main(){
    vec3 ray=normalize(forward+p.x*lens.x*right+(p.y-lens.z)*lens.y*above);
    pixel=vec4(sky(ray),1.);
 }`,
    );
  const loc = (p, key) => gl.getUniformLocation(p, key);
  const attr = (j, n, bytes, offset, divisor = 0) => {
    gl.enableVertexAttribArray(j);
    gl.vertexAttribPointer(j, n, gl.FLOAT, false, bytes, offset);
    gl.vertexAttribDivisor(j, divisor);
  };
  const buf = (type, data) => {
    let buffer = gl.createBuffer();
    gl.bindBuffer(type, buffer);
    gl.bufferData(type, data, gl.STATIC_DRAW);
    return buffer;
  };
  const gpu = {};
  const batches = scene.groups.map((item) => {
    const { key, data } = item;
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    if (!gpu[key]) {
      const v = scene.shapes[key];
      gpu[key] = [
        buf(gl.ARRAY_BUFFER, v.data),
        buf(gl.ELEMENT_ARRAY_BUFFER, v.indices),
        v.indices.length,
      ];
    }
    const [vb, ib, n] = gpu[key];
    gl.bindBuffer(gl.ARRAY_BUFFER, vb);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
    attr(0, 3, 48, 0);
    attr(1, 3, 48, 12);
    attr(2, 2, 48, 24);
    buf(gl.ARRAY_BUFFER, data);
    for (let j = 0; j < 5; j++) attr(j + 3, j === 4 ? 4 : 3, 64, j * 12, 1);
    return { ...item, vao, n, count: data.length / 16 };
  });
  const order = (b) =>
    b.zone === "field"
      ? 2
      : b.zone === "horizon"
        ? 6
        : b.zone === "grounds"
          ? 5
          : b.zone === "country"
            ? 4
            : 1;
  batches.sort(
    (a, b) => Number(a.alpha) - Number(b.alpha) || order(a) - order(b),
  );
  gl.bindVertexArray(null);
  const score = document.createElement("canvas");
  score.width = 768;
  score.height = 288;
  const signs = stadiumSigns();
  const empty = document.createElement("canvas");
  empty.width = empty.height = 2;
  let revision = 1;
  const slots = [
    "grain",
    "plants",
    "air",
    "signs",
    "scores",
    "crowd",
    "people",
    "lapSuit",
  ];
  const up = slots.map((name, index) => {
    // 7 and 8 belong to the turn cache and the shelter shadow map.
    // WebGL 2 guarantees at least 16 fragment texture units.
    const lap = name === "lapSuit",
      i = lap ? 9 : index;
    const texture = gl.createTexture(),
      target = gl.TEXTURE_2D;
    for (const p of [world, sky]) {
      gl.useProgram(p);
      gl.uniform1i(loc(p, name), i);
    }
    function write(source) {
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(target, texture);
      gl.texImage2D(target, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
      gl.texParameteri(target, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(target, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.generateMipmap(target);
      if (lap && source !== empty) {
        const af = gl.getExtension("EXT_texture_filter_anisotropic");
        if (af)
          gl.texParameterf(
            target,
            af.TEXTURE_MAX_ANISOTROPY_EXT,
            Math.min(4, gl.getParameter(af.MAX_TEXTURE_MAX_ANISOTROPY_EXT)),
          );
        for (const axis of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
          gl.texParameteri(target, axis, gl.CLAMP_TO_EDGE);
      }
      revision++;
    }
    if (lap) {
      // Keep the sampler complete without allocating a second full-size
      // texture in this GL context until the first seated 360° view.
      write(empty);
      return write;
    }
    const source = images[name] || { signs, scores: score }[name] || empty;
    if (source instanceof HTMLImageElement && !source.naturalWidth) {
      write(empty);
      source.addEventListener("load", () => write(source), { once: true });
    } else write(source);
    return write;
  });
  const [XS, ZS, SW, SH, base, DS] = s.dugout.screen;
  const led = {
    lo: [XS - SW / 2, base, ZS],
    hi: [XS + SW / 2, base + SH, ZS + DS / 2 + 0.12],
  };
  function scoreBoard(match) {
    const c = score.getContext("2d");
    c.fillStyle = "#161e20";
    c.fillRect(0, 0, 768, 288);
    c.textAlign = "center";
    c.fillStyle = "#b8cac6";
    c.font = "bold 49px monospace";
    c.fillText("SWIEQI      VISITORS", 384, 71);
    c.fillStyle = "#ffd882";
    c.font = "bold 133px monospace";
    c.fillText(match.goals + " – 0", 384, 190);
    c.fillStyle = "#ffafa0";
    c.font = "bold 62px monospace";
    const t = match.t || 0;
    c.fillText(Math.floor(t) + " MIN", 384, 267);
    c.fillStyle = "#121b224c";
    for (let j = 0; j < 288; j += 5) c.fillRect(0, j, 768, 1.1);
    up[4](score);
  }
  gl.useProgram(world);
  const put = (name, v) => gl.uniform4fv(loc(world, name), v);
  put("roof", [
    s.stand.roof[0],
    s.stand.roof[1],
    s.stand.roof[3],
    s.stand.roof[2],
  ]);
  put("deck", [s.stand.front, s.stand.depth, 0, 0]);
  put("pitchInfo", [
    s.pitch.length / 2,
    s.pitch.width / 2,
    s.pitch.net,
    s.pitch.roll,
  ]);
  put("boxes", [
    s.pitch.box[0],
    s.pitch.box[1] * 0.5,
    s.pitch.six[0],
    s.pitch.six[1] * 0.5,
  ]);
  put("circles", [
    s.pitch.circle,
    s.pitch.penalty,
    s.pitch.corner,
    s.pitch.spot,
  ]);
  gl.uniform1f(loc(world, "paintWidth"), s.pitch.line);
  gl.uniform1f(loc(world, "goalWidth"), s.pitch.goal[0]);
  gl.uniform2f(loc(world, "dugouts"), s.dugout.centres[1], s.dugout.length / 2);
  put("shelter", [
    s.dugout.front - s.dugout.depth / 2,
    s.dugout.depth / 2,
    s.dugout.height,
    0,
  ]);
  gl.uniform3fv(
    loc(world, "towers[0]"),
    s.perimeter.masts.flatMap(([x, z]) => [x, s.perimeter.pole[0], z]),
  );
  // Static sun-space depth for the two shelters. The shear casts onto
  // ground XZ in a narrow strip, so small bolts do not cost a stadium-wide
  // shadow map. Turning or zooming reuses the same WebGL depth texture.
  const shadowPass = program(
    `
    layout(location=0) in vec3 point;
    layout(location=3) in vec3 A;
    layout(location=4) in vec3 B;
    layout(location=5) in vec3 C;
    layout(location=6) in vec3 origin;
    uniform mat4 shadowMatrix;
    void main(){
      vec3 p=origin+A*point.x+B*point.y+C*point.z;
      gl_Position=vec4((shadowMatrix*vec4(p,1.)).xyz*2.-1.,1.);
    }`,
    "void main(){}",
  );
  const shadowMap = gl.createTexture(),
    shadowBuffer = gl.createFramebuffer(),
    shadowWidth = Look.q < 1 ? 1024 : 2048,
    shadowHeight = shadowWidth * 0.25;
  gl.activeTexture(gl.TEXTURE8);
  gl.bindTexture(gl.TEXTURE_2D, shadowMap);
  gl.texStorage2D(
    gl.TEXTURE_2D,
    1,
    gl.DEPTH_COMPONENT16,
    shadowWidth,
    shadowHeight,
  );
  for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
    gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE);
  for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER])
    gl.texParameteri(gl.TEXTURE_2D, p, gl.LINEAR);
  gl.texParameteri(
    gl.TEXTURE_2D,
    gl.TEXTURE_COMPARE_MODE,
    gl.COMPARE_REF_TO_TEXTURE,
  );
  gl.bindFramebuffer(gl.FRAMEBUFFER, shadowBuffer);
  gl.framebufferTexture2D(
    gl.FRAMEBUFFER,
    gl.DEPTH_ATTACHMENT,
    gl.TEXTURE_2D,
    shadowMap,
    0,
  );
  gl.drawBuffers([gl.NONE]);
  gl.readBuffer(gl.NONE);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.uniform1i(loc(world, "shelterShadow"), 8);
  gl.uniform4f(
    loc(world, "fabrication"),
    s.dugout.length / (s.dugout.posts - 1),
    s.dugout.curveRadius,
    s.dugout.seatZ,
    s.dugout.seatPitch,
  );
  gl.uniform4f(
    loc(world, "course"),
    s.perimeter.block[0],
    s.perimeter.block[1],
    s.perimeter.wall[1],
    s.perimeter.fenceX,
  );
  let shadowWeather;
  const casters = batches.filter(
    (b) =>
      !b.alpha && ["bench0", "bench1", "score", "boundary"].includes(b.zone),
  );
  function lightShelter(weather, sun, night, draw) {
    if (shadowWeather === weather) return;
    const [x, height, z] = night ? [-0.54, 0.88, -0.33] : sun;
    const y = Math.max(0.05, height);
    const m = new Float32Array([
      1 / 40,
      0,
      0,
      0,
      -x / (40 * y),
      -z / (12 * y),
      -1 / 8,
      0,
      0,
      1 / 12,
      0,
      0,
      0.5,
      39 / 12,
      7.5 / 8,
      1,
    ]);
    gl.bindFramebuffer(gl.FRAMEBUFFER, shadowBuffer);
    gl.viewport(0, 0, shadowWidth, shadowHeight);
    gl.useProgram(shadowPass);
    gl.uniformMatrix4fv(loc(shadowPass, "shadowMatrix"), false, m);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    for (const b of casters) draw(b);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.useProgram(world);
    gl.uniformMatrix4fv(loc(world, "shadowMatrix"), false, m);
    gl.viewport(0, 0, canvas.width, canvas.height);
    shadowWeather = weather;
  }
  gl.depthFunc(gl.LEQUAL);
  const vp = loc(world, "vp");
  const record = { draws: 0, primitives: 0, frames: 0 };
  const device = gl.getExtension("WEBGL_debug_renderer_info");
  const software =
    device &&
    /swiftshader|llvmpipe|software|lavapipe/i.test(
      gl.getParameter(device.UNMASKED_RENDERER_WEBGL),
    );
  let last = "",
    time = "";
  // Plane vs axis-aligned bounding box. Never cull a nearby object merely
  // because its centre is off-screen.
  function visible(b, m) {
    for (let d of [0, 1, 2])
      for (let sign of [-1, 1]) {
        let w = m[15] + sign * m[12 + d];
        for (let i = 0; i < 3; i++) {
          let v = m[4 * i + 3] + sign * m[4 * i + d];
          w += v * (v >= 0 ? b.hi[i] : b.lo[i]);
        }
        if (w < -0.81) return false;
      }
    return true;
  }
  // For software GL, a head turn needs only a new projection until a corner
  // ray leaves the previously shaded frustum. All rays start at the same eye.
  // Walking, switching seats, changing light or editing a sign invalidates it.
  function stadiumTurnCache(gl, program) {
    const vertex = `
  out vec2 p;
  void main(){
     p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);
     gl_Position=vec4(p,0.,1.);
  }`;
    const shader = program(
      vertex,
      `
    in vec2 p;
    uniform sampler2D lastFrame;
    uniform vec3 forward,right,above,oldForward,oldRight,oldAbove;
    out vec4 color;
    void main(){
      vec3 v=forward+right*p.x+above*p.y;
      vec2 xy=vec2(dot(v,oldRight),dot(v,oldAbove))/dot(v,oldForward);
      color=texture(lastFrame,xy*.5+.5);
    }`,
    );
    const surface = gl.createTexture(),
      target = gl.TEXTURE_2D;
    gl.useProgram(shader);
    gl.uniform1i(gl.getUniformLocation(shader, "lastFrame"), 7);
    gl.activeTexture(gl.TEXTURE7);
    gl.bindTexture(target, surface);
    gl.texParameteri(target, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(target, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(target, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(target, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const { dot, add, mul } = OfficeMath;
    const set = (name, axis, d = 1) =>
      gl.uniform3fv(gl.getUniformLocation(shader, name), mul(axis, d));
    let held, cacheKey;
    function fits(cam, k) {
      if (!held || cacheKey !== k) return false;
      for (let i of [-1, 1])
        for (let j of [-1, 1]) {
          const ray = add(
            cam.f,
            add(
              mul(cam.right, i * cam.lens[0]),
              mul(cam.above, j * cam.lens[1]),
            ),
          );
          const z = dot(held.f, ray);
          if (
            z <= 0 ||
            Math.abs(dot(held.right, ray)) > z * held.lens[0] * 0.995 ||
            Math.abs(dot(held.above, ray)) > z * held.lens[1] * 0.995
          )
            return false;
        }
      return true;
    }
    function widen(cam) {
      const fov = (Math.atan(cam.lens[1] * 2.24) * 360) / Math.PI;
      return stadiumCamera(
        cam.eye,
        add(cam.eye, cam.f),
        fov,
        cam.lens[0] / cam.lens[1],
      );
    }
    function save(cam, k) {
      const { width, height } = gl.canvas;
      gl.activeTexture(gl.TEXTURE7);
      gl.bindTexture(target, surface);
      gl.copyTexImage2D(target, 0, gl.RGB, 0, 0, width, height, 0);
      held = cam;
      cacheKey = k;
    }
    function show(cam) {
      gl.useProgram(shader);
      gl.disable(gl.DEPTH_TEST);
      set("forward", cam.f);
      set("right", cam.right, cam.lens[0]);
      set("above", cam.above, cam.lens[1]);
      set("oldForward", held.f);
      set("oldRight", held.right, 1 / held.lens[0]);
      set("oldAbove", held.above, 1 / held.lens[1]);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    return { fits, widen, save, show };
  }

  let turning,
    suitReady = false;
  function render(cam, match, opts = {}) {
    if (opts.people && !suitReady && images.lapSuit) {
      up[slots.indexOf("lapSuit")](images.lapSuit);
      suitReady = true;
    }
    const eye = cam.eye,
      weather = opts.weather || Look.cfg.preset;
    const scoreboard = eye[2] > ZS + DS / 2 && visible(led, cam.matrix);
    let now = [Math.floor(match.t), match.goals].join("/");
    if (scoreboard && now !== time) {
      scoreBoard(match);
      time = now;
    }
    const key = [
      ...cam.matrix,
      canvas.width,
      canvas.height,
      revision,
      weather,
      opts.people,
      opts.turn,
      opts.omit,
      opts.corner,
      opts.cut,
      opts.plan,
      opts.away,
      opts.seat,
    ].join("/");
    record.draws = record.primitives = 0;
    if (key === last) return false;
    record.frames++;
    last = key;
    gl.viewport(0, 0, canvas.width, canvas.height);
    const original = cam;
    let frameKey;
    if (opts.turn) {
      turning ??= stadiumTurnCache(gl, program);
      frameKey = [
        ...eye,
        canvas.width,
        canvas.height,
        weather,
        revision,
        opts.away,
        opts.seat,
      ].join("/");
      if (turning.fits(cam, frameKey)) {
        turning.show(cam);
        record.draws = 1;
        return true;
      }
      cam = turning.widen(cam);
    }
    const { sun, cover, exposure, night } = centenaryLight(weather);
    gl.disable(gl.BLEND);
    gl.enable(gl.DEPTH_TEST);
    gl.depthMask(true);
    gl.clearColor(0.51, 0.59, 0.65, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    function light(p) {
      gl.useProgram(p);
      gl.uniform3fv(loc(p, "sun"), sun);
      gl.uniform3f(loc(p, "weather"), cover, exposure, night);
    }
    light(world);
    gl.uniform1f(loc(world, "cut"), opts.cut || 0);
    gl.uniformMatrix4fv(vp, false, cam.matrix);
    gl.uniform3fv(loc(world, "eye"), eye);
    const visibleBatches = batches.filter((b) => {
      if (opts.plan && ["horizon", "national", "country"].includes(b.zone))
        return false;
      if (b.zone === opts.omit) return false;
      const bench = opts.away ? 0 : 1,
        seat = opts.seat ?? 8;
      if (b.zone.startsWith("fill"))
        return (
          opts.people &&
          !opts.away &&
          b.zone === "fill" + seat &&
          visible(b, cam.matrix)
        );
      if (b.zone === "corner" && !opts.corner) return false;
      if (b.zone === "fourth" && !opts.people) return false;
      if (b.zone.startsWith("lap"))
        return (
          opts.people &&
          b.zone === "lap" + bench + "-" + seat &&
          visible(b, cam.matrix)
        );
      if (b.zone.startsWith("person")) {
        if (!opts.people) return false;
        if (
          b.zone === "person" + bench + "-" + seat ||
          (!opts.away && b.zone === "person1-8")
        )
          return false;
        const distance = Math.abs(eye[0] - (b.hi[0] + b.lo[0]) * 0.5);
        if (b.level !== (distance > [1.55, 2.12, 2.81, 3.77][Look.q] ? 2 : 1))
          return false;
      }
      return visible(b, cam.matrix);
    });
    function draw(b) {
      gl.bindVertexArray(b.vao);
      gl.drawElementsInstanced(gl.TRIANGLES, b.n, gl.UNSIGNED_INT, 0, b.count);
      record.draws++;
      record.primitives += (b.n * b.count) / 3;
    }
    lightShelter(weather, sun, night, draw);
    gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);
    for (let b of visibleBatches) if (!b.alpha) draw(b);
    gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
    gl.bindVertexArray(null);
    light(sky);
    for (let [id, v] of [
      ["forward", cam.f],
      ["right", cam.right],
      ["above", cam.above],
      ["lens", cam.lens],
    ])
      gl.uniform3fv(loc(sky, id), v);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    record.draws++;
    gl.useProgram(world);
    gl.depthMask(false);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    for (let b of visibleBatches) if (b.alpha) draw(b);
    gl.depthMask(true);
    gl.bindVertexArray(null);
    gl.disable(gl.BLEND);
    if (opts.turn) {
      turning.save(cam, frameKey);
      turning.show(original);
      record.draws++;
    }
    record.lastDraws = record.draws;
    record.lastTriangles = record.primitives;
    return true;
  }
  return {
    render,
    record,
    software,
    dispose() {
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}
function stadiumImages() {
  const load = (path) => {
    let img = new Image();
    img.src = path;
    return img;
  };
  return {
    grain: load("centenary-grain.webp"),
    air: load("centenary-air.webp"),
    plants: load("centenary-trees.webp"),
    crowd: load("crowd.webp"),
  };
}

// The route, event triggers and saves stay in their original 340 m domain.
// Only the camera and positions drawn on the turf use surveyed metres.
function stadiumAlong(x, side) {
  const { pitch: p, dugout: d } = CentenarySpec;
  if (side % 2) return (x * p.width) / 66;
  if (side) return (x * p.length) / 104;
  const center = d.centres[1];
  return x < 0
    ? -center + ((p.length / 2 - center) * x) / 52
    : x <= 11
      ? center * (x / 5.5 - 1)
      : center + ((p.length / 2 - center) * (x - 11)) / 41;
}
function stadiumSeat(g) {
  return [6, 8, 10, 4][g.seatIndex] ?? 8;
}
function stadiumBench(index) {
  const list = [0, 22, 21, 1, 14, 13, 12, 23, 24, 2, 15, 16, 17, 18, 19, 20];
  list.splice(index, 0, -1);
  return list;
}
function stadiumSeatX(bench, seat) {
  const d = CentenarySpec.dugout;
  return d.centres[bench] + (seat - (d.seats - 1) / 2) * d.seatPitch;
}
function stadiumPass() {
  let canvas,
    images,
    renderer,
    occupancy,
    build = 0,
    unsupported = false;
  let lastView = "",
    settle = 0;
  function reset() {
    if (unsupported) return false;
    renderer?.dispose();
    occupancy = Look.cfg.centenaryCrowd;
    images ??= stadiumImages();
    canvas = document.createElement("canvas");
    const scene = centenaryScene();
    if (typeof stadiumLineup === "function") stadiumLineup(scene, images);
    renderer = stadiumRenderer(canvas, scene, images);
    if (!renderer) {
      unsupported = true;
      return false;
    }
    canvas.onwebglcontextlost = (e) => e.preventDefault();
    canvas.onwebglcontextrestored = () => {
      if (renderer) occupancy = -1;
    };
    build++;
    return true;
  }
  return function (ctx, w, h, pixels, g, view, opts) {
    if ((!renderer || occupancy !== Look.cfg.centenaryCrowd) && !reset())
      return false;
    // Moving cameras use a smaller shading budget. Recover full detail as
    // soon as the camera settles. Headless software GL has no hardware MSAA.
    const current = view.matrix.join();
    if (current !== lastView) {
      if (lastView) settle = performance.now() + 135;
      lastView = current;
    }
    const moving = g.auto || performance.now() < settle;
    opts.turn = !!(renderer.software && opts.people && moving);
    const budget = opts.turn
      ? 187000
      : moving
        ? renderer.software
          ? 82000
          : [278000, 414000, 822000, 1120000][Look.q]
        : [510000, 945000, 1860000, 2600000][Look.q];
    const factor = Math.min(pixels, Math.sqrt(budget / (w * h)));
    const width = Math.round(w * factor),
      height = Math.round(h * factor);
    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== height) canvas.height = height;
    renderer.render(view, g, opts);
    const report = renderer.record;
    if (typeof capture !== "undefined") capture.venueRender = report;
    return { canvas, id: [build, report.frames] };
  };
}
