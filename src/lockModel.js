import * as THREE from "three";
import { LOCK_DIM, PALETTE } from "./palette.js";
import { mulberry32 } from "./math.js";

/**
 * Builds a chamfered rounded-rectangle THREE.Shape centered at (0, cy).
 */
function roundedRectShape(w, h, r, cy = 0) {
  const s = new THREE.Shape();
  const hw = w / 2;
  const hh = h / 2;
  const x0 = -hw, x1 = hw;
  const y0 = cy - hh, y1 = cy + hh;
  s.moveTo(x0 + r, y0);
  s.lineTo(x1 - r, y0);
  s.quadraticCurveTo(x1, y0, x1, y0 + r);
  s.lineTo(x1, y1 - r);
  s.quadraticCurveTo(x1, y1, x1 - r, y1);
  s.lineTo(x0 + r, y1);
  s.quadraticCurveTo(x0, y1, x0, y1 - r);
  s.lineTo(x0, y0 + r);
  s.quadraticCurveTo(x0, y0, x0 + r, y0);
  return s;
}

/**
 * Builds a lathed pin with beveled top and optional cone-tapered bottom tip.
 */
function createPinGeometry(radius, len, taperedBottom = false) {
  const b = 0.014;
  const pts = [];
  if (taperedBottom) {
    const tipH = 0.055;
    pts.push(new THREE.Vector2(0.0, 0.0));
    pts.push(new THREE.Vector2(radius * 0.32, 0.008));
    pts.push(new THREE.Vector2(radius, tipH));
  } else {
    pts.push(new THREE.Vector2(0.0, 0.0));
    pts.push(new THREE.Vector2(radius - b, 0.0));
    pts.push(new THREE.Vector2(radius, b));
  }
  pts.push(new THREE.Vector2(radius, len - b));
  pts.push(new THREE.Vector2(radius - b, len));
  pts.push(new THREE.Vector2(0.0, len));
  return new THREE.LatheGeometry(pts, 28);
}

/**
 * Pre-allocated dynamic helical spring mesh whose wire thickness stays constant
 * as its bottomY/topY height compresses (zero per-frame allocations).
 */
function createDynamicSpring(material, { turns = 6.5, coilR = 0.048, wireR = 0.011, tubularSegs = 84, radialSegs = 7 } = {}) {
  const ringVerts = radialSegs + 1;
  const totalVerts = (tubularSegs + 1) * ringVerts;
  const positions = new Float32Array(totalVerts * 3);
  const normals = new Float32Array(totalVerts * 3);
  const indices = [];

  for (let i = 0; i < tubularSegs; i++) {
    for (let j = 0; j < radialSegs; j++) {
      const a = i * ringVerts + j;
      const b = (i + 1) * ringVerts + j;
      const c = (i + 1) * ringVerts + (j + 1);
      const d = i * ringVerts + (j + 1);
      indices.push(a, b, d, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geo.setAttribute("normal", new THREE.BufferAttribute(normals, 3));
  geo.setIndex(indices);

  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;

  // Precompute trigonometric tables for zero-overhead per-frame updates
  const cosT = new Float32Array(tubularSegs + 1);
  const sinT = new Float32Array(tubularSegs + 1);
  for (let i = 0; i <= tubularSegs; i++) {
    const theta = (i / tubularSegs) * Math.PI * 2 * turns;
    cosT[i] = Math.cos(theta);
    sinT[i] = Math.sin(theta);
  }
  const cosP = new Float32Array(ringVerts);
  const sinP = new Float32Array(ringVerts);
  for (let j = 0; j <= radialSegs; j++) {
    const phi = (j / radialSegs) * Math.PI * 2;
    cosP[j] = Math.cos(phi);
    sinP[j] = Math.sin(phi);
  }

  function updateHeight(bottomY, topY) {
    const h = Math.max(0.08, topY - bottomY);
    const pos = geo.attributes.position.array;
    const norm = geo.attributes.normal.array;
    let idx = 0;
    for (let i = 0; i <= tubularSegs; i++) {
      const u = i / tubularSegs;
      const cy = bottomY + u * h;
      const c = cosT[i];
      const s = sinT[i];
      const cx = c * coilR;
      const cz = s * coilR;
      for (let j = 0; j <= radialSegs; j++) {
        const cp = cosP[j];
        const sp = sinP[j];
        // Radial outward normal = (c, 0, s), vertical normal = (0, 1, 0)
        const nx = c * cp;
        const ny = sp;
        const nz = s * cp;
        pos[idx] = cx + nx * wireR;
        pos[idx + 1] = cy + ny * wireR;
        pos[idx + 2] = cz + nz * wireR;
        norm[idx] = nx;
        norm[idx + 1] = ny;
        norm[idx + 2] = nz;
        idx += 3;
      }
    }
    geo.attributes.position.needsUpdate = true;
    geo.attributes.normal.needsUpdate = true;
  }

  updateHeight(1.0, 1.6);
  return { mesh, updateHeight };
}

export function createPadlockAssembly(maps) {
  const root = new THREE.Group();

  // Shared PBR Materials
  const brassExteriorMat = new THREE.MeshStandardMaterial({
    color: PALETTE.brassExterior,
    metalness: 0.88,
    roughness: 0.28,
    roughnessMap: maps.brassMaps.roughMap,
    bumpMap: maps.brassMaps.bumpMap,
    bumpScale: 0.008,
  });

  const brassCutMat = new THREE.MeshStandardMaterial({
    color: PALETTE.brassCutaway,
    metalness: 0.82,
    roughness: 0.34,
    bumpMap: maps.cutMap,
    bumpScale: 0.012,
  });

  const brassCavityMat = new THREE.MeshStandardMaterial({
    color: PALETTE.brassDarkCavity,
    metalness: 0.65,
    roughness: 0.58,
  });

  const brassPlugMat = new THREE.MeshStandardMaterial({
    color: PALETTE.brassPlug,
    metalness: 0.86,
    roughness: 0.3,
    roughnessMap: maps.brassMaps.roughMap,
  });

  const chromeMat = new THREE.MeshStandardMaterial({
    color: PALETTE.chromeSteel,
    metalness: 0.96,
    roughness: 0.14,
    roughnessMap: maps.steelMaps.roughMap,
  });

  const gunmetalMat = new THREE.MeshStandardMaterial({
    color: PALETTE.gunmetal,
    metalness: 0.8,
    roughness: 0.36,
  });

  const darkSteelMat = new THREE.MeshStandardMaterial({
    color: PALETTE.darkSteel,
    metalness: 0.72,
    roughness: 0.44,
  });

  // =========================================================================
  // 1. BACK PADLOCK BODY (Milled Cutaway Housing)
  // =========================================================================
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  // Rear solid brass slab (z = -0.36 to -0.10)
  const bodyShape = roundedRectShape(LOCK_DIM.bodyW, LOCK_DIM.bodyH, 0.12, LOCK_DIM.bodyH / 2);
  const rearSlabGeo = new THREE.ExtrudeGeometry(bodyShape, {
    depth: 0.24,
    bevelEnabled: true,
    bevelThickness: 0.035,
    bevelSize: 0.035,
    bevelSegments: 4,
    curveSegments: 16,
  });
  rearSlabGeo.translate(0, 0, -0.34);
  const rearSlab = new THREE.Mesh(rearSlabGeo, brassExteriorMat);
  rearSlab.castShadow = true;
  rearSlab.receiveShadow = true;
  bodyGroup.add(rearSlab);

  // Cutaway interior dark backing plate (z = -0.10 to -0.06)
  const cavBack = new THREE.Mesh(new THREE.BoxGeometry(1.48, 1.62, 0.06), brassCavityMat);
  cavBack.position.set(0, 0.96, -0.09);
  cavBack.receiveShadow = true;
  bodyGroup.add(cavBack);

  // Milled Cutaway Front Perimeter Frame (z = -0.08 to +0.02)
  // Bottom solid wall beneath plug
  const bottomWall = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.34, 0.12), brassCutMat);
  bottomWall.position.set(0, 0.17, -0.04);
  bottomWall.castShadow = true;
  bottomWall.receiveShadow = true;
  bodyGroup.add(bottomWall);

  // Top solid bridge (between shackle holes + outer shoulders)
  const topCenterBridge = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.26, 0.12), brassCutMat);
  topCenterBridge.position.set(0, 1.78, -0.04);
  topCenterBridge.castShadow = true;
  topCenterBridge.receiveShadow = true;
  bodyGroup.add(topCenterBridge);

  const topLeftShoulder = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.32, 0.12), brassCutMat);
  topLeftShoulder.position.set(-0.74, 1.74, -0.04);
  bodyGroup.add(topLeftShoulder);

  const topRightShoulder = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.32, 0.12), brassCutMat);
  topRightShoulder.position.set(0.74, 1.74, -0.04);
  bodyGroup.add(topRightShoulder);

  // Left & Right outer side cutaway pillars
  const leftPillar = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.72, 0.12), brassCutMat);
  leftPillar.position.set(-0.78, 1.24, -0.04);
  bodyGroup.add(leftPillar);

  const rightPillar = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.38, 0.12), brassCutMat);
  rightPillar.position.set(0.77, 0.96, -0.04);
  bodyGroup.add(rightPillar);

  // Machined Chamber Divider Ribs separating the 5 pin stacks (z = -0.08..+0.02, y = 0.86..1.66)
  const ribPositionsX = [-0.60, -0.36, -0.12, 0.12, 0.36, 0.60];
  for (let i = 0; i < ribPositionsX.length; i++) {
    const ribW = i === 0 || i === ribPositionsX.length - 1 ? 0.085 : 0.088;
    const rib = new THREE.Mesh(new THREE.BoxGeometry(ribW, 0.80, 0.12), brassCutMat);
    rib.position.set(ribPositionsX[i], 1.26, -0.04);
    rib.castShadow = true;
    rib.receiveShadow = true;
    bodyGroup.add(rib);

    // Subtle dark vertical recess cylinder shadow strictly BEHIND each pin chamber (-Z half only)
    if (i < 5) {
      const recess = new THREE.Mesh(
        new THREE.CylinderGeometry(0.076, 0.076, 0.80, 16, 1, true, Math.PI * 0.5, Math.PI),
        brassCavityMat
      );
      recess.position.set(LOCK_DIM.pinX[i], 1.26, -0.045);
      bodyGroup.add(recess);
    }
  }

  // Spring retention cap strip at chamber top (y = 1.65)
  const capStrip = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.045, 0.14), gunmetalMat);
  capStrip.position.set(0, 1.65, -0.03);
  bodyGroup.add(capStrip);

  // 5 brass chamber plugs visible on top edge + side brass rivets
  const rivetGeo = new THREE.CylinderGeometry(0.028, 0.028, 0.04, 14);
  rivetGeo.rotateZ(Math.PI / 2);
  for (const ry of [0.35, 0.96, 1.56]) {
    const rLeft = new THREE.Mesh(rivetGeo, gunmetalMat);
    rLeft.position.set(-0.87, ry, -0.18);
    bodyGroup.add(rLeft);
    const rRight = new THREE.Mesh(rivetGeo, gunmetalMat);
    rRight.position.set(0.87, ry, -0.18);
    bodyGroup.add(rRight);
  }

  // =========================================================================
  // 2. HARDENED CHROME STEEL SHACKLE + SHACKLE SPRING + LOCKING PAWL
  // =========================================================================
  // Pivot on the right leg axis (x = +0.52) so it lifts AND swings open physically!
  const shacklePivot = new THREE.Group();
  shacklePivot.position.set(0.52, 0.0, -0.12);
  root.add(shacklePivot);

  // Build U-arch curve in shacklePivot local coordinates (right leg at x = 0, left leg at x = -1.04)
  const shacklePts = [];
  // Right long leg: y = 1.05 -> 2.52
  for (let i = 0; i <= 10; i++) {
    shacklePts.push(new THREE.Vector3(0, 1.05 + (i / 10) * 1.47, 0));
  }
  // Semicircular arch centered at (-0.52, 2.52), radius 0.52
  for (let i = 1; i <= 24; i++) {
    const ang = (i / 24) * Math.PI;
    shacklePts.push(new THREE.Vector3(-0.52 + Math.cos(ang) * 0.52, 2.52 + Math.sin(ang) * 0.52, 0));
  }
  // Left short locking leg: y = 2.52 -> 1.38
  for (let i = 1; i <= 10; i++) {
    shacklePts.push(new THREE.Vector3(-1.04, 2.52 - (i / 10) * 1.14, 0));
  }
  const shackleCurve = new THREE.CatmullRomCurve3(shacklePts);
  const shackleGeo = new THREE.TubeGeometry(shackleCurve, 72, 0.125, 24, false);
  const shackleMesh = new THREE.Mesh(shackleGeo, chromeMat);
  shackleMesh.castShadow = true;
  shackleMesh.receiveShadow = true;
  shacklePivot.add(shackleMesh);

  // Rounded end caps on both shackle legs
  const capGeo = new THREE.SphereGeometry(0.125, 20, 12);
  const rightCap = new THREE.Mesh(capGeo, chromeMat);
  rightCap.position.set(0, 1.05, 0);
  shacklePivot.add(rightCap);
  const leftCap = new THREE.Mesh(capGeo, chromeMat);
  leftCap.position.set(-1.04, 1.38, 0);
  shacklePivot.add(leftCap);

  // Dark machined locking notch collar on left shackle leg (where locking pawl seats!)
  const notchRing = new THREE.Mesh(new THREE.CylinderGeometry(0.132, 0.132, 0.11, 20), darkSteelMat);
  notchRing.position.set(-1.04, 1.56, 0);
  shacklePivot.add(notchRing);

  // Right leg bottom compression spring (launches shackle up on unlock!)
  const shackleSpring = createDynamicSpring(chromeMat, { turns: 5.5, coilR: 0.082, wireR: 0.016, tubularSegs: 60, radialSegs: 6 });
  shackleSpring.mesh.position.set(0.52, 0, -0.12);
  shackleSpring.updateHeight(0.68, 1.06);
  root.add(shackleSpring.mesh);

  // Locking Pawl (spring-loaded steel bolt engaging shackle left notch at y = 1.56)
  const lockingPawl = new THREE.Group();
  lockingPawl.position.set(-0.34, 1.56, -0.09);
  root.add(lockingPawl);
  const pawlBody = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.12, 0.14), gunmetalMat);
  pawlBody.castShadow = true;
  lockingPawl.add(pawlBody);
  const pawlNose = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.14, 14), chromeMat);
  pawlNose.rotation.x = Math.PI / 2;
  pawlNose.position.set(-0.13, 0, 0);
  lockingPawl.add(pawlNose);

  // =========================================================================
  // 3. ROTATING BRASS CYLINDER PLUG + ACTUATOR CAM
  // =========================================================================
  const plugPivot = new THREE.Group();
  plugPivot.position.set(-0.08, LOCK_DIM.plugY, -0.02);
  root.add(plugPivot);

  // Half-cutaway horizontal brass cylinder barrel:
  // Rear curved shell (-Z half: theta from 0.52*PI to 1.48*PI) so FRONT (+Z) is 100% OPEN to camera!
  // Blue Key Pins, keyway floor, hairpin, and tension wrench stay crystal clear!
  const plugMatDouble = brassPlugMat.clone();
  plugMatDouble.side = THREE.DoubleSide;
  const plugBarrelGeo = new THREE.CylinderGeometry(
    LOCK_DIM.plugR,
    LOCK_DIM.plugR,
    1.44,
    36,
    1,
    true,
    Math.PI * 0.52,
    Math.PI * 0.96
  );
  plugBarrelGeo.rotateZ(Math.PI / 2);
  const plugBarrel = new THREE.Mesh(plugBarrelGeo, plugMatDouble);
  plugBarrel.castShadow = true;
  plugBarrel.receiveShadow = true;
  plugPivot.add(plugBarrel);

  // Machined top & bottom cutaway rim strips of the cylinder plug so its circular profile & rotation read crisply
  const plugTopLip = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.026, 0.06), brassCutMat);
  plugTopLip.position.set(0, LOCK_DIM.plugR - 0.013, -0.02);
  plugPivot.add(plugTopLip);

  const plugBotLip = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.038, 0.14), brassCutMat);
  plugBotLip.position.set(0, -LOCK_DIM.plugR + 0.019, 0.01);
  plugPivot.add(plugBotLip);

  // Subtle horizontal brass divider ribs between key-pin bores inside the plug (machined cutaway look!)
  for (const rx of [-0.52, -0.28, -0.04, 0.20, 0.44, 0.68]) {
    const plugRib = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.42, 0.07), brassCutMat);
    plugRib.position.set(rx, 0.0, -0.055);
    plugPivot.add(plugRib);
  }

  // Machined flat keyway floor rail inside the plug
  const keywayFloor = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.045, 0.15), gunmetalMat);
  keywayFloor.position.set(0, -0.175, 0.02);
  plugPivot.add(keywayFloor);

  // Keyway front escutcheon ring on left face (x = -0.73 in plugPivot local)
  const faceRing = new THREE.Mesh(new THREE.TorusGeometry(LOCK_DIM.plugR * 0.96, 0.035, 14, 32), brassExteriorMat);
  faceRing.rotation.y = Math.PI / 2;
  faceRing.position.set(-0.72, 0, 0);
  plugPivot.add(faceRing);

  const keyholeSlot = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.28, 0.065), darkSteelMat);
  keyholeSlot.position.set(-0.73, 0.0, 0.0);
  plugPivot.add(keyholeSlot);

  // Rear steel actuator cam (rotates with plug to retract locking pawl!)
  const camHub = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.14, 20), gunmetalMat);
  camHub.rotation.z = Math.PI / 2;
  camHub.position.set(0.74, 0, 0);
  plugPivot.add(camHub);

  const camArm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.34, 0.11), chromeMat);
  camArm.position.set(0.75, 0.16, 0);
  plugPivot.add(camArm);

  // =========================================================================
  // 4. FIVE PIN STACKS (BLUE KEY PINS + CORAL DRIVER PINS + HELICAL SPRINGS)
  // =========================================================================
  const keyPins = [];
  const driverPins = [];
  const driverMats = [];
  const keyMats = [];
  const pinSprings = [];
  const pinShearGlows = [];

  const glowRingGeo = new THREE.TorusGeometry(0.088, 0.012, 10, 24);
  glowRingGeo.rotateX(Math.PI / 2);

  for (let i = 0; i < 5; i++) {
    const x = LOCK_DIM.pinX[i];

    const kMat = new THREE.MeshStandardMaterial({
      color: PALETTE.keyPinCyan,
      metalness: 0.52,
      roughness: 0.26,
      emissive: new THREE.Color(PALETTE.keyPinCyan),
      emissiveIntensity: 0.04,
    });
    keyMats.push(kMat);

    const kMesh = new THREE.Mesh(createPinGeometry(LOCK_DIM.pinRadius, LOCK_DIM.keyPinLen[i], true), kMat);
    kMesh.position.set(x, LOCK_DIM.keywayFloorY, -0.01);
    kMesh.castShadow = true;
    kMesh.receiveShadow = true;
    root.add(kMesh);
    keyPins.push(kMesh);

    const dMat = new THREE.MeshStandardMaterial({
      color: PALETTE.driverPinCoral,
      metalness: 0.48,
      roughness: 0.28,
      emissive: new THREE.Color(PALETTE.bindAmber),
      emissiveIntensity: 0.0,
    });
    driverMats.push(dMat);

    const dMesh = new THREE.Mesh(createPinGeometry(LOCK_DIM.pinRadius, LOCK_DIM.driverPinLen, false), dMat);
    dMesh.position.set(x, LOCK_DIM.keywayFloorY + LOCK_DIM.keyPinLen[i] + 0.004, -0.01);
    dMesh.castShadow = true;
    dMesh.receiveShadow = true;
    root.add(dMesh);
    driverPins.push(dMesh);

    const sp = createDynamicSpring(chromeMat, { turns: 6.5, coilR: 0.048, wireR: 0.011, tubularSegs: 76, radialSegs: 6 });
    sp.mesh.position.set(x, 0, -0.01);
    sp.updateHeight(dMesh.position.y + LOCK_DIM.driverPinLen, LOCK_DIM.chamberTopY);
    root.add(sp.mesh);
    pinSprings.push(sp);

    // Emerald alignment flash ring at Shear Line for each pin
    const ringMat = new THREE.MeshBasicMaterial({
      color: PALETTE.shearEmerald,
      transparent: true,
      opacity: 0.0,
    });
    const ring = new THREE.Mesh(glowRingGeo, ringMat);
    ring.position.set(x, LOCK_DIM.shearY, 0.02);
    root.add(ring);
    pinShearGlows.push(ring);
  }

  // Horizontal Glowing Shear Line bar along y = LOCK_DIM.shearY
  const shearLineMat = new THREE.MeshBasicMaterial({
    color: PALETTE.shearEmerald,
    transparent: true,
    opacity: 0.0,
  });
  const shearLineMesh = new THREE.Mesh(new THREE.BoxGeometry(1.46, 0.016, 0.03), shearLineMat);
  shearLineMesh.position.set(-0.04, LOCK_DIM.shearY, 0.065);
  root.add(shearLineMesh);

  // =========================================================================
  // 5. DETACHABLE FRONT BRASS SHELL + CYAN LASER SCAN PLANE
  // =========================================================================
  const frontShellGroup = new THREE.Group();
  root.add(frontShellGroup);

  const frontSlabGeo = new THREE.ExtrudeGeometry(bodyShape, {
    depth: 0.28,
    bevelEnabled: true,
    bevelThickness: 0.035,
    bevelSize: 0.035,
    bevelSegments: 4,
    curveSegments: 16,
  });
  frontSlabGeo.translate(0, 0, 0.055);
  const frontSlab = new THREE.Mesh(frontSlabGeo, brassExteriorMat);
  frontSlab.castShadow = true;
  frontSlab.receiveShadow = true;
  frontShellGroup.add(frontSlab);

  // Machined inner face of detached shell
  const innerCutPlate = new THREE.Mesh(new THREE.BoxGeometry(1.68, 1.88, 0.02), brassCutMat);
  innerCutPlate.position.set(0, LOCK_DIM.bodyH / 2, 0.03);
  frontShellGroup.add(innerCutPlate);

  // Embossed horizontal decorative grip bands on front brass exterior
  for (const gy of [0.36, 0.50, 1.42, 1.56]) {
    const band = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.035, 0.03), brassPlugMat);
    band.position.set(0, gy, 0.365);
    frontShellGroup.add(band);
  }

  // Engraved metallic badge medallion on front shell center
  const badgeOuter = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.025, 32), brassPlugMat);
  badgeOuter.rotation.x = Math.PI / 2;
  badgeOuter.position.set(0, 0.96, 0.365);
  frontShellGroup.add(badgeOuter);

  const badgeInner = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.032, 32), darkSteelMat);
  badgeInner.rotation.x = Math.PI / 2;
  badgeInner.position.set(0, 0.96, 0.366);
  frontShellGroup.add(badgeInner);

  const badgeKeyIcon = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.04, 18), brassCutMat);
  badgeKeyIcon.rotation.x = Math.PI / 2;
  badgeKeyIcon.position.set(0, 1.01, 0.37);
  frontShellGroup.add(badgeKeyIcon);

  const badgeKeyStem = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.13, 0.04), brassCutMat);
  badgeKeyStem.position.set(0, 0.91, 0.37);
  frontShellGroup.add(badgeKeyStem);

  // Cyan laser scan beam for Shot 1->2 cutaway transition
  const laserMat = new THREE.MeshBasicMaterial({
    color: PALETTE.laserCyan,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const laserPlane = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.045, 0.96), laserMat);
  laserPlane.position.set(0, 2.0, 0.02);
  root.add(laserPlane);

  // =========================================================================
  // 6. METALLIC SPARK / BRASS DUST PUFF INSTANCED PARTICLES (48 sparks)
  // =========================================================================
  const sparkCount = 48;
  const sparkGeo = new THREE.OctahedronGeometry(0.016, 0);
  const sparkMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.9,
  });
  const sparkMesh = new THREE.InstancedMesh(sparkGeo, sparkMat, sparkCount);
  sparkMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  root.add(sparkMesh);

  const sparkRng = mulberry32(909);
  const sparkMeta = Array.from({ length: sparkCount }, () => ({
    vx: (sparkRng() - 0.5) * 0.95,
    vy: 0.25 + sparkRng() * 0.95,
    vz: 0.2 + sparkRng() * 0.85,
    spin: (sparkRng() - 0.5) * 12,
    size: 0.55 + sparkRng() * 0.85,
  }));

  const dummy = new THREE.Object3D();
  const tmpColor = new THREE.Color();

  /**
   * Updates deterministic burst sparks from a list of { t, x, y, z, colorHex } impulses.
   */
  function updateSparks(currentTime, bursts) {
    let idx = 0;
    const perBurst = 8;
    for (let b = 0; b < bursts.length && idx < sparkCount; b++) {
      const burst = bursts[b];
      const dt = currentTime - burst.t;
      if (dt < 0 || dt > 0.65) continue;
      tmpColor.setHex(burst.colorHex);
      for (let k = 0; k < perBurst && idx < sparkCount; k++) {
        const m = sparkMeta[idx];
        const life = dt / 0.65;
        const scale = Math.max(0.0001, (1 - life) * m.size);
        dummy.position.set(
          burst.x + m.vx * dt,
          burst.y + m.vy * dt - 1.35 * dt * dt,
          burst.z + m.vz * dt
        );
        dummy.rotation.set(m.spin * dt, m.spin * dt * 0.7, 0);
        dummy.scale.setScalar(scale);
        dummy.updateMatrix();
        sparkMesh.setMatrixAt(idx, dummy.matrix);
        sparkMesh.setColorAt(idx, tmpColor);
        idx++;
      }
    }
    // Hide unused instances cleanly
    dummy.position.set(0, -50, 0);
    dummy.scale.setScalar(0.0001);
    dummy.updateMatrix();
    for (; idx < sparkCount; idx++) {
      sparkMesh.setMatrixAt(idx, dummy.matrix);
    }
    sparkMesh.instanceMatrix.needsUpdate = true;
    if (sparkMesh.instanceColor) sparkMesh.instanceColor.needsUpdate = true;
  }

  return {
    root,
    frontShellGroup,
    laserPlane,
    laserMat,
    shacklePivot,
    shackleSpring,
    lockingPawl,
    plugPivot,
    keyPins,
    driverPins,
    keyMats,
    driverMats,
    pinSprings,
    pinShearGlows,
    shearLineMesh,
    shearLineMat,
    updateSparks,
  };
}
