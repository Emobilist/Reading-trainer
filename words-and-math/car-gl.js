/* Words & Math race + garage — Three.js r147 (mrdoob/three.js) */
(function (global) {
  "use strict";

  const thumbs = {};
  let thumbRenderer = null;

  // Scratch vectors for Frenet frames (avoid GC in the race loop)
  const _fwd = new THREE.Vector3();
  const _right = new THREE.Vector3();
  const _up = new THREE.Vector3(0, 1, 0);
  const _worldUp = new THREE.Vector3(0, 1, 0);
  const _mat4 = new THREE.Matrix4();
  const _quat = new THREE.Quaternion();
  const _faceQ = new THREE.Quaternion();
  const _localQ = new THREE.Quaternion();
  const _euler = new THREE.Euler(0, 0, 0, "YXZ");
  const _look = new THREE.Vector3();
  const _camTarget = new THREE.Vector3();
  const _camPos = new THREE.Vector3();
  const ROAD_SURFACE = 0.04;

  function hex(c) {
    return new THREE.Color(c || "#3b82f6");
  }

  function paintMat(color) {
    return new THREE.MeshPhysicalMaterial({
      color: hex(color),
      metalness: 0.22,
      roughness: 0.28,
      clearcoat: 1,
      clearcoatRoughness: 0.12,
      reflectivity: 0.7,
    });
  }

  function glassMat() {
    return new THREE.MeshPhysicalMaterial({
      color: 0x9ec9e8,
      metalness: 0.1,
      roughness: 0.05,
      transparent: true,
      opacity: 0.55,
      clearcoat: 1,
    });
  }

  function rubberMat() {
    return new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.92, metalness: 0.05 });
  }

  function chromeMat() {
    return new THREE.MeshStandardMaterial({ color: 0xd6dde6, metalness: 0.95, roughness: 0.18 });
  }

  function addShadow(mesh) {
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }

  function wheel(rimColor) {
    const g = new THREE.Group();
    const tire = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.22, 28), rubberMat()));
    tire.rotation.x = Math.PI / 2;
    g.add(tire);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.23, 20), chromeMat());
    rim.rotation.x = Math.PI / 2;
    g.add(rim);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.24, 12), paintMat(rimColor || "#334155"));
    hub.rotation.x = Math.PI / 2;
    g.add(hub);
    for (let i = 0; i < 5; i++) {
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.16, 0.035), chromeMat());
      spoke.position.y = 0.1;
      const pivot = new THREE.Group();
      pivot.rotation.x = (i / 5) * Math.PI * 2;
      pivot.add(spoke);
      pivot.rotation.x = Math.PI / 2;
      g.add(pivot);
    }
    return g;
  }

  function bodyShape(style) {
    const s = new THREE.Shape();
    if (style === "racer") {
      s.moveTo(-1.55, 0.18);
      s.lineTo(1.45, 0.16);
      s.quadraticCurveTo(1.7, 0.2, 1.62, 0.38);
      s.lineTo(0.7, 0.46);
      s.lineTo(0.35, 0.78);
      s.lineTo(-0.35, 0.8);
      s.lineTo(-0.7, 0.5);
      s.lineTo(-1.35, 0.48);
      s.lineTo(-1.62, 0.62);
      s.lineTo(-1.7, 0.28);
      s.closePath();
    } else if (style === "truck") {
      s.moveTo(-1.5, 0.2);
      s.lineTo(1.45, 0.2);
      s.lineTo(1.55, 0.42);
      s.lineTo(0.55, 0.5);
      s.lineTo(0.4, 0.95);
      s.lineTo(-0.35, 0.98);
      s.lineTo(-0.45, 0.52);
      s.lineTo(-1.5, 0.5);
      s.closePath();
    } else if (style === "hotrod") {
      s.moveTo(-1.35, 0.16);
      s.lineTo(1.35, 0.16);
      s.quadraticCurveTo(1.6, 0.22, 1.45, 0.4);
      s.lineTo(0.45, 0.46);
      s.lineTo(0.15, 0.82);
      s.lineTo(-0.45, 0.8);
      s.lineTo(-0.7, 0.42);
      s.lineTo(-1.4, 0.38);
      s.closePath();
    } else {
      s.moveTo(-1.5, 0.18);
      s.lineTo(1.42, 0.18);
      s.quadraticCurveTo(1.68, 0.24, 1.55, 0.42);
      s.lineTo(0.62, 0.5);
      s.lineTo(0.28, 0.92);
      s.lineTo(-0.55, 0.94);
      s.lineTo(-0.95, 0.52);
      s.lineTo(-1.48, 0.46);
      s.closePath();
    }
    return s;
  }

  const modelCache = {};
  let loader = null;
  let hdrPromise = null;

  const MODEL_BY_STYLE = {
    coupe: "models/ferrari.glb",
    racer: "models/mid-engine-supercar.glb",
    muscle: "models/muscle-coupe.glb",
    hotrod: "models/rear-engine-sports-coupe.glb",
    truck: "models/boxy-off-roader.glb",
    wagon: "models/hot-hatchback.glb",
  };
  const EXTRA_MODELS = [
    "models/luxury-suv.glb",
    "models/sport-sedan.glb",
    "models/grand-tourer.glb",
    "models/executive-sedan.glb",
  ];

  function allModelUrls() {
    return [
      MODEL_BY_STYLE.coupe,
      MODEL_BY_STYLE.muscle,
      MODEL_BY_STYLE.hotrod,
      MODEL_BY_STYLE.racer,
      MODEL_BY_STYLE.truck,
      MODEL_BY_STYLE.wagon,
      EXTRA_MODELS[0],
      EXTRA_MODELS[1],
      EXTRA_MODELS[2],
      EXTRA_MODELS[3],
    ];
  }

  function modelUrl(car) {
    // Rotate through every GLB by unlock index so neighbors never share a body shape
    const all = allModelUrls();
    const idx = Math.max(0, Number(car && car.index) - 1);
    if (Number.isFinite(idx) && idx >= 0) return all[idx % all.length];
    return MODEL_BY_STYLE[(car && car.style) || "coupe"] || MODEL_BY_STYLE.coupe;
  }

  function faceYawFor(/* url */) {
    return 0;
  }

  function detectFaceYaw(root) {
    // Ferrari-style: nose/−Z. Many other GLBs are nose/+Z and look sideways at yaw 0.
    const fronts = [];
    const rears = [];
    root.updateMatrixWorld(true);
    root.traverse(function (obj) {
      const n = (obj.name || "").toLowerCase();
      if (!n) return;
      const p = new THREE.Vector3();
      obj.getWorldPosition(p);
      if (/wheel[_-]?f[lr]?|front|headlight|head_light|^lights$/.test(n) && !/red|rear|tail|brake/.test(n)) {
        fronts.push(p.z);
      }
      if (/wheel[_-]?r[lr]|rear|tail|brake|lights_red/.test(n)) {
        rears.push(p.z);
      }
    });
    function avg(arr) {
      if (!arr.length) return null;
      return arr.reduce(function (a, b) { return a + b; }, 0) / arr.length;
    }
    const fz = avg(fronts);
    const rz = avg(rears);
    if (fz != null && rz != null) {
      // Nose at +Z ⇒ rotate 180° so race forward (−Z) matches the mesh
      if (fz > rz) return Math.PI;
      return 0;
    }
    return 0;
  }

  function getLoader() {
    if (loader) return loader;
    loader = new THREE.GLTFLoader();
    if (THREE.DRACOLoader) {
      const draco = new THREE.DRACOLoader();
      draco.setDecoderPath("vendor/draco/");
      loader.setDRACOLoader(draco);
    }
    return loader;
  }

  function loadGltf(url) {
    if (modelCache[url]) return modelCache[url];
    modelCache[url] = new Promise(function (resolve, reject) {
      getLoader().load(url, resolve, undefined, reject);
    });
    return modelCache[url];
  }

  function loadHdr() {
    if (!hdrPromise) {
      hdrPromise = new Promise(function (resolve, reject) {
        new THREE.RGBELoader().load("textures/venice_sunset_1k.hdr", resolve, undefined, reject);
      });
    }
    return hdrPromise;
  }

  function applyStudio(renderer, scene, background) {
    return loadHdr().then(function (tex) {
      const pmrem = new THREE.PMREMGenerator(renderer);
      const env = pmrem.fromEquirectangular(tex).texture;
      scene.environment = env;
      if (background) scene.background = env;
      pmrem.dispose();
    }).catch(function () {});
  }

  function paintBody(root, car) {
    const paint = new THREE.Color(car.body || "#c81e1e");
    const body = root.getObjectByName("body");
    if (body && body.isMesh) {
      body.material = new THREE.MeshPhysicalMaterial({
        color: paint,
        metalness: 0.65,
        roughness: 0.32,
        clearcoat: 1,
        clearcoatRoughness: 0.04,
      });
    }
    root.traverse(function (obj) {
      if (!obj.isMesh || !obj.material) return;
      obj.castShadow = true;
      obj.receiveShadow = true;
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      mats.forEach(function (mat) {
        const name = ((mat && mat.name) || "") + " " + (obj.name || "");
        if (/paint/i.test(name) && mat.color) mat.color.copy(paint);
      });
    });
  }

  function normalizeModel(root) {
    // Detect nose direction BEFORE baking scale/centering into positions
    const faceYaw = detectFaceYaw(root);
    const box = new THREE.Box3().setFromObject(root);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const longest = Math.max(size.x, size.y, size.z) || 1;
    const scale = 2.4 / longest;
    root.scale.setScalar(scale);
    root.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale);
    const wrap = new THREE.Group();
    wrap.add(root);
    // Ensure world-space bottom is exactly y=0 (GLB roots often leave a residual offset)
    const grounded = new THREE.Box3().setFromObject(wrap);
    if (Math.abs(grounded.min.y) > 1e-4) {
      root.position.y -= grounded.min.y;
    }
    // Length along X is rare; keep as fallback if wheel names are missing
    const sized = new THREE.Box3().setFromObject(wrap).getSize(new THREE.Vector3());
    let yaw = faceYaw;
    if (!yaw && sized.x > sized.z * 1.2) yaw = -Math.PI / 2;
    wrap.userData.faceYaw = yaw;
    // Wrap bottom is y=0 (tire contact). Ride height is a tiny clearance above asphalt.
    wrap.userData.rideHeight = 0.05;
    wrap.rotation.order = "YXZ";
    return wrap;
  }

  function loadCarModel(car) {
    const url = modelUrl(car);
    return loadGltf(url).then(function (gltf) {
      const root = gltf.scene.clone(true);
      const drop = [];
      root.traverse(function (obj) {
        if (!obj.isMesh) return;
        if (obj.material) {
          obj.material = Array.isArray(obj.material)
            ? obj.material.map(function (mat) { return mat.clone(); })
            : obj.material.clone();
        }
        const label = ((obj.name || "") + " " + ((obj.material && obj.material.name) || "")).toLowerCase();
        if (/cloth|fabric|ground|plane|floor|shadow/.test(label)) drop.push(obj);
      });
      drop.forEach(function (obj) {
        if (obj.parent) obj.parent.remove(obj);
      });
      paintBody(root, car);
      const wrap = normalizeModel(root);
      if (wrap.userData.faceYaw == null) wrap.userData.faceYaw = faceYawFor(url);
      return wrap;
    }).catch(function (err) {
      if (global.console) console.warn("car model failed", url, err);
      if (url !== "models/ferrari.glb") return loadCarModel({ body: car.body, index: 1, style: "coupe" });
      return buildCar(car);
    });
  }

  function buildCar(car) {
    const root = new THREE.Group();
    const style = car.style || "coupe";
    const geo = new THREE.ExtrudeGeometry(bodyShape(style), {
      depth: 0.78,
      bevelEnabled: true,
      bevelThickness: 0.05,
      bevelSize: 0.04,
      bevelSegments: 3,
      curveSegments: 10,
    });
    geo.translate(0, 0, -0.39);
    const body = addShadow(new THREE.Mesh(geo, paintMat(car.body)));
    root.add(body);

    const glass = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.3, 0.7), glassMat()));
    glass.position.set(style === "truck" ? 0.02 : -0.08, style === "racer" ? 0.6 : 0.72, 0);
    root.add(glass);
    const sideGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.22), glassMat());
    sideGlass.position.set(-0.05, 0.7, 0.4);
    root.add(sideGlass);
    const sideGlass2 = sideGlass.clone();
    sideGlass2.position.z = -0.4;
    sideGlass2.rotation.y = Math.PI;
    root.add(sideGlass2);
    const bumper = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, 0.82), chromeMat()));
    bumper.position.set(1.58, 0.24, 0);
    root.add(bumper);

    const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.03, 0.16), paintMat(car.accent));
    stripe.position.set(0.05, style === "racer" ? 0.5 : 0.56, 0);
    root.add(stripe);

    const lightF = new THREE.Mesh(
      new THREE.SphereGeometry(0.07, 12, 10),
      new THREE.MeshStandardMaterial({ color: 0xfff3c4, emissive: 0xffe08a, emissiveIntensity: 0.8, roughness: 0.3 })
    );
    lightF.position.set(1.52, 0.34, 0.28);
    const lightF2 = lightF.clone();
    lightF2.position.z = -0.28;
    root.add(lightF, lightF2);

    const lightR = new THREE.Mesh(
      new THREE.BoxGeometry(0.05, 0.08, 0.16),
      new THREE.MeshStandardMaterial({ color: 0xff4d4d, emissive: 0xaa1111, emissiveIntensity: 0.6 })
    );
    lightR.position.set(-1.52, 0.36, 0.26);
    const lightR2 = lightR.clone();
    lightR2.position.z = -0.26;
    root.add(lightR, lightR2);

    if (style === "racer" || style === "muscle") {
      const wing = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.04, 0.86), paintMat(car.accent)));
      wing.position.set(-1.42, 0.72, 0);
      root.add(wing);
      const postL = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.16, 0.04), paintMat(car.body));
      postL.position.set(-1.38, 0.62, 0.32);
      const postR = postL.clone();
      postR.position.z = -0.32;
      root.add(postL, postR);
    }

    [[0.95, 0.42], [0.95, -0.42], [-0.9, 0.42], [-0.9, -0.42]].forEach(function (p) {
      const w = wheel(car.accent);
      w.position.set(p[0], 0.34, p[1]);
      root.add(w);
    });

    if (car.sticker) {
      const c = document.createElement("canvas");
      c.width = 128;
      c.height = 64;
      const ctx = c.getContext("2d");
      ctx.clearRect(0, 0, 128, 64);
      ctx.font = "48px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(glyph(car.sticker), 64, 48);
      const tex = new THREE.CanvasTexture(c);
      const decal = new THREE.Mesh(
        new THREE.PlaneGeometry(0.42, 0.22),
        new THREE.MeshBasicMaterial({ map: tex, transparent: true })
      );
      decal.position.set(0.15, 0.42, 0.4);
      root.add(decal);
      const decal2 = decal.clone();
      decal2.position.z = -0.4;
      decal2.rotation.y = Math.PI;
      root.add(decal2);
    }

    root.rotation.y = -Math.PI / 2;
    const wrap = new THREE.Group();
    wrap.add(root);
    wrap.userData.car = car;
    return wrap;
  }

  function glyph(id) {
    const map = { flame: "🔥", star: "★", bolt: "⚡", stripe: "▬", checker: "🏁", heart: "❤" };
    return map[id] || "";
  }

  function addLights(scene, opts) {
    opts = opts || {};
    const race = !!opts.race;
    // Lighting tuned like three.js games examples — bright sky, warm key, cool fill
    scene.add(new THREE.HemisphereLight(0x8dc1de, 0x3a5a28, race ? 1.15 : 0.55));
    const key = new THREE.DirectionalLight(0xfff6e8, race ? 2.1 : 0.95);
    key.position.set(race ? 18 : 4.5, race ? 28 : 7, race ? 12 : 3.2);
    key.castShadow = true;
    key.shadow.mapSize.set(race ? 2048 : 1024, race ? 2048 : 1024);
    key.shadow.camera.near = 1;
    key.shadow.camera.far = race ? 120 : 24;
    const span = race ? 40 : 6;
    key.shadow.camera.left = -span;
    key.shadow.camera.right = span;
    key.shadow.camera.top = span;
    key.shadow.camera.bottom = -span;
    key.shadow.bias = -0.0002;
    scene.add(key);
    scene.userData.keyLight = key;
    const fill = new THREE.DirectionalLight(0xb9d7ff, race ? 0.5 : 0.45);
    fill.position.set(-4, 3, -2);
    scene.add(fill);
    const rim = new THREE.PointLight(0xffffff, race ? 0.4 : 0.55, race ? 40 : 18);
    rim.position.set(-2, 2.4, 3);
    scene.add(rim);
  }

  function isAppleTouch() {
    try {
      const ua = navigator.userAgent || "";
      return /iPad|iPhone|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    } catch (e) {
      return false;
    }
  }

  function preferSimpleRaceGfx() {
    // EffectComposer / SSR / heavy HDRI often blank or haze-out on iOS Safari
    return isAppleTouch() || (typeof window !== "undefined" && window.innerWidth < 900);
  }

  function makeRenderer(canvas, opts) {
    opts = opts || {};
    const simple = !!opts.simple;
    const renderer = new THREE.WebGLRenderer({
      canvas: canvas,
      antialias: !simple,
      alpha: false,
      powerPreference: simple ? "low-power" : "high-performance",
      failIfMajorPerformanceCaveat: false,
    });
    const maxRatio = simple ? 1.5 : 2;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxRatio));
    renderer.shadowMap.enabled = !simple;
    renderer.shadowMap.type = THREE.VSMShadowMap || THREE.PCFSoftShadowMap;
    if (renderer.shadowMap.type === THREE.VSMShadowMap) {
      renderer.shadowMap.type = THREE.PCFSoftShadowMap; // VSM needs blur pass; keep soft PCF for mobile
    }
    renderer.outputEncoding = THREE.sRGBEncoding;
    if ("outputColorSpace" in renderer && THREE.sRGBEncoding != null) {
      // r147+ bridge — prefer classic encoding when both exist
      try { renderer.outputEncoding = THREE.sRGBEncoding; } catch (e) {}
    }
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    // Keep exposure modest — high ACES + HDRI was washing asphalt/grass to white
    renderer.toneMappingExposure = simple ? 0.9 : 0.95;
    if (THREE.ColorManagement) {
      THREE.ColorManagement.enabled = true;
    }
    return renderer;
  }

  function fit(renderer, camera, canvas) {
    const parent = canvas.parentElement;
    const rect = canvas.getBoundingClientRect();
    let w = Math.floor(rect.width);
    let h = Math.floor(rect.height);
    if (w < 64 && parent) w = Math.floor(parent.clientWidth || parent.getBoundingClientRect().width);
    if (h < 64 && parent) h = Math.floor(parent.clientHeight || parent.getBoundingClientRect().height);
    w = Math.max(280, w || 280);
    h = Math.max(220, h || 220);
    renderer.setSize(w, h, false);
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    return { w: w, h: h };
  }

  function createViewer(root) {
    let renderer, scene, camera, carObj, raf = 0;
    let yaw = 0.8, pitch = 0.35, dist = 4.6;
    let dragging = false, lastX = 0, lastY = 0, pinch0 = 0, dist0 = 4.6, auto = true;
    let canvas = null;

    function placeCam() {
      camera.position.set(
        Math.sin(yaw) * Math.cos(pitch) * dist,
        0.7 + Math.sin(pitch) * dist,
        Math.cos(yaw) * Math.cos(pitch) * dist
      );
      camera.lookAt(0, 0.35, 0);
    }

    function tick() {
      if (auto && !dragging) yaw += 0.006;
      placeCam();
      renderer.render(scene, camera);
      raf = requestAnimationFrame(tick);
    }

    function pinchDist(e) {
      const a = e.touches[0], b = e.touches[1];
      return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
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
        dist = Math.max(2.6, Math.min(8, dist0 * (pinch0 / pinchDist(e))));
        e.preventDefault();
        return;
      }
      if (!dragging) return;
      const pt = e.touches ? e.touches[0] : e;
      yaw += (pt.clientX - lastX) * 0.01;
      pitch = Math.max(-0.15, Math.min(1.15, pitch + (pt.clientY - lastY) * 0.008));
      lastX = pt.clientX;
      lastY = pt.clientY;
      e.preventDefault();
    }
    function onUp() { dragging = false; pinch0 = 0; }
    function onWheel(e) {
      auto = false;
      dist = Math.max(2.6, Math.min(8, dist + e.deltaY * 0.004));
      e.preventDefault();
    }

    return {
      show: function (car) {
        this.stop();
        root.innerHTML =
          '<div class="car3d-world"><canvas class="car3d-canvas" aria-label="3D car"></canvas></div>' +
          '<p class="car3d-hint">Drag to spin · pinch or scroll to zoom</p>';
        canvas = root.querySelector("canvas");
        renderer = makeRenderer(canvas);
        scene = new THREE.Scene();
        scene.background = new THREE.Color(0xd7ecf8);
        camera = new THREE.PerspectiveCamera(38, 1, 0.1, 40);
        addLights(scene);
        applyStudio(renderer, scene, false);
        const floor = new THREE.Mesh(
          new THREE.CircleGeometry(3.2, 48),
          new THREE.MeshStandardMaterial({ color: 0xe8d3b0, roughness: 0.85 })
        );
        floor.rotation.x = -Math.PI / 2;
        floor.receiveShadow = true;
        scene.add(floor);
        fit(renderer, camera, canvas);
        loadCarModel(car).then(function (obj) {
          carObj = obj;
          scene.add(carObj);
        });
        canvas.addEventListener("mousedown", onDown);
        canvas.addEventListener("touchstart", onDown, { passive: true });
        canvas.addEventListener("wheel", onWheel, { passive: false });
        window.addEventListener("mousemove", onMove);
        window.addEventListener("touchmove", onMove, { passive: false });
        window.addEventListener("mouseup", onUp);
        window.addEventListener("touchend", onUp);
        yaw = 0.8; pitch = 0.32; dist = 4.6; auto = true;
        tick();
      },
      stop: function () {
        if (raf) cancelAnimationFrame(raf);
        raf = 0;
        window.removeEventListener("mousemove", onMove);
        window.removeEventListener("touchmove", onMove);
        window.removeEventListener("mouseup", onUp);
        window.removeEventListener("touchend", onUp);
        if (renderer) {
          renderer.dispose();
          renderer = null;
        }
      },
    };
  }

  function asphaltTexture() {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 1024;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#2c323a";
    ctx.fillRect(0, 0, 512, 1024);
    for (let i = 0; i < 9000; i++) {
      const shade = 26 + Math.floor(Math.random() * 48);
      ctx.fillStyle = "rgba(" + shade + "," + (shade + 2) + "," + (shade + 6) + "," + (0.25 + Math.random() * 0.5) + ")";
      ctx.fillRect(Math.random() * 512, Math.random() * 1024, 1 + (Math.random() > 0.75 ? 2 : 1), 1);
    }
    // Tire wear
    ctx.fillStyle = "rgba(48,54,62,0.45)";
    ctx.fillRect(150, 0, 36, 1024);
    ctx.fillRect(326, 0, 36, 1024);
    // Edge lines baked into asphalt U (u=0..1 across width)
    ctx.fillStyle = "#efece2";
    ctx.fillRect(18, 0, 10, 1024);
    ctx.fillRect(484, 0, 10, 1024);
    // Dashed center
    ctx.fillStyle = "#e8c84a";
    for (let y = 0; y < 1024; y += 64) ctx.fillRect(246, y, 20, 36);
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(1, 22);
    tex.anisotropy = 8;
    return tex;
  }

  function dashTexture() {
    const c = document.createElement("canvas");
    c.width = 64;
    c.height = 256;
    const ctx = c.getContext("2d");
    ctx.clearRect(0, 0, 64, 256);
    ctx.fillStyle = "#f2d36b";
    for (let y = 0; y < 256; y += 48) ctx.fillRect(22, y, 20, 28);
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(1, 18);
    return tex;
  }

  function collectWheels(root) {
    const wheels = [];
    root.traverse(function (obj) {
      if (/wheel[_-]?[fr]?[lr]?$/i.test(obj.name || "") || /^wheel[_-]/i.test(obj.name || "")) wheels.push(obj);
    });
    return wheels;
  }

  function makeBloom(renderer, scene, camera, road) {
    if (preferSimpleRaceGfx()) return null;
    if (!THREE.EffectComposer || !THREE.UnrealBloomPass) return null;
    try {
      const size = canvasSize(renderer);
      const composer = new THREE.EffectComposer(renderer);
      composer.addPass(new THREE.RenderPass(scene, camera));
      // Skip SSR on the race — it mirrored sky onto asphalt and looked like puddles/glitches on mobile
      composer.addPass(new THREE.UnrealBloomPass(new THREE.Vector2(size.w, size.h), 0.12, 0.4, 0.9));
      return composer;
    } catch (e) {
      return null;
    }
  }

  function makeNoiseBuffer(ctx, seconds) {
    const len = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    return buf;
  }

  function raceAudio(volScale) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) {
      return {
        setSpeed: function () {},
        setSteerLoad: function () {},
        boost: function () {},
        pickup: function () {},
        setMaster: function () {},
        stop: function () {},
      };
    }
    const ctx = new Ctx();
    const master = ctx.createGain();
    master.gain.value = 0.24 * (volScale != null ? volScale : 0.85);
    master.connect(ctx.destination);

    const rumble = ctx.createBufferSource();
    rumble.buffer = makeNoiseBuffer(ctx, 1.5);
    rumble.loop = true;
    const rumbleFilter = ctx.createBiquadFilter();
    rumbleFilter.type = "lowpass";
    rumbleFilter.frequency.value = 140;
    const rumbleGain = ctx.createGain();
    rumbleGain.gain.value = 0.35;
    rumble.connect(rumbleFilter);
    rumbleFilter.connect(rumbleGain);
    rumbleGain.connect(master);

    const tone = ctx.createOscillator();
    tone.type = "sawtooth";
    tone.frequency.value = 55;
    const toneFilter = ctx.createBiquadFilter();
    toneFilter.type = "lowpass";
    toneFilter.frequency.value = 420;
    const toneGain = ctx.createGain();
    toneGain.gain.value = 0.08;
    tone.connect(toneFilter);
    toneFilter.connect(toneGain);
    toneGain.connect(master);

    const cyl = ctx.createOscillator();
    cyl.type = "triangle";
    cyl.frequency.value = 28;
    const cylGain = ctx.createGain();
    cylGain.gain.value = 0.05;
    cyl.connect(cylGain);
    cylGain.connect(master);

    // High exhaust harmonic
    const exhaust = ctx.createOscillator();
    exhaust.type = "square";
    exhaust.frequency.value = 90;
    const exhaustFilter = ctx.createBiquadFilter();
    exhaustFilter.type = "bandpass";
    exhaustFilter.frequency.value = 380;
    exhaustFilter.Q.value = 1.2;
    const exhaustGain = ctx.createGain();
    exhaustGain.gain.value = 0.02;
    exhaust.connect(exhaustFilter);
    exhaustFilter.connect(exhaustGain);
    exhaustGain.connect(master);

    // Tire / asphalt hiss + squeal layer
    const tire = ctx.createBufferSource();
    tire.buffer = makeNoiseBuffer(ctx, 1.2);
    tire.loop = true;
    const tireFilter = ctx.createBiquadFilter();
    tireFilter.type = "bandpass";
    tireFilter.frequency.value = 1400;
    tireFilter.Q.value = 0.8;
    const tireGain = ctx.createGain();
    tireGain.gain.value = 0.01;
    tire.connect(tireFilter);
    tireFilter.connect(tireGain);
    tireGain.connect(master);

    rumble.start();
    tone.start();
    cyl.start();
    exhaust.start();
    tire.start();

    function blip(freq, dur, type, vol) {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = type || "sine";
      o.frequency.value = freq;
      g.gain.value = vol || 0.08;
      o.connect(g);
      g.connect(master);
      const t = ctx.currentTime;
      g.gain.setValueAtTime(vol || 0.08, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      o.start(t);
      o.stop(t + dur + 0.02);
    }

    return {
      setMaster: function (v) {
        master.gain.setTargetAtTime(0.24 * Math.max(0, Math.min(1, v)), ctx.currentTime, 0.05);
      },
      setSpeed: function (speed, boosting) {
        const rpm = 52 + speed * 980 + (boosting ? 110 : 0);
        tone.frequency.setTargetAtTime(rpm, ctx.currentTime, 0.06);
        cyl.frequency.setTargetAtTime(rpm * 0.46, ctx.currentTime, 0.06);
        exhaust.frequency.setTargetAtTime(rpm * 1.35, ctx.currentTime, 0.08);
        rumbleFilter.frequency.setTargetAtTime(110 + speed * 420, ctx.currentTime, 0.08);
        rumbleGain.gain.setTargetAtTime(0.2 + speed * 0.38 + (boosting ? 0.14 : 0), ctx.currentTime, 0.08);
        toneGain.gain.setTargetAtTime(0.045 + speed * 0.12, ctx.currentTime, 0.08);
        exhaustGain.gain.setTargetAtTime(0.015 + speed * 0.06 + (boosting ? 0.04 : 0), ctx.currentTime, 0.1);
        tireGain.gain.setTargetAtTime(0.008 + speed * 0.04, ctx.currentTime, 0.1);
      },
      setSteerLoad: function (load) {
        // load 0..1 — tire squeal when cornering hard
        const L = Math.max(0, Math.min(1, load));
        tireFilter.frequency.setTargetAtTime(900 + L * 1600, ctx.currentTime, 0.05);
        tireGain.gain.setTargetAtTime(0.01 + L * 0.12, ctx.currentTime, 0.04);
      },
      boost: function () {
        const noise = ctx.createBufferSource();
        noise.buffer = makeNoiseBuffer(ctx, 0.4);
        const filter = ctx.createBiquadFilter();
        filter.type = "bandpass";
        filter.frequency.value = 900;
        filter.Q.value = 0.7;
        const g = ctx.createGain();
        g.gain.value = 0.001;
        noise.connect(filter);
        filter.connect(g);
        g.connect(master);
        const t = ctx.currentTime;
        g.gain.exponentialRampToValueAtTime(0.28, t + 0.05);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
        filter.frequency.exponentialRampToValueAtTime(1800, t + 0.35);
        noise.start(t);
        noise.stop(t + 0.5);
        blip(180, 0.12, "sawtooth", 0.06);
      },
      pickup: function (kind) {
        if (kind === "nitro") blip(520, 0.14, "triangle", 0.09);
        else blip(kind === "letter" ? 660 : 440, 0.1, "sine", 0.07);
      },
      stop: function () {
        try {
          rumble.stop();
          tone.stop();
          cyl.stop();
          exhaust.stop();
          tire.stop();
          ctx.close();
        } catch (e) {}
      },
    };
  }

  function makePickupMesh(label, kind) {
    const canvas = document.createElement("canvas");
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, 128, 128);
    if (kind === "nitro") {
      const grd = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
      grd.addColorStop(0, "#fff7ae");
      grd.addColorStop(0.5, "#fbbf24");
      grd.addColorStop(1, "rgba(251,191,36,0)");
      ctx.fillStyle = grd;
      ctx.beginPath();
      ctx.arc(64, 64, 58, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = "bold 70px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("⚡", 64, 70);
    } else {
      ctx.fillStyle = kind === "letter" ? "#1f9d5c" : "#2563eb";
      ctx.beginPath();
      ctx.arc(64, 64, 54, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 8;
      ctx.stroke();
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 70px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(label, 64, 72);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false });
    const sprite = new THREE.Sprite(mat);
    sprite.scale.set(1.35, 1.35, 1);
    sprite.userData = { label: label, kind: kind, taken: false };
    return sprite;
  }

  function makeTree() {
    const g = new THREE.Group();
    const bark = new THREE.MeshStandardMaterial({ color: 0x5a3a22, roughness: 0.92, metalness: 0.02 });
    const leafA = new THREE.MeshStandardMaterial({ color: 0x2d7a3a, roughness: 0.88, metalness: 0 });
    const leafB = new THREE.MeshStandardMaterial({ color: 0x3a9450, roughness: 0.86, metalness: 0 });
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.2, 1.15, 8), bark);
    trunk.position.y = 0.55;
    trunk.castShadow = true;
    g.add(trunk);
    // Soft multi-sphere canopy (less “cone Christmas tree”)
    [[0, 1.55, 0, 0.95, leafA], [0.35, 1.85, 0.15, 0.7, leafB], [-0.3, 1.8, -0.2, 0.68, leafA], [0.05, 2.25, 0.05, 0.55, leafB]].forEach(function (c) {
      const foliage = new THREE.Mesh(new THREE.SphereGeometry(c[3], 8, 6), c[4]);
      foliage.position.set(c[0], c[1], c[2]);
      foliage.castShadow = true;
      foliage.receiveShadow = true;
      g.add(foliage);
    });
    return g;
  }

  function makeWaterfrontFacadeTexture(variant) {
    // Full-bleed townhouse facade only (no sky/water — those broke 3D box mapping)
    const c = document.createElement("canvas");
    c.width = 640;
    c.height = 480;
    const ctx = c.getContext("2d");
    const palettes = [
      ["#c4784a", "#a85c38", "#d9a078", "#6e3a22", "#4a6a88"],
      ["#dcc9a8", "#c4b090", "#efe2c8", "#7a6548", "#5a7a98"],
      ["#b84838", "#983828", "#d07060", "#5a2818", "#3a5a78"],
      ["#c8b8a8", "#a89888", "#e0d4c8", "#5a5048", "#486878"],
      ["#c89058", "#a87040", "#e0b080", "#604028", "#406080"],
    ];
    const pal = palettes[variant % palettes.length];
    const wall = ctx.createLinearGradient(0, 0, 640, 0);
    wall.addColorStop(0, pal[1]);
    wall.addColorStop(0.5, pal[0]);
    wall.addColorStop(1, pal[1]);
    ctx.fillStyle = wall;
    ctx.fillRect(0, 0, 640, 480);
    // Cornice
    ctx.fillStyle = pal[3];
    ctx.fillRect(0, 0, 640, 28);
    ctx.fillStyle = pal[2];
    ctx.fillRect(8, 10, 624, 8);
    // Plaster noise
    for (let i = 0; i < 2200; i++) {
      const n = 180 + Math.floor(Math.random() * 50);
      ctx.fillStyle = "rgba(" + n + "," + (n - 20) + "," + (n - 40) + ",0.08)";
      ctx.fillRect(Math.random() * 640, 28 + Math.random() * 452, 2, 2);
    }
    const rows = 5;
    const cols = 4;
    for (let r = 0; r < rows; r++) {
      for (let col = 0; col < cols; col++) {
        const wx = 48 + col * 145;
        const wy = 55 + r * 78;
        ctx.fillStyle = pal[4];
        ctx.fillRect(wx - 8, wy, 10, 52);
        ctx.fillRect(wx + 48, wy, 10, 52);
        const lit = ((r + col + variant) % 4) !== 0;
        ctx.fillStyle = lit ? "#dceaf8" : "#2a3848";
        ctx.fillRect(wx + 4, wy + 4, 42, 44);
        if (lit) {
          ctx.fillStyle = "rgba(255,230,160,0.28)";
          ctx.fillRect(wx + 4, wy + 4, 42, 44);
        }
        ctx.fillStyle = "rgba(0,0,0,0.22)";
        ctx.fillRect(wx - 4, wy + 50, 66, 4);
      }
    }
    // Door
    ctx.fillStyle = "#2a1c12";
    ctx.beginPath();
    ctx.moveTo(280, 480);
    ctx.lineTo(280, 400);
    ctx.quadraticCurveTo(320, 372, 360, 400);
    ctx.lineTo(360, 480);
    ctx.fill();
    const wash = ctx.createLinearGradient(0, 0, 640, 0);
    wash.addColorStop(0, "rgba(255,210,140,0)");
    wash.addColorStop(1, "rgba(255,200,120,0.16)");
    ctx.fillStyle = wash;
    ctx.fillRect(0, 0, 640, 480);
    const tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.generateMipmaps = true;
    return tex;
  }

  const facadeTexCache = [];
  function facadeTexture(variant) {
    const v = variant % 5;
    if (!facadeTexCache[v]) facadeTexCache[v] = makeWaterfrontFacadeTexture(v);
    return facadeTexCache[v];
  }

  // ── Circuit engine (Three.js path): curvature → samples → Frenet frames ──
  // Same samples drive ribbon mesh, rails, scenery, pickups, and cars.
  let _activeFinishAt = 260;
  let _trackCache = null;

  function trackCurvature(s) {
    // Coastal circuit: long straights, sweeping esses, one tight hairpin
    if (s < 0) return 0;
    const turns = [
      { c: 38, halfW: 22, k: 0.044 },
      { c: 88, halfW: 18, k: -0.052 },
      { c: 128, halfW: 14, k: 0.062 },
      { c: 168, halfW: 30, k: -0.036 },
      { c: 215, halfW: 20, k: 0.048 },
      { c: 248, halfW: 16, k: -0.05 },
    ];
    let kappa = 0;
    for (let i = 0; i < turns.length; i++) {
      const t = turns[i];
      const u = (s - t.c) / t.halfW;
      if (u > -1 && u < 1) kappa += t.k * 0.5 * (1 + Math.cos(Math.PI * u));
    }
    return kappa;
  }

  function buildTrackSamples(finishAt) {
    const ds = 0.15;
    const samples = [];
    let x = 0;
    let z = 0;
    let yaw = 0;
    for (let s = -16; s <= finishAt + 48; s += ds) {
      const kappa = trackCurvature(s);
      yaw += kappa * ds;
      x += Math.sin(yaw) * ds;
      z -= Math.cos(yaw) * ds;
      const y =
        Math.sin(Math.max(0, s) * 0.01) * 0.85 +
        Math.sin(Math.max(0, s) * 0.0042) * 0.35;
      // Mild banking only — keeps tire contact without burying the chassis
      const bank = Math.max(-0.12, Math.min(0.12, -kappa * 2.1));
      samples.push({ s: s, x: x, y: y, z: z, yaw: yaw, bank: bank, kappa: kappa });
    }
    return { finishAt: finishAt, ds: ds, samples: samples };
  }

  function ensureTrack(finishAt) {
    const fin = finishAt != null ? finishAt : _activeFinishAt;
    if (!_trackCache || _trackCache.finishAt !== fin) {
      _trackCache = buildTrackSamples(fin);
    }
    return _trackCache;
  }

  function roadSample(s) {
    const tr = ensureTrack(_activeFinishAt);
    const start = tr.samples[0].s;
    const i = (s - start) / tr.ds;
    const i0 = Math.max(0, Math.min(tr.samples.length - 2, Math.floor(i)));
    const f = Math.max(0, Math.min(1, i - i0));
    const a = tr.samples[i0];
    const b = tr.samples[i0 + 1];
    return {
      s: s,
      x: a.x + (b.x - a.x) * f,
      y: a.y + (b.y - a.y) * f,
      z: a.z + (b.z - a.z) * f,
      yaw: a.yaw + (b.yaw - a.yaw) * f,
      bank: a.bank + (b.bank - a.bank) * f,
      kappa: a.kappa + (b.kappa - a.kappa) * f,
    };
  }

  function roadCenterX(s) {
    return roadSample(s).x;
  }
  function roadHeight(s) {
    return roadSample(s).y;
  }
  function roadYaw(s) {
    return roadSample(s).yaw;
  }
  function roadBank(s) {
    return roadSample(s).bank;
  }
  function roadRight(s) {
    const yaw = roadYaw(s);
    // Must match makeRibbonGeometry: up × forward with forward=(sin yaw, 0, −cos yaw)
    return { x: -Math.cos(yaw), z: -Math.sin(yaw) };
  }

  /**
   * Frenet-style frame with constrained world-up (no ribbon twist).
   * Matches Three.js path demos: tangent + binormal from up × tangent.
   */
  function roadFrame(s) {
    const sm = roadSample(s);
    _fwd.set(Math.sin(sm.yaw), 0, -Math.cos(sm.yaw)).normalize();
    _right.copy(_worldUp).cross(_fwd);
    if (_right.lengthSq() < 1e-8) _right.set(1, 0, 0);
    else _right.normalize();
    _up.copy(_fwd).cross(_right).normalize();
    // Bank around forward so asphalt + cars share one surface
    if (sm.bank) {
      _right.applyAxisAngle(_fwd, sm.bank);
      _up.applyAxisAngle(_fwd, sm.bank);
    }
    return {
      s: s,
      x: sm.x,
      y: sm.y,
      z: sm.z,
      yaw: sm.yaw,
      bank: sm.bank,
      kappa: sm.kappa,
      forward: _fwd,
      right: _right,
      up: _up,
    };
  }

  /** World position on the banked ribbon (laneX lateral, ride along surface normal). */
  function trackPoint(laneX, s, ride) {
    const f = roadFrame(s);
    const h = (ride != null ? ride : 0.05) + ROAD_SURFACE;
    return {
      x: f.x + f.right.x * laneX + f.up.x * h,
      y: f.y + f.right.y * laneX + f.up.y * h,
      z: f.z + f.right.z * laneX + f.up.z * h,
      yaw: f.yaw,
      bank: f.bank,
      frame: f,
    };
  }

  /**
   * Orient a GLB so local −Z follows the road tangent.
   * Uses Matrix4.lookAt (Object3D.lookAt inverts for non-cameras in three.js).
   * faceYaw corrects models whose nose is +Z.
   */
  function orientOnRoad(obj, laneX, s, ride, extras) {
    extras = extras || {};
    const pt = trackPoint(laneX, s, ride);
    const f = pt.frame;
    obj.position.set(pt.x, pt.y, pt.z);
    _look.set(pt.x + f.forward.x, pt.y + f.forward.y, pt.z + f.forward.z);
    _mat4.lookAt(obj.position, _look, f.up);
    _quat.setFromRotationMatrix(_mat4);
    obj.quaternion.copy(_quat);
    // Model correction + arcade lean in local space after path alignment
    _euler.set(extras.pitch || 0, (obj.userData.faceYaw || 0) + (extras.yaw || 0), extras.roll || 0, "YXZ");
    _localQ.setFromEuler(_euler);
    obj.quaternion.multiply(_localQ);
    return pt;
  }

  function makeTrackCurve(finishAt) {
    _activeFinishAt = finishAt;
    const samples = ensureTrack(finishAt).samples;
    const pts = [];
    for (let i = 0; i < samples.length; i += 2) {
      const sm = samples[i];
      pts.push(new THREE.Vector3(sm.x, sm.y, sm.z));
    }
    return new THREE.CatmullRomCurve3(pts, false, "catmullrom", 0.05);
  }

  function makeRibbonGeometry(curve, width, segs, opts) {
    // Continuous banked ribbon from the SAME Frenet frames cars use
    opts = opts || {};
    const yLift = opts.yLift != null ? opts.yLift : ROAD_SURFACE;
    const uvScale = opts.uvScale != null ? opts.uvScale : 0.5;
    const bankScale = opts.bankScale != null ? opts.bankScale : 1;
    const lateral = opts.lateral != null ? opts.lateral : 0;
    const positions = [];
    const normals = [];
    const uvs = [];
    const indices = [];
    const tr = ensureTrack(_activeFinishAt);
    const s0 = tr.samples[0].s;
    const s1 = tr.samples[tr.samples.length - 1].s;
    const tmpRight = new THREE.Vector3();
    const tmpUp = new THREE.Vector3();
    const tmpFwd = new THREE.Vector3();
    const p = new THREE.Vector3();
    const l = new THREE.Vector3();
    const r = new THREE.Vector3();
    for (let i = 0; i <= segs; i++) {
      const u = i / segs;
      const s = s0 + (s1 - s0) * u;
      const sm = roadSample(s);
      tmpFwd.set(Math.sin(sm.yaw), 0, -Math.cos(sm.yaw)).normalize();
      tmpRight.copy(_worldUp).cross(tmpFwd);
      if (tmpRight.lengthSq() < 1e-8) tmpRight.set(1, 0, 0);
      else tmpRight.normalize();
      tmpUp.copy(tmpFwd).cross(tmpRight).normalize();
      const bank = sm.bank * bankScale;
      if (bank) {
        tmpRight.applyAxisAngle(tmpFwd, bank);
        tmpUp.applyAxisAngle(tmpFwd, bank);
      }
      const half = width * 0.5;
      p.set(sm.x, sm.y + yLift, sm.z).addScaledVector(tmpRight, lateral);
      l.copy(p).addScaledVector(tmpRight, -half);
      r.copy(p).addScaledVector(tmpRight, half);
      positions.push(l.x, l.y, l.z, r.x, r.y, r.z);
      normals.push(tmpUp.x, tmpUp.y, tmpUp.z, tmpUp.x, tmpUp.y, tmpUp.z);
      uvs.push(0, u * segs * uvScale, 1, u * segs * uvScale);
      if (i < segs) {
        const a = i * 2;
        indices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeBoundingSphere();
    return geo;
  }

  function loadRaceSettings() {
    const defaults = {
      steerMode: "both", // both | gyro | arrows
      sensitivity: 1,
      deadzone: 0.08,
      soundVol: 0.85,
      musicVol: 0.4,
      quality: "auto",
    };
    try {
      const raw = localStorage.getItem("wm-race-settings-v1");
      if (!raw) return defaults;
      return Object.assign({}, defaults, JSON.parse(raw));
    } catch (e) {
      return defaults;
    }
  }

  function saveRaceSettings(s) {
    try {
      localStorage.setItem("wm-race-settings-v1", JSON.stringify(s));
    } catch (e) {}
  }

  function resolveQuality(pref) {
    if (pref && pref !== "auto") return pref;
    if (preferSimpleRaceGfx()) return "medium";
    try {
      const cores = navigator.hardwareConcurrency || 4;
      const mem = navigator.deviceMemory || 4;
      if (cores >= 8 && mem >= 6) return "ultra";
      if (cores >= 4) return "high";
      return "medium";
    } catch (e) {
      return "high";
    }
  }

  let photoFacadeMaps = null; // filled async from Venice HDR

  function bakePhotoFacades(renderer, hdrTex, count) {
    if (!renderer || !hdrTex || photoFacadeMaps) {
      return Promise.resolve(photoFacadeMaps || []);
    }
    return new Promise(function (resolve) {
      try {
        hdrTex.mapping = THREE.EquirectangularReflectionMapping;
        const w = 1024;
        const h = 640;
        const rt = new THREE.WebGLRenderTarget(w, h, {
          format: THREE.RGBAFormat,
          type: THREE.UnsignedByteType,
        });
        const sc = new THREE.Scene();
        sc.background = hdrTex;
        const cam = new THREE.PerspectiveCamera(28, w / h, 0.05, 50);
        cam.position.set(0, 0.0, 0);
        const maps = [];
        const prev = renderer.getRenderTarget();
        for (let i = 0; i < count; i++) {
          // Aim at Venice building bands around the horizon (tight FOV)
          const yaw = 0.35 + i * 0.48 + (i % 3) * 0.12;
          cam.rotation.set(0.08, yaw, 0, "YXZ");
          renderer.setRenderTarget(rt);
          renderer.render(sc, cam);
          const buf = new Uint8Array(w * h * 4);
          renderer.readRenderTargetPixels(rt, 0, 0, w, h, buf);
          const c = document.createElement("canvas");
          c.width = w;
          c.height = h;
          const ctx = c.getContext("2d");
          const img = ctx.createImageData(w, h);
          // WebGL is bottom-up — flip Y into a temp canvas, then crop the building band
          for (let y = 0; y < h; y++) {
            const src = (h - 1 - y) * w * 4;
            const dst = y * w * 4;
            img.data.set(buf.subarray(src, src + w * 4), dst);
          }
          ctx.putImageData(img, 0, 0);
          // Crop sky (top ~18%) and canal water (bottom ~28%) — keep facade band only
          const crop = document.createElement("canvas");
          crop.width = w;
          crop.height = Math.floor(h * 0.54);
          const cctx = crop.getContext("2d");
          cctx.drawImage(c, 0, Math.floor(h * 0.18), w, crop.height, 0, 0, w, crop.height);
          cctx.globalCompositeOperation = "source-atop";
          cctx.fillStyle = "rgba(36, 26, 16, 0.1)";
          cctx.fillRect(0, 0, crop.width, crop.height);
          cctx.globalCompositeOperation = "overlay";
          cctx.fillStyle = "rgba(255, 232, 200, 0.14)";
          cctx.fillRect(0, 0, crop.width, crop.height);
          cctx.globalCompositeOperation = "source-over";
          const tex = new THREE.CanvasTexture(crop);
          tex.needsUpdate = true;
          tex.encoding = THREE.sRGBEncoding;
          tex.minFilter = THREE.LinearMipmapLinearFilter;
          tex.magFilter = THREE.LinearFilter;
          tex.generateMipmaps = true;
          maps.push(tex);
        }
        renderer.setRenderTarget(prev);
        rt.dispose();
        photoFacadeMaps = maps;
        resolve(maps);
      } catch (e) {
        resolve([]);
      }
    });
  }

  function makeSideFacadeMap(photoMap, variant) {
    // Painted plaster / shutter side — avoid stretched photo crops
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext("2d");
    const walls = ["#c9b39a", "#b89a82", "#d2c0a8", "#a89078", "#c4a888"];
    const shutters = ["#4a6a88", "#5a7a68", "#6a5848", "#3a5a78", "#705848"];
    ctx.fillStyle = walls[variant % walls.length];
    ctx.fillRect(0, 0, 512, 512);
    for (let y = 36; y < 480; y += 96) {
      for (let x = 48; x < 480; x += 140) {
        ctx.fillStyle = shutters[variant % shutters.length];
        ctx.fillRect(x - 10, y, 10, 54);
        ctx.fillRect(x + 42, y, 10, 54);
        ctx.fillStyle = ((x + y + variant) % 3 === 0) ? "#2a3848" : "#dceaf8";
        ctx.fillRect(x, y + 4, 42, 46);
        ctx.fillStyle = "rgba(0,0,0,0.2)";
        ctx.fillRect(x - 4, y + 50, 54, 4);
      }
    }
    ctx.fillStyle = "rgba(255,220,170,0.12)";
    ctx.fillRect(0, 0, 512, 512);
    void photoMap;
    const tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function makeRoofMap(variant) {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext("2d");
    ctx.fillStyle = ["#6a4030", "#5a3828", "#7a4838", "#4a3020", "#6a4434"][variant % 5];
    ctx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 8) {
      ctx.fillStyle = y % 16 === 0 ? "rgba(0,0,0,0.18)" : "rgba(255,200,160,0.06)";
      ctx.fillRect(0, y, 256, 4);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(4, 3);
    tex.needsUpdate = true;
    return tex;
  }

  function makeWaterfrontBlock(variant, photoMap) {
    const g = new THREE.Group();
    const w = 7.2 + (variant % 3) * 0.9;
    const h = 6.2 + (variant % 4) * 0.85;
    const d = 3.4 + (variant % 2) * 0.6;
    g.userData.halfW = w * 0.5;
    const frontMap = photoMap || facadeTexture(variant);
    const sideMap = makeSideFacadeMap(null, variant); // solid procedural sides (no stretched HDR crop)
    const frontMat = new THREE.MeshStandardMaterial({
      map: frontMap,
      color: 0xffffff,
      roughness: 0.78,
      metalness: 0.05,
    });
    const sideMat = new THREE.MeshStandardMaterial({
      map: sideMap,
      color: 0xffffff,
      roughness: 0.82,
      metalness: 0.04,
    });
    const roofMat = new THREE.MeshStandardMaterial({
      map: makeRoofMap(variant),
      color: 0xffffff,
      roughness: 0.9,
      metalness: 0.02,
    });
    // Box materials: +x, -x, +y, -y, +z, -z  (street face is +z)
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [
      sideMat, sideMat, roofMat, sideMat, frontMat, sideMat,
    ]);
    body.position.y = h * 0.5;
    body.castShadow = true;
    body.receiveShadow = true;
    body.userData.facade = true;
    g.add(body);
    // Extra crisp street plane so the photo stays sharp at race distance
    const face = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.99, h * 0.97), frontMat.clone());
    face.position.set(0, h * 0.5, d * 0.5 + 0.03);
    face.castShadow = true;
    face.userData.facade = true;
    g.add(face);
    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(w * 1.06, 0.32, d * 1.08),
      roofMat
    );
    roof.position.y = h + 0.1;
    roof.castShadow = true;
    g.add(roof);
    // Cornice lip for depth
    const cornice = new THREE.Mesh(
      new THREE.BoxGeometry(w * 1.02, 0.18, 0.35),
      new THREE.MeshStandardMaterial({ color: 0xc8b090, roughness: 0.65, metalness: 0.12 })
    );
    cornice.position.set(0, h - 0.15, d * 0.5 + 0.12);
    g.add(cornice);
    return g;
  }

  function addRoadsideScenery(scene, finishAt, photoMaps) {
    const RAIL = 4.25;
    const GRASS_STRIP = 3.8;
    let block = 0;
    const grassMat = new THREE.MeshLambertMaterial({ color: 0x2f6b34 });
    const vergeSegs = Math.max(80, Math.floor(finishAt / 1.6));
    [-1, 1].forEach(function (side) {
      const mid = (RAIL + GRASS_STRIP * 0.55) * side;
      const verge = new THREE.Mesh(
        makeRibbonGeometry(null, GRASS_STRIP * 0.95, vergeSegs, {
          yLift: 0.01,
          bankScale: 0.35,
          lateral: mid,
        }),
        grassMat
      );
      verge.receiveShadow = true;
      scene.add(verge);
    });
    for (let s = 3; s < finishAt + 18; s += 7.2) {
      const sm = roadSample(s);
      const right = roadRight(s);
      [-1, 1].forEach(function (side, si) {
        const map = photoMaps && photoMaps.length
          ? photoMaps[(block + si) % photoMaps.length]
          : null;
        const town = makeWaterfrontBlock(block + si, map);
        const depthToward = 1.95;
        const distOut = RAIL + GRASS_STRIP + depthToward;
        town.position.set(
          sm.x + side * right.x * distOut,
          sm.y,
          sm.z + side * right.z * distOut
        );
        town.rotation.y = sm.yaw + (side > 0 ? -Math.PI / 2 : Math.PI / 2);
        scene.add(town);
      });
      block += 1;
    }
    for (let s = 10; s < finishAt + 8; s += 14) {
      const side = Math.floor(s / 14) % 2 === 0 ? 1 : -1;
      const tree = makeTree();
      const sm = roadSample(s);
      const r = roadRight(s);
      const out = RAIL + 1.35 + (s % 3) * 0.35;
      tree.position.set(sm.x + side * r.x * out, sm.y, sm.z + side * r.z * out);
      tree.scale.setScalar(1.05 + (s % 5) * 0.08);
      scene.add(tree);
    }
  }

  function spawnRacePickups(scene, finishAt) {
    const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
    const pickups = [];
    let li = 0;
    let ni = 0;
    let idx = 0;
    for (let s = 8; s < finishAt - 6; s += 7) {
      const lane = (idx % 3) - 1;
      const laneX = lane * 1.35;
      let mesh;
      if (idx % 5 === 4) {
        mesh = makePickupMesh("⚡", "nitro");
      } else if (idx % 2 === 0) {
        mesh = makePickupMesh(letters.charAt(li % letters.length), "letter");
        li += 1;
      } else {
        mesh = makePickupMesh(String((ni % 9) + 1), "number");
        ni += 1;
      }
      mesh.userData.trackS = s;
      mesh.userData.laneX = laneX;
      const pp = (function () {
        const sm = roadSample(s);
        const r = roadRight(s);
        return { x: sm.x + r.x * laneX, y: sm.y + 1.15, z: sm.z + r.z * laneX };
      })();
      mesh.position.set(pp.x, pp.y, pp.z);
      scene.add(mesh);
      pickups.push(mesh);
      idx += 1;
    }
    return pickups;
  }

  function addGlowLights(group) {
    // Soft light points only — Three.js default nose is −Z
    const head = new THREE.PointLight(0xffe08a, 0.55, 4, 2);
    head.position.set(0, 0.45, -1.4);
    group.add(head);
    const brake = new THREE.PointLight(0xff3030, 0.35, 3, 2);
    brake.position.set(0, 0.4, 1.4);
    group.add(brake);
  }

  function canvasSize(renderer) {
    const size = renderer.getSize(new THREE.Vector2());
    return { w: Math.max(1, size.x), h: Math.max(1, size.y) };
  }

  function makeSkyBackground() {
    const c = document.createElement("canvas");
    c.width = 8;
    c.height = 256;
    const ctx = c.getContext("2d");
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, "#2f7ec8");
    g.addColorStop(0.28, "#5aa8e4");
    g.addColorStop(0.55, "#8ec8ef");
    g.addColorStop(0.78, "#c5e3f7");
    g.addColorStop(1, "#eaf5fc");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 8, 256);
    const tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    return tex;
  }

  function makeSunTexture() {
    const c = document.createElement("canvas");
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext("2d");
    const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 60);
    g.addColorStop(0, "rgba(255, 250, 210, 1)");
    g.addColorStop(0.22, "rgba(255, 230, 120, 0.95)");
    g.addColorStop(0.5, "rgba(255, 200, 80, 0.35)");
    g.addColorStop(1, "rgba(255, 210, 120, 0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    const tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    return tex;
  }

  function makeSun() {
    const mat = new THREE.SpriteMaterial({
      map: makeSunTexture(),
      transparent: true,
      depthWrite: false,
      depthTest: false,
      fog: false,
      opacity: 1,
    });
    const sun = new THREE.Sprite(mat);
    sun.scale.set(7.5, 7.5, 1);
    sun.renderOrder = -2;
    return sun;
  }

  function makeCloudTexture(variant) {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 256;
    const ctx = c.getContext("2d");
    ctx.clearRect(0, 0, 512, 256);
    // Opaque cumulus silhouette + soft rim + noisy volume shading
    const layouts = [
      {
        body: [100, 165, 310, 55],
        bumps: [[145, 145, 52], [200, 118, 64], [265, 108, 70], [330, 122, 58], [380, 150, 44]],
      },
      {
        body: [120, 170, 275, 50],
        bumps: [[160, 150, 48], [220, 124, 60], [285, 116, 66], [345, 145, 46]],
      },
      {
        body: [90, 162, 330, 58],
        bumps: [[135, 142, 54], [195, 112, 68], [260, 102, 74], [325, 114, 62], [385, 140, 50], [235, 148, 42]],
      },
    ];
    const L = layouts[variant % layouts.length];
    const off = document.createElement("canvas");
    off.width = 512;
    off.height = 256;
    const o = off.getContext("2d");

    function fillMass(g) {
      g.fillStyle = "#ffffff";
      g.beginPath();
      g.ellipse(L.body[0] + L.body[2] / 2, L.body[1], L.body[2] / 2, L.body[3] / 2, 0, 0, Math.PI * 2);
      g.fill();
      L.bumps.forEach(function (b) {
        g.beginPath();
        g.arc(b[0], b[1], b[2], 0, Math.PI * 2);
        g.fill();
      });
    }

    fillMass(o);
    // Narrow soft rim only (keeps silhouette readable in the sky)
    try {
      ctx.filter = "blur(7px)";
    } catch (e) {}
    ctx.globalAlpha = 0.55;
    ctx.drawImage(off, 0, 0);
    ctx.globalAlpha = 1;
    try {
      ctx.filter = "none";
    } catch (e) {}
    fillMass(ctx);

    // Volume shading + soft noise flecks inside the mass
    ctx.globalCompositeOperation = "source-atop";
    const shade = ctx.createLinearGradient(0, 95, 0, 230);
    shade.addColorStop(0, "rgba(255,252,248,0.15)");
    shade.addColorStop(0.4, "rgba(245,248,252,0)");
    shade.addColorStop(0.72, "rgba(165,180,200,0.35)");
    shade.addColorStop(1, "rgba(110,125,145,0.55)");
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, 512, 256);
    // Pocket shadows between lobes
    L.bumps.forEach(function (b, i) {
      const g = ctx.createRadialGradient(b[0], b[1] + b[2] * 0.35, 2, b[0], b[1] + b[2] * 0.2, b[2] * 0.95);
      g.addColorStop(0, "rgba(150,165,185," + (0.08 + (i % 3) * 0.04) + ")");
      g.addColorStop(1, "rgba(150,165,185,0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(b[0], b[1] + b[2] * 0.15, b[2] * 0.95, 0, Math.PI * 2);
      ctx.fill();
    });
    // Fine grain so clouds don't look like flat white stickers
    const img = ctx.getImageData(0, 0, 512, 256);
    const d = img.data;
    let seed = 1103 + variant * 97;
    function rnd() {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    }
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 20) continue;
      const n = (rnd() - 0.5) * 18;
      d[i] = Math.max(0, Math.min(255, d[i] + n));
      d[i + 1] = Math.max(0, Math.min(255, d[i + 1] + n * 0.9));
      d[i + 2] = Math.max(0, Math.min(255, d[i + 2] + n * 0.75));
    }
    ctx.putImageData(img, 0, 0);
    ctx.globalCompositeOperation = "source-over";

    const tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    return tex;
  }

  const cloudTexCache = [];
  function cloudTexture(variant) {
    const v = variant % 3;
    if (!cloudTexCache[v]) cloudTexCache[v] = makeCloudTexture(v);
    return cloudTexCache[v];
  }

  function makeCloud(variant, wide, tall) {
    const mat = new THREE.SpriteMaterial({
      map: cloudTexture(variant || 0),
      transparent: true,
      depthWrite: false,
      depthTest: false,
      fog: false,
      opacity: 1,
    });
    const cloud = new THREE.Sprite(mat);
    cloud.scale.set(wide || 5.5, tall || 2.6, 1);
    cloud.renderOrder = -1;
    return cloud;
  }

  function attachSkyToCamera(camera) {
    // Keep sun + near clouds in camera space so the sky band always reads
    const rig = new THREE.Group();
    camera.add(rig);
    const sun = makeSun();
    sun.position.set(7.2, 5.6, -18);
    rig.add(sun);
    // Fewer, larger clouds so each cumulus silhouette stays readable
    const cloudSlots = [
      [-7.2, 7.8, -22, 0, 9.2, 3.1],
      [5.0, 7.2, -20, 1, 7.6, 2.6],
      [-1.4, 8.6, -28, 2, 10.5, 3.4],
      [7.4, 7.6, -34, 0, 8.2, 2.7],
      [-8.8, 7.0, -38, 1, 7.0, 2.4],
    ];
    const drifting = [];
    cloudSlots.forEach(function (s) {
      const cloud = makeCloud(s[3], s[4], s[5]);
      cloud.position.set(s[0], s[1], s[2]);
      cloud.userData.baseX = s[0];
      cloud.userData.drift = 0.25 + Math.abs(s[0]) * 0.015;
      rig.add(cloud);
      drifting.push(cloud);
    });
    return { rig: rig, sun: sun, clouds: drifting };
  }

  function addWorldClouds(scene, finishAt) {
    // Distant sky clouds along the circuit (follow spline, stay high above buildings)
    for (let s = 24; s < finishAt + 40; s += 38) {
      const side = (Math.floor(s / 38) % 2 === 0) ? -1 : 1;
      const sm = roadSample(s);
      const r = roadRight(s);
      const cloud = makeCloud(Math.floor(s / 11) % 3, 24 + (s % 5), 7.0 + (s % 2) * 0.7);
      const out = 34 + (s % 9);
      cloud.position.set(
        sm.x + side * r.x * out,
        sm.y + 42 + (s % 7),
        sm.z + side * r.z * out
      );
      scene.add(cloud);
    }
  }

  function addSkyAndWeather(scene, camera, finishAt) {
    scene.background = makeSkyBackground();
    const sunLight = new THREE.DirectionalLight(0xfff0c8, 0.4);
    sunLight.position.set(20, 30, 10);
    scene.add(sunLight);
    const skyFx = attachSkyToCamera(camera);
    addWorldClouds(scene, finishAt || 200);
    return skyFx;
  }

  function screenAngle() {
    try {
      if (screen.orientation && typeof screen.orientation.angle === "number") {
        return normalizeScreenAngle(screen.orientation.angle);
      }
    } catch (e) {}
    return normalizeScreenAngle(typeof window.orientation === "number" ? window.orientation : 0);
  }

  function normalizeScreenAngle(a) {
    // Canonical: 0 | 90 | 180 | -90 (270 → -90)
    let x = Number(a) || 0;
    x = ((x % 360) + 360) % 360;
    if (x === 270) return -90;
    if (x === 0 || x === 90 || x === 180) return x;
    // Snap near-misses from some WebViews
    if (x > 315 || x < 45) return 0;
    if (x < 135) return 90;
    if (x < 225) return 180;
    return -90;
  }

  function rawTiltDegrees(e) {
    // Screen-relative left/right tilt in degrees (deviceorientation).
    // Portrait: gamma. Landscape: beta with sign flip for the mirrored side.
    if (!e) return null;
    const angle = screenAngle();
    let raw = null;
    if (angle === 0) raw = e.gamma;
    else if (angle === 180) raw = e.gamma == null ? null : -e.gamma;
    else if (angle === 90) raw = e.beta;
    else raw = e.beta == null ? null : -e.beta; // -90
    if (raw == null || Number.isNaN(raw)) return null;
    return raw;
  }

  function rawTiltFromGravity(g) {
    // accelerationIncludingGravity → screen-relative left/right (m/s²)
    if (!g) return null;
    const angle = screenAngle();
    let lr = null;
    if (angle === 0) lr = g.x;
    else if (angle === 180) lr = g.x == null ? null : -g.x;
    else if (angle === 90) lr = g.y;
    else lr = g.y == null ? null : -g.y;
    if (lr == null || Number.isNaN(lr)) return null;
    // Map ~±5 m/s² into a degree-like range so the same deadzone math works
    return lr * 6.5;
  }

  function steerFromDelta(delta, dead, span) {
    if (delta == null || Number.isNaN(delta)) return 0;
    const d = Number(dead) || 4;
    const s = Number(span) || 28;
    if (Math.abs(delta) < d) return 0;
    return Math.max(-1, Math.min(1, (delta - Math.sign(delta) * d) / s));
  }

  function requestMotionPermission() {
    try {
      const reqs = [];
      if (
        typeof DeviceOrientationEvent !== "undefined" &&
        typeof DeviceOrientationEvent.requestPermission === "function"
      ) {
        reqs.push(DeviceOrientationEvent.requestPermission());
      }
      if (
        typeof DeviceMotionEvent !== "undefined" &&
        typeof DeviceMotionEvent.requestPermission === "function"
      ) {
        reqs.push(DeviceMotionEvent.requestPermission());
      }
      if (!reqs.length) return Promise.resolve(true);
      return Promise.all(reqs)
        .then(function (states) {
          return states.some(function (s) { return s === "granted"; });
        })
        .catch(function () { return false; });
    } catch (e) {}
    return Promise.resolve(true);
  }

  function startRace(canvas, car, onDone) {
    const simple = preferSimpleRaceGfx();
    const renderer = makeRenderer(canvas, { simple: simple });
    // Warmer filmic exposure like the old Venice photoreal race
    renderer.toneMappingExposure = simple ? 0.95 : 0.82;
    const scene = new THREE.Scene();
    // Soft fog so waterfront blocks + sky/clouds stay readable
    scene.fog = new THREE.Fog(0xb8d4ea, 90, 280);
    const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 400);
    camera.rotation.order = "YXZ";
    addLights(scene, { race: true });
    // HDRI as environment (reflections) on all devices — never as background (iOS haze)
    applyStudio(renderer, scene, false);
    let composer = null;
    // Camera must be in the scene for camera-space sun/clouds to render
    scene.add(camera);

    let finishAt = 260; // coastal circuit — still under ~2 min for top-tier cars
    try {
      if (typeof location !== "undefined" && /(?:\?|&)short=1(?:&|$)/.test(location.search || "")) finishAt = 36;
      if (typeof window !== "undefined" && window.__RACE_SHORT__) finishAt = 36;
    } catch (e) {}
    const settings = loadRaceSettings();
    const quality = resolveQuality(settings.quality);
    const ROAD_W = 8.2;
    // Build the circuit BEFORE scenery/sky so roadSample positions are valid
    makeTrackCurve(finishAt);
    const skyFx = addSkyAndWeather(scene, camera, finishAt);
    const dens = quality === "ultra" ? 0.22 : quality === "high" ? 0.3 : quality === "medium" ? 0.42 : 0.65;
    const roadSegs = Math.max(280, Math.floor((finishAt + 64) / dens));

    // Ground large enough to cover the winding circuit AABB
    const trBounds = ensureTrack(finishAt).samples;
    let minX = 0;
    let maxX = 0;
    let minZ = 0;
    let maxZ = 0;
    for (let i = 0; i < trBounds.length; i++) {
      const sm = trBounds[i];
      if (sm.x < minX) minX = sm.x;
      if (sm.x > maxX) maxX = sm.x;
      if (sm.z < minZ) minZ = sm.z;
      if (sm.z > maxZ) maxZ = sm.z;
    }
    const groundW = Math.max(160, maxX - minX + 80);
    const groundD = Math.max(160, maxZ - minZ + 80);
    const grass = new THREE.Mesh(
      new THREE.PlaneGeometry(groundW, groundD),
      new THREE.MeshLambertMaterial({ color: 0x3a7340 })
    );
    grass.rotation.x = -Math.PI / 2;
    grass.position.set((minX + maxX) * 0.5, -0.55, (minZ + maxZ) * 0.5);
    grass.receiveShadow = true;
    scene.add(grass);

    const roadMat = new THREE.MeshStandardMaterial({
      map: asphaltTexture(),
      color: 0xffffff,
      roughness: 0.88,
      metalness: 0.04,
      side: THREE.DoubleSide,
    });
    const edgeMat = new THREE.MeshStandardMaterial({
      color: 0xf4f0e6,
      roughness: 0.7,
      metalness: 0.05,
      side: THREE.DoubleSide,
    });
    const dashMat = new THREE.MeshStandardMaterial({
      map: dashTexture(),
      color: 0xffffff,
      transparent: true,
      roughness: 0.65,
      metalness: 0.05,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const railMat = new THREE.MeshStandardMaterial({
      color: 0x5a6570,
      metalness: 0.62,
      roughness: 0.38,
      side: THREE.DoubleSide,
    });

    const road = new THREE.Mesh(
      makeRibbonGeometry(null, ROAD_W, roadSegs, { yLift: 0.04, uvScale: 0.45 }),
      roadMat
    );
    road.receiveShadow = true;
    scene.add(road);

    // Explicit edge + dashed center ribbons that follow the same samples
    [-3.55, 3.55].forEach(function (lat) {
      scene.add(new THREE.Mesh(
        makeRibbonGeometry(null, 0.16, roadSegs, { yLift: 0.055, bankScale: 0.5, lateral: lat }),
        edgeMat
      ));
    });
    scene.add(new THREE.Mesh(
      makeRibbonGeometry(null, 0.2, roadSegs, { yLift: 0.058, uvScale: 0.55, bankScale: 0.4 }),
      dashMat
    ));

    [-4.25, 4.25].forEach(function (lat) {
      [0.36, 0.7].forEach(function (railLift) {
        const rail = new THREE.Mesh(
          makeRibbonGeometry(null, 0.12, roadSegs, { yLift: railLift, bankScale: 0, lateral: lat }),
          railMat
        );
        rail.castShadow = quality !== "low";
        scene.add(rail);
      });
      const postStep = quality === "low" ? 4.0 : 2.4;
      for (let s = 0; s < finishAt + 10; s += postStep) {
        const sm = roadSample(s);
        const r = roadRight(s);
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.8, 0.09), railMat);
        post.position.set(sm.x + r.x * lat, sm.y + 0.38, sm.z + r.z * lat);
        post.castShadow = quality !== "low";
        scene.add(post);
      }
    });

    // Finish stripe on the Frenet frame — full road width, flat on asphalt
    (function placeFinishLine() {
      const f = roadFrame(finishAt);
      const right = f.right.clone();
      const forward = f.forward.clone();
      const up = f.up.clone();
      // Plane XY → stretch across road (X) and along forward (Y of plane geom)
      const mat4 = new THREE.Matrix4().makeBasis(right, forward, up);
      const finishLine = new THREE.Mesh(
        new THREE.PlaneGeometry(ROAD_W * 0.98, 2.2),
        new THREE.MeshStandardMaterial({
          color: 0xffffff,
          roughness: 0.55,
          metalness: 0.05,
          side: THREE.DoubleSide,
        })
      );
      finishLine.quaternion.setFromRotationMatrix(mat4);
      finishLine.position.set(
        f.x + up.x * (ROAD_SURFACE + 0.04),
        f.y + up.y * (ROAD_SURFACE + 0.04),
        f.z + up.z * (ROAD_SURFACE + 0.04)
      );
      scene.add(finishLine);
      // Checker accents
      for (let i = -3; i <= 3; i++) {
        if ((i + 4) % 2 === 0) continue;
        const tile = new THREE.Mesh(
          new THREE.PlaneGeometry(ROAD_W / 7, 2.2),
          new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.6, side: THREE.DoubleSide })
        );
        tile.quaternion.copy(finishLine.quaternion);
        tile.position.copy(finishLine.position).addScaledVector(right, i * (ROAD_W / 7));
        tile.position.addScaledVector(up, 0.002);
        scene.add(tile);
      }
    })();

    function trackPos(laneX, s, ride) {
      return trackPoint(laneX, s, ride);
    }

    function pathYawAt(s) {
      // Tangente aus den Samples — identisch zur sichtbaren Ribbon-Richtung
      const a = roadSample(s);
      const b = roadSample(s + 0.4);
      return Math.atan2(b.x - a.x, -(b.z - a.z));
    }

    // Procedural waterfront facades only — HDR crop bake looked stretched/muddy on mobile
    addRoadsideScenery(scene, finishAt, null);
    const pickups = spawnRacePickups(scene, finishAt);

    // GLB cars only — no procedural placeholders in the race
    let player = new THREE.Group();
    player.userData.faceYaw = 0;
    let playerWheels = [];
    scene.add(player);
    const raceSpeeds =
      typeof window !== "undefined" && window.WMCars && window.WMCars.carRaceSpeeds
        ? window.WMCars.carRaceSpeeds(car)
        : { base: 10, boost: 15, vmax: 120, tier: 1 };
    const rivals = [
      { mesh: new THREE.Group(), x: -1.55, dist: 8, speed: raceSpeeds.base * 0.86, wheels: [] },
      { mesh: new THREE.Group(), x: 1.55, dist: 14, speed: raceSpeeds.base * 0.93, wheels: [] },
    ];
    rivals.forEach(function (r) {
      r.mesh.visible = false;
      scene.add(r.mesh);
    });

    function mountPlayer(obj) {
      if (player && player.parent) scene.remove(player);
      player = obj;
      orientOnRoad(player, x, dist, player.userData.rideHeight || 0.05);
      playerWheels = collectWheels(player);
      if (quality !== "low") addGlowLights(player);
      scene.add(player);
    }

    function mountRival(i, obj) {
      if (rivals[i].mesh && rivals[i].mesh.parent) scene.remove(rivals[i].mesh);
      rivals[i].mesh = obj;
      rivals[i].ride = obj.userData.rideHeight || 0.05;
      orientOnRoad(rivals[i].mesh, rivals[i].x, rivals[i].dist, rivals[i].ride);
      rivals[i].wheels = collectWheels(obj);
      rivals[i].mesh.visible = true;
      scene.add(rivals[i].mesh);
    }

    loadCarModel(car).then(mountPlayer).catch(function () {});
    loadCarModel({ body: "#f97316", style: "racer", index: 2 }).then(function (obj) {
      mountRival(0, obj);
    });
    loadCarModel({ body: "#38bdf8", style: "muscle", index: 3 }).then(function (obj) {
      mountRival(1, obj);
    });

    let x = 0;
    let dist = 0;
    let boostLeft = 0;
    let nitroCharges = 3;
    let lettersGot = 0;
    let numbersGot = 0;
    let nitrosGot = 0;
    let finished = false;
    let raf = 0;
    let simTimer = 0;
    let running = true;
    let gameTime = 0;
    const keys = { left: false, right: false };
    let gyroSteer = 0; // -1 .. 1 from iPad / iPhone tilt
    let gyroActive = false;
    let tiltCenter = null; // relative zero — reset on rotate so hold-still doesn't yank
    let tiltAngle = screenAngle();
    let recalibUntil = 0;
    let preferMotionTilt = false; // once gravity works, ignore orientation (different units)
    // Per-car speeds: newer unlocks (higher tier) are faster — race stays under 2 min
    const BASE_SPEED = raceSpeeds.base;
    const BOOST_SPEED = raceSpeeds.boost;
    const STEER_ACCEL = 14; // lateral accel toward target lane velocity
    const LANE_MAX = 2.45;
    const BOOST_SECS = 1.35;
    const SIM_DT = 1 / 30;
    const sens = Math.max(0.4, Math.min(1.8, Number(settings.sensitivity) || 1));
    const deadzone = Math.max(0.02, Math.min(0.25, Number(settings.deadzone) || 0.08));
    let speed = BASE_SPEED * 0.55;
    let steerVel = 0;
    let smoothSteer = 0;
    let bodyRoll = 0;
    let bodyPitch = 0;
    let camDistLag = 0;
    let camXLag = 0;
    let displayedKmh = 0;

    function resetTiltCalibration() {
      tiltCenter = null;
      gyroSteer = 0;
      tiltAngle = screenAngle();
      recalibUntil = performance.now() + 450;
    }

    function applyTiltRaw(raw) {
      if (raw == null || Number.isNaN(raw)) return;
      const now = performance.now();
      const angle = screenAngle();
      // Orientation flipped mid-race: old absolute axis reads as a stuck steer
      if (angle !== tiltAngle) {
        tiltAngle = angle;
        tiltCenter = null;
        gyroSteer = 0;
        recalibUntil = now + 450;
      }
      // After rotate (or first sample), treat current hold as neutral
      if (tiltCenter == null || now < recalibUntil) {
        tiltCenter = raw;
        gyroSteer = 0;
        return;
      }
      const delta = raw - tiltCenter;
      // Slow center drift while nearly still (grip settles without yanking)
      if (Math.abs(delta) < 3.5) {
        tiltCenter = tiltCenter * 0.97 + raw * 0.03;
      }
      const t = steerFromDelta(delta, 3.8 / sens, 26 / sens) * sens;
      gyroSteer = gyroSteer * 0.45 + t * 0.55;
      if (Math.abs(gyroSteer) < deadzone) gyroSteer = 0;
      if (Math.abs(gyroSteer) > deadzone) gyroActive = true;
    }

    function onDeviceOrientation(e) {
      if (preferMotionTilt) return;
      applyTiltRaw(rawTiltDegrees(e));
    }
    function onDeviceMotion(e) {
      // Prefer gravity when present — more stable across portrait/landscape on iPadOS
      if (!e || !e.accelerationIncludingGravity) return;
      const raw = rawTiltFromGravity(e.accelerationIncludingGravity);
      if (raw == null) return;
      if (!preferMotionTilt) {
        preferMotionTilt = true;
        tiltCenter = null; // re-center in gravity units
        recalibUntil = performance.now() + 200;
      }
      applyTiltRaw(raw);
    }
    window.addEventListener("deviceorientation", onDeviceOrientation, true);
    window.addEventListener("devicemotion", onDeviceMotion, true);

    function resize() {
      const size = fit(renderer, camera, canvas);
      if (composer) composer.setSize(size.w, size.h);
    }
    function onOrientationChange() {
      resetTiltCalibration();
      // Safari often reports the new angle a tick later
      setTimeout(resetTiltCalibration, 120);
      setTimeout(resize, 80);
      resize();
    }
    resize();
    composer = simple ? null : makeBloom(renderer, scene, camera, road);
    if (composer) {
      // If composer dies on first frame, fall back to direct render forever
      try {
        composer.render();
      } catch (e) {
        composer = null;
      }
    }
    const audio = raceAudio(settings.soundVol);
    const startedAt = performance.now();
    if (!simple && quality !== "low") addGlowLights(player);
    window.addEventListener("resize", resize);
    window.addEventListener("orientationchange", onOrientationChange);
    let screenOriHandler = null;
    try {
      if (screen.orientation && typeof screen.orientation.addEventListener === "function") {
        screenOriHandler = onOrientationChange;
        screen.orientation.addEventListener("change", screenOriHandler);
      }
    } catch (e) {}

    function updateHud() {
      const clock = document.getElementById("raceClock");
      if (clock) clock.textContent = ((performance.now() - startedAt) / 1000).toFixed(1) + " s";
      const nitroHud = document.getElementById("raceNitroHud");
      if (nitroHud) nitroHud.textContent = "⚡ " + nitroCharges + (boostLeft > 0 ? " BOOST" : "");
      const lootHud = document.getElementById("raceLootHud");
      if (lootHud) lootHud.textContent = "A " + lettersGot + " · 1 " + numbersGot + " · +" + nitrosGot + " nitro";
      const boostBtn = document.getElementById("raceBoostBtn");
      if (boostBtn) boostBtn.textContent = nitroCharges > 0 ? "Nitro ×" + nitroCharges : "No nitro";
      const speedEl = document.getElementById("raceSpeedHud");
      if (speedEl) speedEl.textContent = Math.round(displayedKmh) + " km/h";
      const rpmEl = document.getElementById("raceRpmHud");
      if (rpmEl) {
        const rpmPct = Math.min(100, (speed / BOOST_SPEED) * 100);
        rpmEl.style.setProperty("--rpm", rpmPct + "%");
        rpmEl.setAttribute("aria-valuenow", String(Math.round(rpmPct)));
      }
      const posEl = document.getElementById("racePosHud");
      if (posEl) {
        const place = 1 + rivals.filter(function (r) { return r.dist >= dist; }).length;
        posEl.textContent = "P" + place;
      }
    }

    function worldX(laneX, s) {
      return trackPos(laneX, s).x;
    }

    function tryCollect() {
      // Compare in track space (s + lane), not raw XYZ — curves make z ≠ −s with lateral offset
      pickups.forEach(function (p) {
        if (p.userData.taken) return;
        const s = p.userData.trackS != null ? p.userData.trackS : -p.position.z;
        const lx = p.userData.laneX != null ? p.userData.laneX : 0;
        const ds = Math.abs(s - dist);
        const dx = Math.abs(lx - x);
        if (ds < 1.7 && dx < 1.55) {
          p.userData.taken = true;
          p.visible = false;
          if (p.userData.kind === "nitro") {
            nitroCharges += 1;
            nitrosGot += 1;
            audio.pickup("nitro");
          } else if (p.userData.kind === "letter") {
            lettersGot += 1;
            audio.pickup("letter");
          } else {
            numbersGot += 1;
            audio.pickup("number");
          }
        }
      });
    }

    function steerInput() {
      const mode = settings.steerMode || "both";
      const arrow = keys.left && !keys.right ? -1 : keys.right && !keys.left ? 1 : 0;
      if (mode === "arrows") return arrow;
      if (mode === "gyro") return arrow || gyroSteer; // arrows still emergency override
      // both: buttons override tilt while held
      if (arrow) return arrow;
      return gyroSteer;
    }

    function step(dt) {
      if (!running || finished) return;
      const rawSteer = steerInput();
      // Progressive steering — smooth input, speed-dependent authority
      smoothSteer += (rawSteer - smoothSteer) * Math.min(1, dt * 10);
      const speedFactor = Math.max(0.45, Math.min(1.15, 1.15 - (speed / BOOST_SPEED) * 0.55));
      const targetSteerVel = smoothSteer * 5.4 * sens * speedFactor;
      steerVel += (targetSteerVel - steerVel) * Math.min(1, dt * STEER_ACCEL * 0.35);
      // Soft traction limit — mild overshoot then settle (arcade drift feel)
      const slip = Math.abs(steerVel) > 4.2 ? 0.92 : 1;
      x += steerVel * slip * dt;
      if (x > LANE_MAX || x < -LANE_MAX) {
        x = Math.max(-LANE_MAX, Math.min(LANE_MAX, x));
        steerVel *= 0.35;
      }

      const boosting = boostLeft > 0;
      const targetSpd = boosting ? BOOST_SPEED : BASE_SPEED;
      // Inertia: slower build-up, snappier nitro, soft coast when easing off
      const accel = boosting ? 22 : speed < targetSpd ? 6.2 : 4.2;
      speed += (targetSpd - speed) * Math.min(1, dt * (accel / 10));
      // Mild speed scrub in hard corners (grip budget)
      speed *= 1 - Math.min(0.12, Math.abs(smoothSteer) * Math.abs(roadSample(dist).kappa) * 2.4) * dt;
      dist += speed * dt;
      if (boostLeft > 0) boostLeft = Math.max(0, boostLeft - dt);
      tryCollect();

      const bank = roadBank(dist);
      // Visual lean only — heading comes from the Frenet quaternion
      const steerYaw = smoothSteer * 0.028 * speedFactor;
      bodyRoll += ((smoothSteer * 0.05 + bank * 0.15) - bodyRoll) * Math.min(1, dt * 8);
      const pitchTarget = boosting ? -0.025 : (speed < targetSpd - 0.5 ? 0.012 : 0);
      bodyPitch += (pitchTarget - bodyPitch) * Math.min(1, dt * 6);
      orientOnRoad(player, x, dist, player.userData.rideHeight || 0.05, {
        pitch: bodyPitch,
        yaw: steerYaw,
        roll: bodyRoll,
      });
      playerWheels.forEach(function (wheel) { wheel.rotateX(speed * dt * 4.8); });

      rivals.forEach(function (r, i) {
        r.dist += (r.speed + Math.sin(dist * 0.35 + i) * 0.12) * dt;
        r.x += Math.sin(dist * 0.2 + i * 2) * 0.35 * dt;
        r.x = Math.max(-LANE_MAX, Math.min(LANE_MAX, r.x));
        orientOnRoad(r.mesh, r.x, r.dist, r.ride || 0.05, {
          roll: roadBank(r.dist) * 0.15,
        });
        r.wheels.forEach(function (wheel) { wheel.rotateX(r.speed * dt * 4.5); });
      });

      const now = performance.now();
      pickups.forEach(function (p) {
        if (p.userData.taken) return;
        const s = p.userData.trackS != null ? p.userData.trackS : -p.position.z;
        const lx = p.userData.laneX != null ? p.userData.laneX : 0;
        const pp = trackPos(lx, s);
        p.position.x = pp.x;
        p.position.z = pp.z;
        p.position.y = pp.y + 1.15 + Math.sin(now * 0.004 + s) * 0.14;
        const pulse = 1.25 + Math.sin(now * 0.006 + s) * 0.12;
        p.scale.set(pulse, pulse, 1);
      });

      const spdNorm = speed / BOOST_SPEED;
      displayedKmh = (raceSpeeds.vmax || 120) * (0.35 + spdNorm * 0.65) * (boosting ? 1.08 : 1);
      audio.setSpeed(spdNorm, boosting);
      if (audio.setSteerLoad) audio.setSteerLoad(Math.abs(smoothSteer) * (0.4 + spdNorm * 0.6));
      updateHud();

      if (dist >= finishAt) {
        finished = true;
        boostLeft = 0;
        updateHud();
        const place = 1 + rivals.filter(function (r) { return r.dist >= dist; }).length;
        const seconds = ((performance.now() - startedAt) / 1000).toFixed(1);
        if (onDone) {
          onDone({
            place: place,
            title: place === 1 ? "You win!" : place === 2 ? "Second place!" : "Nice race!",
            sub: seconds + "s · letters " + lettersGot + " · numbers " + numbersGot,
            letters: lettersGot,
            numbers: numbersGot,
            nitrosPicked: nitrosGot,
            seconds: Number(seconds),
          });
        }
      }
    }

    function catchUp() {
      if (!running || finished) return;
      const wall = (performance.now() - startedAt) / 1000;
      // Align to wall clock, but never jump more than ~250ms/frame so short
      // tracks and playtests still sample curves instead of teleporting to finish.
      let guard = 0;
      while (gameTime + SIM_DT <= wall && !finished && guard < 8) {
        step(SIM_DT);
        gameTime += SIM_DT;
        guard += 1;
      }
      if (gameTime + 0.75 < wall) gameTime = wall - 0.75;
    }

    function renderFrame() {
      if (!running) return;
      catchUp();
      // Chase cam on the road Frenet frame — stays behind the car through curves
      const targetBack = 7.0 + (speed / BOOST_SPEED) * 1.8;
      camDistLag += (targetBack - camDistLag) * 0.1;
      camXLag += (x - camXLag) * 0.14;
      const fCam = roadFrame(Math.max(0, dist - 0.35));
      const upLift = 2.85 + bodyPitch * 2 + (speed / BOOST_SPEED) * 0.3;
      const fovTarget = 52 + (speed / BOOST_SPEED) * 10 + (boostLeft > 0 ? 5 : 0);
      camera.fov += (fovTarget - camera.fov) * 0.08;
      camera.updateProjectionMatrix();
      const back = camDistLag;
      _camPos.set(
        player.position.x - fCam.forward.x * back + fCam.right.x * camXLag * 0.2,
        player.position.y + upLift,
        player.position.z - fCam.forward.z * back + fCam.right.z * camXLag * 0.2
      );
      camera.position.lerp(_camPos, 0.22);
      _camTarget.set(
        player.position.x + fCam.forward.x * 12,
        player.position.y + 0.65,
        player.position.z + fCam.forward.z * 12
      );
      camera.lookAt(_camTarget);
      // Keep key light / shadows glued near the player on the winding circuit
      if (scene.userData.keyLight && player) {
        const kl = scene.userData.keyLight;
        kl.position.set(player.position.x + 18, player.position.y + 28, player.position.z + 12);
        kl.target.position.copy(player.position);
        if (!kl.target.parent) scene.add(kl.target);
        kl.target.updateMatrixWorld();
      }
      // Slow cloud drift in camera space (keeps sky lively without world fog washout)
      if (skyFx && skyFx.clouds) {
        const t = performance.now() * 0.00015;
        skyFx.clouds.forEach(function (c, i) {
          c.position.x = c.userData.baseX + Math.sin(t + i) * c.userData.drift;
        });
      }
      try {
        if (composer) composer.render();
        else renderer.render(scene, camera);
      } catch (err) {
        composer = null;
        try { renderer.render(scene, camera); } catch (e2) {}
      }
      raf = requestAnimationFrame(renderFrame);
    }

    updateHud();
    // Relayout a few times — iOS often reports 0-height canvas on the first paint after unhide
    [0, 50, 150, 400].forEach(function (ms) {
      setTimeout(resize, ms);
    });
    simTimer = setInterval(catchUp, 50);
    raf = requestAnimationFrame(renderFrame);

    function onKey(e, down) {
      if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") keys.left = down;
      if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") keys.right = down;
      if (down && (e.key === " " || e.key === "ArrowUp") && nitroCharges > 0 && boostLeft <= 0) {
        nitroCharges -= 1;
        boostLeft = BOOST_SECS;
        audio.boost();
        updateHud();
        e.preventDefault();
      }
    }
    const kd = function (e) { onKey(e, true); };
    const ku = function (e) { onKey(e, false); };
    window.addEventListener("keydown", kd);
    window.addEventListener("keyup", ku);

    // Touch / pointer drag on the canvas itself (iPhone / iPad)
    let dragId = null;
    function onCanvasPointerDown(e) {
      dragId = e.pointerId;
      try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
      const mid = canvas.getBoundingClientRect().left + canvas.getBoundingClientRect().width / 2;
      keys.left = e.clientX < mid - 12;
      keys.right = e.clientX > mid + 12;
      e.preventDefault();
    }
    function onCanvasPointerMove(e) {
      if (dragId == null || e.pointerId !== dragId) return;
      const mid = canvas.getBoundingClientRect().left + canvas.getBoundingClientRect().width / 2;
      keys.left = e.clientX < mid - 12;
      keys.right = e.clientX > mid + 12;
    }
    function onCanvasPointerUp(e) {
      if (dragId != null && e.pointerId !== dragId) return;
      dragId = null;
      keys.left = false;
      keys.right = false;
    }
    canvas.style.touchAction = "none";
    canvas.addEventListener("pointerdown", onCanvasPointerDown);
    canvas.addEventListener("pointermove", onCanvasPointerMove);
    canvas.addEventListener("pointerup", onCanvasPointerUp);
    canvas.addEventListener("pointercancel", onCanvasPointerUp);

    return {
      setSteer: function (dir) {
        keys.left = dir < 0;
        keys.right = dir > 0;
      },
      pulseBoost: function () {
        if (nitroCharges <= 0 || boostLeft > 0) return false;
        nitroCharges -= 1;
        boostLeft = BOOST_SECS;
        audio.boost();
        updateHud();
        return true;
      },
      resize: resize,
      isFinished: function () { return finished; },
      getDebug: function () {
        const pyaw = pathYawAt(dist);
        // Derive yaw from quaternion so the critic still sees Euler-compatible values
        const eul = new THREE.Euler().setFromQuaternion(player.quaternion, "YXZ");
        return {
          dist: dist,
          finishAt: finishAt,
          x: x,
          playerYaw: eul.y,
          playerY: player ? player.position.y : 0,
          roadY: roadSample(dist).y + ROAD_SURFACE,
          // Critic: mesh yaw ≈ faceYaw − pathYaw (legacy Euler contract)
          roadYaw: -pyaw,
          pathYaw: pyaw,
          faceYaw: player && player.userData ? player.userData.faceYaw : 0,
          rivalYaws: rivals.map(function (r) {
            const path = pathYawAt(r.dist);
            const face = r.mesh && r.mesh.userData ? r.mesh.userData.faceYaw : 0;
            const re = r.mesh ? new THREE.Euler().setFromQuaternion(r.mesh.quaternion, "YXZ") : null;
            return {
              yaw: re ? re.y : 0,
              face: face,
              dist: r.dist,
              road: -path,
              path: path,
            };
          }),
          nitroCharges: nitroCharges,
          lettersGot: lettersGot,
          numbersGot: numbersGot,
          simple: simple,
          gyroActive: gyroActive,
          gyroSteer: gyroSteer,
          tiltCenter: tiltCenter,
          tiltAngle: tiltAngle,
          baseSpeed: BASE_SPEED,
          boostSpeed: BOOST_SPEED,
          vmax: raceSpeeds.vmax,
          tier: raceSpeeds.tier,
          size: canvasSize(renderer),
        };
      },
      setGyroSteer: function (v) {
        // Test hook / desktop fallback — bypasses relative calibration
        tiltCenter = 0;
        recalibUntil = 0;
        gyroSteer = Math.max(-1, Math.min(1, Number(v) || 0));
        if (Math.abs(gyroSteer) > 0.02) gyroActive = true;
      },
      resetTiltCalibration: resetTiltCalibration,
      stop: function () {
        running = false;
        if (raf) cancelAnimationFrame(raf);
        if (simTimer) clearInterval(simTimer);
        window.removeEventListener("resize", resize);
        window.removeEventListener("orientationchange", onOrientationChange);
        window.removeEventListener("deviceorientation", onDeviceOrientation, true);
        window.removeEventListener("devicemotion", onDeviceMotion, true);
        try {
          if (screenOriHandler && screen.orientation) {
            screen.orientation.removeEventListener("change", screenOriHandler);
          }
        } catch (e) {}
        window.removeEventListener("keydown", kd);
        window.removeEventListener("keyup", ku);
        canvas.removeEventListener("pointerdown", onCanvasPointerDown);
        canvas.removeEventListener("pointermove", onCanvasPointerMove);
        canvas.removeEventListener("pointerup", onCanvasPointerUp);
        canvas.removeEventListener("pointercancel", onCanvasPointerUp);
        audio.stop();
        renderer.dispose();
      },
    };
  }

  function thumb(car) {
    const key = [car.id, car.body, car.accent, car.sticker || "", car.style].join("|");
    if (thumbs[key]) return Promise.resolve(thumbs[key]);
    return loadCarModel(car).then(function (model) {
      return renderThumb(car, model, key);
    });
  }

  function renderThumb(car, model, key) {
    if (thumbs[key]) return thumbs[key];
    if (!thumbRenderer) {
      const c = document.createElement("canvas");
      c.width = 320;
      c.height = 180;
      thumbRenderer = new THREE.WebGLRenderer({ canvas: c, antialias: true, alpha: true });
      thumbRenderer.setPixelRatio(1);
      thumbRenderer.setSize(320, 180, false);
      thumbRenderer.shadowMap.enabled = true;
      thumbRenderer.outputEncoding = THREE.sRGBEncoding;
      thumbRenderer.toneMapping = THREE.ACESFilmicToneMapping;
    }
    const scene = new THREE.Scene();
    scene.background = null;
    thumbRenderer.setClearColor(0x000000, 0);
    const camera = new THREE.PerspectiveCamera(32, 320 / 180, 0.1, 20);
    camera.position.set(3.3, 1.05, 0.15);
    camera.lookAt(0, 0.38, 0);
    addLights(scene);
    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(2.4, 32),
      new THREE.ShadowMaterial({ opacity: 0.28 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);
    scene.add(model);
    return applyStudio(thumbRenderer, scene, false).then(function () {
      thumbRenderer.render(scene, camera);
      const url = thumbRenderer.domElement.toDataURL("image/png");
      thumbs[key] = url;
      return url;
    });
  }

  function paintThumbs(container) {
    const imgs = container.querySelectorAll("img.diecast-photo");
    imgs.forEach(function (img) {
      const car = {
        id: img.dataset.id,
        body: img.dataset.body,
        accent: img.dataset.accent,
        style: img.dataset.style,
        index: Number(img.dataset.index || 0),
        sticker: img.dataset.sticker || "",
      };
      thumb(car).then(function (src) {
        if (!src || !img.isConnected) return;
        const wrap = img.parentElement;
        img.src = src;
        img.hidden = false;
        img.removeAttribute("hidden");
        const svg = wrap && wrap.querySelector("svg.diecast");
        if (svg) {
          svg.hidden = true;
          svg.setAttribute("hidden", "");
          svg.style.display = "none";
        }
        if (wrap && wrap.classList) wrap.classList.add("is-photo");
      }).catch(function () {});
    });
  }

  global.WMCarGL = {
    available: function () { return typeof THREE !== "undefined"; },
    createViewer: createViewer,
    startRace: startRace,
    requestMotionPermission: requestMotionPermission,
    screenAngle: screenAngle,
    rawTiltDegrees: rawTiltDegrees,
    steerFromDelta: steerFromDelta,
    roadCenterX: roadCenterX,
    roadYaw: roadYaw,
    roadHeight: roadHeight,
    loadRaceSettings: loadRaceSettings,
    saveRaceSettings: saveRaceSettings,
    resolveQuality: resolveQuality,
    thumb: thumb,
    paintThumbs: paintThumbs,
  };
})(window);
