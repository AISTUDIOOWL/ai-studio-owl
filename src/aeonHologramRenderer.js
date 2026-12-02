import {
  Box3, DirectionalLight, Group, HemisphereLight, LoadingManager,
  PerspectiveCamera, Scene, Vector3, WebGLRenderer,
} from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

function getMaterials(model) {
  const materials = new Set();
  model.traverse((object) => {
    if (!object.isMesh) return;
    for (const material of [object.material].flat()) materials.add(material);
  });
  return materials;
}

function disposeModel(model) {
  const textures = new Set();
  const bitmaps = new Set();
  const geometries = new Set();
  model.traverse((object) => {
    if (object.isMesh) geometries.add(object.geometry);
  });
  for (const geometry of geometries) geometry.dispose();
  for (const material of getMaterials(model)) {
    for (const value of Object.values(material)) {
      if (value?.isTexture) textures.add(value);
    }
    material.dispose();
  }
  for (const texture of textures) {
    bitmaps.add(texture.source.data);
    texture.dispose();
  }
  for (const bitmap of bitmaps) bitmap?.close?.();
  model.removeFromParent();
}

function applyHologram(material, uniforms) {
  material.transparent = true;
  material.depthWrite = true;
  material.customProgramCacheKey = () => "quantum-demo-v2";
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = "varying vec3 vHoloPos;\n" + shader.vertexShader.replace(
      "#include <project_vertex>",
      "#include <project_vertex>\nvHoloPos = (modelMatrix * vec4(transformed, 1.0)).xyz;",
    );
    // Quantum Demo V2 shades the original material before its output is composited.
    shader.fragmentShader = "uniform float uTime, uGlow, uOpacity, uScan; varying vec3 vHoloPos;\n" +
      shader.fragmentShader.replace("#include <opaque_fragment>", `
        float edge = pow(clamp(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), 0.0, 1.0), 2.0);
        float stripe = .86 + .14 * sin(vHoloPos.y * 420.0 - uTime * 4.0);
        float delta = (vHoloPos.y - (.1 + 1.8 * (.5 + .5 * sin(uTime * 1.25)))) * 28.0;
        float band = exp(-delta * delta) * uScan;
        outgoingLight = mix(outgoingLight, vec3(.04, .65, .85) * (.5 + length(diffuseColor.rgb) * .4), .65) * stripe
          + vec3(.12, .65, .8) * edge * uGlow + vec3(.4, .9, 1.) * band * (.5 + uGlow);
        diffuseColor.a = uOpacity;
        #include <opaque_fragment>
      `);
  };
}

export function createHologram(root, host, buffer) {
  const lightweight = root.dataset.lite === "true";
  const renderer = new WebGLRenderer({ alpha: true, antialias: !lightweight, powerPreference: "low-power" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, lightweight ? 1.25 : 1.5));
  host.append(renderer.domElement);

  const scene = new Scene();
  const camera = new PerspectiveCamera(36, 1, .01, 100);
  const holder = new Group();
  scene.add(holder, new HemisphereLight(0xbceeff, 0x273b50, 2.1));
  const key = new DirectionalLight(0xc8f6ff, 2.5);
  key.position.set(2, 4, 3);
  scene.add(key);

  const values = Object.fromEntries([...root.querySelectorAll("[data-holo-value]")].map((input) => [input.dataset.holoValue, input]));
  const effects = Object.fromEntries([...root.querySelectorAll("[data-holo-effect]")].map((input) => [input.dataset.holoEffect, input]));
  const uniforms = { uTime: { value: 0 }, uGlow: { value: .5 }, uOpacity: { value: .86 }, uScan: { value: 1 } };
  let model;
  let modelWidth = 0;
  let previousFrame = 0;
  let frame;
  let disposed = false;

  function resize() {
    const width = Math.max(host.clientWidth, 1);
    const height = Math.max(host.clientHeight, 1);
    camera.aspect = width / height;
    const horizontalFit = modelWidth * .58 / (Math.tan(Math.PI / 10) * camera.aspect);
    camera.position.set(0, 1.1, Math.max(3.25, horizontalFit));
    camera.lookAt(0, .95, 0);
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
  }

  function draw(now) {
    const step = previousFrame ? Math.min(.05, (now - previousFrame) / 1000) : 0;
    previousFrame = now;
    const time = uniforms.uTime.value += step * Number(values.speed.value) / 100;
    uniforms.uGlow.value = Number(values.glow.value) / 100;
    uniforms.uOpacity.value = Number(values.opacity.value) / 100;
    uniforms.uScan.value = Number(effects.scan.checked);
    holder.position.y = effects.float.checked ? Math.sin(time * 1.2) * .045 + .07 : 0;
    holder.rotation.y = effects.rotate.checked ? Math.sin(time * .55) * .17 : 0;
    renderer.render(scene, camera);
    frame = requestAnimationFrame(draw);
  }

  const observer = new ResizeObserver(resize);
  const embeddedImages = new Set();
  const manager = new LoadingManager().setURLModifier((url) => {
    if (url.startsWith("blob:")) {
      if (disposed) URL.revokeObjectURL(url);
      else embeddedImages.add(url);
    }
    return url;
  });
  const releaseImageUrls = () => {
    for (const url of embeddedImages) URL.revokeObjectURL(url);
    embeddedImages.clear();
  };
  const ready = new GLTFLoader(manager).parseAsync(buffer, "").then((gltf) => {
    if (disposed) {
      for (const parsed of gltf.scenes) disposeModel(parsed);
      return;
    }
    model = gltf.scene;
    const bounds = new Box3().setFromObject(model);
    const size = bounds.getSize(new Vector3());
    if (!Number.isFinite(size.y) || size.y <= 0) throw new Error("Invalid Aeon model bounds");
    const scale = 1.65 / size.y;
    const center = bounds.getCenter(new Vector3());
    model.scale.multiplyScalar(scale);
    model.position.multiplyScalar(scale).add(new Vector3(-center.x * scale, .13 - bounds.min.y * scale, -center.z * scale));
    modelWidth = size.x * scale;
    for (const material of getMaterials(model)) {
      if (material.isMeshStandardMaterial) applyHologram(material, uniforms);
    }
    holder.add(model);
    observer.observe(host);
    resize();
    draw(performance.now());
  }).finally(releaseImageUrls);

  return {
    ready,
    dispose() {
      disposed = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      releaseImageUrls();
      if (model) disposeModel(model);
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    },
  };
}
