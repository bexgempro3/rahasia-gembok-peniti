import * as THREE from "three";
import { PALETTE } from "./palette.js";
import { mulberry32 } from "./math.js";
import { createPlinthTexture, createStudioEnvironment } from "./textures.js";

export function createStudioStage(canvas, width, height) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: "high-performance",
    preserveDrawingBuffer: true,
  });
  renderer.setSize(width, height, false);
  renderer.setPixelRatio(1);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.14;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(PALETTE.bgDeep);
  scene.environment = createStudioEnvironment(renderer);

  // Portrait 9:16 perspective camera (adjusted dynamically by lens/shot)
  const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 45);
  camera.position.set(0.35, 1.45, 5.2);
  camera.lookAt(0, 1.15, 0);

  // =========================================================================
  // 1. STUDIO BACKDROP CYCLORAMA (subtle radial slate glow behind hero)
  // =========================================================================
  const bgCanvas = document.createElement("canvas");
  bgCanvas.width = 512;
  bgCanvas.height = 512;
  const bgCtx = bgCanvas.getContext("2d");
  const bgGrad = bgCtx.createRadialGradient(256, 210, 20, 256, 240, 320);
  bgGrad.addColorStop(0.0, "#253048");
  bgGrad.addColorStop(0.45, "#171d2c");
  bgGrad.addColorStop(1.0, "#0b0e16");
  bgCtx.fillStyle = bgGrad;
  bgCtx.fillRect(0, 0, 512, 512);

  // Subtle architectural blueprint grid lines on backdrop
  bgCtx.strokeStyle = "rgba(110, 165, 230, 0.055)";
  bgCtx.lineWidth = 1;
  for (let i = 0; i <= 512; i += 32) {
    bgCtx.beginPath();
    bgCtx.moveTo(i, 0);
    bgCtx.lineTo(i, 512);
    bgCtx.stroke();
    bgCtx.beginPath();
    bgCtx.moveTo(0, i);
    bgCtx.lineTo(512, i);
    bgCtx.stroke();
  }

  const bgTex = new THREE.CanvasTexture(bgCanvas);
  bgTex.colorSpace = THREE.SRGBColorSpace;
  const bgPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 28),
    new THREE.MeshBasicMaterial({ map: bgTex, depthWrite: false })
  );
  bgPlane.position.set(0, 2.2, -6.5);
  scene.add(bgPlane);

  // =========================================================================
  // 2. MATTE STUDIO PLINTH (y = 0 contact surface)
  // =========================================================================
  const plinthTex = createPlinthTexture(303);
  const plinthMat = new THREE.MeshStandardMaterial({
    map: plinthTex,
    roughness: 0.72,
    metalness: 0.18,
  });
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.65, 0.36, 64), plinthMat);
  plinth.position.set(0, -0.18, 0);
  plinth.receiveShadow = true;
  scene.add(plinth);

  const plinthRim = new THREE.Mesh(
    new THREE.TorusGeometry(3.41, 0.018, 12, 64),
    new THREE.MeshStandardMaterial({ color: PALETTE.plinthRim, metalness: 0.7, roughness: 0.3 })
  );
  plinthRim.rotation.x = Math.PI / 2;
  plinthRim.position.set(0, -0.002, 0);
  scene.add(plinthRim);

  // =========================================================================
  // 3. THREE-POINT STUDIO PRODUCT LIGHTING
  // =========================================================================
  const hemi = new THREE.HemisphereLight(0x5576a8, 0x261d14, 0.42);
  scene.add(hemi);

  // Overhead Key Softbox Light (tight shadow frustum)
  const keyLight = new THREE.DirectionalLight(PALETTE.keyLight, 2.75);
  keyLight.position.set(2.2, 4.8, 4.4);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.near = 1.0;
  keyLight.shadow.camera.far = 14.0;
  keyLight.shadow.camera.left = -2.8;
  keyLight.shadow.camera.right = 2.8;
  keyLight.shadow.camera.top = 4.2;
  keyLight.shadow.camera.bottom = -1.2;
  keyLight.shadow.bias = -0.0004;
  keyLight.shadow.normalBias = 0.025;
  scene.add(keyLight);

  // Cool Cyan Edge Rim Light
  const rimLight = new THREE.DirectionalLight(PALETTE.rimLight, 1.85);
  rimLight.position.set(-4.2, 2.8, -2.6);
  scene.add(rimLight);

  // Warm Front Studio Softbox Fill so closed brass face gleams rich gold (not dark bronze)
  const frontSoftFill = new THREE.DirectionalLight(0xffe9c7, 1.05);
  frontSoftFill.position.set(-1.4, 1.6, 5.2);
  scene.add(frontSoftFill);

  // Subtle Warm Front-Right Specular Glint Light (drifts gently over time)
  const glintLight = new THREE.PointLight(0xffdfaa, 2.1, 14, 1.4);
  glintLight.position.set(1.8, 1.3, 2.8);
  scene.add(glintLight);

  // Subtle Under-Fill so interior chambers stay legible
  const fillLight = new THREE.DirectionalLight(PALETTE.bounceLight, 0.75);
  fillLight.position.set(0.2, -1.6, 3.4);
  scene.add(fillLight);

  // =========================================================================
  // 4. LIVING AMBIENT MOTION: DRIFTING BACKLIT STUDIO DUST MOTES
  // =========================================================================
  const dustCount = 85;
  const dustGeo = new THREE.SphereGeometry(0.012, 6, 6);
  const dustMat = new THREE.MeshBasicMaterial({
    color: 0xcbe4ff,
    transparent: true,
    opacity: 0.36,
  });
  const dustMesh = new THREE.InstancedMesh(dustGeo, dustMat, dustCount);
  dustMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  scene.add(dustMesh);

  const rng = mulberry32(404);
  const dustSeeds = Array.from({ length: dustCount }, () => ({
    x: (rng() - 0.5) * 5.2,
    y: 0.15 + rng() * 3.8,
    z: -1.8 + rng() * 3.6,
    sx: 0.14 + rng() * 0.25,
    sy: 0.18 + rng() * 0.32,
    ph: rng() * Math.PI * 2,
    scale: 0.45 + rng() * 0.95,
  }));

  const dummy = new THREE.Object3D();

  function updateAmbient(t) {
    // Gentle light drift across metallic surfaces
    glintLight.position.x = 1.6 + Math.sin(t * 0.45) * 0.75;
    glintLight.position.y = 1.15 + Math.cos(t * 0.38) * 0.35;

    for (let i = 0; i < dustCount; i++) {
      const d = dustSeeds[i];
      const px = d.x + Math.sin(t * d.sx + d.ph) * 0.22;
      const py = ((d.y + t * 0.055 * d.sy) % 3.9) + 0.1;
      const pz = d.z + Math.cos(t * d.sx * 0.8 + d.ph) * 0.18;
      dummy.position.set(px, py, pz);
      dummy.scale.setScalar(d.scale * (0.75 + 0.25 * Math.sin(t * 1.4 + d.ph)));
      dummy.updateMatrix();
      dustMesh.setMatrixAt(i, dummy.matrix);
    }
    dustMesh.instanceMatrix.needsUpdate = true;
  }

  return {
    renderer,
    scene,
    camera,
    glintLight,
    updateAmbient,
  };
}
