// The skeleton inside. Every bone is stored once and put together in any pose, together with
// what a life did to it, what lying in the open did to it, and what 67 million years under rock did to it.
import * as T from "../lib/three.module.min.js";
import { raw } from "./assets.js";
import { G, prep } from "./engine.js";
import { clamp, lerp, ss, rng, noise } from "./util.js";
let SK = null;
const v3 = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  qt = () => new T.Quaternion(),
  ZA = v3(0, 0, 1),
  YA = v3(0, 1, 0);
/** Loads the bones, once. */
export const skeleton = () =>
  (SK ??= raw("skel.bin")
    .then((b) => {
      const n = new DataView(b).getUint32(0, true),
        h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n)));
      let o = 4 + n;
      h.P = new Int16Array(b, o, h.nv * 4);
      o += h.nv * 8;
      h.N = new Int8Array(b, o, h.nv * 4);
      o += h.nv * 4;
      h.I = new Uint16Array(b, o, h.nt * 3);
      return h;
    })
    .catch((e) => {
      SK = null;
      throw e;
    }));
/** What each region is called. */
export const REGION = {
  skull: "Skull",
  jaw: "Lower jaw",
  neck: "Neck",
  back: "Backbone",
  ribs: "Ribs",
  hips: "Hips",
  tail: "Tail",
  legR: "Right leg",
  legL: "Left leg",
  arms: "Arms",
};

// one bone as plain arrays: points, normals, how sheltered each point is, triangles
function part(S, p) {
  const [v0, nv, t0, nt] = S.parts[p],
    V = new Float32Array(nv * 3),
    N = new Float32Array(nv * 3),
    A = new Float32Array(nv),
    I = new Uint32Array(nt * 3);
  for (let i = 0; i < nv; i++) {
    for (let k = 0; k < 3; k++) {
      V[i * 3 + k] = S.P[(v0 + i) * 4 + k] * S.scale + S.off[k];
      N[i * 3 + k] = S.N[(v0 + i) * 4 + k] / 127;
    }
    A[i] = S.N[(v0 + i) * 4 + 3] / 127;
  }
  for (let i = 0; i < nt * 3; i++) I[i] = S.I[t0 * 3 + i];
  return { V, N, A, I };
}
/** Cuts every triangle in four, for bones that need finer detail. */
function finer(p) {
  const V = [...p.V],
    N = [...p.N],
    A = [...p.A],
    I = [],
    m = new Map(),
    mid = (a, b) => {
      const k = a < b ? a * 1e6 + b : b * 1e6 + a;
      let i = m.get(k);
      if (i == null) {
        i = A.length;
        m.set(k, i);
        let nx = N[a * 3] + N[b * 3],
          ny = N[a * 3 + 1] + N[b * 3 + 1],
          nz = N[a * 3 + 2] + N[b * 3 + 2];
        const l = Math.hypot(nx, ny, nz) || 1;
        V.push(
          (V[a * 3] + V[b * 3]) / 2,
          (V[a * 3 + 1] + V[b * 3 + 1]) / 2,
          (V[a * 3 + 2] + V[b * 3 + 2]) / 2,
        );
        N.push(nx / l, ny / l, nz / l);
        A.push((A[a] + A[b]) / 2);
      }
      return i;
    };
  for (let t = 0; t < p.I.length; t += 3) {
    const [a, b, c] = [p.I[t], p.I[t + 1], p.I[t + 2]],
      x = mid(a, b),
      y = mid(b, c),
      z = mid(c, a);
    I.push(a, x, z, x, b, y, z, y, c, x, y, z);
  }
  return { V: new Float32Array(V), N: new Float32Array(N), A: new Float32Array(A), I: new Uint32Array(I) };
}

/** Which bone an injury sits on. */
function host(Q, i) {
  const s = i.z,
    f = (n, k) => Q.findIndex((q) => q.n == n && (k == null || q.i == k) && (q.z == s || !q.z));
  switch (i.b) {
    case "face":
      return f("skull");
    case "jaw":
      return f("lower jaw");
    case "neck":
      return f("neck vertebra", 3 + Math.round(i.p * 3));
    case "rib":
      return f("rib", 4 + Math.round(i.p * 5));
    case "hip":
      return f("hip bone");
    case "thigh":
      return f("thigh bone");
    case "shin":
      return f("shin bone");
    case "foot":
      return f("foot bones");
    case "tail":
      return f("tail vertebra", 7 + Math.round(i.p * 11));
    case "arm":
      return f("upper arm");
  }
  return -1;
}
/** Where on that bone: the middle of it (c), the way it runs (a), its thickness (r) and which side faces out (n). Sizes are those of a full-grown king. */
function spot(q, p, i) {
  const S = q.m.slice(6),
    n = v3(0, 0, 1),
    V = p.V,
    at = (x, y) => {
      let b = -1,
        d = 1e9;
      for (let k = 0; k < V.length; k += 3) {
        const e = ((V[k] - x) * S[0]) ** 2 + ((V[k + 1] - y) * S[1]) ** 2 - V[k + 2] * Math.abs(S[2]) * 0.35;
        if (e < d) {
          d = e;
          b = k;
        }
      }
      return v3(V[b] * S[0], V[b + 1] * S[1], V[b + 2] * S[2]);
    },
    shaft = (x, y, z, r) => ({ c: v3(x * S[0], y * S[1], z * S[2]), a: v3(0, 1, 0), r, n, tube: 1 });
  switch (i.b) {
    case "face":
      return { c: at(1.03 + 0.07 * i.p, 0.045), a: v3(1, -0.25, 0).normalize(), r: 0.066, n, flat: 1 };
    case "jaw":
      return { c: at(0.34 + 0.52 * i.p, -0.055), a: v3(1, 0, 0), r: 0.075, n, flat: 1 };
    case "hip":
      return { c: at(-0.38 + 0.7 * i.p, 0.2), a: v3(1, 0.3, 0).normalize(), r: 0.085, n, flat: 1 };
    case "thigh":
      return shaft(0.03, -(0.5 + 0.2 * i.p), 0, 0.088);
    case "shin":
      return shaft(0.008, -(0.3 + 0.38 * i.p), 0.02, 0.075);
    case "foot":
      return shaft(0, -(0.4 + 0.25 * i.p), 0.1, 0.055);
    case "arm":
      return shaft(0, -0.5, 0, 0.034);
    case "rib": {
      const k = 5 + Math.round(i.p * 3),
        c = [k - 1, k, k + 1].map((j) => {
          const o = v3();
          for (let m = 0; m < 8; m++)
            o.add(
              v3(V[(j * 8 + m) * 3] * S[0], V[(j * 8 + m) * 3 + 1] * S[1], V[(j * 8 + m) * 3 + 2] * S[2]),
            );
          return o.divideScalar(8);
        });
      const a = c[2].clone().sub(c[0]).normalize();
      return { c: c[1], a, r: 0.044, n: v3(0, 0, 1).addScaledVector(a, -a.z).normalize(), tube: 1 };
    }
    default:
      return { c: v3(0, 0.15 * S[1], 0), a: v3(1, 0, 0), r: 0.4 * Math.abs(S[2]), n, tube: 1, vert: 1 };
  }
}

/** Swells, breaks and shifts one bone. st: 0 fresh, 1 it had started to heal, 2 healed long before. */
function hurtBone(P, o, i, seed) {
  const { V, N, I } = P,
    { c, a, r } = o,
    st = i.st,
    q = v3(),
    n = v3(),
    d = v3(),
    n1 = (x, y, z, k) => noise(x * k + seed * 31, y * k + z * k * 1.7 + seed * 17) - 0.5,
    nv = V.length / 3;
  let X = null;
  if (i.m == "blow" && !o.flat) {
    // the far part of the bone is no longer in line
    const B = v3().crossVectors(a, o.n).normalize(),
      ang = [0.24, 0.13, 0.1][st] * (0.6 + 0.6 * i.s) * (seed > 0.5 ? 1 : -1),
      Q = qt().setFromAxisAngle(B.clone().addScaledVector(o.n, 0.6).normalize(), ang),
      sh = o.n
        .clone()
        .multiplyScalar(r * [0.62, 0.34, 0.2][st] * (o.vert ? 0.3 : 1))
        .addScaledVector(a, -r * (st ? 0.35 : -0.12)),
      far = new Uint8Array(nv);
    for (let k = 0; k < nv; k++) {
      q.set(V[k * 3], V[k * 3 + 1], V[k * 3 + 2]).sub(c);
      const t = q.dot(a),
        jag = st
          ? 0
          : r * (n1(q.x, q.y, q.z, (9 / r) * 0.35) * 1.7 + n1(q.x, q.y, q.z, (24 / r) * 0.35) * 0.7),
        f = st ? ss(-r * 0.9, r * 0.9, t) : t + jag > 0 ? 1 : 0;
      far[k] = t + jag > 0 ? 1 : 0;
      if (f > 0) {
        d.copy(q).applyQuaternion(Q).add(sh);
        q.lerp(d, f);
        n.set(N[k * 3], N[k * 3 + 1], N[k * 3 + 2]).applyQuaternion(Q);
        N[k * 3] = lerp(N[k * 3], n.x, f);
        N[k * 3 + 1] = lerp(N[k * 3 + 1], n.y, f);
        N[k * 3 + 2] = lerp(N[k * 3 + 2], n.z, f);
      }
      V[k * 3] = q.x + c.x;
      V[k * 3 + 1] = q.y + c.y;
      V[k * 3 + 2] = q.z + c.z;
    }
    if (!st) {
      X = [];
      for (let t = 0; t < I.length; t += 3) {
        const f = far[I[t]] + far[I[t + 1]] + far[I[t + 2]];
        if (f == 0 || f == 3) X.push(I[t], I[t + 1], I[t + 2]);
      }
      P.I = new Uint32Array(X);
    }
  }
  const amp =
      i.m == "blow"
        ? [0, 0.34, 0.62][st] * (0.6 + 0.6 * i.s)
        : i.m == "bite"
          ? st
            ? (o.flat ? 0.1 : 0.2) * (i.f ? 2.1 : 1)
            : 0
          : 0,
    wd = r * (o.vert ? 1.6 : i.m == "blow" ? 2.3 : 1.7);
  if (amp || i.m == "stab")
    for (let k = 0; k < nv; k++) {
      q.set(V[k * 3], V[k * 3 + 1], V[k * 3 + 2]).sub(c);
      const t = o.flat ? q.length() : q.dot(a),
        w = o.flat ? wd * 1.2 : wd,
        e = Math.exp(-(t / w) * (t / w));
      if (e < 0.02) continue;
      let h;
      if (i.m == "stab") {
        q.addScaledVector(o.n, -q.dot(o.n) * 0.75);
        const u = q.length() / r;
        h = st
          ? 0.3 * Math.exp(-(((u - 1.05) / 0.4) ** 2)) - 0.42 * Math.exp(-((u / 0.55) ** 2))
          : -0.3 * Math.exp(-((u / 0.62) ** 4));
      } else
        h =
          amp *
          e *
          (0.72 +
            (st == 1 ? 1.3 : 0.7) * n1(q.x, q.y, q.z, ((st == 1 ? 8 : 4.2) / r) * 0.35) +
            0.5 * n1(q.x, q.y, q.z, (16 / r) * 0.35) * (st == 1 ? 1.4 : 0.5));
      for (let j = 0; j < 3; j++) V[k * 3 + j] += N[k * 3 + j] * h * r;
    }
}

/** Puts a skeleton together. len: body length in metres. pose: how every joint is turned (see limp.js), or nothing for one that stands. young: 0 to 1.
 *  lay: how it came to rest: {loose, arch}. miss: what never turned up: {loss, keep, cast} (cast: copies fill the gaps). inj: injuries with st (how far they had healed). only: just these bones. */
export function assemble(
  S,
  { len = 12, pose = null, young = 0, lay = null, miss = null, inj = [], seed = 0.5, only = null } = {},
) {
  const s = len / 12,
    R = rng(seed),
    B = S.bones,
    Q = S.pieces,
    kl = 1 + 0.2 * young,
    ka = 1 + 0.25 * young,
    gs = () => {
      let a = 0;
      for (let i = 0; i < 4; i++) a += R();
      return (a - 2) / 1.15;
    },
    pos = {},
    rot = {};
  // every joint, from the hips outwards
  for (const k in B) {
    const [p, x] = B[k],
      r = (rot[k] = pose?.[k]
        ? qt()
            .set(...pose[k])
            .normalize()
        : p
          ? rot[p].clone()
          : qt());
    if (!p) {
      pos[k] = v3();
      continue;
    }
    const o = v3(...x).sub(v3(...B[p][1]));
    if (/^leg(lo|mt|ft)/.test(k)) o.multiplyScalar(kl);
    pos[k] = o.applyQuaternion(rot[p]).add(pos[p]);
  }
  // the ligaments along the back dry out or let go, and the neck and tail curl up
  if (lay?.arch) {
    const a = lay.arch,
      bend = (ks, t) => {
        let c = null;
        for (const [i, k] of ks.entries()) {
          const p = B[k][0],
            o = v3(...B[k][1]).sub(v3(...B[p][1]));
          pos[k] = o.applyQuaternion(rot[p]).add(pos[p]);
          rot[k].multiply(qt().setFromAxisAngle(ZA, t * (i + 1)));
        }
      };
    bend(["neck1", "neck2", "head"], a * 0.62);
    bend(["tail1", "tail2", "tail3", "tail4"], -a * 0.13);
    const j = v3(...B.jaw[1]).sub(v3(...B.head[1]));
    pos.jaw = j.applyQuaternion(rot.head).add(pos.head);
    rot.jaw.copy(rot.head).multiply(qt().setFromAxisAngle(ZA, -0.24));
  }
  // injuries go to their bones
  const hurt = new Map(),
    marks = [];
  inj.forEach((i, j) => {
    const h = host(Q, i);
    if (h >= 0) (hurt.get(h) || hurt.set(h, []).get(h)).push([i, j]);
  });
  const cache = {},
    parts = [];
  let nv = 0,
    nt = 0;
  Q.forEach((q, qi) => {
    if (only && !only.includes(qi)) return;
    const m = q.m,
      g = q.g,
      leg = g[0] == "l" && g[1] == "e",
      sc = m.slice(6);
    let base = (cache[q.p] ??= part(S, q.p)),
      P = base;
    const hs = hurt.get(qi);
    // what is missing
    let gone = false;
    const luck = R();
    if (miss && !hs) {
      const far = g == "tail" ? ss(6, 30, q.i) : 0,
        w =
          {
            skull: 0.12,
            jaw: 0.35,
            neck: 0.7,
            back: 0.45,
            ribs: 0.9,
            hips: 0.3,
            tail: 0.35 + far * 1.25,
            arms: 1.35,
          }[g] ?? (q.n[0] == "t" && q.n != "thigh bone" ? 1.2 : 0.45);
      gone = luck < miss.loss * w;
      if (miss.keep && !miss.keep.includes(g) && !miss.keep.includes(q.n)) gone = true;
    }
    const M = v3(1, 1, 1);
    if (young) {
      if (g == "skull" || g == "jaw") M.set(1.02, 1 - 0.2 * young, 1 - 0.22 * young);
      else if (leg) M.setScalar(kl);
      else if (g == "arms" && q.b[0][0] != "chest") M.setScalar(ka);
    }
    const r0 = qt().setFromEuler(new T.Euler(m[4], m[5], m[3], "ZXY")),
      c = v3(),
      rq = qt();
    let w0 = 0;
    for (const [k, w] of q.b) {
      const o = v3(m[0], m[1], m[2])
        .sub(v3(...B[k][1]))
        .multiply(M)
        .applyQuaternion(rot[k])
        .add(pos[k]);
      c.addScaledVector(o, w);
      w0 += w;
      rq.slerp(rot[k], w / w0);
    }
    if (q.b.length == 1) rq.copy(rot[q.b[0][0]]);
    if (hs) {
      const fine = g == "skull" ? 0 : g == "jaw" ? 1 : 2;
      P = { V: base.V.slice(), N: base.N.slice(), A: base.A.slice(), I: base.I.slice() };
      for (let f = 0; f < fine; f++) P = finer(P);
      const o = hs.map(([i]) => spot(q, base, i));
      for (let k = 0; k < P.V.length; k += 3) for (let j = 0; j < 3; j++) P.V[k + j] *= sc[j];
      for (let k = 0; k < P.N.length; k += 3) {
        const x = P.N[k] / sc[0],
          y = P.N[k + 1] / sc[1],
          z = P.N[k + 2] / sc[2],
          l = Math.hypot(x, y, z) || 1;
        P.N[k] = x / l;
        P.N[k + 1] = y / l;
        P.N[k + 2] = z / l;
      }
      hs.forEach(([i, j], h) => {
        const e = o[h];
        e.n.z = Math.sign(sc[2] || 1) * Math.abs(e.n.z);
        hurtBone(P, e, i, (i.p * 7.3 + i.y * 0.37) % 1);
        marks.push({ i, j, o: e, q: qi });
      });
    }
    parts.push({
      q,
      qi,
      P,
      c,
      r: rq.multiply(r0),
      M,
      sc: hs ? null : sc,
      flip: sc[0] * sc[1] * sc[2] < 0,
      gone,
    });
    if (!gone || miss?.cast) {
      nv += P.V.length / 3;
      nt += P.I.length / 3;
    }
  });
  // place them all
  const X = new Float32Array(nv * 3),
    Nn = new Float32Array(nv * 3),
    C = new Float32Array(nv * 3),
    I = new Uint32Array(nt * 3),
    a = v3(),
    info = [];
  let vi = 0,
    ii = 0,
    y0 = 1e9;
  const loc = (p) => {
    const V = p.P.V,
      o = new Float32Array(V.length);
    let lo = 1e9,
      hi = -1e9;
    for (let k = 0; k < V.length; k += 3) {
      a.set(V[k], V[k + 1], V[k + 2]);
      if (p.sc) a.set(a.x * p.sc[0], a.y * p.sc[1], a.z * p.sc[2]);
      a.multiply(p.M).applyQuaternion(p.r);
      o[k] = a.x;
      o[k + 1] = a.y;
      o[k + 2] = a.z;
      if (a.y < lo) lo = a.y;
      if (a.y > hi) hi = a.y;
    }
    p.lo = lo;
    p.hi = hi;
    return o;
  };
  for (const p of parts) {
    p.L = loc(p);
    if (p.c.y + p.lo < y0) y0 = p.c.y + p.lo;
  }
  if (lay) {
    for (const p of parts) {
      const g = p.q.g,
        k = lay.loose || 0,
        thin = g == "ribs" || p.q.n == "chevron",
        out =
          g == "tail"
            ? 0.3 + p.q.i / 22
            : g == "arms" || /toe|finger/.test(p.q.n)
              ? 1.2
              : thin
                ? 0.9
                : g == "skull" || g == "jaw"
                  ? 0.5
                  : g == "back" || g == "hips"
                    ? 0.18
                    : 0.45;
      // it settles: what stood up falls down flat, and the rock on top does the rest
      const up = /^(femur|tibia|meta|hum|pubis|isch|scap|rib)/.test(p.q.p),
        ax = v3(up ? 0 : 1, up ? 1 : 0, 0).applyQuaternion(p.r),
        tl = Math.asin(clamp(ax.y, -1, 1));
      if (Math.abs(tl) > 0.06 && Math.abs(tl) < 1.5) {
        const T0 = qt().setFromAxisAngle(v3().crossVectors(ax, YA).normalize(), -tl * (thin ? 0.55 : 0.84));
        const L = p.L;
        for (let i = 0; i < L.length; i += 3) {
          a.set(L[i], L[i + 1], L[i + 2]).applyQuaternion(T0);
          L[i] = a.x;
          L[i + 1] = a.y;
          L[i + 2] = a.z;
        }
        p.r.premultiply(T0);
        let lo = 1e9,
          hi = -1e9;
        for (let i = 1; i < L.length; i += 3) {
          if (L[i] < lo) lo = L[i];
          if (L[i] > hi) hi = L[i];
        }
        p.lo = lo;
        p.hi = hi;
      }
      const f1 = thin ? 0.1 : 0.2,
        f2 = thin ? 0.62 : g == "skull" ? 0.72 : 0.84,
        tw = k * out * 0.55 * gs(),
        qy = qt().setFromAxisAngle(YA, tw),
        cy = (p.c.y - y0) * f1;
      p.c.x += k * out * 0.34 * gs();
      p.c.z += k * out * 0.34 * gs();
      let lo = 1e9;
      const L = p.L;
      for (let i = 0; i < L.length; i += 3) {
        a.set(L[i], L[i + 1] * f2, L[i + 2]).applyQuaternion(qy);
        L[i] = a.x;
        L[i + 1] = a.y;
        L[i + 2] = a.z;
        if (a.y < lo) lo = a.y;
      }
      p.r.premultiply(qy);
      p.fy = f2;
      p.c.y = Math.max(cy, -lo - 0.05 - (p.hi - p.lo) * f2 * 0.16);
    }
    y0 = 0;
  }
  // turn it so that the longest way runs along x
  let yaw = 0,
    cx = 0,
    cz = 0;
  if (lay) {
    let mx = 0,
      mz = 0,
      n = 0,
      xx = 0,
      xz = 0,
      zz = 0;
    for (const p of parts)
      if (p.q.g == "tail" || p.q.g == "back" || p.q.g == "neck" || p.q.g == "skull") {
        mx += p.c.x;
        mz += p.c.z;
        n++;
      }
    mx /= n;
    mz /= n;
    for (const p of parts)
      if (p.q.g == "tail" || p.q.g == "back" || p.q.g == "neck" || p.q.g == "skull") {
        const x = p.c.x - mx,
          z = p.c.z - mz;
        xx += x * x;
        xz += x * z;
        zz += z * z;
      }
    const t = 0.5 * Math.atan2(2 * xz, xx - zz);
    yaw = t;
    const hd = pos.head.x * Math.cos(t) + pos.head.z * Math.sin(t),
      tl = pos.tail4.x * Math.cos(t) + pos.tail4.z * Math.sin(t);
    if (hd < tl) yaw += Math.PI;
  }
  const Y = qt().setFromAxisAngle(YA, yaw),
    bx = [1e9, -1e9, 1e9, -1e9, 1e9, -1e9];
  for (const p of parts) {
    p.c.y -= y0;
    p.c.applyQuaternion(Y);
    p.r.premultiply(Y);
    const L = p.L;
    for (let i = 0; i < L.length; i += 3) {
      a.set(L[i], L[i + 1], L[i + 2]).applyQuaternion(Y);
      L[i] = a.x;
      L[i + 1] = a.y;
      L[i + 2] = a.z;
      const x = a.x + p.c.x,
        y = a.y + p.c.y,
        z = a.z + p.c.z;
      if (!p.gone) {
        if (x < bx[0]) bx[0] = x;
        if (x > bx[1]) bx[1] = x;
        if (y < bx[2]) bx[2] = y;
        if (y > bx[3]) bx[3] = y;
        if (z < bx[4]) bx[4] = z;
        if (z > bx[5]) bx[5] = z;
      }
    }
  }
  if (lay) {
    cx = (bx[0] + bx[1]) / 2;
    cz = (bx[4] + bx[5]) / 2;
  }
  for (const p of parts) {
    const L = p.L,
      q = p.q,
      v0 = vi,
      t0 = ii,
      b = [1e9, -1e9, 1e9, -1e9, 1e9, -1e9];
    if (p.gone && !miss?.cast) {
      info.push({ n: q.n, g: q.g, i: q.i, z: q.z, gone: true });
      continue;
    }
    const n = L.length / 3,
      N = p.P.N,
      A = p.P.A,
      en = q.p == "skull" ? -0.115 : q.p == "jaw" ? 0.02 : null,
      V = p.P.V;
    for (let i = 0; i < n; i++) {
      const k = i * 3,
        o = vi * 3;
      X[o] = (L[k] + p.c.x - cx) * s;
      X[o + 1] = (L[k + 1] + p.c.y) * s;
      X[o + 2] = (L[k + 2] + p.c.z - cz) * s;
      for (let j = 0; j < 3; j++) {
        const e = X[o + j];
        if (e < b[j * 2]) b[j * 2] = e;
        if (e > b[j * 2 + 1]) b[j * 2 + 1] = e;
      }
      if (p.sc) a.set(N[k] / p.sc[0], N[k + 1] / p.sc[1], N[k + 2] / p.sc[2]);
      else a.set(N[k], N[k + 1], N[k + 2]);
      a.applyQuaternion(p.r).normalize();
      Nn[o] = a.x;
      Nn[o + 1] = a.y;
      Nn[o + 2] = a.z;
      // sheltered hollows, tooth enamel, and whether this bone is a cast
      const yy = V[k + 1] / (p.sc ? 1 : q.m[7]);
      C[o] = A[i];
      C[o + 1] =
        en == null
          ? 0
          : q.p == "skull"
            ? ss(en, en - 0.012, yy) * (V[k] / (p.sc ? 1 : q.m[6]) > 0.45 ? 1 : 0)
            : ss(en, en + 0.02, yy) *
              (V[k] / (p.sc ? 1 : q.m[6]) > 0.42 ? 1 : 0) *
              (A[i] < 0.97 || yy > 0.05 ? 1 : 0);
      C[o + 2] = p.gone ? 1 : 0;
      vi++;
    }
    const J = p.P.I,
      f = p.flip;
    for (let t = 0; t < J.length; t += 3) {
      I[ii++] = J[t] + v0;
      I[ii++] = J[t + (f ? 2 : 1)] + v0;
      I[ii++] = J[t + (f ? 1 : 2)] + v0;
    }
    info.push({
      n: q.n,
      g: q.g,
      i: q.i,
      z: q.z,
      v0,
      v1: vi,
      t0,
      t1: ii,
      b,
      c: v3((b[0] + b[1]) / 2, (b[2] + b[3]) / 2, (b[4] + b[5]) / 2),
      gone: p.gone,
    });
  }
  // where the injuries ended up
  const by = new Map(parts.map((p) => [p.qi, p])),
    out = marks
      .sort((x, y) => x.j - y.j)
      .map(({ i, o, q }) => {
        const p = by.get(q),
          t = (w, f) => {
            a.copy(w).multiply(p.M).applyQuaternion(p.r);
            if (f) a.normalize();
            return a.clone();
          };
        const c = v3().copy(o.c).multiply(p.M).applyQuaternion(p.r);
        if (p.fy) c.y *= p.fy;
        c.add(p.c);
        c.x -= cx;
        c.z -= cz;
        const n = t(o.n, 1),
          A = t(o.a, 1);
        if (lay && n.y < -0.1) n.multiplyScalar(-1);
        const r = o.r * p.M.x;
        if (!o.flat) c.addScaledVector(n, r * 0.9);
        return { i, p: c.multiplyScalar(s), n, a: A, r: r * s, tube: !!o.tube, vert: !!o.vert };
      });
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.BufferAttribute(X, 3));
  g.setAttribute("normal", new T.BufferAttribute(Nn, 3));
  g.setAttribute("aB", new T.BufferAttribute(C, 3));
  g.setIndex(new T.BufferAttribute(I.subarray(0, ii), 1));
  g.computeBoundingSphere();
  return {
    g,
    info,
    marks: out,
    s,
    yaw,
    off: v3(cx, y0, cz),
    hips: v3(),
    box: [(bx[0] - cx) * s, (bx[1] - cx) * s, bx[2] * s, bx[3] * s, (bx[4] - cz) * s, (bx[5] - cz) * s],
  };
}

/** One injured bone by itself, turned so that the injury faces you. Backbones come with their neighbours. */
export function bench(S, i, { len = 12, young = 0 } = {}) {
  const Q = S.pieces,
    h = host(Q, i);
  if (h < 0) return null;
  const q = Q[h],
    only = /vertebra/.test(q.n)
      ? Q.map((p, k) => (p.n == q.n && Math.abs(p.i - q.i) <= 2 ? k : -1)).filter((k) => k >= 0)
      : [h],
    A = assemble(S, { len, young, inj: [i], only }),
    m = A.marks[0],
    X = m.a.clone(),
    Z = m.n.clone().addScaledVector(X, -m.n.dot(X)).normalize(),
    Y = v3().crossVectors(Z, X);
  if (i.b == "thigh" || i.b == "shin" || i.b == "foot" || i.b == "arm") {
  } else if (Y.y < 0) {
    Y.negate();
    X.negate();
  }
  const q0 = qt()
      .setFromRotationMatrix(new T.Matrix4().makeBasis(X, Y, Z))
      .invert(),
    M = new T.Matrix4()
      .makeRotationFromQuaternion(q0)
      .multiply(new T.Matrix4().makeTranslation(-m.p.x, -m.p.y, -m.p.z));
  A.g.applyMatrix4(M);
  A.g.computeBoundingBox();
  A.g.computeBoundingSphere();
  m.p.set(0, 0, 0);
  m.n.applyQuaternion(q0);
  m.a.applyQuaternion(q0);
  A.name = q.n;
  A.piece = q;
  return A;
}
const N3 = `float h3(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+1.),f.x),f.y),f.z);}float f3(vec3 p){return n3(p)*.5+n3(p*2.13+3.)*.27+n3(p*4.4+7.)*.15+n3(p*9.1+1.)*.08;}`;
/** Bone after 67 million years: stained brown by the rock, cracked, and with every old wound still in it. dust: how much rock still sticks to it. */
export function fossil(s, marks = []) {
  const M = 8,
    V4 = () => Array.from({ length: M }, () => new T.Vector4(0, 0, 0, 0)),
    u = {
      uK: { value: 1 / s },
      uDust: { value: 1 },
      uL: { value: V4() },
      uA: { value: V4() },
      uN: { value: V4() },
      uChip: { value: Array.from({ length: 10 }, () => new T.Vector4(0, 0, 0, 0)) },
      uHot: { value: new T.Vector4(0, -99, 0, 0) },
      uRock: { value: new T.Color("#8d8068") },
    };
  marks.slice(0, M).forEach((m, k) => {
    const t = m.i.m == "bite" && m.i.k == "croc" ? 3 : { blow: 0, bite: 1, stab: 2 }[m.i.m];
    u.uL.value[k].set(m.p.x, m.p.y, m.p.z, m.r * (m.i.m == "bite" ? 1.55 : m.i.m == "stab" ? 1.25 : 1));
    u.uA.value[k].set(m.a.x, m.a.y, m.a.z, t + 4 * m.i.st + 16 * (m.i.f ? 1 : 0));
    u.uN.value[k].set(m.n.x, m.n.y, m.n.z, m.tube ? 1 : 0);
  });
  const m = new T.MeshStandardMaterial({
    roughness: 0.66,
    metalness: 0,
    side: T.DoubleSide,
    envMapIntensity: 0.7,
  });
  m.userData.u = u;
  return prep(m, "fossil", (q) => {
    q.vertexShader = q.vertexShader
      .replace("#include <common>", "#include <common>\nattribute vec3 aB;varying vec3 vB,vP;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvB=aB;vP=position;");
    q.fragmentShader = q.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
      varying vec3 vB,vP;uniform float uK,uDust,uTime;uniform vec4 uL[${M}],uA[${M}],uN[${M}],uChip[10],uHot;uniform vec3 uRock;${N3}
      float dk,ls,H;
      void wounds(vec3 p){dk=ls=H=0.;for(int i=0;i<${M};i++){float r=uL[i].w;if(r<=0.)continue;vec3 q=p-uL[i].xyz;if(dot(q,q)>r*r*42.)continue;vec3 A=uA[i].xyz,N=uN[i].xyz,U=normalize(cross(N,A));float c=uA[i].w,inf=floor(c/16.+.01),st=floor(mod(c,16.)/4.+.01),ty=mod(c,4.);float a=dot(q,A)/r,b=dot(q,U)/r,d=dot(q,N)/r;float n1=n3(p*uK*21.+float(i)*7.),n2=n3(p*uK*57.+float(i)*3.),n4=n3(p*uK*130.);
        if(ty<.5){float R=length(q-A*dot(q,A)+N*r*.9)/r;if(R>4.)continue;float w=abs(a+(n1-.5)*1.5+(n2-.5)*.5);
          if(st<.5){float k=smoothstep(.30,.06,w);dk=max(dk,k*.75);float cr=smoothstep(.07,.015,abs(fract(b*1.1+n1*1.3+d*.8)-.5))*smoothstep(3.4,.6,abs(a)+n2);dk=max(dk,cr*.8);H-=k*.6+cr*.5;}
          else if(st<1.5){float z=smoothstep(2.7,.9,abs(a)+(n1-.5)*1.2);ls=max(ls,z);float cr=smoothstep(.10,.02,w)*.85;float po=smoothstep(.60,.78,n2)*z;dk=max(dk,max(cr,po*.75));H+=z*(n2*1.1+n4*.5)-cr-po*.7;}
          else{float z=smoothstep(3.0,.8,abs(a)+(n1-.5));ls=max(ls,z*.62);float po=smoothstep(.70,.84,n2)*z;dk=max(dk,po*.42);H+=z*n1*.35-po*.35;}}
        else if(d>-1.6&&d<1.9){
          if(ty<1.5){float k=(a+.30*b+(n1-.5)*.16)/.46,f=abs(fract(k+.5)-.5)*.46,id=floor(k+.5),on=step(abs(k),2.),ln=on*smoothstep(1.06,.80,abs(b+.18*sin(id*3.1+float(i)))+.12*abs(id)+(n2-.5)*.10);vec2 e=vec2(a+.30*b-id*.46,b+.78-.10*sin(id*2.7));float pt=on*smoothstep(.15,.09,length(e*vec2(1.,.8))+(n2-.5)*.04);
            if(st<.5){float g=ln*smoothstep(.085,.030,f+(n4-.5)*.02);dk=max(dk,max(g*.85,pt));H-=g*.9+pt*1.2;H+=ln*smoothstep(.13,.09,f)*smoothstep(.06,.09,f)*.25;}
            else{float g=ln*smoothstep(.17,.02,f);dk=max(dk,max(g*.30,pt*.45));ls=max(ls,smoothstep(1.7,.6,length(vec2(a,b)))*(st<1.5?.9:.55));H-=g*.42+pt*.4;H+=smoothstep(1.7,.6,length(vec2(a,b)))*n1*(st<1.5?.7:.25);}}
          else if(ty>2.5){for(int j=0;j<8;j++){float fj=float(j),h1=h3(vec3(fj,float(i),5.)),cx=(mod(fj,4.)-1.5)*.60+(h1-.5)*.22,cy=((floor(fj/4.)-.5)*1.15+.20*cx*cx)*mix(1.,.48,uN[i].w);vec2 e=vec2(a-cx,b-cy);float l=length(e)+(n2-.5)*.05,sz=.16+.09*h1,k=smoothstep(sz,sz*.45,l),fr=step(st,.5);dk=max(dk,k*mix(.42,1.,fr));H-=k*mix(.5,1.2,fr);float rm=smoothstep(sz*1.9,sz*1.1,l)*smoothstep(sz*.8,sz,l);H+=rm*mix(.35,.12,fr);ls=max(ls,rm*mix(.6,.15,fr));if(h1>.55){float q=smoothstep(.05,.015,abs(e.x*.4+e.y))*smoothstep(sz*2.6,sz*1.2,l);dk=max(dk,q*.6*fr);H-=q*.4;}}}
          else{float R=length(vec2(a,b)),w=atan(b,a);R+=(n1-.5)*.30+.05*sin(w*3.+float(i));
            if(st<.5){dk=max(dk,smoothstep(.66,.55,R)*1.05);float cr=smoothstep(.085,.02,abs(fract(w*.955+n1*.35+float(i)*.3)-.5)*R)*smoothstep(1.9,.7,R)*step(.5,R);dk=max(dk,cr*.85);float ch=smoothstep(.62,.70,R)*smoothstep(.92,.78,R);ls=max(ls,ch*.55);H-=smoothstep(.72,.55,R)*1.4+cr*.6;}
            else{dk=max(dk,smoothstep(.42,.20,R)*.95);float z=smoothstep(1.7,.75,R)*smoothstep(.28,.5,R);ls=max(ls,z*.75);H+=z*(.35+n1*.4)-smoothstep(.55,.22,R);}}
          if(inf>.5){for(int j=0;j<6;j++){float fj=float(j),x=h3(vec3(fj,float(i),1.))*2.6-1.3,y=h3(vec3(fj,float(i),2.))*2.2-1.1;vec2 e=vec2(a-x,b-y);float l=length(e*vec2(1.,.72+.5*h3(vec3(fj,1.,float(i)))))+(n2-.5)*.09,sz=.13+.14*h3(vec3(fj,3.,float(i)));dk=max(dk,smoothstep(sz,sz*.62,l));float rm=smoothstep(sz*2.4,sz*1.1,l)*smoothstep(sz*.7,sz,l);ls=max(ls,rm*.8);H+=rm*.6-smoothstep(sz,sz*.6,l)*.9;}float z=smoothstep(2.3,.9,length(vec2(a,b)));ls=max(ls,z*.7);H+=z*(n2-.3)*.7;}}
        else if(inf>.5&&d<2.4){float z=smoothstep(2.4,.8,length(vec2(a,b)));ls=max(ls,z*.4);}
      }}`,
      )
      .replace(
        "#include <map_fragment>",
        `vec3 bp=vP*uK;float b1=f3(bp*2.3+3.),b2=n3(bp*11.+1.),b3=n3(bp*42.),b4=n3(bp*95.);vec3 bc=mix(vec3(.032,.020,.013),vec3(.132,.083,.051),smoothstep(.30,.56,b1));bc=mix(bc,vec3(.290,.203,.132),smoothstep(.52,.80,b1*.7+b2*.35));bc=mix(bc,vec3(.185,.085,.036),smoothstep(.62,.80,n3(bp*3.7+20.))*.40);bc*=.72+.42*b3+.18*b4;
      // fine cracks from drying, long before the rock closed in
      float ck=abs(n3(bp*7.+n3(bp*19.)*.6)-.5);float cr=smoothstep(.016,.003,ck)*smoothstep(.46,.66,n3(bp*2.1+9.));bc*=1.-.28*cr;
      wounds(vP);bc=mix(bc,mix(bc*1.5,vec3(.40,.285,.180),.55)*(.72+.5*b3),ls*.72);bc=mix(bc,vec3(.010,.0065,.0045),clamp(dk,0.,1.)*.93);
      for(int i=0;i<10;i++){float r=uChip[i].w;if(r<=0.)continue;float l=distance(vP,uChip[i].xyz)/r+(b3-.5)*.7+(b2-.5)*.5;bc=mix(bc,vec3(.62,.545,.43)*(.8+.4*b4),smoothstep(1.,.72,l));}
      // teeth keep their shine
      bc=mix(bc,mix(vec3(.050,.026,.014),vec3(.21,.125,.066),smoothstep(.3,.7,b1+b2*.2)),vB.y*.85);
      // copies made to fill the gaps
      bc=mix(bc,vec3(.30,.275,.235)*(.92+.12*b3),vB.z);
      float ao=clamp(vB.x,0.,1.);bc*=mix(.30,1.,ao*ao);float du=uDust*(1.-vB.z)*smoothstep(.78,.36,ao*.55+n3(bp*5.+40.)*.55);bc=mix(bc,uRock*(.75+.4*b3),clamp(du*1.1,0.,.88));if(!gl_FrontFacing)bc*=.16;diffuseColor.rgb=bc;`,
      )
      .replace(
        "#include <roughnessmap_fragment>",
        "float roughnessFactor=mix(mix(.70,.40,vB.y),.95,clamp(du+dk*.5,0.,1.));roughnessFactor=mix(roughnessFactor,.82,ls*.6);",
      )
      .replace(
        "#include <normal_fragment_maps>",
        `{vec3 p1=dFdx(-vViewPosition),p2=dFdy(-vViewPosition);float hh=(H*.016+(b3*.004+b4*.0018)*(1.-vB.y)-cr*.004)/uK,gx=dFdx(hh),gy=dFdy(hh);vec3 r1=cross(p2,normal),r2=cross(normal,p1);float dt=dot(p1,r1);if(abs(dt)>0.)normal=normalize(abs(dt)*normal-sign(dt)*(gx*r1+gy*r2));}`,
      )
      .replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>\nif(uHot.w>0.){float l=distance(vP,uHot.xyz)/uHot.w;totalEmissiveRadiance+=vec3(.95,.50,.10)*.10*smoothstep(1.25,.75,l)*smoothstep(.55,.95,l)*(.75+.25*sin(uTime*4.));}`,
      );
  });
}
