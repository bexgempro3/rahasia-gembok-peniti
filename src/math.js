export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const clamp = (v, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const invLerp = (a, b, v) => (b === a ? 0 : clamp((v - a) / (b - a)));

export const smoothstep = (e0, e1, x) => {
  const t = invLerp(e0, e1, x);
  return t * t * (3 - 2 * t);
};

export const easeOutCubic = (t) => 1 - Math.pow(1 - clamp(t), 3);
export const easeInCubic = (t) => Math.pow(clamp(t), 3);
export const easeInOutCubic = (t) => {
  const x = clamp(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};

export const easeOutBack = (t, s = 1.45) => {
  const x = clamp(t) - 1;
  return 1 + (s + 1) * x * x * x + s * x * x;
};

/** Damped spring impulse starting at t >= 0 (0 before 0, oscillates and settles to 1). */
export function springSettle(dt, freq = 14, damp = 6.5) {
  if (dt <= 0) return 0;
  return 1 - Math.exp(-damp * dt) * Math.cos(freq * dt);
}

/** Damped pulse ringing around 0 for impact/recoil (0 before 0, peaks quickly, decays to 0). */
export function impactRing(dt, freq = 26, damp = 10) {
  if (dt <= 0) return 0;
  return Math.exp(-damp * dt) * Math.sin(freq * dt);
}

/** Smooth bell pulse between [t0, t1], peak 1 at center. */
export function bell(t, t0, t1) {
  if (t <= t0 || t >= t1) return 0;
  const u = (t - t0) / (t1 - t0);
  return Math.sin(u * Math.PI);
}
