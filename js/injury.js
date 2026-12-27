// What a life does to a body. Blows that reach the bone are remembered: they show as scars on the skin,
// and the dig finds them again 67 million years later.
import { clamp, lerp, rng } from "./util.js";
/** Where it can sit: what to call it. */
export const PART = {
  face: "snout",
  jaw: "lower jaw",
  neck: "neck",
  rib: "ribs",
  hip: "hip",
  thigh: "thigh bone",
  shin: "shin bone",
  foot: "foot",
  tail: "tail",
  arm: "arm",
};
/** What each attacker does: the kind of mark, then where it usually lands. */
const HOW = {
  rex: ["bite", { face: 42, jaw: 16, neck: 13, tail: 15, rib: 14 }],
  nano: ["bite", { tail: 26, shin: 26, rib: 16, face: 20, thigh: 12 }],
  raptor: ["bite", { shin: 60, tail: 40 }],
  pecti: ["bite", { shin: 60, tail: 40 }],
  croc: ["bite", { foot: 45, shin: 55 }],
  trike: ["stab", { thigh: 46, rib: 34, hip: 20 }],
  toro: ["stab", { thigh: 46, rib: 34, hip: 20 }],
  anky: ["blow", { shin: 82, foot: 18 }],
  denver: ["blow", { shin: 50, rib: 50 }],
  edmo: ["blow", { rib: 62, hip: 18, shin: 20 }],
  pachy: ["blow", { rib: 70, thigh: 30 }],
  sphae: ["blow", { rib: 60, shin: 40 }],
  pachyj: ["blow", { rib: 60, shin: 40 }],
  fall: ["blow", { rib: 54, arm: 28, foot: 18 }],
};
export const MARK = (k) => HOW[k]?.[0] || "blow";
const pick = (w, r) => {
  let t = 0;
  for (const k in w) t += w[k];
  r *= t;
  for (const k in w) if ((r -= w[k]) <= 0) return k;
  return Object.keys(w)[0];
};
/** One injury. y: age in years, k: who did it, b: where, m: bite, stab or blow, s: how bad (0 to 1), z: side, p: where along the bone, f: it got infected. */
export function make(y, by, s, z, R = Math.random) {
  const [m, w] = HOW[by] || HOW.fall,
    b = pick(w, R()),
    o = {
      y: +y.toFixed(2),
      k: by,
      b,
      m,
      s: +clamp(s, 0.1, 1).toFixed(2),
      z: z < 0 ? -1 : 1,
      p: +R().toFixed(2),
    };
  if (
    R() <
    (m == "bite" ? 0.24 : m == "stab" ? 0.2 : 0.07) * (b == "foot" || b == "jaw" || b == "shin" ? 1.4 : 1)
  )
    o.f = 1;
  return o;
}
/** Writes a blow into the life. The same place in the same year only gets worse. */
export function add(L, by, s, z, last) {
  const I = (L.inj ??= []),
    y = L.year + clamp(L.t, 0, 0.99);
  const o = make(y, by, s, z),
    e = I.find((q) => q.b == o.b && q.z == o.z && Math.floor(q.y) == L.year);
  if (last) o.x = 1;
  if (e) {
    e.s = Math.max(e.s, o.s);
    e.y = o.y;
    if (last) {
      e.x = 1;
      e.k = o.k;
      e.m = o.m;
    }
    return e;
  }
  I.push(o);
  if (I.length > 14) {
    let b = -1,
      v = 9;
    I.forEach((q, i) => {
      if (!q.x && q.y < L.year && q.s < v) {
        v = q.s;
        b = i;
      }
    });
    I.splice(b < 0 ? 0 : b, 1);
  }
  return o;
}
/** Lives that started before injuries were written down: the bad years and the fights are known, so the rest is filled in, always the same way. */
export function recall(L) {
  if (L.inj) return L.inj;
  const R = rng(((L.start || L.at || 1) % 9973) / 9973),
    I = [];
  for (const r of L.rings || [])
    if (r.bad && r.y > 4 && I.length < 8)
      I.push(
        make(
          r.y + 0.2 + R() * 0.6,
          r.y >= 18
            ? ["trike", "rex", "anky", "edmo", "rex"][Math.floor(R() * 5)]
            : R() < 0.75
              ? "nano"
              : "edmo",
          0.35 + R() * 0.5,
          R() - 0.5,
          R,
        ),
      );
  if ((L.scars || 0) > 3 && (L.year ?? L.years) >= 22)
    I.push({ ...make(20 + R() * ((L.year ?? L.years) - 20), "rex", 0.4, R() - 0.5, R), b: "face" });
  return (L.inj = I);
}

const ON = { bite: 0.036, stab: 0.017 };
/** Where a scar sits on the skin of a body: the point, the way it runs and how big it is, in the model's own units. */
export function skin(M, i) {
  const r0 = ON[i.m];
  if (!r0 || i.b == "arm") return null;
  const m = M.m,
    X = (n) => m.bones.find((b) => b.n == n)?.x,
    P = M.g.attributes.position.array,
    len = m.len,
    [U, K, A, F] = m.legs[0].j,
    mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)],
    sx = (M.sx ??= (() => {
      let s = -1e9;
      for (let k = 0; k < P.length; k += 3) if (P[k] > s) s = P[k];
      return s;
    })()),
    h = X("head"),
    L = sx - h[0],
    q = i.p;
  const at = {
    face: () => [h[0] + L * (0.42 + 0.34 * q), m.eye[1] - L * (0.1 + 0.05 * q), 0.9 - 1.5 * q],
    jaw: () => [h[0] + L * (0.34 + 0.36 * q), h[1] - L * (0.13 - 0.03 * q), 0.5 - 0.9 * q],
    neck: () => [...mix(X("neck1"), X("neck2"), 0.25 + 0.6 * q), 1.2 - 0.8 * q],
    rib: () => [
      lerp(X("hips")[0], X("chest")[0], 0.55 + 0.5 * q),
      X("hips")[1] * (0.9 + 0.05 * q),
      1.9 + 0.3 * q,
    ],
    hip: () => [X("hips")[0] - len * (0.03 - 0.05 * q), X("hips")[1] * (1.0 + 0.04 * q), 1.1],
    thigh: () => [...mix(U, K, 0.25 + 0.4 * q), 1.0 + q],
    shin: () => [...mix(K, A, 0.25 + 0.4 * q), 1.3 + 0.5 * q],
    foot: () => [...mix(A, F, 0.3 + 0.4 * q), 1.3],
    tail: () => [...mix(X("tail1"), X("tail3"), 0.2 + 0.7 * q), 0.5 + 1.2 * q],
  }[i.b]();
  // the skin lies where the body is widest at that point
  let z = 0,
    d0 = len * 0.02;
  for (let t = 0; t < 4 && !z; t++, d0 *= 1.7)
    for (let k = 0; k < P.length; k += 3) {
      if (P[k + 2] * i.z <= 0) continue;
      const dx = P[k] - at[0],
        dy = P[k + 1] - at[1];
      if (dx * dx + dy * dy < d0 * d0 && Math.abs(P[k + 2]) > Math.abs(z)) z = P[k + 2];
    }
  return {
    p: [at[0], at[1], z],
    d: [Math.cos(at[2]), Math.sin(at[2]), 0],
    r: len * r0 * (0.75 + 0.5 * i.s) * (i.b == "shin" || i.b == "foot" || i.b == "jaw" ? 0.72 : 1),
    k: i.m == "bite" ? 1 : 2,
  };
}
