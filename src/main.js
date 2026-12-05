import { LOCK_DIM, PALETTE } from "./palette.js";
import { createBrushedMetalMaps, createMachinedCutMaps } from "./textures.js";
import { createStudioStage } from "./stage.js";
import { createPadlockAssembly } from "./lockModel.js";
import { createToolsAssembly } from "./toolsModel.js";
import { createOverlay } from "./overlay.js";
import { buildEvents, DUR, evaluateState } from "./timeline.js";

const WIDTH = 720;
const HEIGHT = 1280;

async function boot() {
  await document.fonts.ready;

  let transcriptData = { words: [] };
  try {
    const res = await fetch("audio/transcript.json");
    if (res.ok) transcriptData = await res.json();
  } catch (err) {
    console.warn("Could not load transcript.json:", err);
  }

  const glCanvas = document.getElementById("gl");
  const hudCanvas = document.getElementById("hud");
  glCanvas.width = WIDTH;
  glCanvas.height = HEIGHT;
  hudCanvas.width = WIDTH;
  hudCanvas.height = HEIGHT;

  const stage = createStudioStage(glCanvas, WIDTH, HEIGHT);
  const maps = {
    brassMaps: createBrushedMetalMaps(101, false),
    steelMaps: createBrushedMetalMaps(107, true),
    cutMap: createMachinedCutMaps(202),
  };

  const lock = createPadlockAssembly(maps);
  stage.scene.add(lock.root);

  const tools = createToolsAssembly(maps);
  stage.scene.add(tools.hairpinGroup);
  stage.scene.add(tools.wrenchGroup);

  const overlay = createOverlay(hudCanvas, WIDTH, HEIGHT, transcriptData);

  // Reusable color scratch objects (zero per-frame allocations)
  const colBind = new THREE.Color(PALETTE.bindAmber);
  const colSet = new THREE.Color(PALETTE.shearEmerald);
  const colCyan = new THREE.Color(PALETTE.keyPinCyan);
  const colCoral = new THREE.Color(PALETTE.driverPinCoral);

  window.DUR = DUR;
  window.EV = buildEvents();

  window.render = function render(t) {
    const st = evaluateState(t);

    // 1. Camera
    stage.camera.position.set(st.cam.pos[0], st.cam.pos[1], st.cam.pos[2]);
    if (Math.abs(stage.camera.fov - st.cam.fov) > 0.01) {
      stage.camera.fov = st.cam.fov;
      stage.camera.updateProjectionMatrix();
    }
    stage.camera.lookAt(st.cam.target[0], st.cam.target[1], st.cam.target[2]);

    // 2. Ambient stage life (dust motes + light drift)
    stage.updateAmbient(t);

    // 3. Padlock body recoil + cutaway front shell slide + cyan laser
    lock.root.rotation.z = st.bodyRockZ;
    lock.root.position.y = st.bodyBounceY;

    lock.laserPlane.position.y = st.laserY;
    lock.laserMat.opacity = st.laserAlpha;
    lock.laserPlane.visible = st.laserAlpha > 0.01;

    lock.frontShellGroup.visible = st.shellSlide < 0.995;
    lock.frontShellGroup.position.set(
      -st.shellSlide * 2.55,
      st.shellSlide * 0.14,
      st.shellSlide * 0.95
    );
    lock.frontShellGroup.rotation.y = -st.shellSlide * 0.42;

    // 4. Cylinder plug, locking pawl & chrome shackle
    lock.plugPivot.rotation.x = st.plugAngle;
    lock.lockingPawl.position.x = -0.34 + st.pawlRetract * 0.24;
    lock.shacklePivot.position.y = st.shackleLift;
    lock.shacklePivot.rotation.y = -st.shackleSwing;
    lock.shackleSpring.updateHeight(0.68, 1.06 + st.shackleLift);

    // 5. Five pin stacks + dynamic helical springs
    for (let i = 0; i < 5; i++) {
      const p = st.pins[i];
      lock.keyPins[i].position.y = p.keyY;
      lock.driverPins[i].position.y = p.driverY;
      lock.pinSprings[i].updateHeight(p.springBottomY, LOCK_DIM.chamberTopY);

      // Emissive state highlights (bind amber vs set emerald vs intro pulse)
      lock.keyMats[i].emissive.copy(colCyan);
      lock.keyMats[i].emissiveIntensity = 0.05 + p.keyPulse * 0.45;

      if (p.setGlow > 0.02) {
        lock.driverMats[i].emissive.copy(colSet);
        lock.driverMats[i].emissiveIntensity = p.setGlow * 1.15;
      } else if (p.bindGlow > 0.02) {
        lock.driverMats[i].emissive.copy(colBind);
        lock.driverMats[i].emissiveIntensity = p.bindGlow * 0.95;
      } else if (p.driverPulse > 0.02) {
        lock.driverMats[i].emissive.copy(colCoral);
        lock.driverMats[i].emissiveIntensity = p.driverPulse * 0.48;
      } else {
        lock.driverMats[i].emissiveIntensity = 0.04;
      }

      // Per-pin emerald snap flash ring
      const ring = lock.pinShearGlows[i];
      ring.material.opacity = p.setGlow * 0.92;
      const ringScale = 0.85 + (1 - p.setGlow) * 0.65;
      ring.scale.set(ringScale, ringScale, ringScale);
      ring.visible = p.setGlow > 0.02;
    }

    // 6. Shear Line bar
    lock.shearLineMat.opacity = st.shearLineAlpha;
    lock.shearLineMesh.visible = st.shearLineAlpha > 0.01;
    lock.shearLineMesh.scale.y = 1 + st.shearLineFull * 0.85;

    // 7. Tools (Tension Wrench & Bent Hairpin)
    tools.wrenchGroup.visible = st.wrench.visible;
    tools.wrenchGroup.position.set(st.wrench.pos[0], st.wrench.pos[1], st.wrench.pos[2]);
    tools.wrenchGroup.rotation.set(st.wrench.rotX, st.wrench.rotY, st.wrench.rotZ);
    tools.torqueStripMat.opacity = st.wrench.torqueGlow * 0.78;

    tools.hairpinGroup.visible = st.hairpin.visible;
    tools.hairpinGroup.position.set(st.hairpin.pos[0], st.hairpin.pos[1], st.hairpin.pos[2]);
    tools.hairpinGroup.rotation.set(0, st.hairpin.rotY, st.hairpin.rotZ);

    // 8. Spark particles
    lock.updateSparks(t, st.sparkBursts);

    // 9. Render 3D WebGL2 + 2D HUD Overlay
    stage.renderer.render(stage.scene, stage.camera);
    overlay.renderOverlay(t, st, stage.camera);
  };

  // Render initial hero frame before signaling READY
  window.render(0);
  window.READY = true;
}

import * as THREE from "three";
boot().catch((err) => {
  console.error("Boot failed:", err);
  throw err;
});
