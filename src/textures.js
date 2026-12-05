import * as THREE from "three";
import { mulberry32 } from "./math.js";

/**
 * Generates brushed directional metal roughness & bump CanvasTextures once at init.
 */
export function createBrushedMetalMaps(seed = 101, vertical = false) {
  const size = 256;
  const rng = mulberry32(seed);

  const cRough = document.createElement("canvas");
  cRough.width = size;
  cRough.height = size;
  const rctx = cRough.getContext("2d");

  const cBump = document.createElement("canvas");
  cBump.width = size;
  cBump.height = size;
  const bctx = cBump.getContext("2d");

  rctx.fillStyle = "#525252";
  rctx.fillRect(0, 0, size, size);
  bctx.fillStyle = "#808080";
  bctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 650; i++) {
    const pos = Math.floor(rng() * size);
    const valR = Math.floor(62 + rng() * 52);
    const valB = Math.floor(110 + rng() * 36);
    const alpha = 0.14 + rng() * 0.25;
    rctx.fillStyle = `rgba(${valR},${valR},${valR},${alpha.toFixed(2)})`;
    bctx.fillStyle = `rgba(${valB},${valB},${valB},${alpha.toFixed(2)})`;
    if (vertical) {
      rctx.fillRect(pos, 0, 1 + Math.floor(rng() * 2), size);
      bctx.fillRect(pos, 0, 1, size);
    } else {
      rctx.fillRect(0, pos, size, 1 + Math.floor(rng() * 2));
      bctx.fillRect(0, pos, size, 1);
    }
  }

  // Fine micro-scratches
  for (let i = 0; i < 45; i++) {
    const x1 = rng() * size;
    const y1 = rng() * size;
    const len = 12 + rng() * 48;
    const ang = (vertical ? Math.PI * 0.5 : 0) + (rng() - 0.5) * 0.22;
    bctx.strokeStyle = `rgba(210,210,210,${(0.08 + rng() * 0.12).toFixed(2)})`;
    bctx.lineWidth = 0.8;
    bctx.beginPath();
    bctx.moveTo(x1, y1);
    bctx.lineTo(x1 + Math.cos(ang) * len, y1 + Math.sin(ang) * len);
    bctx.stroke();
  }

  const roughMap = new THREE.CanvasTexture(cRough);
  roughMap.wrapS = THREE.RepeatWrapping;
  roughMap.wrapT = THREE.RepeatWrapping;
  roughMap.repeat.set(2, 2);

  const bumpMap = new THREE.CanvasTexture(cBump);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(2, 2);

  return { roughMap, bumpMap };
}

/**
 * Generates crisp diagonal machined cutaway hatching bump/roughness map.
 */
export function createMachinedCutMaps(seed = 202) {
  const size = 256;
  const rng = mulberry32(seed);
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d");

  ctx.fillStyle = "#7a7a7a";
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = "rgba(180,180,180,0.22)";
  ctx.lineWidth = 1.2;
  for (let i = -size; i < size * 2; i += 6) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + size, size);
    ctx.stroke();
  }
  for (let i = 0; i < 200; i++) {
    const v = Math.floor(105 + rng() * 45);
    ctx.fillStyle = `rgba(${v},${v},${v},0.16)`;
    ctx.fillRect(rng() * size, rng() * size, 3, 3);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  return tex;
}

/**
 * Generates a subtle matte studio plinth radial + fine grain texture.
 */
export function createPlinthTexture(seed = 303) {
  const size = 512;
  const rng = mulberry32(seed);
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d");

  const g = ctx.createRadialGradient(size / 2, size / 2, 10, size / 2, size / 2, size * 0.5);
  g.addColorStop(0, "#232c3f");
  g.addColorStop(0.55, "#151b27");
  g.addColorStop(1, "#0d1119");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);

  // Subtle concentric technical calibration rings
  ctx.strokeStyle = "rgba(120, 175, 230, 0.08)";
  ctx.lineWidth = 1.5;
  for (const r of [90, 150, 210]) {
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Fine matte grain
  for (let i = 0; i < 1800; i++) {
    const v = Math.floor(18 + rng() * 24);
    ctx.fillStyle = `rgba(${v},${v + 4},${v + 12},0.15)`;
    ctx.fillRect(rng() * size, rng() * size, 2, 2);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Procedural Studio Softbox Environment (PMREM) for crisp metallic reflections.
 */
export function createStudioEnvironment(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x0d121c);

  // Overhead twin studio softboxes
  const softMatWarm = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 2.25, 2.0) });
  const topBox1 = new THREE.Mesh(new THREE.PlaneGeometry(8, 3.2), softMatWarm);
  topBox1.position.set(0, 5.5, 1.5);
  topBox1.rotation.x = Math.PI * 0.45;
  envScene.add(topBox1);

  const topBox2 = new THREE.Mesh(new THREE.PlaneGeometry(6, 2.2), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.7, 1.85, 2.1) }));
  topBox2.position.set(-2.5, 4.5, -2.5);
  topBox2.lookAt(0, 0, 0);
  envScene.add(topBox2);

  // Left cool cyan strip light for sculpted chrome rim
  const leftStrip = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 7), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.9, 1.65, 2.4) }));
  leftStrip.position.set(-6.0, 1.5, 1.2);
  leftStrip.lookAt(0, 1, 0);
  envScene.add(leftStrip);

  // Right warm brass kick panel
  const rightStrip = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 6.5), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.55, 0.85) }));
  rightStrip.position.set(6.0, 1.8, 2.0);
  rightStrip.lookAt(0, 1, 0);
  envScene.add(rightStrip);

  // Subtle floor bounce strip
  const floorBounce = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.32, 0.25, 0.18) }));
  floorBounce.position.set(0, -4.0, 0);
  floorBounce.rotation.x = -Math.PI / 2;
  envScene.add(floorBounce);

  const rt = pmrem.fromScene(envScene, 0.04);
  pmrem.dispose();
  return rt.texture;
}
