export const PALETTE = {
  bgDeep: 0x0f131c,
  bgMid: 0x1b2232,
  plinth: 0x151a25,
  plinthRim: 0x263044,

  brassExterior: 0xd9a441,
  brassCutaway: 0xebc26b,
  brassPlug: 0xc89234,
  brassDarkCavity: 0x3b2c15,

  chromeSteel: 0xdce4f0,
  gunmetal: 0x4b5568,
  darkSteel: 0x2c3340,
  hairpinBlack: 0x1e222b,

  keyPinCyan: 0x29b6f6,
  driverPinCoral: 0xff5252,
  shearEmerald: 0x22e58b,
  bindAmber: 0xffb300,
  laserCyan: 0x38e8ff,

  keyLight: 0xfff8ee,
  rimLight: 0x7cc8ff,
  bounceLight: 0x6a4e2c,
};

export const CSS_COLORS = {
  white: "#FFFFFF",
  yellowPop: "#FFD600",
  strokeDark: "#0A0D14",
  cyan: "#29B6F6",
  coral: "#FF5252",
  emerald: "#22E58B",
  amber: "#FFB300",
  pillBg: "rgba(15, 19, 28, 0.86)",
  pillBorder: "rgba(255, 255, 255, 0.16)",
};

// Shared mechanical dimensions (macro studio units: padlock body 1.72 x 1.92 x 0.72)
export const LOCK_DIM = {
  bodyW: 1.72,
  bodyH: 1.92,
  bodyD: 0.72,
  plugY: 0.62,
  plugR: 0.24,
  shearY: 0.86, // plugY + plugR
  chamberTopY: 1.62,
  pinRadius: 0.068,
  pinX: [-0.48, -0.24, 0.0, 0.24, 0.48],
  // 5 distinct key pin lengths: rest top sits BELOW shearY (0.86)
  // Rest bottom of key pin rests on keyway floor ~ plugY - 0.14 = 0.48
  keywayFloorY: 0.48,
  keyPinLen: [0.24, 0.30, 0.20, 0.32, 0.26],
  driverPinLen: 0.26,
  // Required lift for each pin so keyPin top reaches shearY (0.86):
  // lift = shearY - (keywayFloorY + keyPinLen[i])
  // => [0.14, 0.08, 0.18, 0.06, 0.12]
  // True binding order for choreography (0-based indices):
  // Pin #3 (idx 2) -> Pin #1 (idx 0) -> Pin #5 (idx 4) -> Pin #2 (idx 1) -> Pin #4 (idx 3)
  bindingOrder: [2, 0, 4, 1, 3],
};

export function requiredLift(i) {
  return LOCK_DIM.shearY - (LOCK_DIM.keywayFloorY + LOCK_DIM.keyPinLen[i]);
}
