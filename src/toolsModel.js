import * as THREE from "three";
import { PALETTE } from "./palette.js";

/**
 * Builds the bent bobby-pin / hairpin pick (peniti) and L-shaped tension wrench (alat penahan).
 * Pivots are positioned right at their working contact tips so motion inside the keyway is razor-accurate.
 */
export function createToolsAssembly(maps) {
  // =========================================================================
  // 1. BENT HAIRPIN / PENITI PICK
  // Pivot (0,0,0) is at the exact hooked lifting tip that contacts the bottom of each key pin!
  // =========================================================================
  const hairpinGroup = new THREE.Group();

  const blackEnamelMat = new THREE.MeshStandardMaterial({
    color: PALETTE.hairpinBlack,
    metalness: 0.45,
    roughness: 0.22,
  });

  const bareTipMat = new THREE.MeshStandardMaterial({
    color: PALETTE.chromeSteel,
    metalness: 0.96,
    roughness: 0.14,
    roughnessMap: maps.steelMaps.roughMap,
  });

  // Stripped shiny chrome bent hook tip (x = -0.22..+0.02, curved up to y = 0 at tip!)
  const tipCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.24, -0.055, 0),
    new THREE.Vector3(-0.10, -0.055, 0),
    new THREE.Vector3(-0.035, -0.042, 0),
    new THREE.Vector3(0.0, 0.0, 0),
    new THREE.Vector3(0.022, -0.015, 0),
  ]);
  const tipGeo = new THREE.TubeGeometry(tipCurve, 28, 0.016, 12, false);
  const tipMesh = new THREE.Mesh(tipGeo, bareTipMat);
  tipMesh.castShadow = true;
  hairpinGroup.add(tipMesh);

  // Main slender steel shaft extending left out of keyway (x = -0.24 -> -2.25)
  const shaftCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.23, -0.055, 0),
    new THREE.Vector3(-0.95, -0.055, 0),
    new THREE.Vector3(-1.55, -0.055, 0),
    new THREE.Vector3(-1.82, -0.035, 0),
    new THREE.Vector3(-2.15, -0.055, 0),
  ]);
  const shaftGeo = new THREE.TubeGeometry(shaftCurve, 36, 0.017, 12, false);
  const shaftMesh = new THREE.Mesh(shaftGeo, blackEnamelMat);
  shaftMesh.castShadow = true;
  hairpinGroup.add(shaftMesh);

  // Signature hairpin looped bend + wavy upper crimp back at the handle (x = -2.15 -> -1.45)
  const loopCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-2.14, -0.055, 0),
    new THREE.Vector3(-2.26, -0.015, 0),
    new THREE.Vector3(-2.25, 0.045, 0),
    new THREE.Vector3(-2.12, 0.065, 0),
    new THREE.Vector3(-1.96, 0.045, 0),
    new THREE.Vector3(-1.82, 0.072, 0),
    new THREE.Vector3(-1.68, 0.045, 0),
    new THREE.Vector3(-1.54, 0.068, 0),
    new THREE.Vector3(-1.42, 0.045, 0),
  ]);
  const loopGeo = new THREE.TubeGeometry(loopCurve, 44, 0.016, 12, false);
  const loopMesh = new THREE.Mesh(loopGeo, blackEnamelMat);
  loopMesh.castShadow = true;
  hairpinGroup.add(loopMesh);

  // Small protective rubberized ball tip on the back handle end
  const backBead = new THREE.Mesh(new THREE.SphereGeometry(0.024, 12, 10), blackEnamelMat);
  backBead.position.set(-1.41, 0.045, 0);
  hairpinGroup.add(backBead);

  // =========================================================================
  // 2. L-SHAPED TENSION WRENCH (ALAT PENAHAN)
  // Pivot (0,0,0) sits on the cylinder plug rotational axis at keyway mouth (x = -0.80, y = 0.62)!
  // =========================================================================
  const wrenchGroup = new THREE.Group();

  const wrenchSteelMat = new THREE.MeshStandardMaterial({
    color: PALETTE.gunmetal,
    metalness: 0.88,
    roughness: 0.28,
    roughnessMap: maps.steelMaps.roughMap,
  });

  const wrenchHighlightMat = new THREE.MeshStandardMaterial({
    color: 0x9aa8bc,
    metalness: 0.92,
    roughness: 0.22,
  });

  // Short nose blade inserting into bottom of keyway (along +X from 0 to +0.26)
  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.042, 0.022), wrenchHighlightMat);
  nose.position.set(0.12, -0.145, 0.025);
  nose.castShadow = true;
  wrenchGroup.add(nose);

  // 90-degree bent elbow + long torque lever arm extending downward-left out of keyway
  const elbow = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.044, 14), wrenchSteelMat);
  elbow.position.set(-0.02, -0.145, 0.025);
  wrenchGroup.add(elbow);

  const lever = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.96, 0.068), wrenchSteelMat);
  lever.position.set(-0.035, -0.60, 0.06);
  lever.rotation.x = 0.08;
  lever.castShadow = true;
  wrenchGroup.add(lever);

  // Subtle amber glow accent stripe along the torque arm when pressure is applied
  const torqueStripMat = new THREE.MeshBasicMaterial({
    color: PALETTE.bindAmber,
    transparent: true,
    opacity: 0.0,
  });
  const torqueStrip = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.88, 0.016), torqueStripMat);
  torqueStrip.position.set(-0.035, -0.60, 0.098);
  torqueStrip.rotation.x = 0.08;
  wrenchGroup.add(torqueStrip);

  return {
    hairpinGroup,
    wrenchGroup,
    torqueStripMat,
  };
}
