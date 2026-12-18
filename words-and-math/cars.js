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
    { body: "#b45309", accent: "#fde68a", cabin: "#451a03" },
    { body: "#be123c", accent: "#fecdd3", cabin: "#4c0519" },
    { body: "#0369a1", accent: "#bae6fd", cabin: "#0c4a6e" },
    { body: "#4d7c0f", accent: "#d9f99d", cabin: "#1a2e05" },
    { body: "#6d28d9", accent: "#ddd6fe", cabin: "#2e1065" },
    { body: "#c2410c", accent: "#ffedd5", cabin: "#7c2d12" },
  ];

  const STYLES = ["coupe", "muscle", "hotrod", "truck", "racer", "wagon"];
  const NAMES = [
    "Ruby Rocket", "Blue Bolt", "Mint Missile", "Sun Zip", "Violet Vroom",
    "Night Nitro", "Pearl Punch", "Teal Thunder", "Berry Blaze", "Lime Lightning",
    "Orange Orbit", "Sky Streak", "Cherry Charger", "Gold Glider", "Forest Flash",
    "Coral Cruiser", "Ink Interceptor", "Candy Comet", "Jade Jet", "Amber Arrow",
    "Crimson Comet", "Aqua Ace", "Storm Sprinter", "Neon Nomad", "Copper Cruiser",
    "Silver Surge", "Maple Mach", "Turbo Tulip", "Pixel Piper", "Zap Zeppelin",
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

  // Later levels unlock newer cars — each tier is strictly better (Quartet style)
  function carTier(car) {
    const n = Number(car && car.index);
    return Number.isFinite(n) && n > 0 ? Math.floor(n) : 1;
  }

  function carQuartet(car) {
    const tier = carTier(car);
    // Tiny flavor wobble that never breaks "newer > older" on any stat
    const wobble = hash(String(car && car.id ? car.id : tier)) % 3;
    const vmax = 120 + (tier - 1) * 3 + wobble; // +3/tier, wobble 0–2
    const hp = 95 + (tier - 1) * 9 + wobble; // PS / horsepower
    const weight = 1380 - (tier - 1) * 7 - wobble; // kg — lighter is better
    const price = 15000 + (tier - 1) * 2800 + wobble * 150; // €
    return {
      tier: tier,
      vmax: vmax,
      hp: hp,
      weight: weight,
      price: price,
    };
  }

  function carVmax(car) {
    return carQuartet(car).vmax;
  }

  function formatPrice(n) {
    try {
      return Number(n).toLocaleString("de-DE") + " €";
    } catch (e) {
      return String(n) + " €";
    }
  }

  function carRaceSpeeds(car) {
    const q = carQuartet(car);
    // Newer cars feel clearly faster; still under 2 min for a full lap
    const mul = 0.9 + (q.tier - 1) * 0.0085;
    return {
      tier: q.tier,
      vmax: q.vmax,
      hp: q.hp,
      weight: q.weight,
      price: q.price,
      base: 10 * mul,
      boost: 15.5 * mul,
    };
  }

  function attachQuartet(car) {
    if (!car) return car;
    const q = carQuartet(car);
    car.vmax = q.vmax;
    car.hp = q.hp;
    car.weight = q.weight;
    car.price = q.price;
    return car;
  }

  function carForLevel(mode, level, index) {
    // Index-based looks so consecutive unlocks never share paint/style/name
    // (hash collisions previously made e.g. M2 and M3 look identical).
    const tag = mode === "math" ? "M" : "L";
    // Letters path offset so M-cars and L-cars of the same number still differ
    const lookIndex = mode === "letters" ? index + 7 : index;
    const paint = PAINTS[lookIndex % PAINTS.length];
    const style = STYLES[lookIndex % STYLES.length];
    const baseName = NAMES[lookIndex % NAMES.length];
    const car = {
      id: mode + "-" + level.id,
      levelId: level.id,
      mode: mode,
      index: index + 1,
      name: baseName + " " + tag + (index + 1),
      body: paint.body,
      accent: paint.accent,
      cabin: paint.cabin,
      style: style,
    };
    return attachQuartet(car);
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

  const STICKERS = [
    { id: "flame", label: "Flame", glyph: "🔥" },
    { id: "star", label: "Star", glyph: "★" },
    { id: "bolt", label: "Bolt", glyph: "⚡" },
    { id: "stripe", label: "Stripe", glyph: "▬" },
    { id: "checker", label: "Checker", glyph: "🏁" },
    { id: "heart", label: "Heart", glyph: "❤" },
  ];

  function applyLook(car, look) {
    if (!car) return null;
    const out = Object.assign({}, car);
    if (look && look.body) out.body = look.body;
    if (look && look.accent) out.accent = look.accent;
    if (look && look.cabin) out.cabin = look.cabin;
    out.sticker = look && look.sticker ? look.sticker : "";
    return attachQuartet(out);
  }

  function stickerGlyph(id) {
    const s = STICKERS.find(function (x) { return x.id === id; });
    return s ? s.glyph : "";
  }

  function carMarkup(car, opts) {
    opts = opts || {};
    const size = opts.size || "md";
    const w = size === "lg" ? 220 : size === "sm" ? 92 : 140;
    const h = Math.round(w * 0.48);
    const sticker = car.sticker ? stickerGlyph(car.sticker) : "";
    const style = car.style || "coupe";
    const spoiler = style === "racer" || style === "muscle" || style === "hotrod";
    const tall = style === "truck" || style === "wagon";
    // Distinct silhouettes per style so neighbors never look like clones in the case
    const bodyPath = tall
      ? "M20 48 C22 30 36 24 52 24 L70 24 C86 24 104 26 118 30 L140 36 C148 38 150 44 150 50 L150 56 C150 60 146 62 140 62 L28 62 C20 62 18 56 20 48 Z"
      : style === "hotrod"
        ? "M18 50 C22 40 30 34 44 32 L58 22 C68 16 96 16 110 24 L132 34 C146 38 150 44 148 52 L146 58 C146 62 140 64 132 64 L28 64 C20 64 16 58 18 50 Z"
        : "M22 46 C24 34 34 28 48 26 L62 18 C70 14 92 14 104 20 L124 28 C140 32 146 38 146 46 L146 52 C146 56 142 58 136 58 L28 58 C22 58 20 54 22 46 Z";
    const cabinPath = tall
      ? "M58 26 C70 24 96 24 112 30 L120 38 L56 38 Z"
      : "M64 20 C72 16 90 16 100 22 L112 30 L58 30 Z";
    // Always paint a visible SVG first — GL thumbs are async and often blank on iPhone
    const svg =
      '<svg class="diecast size-' + size + '" viewBox="0 0 160 76" width="' + w + '" height="' + h + '" aria-hidden="true">' +
      '<ellipse cx="80" cy="68" rx="58" ry="5" fill="rgba(40,24,8,0.22)"/>' +
      (spoiler
        ? '<path d="M18 30 L8 18 L22 22 Z" fill="' + car.accent + '"/>'
        : "") +
      '<path d="' + bodyPath + '" fill="' + car.body + '"/>' +
      '<path d="' + cabinPath + '" fill="' + car.cabin + '"/>' +
      '<path d="M68 22 C74 19 88 19 96 23 L104 29 L64 29 Z" fill="#dbeafe" opacity="0.9"/>' +
      '<rect x="70" y="' + (tall ? 40 : 34) + '" width="28" height="6" rx="2" fill="' + car.accent + '"/>' +
      '<circle cx="142" cy="42" r="3" fill="#fde68a"/>' +
      '<circle cx="26" cy="44" r="2.5" fill="#fb7185"/>' +
      '<circle cx="48" cy="58" r="11" fill="#1f2937"/>' +
      '<circle cx="48" cy="58" r="5" fill="#d1d5db"/>' +
      '<circle cx="118" cy="58" r="11" fill="#1f2937"/>' +
      '<circle cx="118" cy="58" r="5" fill="#d1d5db"/>' +
      (sticker
        ? '<text x="84" y="46" text-anchor="middle" font-size="12">' + sticker + "</text>"
        : "") +
      "</svg>";
    if (!(global.WMCarGL && WMCarGL.available()) || opts.svgOnly) return svg;
    return (
      '<span class="diecast-wrap size-' + size + '">' +
      svg +
      '<img class="diecast-photo size-' + size + '" alt="" hidden data-id="' + (car.id || "") +
        '" data-body="' + car.body + '" data-accent="' + (car.accent || "") +
        '" data-style="' + (car.style || "coupe") + '" data-index="' + (car.index || 0) +
        '" data-sticker="' + (car.sticker || "") + '"/>' +
      "</span>"
    );
  }

  function createViewer(root) {
    if (global.WMCarGL && WMCarGL.available()) return WMCarGL.createViewer(root);
    let yaw = 0.7;
    let pitch = 0.35;
    let dist = 4.2;
    let dragging = false;
    let lastX = 0;
    let lastY = 0;
    let pinch0 = 0;
    let dist0 = 4.2;
    let raf = 0;
    let auto = true;
    let car = null;
    let canvas = null;
    let ctx = null;

    function resize() {
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(280, Math.floor(rect.width * dpr));
      canvas.height = Math.max(200, Math.floor(rect.height * dpr));
    }

    function project(x, y, z) {
      const cy = Math.cos(yaw);
      const sy = Math.sin(yaw);
      const cp = Math.cos(pitch);
      const sp = Math.sin(pitch);
      let x1 = x * cy - z * sy;
      let z1 = x * sy + z * cy;
      let y1 = y * cp - z1 * sp;
      let z2 = y * sp + z1 * cp;
      const f = 280 / (dist + z2);
      return {
        x: canvas.width / 2 + x1 * f,
        y: canvas.height * 0.58 - y1 * f,
        z: z2,
        s: f,
      };
    }

    function shade(hex, amt) {
      const n = parseInt(String(hex).replace("#", ""), 16);
      if (!isFinite(n)) return hex;
      const r = Math.max(0, Math.min(255, (n >> 16) + amt));
      const g = Math.max(0, Math.min(255, ((n >> 8) & 255) + amt));
      const b = Math.max(0, Math.min(255, (n & 255) + amt));
      return "rgb(" + r + "," + g + "," + b + ")";
    }

    function draw() {
      if (!ctx || !car) return;
      const w = canvas.width;
      const h = canvas.height;
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, "#9fd4f2");
      g.addColorStop(0.55, "#e7f6ff");
      g.addColorStop(1, "#f6e7c8");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);

      ctx.fillStyle = "rgba(40, 28, 12, 0.2)";
      ctx.beginPath();
      ctx.ellipse(w / 2, h * 0.8, w * 0.3, h * 0.055, 0, 0, Math.PI * 2);
      ctx.fill();

      const body = car.body;
      const accent = car.accent;
      const cabin = car.cabin;
      const items = [];

      function addFace(pts, fill) {
        let z = 0;
        pts.forEach(function (p) {
          z += project(p[0], p[1], p[2]).z;
        });
        items.push({ z: z / pts.length, pts: pts, fill: fill });
      }

      function box(x0, x1, y0, y1, z0, z1, fill) {
        addFace([[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]], shade(fill, -18));
        addFace([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], fill);
        addFace([[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], shade(fill, -28));
        addFace([[x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0]], shade(fill, 12));
        addFace([[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], shade(fill, 22));
        addFace([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], shade(fill, -40));
      }

      // chassis + body
      box(-1.45, 1.45, 0.16, 0.34, -0.62, 0.62, shade(body, -25));
      box(-1.35, 1.5, 0.32, 0.62, -0.58, 0.58, body);
      // hood and trunk
      box(0.55, 1.48, 0.58, 0.7, -0.52, 0.52, shade(body, 8));
      box(-1.35, -0.35, 0.58, 0.72, -0.52, 0.52, shade(body, 4));
      // cabin
      box(-0.28, 0.52, 0.68, 1.08, -0.46, 0.46, cabin);
      addFace([[-0.18, 0.78, 0.47], [0.42, 0.78, 0.47], [0.34, 1.02, 0.47], [-0.12, 1.02, 0.47]], "#dbeafe");
      addFace([[-0.18, 0.78, -0.47], [0.42, 0.78, -0.47], [0.34, 1.02, -0.47], [-0.12, 1.02, -0.47]], "#bfdbfe");
      addFace([[0.53, 0.78, -0.4], [0.53, 0.78, 0.4], [0.4, 1.02, 0.36], [0.4, 1.02, -0.36]], "#e0f2fe");
      // stripe
      addFace([[-1.1, 0.63, -0.08], [1.2, 0.63, -0.08], [1.2, 0.63, 0.08], [-1.1, 0.63, 0.08]], accent);
      // spoiler
      if (car.style === "racer" || car.style === "muscle") {
        box(-1.42, -1.22, 0.72, 0.82, -0.5, 0.5, accent);
      }
      // lights
      addFace([[1.5, 0.4, 0.28], [1.5, 0.4, 0.48], [1.5, 0.52, 0.48], [1.5, 0.52, 0.28]], "#fde68a");
      addFace([[1.5, 0.4, -0.48], [1.5, 0.4, -0.28], [1.5, 0.52, -0.28], [1.5, 0.52, -0.48]], "#fde68a");
      addFace([[-1.36, 0.4, 0.28], [-1.36, 0.4, 0.48], [-1.36, 0.52, 0.48], [-1.36, 0.52, 0.28]], "#fb7185");
      addFace([[-1.36, 0.4, -0.48], [-1.36, 0.4, -0.28], [-1.36, 0.52, -0.28], [-1.36, 0.52, -0.48]], "#fb7185");

      [[-0.85, 0.62], [0.95, 0.62], [-0.85, -0.62], [0.95, -0.62]].forEach(function (wh) {
        const c = project(wh[0], 0.28, wh[1]);
        items.push({ z: c.z, wheel: c });
      });

      if (car.sticker) {
        const p = project(0.1, 0.5, 0.6);
        items.push({ z: p.z + 0.01, sticker: p });
      }

      items.sort(function (a, b) { return b.z - a.z; });
      items.forEach(function (it) {
        if (it.wheel) {
          const r = Math.max(7, 0.26 * it.wheel.s);
          ctx.beginPath();
          ctx.ellipse(it.wheel.x, it.wheel.y, r * 0.72, r, 0, 0, Math.PI * 2);
          ctx.fillStyle = "#111827";
          ctx.fill();
          ctx.beginPath();
          ctx.ellipse(it.wheel.x, it.wheel.y, r * 0.32, r * 0.42, 0, 0, Math.PI * 2);
          ctx.fillStyle = "#e5e7eb";
          ctx.fill();
          return;
        }
        if (it.sticker) {
          ctx.font = Math.round(26 * (canvas.width / 420)) + "px sans-serif";
          ctx.textAlign = "center";
          ctx.fillText(stickerGlyph(car.sticker), it.sticker.x, it.sticker.y);
          ctx.textAlign = "left";
          return;
        }
        ctx.beginPath();
        it.pts.forEach(function (p, i) {
          const q = project(p[0], p[1], p[2]);
          if (i === 0) ctx.moveTo(q.x, q.y);
          else ctx.lineTo(q.x, q.y);
        });
        ctx.closePath();
        ctx.fillStyle = it.fill;
        ctx.fill();
        ctx.strokeStyle = "rgba(0,0,0,0.16)";
        ctx.stroke();
      });
    }

    function tick() {
      if (auto && !dragging) yaw += 0.012;
      draw();
      raf = requestAnimationFrame(tick);
    }

    function pinchDist(e) {
      const a = e.touches[0];
      const b = e.touches[1];
      const dx = a.clientX - b.clientX;
      const dy = a.clientY - b.clientY;
      return Math.sqrt(dx * dx + dy * dy);
    }

    function onDown(e) {
      auto = false;
      if (e.touches && e.touches.length === 2) {
        pinch0 = pinchDist(e);
        dist0 = dist;
        dragging = false;
        return;
      }
      dragging = true;
      const pt = e.touches ? e.touches[0] : e;
      lastX = pt.clientX;
      lastY = pt.clientY;
    }
    function onMove(e) {
      if (e.touches && e.touches.length === 2 && pinch0) {
        const d = pinchDist(e);
        dist = Math.max(2.4, Math.min(7.5, dist0 * (pinch0 / d)));
        e.preventDefault();
        return;
      }
      if (!dragging) return;
      const pt = e.touches ? e.touches[0] : e;
      yaw += (pt.clientX - lastX) * 0.01;
      pitch = Math.max(-0.85, Math.min(1.25, pitch + (pt.clientY - lastY) * 0.008));
      lastX = pt.clientX;
      lastY = pt.clientY;
      e.preventDefault();
    }
    function onUp() {
      dragging = false;
      pinch0 = 0;
    }
    function onWheel(e) {
      auto = false;
      dist = Math.max(2.4, Math.min(7.5, dist + e.deltaY * 0.004));
      e.preventDefault();
    }

    return {
      show: function (next) {
        car = next;
        root.innerHTML =
          '<div class="car3d-world"><canvas class="car3d-canvas" aria-label="3D car"></canvas></div>' +
          '<p class="car3d-hint">Spin · pinch · zoom</p>';
        canvas = root.querySelector("canvas");
        ctx = canvas.getContext("2d");
        yaw = 0.7;
        pitch = 0.35;
        dist = 4.2;
        auto = true;
        resize();
        canvas.addEventListener("mousedown", onDown);
        canvas.addEventListener("touchstart", onDown, { passive: true });
        canvas.addEventListener("wheel", onWheel, { passive: false });
        window.addEventListener("mousemove", onMove);
        window.addEventListener("touchmove", onMove, { passive: false });
        window.addEventListener("mouseup", onUp);
        window.addEventListener("touchend", onUp);
        window.addEventListener("resize", resize);
        if (!raf) tick();
      },
      stop: function () {
        if (raf) cancelAnimationFrame(raf);
        raf = 0;
        window.removeEventListener("mousemove", onMove);
        window.removeEventListener("touchmove", onMove);
        window.removeEventListener("mouseup", onUp);
        window.removeEventListener("touchend", onUp);
        window.removeEventListener("resize", resize);
      },
    };
  }

  function startRace(canvas, car, onDone) {
    if (global.WMCarGL && WMCarGL.available()) return WMCarGL.startRace(canvas, car, onDone);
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

    const speeds = carRaceSpeeds(car);
    const playerBase = 0.48 + (speeds.tier - 1) * 0.004;
    const player = { x: 0, speed: playerBase, dist: 0, boost: 0 };
    const rivals = [
      { x: -0.45, speed: playerBase * 0.88, dist: 0, color: "#f97316" },
      { x: 0.45, speed: playerBase * 0.94, dist: 0, color: "#38bdf8" },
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
        player.speed = playerBase + boost + Math.abs(player.x) * -0.04;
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
    carForLevel: carForLevel,
    carById: carById,
    carMarkup: carMarkup,
    carVmax: carVmax,
    carQuartet: carQuartet,
    formatPrice: formatPrice,
    carRaceSpeeds: carRaceSpeeds,
    createViewer: createViewer,
    startRace: startRace,
    paintThumbs: function (container) {
      if (global.WMCarGL && WMCarGL.paintThumbs) WMCarGL.paintThumbs(container);
    },
    applyLook: applyLook,
    STICKERS: STICKERS,
    PAINTS: PAINTS,
    NITRO_FOR_RACE: 10,
  };
})(window);
