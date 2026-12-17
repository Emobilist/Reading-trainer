/* Photoreal-style die-cast cars, viewer, and race (Three.js) */
(function (global) {
  "use strict";

  const thumbs = {};
  let thumbRenderer = null;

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

  function modelUrl(car) {
    if (car && car.index && car.index % 5 === 0) return EXTRA_MODELS[car.index % EXTRA_MODELS.length];
    return MODEL_BY_STYLE[(car && car.style) || "coupe"] || MODEL_BY_STYLE.coupe;
  }

  function faceYawFor(url) {
    return url.indexOf("ferrari.glb") >= 0 ? 0 : Math.PI;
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
    const box = new THREE.Box3().setFromObject(root);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const longest = Math.max(size.x, size.y, size.z) || 1;
    const scale = 2.4 / longest;
    root.scale.setScalar(scale);
    root.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale);
    const wrap = new THREE.Group();
    wrap.add(root);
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
      wrap.userData.faceYaw = faceYawFor(url);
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

  function addLights(scene) {
    scene.add(new THREE.HemisphereLight(0xf4fbff, 0xc4a574, 0.85));
    const key = new THREE.DirectionalLight(0xfff6e8, 1.35);
    key.position.set(4.5, 7, 3.2);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.near = 1;
    key.shadow.camera.far = 24;
    key.shadow.camera.left = -6;
    key.shadow.camera.right = 6;
    key.shadow.camera.top = 6;
    key.shadow.camera.bottom = -6;
    scene.add(key);
    const fill = new THREE.DirectionalLight(0xb9d7ff, 0.45);
    fill.position.set(-4, 3, -2);
    scene.add(fill);
    const rim = new THREE.PointLight(0xffffff, 0.55, 18);
    rim.position.set(-2, 2.4, 3);
    scene.add(rim);
  }

  function makeRenderer(canvas) {
    const renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: false });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    return renderer;
  }

  function fit(renderer, camera, canvas) {
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(280, Math.floor(rect.width));
    const h = Math.max(180, Math.floor(rect.height));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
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
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#2c3138";
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 900; i++) {
      const shade = 34 + Math.floor(Math.random() * 28);
      ctx.fillStyle = "rgb(" + shade + "," + (shade + 2) + "," + (shade + 4) + ")";
      ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2, 28);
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
    if (!THREE.EffectComposer || !THREE.UnrealBloomPass) return null;
    const size = canvasSize(renderer);
    const composer = new THREE.EffectComposer(renderer);
    composer.addPass(new THREE.RenderPass(scene, camera));
    if (THREE.SSRPass && road) {
      try {
        const ssr = new THREE.SSRPass({
          renderer: renderer,
          scene: scene,
          camera: camera,
          width: size.w,
          height: size.h,
          selects: [road],
        });
        ssr.opacity = 0.35;
        ssr.maxDistance = 12;
        composer.addPass(ssr);
      } catch (e) {}
    }
    composer.addPass(new THREE.UnrealBloomPass(new THREE.Vector2(size.w, size.h), 0.48, 0.35, 0.78));
    if (THREE.AfterimagePass) {
      const blur = new THREE.AfterimagePass();
      blur.uniforms.damp.value = 0.72;
      composer.addPass(blur);
    }
    return composer;
  }

  function makeRacePhysics() {
    if (typeof CANNON === "undefined") return null;
    const world = new CANNON.World();
    world.gravity.set(0, -18, 0);
    world.broadphase = new CANNON.SAPBroadphase(world);
    world.defaultContactMaterial.friction = 0.4;
    const ground = new CANNON.Body({ mass: 0 });
    ground.addShape(new CANNON.Plane());
    ground.quaternion.setFromAxisAngle(new CANNON.Vec3(1, 0, 0), -Math.PI / 2);
    world.addBody(ground);
    [-4.3, 4.3].forEach(function (x) {
      const wall = new CANNON.Body({ mass: 0 });
      wall.addShape(new CANNON.Box(new CANNON.Vec3(0.2, 1, 120)));
      wall.position.set(x, 1, -100);
      world.addBody(wall);
    });
    const chassis = new CANNON.Body({ mass: 180 });
    chassis.addShape(new CANNON.Box(new CANNON.Vec3(0.85, 0.35, 1.7)));
    chassis.position.set(0, 0.9, 0);
    chassis.angularDamping = 0.6;
    const vehicle = new CANNON.RaycastVehicle({
      chassisBody: chassis,
      indexRightAxis: 0,
      indexUpAxis: 1,
      indexForwardAxis: 2,
    });
    const wheel = {
      radius: 0.34,
      directionLocal: new CANNON.Vec3(0, -1, 0),
      suspensionStiffness: 36,
      suspensionRestLength: 0.32,
      frictionSlip: 2.2,
      dampingRelaxation: 2.3,
      dampingCompression: 4.4,
      maxSuspensionForce: 100000,
      rollInfluence: 0.02,
      axleLocal: new CANNON.Vec3(1, 0, 0),
      chassisConnectionPointLocal: new CANNON.Vec3(),
      maxSuspensionTravel: 0.28,
      customSlidingRotationalSpeed: -30,
      useCustomSlidingRotationalSpeed: true,
    };
    [[-0.75, 1.15], [0.75, 1.15], [-0.75, -1.15], [0.75, -1.15]].forEach(function (p) {
      wheel.chassisConnectionPointLocal.set(p[0], -0.1, p[1]);
      vehicle.addWheel(wheel);
    });
    vehicle.addToWorld(world);
    return { world: world, vehicle: vehicle, chassis: chassis };
  }

  function raceAudio() {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return { setSpeed: function () {}, boost: function () {}, stop: function () {} };
    const ctx = new Ctx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sawtooth";
    osc.frequency.value = 70;
    gain.gain.value = 0.03;
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    return {
      setSpeed: function (speed) {
        osc.frequency.setTargetAtTime(60 + speed * 18, ctx.currentTime, 0.08);
      },
      boost: function () {
        const beep = ctx.createOscillator();
        const g = ctx.createGain();
        beep.frequency.value = 220;
        g.gain.value = 0.05;
        beep.connect(g);
        g.connect(ctx.destination);
        beep.start();
        beep.stop(ctx.currentTime + 0.18);
      },
      stop: function () {
        try { osc.stop(); ctx.close(); } catch (e) {}
      },
    };
  }

  function addGlowLights(group) {
    const brake = new THREE.MeshStandardMaterial({ color: 0xff3030, emissive: 0xff2020, emissiveIntensity: 2.4 });
    const head = new THREE.MeshStandardMaterial({ color: 0xfff4cc, emissive: 0xffe08a, emissiveIntensity: 1.8 });
    [[-0.45, 0.38, 1.55], [0.45, 0.38, 1.55]].forEach(function (p) {
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.08, 0.06), head);
      lamp.position.set(p[0], p[1], p[2]);
      group.add(lamp);
    });
    [[-0.45, 0.4, -1.55], [0.45, 0.4, -1.55]].forEach(function (p) {
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 0.06), brake);
      lamp.position.set(p[0], p[1], p[2]);
      group.add(lamp);
    });
  }

  function canvasSize(renderer) {
    const size = renderer.getSize(new THREE.Vector2());
    return { w: Math.max(1, size.x), h: Math.max(1, size.y) };
  }

  function startRace(canvas, car, onDone) {
    const renderer = makeRenderer(canvas);
    renderer.toneMappingExposure = 0.92;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xc9b39a);
    scene.fog = new THREE.Fog(0xc9b39a, 26, 78);
    const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 140);
    addLights(scene);
    applyStudio(renderer, scene, true);
    let composer = null;

    const grass = new THREE.Mesh(
      new THREE.PlaneGeometry(80, 220),
      new THREE.MeshStandardMaterial({ color: 0x4d7a3e, roughness: 0.96 })
    );
    grass.rotation.x = -Math.PI / 2;
    grass.receiveShadow = true;
    scene.add(grass);

    const road = new THREE.Mesh(
      new THREE.PlaneGeometry(7.4, 220),
      new THREE.MeshStandardMaterial({ map: asphaltTexture(), color: 0x9aa3ad, roughness: 0.18, metalness: 0.42 })
    );
    road.rotation.x = -Math.PI / 2;
    road.position.y = 0.01;
    road.receiveShadow = true;
    scene.add(road);

    [-3.35, 3.35].forEach(function (x) {
      const edge = new THREE.Mesh(
        new THREE.PlaneGeometry(0.12, 220),
        new THREE.MeshStandardMaterial({ color: 0xf4f1e8, roughness: 0.55 })
      );
      edge.rotation.x = -Math.PI / 2;
      edge.position.set(x, 0.025, 0);
      scene.add(edge);
    });

    for (let i = 0; i < 40; i++) {
      const dash = new THREE.Mesh(
        new THREE.PlaneGeometry(0.14, 2.1),
        new THREE.MeshStandardMaterial({ color: 0xf2d36b, roughness: 0.5 })
      );
      dash.rotation.x = -Math.PI / 2;
      dash.position.set(0, 0.03, -i * 5.2);
      scene.add(dash);
    }

    const railMat = new THREE.MeshStandardMaterial({ color: 0xb7c0c8, metalness: 0.75, roughness: 0.32 });
    [-4.15, 4.15].forEach(function (x) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.12, 220), railMat);
      rail.position.set(x, 0.62, -100);
      rail.castShadow = true;
      scene.add(rail);
      for (let i = 0; i < 28; i++) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.7, 0.08), railMat);
        post.position.set(x, 0.35, -i * 7.5);
        post.castShadow = true;
        scene.add(post);
      }
    });

    let player = buildCar(car);
    let playerWheels = [];
    scene.add(player);
    const rivals = [
      { mesh: buildCar({ body: "#f97316", accent: "#fff7ed", cabin: "#431407", style: "racer" }), x: -1.6, z: -8, speed: 0.42, wheels: [] },
      { mesh: buildCar({ body: "#38bdf8", accent: "#e0f2fe", cabin: "#0c4a6e", style: "muscle" }), x: 1.6, z: -12, speed: 0.46, wheels: [] },
    ];
    rivals.forEach(function (r) {
      r.mesh.position.set(r.x, 0, r.z);
      scene.add(r.mesh);
    });
    loadCarModel(car).then(function (obj) {
      scene.remove(player);
      player = obj;
      player.rotation.y = player.userData.faceYaw || 0;
      playerWheels = collectWheels(player);
      addGlowLights(player);
      scene.add(player);
    });
    loadCarModel({ body: "#f97316", style: "racer", index: 2 }).then(function (obj) {
      scene.remove(rivals[0].mesh);
      rivals[0].mesh = obj;
      rivals[0].mesh.rotation.y = obj.userData.faceYaw || 0;
      rivals[0].mesh.position.set(rivals[0].x, 0, rivals[0].z);
      rivals[0].wheels = collectWheels(obj);
      scene.add(rivals[0].mesh);
    });
    loadCarModel({ body: "#38bdf8", style: "muscle", index: 3 }).then(function (obj) {
      scene.remove(rivals[1].mesh);
      rivals[1].mesh = obj;
      rivals[1].mesh.rotation.y = obj.userData.faceYaw || 0;
      rivals[1].mesh.position.set(rivals[1].x, 0, rivals[1].z);
      rivals[1].wheels = collectWheels(obj);
      scene.add(rivals[1].mesh);
    });

    let x = 0, dist = 0, boost = 0, finished = false, raf = 0, running = true;
    const keys = { left: false, right: false };
    const finishAt = 90;

    function resize() {
      fit(renderer, camera, canvas);
      if (composer) composer.setSize(canvasSize(renderer).w, canvasSize(renderer).h);
    }
    resize();
    composer = makeBloom(renderer, scene, camera, road);
    const physics = makeRacePhysics();
    const audio = raceAudio();
    const startedAt = performance.now();
    addGlowLights(player);
    window.addEventListener("resize", resize);

    function tick() {
      if (!running) return;
      if (!finished) {
        const spd = 0.55 + (boost > 0 ? 0.28 : 0);
        if (physics) {
          const steer = (keys.left ? 0.38 : 0) + (keys.right ? -0.38 : 0);
          physics.vehicle.setSteeringValue(steer, 0);
          physics.vehicle.setSteeringValue(steer, 1);
          const force = boost > 0 ? -2200 : -1500;
          physics.vehicle.applyEngineForce(force, 2);
          physics.vehicle.applyEngineForce(force, 3);
          physics.world.step(1 / 60);
          x = physics.chassis.position.x;
          dist = Math.max(0, -physics.chassis.position.z);
          player.position.copy(physics.chassis.position);
          player.quaternion.copy(physics.chassis.quaternion);
          player.rotateY(player.userData.faceYaw || 0);
        } else {
          if (keys.left) x -= 0.08;
          if (keys.right) x += 0.08;
          x = Math.max(-2.4, Math.min(2.4, x));
          dist += spd;
          player.position.set(x, 0, -dist);
          player.rotation.y = (player.userData.faceYaw || 0) + (keys.left ? 0.12 : 0) + (keys.right ? -0.12 : 0);
        }
        if (boost > 0) boost--;
        playerWheels.forEach(function (wheel) { wheel.rotateX(spd * 1.8); });
        rivals.forEach(function (r) {
          r.z -= r.speed;
          r.mesh.position.z = r.z;
          r.wheels.forEach(function (wheel) { wheel.rotateX(r.speed * 1.8); });
        });
        camera.fov = boost > 0 ? 62 : 55;
        camera.updateProjectionMatrix();
        audio.setSpeed(spd + (boost > 0 ? 0.3 : 0));
        const clock = document.getElementById("raceClock");
        if (clock) clock.textContent = ((performance.now() - startedAt) / 1000).toFixed(1) + " s";
        if (dist >= finishAt) {
          finished = true;
          const place = 1 + rivals.filter(function (r) { return -r.z >= dist; }).length;
          if (onDone) {
            onDone({
              place: place,
              title: place === 1 ? "You win!" : place === 2 ? "Second place!" : "Nice race!",
              sub: "Tap Done when ready",
            });
          }
        }
      }
      camera.position.set(x * 0.35, 2.15, -dist + 6.4);
      camera.lookAt(x, 0.45, -dist - 4);
      if (composer) composer.render();
      else renderer.render(scene, camera);
      raf = requestAnimationFrame(tick);
    }
    tick();

    function onKey(e, down) {
      if (e.key === "ArrowLeft" || e.key === "a") keys.left = down;
      if (e.key === "ArrowRight" || e.key === "d") keys.right = down;
    }
    const kd = function (e) { onKey(e, true); };
    const ku = function (e) { onKey(e, false); };
    window.addEventListener("keydown", kd);
    window.addEventListener("keyup", ku);

    return {
      setSteer: function (dir) {
        keys.left = dir < 0;
        keys.right = dir > 0;
      },
      pulseBoost: function () { boost = 36; audio.boost(); },
      isFinished: function () { return finished; },
      stop: function () {
        running = false;
        if (raf) cancelAnimationFrame(raf);
        window.removeEventListener("resize", resize);
        window.removeEventListener("keydown", kd);
        window.removeEventListener("keyup", ku);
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
        img.src = src;
      });
    });
  }

  global.WMCarGL = {
    available: function () { return typeof THREE !== "undefined"; },
    createViewer: createViewer,
    startRace: startRace,
    thumb: thumb,
    paintThumbs: paintThumbs,
  };
})(window);
