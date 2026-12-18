// The match can stay paused. A separate animation clock drives only the hearing.
const Hearing = (() => {
  let images = null,
    session = null;
  const { view, mix } = OfficeMath;
  function preload() {
    if (images) return images;
    function load(src) {
      const img = new Image();
      img.src = src;
      return img;
    }
    return (images = {
      justin: load("cast/president.webp"),
      relief: load("cast/president-relief.webp"),
      ground: load("ground0.jpg"),
      window: load("ground1.jpg"),
    });
  }
  function stop() {
    session?.dispose();
    session = null;
  }
  function begin(match, caught) {
    stop();
    const pictures = preload(),
      rig = Cast.officeRig(),
      shirts = officeClothes(rig);
    const justin = officeCharacter(rig, true),
      matt = officeCharacter(rig, false),
      world = makeOffice();
    const set = $("office"),
      meeting = $("meeting");
    const card = officeCard(),
      meshes = [world, justin, matt, card];
    const textures = [
      pictures.justin.naturalWidth ? pictures.justin : shirts.face,
      shirts.black,
      shirts.face,
      shirts.blue,
      officePrints(match, pictures),
      pictures.relief.naturalWidth
        ? pictures.relief
        : document.createElement("canvas"),
      shirts.relief,
    ];
    const listeners = new AbortController(),
      on = (target, type, fn) =>
        target.addEventListener(type, fn, { signal: listeners.signal });
    let cv = document.createElement("canvas"),
      renderer = null;
    function attach() {
      cv.id = "hearingCanvas";
      cv.setAttribute(
        "aria-label",
        "Justin’s 3D office. Drag or use arrow keys to look around. Select the report to read it.",
      );
      cv.tabIndex = 0;
      set.prepend(cv);
    }
    function fallback() {
      cv.remove();
      cv = document.createElement("canvas");
      attach();
      renderer = officeCPU(cv, meshes, textures);
      cv.dataset.backend = "software";
    }
    try {
      attach();
      renderer = officeGPU(cv, meshes, textures);
      if (renderer) cv.dataset.backend = "webgl";
      else fallback();
    } catch {
      fallback();
    }
    const test = typeof capture !== "undefined" ? capture : null;
    let linePose = {};
    let stage = 0,
      cheeky = false,
      elapsed = 0,
      entered = 0,
      duration = 5,
      playing = true;
    let mode = "speaker",
      from = null,
      camera = null,
      cut = 0,
      angle = 0,
      height = 1.46,
      radius = 1.85,
      zoom = 1;
    let width,
      heightPx,
      aspect,
      portrait,
      compact,
      headroom,
      gateFit,
      scale = 1,
      last = 0,
      ticket = 0,
      samples = 0,
      spent = 0;
    const pointers = new Map();
    let frozen = false;
    let stalled = false,
      slowFrames = 0;
    let transition = 0.49,
      sliding = null,
      cardHidden = false;
    function resize() {
      const w = set.clientWidth,
        h = set.clientHeight;
      if (!w || !h) return;
      portrait = w <= h;
      compact = !portrait && h < 530;
      const tools = $("officeTools");
      tools.style.top =
        portrait || compact
          ? $("location").offsetTop + $("location").offsetHeight + 6 + "px"
          : "";
      width = compact ? w - meeting.offsetWidth : w;
      heightPx = portrait ? h - meeting.offsetHeight : h;
      heightPx = Math.max(1, heightPx);
      // Reserve the header only where it crosses the speaker. Leave the
      // dialogue in place on wide screens and protect the chin above it.
      const edge = Math.min(width, heightPx);
      const header =
        tools.offsetLeft + tools.offsetWidth > width / 2 - edge * 0.19
          ? tools.offsetTop + tools.offsetHeight + 13
          : 0;
      const bottom = compact || portrait ? heightPx : meeting.offsetTop;
      headroom = Math.max(header, 0.075 * edge + (heightPx - edge) * 0.52);
      gateFit = Math.max(1, Math.min(edge, (bottom - headroom) / 0.66));
      aspect = width / heightPx;
      cv.style.width = width + "px";
      cv.style.height = heightPx + "px";
      // Preserve the portrait resolution through the dialogue. On large
      // screens limit the WebGL framebuffer to UHD. The software path also
      // stores colour, depth and a second copy of both for the static room.
      const close = mode === "speaker" || mode === "justin" || mode === "matt";
      const gpu = cv.dataset.backend === "webgl";
      const maxArea = gpu
        ? close
          ? 8294400
          : [730000, 1480000, 2500000, 3650000][Look.q] * scale
        : close
          ? 2100000
          : 390000 * scale;
      const d = Math.min(
        devicePixelRatio || 1,
        close ? [2, 3, 3, 3][Look.q] : [2, 2.65, 3, 3][Look.q],
        Math.sqrt(maxArea / (width * heightPx)),
      );
      let W = Math.round(width * d),
        H = Math.round(heightPx * d);
      if (cv.width !== W || cv.height !== H) {
        cv.width = W;
        cv.height = H;
      }
    }
    function preset() {
      const tight = portrait || compact;
      let viewMode =
        mode === "speaker" ? (stage === 1 ? "matt" : "justin") : mode;
      if (viewMode === "file")
        return {
          eye: [0.004, 1.242, 0.135],
          focus: [0.004, 0.775, 0.065],
          fov: Math.max(tight ? 56 : 51, 41 / aspect),
          shift: tight ? -0.119 : 0,
        };
      if (viewMode === "room" || viewMode === "orbit") {
        let orbit = viewMode === "orbit";
        let a = orbit ? angle : portrait ? -1.108 : -1.32;
        let r = orbit ? radius : portrait ? 2.02 : 1.99;
        // Rise above the seat backs at the two ends of the orbit.
        const lift = Math.max(0, 1 - Math.abs(Math.sin(a)) * 1.75);
        const h = orbit
          ? Math.max(height, 1.19 + lift * 1.14)
          : portrait
            ? 1.83
            : 1.49;
        if (orbit && Math.cos(a) < 0) r = Math.min(r, -1.602 / Math.cos(a));
        return {
          eye: [r * Math.sin(a), h, r * Math.cos(a)],
          focus: [0, 1.023, 0],
          fov:
            Math.min(
              92,
              Math.max(
                37,
                (2 * Math.atan(1.42 / (r * aspect)) * 180) / Math.PI,
              ),
            ) * zoom,
          shift: tight ? 0.02 : 0.148,
        };
      }
      const m = viewMode === "matt",
        d = m ? -1 : 1;
      const move = Look.cfg.cinema
        ? 0.049 *
          Math.sin(Math.min(1, (elapsed - entered) * 0.44) * Math.PI * 0.5)
        : 0;
      // Fit the 24 mm gate to the short edge with an 85 mm portrait lens.
      // Keep exactly the same camera pose in portrait and landscape. Sensor
      // shift creates room for the controls without distorting perspective.
      const sway =
        cv.dataset.backend === "webgl" && Look.cfg.cinema
          ? 0.006 * Math.sin(elapsed * 0.78)
          : 0;
      const eye = [
        -0.695 + sway,
        1.362 + sway,
        d * ((m ? 1.66 : 2.035) - move),
      ];
      const focus = [m ? -0.075 : -0.022, 1.182, -0.594 * d];
      const magnification = (stage === 2 ? 1.025 : 1) / zoom;
      const focal = (85 / 24) * gateFit * magnification;
      // Bind-pose crown clearance above the aim point, in metres. Shift
      // from its projected height instead of scaling either axis separately.
      const distance = Math.hypot(...OfficeMath.sub(eye, focus));
      const crown = (focal * (m ? 0.29 : 0.286)) / distance;
      return {
        eye,
        focus,
        fov: (360 / Math.PI) * Math.atan((0.5 * heightPx) / focal),
        shift: 1 - (2 * (headroom + crown)) / heightPx,
      };
    }
    function position() {
      let chosen = preset(),
        w = Math.min(1, (elapsed - cut) / transition);
      if (from && w < 1) {
        w = w * w * (3 - 2 * w);
        let a = from.eye,
          b = chosen.eye;
        let az = Math.atan2(a[0], a[2]),
          diff = Math.atan2(b[0], b[2]) - az;
        let v = az + Math.atan2(Math.sin(diff), Math.cos(diff)) * w;
        let r = Math.hypot(a[0], a[2]) * (1 - w) + Math.hypot(b[0], b[2]) * w;
        chosen = {
          eye: [
            r * Math.sin(v),
            a[1] * (1 - w) +
              b[1] * w +
              (transition > 1 ? 0.12 : 0.42) * Math.sin(w * Math.PI),
            r * Math.cos(v),
          ],
          focus: mix(from.focus, chosen.focus, w),
          fov: from.fov * (1 - w) + chosen.fov * w,
          shift: from.shift * (1 - w) + chosen.shift * w,
        };
      }
      chosen.matrix = view(
        chosen.eye,
        chosen.focus,
        chosen.fov,
        aspect,
        chosen.shift,
      );
      if (mode === "file" && portrait)
        for (let i = 0; i < 16; i += 4)
          chosen.matrix[i] += 0.125 * chosen.matrix[i + 3];
      if (mode === "file" && !portrait && !compact) {
        for (let i = 0; i < 16; i += 4)
          chosen.matrix[i] -= 0.24 * chosen.matrix[i + 3];
      }
      return chosen;
    }
    function render() {
      if (!width || !playing || (test && !frozen)) return;
      // If WebGL is emulated, use the lighter triangle renderer for this
      // meeting. Switching preserves the camera and the exact dialogue beat.
      let wait = renderer.backlog?.() || 0;
      // A single slow shader compilation, wake or rotation must not
      // permanently remove WebGL lighting. Count distinct stalled frames.
      if (wait > 440 && !stalled) {
        stalled = true;
        slowFrames++;
      }
      if (!wait) {
        if (!stalled) slowFrames = 0;
        stalled = false;
      }
      if (!test && (wait > 2200 || slowFrames >= 3)) {
        slowFrames = 0;
        renderer.destroy();
        fallback();
        installInput();
        resize();
      } else if (wait) return;
      if (sliding !== null) {
        const amount = Math.min(1, (elapsed - sliding) / 0.69);
        card.slide(amount);
        if (amount === 1) {
          sliding = null;
          if (!stage) {
            const line = caught();
            linePose = { line: officeLine(line) };
            entered = elapsed;
            duration = line.split(" ").length / 2.8;
            change("speaker", true);
          }
        }
      }
      // Decoding may finish between canvas creation and the first visible frame.
      if (textures[0] !== pictures.justin && pictures.justin.naturalWidth) {
        textures[0] = pictures.justin;
        renderer.upload[0](textures[0]);
      }
      let beat = elapsed - entered;
      justin.animate(elapsed, beat, stage, cheeky, duration - beat, linePose);
      matt.animate(elapsed, beat, stage, cheeky, duration - beat, linePose);
      camera = position();
      renderer.render(camera);
    }
    function frame(now) {
      if (!playing) return;
      if (last && now - last < 15) {
        ticket = requestAnimationFrame(frame);
        return;
      }
      const dt = last ? Math.min((now - last) * 0.001, 0.1) : 0;
      elapsed += dt;
      last = now;
      if (!document.hidden) {
        if (!test && Look.cfg.autoScale && dt > 0) {
          samples++;
          spent += dt;
          if (samples === 12) {
            let newScale =
              spent > 0.53
                ? Math.max(0.51, scale * 0.73)
                : spent < 0.256
                  ? Math.min(1, scale + 0.09)
                  : scale;
            if (scale !== newScale) {
              scale = newScale;
              resize();
            }
            samples = spent = 0;
          }
        }
        render();
      }
      ticket = requestAnimationFrame(frame);
    }
    function change(view, instant = false) {
      cut = elapsed;
      transition = 0.49;
      from =
        instant ||
        test ||
        !Look.cfg.cinema ||
        view === "file" ||
        mode === "file"
          ? null
          : camera;
      mode = view;
      zoom = 1;
      const file = mode === "file";
      $("hideCard").hidden = !file || stage > 0 || cardHidden;
      $("fileView").textContent = file ? "Put back" : "Report";
      $("fileView").setAttribute("aria-pressed", file);
      $("roomView").textContent =
        mode === "room" || mode === "orbit" ? "Speaker" : "Wide";
      $("roomView").setAttribute(
        "aria-pressed",
        mode === "room" || mode === "orbit",
      );
      set.dataset.view = view;
      resize();
      $("officeHint").textContent = file
        ? "Tap the file to put it back"
        : "Drag to look around";
      if (!instant) render();
    }
    function page(which, answer, words) {
      stage = which;
      linePose = { line: officeLine(words) };
      cheeky = answer;
      entered = elapsed;
      duration = Math.max(2.25, words.split(" ").length / 2.8);
      resize();
      change("speaker", true);
      // Start at the door-side two shot and move in over Matthew’s shoulder.
      // Any touch, key or choice can interrupt the move immediately.
      if (!which && Look.cfg.cinema && !test) {
        mode = "room";
        from = preset();
        mode = "speaker";
        transition = 2.3;
      }
    }
    function rotate(dx, dy) {
      if (mode !== "orbit") {
        let eye = (camera || preset()).eye;
        angle = Math.atan2(eye[0], eye[2]);
        radius = Math.min(2.02, Math.max(1.64, Math.hypot(eye[0], eye[2])));
        height = mode === "file" ? 1.87 : Math.max(1.33, eye[1]);
        change("orbit", true);
      }
      angle -= dx;
      height = clamp(height + dy, 0.97, 2.49);
      render();
    }
    function hideCard() {
      if (stage || cardHidden || mode !== "file") return;
      sliding = elapsed;
      cardHidden = true;
      $("hideCard").hidden = true;
    }
    function key(k) {
      if (k === "q" || k === "arrowleft") rotate(-0.24, 0);
      else if (k === "r" || k === "arrowright") rotate(0.24, 0);
      else if (k === "arrowup") rotate(0, 0.12);
      else if (k === "arrowdown") rotate(0, -0.12);
      else if (k === "h" && mode === "file") hideCard();
      else if (k === "v") $("roomView").click();
      else if (k === "f") $("fileView").click();
      else if (k === "escape" || k === "0") change("speaker");
      else return false;
      return true;
    }
    const span = () => {
      let [a, b] = pointers.values();
      return Math.hypot(a.x - b.x, a.y - b.y);
    };
    function adjust(factor) {
      zoom = clamp(zoom * factor, 0.78, 1.23);
      from = null;
      render();
    }
    function installInput() {
      on(cv, "pointerdown", (e) => {
        cv.setPointerCapture(e.pointerId);
        pointers.set(e.pointerId, { x: e.clientX, y: e.clientY, travel: 0 });
        if (pointers.size > 1) for (let p of pointers.values()) p.travel = 20;
      });
      on(cv, "pointermove", (e) => {
        let pt = pointers.get(e.pointerId);
        if (!pt) return;
        const pinch = pointers.size === 2 ? span() : 0,
          dx = e.clientX - pt.x,
          dy = e.clientY - pt.y;
        pt.x = e.clientX;
        pt.y = e.clientY;
        pt.travel += Math.abs(dx) + Math.abs(dy);
        if (pinch && mode !== "file") adjust(pinch / Math.max(1, span()));
        else if (pt.travel > 4 && mode !== "file")
          rotate((dx * 5.3) / width, (dy * 1.85) / heightPx);
      });
      on(cv, "pointerup", (e) => {
        const p = pointers.get(e.pointerId);
        pointers.delete(e.pointerId);
        if (!p || p.travel > 5) return;
        let r = cv.getBoundingClientRect(),
          u = (e.clientX - r.left) / width,
          v = (e.clientY - r.top) / heightPx;
        function projected(x, y, z) {
          let m = (camera || position()).matrix,
            d = m[3] * x + m[7] * y + m[11] * z + m[15];
          return [
            0.5 + (0.5 * (m[0] * x + m[4] * y + m[8] * z + m[12])) / d,
            0.5 - (0.5 * (m[1] * x + m[5] * y + m[9] * z + m[13])) / d,
          ];
        }
        const distance = (x, y, z) => {
          let [a, b] = projected(x, y, z);
          return Math.hypot((a - u) * aspect, b - v);
        };
        if (mode === "file") {
          if (!stage && !cardHidden && distance(-0.178, 0.7668, -0.079) < 0.11)
            hideCard();
          else change("speaker");
          return;
        }
        if (
          distance(0, 0.77, 0.025) < 0.21 ||
          distance(-0.19, 0.77, -0.1) < 0.12
        )
          change("file");
        else if (distance(0, 1.2, -0.69) < 0.28) change("justin");
        else if (distance(0, 1.2, 0.69) < 0.28) change("matt");
        else change(mode === "speaker" ? "room" : "speaker");
      });
      for (let e of ["pointercancel", "lostpointercapture"])
        on(cv, e, (ev) => pointers.delete(ev.pointerId));
      on(cv, "wheel", (e) => {
        e.preventDefault();
        if (mode !== "file") adjust(Math.exp(e.deltaY * 0.0009));
      });
    }
    on(window, "resize", resize);
    on(window, "orientationchange", resize);
    const observer = new ResizeObserver(() => {
      resize();
      render();
    });
    observer.observe(meeting);
    observer.observe(set);
    on($("hideCard"), "click", hideCard);
    on($("roomView"), "click", () =>
      change(mode === "room" || mode === "orbit" ? "speaker" : "room"),
    );
    on($("fileView"), "click", () =>
      change(mode === "file" ? "speaker" : "file"),
    );
    if (renderer && cv.dataset.backend === "webgl")
      on(cv, "webglcontextlost", (e) => {
        e.preventDefault();
        if (!playing || cv.dataset.backend !== "webgl") return;
        fallback();
        installInput();
        resize();
        render();
      });
    installInput();
    for (let [name, img] of Object.entries(pictures)) {
      if (!img.naturalWidth)
        on(img, "load", () => {
          let i = name === "justin" ? 0 : name === "relief" ? 5 : 4;
          if (i === 0 && textures[0] === img) return;
          textures[i] = i !== 4 ? img : officePrints(match, pictures);
          renderer.upload[i](textures[i]);
          render();
        });
    }
    function dispose() {
      playing = false;
      listeners.abort();
      observer.disconnect();
      cancelAnimationFrame(ticket);
      renderer.destroy();
      cv.remove();
      delete set.dataset.view;
      // Release dialogue closures and their references to the room on replay.
      for (const id of ["sorry", "excuse", "officeNext"]) $(id).onclick = null;
    }
    session = {
      page,
      dispose,
      key,
      freeze(t, which) {
        elapsed = t;
        entered = 0;
        frozen = false;
        if (which === "room" || which === "file") change(which, true);
        else if (Number.isFinite(+which)) {
          angle = (Number(which) * Math.PI) / 180;
          change("orbit", true);
        }
        resize();
        frozen = true;
        render();
        frozen = false;
      },
    };
    resize();
    ticket = requestAnimationFrame(frame);
    return session;
  }
  return {
    preload,
    begin,
    stop,
    key: (k) => session?.key(k),
    freeze: (t, angle) => session?.freeze(t, angle),
  };
})();
