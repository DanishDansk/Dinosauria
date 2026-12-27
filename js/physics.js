// How animals this size can move. Lengths in metres, mass in kg, speed in m/s.
// Sources: stride, foot contact and bounce from Bishop and others 2018 (PLoS ONE) and Alexander 1976 (Nature);
// adult top speed 5 to 11 m/s from Boeye and others 2026 (R. Soc. Open Sci.); about 7.5 m/s from Hirt and others 2017
// and Sellers and others 2017; preferred adult walk 1.28 m/s from van Bijlert and others 2021; quick turns from Snively and others 2019.
import { clamp, lerp, ss, wrap } from "./util.js";
export const g0 = 9.81;
const curve = (P, x, log) => {
  if (x <= P[0][0]) return P[0][1];
  for (let i = 1; i < P.length; i++)
    if (x <= P[i][0]) {
      const [a, b] = P[i - 1],
        [c, d] = P[i],
        t = (Math.log(x) - Math.log(a)) / (Math.log(c) - Math.log(a));
      return log ? Math.exp(lerp(Math.log(b), Math.log(d), t)) : lerp(b, d, t);
    }
  return P.at(-1)[1];
};
// Body mass while growing up. Ends are from published estimates, the middle is filled in between them.
const REXM = [
  [0.6, 1.4],
  [0.75, 2.5],
  [2.5, 40],
  [4, 190],
  [6.5, 850],
  [9, 3000],
  [11, 6200],
  [12.3, 8800],
  [13, 10000],
];
// Top speed: it peaks as a half-grown teenager and falls as weight outgrows muscle.
// The grown end sits at the careful side of the published range: about 20 km/h, the most its leg bones could safely take in Sellers and others 2017.
const REXV = [
  [0.75, 3.1],
  [2.5, 5.3],
  [3, 5.9],
  [5, 7.9],
  [6.5, 8],
  [8, 7.3],
  [10.4, 6.3],
  [12.3, 5.6],
  [13, 5.4],
];
const MASS = {
  liz: [0.42, 0.35],
  frog: [0.13, 0.12],
  mammal: [0.85, 5],
  turtle: [0.5, 9],
  croc: [3, 95],
  lepto: [2, 95],
  trikej: [2.9, 340],
  thes: [3.2, 220],
  orni: [3.6, 160],
  calf: [4.2, 320],
  edmo: [10.6, 5600],
  trike: [7.8, 6500],
  anky: [7, 4800],
  nano: [5.6, 700],
  pachy: [4.5, 450],
  raptor: [2.8, 40],
  anzu: [3.4, 225],
  toro: [8.5, 7800],
  denver: [6, 3000],
  sphae: [2.3, 45],
  pachyj: [2.6, 95],
  trier: [1.3, 5],
  pecti: [1.8, 18],
  eoneo: [2.3, 78],
  avis: [0.5, 1.5],
  broda: [0.8, 2.8],
};
const AG = {
  frog: 1.3,
  mammal: 1.4,
  turtle: 0.5,
  croc: 0.9,
  lepto: 1.05,
  trikej: 0.95,
  edmo: 0.7,
  calf: 0.8,
  trike: 0.8,
  anky: 0.8,
  liz: 1.3,
  raptor: 1.25,
  anzu: 1.1,
  toro: 0.8,
  denver: 0.85,
  sphae: 1.1,
  trier: 1.3,
  pecti: 1.25,
  eoneo: 1.1,
  avis: 1.6,
  broda: 1.2,
};
export const isRex = (k) => k == "rex" || k == "sib" || k == "me";
export const mass = (k, len) => (isRex(k) ? curve(REXM, len, 1) : MASS[k][1] * (len / MASS[k][0]) ** 3);
export const rexTop = (len) => curve(REXV, len),
  rexWalk = (len, hip) => Math.sqrt(g0 * hip) * lerp(0.42, 0.225, ss(1, 11, len)),
  rexTrot = (len, hip) => Math.sqrt(g0 * hip) * lerp(1.12, 0.78, ss(1, 10, len));
/** What the legs can do: push off, brake, corner and swing the body round. */
export function limits(k, len) {
  const m = mass(k, len);
  return {
    m,
    acc: g0 * Math.min(0.56, 0.62 * m ** -0.15),
    brk: g0 * Math.min(0.8, 0.95 * m ** -0.15),
    lat: g0 * Math.min(0.9, 1.15 * m ** -0.1),
    wmax: 7.2 * Math.max(len, 0.8) ** -0.72 * (AG[k] || 1) * (k == "nano" ? 1.1 : 1),
  };
}
/** Moves o (v, yaw, yr) toward a wanted speed and heading, no faster than its body allows. */
export function drive(o, P, dt, tv, ty, vmax, cap = 9) {
  const d = wrap(ty - o.yaw),
    e = Math.abs(d),
    wl = Math.min(P.wmax, cap, P.lat / Math.max(Math.abs(o.v), 0.4)),
    wd = clamp(d * 3.4, -wl, wl),
    aw = P.wmax * 4 * dt;
  o.yr = (o.yr || 0) + clamp(wd - (o.yr || 0), -aw, aw);
  o.yaw = wrap(o.yaw + o.yr * dt);
  const t = e > 0.45 ? Math.max(tv * clamp(1 - (e - 0.45) * 0.5, 0.28, 1), Math.min(tv, 0.2 * vmax)) : tv,
    v0 = o.v;
  if (t > o.v) o.v = Math.min(t, o.v + P.acc * clamp(1.12 - (o.v / Math.max(vmax, 0.1)) ** 2, 0.08, 1) * dt);
  else o.v = Math.max(t, o.v - P.brk * dt);
  o.a = dt > 0 ? (o.v - v0) / dt : 0;
}
/** Slopes: slower uphill, and heavy animals are careful downhill too. */
export const grade = (s, m) =>
  s > 0 ? 1 / (1 + 1.6 * s + 2 * s * s) : 1 / (1 + Math.max(0, -s - 0.12) * (m > 800 ? 1.5 : 0.6));
/** One stride at relative speed u = v / sqrt(g * hip). s: stride in hip heights, du: share of it each foot is down. */
export function stride(u, m, quad) {
  const lm = Math.log10(m),
    ax = 2.3 * Math.max(u, 0.02) ** 0.6;
  let s, du, reach;
  if (quad) {
    s = Math.max(ax, 0.55);
    du = clamp(0.62 * Math.max(u, 0.05) ** -0.2, 0.5, 0.8);
    reach = 0.46;
  } else {
    const bi = (-0.2226 * lm + 1.4957) * u + (-0.1058 * lm + 1.2004);
    s = m > 100 ? Math.sqrt(bi * Math.max(ax, 0.5 * bi)) : bi * 0.6 + ax * 0.4;
    du = clamp(0.5278 * Math.max(u, 0.05) ** -0.3651, m > 1000 ? 0.5 : 0.3, 0.74);
    reach = lerp(0.74, 0.54, ss(1.5, 3.9, lm));
  }
  const dm = quad ? (m > 1000 ? 0.42 : 0.33) : m > 1000 ? 0.5 : 0.3;
  s = Math.min(s, (2 * reach) / dm);
  du = Math.min(du, (2 * reach) / s);
  return { s, du };
}
/** Up and down travel of the body in one step: a vault when walking, a bounce when running. */
export function bounce(u, h, v, s, m, du) {
  const fs = (2 * v) / (s * h) + 1e-3,
    F = (0.853 * u + 0.885) * (m > 1000 ? 0.9 : 1),
    run = Math.min((Math.max(0, F - 1) * g0) / (6.283 * fs) ** 2, 0.045 * h),
    A = Math.min((du * s) / 2, 0.6),
    walk = Math.min(h * (1 - Math.sqrt(1 - A * A)) * 0.28, 0.02 * h),
    w = 1 - ss(0.32, 0.62, u);
  return walk * w - run * (1 - w);
}
