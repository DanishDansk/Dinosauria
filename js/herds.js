// What a group of animals does all day: graze, walk on, drink, rest, spar, and keep its young close.
import { clamp, ss, wrap } from "./util.js";
const R = Math.random;
/** Nearest place to drink: a point on the bank, and the way down to the water. */
export function bank(L, x, z, r1 = 230) {
  let b = null,
    bd = r1;
  const a0 = R() * 6.28;
  for (let i = 0; i < 18; i++) {
    const a = a0 + i * 0.349,
      c = Math.cos(a),
      s = Math.sin(a);
    for (let r = 6; r < bd; r += 10) {
      if (L.H(x + c * r, z + s * r) > -0.1) continue;
      let lo = Math.max(0, r - 10),
        hi = r;
      for (let k = 0; k < 7; k++) {
        const m = (lo + hi) / 2;
        L.H(x + c * m, z + s * m) < 0.03 ? (hi = m) : (lo = m);
      }
      const e = 1.4,
        px = x + c * lo,
        pz = z + s * lo,
        gx = (L.H(px + e, pz) - L.H(px - e, pz)) / (2 * e),
        gz = (L.H(px, pz + e) - L.H(px, pz - e)) / (2 * e),
        g = Math.hypot(gx, gz);
      if (g > 0.02 && g < 0.6 && px < 1950 && L.inside(px, pz)) {
        bd = r;
        b = { x: px, z: pz, dx: -gx / g, dz: -gz / g, d: lo };
      }
      break;
    }
  }
  return b;
}
/** Can you walk from here to there without getting wet? */
export const open = (L, x0, z0, x1, z1, h = 0.35) => {
  const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 7);
  for (let i = 1; i <= n; i++) {
    const x = x0 + ((x1 - x0) * i) / n,
      z = z0 + ((z1 - z0) * i) / n;
    if (!L.inside(x, z) || L.H(x, z) < h) return false;
  }
  return true;
};
const span = { graze: [35, 60], drink: [26, 24], rest: [60, 90], travel: [200, 1] };
function enter(H, g, st) {
  H.st = st;
  H.t = span[st][0] + R() * span[st][1];
  if (st == "rest") {
    H.x = H.z = 0;
    for (const c of H.m) {
      c.slot = { x: c.x, z: c.z };
      H.x += c.x / H.m.length;
      H.z += c.z / H.m.length;
      c.dz = 1 + R() * 9;
    }
  }
  if (st == "graze") {
    H.a += (R() - 0.5) * 2;
    H.k = R() * 6.28;
  }
}
/** Where to go and what to do next. The hour decides most of it. */
function next(H, g) {
  const L = g.land,
    h = g.E.hour % 24,
    c = H.lead,
    night = h < 5.2 || h > 20.2,
    noon = h > 11.3 && h < 14.6,
    thirst = ss(5.6, 6.4, h) * ss(9.6, 8.4, h) + ss(15.8, 16.8, h) * ss(20, 18.8, h),
    dry = g.dry ? 1.7 : 1;
  const w = {
    graze: night ? 0.5 : 3,
    travel: night ? 0.12 : 1.6 * dry,
    drink: (night ? 0.05 : 0.45) + 2.6 * thirst * dry,
    rest: night ? 5 : noon ? 2.2 : 0.15,
  };
  if (H.st == "drink") w.drink = 0;
  if (H.st == "travel") w.travel *= 0.15;
  if (H.st == "rest" && !night) w.rest = 0;
  let u = R() * (w.graze + w.travel + w.drink + w.rest),
    k = "graze";
  for (const q in w) {
    u -= w[q];
    if (u <= 0) {
      k = q;
      break;
    }
  }
  if (k == "drink") {
    const b = bank(L, H.x, H.z);
    if (b && open(L, H.x, H.z, b.x - b.dx * 2, b.z - b.dz * 2, 0.02)) {
      H.w = b;
      H.to = [b.x - b.dx * c.len * 0.5, b.z - b.dz * c.len * 0.5];
      H.next = "drink";
      return enter(H, g, "travel");
    }
    k = "travel";
  }
  if (k == "travel") {
    const p = g.player;
    for (let i = 0; i < 14; i++) {
      let x, z;
      if (i < 5 && R() < 0.62) {
        const a = R() * 6.28,
          r = (p.len > 5 ? 60 : 24) + R() * 40,
          ax = p.x + Math.cos(a) * r,
          az = p.z + Math.sin(a) * r,
          d = Math.hypot(ax - H.x, az - H.z) || 1,
          f = (d + 50 + R() * 50) / d;
        x = H.x + (ax - H.x) * f;
        z = H.z + (az - H.z) * f;
      } else {
        const a = -H.a + (R() - 0.5) * (1.4 + i * 0.35),
          r = 80 + R() * 130;
        x = H.x + Math.cos(a) * r;
        z = H.z + Math.sin(a) * r;
      }
      if (open(L, H.x, H.z, x, z)) {
        H.to = [x, z];
        H.next = "graze";
        return enter(H, g, "travel");
      }
    }
    k = "graze";
  }
  enter(H, g, k);
}
/** Moves the herd's shared centre and gives everybody a place. Returns false once nobody is left. */
export function herdTick(H, g, dt) {
  H.m = (H.m || []).filter((c) => !c.dead && c.on);
  const m = H.m;
  if (!m.length) return false;
  if (!m.includes(H.lead)) H.lead = m.reduce((a, b) => (b.len > a.len ? b : a));
  const c0 = H.lead,
    K = c0.K,
    L = g.land,
    h = g.E.hour % 24;
  if (!H.st) {
    H.x = c0.x;
    H.z = c0.z;
    H.a = c0.yaw;
    H.k = R() * 6.28;
    const q = R();
    enter(H, g, h < 5.2 || h > 20.2 ? "rest" : q < 0.62 ? "graze" : q < 0.72 && h > 11 ? "rest" : "graze");
    H.t *= R();
    if (q > 0.72) next(H, g);
  }
  H.t -= dt;
  H.spT = (H.spT ?? 15 + R() * 90) - dt;
  if (m.some((c) => c.st == "flee")) {
    H.x = 0;
    H.z = 0;
    for (const c of m) {
      H.x += c.x / m.length;
      H.z += c.z / m.length;
    }
    H.st = "graze";
    H.t = Math.max(H.t, 14);
    H.a = c0.yaw;
    return true;
  }
  const sp = c0.len;
  if (H.st == "travel") {
    const dx = H.to[0] - H.x,
      dz = H.to[1] - H.z,
      d = Math.hypot(dx, dz);
    if (d < 2.5 || H.t < 0) {
      if (H.next == "drink" && H.w && d < 6) enter(H, g, "drink");
      else enter(H, g, "graze");
    } else {
      H.a = Math.atan2(-dz, dx);
      if (c0.dist(H) < sp * 1.6) {
        const s = Math.min(d, K.walk * 1.15 * dt);
        H.x += (dx / d) * s;
        H.z += (dz / d) * s;
      }
    }
  } else if (H.st == "graze") {
    const s = K.walk * 0.09 * dt,
      nx = H.x + Math.cos(H.a) * s,
      nz = H.z - Math.sin(H.a) * s,
      q = sp * 2.2;
    if (L.H(H.x + Math.cos(H.a) * q, H.z - Math.sin(H.a) * q) < 0.4 || !L.inside(nx, nz)) H.a += dt * 0.6;
    else {
      H.x = nx;
      H.z = nz;
    }
    if (H.t < 0) next(H, g);
    else if (H.spT < 0) {
      H.spT = 80 + R() * 150;
      spar(H, g);
    }
  } else if (H.t < 0) next(H, g);
  let i = 0,
    k = 0;
  const fx = Math.cos(H.a),
    fz = -Math.sin(H.a);
  for (const c of m) {
    c.hi = i;
    const S = (c.slot ??= { x: c.x, z: c.z });
    if (H.st != "rest") {
      if (c.len < sp * 0.62 && c !== c0) {
        const M =
            c.mum && !c.mum.dead && c.mum.on
              ? c.mum
              : (c.mum =
                  m[Math.floor(R() * Math.max(1, m.length * 0.5))].len > sp * 0.62
                    ? m[Math.floor(R() * Math.max(1, m.length * 0.5))]
                    : c0),
          s = c.id % 2 ? 1 : -1,
          a = M.yaw + s * 1.9,
          r = M.rad * 1.2 + c.len * 0.75;
        S.x = M.x + Math.cos(a) * r - Math.cos(M.yaw) * M.len * 0.08;
        S.z = M.z - Math.sin(a) * r + Math.sin(M.yaw) * M.len * 0.08;
        k++;
        continue;
      }
      const j = i - k;
      if (H.st == "travel") {
        const o = j ? (j % 2 ? 1 : -1) * sp * 0.3 : 0,
          b = j * sp * 1.02;
        S.x = H.x - fx * b - fz * o;
        S.z = H.z - fz * b + fx * o;
      } else if (H.st == "drink") {
        const w = H.w,
          o = ((j + 1) >> 1) * (j % 2 ? 1 : -1) * sp * 0.52,
          e = sp * 0.4;
        S.x = w.x - w.dz * o - w.dx * e;
        S.z = w.z + w.dx * o - w.dz * e;
      } else {
        const r = sp * 1.05 * Math.sqrt(j + 0.15),
          a = j * 2.4 + H.k;
        S.x = H.x + Math.cos(a) * r;
        S.z = H.z + Math.sin(a) * r;
      }
    }
    i++;
  }
  return true;
}
/** Two adults settle who is in charge. Domed skulls ram, horned ones lock and push. */
function spar(H, g) {
  const k = { pachy: "pachy", sphae: "pachy", trike: "trike", toro: "trike" }[H.lead.kind];
  if (!k) return;
  const a = H.m.filter((c) => c.len > H.lead.len * 0.72 && (c.st == "idle" || c.st == "walk") && !c.weak);
  if (a.length < 2) return;
  a.sort(() => R() - 0.5);
  const P = { a: a[0], b: a[1], k, ph: 0, t: 3, n: k == "pachy" ? 2 + Math.floor(R() * 3) : 1 };
  if (P.a.dist(P.b) > P.a.len * 5) return;
  P.a.st = P.b.st = "spar";
  P.a.pair = P.b.pair = P;
}
export function clash(c, dt, g) {
  const P = c.pair,
    o = P && (P.a === c ? P.b : P.a);
  if (!P || P.off || o.dead || o.st != "spar") {
    if (P) P.off = 1;
    c.st = "idle";
    c.t = 2;
    c.pair = null;
    return;
  }
  const d = c.dist(o),
    near = (c.len + o.len) * (P.k == "pachy" ? 0.4 : 0.455),
    lead = P.a === c,
    rig = c.rig;
  c.ty = Math.atan2(-(o.z - c.z), o.x - c.x);
  const off = Math.abs(wrap(c.ty - c.yaw));
  if (lead) P.t -= dt;
  if (P.k == "pachy") {
    if (P.ph == 0) {
      rig.low = 0.5 + 0.5 * Math.sin(c.age * 3.4 + c.id);
      const D = c.len * 1.7;
      c.tv = d < D ? -1.1 : d > D * 1.8 ? c.K.walk * 1.6 : 0;
      if (lead && P.t < 0 && d > D * 0.85 && off < 0.3) {
        P.ph = 1;
        P.t = 3;
      }
    } else if (P.ph == 1) {
      rig.low = 1;
      c.tv = c.K.run * 0.72;
      if (lead && (d < near || P.t < 0)) {
        if (d < near * 1.1) {
          const x = (c.x + o.x) / 2,
            z = (c.z + o.z) / 2;
          g.sound("clonk", c);
          g.puffs.emit(x, g.land.H(x, z) + c.rig.hip * 0.8, z, 6, {
            v: 1.2,
            up: 0.4,
            s: 0.22,
            c: [0.5, 0.44, 0.32],
            a: 0.18,
            t: 0.9,
          });
        }
        for (const q of [c, o]) {
          const w = q === c ? o : c,
            e = Math.max(0.1, d);
          q.v = 0;
          q.kx += ((q.x - w.x) / e) * 2.1;
          q.kz += ((q.z - w.z) / e) * 2.1;
        }
        P.ph = 2;
        P.t = 1.5 + R() * 1.6;
      }
    } else {
      c.tv = 0;
      rig.low = 0.15;
      rig.breath = 2.2;
      if (lead && P.t < 0) {
        rig.breath = o.rig.breath = 1;
        if (--P.n > 0) {
          P.ph = 0;
          P.t = 1.4 + R() * 1.8;
        } else P.off = 1;
      }
    }
  } else {
    if (P.ph == 0) {
      rig.low = clamp(1.5 - (d / c.len) * 0.6, 0.2, 1);
      c.tv = d > near ? Math.min(c.K.walk * 1.3, (d - near) * 0.8 + 0.15) : d < near * 0.93 ? -0.9 : 0;
      if (lead && d < near * 1.06 && d > near * 0.9 && off < 0.35) {
        P.ph = 1;
        P.t = 8 + R() * 9;
        P.n = R() * 9;
        g.sound("clonk", c);
      }
    } else {
      const s = Math.sin(c.age * 0 + P.t * 0.9 + P.n) * (lead ? 1 : -1);
      rig.low = 0.85 + 0.12 * Math.sin(P.t * 5 + (lead ? 0 : 1));
      c.tv = d > near * 1.05 ? 0.6 : d < near * 0.95 ? -0.45 : s * 0.55;
      rig.swing = Math.sin(P.t * 2.3 + (lead ? 0 : 2)) * 0.12;
      if (lead && R() < dt * 0.45) {
        g.sound(R() < 0.5 ? "snort" : "clonk", c, 0.5);
        g.puffs.emit(c.x, g.land.H(c.x, c.z) + 0.15, c.z, 3, {
          v: 0.8,
          up: 0.3,
          s: 0.5,
          c: [0.42, 0.36, 0.25],
          a: 0.12,
          t: 1.3,
        });
      }
      if (lead && P.t < 0) {
        P.off = 1;
        o.yield = 4;
        o.ty = o.yaw + Math.PI * 0.8;
      }
    }
  }
}
