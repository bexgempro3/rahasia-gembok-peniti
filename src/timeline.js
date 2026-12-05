import { LOCK_DIM, PALETTE, requiredLift } from "./palette.js";
import {
  bell,
  clamp,
  easeInOutCubic,
  easeOutBack,
  easeOutCubic,
  impactRing,
  invLerp,
  lerp,
  smoothstep,
  springSettle,
} from "./math.js";

export const DUR = 51.2;
export const NARR_OFFSET = 0.35;

/**
 * Locked picking schedule aligned to audio/subtitles.vtt (+0.35s offset).
 * Binding order (0-based): Pin #3 (2) -> Pin #1 (0) -> Pin #5 (4) -> Pin #2 (1) -> Pin #4 (3).
 * Note: Pin #3 click at 36.28s locks directly onto VTT cue "Klik!" (35.90 + 0.35 = 36.25s).
 */
export const PICKS = [
  { pin: 2, moveStart: 32.15, liftStart: 33.45, clickT: 36.28, dropEnd: 37.35, label: "PIN #3" },
  { pin: 0, moveStart: 38.45, liftStart: 39.00, clickT: 39.60, dropEnd: 40.00, label: "PIN #1" },
  { pin: 4, moveStart: 39.85, liftStart: 40.35, clickT: 40.95, dropEnd: 41.30, label: "PIN #5" },
  { pin: 1, moveStart: 41.15, liftStart: 41.60, clickT: 42.20, dropEnd: 42.55, label: "PIN #2" },
  { pin: 3, moveStart: 42.45, liftStart: 43.05, clickT: 44.20, dropEnd: 45.10, label: "PIN #4", isFinal: true },
];

export const KEY_TIMES = {
  wrenchEnter: 3.15,
  hairpinEnter: 4.35,
  tap1: 4.95,
  tap2: 5.45,
  laserStart: 7.45,
  laserEnd: 8.65,
  shellSlideStart: 8.15,
  shellSlideEnd: 9.55,
  calloutKeyPin: 11.95,
  calloutDriverPin: 13.45,
  shearReveal: 16.35,
  jam1: 18.25,
  jam2: 19.75,
  caliperReveal: 23.35,
  wrenchInsertStart: 25.10,
  wrenchInsertEnd: 25.90,
  torqueStart: 26.20,
  pinBindT: 28.45,
  pickInsertStart: 30.85,
  pickInsertEnd: 31.75,
  turnStart: 46.15,
  turnEnd: 47.45,
  pawlRetractT: 46.85,
  shacklePopT: 47.55,
};

/**
 * Deterministic timeline sound-event array exported to audio/events.json via events.mjs.
 */
export function buildEvents() {
  const ev = [
    // Shot 1: Hook
    { t: 0.45, type: "cam_whoosh", v: 0.45, pan: 0.0 },
    { t: KEY_TIMES.wrenchEnter, type: "tool_whoosh", v: 0.72, pan: -0.3 },
    { t: KEY_TIMES.hairpinEnter, type: "tool_whoosh", v: 0.78, pan: -0.2 },
    { t: KEY_TIMES.tap1, type: "brass_tap", v: 0.92, pan: 0.05 },
    { t: KEY_TIMES.tap2, type: "brass_tap", v: 0.88, pan: 0.08 },

    // Shot 2: Cutaway Reveal
    { t: KEY_TIMES.laserStart, type: "laser_slice", v: 0.85, pan: 0.0 },
    { t: KEY_TIMES.shellSlideStart, type: "shell_slide", v: 0.92, pan: -0.25 },
    { t: 9.65, type: "spring_settle", v: 0.55, pan: 0.0 },
    { t: KEY_TIMES.calloutKeyPin, type: "callout_pop", v: 0.65, pan: -0.15 },
    { t: KEY_TIMES.calloutDriverPin, type: "callout_pop", v: 0.65, pan: 0.15 },

    // Shot 3: Jammed Shear Line
    { t: KEY_TIMES.shearReveal, type: "line_reveal", v: 0.75, pan: 0.0 },
    { t: KEY_TIMES.jam1, type: "jam_clunk", v: 0.96, pan: 0.05 },
    { t: KEY_TIMES.jam2, type: "jam_clunk", v: 0.98, pan: -0.05 },

    // Shot 4: Microscopic Flaw & Torque
    { t: KEY_TIMES.caliperReveal, type: "callout_pop", v: 0.68, pan: 0.0 },
    { t: KEY_TIMES.wrenchInsertStart + 0.25, type: "wrench_insert", v: 0.85, pan: -0.32 },
    { t: KEY_TIMES.torqueStart, type: "torque_creak", v: 0.78, pan: -0.2 },
    { t: KEY_TIMES.pinBindT, type: "pin_bind", v: 0.88, pan: 0.0 },
    { t: KEY_TIMES.pickInsertStart + 0.15, type: "pick_insert", v: 0.82, pan: -0.28 },
  ];

  // Shot 5 & early Shot 6: Pin-by-pin picking sequence
  PICKS.forEach((p, idx) => {
    const pan = clamp(LOCK_DIM.pinX[p.pin] * 0.65, -0.35, 0.35);
    ev.push({ t: p.moveStart + 0.1, type: "pick_scrape", v: 0.52, pan, pin: p.pin });
    ev.push({ t: p.liftStart, type: "pin_lift", v: 0.62, pan, pin: p.pin, dur: p.clickT - p.liftStart });
    if (p.isFinal) {
      ev.push({ t: p.clickT, type: "final_click", v: 1.0, pan: 0.0, step: idx });
    } else {
      ev.push({ t: p.clickT, type: "pin_click", v: 0.95, pan, step: idx });
    }
  });

  // Shot 6: Climax turn & shackle pop
  ev.push({ t: 44.85, type: "cam_whoosh", v: 0.68, pan: 0.0 });
  ev.push({ t: KEY_TIMES.turnStart, type: "cylinder_turn", v: 0.92, pan: 0.0 });
  ev.push({ t: KEY_TIMES.pawlRetractT, type: "pawl_retract", v: 0.88, pan: -0.18 });
  ev.push({ t: KEY_TIMES.shacklePopT, type: "shackle_pop", v: 1.0, pan: 0.05 });
  ev.push({ t: KEY_TIMES.shacklePopT + 0.08, type: "shackle_ring", v: 0.85, pan: 0.12 });

  return ev.sort((a, b) => a.t - b.t);
}

/**
 * Deterministic spark bursts triggered at physical impact/click instants.
 */
const SPARK_BURSTS = [
  { t: KEY_TIMES.tap1, x: -0.18, y: 1.08, z: 0.38, colorHex: PALETTE.brassCutaway },
  { t: KEY_TIMES.tap2, x: -0.14, y: 1.06, z: 0.38, colorHex: PALETTE.brassCutaway },
  { t: KEY_TIMES.jam1, x: 0.0, y: LOCK_DIM.shearY, z: 0.08, colorHex: PALETTE.bindAmber },
  { t: KEY_TIMES.jam2, x: -0.24, y: LOCK_DIM.shearY, z: 0.08, colorHex: PALETTE.bindAmber },
  { t: KEY_TIMES.pinBindT, x: LOCK_DIM.pinX[2], y: LOCK_DIM.shearY, z: 0.08, colorHex: PALETTE.bindAmber },
  ...PICKS.map((p) => ({
    t: p.clickT,
    x: LOCK_DIM.pinX[p.pin],
    y: LOCK_DIM.shearY,
    z: 0.09,
    colorHex: PALETTE.shearEmerald,
  })),
  { t: KEY_TIMES.shacklePopT, x: -0.52, y: 1.88, z: 0.06, colorHex: PALETTE.chromeSteel },
  { t: KEY_TIMES.shacklePopT + 0.04, x: 0.52, y: 1.92, z: 0.06, colorHex: PALETTE.shearEmerald },
];

/**
 * Camera keyframes across Shots 1..6 (portrait 9:16 composition keeping hero in y = 18%-68% safe zone).
 */
const CAM_KEYS = [
  // Shot 1: Hero 3/4 establishing portrait, framed generously with clean top/bottom safe zones
  { t: 0.0, pos: [1.35, 1.95, 7.15], target: [0.0, 1.38, 0.0], fov: 36 },
  { t: 4.5, pos: [0.85, 1.82, 6.75], target: [-0.08, 1.36, 0.0], fov: 36 },
  { t: 7.2, pos: [0.45, 1.62, 6.25], target: [0.0, 1.30, 0.0], fov: 35 },

  // Shot 2: Front-3/4 cutaway reveal -> push into the 5 pin stacks
  { t: 9.6, pos: [0.18, 1.28, 4.85], target: [0.0, 1.04, 0.0], fov: 34 },
  { t: 15.2, pos: [0.06, 1.12, 4.15], target: [0.0, 0.96, 0.0], fov: 33 },

  // Shot 3: Close-up on the 5 pin stacks & jammed Shear Line
  { t: 16.5, pos: [0.0, 1.04, 3.65], target: [0.0, 0.92, 0.0], fov: 31 },
  { t: 21.3, pos: [0.08, 1.02, 3.55], target: [0.0, 0.90, 0.0], fov: 31 },

  // Shot 4: Macro zoom into microscopic gap + Pin #3 + keyway tension wrench
  { t: 22.8, pos: [0.04, 0.96, 2.85], target: [0.0, 0.88, 0.0], fov: 29 },
  { t: 25.0, pos: [-0.26, 0.86, 3.55], target: [-0.22, 0.80, 0.0], fov: 30 },
  { t: 28.4, pos: [-0.04, 0.92, 2.95], target: [0.0, 0.84, 0.0], fov: 29 },
  { t: 31.6, pos: [-0.14, 0.96, 3.62], target: [-0.05, 0.86, 0.0], fov: 31 },

  // Shot 5: Dynamic macro tracking across keyway following the hairpin!
  { t: 33.4, pos: [0.02, 0.94, 3.25], target: [0.0, 0.86, 0.0], fov: 30 },
  { t: 36.6, pos: [0.04, 0.96, 3.15], target: [0.0, 0.88, 0.0], fov: 30 },
  { t: 39.2, pos: [-0.24, 0.96, 3.40], target: [-0.20, 0.88, 0.0], fov: 30 },
  { t: 40.9, pos: [0.24, 0.96, 3.40], target: [0.20, 0.88, 0.0], fov: 30 },
  { t: 42.2, pos: [-0.10, 0.96, 3.35], target: [-0.08, 0.88, 0.0], fov: 30 },

  // Shot 6: Final pin #4 -> swift pull-back & tilt-up for full padlock shackle pop climax!
  { t: 43.3, pos: [0.18, 0.96, 3.10], target: [0.16, 0.88, 0.0], fov: 30 },
  { t: 44.5, pos: [0.14, 1.02, 3.30], target: [0.08, 0.92, 0.0], fov: 30 },
  { t: 46.2, pos: [0.48, 1.78, 6.45], target: [0.0, 1.62, 0.0], fov: 36 },
  { t: 48.2, pos: [0.72, 2.08, 7.55], target: [0.0, 1.88, 0.0], fov: 37 },
  { t: 51.2, pos: [0.92, 2.15, 7.65], target: [0.0, 1.88, 0.0], fov: 37 },
];

function evalCamera(t) {
  let k0 = CAM_KEYS[0];
  let k1 = CAM_KEYS[CAM_KEYS.length - 1];
  for (let i = 0; i < CAM_KEYS.length - 1; i++) {
    if (t >= CAM_KEYS[i].t && t <= CAM_KEYS[i + 1].t) {
      k0 = CAM_KEYS[i];
      k1 = CAM_KEYS[i + 1];
      break;
    }
  }
  const u = k1.t > k0.t ? easeInOutCubic((t - k0.t) / (k1.t - k0.t)) : 0;
  return {
    pos: [lerp(k0.pos[0], k1.pos[0], u), lerp(k0.pos[1], k1.pos[1], u), lerp(k0.pos[2], k1.pos[2], u)],
    target: [lerp(k0.target[0], k1.target[0], u), lerp(k0.target[1], k1.target[1], u), lerp(k0.target[2], k1.target[2], u)],
    fov: lerp(k0.fov, k1.fov, u),
  };
}

/**
 * Pure, order-independent state evaluator at time t (seconds).
 */
export function evaluateState(t) {
  const cam = evalCamera(t);

  // Subtle camera micro-shake on impacts/shackle pop
  let shake = 0;
  shake += Math.abs(impactRing(t - KEY_TIMES.jam1, 36, 14)) * 0.022;
  shake += Math.abs(impactRing(t - KEY_TIMES.jam2, 36, 14)) * 0.025;
  shake += Math.abs(impactRing(t - KEY_TIMES.shacklePopT, 32, 9)) * 0.045;
  cam.pos[0] += Math.sin(t * 73) * shake;
  cam.pos[1] += Math.cos(t * 61) * shake;

  // 1. Cutaway Front Shell & Cyan Scan Laser
  const laserProg = invLerp(KEY_TIMES.laserStart, KEY_TIMES.laserEnd, t);
  const laserAlpha = bell(t, KEY_TIMES.laserStart, KEY_TIMES.laserEnd) * 0.85;
  const laserY = lerp(2.02, -0.05, easeInOutCubic(laserProg));
  const shellSlide = easeInOutCubic(invLerp(KEY_TIMES.shellSlideStart, KEY_TIMES.shellSlideEnd, t));

  // 2. Padlock body physical recoil (taps in Shot 1, jams in Shot 3, shackle pop in Shot 6)
  const bodyRockZ =
    impactRing(t - KEY_TIMES.tap1, 28, 12) * 0.018 +
    impactRing(t - KEY_TIMES.tap2, 28, 12) * 0.022 +
    impactRing(t - KEY_TIMES.jam1, 32, 13) * 0.014 +
    impactRing(t - KEY_TIMES.jam2, 32, 13) * 0.016 -
    impactRing(t - KEY_TIMES.shacklePopT, 16, 4.5) * 0.055;

  const bodyBounceY = Math.max(0, impactRing(t - KEY_TIMES.shacklePopT, 18, 6.5) * 0.045);

  // 3. Cylinder Plug Rotation Angle (around X axis)
  let plugAngle = 0;
  // Shot 3: Two forceful jam attempts against the red driver pins!
  plugAngle += bell(t, KEY_TIMES.jam1 - 0.25, KEY_TIMES.jam1 + 0.35) * 0.085;
  plugAngle += impactRing(t - KEY_TIMES.jam1, 40, 14) * 0.032;
  plugAngle += bell(t, KEY_TIMES.jam2 - 0.25, KEY_TIMES.jam2 + 0.35) * 0.095;
  plugAngle += impactRing(t - KEY_TIMES.jam2, 40, 14) * 0.035;

  // Shot 4: Steady light tension torque (micro-turn until Pin #3 binds)
  const torqueOn = smoothstep(KEY_TIMES.torqueStart, KEY_TIMES.torqueStart + 0.55, t);
  plugAngle += torqueOn * 0.038;

  // Shot 5: Tiny satisfying micro-rotation on every pin click!
  for (const p of PICKS) {
    if (t >= p.clickT) {
      const micro = p.isFinal ? 0.055 : 0.024;
      plugAngle += springSettle(t - p.clickT, 28, 10) * micro;
    }
  }

  // Shot 6: Full 90-degree cylinder rotation!
  const turnProg = easeInOutCubic(invLerp(KEY_TIMES.turnStart, KEY_TIMES.turnEnd, t));
  plugAngle += turnProg * (Math.PI * 0.5 - 0.16);

  // 4. Locking Pawl & Chrome Shackle Pop
  const pawlRetract = easeInOutCubic(invLerp(KEY_TIMES.pawlRetractT, KEY_TIMES.pawlRetractT + 0.55, t));
  const shackleDt = t - KEY_TIMES.shacklePopT;
  const shackleLift = shackleDt > 0 ? clamp(springSettle(shackleDt, 15, 5.2), 0, 1.15) * 0.68 : 0;
  const shackleSwing = shackleDt > 0.12 ? easeOutBack(invLerp(0.12, 0.95, shackleDt), 1.1) * 0.66 : 0;

  // 5. Five Pin Stacks (Key Pin + Driver Pin + Helical Spring)
  const pins = [];
  for (let i = 0; i < 5; i++) {
    const pick = PICKS.find((p) => p.pin === i);
    const req = requiredLift(i);

    let keyLift = 0;
    let driverLift = 0;
    let bindGlow = 0;
    let setGlow = 0;
    let isSet = false;

    // Shot 2: Staggered gentle spring wave when cutaway opens + color highlight pulses
    const waveT = t - (9.55 + i * 0.14);
    if (waveT > 0 && waveT < 1.2) {
      const w = Math.abs(impactRing(waveT, 16, 5.5)) * 0.028;
      keyLift += w;
      driverLift += w;
    }
    if (t > KEY_TIMES.calloutKeyPin && t < KEY_TIMES.calloutKeyPin + 1.2) {
      const b = bell(t, KEY_TIMES.calloutKeyPin, KEY_TIMES.calloutKeyPin + 1.1) * 0.025;
      keyLift += b;
      driverLift += b;
    }

    // Shot 3: Red pins visibly rattle against plug during jam impacts!
    const rattle1 = Math.abs(impactRing(t - KEY_TIMES.jam1, 44 + i * 3, 14)) * 0.018;
    const rattle2 = Math.abs(impactRing(t - KEY_TIMES.jam2, 44 + i * 3, 14)) * 0.022;
    driverLift += rattle1 + rattle2;
    if (t >= KEY_TIMES.jam1 - 0.1 && t <= KEY_TIMES.jam2 + 0.8) {
      bindGlow = Math.max(bindGlow, (bell(t, KEY_TIMES.jam1 - 0.05, KEY_TIMES.jam1 + 0.5) + bell(t, KEY_TIMES.jam2 - 0.05, KEY_TIMES.jam2 + 0.55)) * 0.65);
    }

    // Shot 4: Pin #3 (idx 2) binds visibly under torque!
    if (i === 2 && t >= KEY_TIMES.pinBindT - 0.2 && t < pick.clickT) {
      const bIn = smoothstep(KEY_TIMES.pinBindT - 0.15, KEY_TIMES.pinBindT + 0.35, t);
      bindGlow = Math.max(bindGlow, bIn * (0.65 + 0.25 * Math.sin(t * 7)));
    }
    // Highlight next binding pin briefly right as hairpin approaches it
    if (pick && t >= pick.moveStart && t < pick.clickT) {
      bindGlow = Math.max(bindGlow, smoothstep(pick.moveStart, pick.liftStart, t) * 0.68);
    }

    // Shot 5 & 6: Picking Lift -> Click Trap!
    if (pick) {
      if (t >= pick.liftStart && t < pick.clickT) {
        const u = easeInOutCubic(invLerp(pick.liftStart, pick.clickT, t));
        // Subtle tactile hesitation right before shear line on Pin #3 and final Pin #4
        const lift = req * u;
        keyLift = lift;
        driverLift = lift;
      } else if (t >= pick.clickT) {
        isSet = true;
        // Red driver pin TRAPS cleanly right on the shear ledge (y = shearY + 0.006)!
        // With tiny metallic spring bounce right after clickT!
        const clickBounce = impactRing(t - pick.clickT, 34, 14) * 0.018;
        driverLift = req + 0.008 + Math.max(0, clickBounce);
        // Blue key pin drops back smoothly to keyway floor once hairpin moves away!
        const dropU = easeOutCubic(invLerp(pick.clickT + 0.06, pick.dropEnd, t));
        keyLift = lerp(req, 0, dropU);
        // Emerald flash on set!
        setGlow = Math.exp(-Math.max(0, t - pick.clickT) * 3.8);
      }
    }

    // Slight ambient micro-tremor on springs when cylinder rotates in Shot 6
    const shackleRingVib = impactRing(t - KEY_TIMES.shacklePopT, 28 + i * 4, 6.5) * 0.012;

    const keyY = LOCK_DIM.keywayFloorY + keyLift;
    const driverBase = LOCK_DIM.keywayFloorY + LOCK_DIM.keyPinLen[i] + 0.004;
    const driverY = driverBase + driverLift + (isSet ? Math.max(0, shackleRingVib) : 0);

    pins.push({
      keyY,
      driverY,
      springBottomY: driverY + LOCK_DIM.driverPinLen - 0.01,
      bindGlow,
      setGlow,
      isSet,
      keyPulse: bell(t, KEY_TIMES.calloutKeyPin, KEY_TIMES.calloutKeyPin + 1.45),
      driverPulse: bell(t, KEY_TIMES.calloutDriverPin, KEY_TIMES.calloutDriverPin + 1.45),
    });
  }

  // 6. Shear Line Glow
  const shearLineReveal = smoothstep(KEY_TIMES.shearReveal, KEY_TIMES.shearReveal + 0.55, t);
  const allSet = t >= PICKS[4].clickT;
  const shearLineFull = allSet ? smoothstep(PICKS[4].clickT, PICKS[4].clickT + 0.35, t) : 0;
  const shearLineAlpha = clamp(
    shearLineReveal * 0.42 + shearLineFull * 0.58 - smoothstep(47.2, 48.2, t) * 0.75,
    0,
    1
  );

  // 7. L-Shaped Tension Wrench Choreography
  let wrenchPos = [-2.8, 0.35, 0.75];
  let wrenchRotX = 0;
  let wrenchRotY = 0;
  let wrenchRotZ = 0.25;
  let wrenchVisible = t >= KEY_TIMES.wrenchEnter - 0.2;

  if (t < KEY_TIMES.laserStart) {
    // Shot 1: Sweeps smoothly into lower-left foreground showcase pose
    const u = easeOutCubic(invLerp(KEY_TIMES.wrenchEnter, KEY_TIMES.wrenchEnter + 0.85, t));
    const exitU = easeInOutCubic(invLerp(6.4, 7.35, t));
    wrenchPos = [
      lerp(-3.2, -1.25, u) - exitU * 1.9,
      lerp(0.25, 0.72, u) + Math.sin(t * 1.8) * 0.02,
      lerp(1.4, 0.78, u),
    ];
    wrenchRotY = 0.38;
    wrenchRotZ = lerp(0.55, 0.14, u);
  } else if (t < KEY_TIMES.wrenchInsertStart) {
    wrenchVisible = false;
  } else {
    // Shot 4..6: Inserts cleanly into bottom of keyway at (-0.80, plugY, 0.0) and turns with cylinder!
    const ins = easeOutCubic(invLerp(KEY_TIMES.wrenchInsertStart, KEY_TIMES.wrenchInsertEnd, t));
    const pullOut = easeInOutCubic(invLerp(48.3, 49.4, t));
    wrenchPos = [
      lerp(-1.95, -0.80, ins) - pullOut * 1.2,
      LOCK_DIM.plugY,
      0.01,
    ];
    wrenchRotX = plugAngle;
    wrenchRotY = 0;
    wrenchRotZ = 0;
  }

  // 8. Bent Hairpin / Peniti Choreography
  let hpPos = [-3.2, 1.15, 0.85];
  let hpRotZ = 0;
  let hpRotY = 0;
  let hpVisible = t >= KEY_TIMES.hairpinEnter - 0.2;

  if (t < KEY_TIMES.laserStart) {
    // Shot 1: Glides prominently in from left in clear silhouette and taps the brass padlock front twice!
    const enter = easeOutCubic(invLerp(KEY_TIMES.hairpinEnter, KEY_TIMES.tap1 - 0.15, t));
    const exit = easeInOutCubic(invLerp(6.2, 7.25, t));
    const tap1Swing = bell(t, KEY_TIMES.tap1 - 0.16, KEY_TIMES.tap1 + 0.16);
    const tap2Swing = bell(t, KEY_TIMES.tap2 - 0.16, KEY_TIMES.tap2 + 0.16);
    const tapPush = (tap1Swing + tap2Swing) * 0.22;

    hpPos = [
      lerp(-2.5, 0.22, enter) + tapPush * 0.25 - exit * 2.6,
      lerp(1.45, 1.12, enter) - tapPush * 0.18,
      lerp(1.15, 0.62, enter) - tapPush * 0.28,
    ];
    hpRotY = 0.28;
    hpRotZ = -0.18 - (tap1Swing + tap2Swing) * 0.16;
  } else if (t < KEY_TIMES.pickInsertStart) {
    hpVisible = false;
  } else if (t < PICKS[0].moveStart) {
    // Inserts straight into the brass keyway channel from left
    const ins = easeOutCubic(invLerp(KEY_TIMES.pickInsertStart, KEY_TIMES.pickInsertEnd, t));
    hpPos = [lerp(-2.1, -0.72, ins), LOCK_DIM.keywayFloorY - 0.015, 0.03];
    hpRotZ = 0.0;
  } else if (t < 45.85) {
    // Shot 5 & early Shot 6: Precisely tracks beneath each pin in binding order and lifts!
    let tipX = -0.72;
    let tipY = LOCK_DIM.keywayFloorY - 0.015;
    let tiltZ = 0;

    let prevX = -0.72;
    for (let k = 0; k < PICKS.length; k++) {
      const p = PICKS[k];
      const targetX = LOCK_DIM.pinX[p.pin];
      const req = requiredLift(p.pin);

      if (t >= p.moveStart && t < p.liftStart) {
        const u = easeInOutCubic(invLerp(p.moveStart, p.liftStart, t));
        tipX = lerp(prevX, targetX, u);
        tipY = LOCK_DIM.keywayFloorY - 0.015;
        tiltZ = -0.025;
        break;
      } else if (t >= p.liftStart && t < p.clickT) {
        const u = easeInOutCubic(invLerp(p.liftStart, p.clickT, t));
        tipX = targetX;
        tipY = LOCK_DIM.keywayFloorY + req * u - 0.008;
        tiltZ = u * 0.085;
        break;
      } else if (t >= p.clickT && (k === PICKS.length - 1 || t < PICKS[k + 1].moveStart)) {
        const dropU = easeOutCubic(invLerp(p.clickT + 0.05, p.dropEnd, t));
        tipX = targetX;
        tipY = LOCK_DIM.keywayFloorY + lerp(req, -0.015, dropU);
        tiltZ = lerp(0.085, -0.01, dropU);
        // Withdraw smoothly right after final Pin #4 clicks!
        if (p.isFinal && t > 44.7) {
          const outU = easeInOutCubic(invLerp(44.7, 45.75, t));
          tipX = lerp(targetX, -2.35, outU);
          tipY = LOCK_DIM.keywayFloorY - 0.015;
          tiltZ = 0;
        }
        break;
      }
      prevX = targetX;
    }

    hpPos = [tipX, tipY, 0.03];
    hpRotZ = tiltZ;
  } else {
    hpVisible = false;
  }

  // 9. 2D Technical HUD Overlay Visibility Signals
  const setCount = PICKS.filter((p) => t >= p.clickT).length;
  const hud = {
    titleAlpha: bell(t, 0.35, 6.2) * 1.0,
    calloutKeyPinAlpha: bell(t, KEY_TIMES.calloutKeyPin - 0.15, KEY_TIMES.calloutKeyPin + 2.3),
    calloutDriverPinAlpha: bell(t, KEY_TIMES.calloutDriverPin - 0.15, KEY_TIMES.calloutDriverPin + 2.1),
    shearLabelAlpha: clamp(smoothstep(KEY_TIMES.shearReveal, KEY_TIMES.shearReveal + 0.4, t) - smoothstep(22.0, 22.7, t), 0, 1),
    caliperAlpha: bell(t, KEY_TIMES.caliperReveal - 0.2, 26.2),
    torqueAlpha: bell(t, KEY_TIMES.torqueStart - 0.1, 30.8),
    bindBadgeAlpha: bell(t, KEY_TIMES.pinBindT - 0.1, 33.4),
    progressAlpha: clamp(smoothstep(32.0, 32.6, t) - smoothstep(46.2, 47.0, t), 0, 1),
    unlockedAlpha: smoothstep(KEY_TIMES.shacklePopT + 0.15, KEY_TIMES.shacklePopT + 0.65, t),
    setFlags: [0, 1, 2, 3, 4].map((idx) => {
      const p = PICKS.find((x) => x.pin === idx);
      if (t >= p.clickT) return "set";
      if ((idx === 2 && t >= KEY_TIMES.pinBindT) || (t >= p.moveStart && t < p.clickT)) return "bind";
      return "locked";
    }),
    setCount,
  };

  return {
    t,
    cam,
    laserY,
    laserAlpha,
    shellSlide,
    bodyRockZ,
    bodyBounceY,
    plugAngle,
    pawlRetract,
    shackleLift,
    shackleSwing,
    pins,
    shearLineAlpha,
    shearLineFull,
    wrench: {
      pos: wrenchPos,
      rotX: wrenchRotX,
      rotY: wrenchRotY,
      rotZ: wrenchRotZ,
      torqueGlow: torqueOn * (1 - smoothstep(46.5, 47.6, t)),
      visible: wrenchVisible,
    },
    hairpin: {
      pos: hpPos,
      rotY: hpRotY,
      rotZ: hpRotZ,
      visible: hpVisible,
    },
    sparkBursts: SPARK_BURSTS,
    hud,
  };
}
