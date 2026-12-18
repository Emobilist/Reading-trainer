const CACHE = "words-and-math-v33";
const ASSETS = ["./", "./index.html", "./styles.css", "./app.js", "./curriculum.js", "./levelpacks.js", "./cars.js", "./car-gl.js", "./vendor/cannon.min.js", "./vendor/three.min.js", "./vendor/GLTFLoader.js", "./vendor/DRACOLoader.js", "./vendor/RGBELoader.js", "./vendor/postprocessing/Pass.js", "./vendor/postprocessing/CopyShader.js", "./vendor/postprocessing/LuminosityHighPassShader.js", "./vendor/postprocessing/ShaderPass.js", "./vendor/postprocessing/RenderPass.js", "./vendor/postprocessing/MaskPass.js", "./vendor/postprocessing/EffectComposer.js", "./vendor/postprocessing/UnrealBloomPass.js", "./vendor/postprocessing/SSRShader.js", "./vendor/postprocessing/SSRPass.js", "./vendor/postprocessing/AfterimageShader.js", "./vendor/postprocessing/AfterimagePass.js", "./vendor/draco/draco_decoder.js", "./vendor/draco/draco_decoder.wasm", "./vendor/draco/draco_wasm_wrapper.js", "./models/ferrari.glb", "./models/mid-engine-supercar.glb", "./models/muscle-coupe.glb", "./models/rear-engine-sports-coupe.glb", "./models/boxy-off-roader.glb", "./models/hot-hatchback.glb", "./models/luxury-suv.glb", "./models/sport-sedan.glb", "./models/grand-tourer.glb", "./models/executive-sedan.glb", "./textures/venice_sunset_1k.hdr"];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  event.respondWith(
    fetch(req)
      .then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(req, copy));
        return res;
      })
      .catch(() => caches.match(req))
  );
});
