// Scene-linear lighting for the software rasteriser. Sky irradiance is baked from
// Kloppenheim 06. Lux sets the key/fill ratio before camera exposure adaptation.
const Look = (() => {
  const presets = {
    afternoon: {
      title: "Bright afternoon",
      lux: 85000,
      ev: 1.02,
      tint: [1.01, 1, 0.96],
      sky: "#7fb1e6",
      air: "#e2ebee",
      length: 0.74,
      shadow: 0.37,
    },
    golden: {
      title: "Golden hour",
      lux: 36000,
      ev: 0.99,
      tint: [1.11, 0.985, 0.915],
      sky: "#f7c584",
      air: "#ffdfa3",
      length: 1.26,
      shadow: 0.34,
    },
    cloud: {
      title: "Overcast",
      lux: 9800,
      ev: 1.1,
      tint: [0.94, 0.99, 1.04],
      sky: "#8495a8",
      air: "#becdd7",
      length: 0.42,
      shadow: 0.14,
      cold: true,
    },
    night: {
      title: "Floodlit night",
      lux: 1800,
      ev: 0.96,
      tint: [0.88, 0.98, 1.14],
      sky: "#06122a",
      air: "#557092",
      length: 0.76,
      shadow: 0.25,
      lamps: true,
      cold: true,
    },
    rain: {
      title: "Rain",
      lux: 5200,
      ev: 1.04,
      tint: [0.82, 0.94, 1.1],
      sky: "#47586e",
      air: "#8bafc1",
      length: 0.54,
      shadow: 0.15,
      lamps: true,
      cold: true,
      wet: true,
    },
  };
  presets.summer = {
    ...presets.afternoon,
    title: "Clear summer midday",
    lux: 100000,
    shadow: 0.43,
    length: 0.23,
  };
  presets.winter = {
    ...presets.cloud,
    title: "Winter · broken cloud",
    lux: 47500,
    shadow: 0.28,
    length: 1.53,
  };
  const levels = ["low", "medium", "high", "ultra"],
    test = typeof capture !== "undefined" ? capture : null;
  const cfg = {
    preset: test?.preset || "golden",
    tier: test?.tier || "auto",
    tone: test?.tone || "aces",
    stripes: "stripes",
    attendance: 0.73,
    centenaryCrowd: CentenarySpec.stand.seatingFraction,
    shadows: true,
    grade: true,
    focus: true,
    detail: true,
    actors: true,
    extras: true,
    weather: true,
    motion: true,
    cinema: true,
    autoScale: true,
    gantry: false,
  };
  const luts = Array.from({ length: 3 }, () => new Uint8ClampedArray(65536));
  const linear = Float32Array.from({ length: 256 }, (_, c) =>
    c < 11 ? c / 3294.6 : ((c / 255 + 0.055) / 1.055) ** 2.4,
  );
  const srgb = (t) =>
    255 * (t <= 0.0031308 ? 12.92 * t : 1.055 * t ** (1 / 2.4) - 0.055);
  function film(x) {
    if (cfg.tone === "agx") {
      // AgX base-contrast sigmoid applied per channel, contrast fit over log exposure.
      let a = Math.min(
        1,
        Math.max(0, (Math.log2(Math.max(x, 1e-6)) + 12.47393) / 16.5),
      );
      return (
        Math.max(
          0,
          15.5 * a ** 6 -
            40.14 * a ** 5 +
            31.96 * a ** 4 -
            6.868 * a ** 3 +
            0.4298 * a * a +
            0.1191 * a -
            0.00232,
        ) ** 2.2
      );
    }
    return (x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14);
  }
  function bench() {
    let sample = 0,
      t = performance.now();
    for (let i = 0; i < 450000; i++) sample += Math.sqrt(i + 0.35) * 0.001;
    const ms = performance.now() - t;
    if (!sample) return 0;
    return ms > 14 || navigator.hardwareConcurrency <= 2
      ? 0
      : ms > 7 || Math.min(innerWidth, innerHeight) < 650
        ? 1
        : ms < 3 && navigator.hardwareConcurrency >= 8
          ? 3
          : 2;
  }
  const auto = bench();
  let samples = 0,
    mean = 0;
  function adapt(ms) {
    if (test || !cfg.autoScale || ms < 2 || ms > 190) return false;
    mean += ms;
    samples++;
    if (samples < 35) return false;
    const value = mean / samples;
    mean = samples = 0;
    const prev = scale;
    scale =
      value > (q === 0 ? 38 : 25)
        ? Math.max(0.73, scale - 0.09)
        : value < 18
          ? Math.min(1, scale + 0.045)
          : scale;
    return prev !== scale;
  }
  let q,
    light,
    serial = 0,
    scale = 1,
    view = 0;
  function setup() {
    q = cfg.tier === "auto" ? auto : Math.max(0, levels.indexOf(cfg.tier));
    light = presets[cfg.preset] || presets.golden;
    for (let ch = 0; ch < 3; ch++)
      for (let l = 0; l < 256; l++) {
        const energy = light.ev * light.tint[ch] * (l / 140) ** 1.62;
        for (let b = 0; b < 256; b++) {
          const x = linear[b] * energy;
          luts[ch][l * 256 + b] = cfg.grade
            ? srgb(film(x * 0.86) * 0.71 + 0.29 * Math.min(1, x))
            : (b * l) / 140;
        }
      }
    scale = 1;
    mean = samples = 0;
    serial++;
  }
  setup();
  let co = 1,
    si = 0,
    contribution = 0;
  function begin(angle) {
    view = angle;
    const a = ((Math.round((view * 16) / Math.PI) % 32) * Math.PI) / 16;
    co = Math.cos(a);
    si = Math.sin(a);
    contribution = 0.23 + (0.26 * light.lux) / (light.lux + 13000);
  }
  function shade(x, y, z) {
    // Camera-to-world rotation about the vertical.
    const X = x * co + z * si,
      Z = z * co - x * si;
    const i = (Math.round((8 * Math.atan2(Z, X)) / Math.PI) + 16) % 16;
    const j = Math.min(
      7,
      Math.floor((Math.acos(Math.min(1, Math.max(-1, -y))) * 8) / Math.PI),
    );
    const sample = outdoorProbe.light[j * 16 + i];
    const ndl = Math.max(-0.32, -0.63 * X - 0.64 * y + 0.44 * Z);
    return (
      0.755 + 0.18 * (sample[1] - 0.17) + contribution * ndl + 0.06 * sample[4]
    );
  }
  function tint(c, w, h, t) {
    if (!cfg.grade) return;
    const dark = cfg.preset === "night",
      wet = cfg.preset === "rain";
    c.save();
    let shade = c.createLinearGradient(0, 0, 0, h);
    shade.addColorStop(
      0,
      dark
        ? "#02132a81"
        : wet
          ? "#23375387"
          : cfg.preset === "cloud"
            ? "#a5b8ca68"
            : "#35192c12",
    );
    shade.addColorStop(0.48, dark ? "#13264428" : "#061b2900");
    shade.addColorStop(1, "#00132c29");
    c.fillStyle = shade;
    c.fillRect(0, 0, w, h);
    c.restore();
  }
  // Project each cached actor silhouette onto its receiving plane. A shared
  // contact lobe keeps the sole in contact even when the sun is behind it.
  function shadow(ctx, x, y, k, o, seated) {
    if (!cfg.shadows || k < 4) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(k, k);
    const contact = ctx.createRadialGradient(0, 0, 0, 0, 0, 0.49);
    contact.addColorStop(0, "#0a0b11a8");
    contact.addColorStop(1, "#090d1000");
    ctx.save();
    ctx.scale(1.15, 0.27);
    ctx.fillStyle = contact;
    ctx.fillRect(-0.45, -0.45, 0.9, 0.9);
    ctx.restore();
    if (k > 95) {
      // Occlusion at the bucket pan, back, and soles. The shadow's
      // vertical position follows the projected sole, even in a close shot.
      const spot = (u, v, w, h, dark) => {
        ctx.save();
        ctx.translate(u, v);
        ctx.scale(w, h);
        let shade = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
        shade.addColorStop(0, dark);
        shade.addColorStop(1, "rgba(12,9,16,0)");
        ctx.fillStyle = shade;
        ctx.fillRect(-1, -1, 2, 2);
        ctx.restore();
      };
      for (const foot of o.feet)
        spot(foot[0], foot[1] - 0.004, 0.149, 0.032, "#06060ae6");
      if (seated) {
        spot(0.015, -0.447, 0.333, 0.096, "#13060df2");
        spot(0.012, -0.57, 0.289, 0.264, "#0f0b18ce");
      }
    }
    if (seated || k < [46, 32, 18, 10][q]) {
      ctx.restore();
      return;
    }
    if (!o.mask) {
      let mask = document.createElement("canvas"),
        r = Math.min(1, [36, 52, 74, 104][q] / o.scale);
      mask.width = Math.max(2, o.surface.width * r);
      mask.height = Math.max(2, o.surface.height * r);
      const a = mask.getContext("2d");
      a.drawImage(o.surface, 0, 0, mask.width, mask.height);
      a.globalCompositeOperation = "source-in";
      a.fillStyle = "#071522";
      a.fillRect(0, 0, mask.width, mask.height);
      o.mask = mask;
    }
    for (let n = 0; n < (light.lamps ? 2 : 1); n++) {
      let az = 0.59 - view + n * 2.34,
        reach = light.length;
      if (g?.venue === 0 && !light.lamps) {
        const [east, up, south] = centenaryLight(cfg.preset).sun;
        az = Math.atan2(south, east) + view;
        reach = Math.min(2.9, Math.hypot(east, south) / Math.max(0.12, up));
      }
      ctx.save();
      ctx.globalAlpha = light.shadow * (n ? 0.54 : 1);
      ctx.transform(
        1,
        0,
        -Math.cos(az) * reach,
        -Math.sin(az) * reach * 0.21,
        0,
        0,
      );
      if (q > 0) {
        ctx.globalAlpha *= 0.5;
        ctx.drawImage(
          o.mask,
          -o.ox / o.scale + 0.024,
          -o.oy / o.scale - 0.017,
          o.surface.width / o.scale,
          o.surface.height / o.scale,
        );
      }
      ctx.drawImage(
        o.mask,
        -o.ox / o.scale,
        -o.oy / o.scale,
        o.surface.width / o.scale,
        o.surface.height / o.scale,
      );
      ctx.restore();
    }
    ctx.restore();
  }
  function panel() {
    const playing = active,
      paused = !playing && !$("game").hidden;
    const back = () => {
      setup();
      dispatchEvent(new Event("resize"));
      if (playing || paused) resume();
      else home();
    };
    modal("Match pictures", "Changes apply to this session.", "Apply", back);
    const form = document.createElement("div");
    form.className = "looks";
    const list = (key, title, items) => {
      let label = document.createElement("label");
      label.textContent = title;
      let s = document.createElement("select");
      for (let [id, text] of Object.entries(items)) {
        let opt = new Option(text, id);
        opt.selected = id === cfg[key];
        s.add(opt);
      }
      s.onchange = () => (cfg[key] = s.value);
      label.append(s);
      form.append(label);
    };
    list(
      "preset",
      "Conditions",
      Object.fromEntries(
        Object.entries(presets).map(([id, p]) => [id, p.title]),
      ),
    );
    list("tier", "Quality", {
      auto: "Auto · " + levels[auto],
      low: "Low",
      medium: "Medium",
      high: "High",
      ultra: "Ultra",
    });
    list("tone", "Filmic curve", { aces: "ACES fit", agx: "AgX fit" });
    list("stripes", "Mowing", {
      stripes: "Stripes",
      checks: "Checks",
      circles: "Circles",
      off: "Off",
    });
    let l = document.createElement("label");
    l.textContent = "Attendance";
    let slider = document.createElement("input");
    slider.type = "range";
    slider.min = 0;
    slider.max = 1;
    slider.step = 0.05;
    const field = (g?.venue ?? venue) === 0 ? "centenaryCrowd" : "attendance";
    slider.step = 0.01;
    slider.value = cfg[field];
    slider.oninput = () => (cfg[field] = +slider.value);
    l.append(slider);
    form.append(l);
    for (let [id, title] of Object.entries({
      shadows: "Cast shadows",
      grade: "Colour grade",
      detail: "Grass detail",
      focus: "Lens blur",
      extras: "Stadium details",
      actors: "Fine materials",
      motion: "Extra gestures",
      cinema: "TV cuts",
      weather: "Atmosphere",
      autoScale: "Dynamic resolution",
      gantry: "Gantry camera",
    })) {
      let box = document.createElement("input");
      box.type = "checkbox";
      box.checked = cfg[id];
      box.onchange = () => (cfg[id] = box.checked);
      let label = document.createElement("label");
      label.append(title, box);
      form.append(label);
    }
    $("go").before(form);
    const attribution = document.createElement("small");
    attribution.textContent =
      "Centenary survey © OpenStreetMap contributors · openstreetmap.org/copyright";
    $("go").before(attribution);
  }
  document.getElementById("pictures").onclick = panel;
  return {
    cfg,
    adapt,
    setup,
    shade,
    begin,
    shadow,
    panel,
    luts,
    tint,
    get q() {
      return q;
    },
    get light() {
      return light;
    },
    get view() {
      return view;
    },
    get serial() {
      return serial;
    },
    get ratio() {
      return scale * [0.74, 0.88, 1, 1.2][q];
    },
  };
})();
