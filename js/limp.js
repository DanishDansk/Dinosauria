// What happens when the muscles let go. A dying animal becomes a set of points at its joints: a stiff trunk, a stiff skull,
// and loose chains for the neck, the tail and the legs. Gravity, the ground and friction do the rest.
import * as T from "../lib/three.module.min.js";
import { clamp, ss } from "./util.js";
const g0 = 9.81,
  v3 = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  qt = () => new T.Quaternion(),
  A = v3(),
  B = v3(),
  C = v3(),
  D = v3(),
  M4 = new T.Matrix4();

/** Reads a model once: where the points go and how thick the body is around each of them. Model units, relative to a bone. */
function plan(M) {
  if (M.limp) return M.limp;
  const m = M.m,
    X = {},
    ix = {};
  m.bones.forEach((b, i) => {
    X[b.n] = b.x;
    ix[b.n] = i;
  });
  const P = M.g.attributes.position.array,
    I = M.g.attributes.skinIndex.array,
    W = M.g.attributes.skinWeight.array,
    n = P.length / 3,
    st = Math.max(1, Math.floor(n / 9000)),
    S = [];
  let x0 = 1e9,
    x1 = -1e9,
    ty = 0,
    ny = 0;
  for (let i = 0; i < n; i += st) {
    let k = 0,
      w = -1;
    for (let j = 0; j < 4; j++)
      if (W[i * 4 + j] > w) {
        w = W[i * 4 + j];
        k = I[i * 4 + j];
      }
    const x = P[i * 3],
      y = P[i * 3 + 1];
    S.push([x, y, P[i * 3 + 2], k]);
    if (x < x0) {
      x0 = x;
      ty = y;
    }
    if (x > x1) {
      x1 = x;
      ny = y;
    }
  }
  const pc = (a, q) =>
      a.length ? a.sort((p, r) => p - r)[Math.min(a.length - 1, Math.floor(a.length * q))] : 0,
    set = (ks) => new Set(ks.filter((k) => k in ix).map((k) => ix[k]));
  /** The body cut through at x: [middle, half height, half width]. */
  const cut = (x, d, ks) => {
    const s = set(ks);
    let a = [];
    for (let g = 1; g < 6; g++) {
      a = S.filter((q) => s.has(q[3]) && Math.abs(q[0] - x) < d * g);
      if (a.length > 14) break;
    }
    if (a.length < 4) return null;
    const lo = pc(
        a.map((q) => q[1]),
        0.03,
      ),
      hi = pc(
        a.map((q) => q[1]),
        0.97,
      );
    return [
      (lo + hi) / 2,
      (hi - lo) / 2,
      pc(
        a.map((q) => Math.abs(q[2])),
        0.95,
      ),
    ];
  };
  /** How thick a leg is at a joint, sideways. */
  const thick = (ks, x, y, w, r) => {
    const s = set(ks),
      a = S.filter((q) => q[2] > 0 && s.has(q[3]) && Math.hypot(q[0] - x, q[1] - y) < r).map((q) =>
        Math.abs(q[2] - w),
      );
    return a.length > 5 ? pc(a, 0.85) : r * 0.25;
  };
  const N = [],
    id = {},
    add = (k, b, o, r, w, c = -1) => {
      id[k] = N.length;
      N.push({ b, o, r, w, c });
      return N.length - 1;
    },
    rel = (x, y, z, b) => [x - X[b][0], y - X[b][1], z - X[b][2]];
  const nk = X.neck1 ? "neck1" : "head",
    L = X[nk][0] - X.hips[0],
    tr = ["hips", "chest"];
  // the trunk: three rings of eight points on its real outline
  for (const f of [-0.1, 0.4, 0.82]) {
    const x = X.hips[0] + f * L,
      c = cut(x, L * 0.05, f < 0 ? [...tr, "tail1"] : tr) || [X.hips[1], m.hip * 0.25, m.hip * 0.2],
      b = x < X.chest[0] ? "hips" : "chest";
    for (let j = 0; j < 8; j++) {
      const a = (j * Math.PI) / 4;
      add("t" + f + j, b, rel(x, c[0] + c[1] * Math.sin(a), c[2] * Math.cos(a), b), 0, 0.62 / 24, 0);
    }
  }
  const mid = cut(X.hips[0] + 0.35 * L, L * 0.12, tr) || [X.hips[1], m.hip * 0.25, m.hip * 0.2],
    box = [X.hips[0] - 0.12 * L, X.hips[0] + 0.95 * L, mid[0] - mid[1], mid[0] + mid[1], mid[2]];
  add("hc", "hips", [0, 0, 0], 0, 0.01, 0);
  add("cc", "chest", [0, 0, 0], 0, 0.01, 0);
  // the skull, frill and horns included
  const hs = set(["head", "jaw"]),
    hx = S.filter((q) => hs.has(q[3])).map((q) => q[0]),
    h0 = pc(hx, 0.01),
    h1 = pc(hx, 0.995);
  add("H", "head", [0, 0, 0], 0, 0.02, 1);
  for (const f of [0.12, 0.5, 0.86]) {
    const x = h0 + (h1 - h0) * f,
      c = cut(x, (h1 - h0) * 0.08, ["head", "jaw"]);
    if (c)
      for (const [u, w] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ])
        add("h" + f + u + w, "head", rel(x, c[0] + c[1] * u, c[2] * w, "head"), 0, 0.004, 1);
  }
  add("S", "head", rel(x1, ny, 0, "head"), 0, 0.004, 1);
  const sticks = [],
    bends = [],
    legs = [],
    bone = {};
  // the neck
  const ne = ["neck1", "neck2"].filter((b) => X[b]);
  if (ne.length) {
    add("n0", ne[0], [0, 0, 0], 0, 0.02, 0);
    for (let i = 1; i < ne.length; i++) {
      const c = cut(X[ne[i]][0], L * 0.05, ne);
      add("n" + i, ne[i], [0, 0, 0], c ? Math.min(c[1], c[2]) * 0.95 : L * 0.08, 0.03);
    }
    const e = ne.map((b, i) => "n" + i).concat("H");
    for (let i = 0; i < e.length - 1; i++) {
      if (!(i == e.length - 2 && e.length == 1)) sticks.push([e[i], e[i + 1]]);
      bone[ne[i]] = [e[i], e[i + 1]];
    }
    const lg = (X.head[0] - X[ne[0]][0] + Math.abs(X.head[1] - X[ne[0]][1])) / L,
      lo = ss(0.5, 1.5, lg);
    bends.push(["cc", e[1], e[0], 0.98 - 0.1 * lo]);
    if (e.length > 2) bends.push([e[0], e[2], e[1], 0.975 - 0.16 * lo]);
    bends.push([e[e.length - 2], "S", "H", 0.965 - 0.12 * lo]);
  }
  // the tail
  const ta = ["tail1", "tail2", "tail3", "tail4"].filter((b) => X[b]);
  ta.forEach((b, i) => {
    const c = cut(X[b][0], L * 0.06, ta);
    add("a" + i, b, [0, 0, 0], c ? c[2] * 0.92 : L * 0.05, i ? [0.05, 0.035, 0.02][i - 1] : 0.02, i ? -1 : 0);
  });
  {
    const l = ta.at(-1),
      c = cut(x0 + (X[l][0] - x0) * 0.15, L * 0.05, ta);
    add("a" + ta.length, l, rel(x0, ty, 0, l), c ? c[2] * 0.7 : L * 0.02, 0.008);
  }
  ta.forEach((b, i) => {
    sticks.push(["a" + i, "a" + (i + 1)]);
    bone[b] = ["a" + i, "a" + (i + 1)];
    bends.push([i ? "a" + (i - 1) : "hc", "a" + (i + 1), "a" + i, 0.9]);
  });
  // the legs
  const LL = m.hip;
  for (const l of m.legs)
    for (const [s, z] of [
      ["R", 1],
      ["L", -1],
    ]) {
      const [U, K, An, F, To] = l.j,
        q = l.n + s,
        b = (k) => l.n + k + s,
        w = l.w,
        sg = (a, p, c) => Math.sign(p[0] - (a[0] + c[0]) / 2) || 1;
      add(q + "U", b("up"), [0, 0, 0], 0, 0.02, 0);
      add(q + "K", b("lo"), [0, 0, 0], thick([b("up"), b("lo")], K[0], K[1], w, LL * 0.12), 0.045);
      add(q + "A", b("mt"), [0, 0, 0], thick([b("lo"), b("mt")], An[0], An[1], w, LL * 0.08), 0.02);
      add(q + "F", b("ft"), [0, 0, 0], thick([b("mt"), b("ft")], F[0], F[1], w, LL * 0.09) * 0.8, 0.012);
      add(q + "T", b("ft"), [To[0] - F[0], To[1] - F[1], 0], LL * 0.012, 0.005);
      for (const [i, j, k] of [
        ["U", "K", "up"],
        ["K", "A", "lo"],
        ["A", "F", "mt"],
        ["F", "T", "ft"],
      ]) {
        sticks.push([q + i, q + j]);
        bone[b(k)] = [q + i, q + j];
      }
      legs.push({
        w,
        U: id[q + "U"],
        K: id[q + "K"],
        A: id[q + "A"],
        F: id[q + "F"],
        T: id[q + "T"],
        s: z,
        fore: l.n == "fore",
        kn: sg(U, K, An),
        an: sg(K, An, F),
        op: null,
        n: l.n,
      });
    }
  for (const l of legs) l.op = legs.find((q) => q.n == l.n && q !== l);
  return (M.limp = {
    N,
    id,
    box: [box[0] - X.hips[0], box[1] - X.hips[0], box[2] - X.hips[1], box[3] - X.hips[1], box[4]],
    sticks: sticks.map((s) => s.map((k) => id[k])),
    bends: bends.map((b) => [id[b[0]], id[b[1]], id[b[2]], b[3]]),
    legs,
    bone: Object.entries(bone).map(([b, [i, j]]) => [b, id[i], id[j]]),
    par: Object.fromEntries(m.bones.map((b) => [b.n, b.p < 0 ? null : m.bones[b.p].n])),
  });
}

/** Best-fitting rotation of a cloud of points, warm-started from the last one (Müller and others 2016). */
function turn(a, q, n = 3) {
  for (let k = 0; k < n; k++) {
    M4.makeRotationFromQuaternion(q);
    const e = M4.elements;
    const wx = e[1] * a[2] - e[2] * a[1] + e[5] * a[5] - e[6] * a[4] + e[9] * a[8] - e[10] * a[7],
      wy = e[2] * a[0] - e[0] * a[2] + e[6] * a[3] - e[4] * a[5] + e[10] * a[6] - e[8] * a[8],
      wz = e[0] * a[1] - e[1] * a[0] + e[4] * a[4] - e[5] * a[3] + e[8] * a[7] - e[9] * a[6];
    const d =
        Math.abs(
          e[0] * a[0] +
            e[1] * a[1] +
            e[2] * a[2] +
            e[4] * a[3] +
            e[5] * a[4] +
            e[6] * a[5] +
            e[8] * a[6] +
            e[9] * a[7] +
            e[10] * a[8],
        ) + 1e-9,
      w = Math.hypot(wx, wy, wz) / d;
    if (w < 1e-7) break;
    A.set(wx, wy, wz).normalize();
    q.premultiply(Q0.setFromAxisAngle(A, w)).normalize();
  }
  return q;
}
const Q0 = qt(),
  Q1 = qt();

export class Limp {
  /** H: ground height. v: how fast it was going. side: 1 falls to its right, -1 to its left. shove: [x,z] speed of a blow. tone: how long the legs keep holding, in units of its own size. */
  constructor(rig, { H, v = 0, yaw = 0, side = Math.random() < 0.5 ? 1 : -1, shove = null, tone = 1 } = {}) {
    const p = (this.pl = plan(rig.M)),
      n = p.N.length;
    this.rig = rig;
    this.H = H || (() => 0);
    this.t = 0;
    this.still = 0;
    this.asleep = false;
    this.side = side;
    this.n = n;
    const P = (this.P = new Float64Array(n * 3)),
      q = (this.q = new Float64Array(n * 3)),
      R = (this.R = new Float64Array(n));
    this.w = new Float64Array(n);
    this.gy = new Float64Array(n);
    this.s = rig.s;
    this.len = rig.len;
    // start from wherever the living animal was in its stride
    rig.root.updateMatrixWorld(true);
    const b = rig.b;
    p.N.forEach((o, i) => {
      A.set(...o.o).applyMatrix4(b[o.b].matrixWorld);
      P[i * 3] = A.x;
      P[i * 3 + 1] = A.y;
      P[i * 3 + 2] = A.z;
      R[i] = o.r * rig.s;
      this.w[i] = o.w;
    });
    this.qw = {};
    for (const o of rig.list) o.getWorldQuaternion((this.qw[this.name(o)] = qt()));
    this.hip0 = b.hips.getWorldPosition(v3());
    // the two stiff lumps
    this.C = [0, 1].map((c) => {
      const I = [],
        c0 = v3();
      let m = 0;
      p.N.forEach((o, i) => {
        if (o.c == c) {
          I.push(i);
          m += o.w;
          c0.x += P[i * 3] * o.w;
          c0.y += P[i * 3 + 1] * o.w;
          c0.z += P[i * 3 + 2] * o.w;
        }
      });
      c0.divideScalar(m);
      return {
        I,
        m,
        c0,
        r: I.map((i) => [P[i * 3] - c0.x, P[i * 3 + 1] - c0.y, P[i * 3 + 2] - c0.z]),
        q: qt(),
        c: c0.clone(),
      };
    });
    const dist = (this.dist = (i, j) =>
      Math.hypot(P[i * 3] - P[j * 3], P[i * 3 + 1] - P[j * 3 + 1], P[i * 3 + 2] - P[j * 3 + 2]));
    this.S = p.sticks.map(([i, j]) => [i, j, dist(i, j)]);
    this.Bn = p.bends.map(([i, j, k, f]) => [i, j, (dist(i, k) + dist(k, j)) * f, dist(i, j)]);
    this.bd = p.bone.map(([k, i, j]) => [k, i, j, this.dir(i, j, v3())]);
    this.L = p.legs.map((l, i) => ({
      ...l,
      l1: dist(l.U, l.K),
      l2: dist(l.K, l.A),
      l3: dist(l.A, l.F),
      l4: dist(l.F, l.T),
      ua: dist(l.U, l.A),
      kf: dist(l.K, l.F),
      at: dist(l.A, l.T),
      k0: v3(P[l.K * 3] - P[l.U * 3], P[l.K * 3 + 1] - P[l.U * 3 + 1], P[l.K * 3 + 2] - P[l.U * 3 + 2]),
      i,
    }));
    for (const l of this.L) l.op = this.L.find((q) => q.n == l.n && q.i != l.i);
    this.fx = v3(Math.cos(yaw), 0, -Math.sin(yaw));
    const sx = Math.sin(yaw) * side,
      sz = Math.cos(yaw) * side,
      T0 = Math.sqrt(rig.hip / g0),
      h0 = rig.hip;
    this.T0 = T0;
    // each leg gives way in its own time, the ones on the falling side first
    for (const l of this.L)
      l.hold = tone * T0 * (l.s * side > 0 ? 0.25 + Math.random() * 0.4 : 1.3 + Math.random() * 0.9);
    this.slack = tone * T0 * (0.7 + Math.random() * 0.5);
    // it keeps its speed, and it is already tipping over
    const lean = 0.42 * Math.sqrt(g0 * h0),
      y0 = P[p.id.hc * 3 + 1] - h0;
    for (let i = 0; i < n; i++) {
      const y = clamp((P[i * 3 + 1] - y0) / h0, 0, 1.6),
        k = y * y;
      let vx = this.fx.x * v * Math.min(1, y + 0.15) + sx * lean * k,
        vz = this.fx.z * v * Math.min(1, y + 0.15) + sz * lean * k;
      if (shove) {
        vx += shove[0] * k;
        vz += shove[1] * k;
      }
      q[i * 3] = vx;
      q[i * 3 + 1] = 0;
      q[i * 3 + 2] = vz;
    }
    this.push = [sx * g0 * 0.22, sz * g0 * 0.22];
    this.lat = v3(Math.sin(yaw) * side, 0, Math.cos(yaw) * side);
    {
      const b = p.box,
        wide = (b[4] * 2) / (b[3] - b[2]);
      this.roll =
        wide > 1.25
          ? 0
          : wide > 0.98 && Math.random() < 0.45
            ? 0
            : (0.62 * g0) / (((b[3] - b[2]) / 2) * rig.s);
    }
    this.bx = p.box.map((q) => q * rig.s);
    for (const l of this.L) l.out = this.bx[4] < l.w * rig.s + (l.l1 + l.l2) * 0.62;
    this.arm = { R: qt(), L: qt() };
    this.wear();
  }
  name(o) {
    const l = this.rig.list,
      i = l.indexOf(o);
    return this.rig.m.bones[i].n;
  }
  dir(i, j, o) {
    const P = this.P;
    return o.set(P[j * 3] - P[i * 3], P[j * 3 + 1] - P[i * 3 + 1], P[j * 3 + 2] - P[i * 3 + 2]).normalize();
  }
  /** Pulls two points towards a distance; k is how firmly. */
  tie(i, j, l, k = 1) {
    const P = this.P,
      a = i * 3,
      b = j * 3,
      x = P[b] - P[a],
      y = P[b + 1] - P[a + 1],
      z = P[b + 2] - P[a + 2],
      d = Math.sqrt(x * x + y * y + z * z) || 1e-6,
      wi = 1 / this.w[i],
      wj = 1 / this.w[j],
      f = (((d - l) / d) * k) / (wi + wj);
    P[a] += x * f * wi;
    P[a + 1] += y * f * wi;
    P[a + 2] += z * f * wi;
    P[b] -= x * f * wj;
    P[b + 1] -= y * f * wj;
    P[b + 2] -= z * f * wj;
  }
  far(i, j) {
    return this.dist(i, j);
  }
  /** Keeps a hinge bent the right way: point k stays on its side of the line i-j, as seen along the trunk. */
  hinge(i, k, j, s, m, f) {
    const P = this.P,
      d =
        ((P[k * 3] - (P[i * 3] + P[j * 3]) / 2) * f.x +
          (P[k * 3 + 1] - (P[i * 3 + 1] + P[j * 3 + 1]) / 2) * f.y +
          (P[k * 3 + 2] - (P[i * 3 + 2] + P[j * 3 + 2]) / 2) * f.z) *
        s;
    if (d >= m) return;
    const wk = 1 / this.w[k],
      wi = 1 / this.w[i],
      wj = 1 / this.w[j],
      e = ((m - d) * s * 0.6) / (wk + (wi + wj) * 0.25);
    for (const [q, g] of [
      [k, wk],
      [i, -wi * 0.5],
      [j, -wj * 0.5],
    ]) {
      P[q * 3] += f.x * e * g;
      P[q * 3 + 1] += f.y * e * g;
      P[q * 3 + 2] += f.z * e * g;
    }
  }
  /** Moves point k by B and pushes point u back, so that nothing gains speed out of nowhere. */
  shove(k, u) {
    const P = this.P,
      a = this.w[k],
      b = this.w[u] * 4,
      m = a + b;
    for (const [q, g] of [
      [k, b / m],
      [u, -a / m],
    ]) {
      P[q * 3] += B.x * g;
      P[q * 3 + 1] += B.y * g;
      P[q * 3 + 2] += B.z * g;
    }
  }
  sub(h) {
    const { P, q, n, w, R, gy } = this,
      t = (this.t += h),
      wet = 0.0,
      damp = Math.exp(-h * (t < this.T0 * 2.2 ? 0.25 : t < this.T0 * 5 ? 2.2 : 6));
    for (let i = 0; i < n; i++) {
      const a = i * 3,
        y = P[a + 1],
        un = y < 0;
      let vx = q[a],
        vy = q[a + 1] - g0 * h * (un ? 0.18 : 1),
        vz = q[a + 2];
      if (t < this.T0 * 1.1 && this.push) {
        const k = clamp((y - gy[i]) / this.rig.hip, 0, 1.4);
        vx += this.push[0] * h * k;
        vz += this.push[1] * h * k;
      }
      const d = un ? Math.exp(-h * 3.5) : damp;
      vx *= d;
      vy *= d;
      vz *= d;
      q[a] = P[a];
      q[a + 1] = y;
      q[a + 2] = P[a + 2];
      P[a] += vx * h;
      P[a + 1] += vy * h;
      P[a + 2] += vz * h;
      gy[i] = this.H(P[a], P[a + 2]) + R[i];
    }
    // a narrow body doesn't stay on its belly: it rolls onto its side
    if (this.roll && t < this.T0 * 6) {
      const c = this.C[0],
        k =
          this.roll *
          h *
          h *
          ss(0.08, 0.4, A.set(0, 1, 0).applyQuaternion(c.q).y) *
          ss(this.T0 * 0.25, this.T0 * 0.8, t),
        L = this.lat;
      if (k > 0)
        for (const i of c.I) {
          const a = i * 3,
            x = P[a] - c.c.x,
            y = P[a + 1] - c.c.y,
            l = x * L.x + (P[a + 2] - c.c.z) * L.z;
          P[a] += L.x * y * k;
          P[a + 2] += L.z * y * k;
          P[a + 1] -= l * k;
        }
    }
    const f = C.copy(this.fx).applyQuaternion(this.C[0].q);
    for (let it = 0; it < 3; it++) {
      for (const [i, j, l] of this.S) this.tie(i, j, l);
      const ts = 1 - ss(this.slack * 0.5, this.slack, t);
      for (const [i, j, l, r] of this.Bn) {
        const d = this.far(i, j);
        if (ts > 0.01) this.tie(i, j, r, ts * 0.35);
        if (d < l) this.tie(i, j, l, 0.6);
      }
      for (const l of this.L) {
        const k = 1 - ss(l.hold * 0.45, l.hold, t);
        if (k > 0.01) {
          this.tie(l.U, l.A, l.ua, k * 0.9);
          this.tie(l.K, l.F, l.kf, k * 0.9);
          this.tie(l.A, l.T, l.at, k * 0.7);
        }
        let d = this.far(l.U, l.A),
          a = l.l1 + l.l2;
        if (d < a * 0.46) this.tie(l.U, l.A, a * 0.46, 0.6);
        else if (d > a * 0.95) this.tie(l.U, l.A, a * 0.95, 0.6);
        d = this.far(l.K, l.F);
        a = l.l2 + l.l3;
        if (d < a * 0.52) this.tie(l.K, l.F, a * 0.52, 0.6);
        else if (d > a * 0.96) this.tie(l.K, l.F, a * 0.96, 0.6);
        d = this.far(l.A, l.T);
        a = l.l3 + l.l4;
        if (d < a * 0.62) this.tie(l.A, l.T, a * 0.62, 0.5);
        this.hinge(l.U, l.K, l.A, l.kn, l.l1 * 0.14, f);
        this.hinge(l.K, l.A, l.F, l.an, l.l2 * 0.12, f);
        // the thigh can only swing so far in its socket
        D.copy(l.k0).applyQuaternion(this.C[0].q);
        A.set(P[l.K * 3] - P[l.U * 3], P[l.K * 3 + 1] - P[l.U * 3 + 1], P[l.K * 3 + 2] - P[l.U * 3 + 2]);
        const L2 = l.l1 * l.l1,
          c = A.dot(D) / L2,
          c0 = 0.52;
        if (c < c0) {
          B.copy(A)
            .addScaledVector(D, -c)
            .normalize()
            .multiplyScalar(l.l1 * Math.sqrt(1 - c0 * c0))
            .addScaledVector(D, c0)
            .sub(A)
            .multiplyScalar(0.35);
          this.shove(l.K, l.U);
        }
        // and it can't pass through the belly
        const bx = this.bx,
          hc = this.pl.id.hc,
          iq = Q1.copy(this.C[0].q).multiply(this.qw.hips).invert();
        if (l.out)
          for (const k of [l.A, l.F, l.T]) {
            A.set(
              P[k * 3] - P[hc * 3],
              P[k * 3 + 1] - P[hc * 3 + 1],
              P[k * 3 + 2] - P[hc * 3 + 2],
            ).applyQuaternion(iq);
            if (A.x < bx[0] || A.x > bx[1] || A.y < bx[2] || A.y > bx[3]) continue;
            const y = (A.y - (bx[2] + bx[3]) / 2) / ((bx[3] - bx[2]) / 2),
              z = bx[4] * Math.sqrt(Math.max(0, 1 - y * y)) * 0.9 + R[k] * 0.6 - A.z * l.s;
            if (z > 0) {
              B.set(0, 0, Math.min(z, l.l1 * 0.2) * l.s * 0.3).applyQuaternion(Q0.copy(iq).invert());
              this.shove(k, l.U);
            }
          }
        // two legs can't be in the same place
        if (l.i < l.op.i)
          for (const [i, j] of [
            [l.K, l.op.K],
            [l.A, l.op.A],
            [l.F, l.op.F],
            [l.K, l.op.A],
            [l.A, l.op.K],
          ]) {
            const m = (R[i] + R[j]) * 0.95;
            if (this.far(i, j) < m) this.tie(i, j, m, 0.7);
          }
      }
      for (const c of this.C) {
        let x = 0,
          y = 0,
          z = 0;
        for (const i of c.I) {
          const m = w[i];
          x += P[i * 3] * m;
          y += P[i * 3 + 1] * m;
          z += P[i * 3 + 2] * m;
        }
        x /= c.m;
        y /= c.m;
        z /= c.m;
        const a = (this.a ??= new Float64Array(9));
        a.fill(0);
        c.I.forEach((i, k) => {
          const m = w[i],
            r = c.r[k],
            X = (P[i * 3] - x) * m,
            Y = (P[i * 3 + 1] - y) * m,
            Z = (P[i * 3 + 2] - z) * m;
          a[0] += X * r[0];
          a[1] += Y * r[0];
          a[2] += Z * r[0];
          a[3] += X * r[1];
          a[4] += Y * r[1];
          a[5] += Z * r[1];
          a[6] += X * r[2];
          a[7] += Y * r[2];
          a[8] += Z * r[2];
        });
        turn(a, c.q);
        c.c.set(x, y, z);
        c.I.forEach((i, k) => {
          A.set(...c.r[k]).applyQuaternion(c.q);
          P[i * 3] = x + A.x;
          P[i * 3 + 1] = y + A.y;
          P[i * 3 + 2] = z + A.z;
        });
      }
      for (let i = 0; i < n; i++) {
        const a = i * 3,
          p = gy[i] - P[a + 1];
        if (p <= 0) continue;
        P[a + 1] = gy[i];
        const dx = P[a] - q[a],
          dz = P[a + 2] - q[a + 2],
          e = Math.hypot(dx, dz),
          m = p * 0.9 + h * h * g0 * 0.8;
        if (e <= m) {
          P[a] = q[a];
          P[a + 2] = q[a + 2];
        } else {
          const k = m / e;
          P[a] -= dx * k;
          P[a + 2] -= dz * k;
        }
      }
    }
    let mx = 0;
    for (let i = 0; i < n * 3; i++) {
      const v = (P[i] - q[i]) / h;
      q[i] = v;
      if (Math.abs(v) > mx) mx = Math.abs(v);
    }
    this.still = mx < 0.1 * Math.sqrt(this.len) + 0.05 ? this.still + h : 0;
  }
  step(dt) {
    if (this.asleep) {
      if (!this.worn) {
        this.wear();
        this.worn = true;
      }
      return;
    }
    const n = Math.max(1, Math.min(6, Math.ceil(dt / 0.0085)));
    for (let i = 0; i < n; i++) this.sub(dt / n);
    if ((this.still > 0.4 && this.t > this.T0 * 3) || this.t > this.end) {
      this.asleep = true;
    }
    this.worn = false;
    this.wear();
  }
  end = 9;
  /** Skips to the end: for an animal that has been lying there for a while. */
  settle() {
    for (let i = 0; i < 620 && !(this.still > 0.3 && this.t > this.T0 * 3); i++) this.sub(0.0085);
    this.asleep = true;
    this.wear();
    this.worn = true;
    return this;
  }
  /** Something pulls at the body near x, z: d is the direction, k the speed. */
  tug(x, z, dx, dz, k, up = 0.4) {
    const { P, q, n } = this,
      r = this.len * 0.22;
    let hit = false;
    for (let i = 0; i < n; i++) {
      const e = Math.hypot(P[i * 3] - x, P[i * 3 + 2] - z),
        f = Math.max(0, 1 - e / r);
      if (f > 0) {
        q[i * 3] += dx * k * f;
        q[i * 3 + 1] += k * up * f;
        q[i * 3 + 2] += dz * k * f;
        hit = true;
      }
    }
    if (hit) {
      this.asleep = false;
      this.still = 0;
      this.push = null;
      this.end = this.t + 2.5;
    }
  }
  /** Where the trunk lies and which way it points. */
  axis(o = {}) {
    const { P } = this,
      p = this.pl.id,
      a = p.hc * 3,
      b = (p.n0 ?? p.H) * 3;
    o.x = P[a];
    o.z = P[a + 2];
    o.yaw = Math.atan2(-(P[b + 2] - P[a + 2]), P[b] - P[a]);
    return o;
  }
  /** Puts the points back on the skeleton. */
  wear() {
    const r = this.rig,
      b = r.b,
      p = this.pl,
      [c, h] = this.C,
      w = (this.wq ??= {}),
      P = this.P,
      W = (k) => (w[k] ??= qt());
    A.copy(this.hip0).sub(c.c0).applyQuaternion(c.q).add(c.c);
    r.root.position.copy(A);
    r.root.rotation.set(0, 0, 0);
    r.pose.rotation.set(0, 0, 0);
    r.pose.position.set(0, 0, 0);
    b.hips.position.set(0, 0, 0);
    W("hips").copy(c.q).multiply(this.qw.hips);
    b.hips.quaternion.copy(w.hips);
    W("chest").copy(c.q).multiply(this.qw.chest);
    const loc = (k) => {
      b[k].quaternion.copy(w[p.par[k]]).invert().multiply(w[k]);
    };
    loc("chest");
    const dl = (this.dl ??= {});
    for (const [k, i, j, d0] of this.bd) {
      const pa = p.par[k],
        Dp = pa == "hips" || pa == "chest" ? c.q : dl[pa] || c.q,
        d = (dl[k] ??= qt());
      A.copy(d0).applyQuaternion(Dp);
      this.dir(i, j, B);
      d.setFromUnitVectors(A, B).multiply(Dp);
      W(k).copy(d).multiply(this.qw[k]);
      loc(k);
    }
    W("head").copy(h.q).multiply(this.qw.head);
    loc("head");
    if (b.jaw) {
      const g = ss(0.1, 0.6, this.t / Math.max(0.2, this.T0 * 2));
      b.jaw.rotation.set(0, 0, r.m.jawRest - 0.1 - 0.16 * g);
    }
    for (const s of ["R", "L"]) {
      const a = b["arm" + s];
      if (!a) continue;
      A.set(0, -1, 0).applyQuaternion(Q1.copy(w.chest).invert());
      B.set(0.3, -1, 0).normalize();
      D.copy(B).multiplyScalar(0.75).add(A).normalize();
      this.arm[s].slerp(Q0.setFromUnitVectors(B, D), 0.12);
      a.quaternion.copy(this.arm[s]);
    }
  }
  /** The pose as plain numbers, so it can be saved and put on a skeleton 67 million years later. */
  save() {
    const f = (v) => [v.x, v.y, v.z].map((q) => +q.toFixed(3)),
      qs = (q) => [q.x, q.y, q.z, q.w].map((v) => +v.toFixed(3)),
      o = {};
    for (const k in this.wq) o[k] = qs(this.wq[k]);
    const h = this.rig.b.hips.getWorldPosition(v3());
    o.y = +(h.y - this.H(h.x, h.z)).toFixed(3);
    return o;
  }
}
