function world(canvas) {
  const T = THREE,
    scene = new T.Scene(),
    cam = new T.PerspectiveCamera(53, 1, 0.05, 240),
    renderer = new T.WebGLRenderer({ canvas, antialias: true }),
    pi = Math.PI;
  $("game").prepend(renderer.domElement);
  function size() {
    cam.aspect = innerWidth / innerHeight;
    cam.fov = cam.aspect < 1 ? 64 : 50;
    cam.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
    renderer.setSize(innerWidth, innerHeight);
  }
  size();
  addEventListener("resize", size);
  const mats = {},
    cube = new T.BoxGeometry(),
    orb = new T.SphereGeometry(1, 14, 10),
    tube = new T.CylinderGeometry(0.9, 1, 1, 12);
  function put(p, o, x, y, z) {
    p.add(o);
    o.position.set(x, y, z);
    return o;
  }
  function group(p, x, y, z) {
    return put(p, new T.Group(), x, y, z);
  }
  function mesh(p, c, x, y, z, w, h, d, g = cube) {
    let m =
        typeof c === "object"
          ? c
          : (mats[c] ??= new T.MeshStandardMaterial({ color: c })),
      o = put(p, new T.Mesh(g, m), x, y, z);
    o.scale.set(w, h, d);
    return o;
  }
  scene.background = new T.Color(0x82acdb);
  scene.add(new T.HemisphereLight(0xfff6ee, 0xb0b6aa, 1.38));
  let sun = put(scene, new T.DirectionalLight(0xffdfa3, 2.45), -10, 11, -8);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, {
    left: -13,
    right: 13,
    top: 13,
    bottom: -13,
    near: 0.2,
    far: 43,
  });
  sun.shadow.normalBias = 0.018;
  scene.fog = new T.FogExp2(0xffdfbb, 0.006);
  let skies = [0, 1].map((i) => {
    let tex = new T.TextureLoader().load("ground" + i + ".jpg");
    tex.colorSpace = T.SRGBColorSpace;
    return tex;
  });
  let stand = mesh(
    scene,
    new T.MeshBasicMaterial({ map: skies[0] }),
    0,
    14.8,
    -65,
    120,
    40,
    1,
    new T.PlaneGeometry(),
  );
  for (let s of [-1, 1]) {
    let side = mesh(
      scene,
      stand.material,
      s * 120,
      14.8,
      -65,
      120,
      40,
      1,
      new T.PlaneGeometry(),
    );
    side.scale.x = -120;
    stand.material.side = T.DoubleSide;
  }
  let roof = group(scene, 0, 0, -62);
  mesh(roof, 0x797a7d, 0, 12.85, 0, 54, 0.19, 5);
  for (let x of [-26, -17, -8, 8, 17, 26])
    mesh(roof, 0x565459, x, 7.9, 0, 0.11, 10, 0.11);
  let fence = group(scene, 0, 0, -61);
  for (let x = -51; x <= 51; x += 3)
    mesh(fence, 0x3e5364, x, 1.02, 0, 0.085, 2.04, 0.085);
  for (let y of [0.36, 1.96]) mesh(fence, 0x607b8e, 0, y, 0, 102, 0.07, 0.07);
  let tex = document.createElement("canvas");
  tex.width = tex.height = 512;
  let ctx = tex.getContext("2d");
  for (let i = 0; i < 512 * 512; i++) {
    let k = Math.random() * 47 + (i % 512 > 256 ? 14 : 0);
    ctx.fillStyle =
      "rgb(" + (52 + k) + "," + (94 + k) + "," + (25 + k * 0.6) + ")";
    ctx.fillRect(i % 512, i >> 9, 1, 1);
  }
  let grass = new T.CanvasTexture(tex);
  let turf = new Image();
  turf.onload = () => {
    ctx.globalAlpha = 0.85;
    ctx.drawImage(turf, 0, 0, 512, 512);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "overlay";
    ctx.fillStyle = "#65a643";
    ctx.fillRect(0, 0, 512, 512);
    ctx.fillStyle = "#aeae99";
    ctx.fillRect(0, 0, 256, 512);
    grass.needsUpdate = true;
  };
  turf.src = "turf.jpg";
  grass.colorSpace = T.SRGBColorSpace;
  grass.wrapS = grass.wrapT = T.RepeatWrapping;
  grass.repeat.set(14, 7);
  grass.anisotropy = 4;
  const field = mesh(
    scene,
    new T.MeshLambertMaterial({ map: grass }),
    0,
    -0.06,
    -28,
    140,
    0.12,
    76,
  );
  field.receiveShadow = true;
  const white = 0xfafafa,
    navy = 0x122441,
    black = 0x171925,
    orange = 0xff5400;
  function stripe(x, z, w, d) {
    mesh(scene, white, x, 0.005, z, w, 0.01, d);
  }
  stripe(0, -1, 110, 0.1);
  stripe(6, -33, 0.1, 64);
  function ring(p, c, x, z, r, t) {
    let a = mesh(
      p,
      new T.MeshBasicMaterial({ color: c }),
      x,
      0.021,
      z,
      1,
      1,
      1,
      new T.RingGeometry(r - t, r, 64),
    );
    a.rotation.x = -pi / 2;
    return a;
  }
  ring(scene, white, 6, -33, 9, 0.12);
  for (let x = -6; x < 6; x += 0.6)
    for (let z of [0, 5]) stripe(x + 0.2, z, 0.37, 0.055);
  for (let z = 0; z < 5; z += 0.6)
    for (let x of [-6, 6]) stripe(x, z, 0.055, 0.37);
  for (let s of [-1, 1]) {
    for (let i = 0; i < 10; i++) {
      let x = (6.6 + i * 0.61) * s;
      mesh(scene, navy, x, 0.24, 4.4, 0.08, 0.48, 0.1);
      mesh(scene, orange, x, 0.48, 4.4, 0.57, 0.1, 0.5);
      mesh(scene, orange, x, 0.81, 4.65, 0.55, 0.67, 0.09).rotation.x = 0.16;
    }
    for (let x of [6.25, 12.5])
      mesh(scene, navy, x * s, 1.1, 4.99, 0.09, 2.2, 0.09);
    mesh(scene, navy, 9.38 * s, 2.24, 4.34, 6.4, 0.11, 1.65);
  }
  // Map tailored fabric and hair from Matthew's rear view onto the curved 3D model.
  function fabric(x, y, w, h) {
    let map = new T.TextureLoader().load("team0.webp");
    map.colorSpace = T.SRGBColorSpace;
    map.offset.set(x / 1254, 1 - (y + h) / 1254);
    map.repeat.set(w / 1254, h / 1254);
    return new T.MeshStandardMaterial({ map, roughness: 0.87 });
  }
  const jacket = fabric(105, 127, 102, 175),
    trousers = fabric(112, 338, 25, 110),
    hair = fabric(140, 31, 34, 44);
  let shadow = new T.MeshBasicMaterial({
    color: 0x10131a,
    transparent: true,
    opacity: 0.38,
  });
  function person(c, x, z, suit = false, skin = 0xc48460) {
    let root = group(scene, x, 0, z),
      body = group(root, 0, 0, 0),
      limbs = [];
    if (z < -5)
      mesh(root, shadow, 0.53, 0.018, 0.27, 0.81, 0.003, 0.21, orb).rotation.y =
        -0.48;
    let shorts = suit ? trousers : c === 0x2572ec ? white : black;
    mesh(body, shorts, 0, 0.887, 0, 0.208, 0.145, 0.137, orb);
    if (suit) {
      let profile = [
        [0.228, 0.86],
        [0.228, 0.94],
        [0.206, 1.14],
        [0.229, 1.34],
        [0.26, 1.46],
        [0.235, 1.51],
        [0.112, 1.545],
      ].map(([r, y]) => new T.Vector2(r, y));
      mesh(body, jacket, 0, 0, 0, 1, 1, 0.69, new T.LatheGeometry(profile, 32));
      mesh(body, 0x09162c, 0, 1.22, -0.15, 0.005, 0.57, 0.005);
      for (let j = 0; j < 3; j++)
        mesh(
          body,
          black,
          0.014,
          1.16 - 0.083 * j,
          0.153,
          0.013,
          0.013,
          0.008,
          orb,
        );
    } else mesh(body, c, 0, 1.21, 0, 0.232, 0.62, 0.156, tube).rotation.z = pi;
    mesh(body, c, 0, 1.47, 0, 0.265, 0.105, 0.155, orb);
    mesh(body, skin, 0, 1.57, 0, 0.083, 0.21, 0.083, tube);
    mesh(body, skin, 0, 1.738, 0, 0.144, 0.185, 0.158, orb);
    mesh(
      body,
      suit ? hair : 0x291f20,
      0,
      1.842,
      -0.018,
      0.151,
      0.104,
      0.16,
      orb,
    );
    mesh(
      body,
      suit ? hair : 0x291f20,
      0,
      1.766,
      -0.077,
      0.142,
      0.14,
      0.102,
      orb,
    );
    mesh(body, skin, 0, 1.717, 0.153, 0.026, 0.034, 0.027, orb);
    if (suit) {
      mesh(body, white, 0, 1.524, 0, 0.111, 0.065, 0.103, tube);
      mesh(body, white, 0, 1.35, 0.142, 0.095, 0.36, 0.018);
      mesh(body, black, 0, 1.76, 0.158, 0.055, 0.014, 0.013);
    }
    for (let s of [-1, 1]) {
      mesh(body, skin, s * 0.14, 1.73, 0, 0.024, 0.04, 0.026, orb);
      mesh(body, black, s * 0.06, 1.76, 0.142, 0.015, 0.01, 0.01, orb);
      if (suit) {
        mesh(body, black, s * 0.14, 1.77, 0.08, 0.014, 0.018, 0.16);
        mesh(body, black, s * 0.074, 1.76, 0.153, 0.11, 0.068, 0.02);
        mesh(body, 0x465265, s * 0.074, 1.76, 0.163, 0.089, 0.048, 0.01);
        mesh(
          body,
          0x213754,
          s * 0.095,
          1.34,
          0.133,
          0.077,
          0.4,
          0.04,
        ).rotation.z = -s * 0.22;
      }
      let leg = group(body, s * 0.108, 0.89, 0),
        knee = group(leg, 0, -0.425, 0);
      mesh(leg, shorts, 0, -0.193, 0, 0.102, 0.425, 0.103, tube);
      mesh(knee, suit ? navy : skin, 0, -0.02, 0, 0.078, 0.098, 0.08, orb);
      mesh(knee, suit ? trousers : c, 0, -0.207, 0, 0.073, 0.38, 0.076, tube);
      mesh(
        knee,
        suit ? 0x512d1b : black,
        0,
        -0.386,
        0.056,
        0.079,
        0.062,
        0.146,
        orb,
      );
      let arm = group(body, s * 0.232, 1.445, 0),
        elbow = group(arm, 0, -0.327, 0);
      mesh(arm, suit ? jacket : c, 0, 0, 0, 0.085, 0.089, 0.094, orb);
      mesh(arm, suit ? jacket : c, 0, -0.16, 0, 0.082, 0.334, 0.09, tube);
      mesh(elbow, suit ? jacket : skin, 0, -0.134, 0, 0.063, 0.312, 0.07, tube);
      mesh(elbow, skin, 0, -0.33, 0.01, 0.054, 0.093, 0.057, orb);
      limbs.push({ leg, knee, arm, elbow, s });
    }
    if (z > -5)
      body.traverse((o) => {
        if (o.isMesh) o.castShadow = true;
      });
    root.rotation.y = pi;
    return {
      root,
      body,
      limbs,
      pose(t, speed, act) {
        body.position.y =
          0.022 * speed * Math.abs(Math.sin(t)) + 0.005 * Math.sin(t * 0.6);
        for (let { leg, knee, arm, elbow, s } of limbs) {
          let a = Math.sin(t) * s * speed;
          leg.rotation.x = a * 0.52 - 0.08 * speed;
          knee.rotation.x = Math.max(0, -a) * 0.67;
          arm.rotation.x = -a * 0.43;
          arm.rotation.z = s * 0.14;
          elbow.rotation.x = -0.25 - speed * 0.4;
          elbow.rotation.z = 0;
          if (act === "clap") {
            arm.rotation.x = -1.13;
            arm.rotation.z = s * 0.09;
            elbow.rotation.x = -0.92;
            elbow.rotation.z = -s * (0.42 + 0.42 * Math.cos(t * 2));
          }
          if (act === "rant") {
            arm.rotation.z = s * (1.85 + 0.22 * Math.sin(t));
            elbow.rotation.x = -0.58;
          }
          if (act === "card" && s === 1) {
            arm.rotation.z = 3;
            elbow.rotation.x = 0;
          }
        }
      },
    };
  }
  let matt = person(navy, 0, 3, true),
    official = person(0xe4ff00, 0, -2),
    card = mesh(
      official.limbs[1].elbow,
      0xffdf00,
      0,
      -0.46,
      0.05,
      0.15,
      0.22,
      0.02,
    );
  let boss = person(0x245bac, 6.9, 1.5),
    assistant = person(0x252934, -6.85, 1.9);
  boss.root.rotation.y = -1.45;
  assistant.root.rotation.y = 2.5;
  let players = Array.from({ length: 18 }, (_, i) =>
    person(
      i % 2 ? orange : 0x2572ec,
      0,
      0,
      false,
      [0x905641, 0xcd8967, 0x6f3926, 0xe2ad87][i % 4],
    ),
  );
  players.forEach((p, i) => {
    let cloth = document.createElement("canvas");
    cloth.width = cloth.height = 64;
    let ink = cloth.getContext("2d");
    ink.fillStyle = "white";
    ink.font = "bold 54px Arial";
    ink.textAlign = "center";
    ink.fillText(2 + Math.floor(i / 2), 32, 54);
    let decal = new T.MeshBasicMaterial({
      map: new T.CanvasTexture(cloth),
      transparent: true,
      depthWrite: false,
    });
    mesh(
      p.body,
      decal,
      0,
      1.31,
      -0.159,
      0.26,
      0.26,
      1,
      new T.PlaneGeometry(),
    ).rotation.y = Math.PI;
  });
  let ball = mesh(scene, white, 0, 0.12, 0, 0.124, 0.124, 0.124, orb);
  for (let v of new T.IcosahedronGeometry(0.123, 0).attributes.position.array
    .reduce((list, n, i) => {
      if (i % 3 === 0) list.push([]);
      list[list.length - 1].push(n);
      return list;
    }, [])
    .slice(0, 18)) {
    let patch = mesh(
      ball,
      black,
      v[0] * 8,
      v[1] * 8,
      v[2] * 8,
      0.29,
      0.29,
      0.11,
      orb,
    );
    patch.quaternion.setFromUnitVectors(
      new T.Vector3(0, 0, 1),
      new T.Vector3(...v).normalize(),
    );
  }
  let target = group(scene, 0, 0, 0);
  ring(target, 0x31ffdd, 0, 0, 0.88, 0.085);
  mesh(
    target,
    new T.MeshBasicMaterial({
      color: 0x29ffda,
      transparent: true,
      opacity: 0.22,
    }),
    0,
    0.025,
    0,
    0.84,
    0.01,
    0.84,
    tube,
  );
  let walk = 0;
  return function (g, dt, speed, angle) {
    roof.visible = !g.venue;
    fence.visible = !!g.venue;
    stand.material.map = skies[g.venue];
    stand.position.y = g.venue ? 12.7 : 14.8;
    let { x, z, t, watch, action, tx, tz } = g;
    walk += dt * 10 * speed;
    matt.root.position.set(x, 0, z);
    matt.root.rotation.y = angle;
    matt.pose(action ? t * 8 : walk, speed, action);
    target.position.set(tx, 0, tz);
    target.scale.setScalar(1 + 0.05 * Math.sin(t * 5));
    official.root.position.x = 3.8 * Math.sin(t * 0.67);
    official.root.rotation.y = watch
      ? Math.atan2(x - official.root.position.x, z + 2)
      : pi;
    official.pose(t * 8, 0.45, g.booking > 0 ? "card" : "");
    card.visible = g.booking > 0;
    card.material.color.set(g.cards > 1 ? 0xff1010 : 0xffdc00);
    let bx = 11 * Math.sin(t * 0.46),
      bz = -13 + 6 * Math.sin(t * 0.75);
    ball.rotation.z -= dt * 6;
    ball.position.set(bx, 0.15 + Math.abs(Math.sin(t * 4)) * 0.36, bz);
    players.forEach((p, i) => {
      let u =
          i < 2
            ? bx + i * 1.4 - 0.7
            : ((i % 6) - 2.5) * 6 + bx * 0.52 + Math.sin(t + i) * 2,
        v = i < 2 ? bz - 0.6 : -7 - Math.floor(i / 6) * 8 + Math.cos(t + i) * 3;
      p.root.position.set(u, 0, v);
      p.root.rotation.y = Math.atan2(bx - u, bz - v);
      p.pose(9 * t + i, 0.85);
    });
    boss.pose(t * 4, 0, t > 68 || g.action ? "rant" : "");
    assistant.pose(t * 3, 0, t > 74 ? "clap" : "");
    let narrow = cam.aspect < 1;
    cam.position.set(x * 0.79, 3.25, z + (narrow ? 5.1 : 5.35));
    cam.lookAt(x * 0.88, narrow ? 1.05 : 1.8, z - 1.4);
    renderer.render(scene, cam);
    let v = new T.Vector3(tx, 0.53, tz).project(cam),
      left = ((v.x + 1) * innerWidth) / 2,
      top = ((1 - v.y) * innerHeight) / 2,
      m = $("marker");
    markTarget(g, left, top);
  };
}
