/* Toy race cars + 3D viewer + mini race for Words & Math */
(function (global) {
  "use strict";

  const PAINTS = [
    { body: "#e23b2f", accent: "#ffd54a", cabin: "#2b2118" },
    { body: "#1f6feb", accent: "#7ee0ff", cabin: "#122033" },
    { body: "#2bb673", accent: "#d8ffe8", cabin: "#123024" },
    { body: "#f0a202", accent: "#fff3c4", cabin: "#3a2a08" },
    { body: "#7b3fe4", accent: "#f0d4ff", cabin: "#241433" },
    { body: "#111827", accent: "#f59e0b", cabin: "#0b1220" },
    { body: "#f4f7fb", accent: "#ef4444", cabin: "#334155" },
    { body: "#0ea5a4", accent: "#fde68a", cabin: "#134e4a" },
    { body: "#fb7185", accent: "#ffe4e6", cabin: "#4c0519" },
    { body: "#84cc16", accent: "#ecfccb", cabin: "#1a2e05" },
    { body: "#f97316", accent: "#ffedd5", cabin: "#431407" },
    { body: "#38bdf8", accent: "#e0f2fe", cabin: "#0c4a6e" },
  ];

  const STYLES = ["coupe", "muscle", "hotrod", "truck", "racer", "wagon"];
  const NAMES = [
    "Ruby Rocket", "Blue Bolt", "Mint Missile", "Sun Zip", "Violet Vroom",
    "Night Nitro", "Pearl Punch", "Teal Thunder", "Berry Blaze", "Lime Lightning",
    "Orange Orbit", "Sky Streak", "Cherry Charger", "Gold Glider", "Forest Flash",
    "Coral Cruiser", "Ink Interceptor", "Candy Comet", "Jade Jet", "Amber Arrow",
  ];

  function hash(str) {
    let h = 2166136261;
    const s = String(str);
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function carForLevel(mode, level, index) {
    const h = hash(mode + ":" + level.id + ":" + index);
    const paint = PAINTS[h % PAINTS.length];
    const style = STYLES[h % STYLES.length];
    const base = NAMES[h % NAMES.length];
    const tag = mode === "math" ? "M" : "L";
    return {
      id: mode + "-" + level.id,
      levelId: level.id,
      mode: mode,
      index: index + 1,
      name: base + " " + tag + (index + 1),
      body: paint.body,
      accent: paint.accent,
      cabin: paint.cabin,
      style: style,
    };
  }

  function carById(id, mathLevels, letterLevels) {
    if (!id) return null;
    const mode = id.indexOf("math-") === 0 ? "math" : id.indexOf("letters-") === 0 ? "letters" : null;
    if (!mode) return null;
    const list = mode === "math" ? mathLevels : letterLevels;
    const levelId = id.slice(mode.length + 1);
    const index = list.findIndex(function (l) { return l.id === levelId; });
    if (index < 0) return null;
    return carForLevel(mode, list[index], index);
  }

  function carMarkup(car, opts) {
    opts = opts || {};
    const size = opts.size || "md";
    if (size === "lg") {
      return (
        '<div class="toy3d style-' + car.style + '" style="--body:' + car.body +
        ";--accent:" + car.accent + ";--cabin:" + car.cabin + '" aria-hidden="true">' +
        '<div class="toy3d-shadow"></div>' +
        '<div class="toy3d-body">' +
        '<div class="face front"></div>' +
        '<div class="face back"></div>' +
        '<div class="face left"></div>' +
        '<div class="face right"></div>' +
        '<div class="face top"></div>' +
        '<div class="face bottom"></div>' +
        '<div class="toy3d-cabin">' +
        '<div class="face front"></div><div class="face back"></div>' +
        '<div class="face left"></div><div class="face right"></div>' +
        '<div class="face top"></div>' +
        "</div>" +
        '<div class="toy3d-stripe"></div>' +
        '<div class="toy3d-wheel w1"></div><div class="toy3d-wheel w2"></div>' +
        '<div class="toy3d-wheel w3"></div><div class="toy3d-wheel w4"></div>' +
        "</div></div>"
      );
    }
    return (
      '<div class="toy-car size-' + size + " style-" + car.style + '" style="--body:' + car.body +
      ";--accent:" + car.accent + ";--cabin:" + car.cabin + '" aria-hidden="true">' +
      '<div class="toy-shadow"></div>' +
      '<div class="toy-body">' +
      '<div class="toy-cabin"></div>' +
      '<div class="toy-stripe"></div>' +
      '<div class="toy-light front"></div>' +
      '<div class="toy-light rear"></div>' +
      '<div class="toy-spoiler"></div>' +
      '<div class="toy-wheel fl"></div>' +
      '<div class="toy-wheel fr"></div>' +
      '<div class="toy-wheel rl"></div>' +
      '<div class="toy-wheel rr"></div>' +
      "</div></div>"
    );
  }

  function createViewer(root) {
    let yaw = -28;
    let pitch = 12;
    let dragging = false;
    let lastX = 0;
    let lastY = 0;
    let raf = 0;
    let auto = true;

    function apply() {
      const stage = root.querySelector(".car3d-stage");
      if (!stage) return;
      stage.style.transform = "rotateX(" + pitch + "deg) rotateY(" + yaw + "deg)";
    }

    function tick() {
      if (auto && !dragging) {
        yaw += 0.45;
        apply();
      }
      raf = requestAnimationFrame(tick);
    }

    function onDown(e) {
      dragging = true;
      auto = false;
      const pt = e.touches ? e.touches[0] : e;
      lastX = pt.clientX;
      lastY = pt.clientY;
    }
    function onMove(e) {
      if (!dragging) return;
      const pt = e.touches ? e.touches[0] : e;
      yaw += (pt.clientX - lastX) * 0.45;
      pitch = Math.max(-20, Math.min(35, pitch - (pt.clientY - lastY) * 0.3));
      lastX = pt.clientX;
      lastY = pt.clientY;
      apply();
      e.preventDefault();
    }
    function onUp() {
      dragging = false;
    }

    root.addEventListener("mousedown", onDown);
    root.addEventListener("touchstart", onDown, { passive: true });
    window.addEventListener("mousemove", onMove);
    window.addEventListener("touchmove", onMove, { passive: false });
    window.addEventListener("mouseup", onUp);
    window.addEventListener("touchend", onUp);

    return {
      show: function (car) {
        root.innerHTML =
          '<div class="car3d-world">' +
          '<div class="car3d-stage">' +
          carMarkup(car, { size: "lg" }) +
          "</div></div>" +
          '<p class="car3d-hint">Drag to spin · ' + car.name + "</p>";
        yaw = -28;
        pitch = 12;
        auto = true;
        apply();
        if (!raf) tick();
      },
      stop: function () {
        if (raf) cancelAnimationFrame(raf);
        raf = 0;
      },
    };
  }

  function startRace(canvas, car, onDone) {
    const ctx = canvas.getContext("2d");
    let running = true;
    let raf = 0;
    const W = function () { return canvas.width; };
    const H = function () { return canvas.height; };

    function resize() {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(320, Math.floor(rect.width * dpr));
      canvas.height = Math.max(240, Math.floor(rect.height * dpr));
    }
    resize();

    const player = { x: 0, speed: 0.55, dist: 0, boost: 0 };
    const rivals = [
      { x: -0.45, speed: 0.48, dist: 0, color: "#f97316" },
      { x: 0.45, speed: 0.52, dist: 0, color: "#38bdf8" },
    ];
    let steer = 0;
    const keys = { left: false, right: false, boost: false };
    const finishAt = 42;
    let finished = false;
    let result = null;

    function shade(hex, amt) {
      const n = parseInt(hex.slice(1), 16);
      let r = (n >> 16) + amt;
      let g = ((n >> 8) & 255) + amt;
      let b = (n & 255) + amt;
      r = Math.max(0, Math.min(255, r));
      g = Math.max(0, Math.min(255, g));
      b = Math.max(0, Math.min(255, b));
      return "rgb(" + r + "," + g + "," + b + ")";
    }

    function drawCar3D(x, y, scale, color, accent) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(scale, scale);
      // shadow
      ctx.fillStyle = "rgba(0,0,0,0.28)";
      ctx.beginPath();
      ctx.ellipse(0, 18, 42, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      // body
      ctx.fillStyle = shade(color, -30);
      roundRect(-38, -6, 76, 22, 8);
      ctx.fill();
      ctx.fillStyle = color;
      roundRect(-36, -14, 72, 24, 10);
      ctx.fill();
      // cabin
      ctx.fillStyle = shade(color, 25);
      roundRect(-16, -28, 34, 18, 6);
      ctx.fill();
      ctx.fillStyle = "rgba(180,220,255,0.75)";
      roundRect(-12, -24, 26, 12, 4);
      ctx.fill();
      // stripe
      ctx.fillStyle = accent || "#fff";
      ctx.fillRect(-4, -12, 8, 20);
      // wheels
      [[-26, 10], [26, 10], [-22, -2], [22, -2]].forEach(function (p) {
        ctx.fillStyle = "#1a1a1a";
        ctx.beginPath();
        ctx.arc(p[0], p[1], 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#cbd5e1";
        ctx.beginPath();
        ctx.arc(p[0], p[1], 3.5, 0, Math.PI * 2);
        ctx.fill();
      });
      // lights
      ctx.fillStyle = "#fde68a";
      ctx.fillRect(-32, -4, 6, 4);
      ctx.fillRect(26, -4, 6, 4);
      ctx.restore();
    }

    function roundRect(x, y, w, h, r) {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r);
      ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r);
      ctx.arcTo(x, y, x + w, y, r);
      ctx.closePath();
    }

    function drawScene() {
      const w = W();
      const h = H();
      // sky
      const sky = ctx.createLinearGradient(0, 0, 0, h * 0.45);
      sky.addColorStop(0, "#7ec8ef");
      sky.addColorStop(1, "#d9f3ff");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      // hills
      ctx.fillStyle = "#8fce7a";
      ctx.beginPath();
      ctx.moveTo(0, h * 0.42);
      ctx.quadraticCurveTo(w * 0.25, h * 0.32, w * 0.5, h * 0.42);
      ctx.quadraticCurveTo(w * 0.75, h * 0.52, w, h * 0.4);
      ctx.lineTo(w, h);
      ctx.lineTo(0, h);
      ctx.fill();

      // pseudo-3D road strips
      const horizon = h * 0.4;
      const roadBottom = h * 0.98;
      for (let i = 0; i < 40; i++) {
        const t0 = i / 40;
        const t1 = (i + 1) / 40;
        const y0 = horizon + (roadBottom - horizon) * t0 * t0;
        const y1 = horizon + (roadBottom - horizon) * t1 * t1;
        const half0 = 18 + t0 * t0 * w * 0.42;
        const half1 = 18 + t1 * t1 * w * 0.42;
        const z = (player.dist * 18 + i) % 2;
        ctx.fillStyle = z < 1 ? "#4b5563" : "#374151";
        ctx.beginPath();
        ctx.moveTo(w / 2 - half0, y0);
        ctx.lineTo(w / 2 + half0, y0);
        ctx.lineTo(w / 2 + half1, y1);
        ctx.lineTo(w / 2 - half1, y1);
        ctx.closePath();
        ctx.fill();
        // grass edges
        ctx.fillStyle = z < 1 ? "#3f9a4a" : "#2f7d3a";
        ctx.fillRect(0, y0, w / 2 - half0, y1 - y0 + 1);
        ctx.fillRect(w / 2 + half0, y0, w, y1 - y0 + 1);
        // center line
        if (z < 1) {
          ctx.fillStyle = "#fbbf24";
          ctx.beginPath();
          ctx.moveTo(w / 2 - 3 * t0, y0);
          ctx.lineTo(w / 2 + 3 * t0, y0);
          ctx.lineTo(w / 2 + 4 * t1, y1);
          ctx.lineTo(w / 2 - 4 * t1, y1);
          ctx.fill();
        }
      }

      // rivals ahead/behind by distance
      rivals.forEach(function (r) {
        const rel = r.dist - player.dist;
        if (rel < -2 || rel > 18) return;
        const depth = Math.max(0.08, 1 - rel / 18);
        const y = horizon + (roadBottom - horizon) * (0.25 + depth * 0.55);
        const scale = 0.25 + depth * 1.1;
        const x = w / 2 + r.x * (40 + depth * w * 0.28);
        drawCar3D(x, y, scale, r.color, "#ffffff");
      });

      // player car (near camera)
      const px = w / 2 + player.x * w * 0.28;
      drawCar3D(px, h * 0.82, 1.35, car.body, car.accent);

      // HUD
      ctx.fillStyle = "rgba(15,23,42,0.55)";
      roundRect(16, 16, 210, 64, 14);
      ctx.fill();
      ctx.fillStyle = "#fff";
      ctx.font = "700 22px Fredoka, sans-serif";
      ctx.fillText(car.name, 28, 42);
      ctx.font = "700 18px Nunito, sans-serif";
      ctx.fillText("Progress " + Math.min(100, Math.floor((player.dist / finishAt) * 100)) + "%", 28, 66);

      if (finished && result) {
        ctx.fillStyle = "rgba(10,18,28,0.55)";
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = "#fff";
        ctx.font = "700 42px Fredoka, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(result.title, w / 2, h / 2 - 10);
        ctx.font = "700 22px Nunito, sans-serif";
        ctx.fillText(result.sub, w / 2, h / 2 + 28);
        ctx.textAlign = "left";
      }
    }

    function step() {
      if (!running) return;
      if (!finished) {
        if (keys.left) steer = -1;
        else if (keys.right) steer = 1;
        else steer *= 0.8;
        player.x = Math.max(-0.85, Math.min(0.85, player.x + steer * 0.035));
        const boost = keys.boost || player.boost > 0 ? 0.22 : 0;
        if (player.boost > 0) player.boost -= 1;
        player.speed = 0.55 + boost + Math.abs(player.x) * -0.04;
        player.dist += player.speed * 0.09;
        rivals.forEach(function (r, i) {
          r.dist += r.speed * (0.085 + Math.sin(player.dist + i) * 0.01);
          r.x += Math.sin(player.dist * 0.7 + i) * 0.004;
          r.x = Math.max(-0.7, Math.min(0.7, r.x));
        });
        if (player.dist >= finishAt) {
          finished = true;
          const place =
            1 +
            rivals.filter(function (r) { return r.dist >= player.dist; }).length;
          result = {
            place: place,
            title: place === 1 ? "You win!" : place === 2 ? "Second place!" : "Nice race!",
            sub: "Tap Done when ready",
          };
          if (onDone) onDone(result);
        }
      }
      drawScene();
      raf = requestAnimationFrame(step);
    }

    function onKey(e, down) {
      if (e.key === "ArrowLeft" || e.key === "a") keys.left = down;
      if (e.key === "ArrowRight" || e.key === "d") keys.right = down;
      if (e.key === " " || e.key === "ArrowUp") keys.boost = down;
    }
    const kd = function (e) { onKey(e, true); };
    const ku = function (e) { onKey(e, false); };
    window.addEventListener("keydown", kd);
    window.addEventListener("keyup", ku);
    window.addEventListener("resize", resize);

    step();

    return {
      setSteer: function (dir) {
        keys.left = dir < 0;
        keys.right = dir > 0;
      },
      pulseBoost: function () {
        player.boost = 28;
      },
      isFinished: function () { return finished; },
      stop: function () {
        running = false;
        if (raf) cancelAnimationFrame(raf);
        window.removeEventListener("keydown", kd);
        window.removeEventListener("keyup", ku);
        window.removeEventListener("resize", resize);
      },
    };
  }

  global.WMCars = {
    PAINTS: PAINTS,
    carForLevel: carForLevel,
    carById: carById,
    carMarkup: carMarkup,
    createViewer: createViewer,
    startRace: startRace,
    NITRO_FOR_RACE: 10,
  };
})(window);
