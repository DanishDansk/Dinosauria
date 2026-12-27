// One animal in a dark room, next to the globe. The game's own renderer draws it, behind the page.
// Also here: what every animal weighs, what it sounds like, and the person who stands next to it for size.
import * as T from "../lib/three.module.min.js";
import { prep } from "./engine.js";
import { Rig, MODELS, loadModel, unload } from "./rig.js";
import { limits, mass } from "./physics.js";
import { MORE } from "./animals2.js";
import { clamp, damp, ss, rng } from "./util.js";
const KIND = { hatch: "me", teen: "me", sub: "me", king: "me" };
/** What each one sounds like. All guesses. */
export const CALL = {
  hatch: "chirp",
  teen: "growl",
  sub: "growl",
  king: "rumble",
  nano: "growl",
  trike: "snort",
  trikej: "snort",
  anky: "snort",
  edmo: "call",
  orni: "call",
  thes: "call",
  lepto: "call",
  pachy: "snort",
  raptor: "hiss",
  anzu: "hiss",
  croc: "hiss",
  mammal: "hiss",
  frog: "croak",
  allo: "growl",
  spino: "growl",
  dilo: "growl",
  coelo: "hiss",
  stego: "snort",
  brachio: "rumble",
  toro: "snort",
  denver: "snort",
  sphae: "snort",
  pachyj: "snort",
  trier: "squeak",
  pecti: "hiss",
  eoneo: "hiss",
  avis: "kree",
  broda: "loon",
  alamo: "rumble",
  dineo: "hiss",
  augus: "honk",
  carno: "growl",
  joaq: "growl",
  titmy: "rumble",
  majun: "growl",
  masia: "hiss",
  rapet: "rumble",
  rahon: "hiss",
  minqa: "honk",
  chena: "growl",
  rajas: "growl",
  isisa: "rumble",
  magya: "snort",
  zalmo: "call",
  aster: "call",
  charo: "horn",
  oloro: "horn",
  qianz: "growl",
  coryt: "rumble",
  tarbo: "rumble",
  theri: "snort",
  deino: "honk",
  vega: "quack",
};
/** The ones with feathers or hair. */
export const FUR = [
  "hatch",
  "orni",
  "raptor",
  "anzu",
  "mammal",
  "dineo",
  "pecti",
  "rahon",
  "trier",
  "eoneo",
  "coryt",
  "theri",
  "deino",
  "avis",
  "broda",
  "aster",
  "vega",
];
/** A shop-window dummy, 1.75 m tall, for size. With you=true it gets clothes, a hat and a rucksack. */
export function person(you) {
  const g = new T.Group(),
    M = (c) => prep(new T.MeshStandardMaterial({ color: c, roughness: 0.9 }), "dummy"),
    grey = you ? null : M("#b9bdb4"),
    mats = {},
    add = (geo, x, y, z, rz = 0, rx = 0, c = "#7d8f99") => {
      const m = grey || (mats[c] ??= M(c)),
        q = new T.Mesh(geo, m);
      q.position.set(x, y, z);
      q.rotation.set(rx, 0, rz);
      q.castShadow = q.receiveShadow = true;
      g.add(q);
      return q;
    },
    cap = (r, l) => new T.CapsuleGeometry(r, l, 6, 14);
  const SK = "#c99a74",
    TR = "#5d5140",
    BO = "#33291e",
    sh = (q, c) => {
      if (you) q.material = mats[c] ??= M(c);
      return q;
    },
    head = sh(add(new T.SphereGeometry(0.105, 20, 16), 0, 1.635, 0), SK);
  head.scale.set(1.05, 1.22, 0.86);
  sh(add(cap(0.05, 0.08), 0, 1.49, 0), SK);
  const ch = add(cap(0.15, 0.2), 0, 1.25, 0);
  ch.scale.set(0.78, 1, 1.18);
  const hp = sh(add(cap(0.14, 0.08), 0, 0.98, 0), TR);
  hp.scale.set(0.8, 1, 1.12);
  for (const s of [-1, 1]) {
    sh(add(cap(0.075, 0.32), 0, 0.7, s * 0.1), TR);
    sh(add(cap(0.052, 0.34), -0.01, 0.27, s * 0.105), TR);
    const f = sh(add(cap(0.04, 0.14), 0.05, 0.04, s * 0.105, Math.PI / 2), BO);
    f.scale.z = 1.1;
    add(cap(0.045, 0.24), 0, 1.23, s * 0.235, 0, -s * 0.13);
    sh(add(cap(0.036, 0.23), 0.02, 0.95, s * 0.275, 0.06, -s * 0.06), SK);
  }
  if (you) {
    const br = sh(add(new T.CylinderGeometry(0.19, 0.2, 0.014, 26), 0.01, 1.722, 0, -0.06), "#cdb37e");
    br.scale.z = 0.92;
    const cr = sh(add(new T.CylinderGeometry(0.085, 0.105, 0.1, 22), 0.005, 1.768, 0, -0.06), "#cdb37e");
    cr.scale.z = 0.9;
    sh(add(new T.CylinderGeometry(0.107, 0.107, 0.022, 22), 0.005, 1.735, 0, -0.06), "#5a3424");
    const bg = sh(add(new T.CapsuleGeometry(0.12, 0.2, 6, 14), -0.2, 1.22, 0), "#8c3f2a");
    bg.scale.set(0.72, 1, 1.12);
    for (const s of [-1, 1])
      sh(add(new T.BoxGeometry(0.03, 0.34, 0.035), 0.115, 1.27, s * 0.105, 0.03), "#6d2f20");
  }
  return g;
}
// weights for animals that don't live in the game world: [length, kg]
export const OTHER = {
  stego: [7, 4500],
  brachio: [22, 35000],
  allo: [8.5, 1900],
  spino: [14, 7400],
  dilo: [6.5, 400],
  coelo: [2.8, 20],
  ...Object.fromEntries(MORE.filter((a) => a.d).map((a) => [a.id, a.d])),
};
const kindOf = (n, l) => KIND[n] || (n == "edmo" && l < 6 ? "calf" : n);
export const bodyMass = (n, l) => (OTHER[n] ? OTHER[n][1] * (l / OTHER[n][0]) ** 3 : mass(kindOf(n, l), l)),
  push = (n, l, m) => (OTHER[n] ? 9.81 * Math.min(0.56, 0.62 * m ** -0.15) : limits(kindOf(n, l), l).acc);
/** A length and a weight in words. */
export const size = (l, kg) =>
  `${l < 1 ? Math.round(l * 100) + " cm" : +l.toFixed(1) + " m"}, about ${kg < 1 ? Math.round(kg * 1000) + " g" : kg < 10 ? +kg.toFixed(1) + " kg" : kg < 1000 ? Math.round(kg / 10) * 10 + " kg" : ((t) => t + (t == 1 ? " tonne" : " tonnes"))(kg < 1e4 ? +(kg / 1000).toFixed(1) : Math.round(kg / 1000))}`;
let recent = [];
/** Only the last few animals from elsewhere stay in memory, or a tablet runs out. */
export const keep = (n) => {
  if (!OTHER[n]) return;
  recent = [n, ...recent.filter((q) => q != n)];
  while (recent.length > 5) unload(recent.pop());
};
/** How far a body reaches back, forward and sideways, in model units. */
export const reach = (M) =>
  (M.box ??= (() => {
    const P = M.g.attributes.position.array;
    let a = 1e9,
      b = -1e9,
      z = 0;
    for (let i = 0; i < P.length; i += 3) {
      if (P[i] < a) a = P[i];
      if (P[i] > b) b = P[i];
      const q = Math.abs(P[i + 2]);
      if (q > z) z = q;
    }
    return [a, b, z];
  })());
const calm = () => matchMedia("(prefers-reduced-motion:reduce)").matches;
/** A round patch of ground or water that fades out at the edge. */
function patch(water) {
  const S = 512,
    c = document.createElement("canvas"),
    x = c.getContext("2d"),
    R = rng(7);
  c.width = c.height = S;
  x.fillStyle = water ? "#123a49" : "#5a523d";
  x.fillRect(0, 0, S, S);
  if (water) {
    x.lineWidth = 2;
    for (let i = 0; i < 9; i++) {
      x.strokeStyle = `rgba(150,196,206,${0.2 - 0.018 * i})`;
      x.beginPath();
      x.ellipse(S / 2, S / 2, 34 + i * 22, 30 + i * 20, 0, 0, 7);
      x.stroke();
    }
  } else
    for (let i = 0; i < 9000; i++) {
      const k = R();
      x.fillStyle = k < 0.5 ? `rgba(28,24,14,${0.1 + 0.25 * R()})` : `rgba(150,136,98,${0.06 + 0.18 * R()})`;
      x.beginPath();
      x.ellipse(R() * S, R() * S, 0.6 + R() * 2.6, 0.5 + R() * 1.7, R() * 3, 0, 7);
      x.fill();
    }
  const g = x.createRadialGradient(S / 2, S / 2, S * 0.1, S / 2, S / 2, S * 0.5);
  g.addColorStop(0, water ? "rgba(0,0,0,.9)" : "#000");
  g.addColorStop(0.5, water ? "rgba(0,0,0,.9)" : "rgba(0,0,0,.78)");
  g.addColorStop(1, "rgba(0,0,0,0)");
  x.globalCompositeOperation = "destination-in";
  x.fillStyle = g;
  x.fillRect(0, 0, S, S);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 8;
  const m = new T.Mesh(
    new T.CircleGeometry(1, 64),
    water
      ? new T.MeshPhysicalMaterial({
          map: t,
          transparent: true,
          depthWrite: false,
          roughness: 0.3,
          envMapIntensity: 0.8,
          specularIntensity: 0.07,
        })
      : new T.MeshStandardMaterial({
          map: t,
          transparent: true,
          depthWrite: false,
          roughness: 1,
          envMapIntensity: 0.5,
        }),
  );
  m.rotation.x = -Math.PI / 2;
  m.receiveShadow = true;
  return m;
}
/** An ordinary football, 22 cm across: next to a small animal that says more than a pair of legs. */
export function ball() {
  const F = (1 + Math.sqrt(5)) / 2,
    V = [],
    N = [],
    U = (a) => {
      const l = Math.hypot(...a);
      return a.map((q) => q / l);
    };
  for (const a of [-1, 1]) for (const b of [-F, F]) V.push(U([0, a, b]), U([a, b, 0]), U([b, 0, a]));
  const e = 0.4473;
  for (let i = 0; i < 12; i++)
    for (let j = i + 1; j < 12; j++)
      for (let k = j + 1; k < 12; k++) {
        const d = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
        if (
          Math.abs(d(V[i], V[j]) - e) < 0.01 &&
          Math.abs(d(V[j], V[k]) - e) < 0.01 &&
          Math.abs(d(V[i], V[k]) - e) < 0.01
        )
          N.push(U([0, 1, 2].map((q) => V[i][q] + V[j][q] + V[k][q])));
      }
  const L = [...V.map((v) => [v, 1 / 2.32744, 1]), ...N.map((v) => [v, 1 / 2.26728, 0])],
    W = 512,
    H = 256,
    c = document.createElement("canvas"),
    x = c.getContext("2d"),
    D = x.createImageData(W, H);
  c.width = W;
  c.height = H;
  for (let j = 0, o = 0; j < H; j++) {
    const t = ((j + 0.5) / H) * Math.PI,
      st = Math.sin(t),
      y = Math.cos(t);
    for (let i = 0; i < W; i++, o += 4) {
      const f = ((i + 0.5) / W) * Math.PI * 2,
        X = -Math.cos(f) * st,
        Z = Math.sin(f) * st;
      let a = -9,
        b = -9,
        k = 0;
      for (const [v, w, p] of L) {
        const q = (X * v[0] + y * v[1] + Z * v[2]) * w;
        if (q > a) {
          b = a;
          a = q;
          k = p;
        } else if (q > b) b = q;
      }
      const g = a - b < 0.0045 ? 70 : k ? 24 : 226;
      D.data[o] = g;
      D.data[o + 1] = g + (k ? 1 : 0);
      D.data[o + 2] = g - (k ? 0 : 5);
      D.data[o + 3] = 255;
    }
  }
  x.putImageData(D, 0, 0);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 8;
  const m = new T.Mesh(
    new T.SphereGeometry(0.11, 40, 28),
    prep(new T.MeshStandardMaterial({ map: t, roughness: 0.55 }), "ball"),
  );
  m.castShadow = m.receiveShadow = true;
  m.rotation.set(0.5, 0.4, 0.2);
  return m;
}
// where the lamps hang: the big warm one in front, a cold one behind on the side of the globe
const KEY = new T.Vector3(-0.38, 0.86, 0.62).normalize(),
  RIM = new T.Vector3(-0.62, 0.42, -0.74).normalize();
let ENV;
/** The room itself, for soft reflections. */
export const room = (E) =>
  (ENV ??= (() => {
    const s = new T.Scene(),
      m = new T.Mesh(
        new T.SphereGeometry(10, 32, 24),
        new T.ShaderMaterial({
          side: T.BackSide,
          fog: false,
          uniforms: { k: { value: KEY }, r: { value: RIM } },
          vertexShader:
            "varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
          fragmentShader:
            "varying vec3 v;uniform vec3 k,r;void main(){vec3 d=normalize(v);vec3 c=mix(vec3(.10,.095,.07),vec3(.30,.38,.43),smoothstep(-.35,.9,d.y));c+=vec3(3.4,3.,2.4)*smoothstep(.80,.95,dot(d,k))+vec3(.5,1.1,1.4)*smoothstep(.72,.95,dot(d,r));gl_FragColor=vec4(c,1.);}",
        }),
      );
    s.add(m);
    return E.pm.fromScene(s, 0.03, 0.1, 30);
  })());
export class Studio {
  constructor(C) {
    this.C = C;
    const E = (this.E = C.g.E),
      S = (this.scene = new T.Scene());
    this.cam = new T.PerspectiveCamera(26, 1, 0.05, 400);
    this.a = 0.62;
    this.p = 0.11;
    this.zoom = 1;
    this.vis = 0;
    this.on = false;
    this.t = 0;
    this.hold = 0;
    this.bg = [13 / 255, 18 / 255, 22 / 255];
    this.glow = new T.Vector4(0.5, 0.5, 0.3, 0.3);
    this.v = new T.Vector3();
    this.shR = 6;
    S.environment = room(E).texture;
    S.environmentIntensity = 0.62;
    const K = (this.key = new T.DirectionalLight("#fff0da", 4.3));
    K.castShadow = true;
    K.shadow.mapSize.setScalar(E.o.sh > 1024 ? 2048 : 1024);
    K.shadow.radius = 2.4;
    const R = (this.rim = new T.DirectionalLight("#9ad6ea", 2.6));
    S.add(K, K.target, R, R.target, new T.HemisphereLight("#b4cbd6", "#4a4432", 0.95));
    this.man = person();
    S.add(this.man);
    this.man.visible = false;
    this.floors = {};
  }
  /** Brings out an animal: model, length in metres, and whether it swims. Resolves to false when it couldn't be loaded. */
  async show(n, l, sw) {
    const k = (this.tok = (this.tok || 0) + 1);
    this.busy = true;
    this.on = false;
    try {
      if (!MODELS[n]) await loadModel(n, FUR.includes(n));
    } catch (e) {
      if (k == this.tok) this.busy = false;
      return false;
    }
    keep(n);
    if (k != this.tok || this.dead) return true;
    const E = this.E,
      r = new Rig(n, l, { fur: true });
    r.setLen(l, bodyMass(n, l));
    r.root.visible = true;
    for (const q of ["c", "nm"]) E.r.initTexture(MODELS[n][q]);
    try {
      await E.r.compileAsync(r.root, this.cam, this.scene);
    } catch (e) {}
    if (k != this.tok || this.dead) {
      r.dispose();
      return true;
    }
    this.next?.r.dispose();
    this.next = { r, sw: !!sw };
    this.busy = false;
    return true;
  }
  hide() {
    this.tok = (this.tok || 0) + 1;
    this.on = false;
    this.busy = false;
    this.next?.r.dispose();
    this.next = null;
  }
  /** Fades the one that's out away, or back in. */
  gone(x) {
    this.away = x;
  }
  swap() {
    const { r, sw } = this.next,
      S = this.scene;
    this.next = null;
    if (this.rig) {
      this.rig.root.removeFromParent();
      this.rig.dispose();
    }
    this.rig = r;
    this.sw = sw;
    S.add(r.root);
    const len = r.len,
      s = r.s,
      [x0, x1, zw] = reach(r.M).map((q) => q * s),
      top = r.M.top * s,
      tiny = top < 1.05,
      F = (this.floors[+sw] ??= ((m) => {
        S.add(m);
        return m;
      })(patch(sw)));
    for (const k in this.floors) this.floors[k].visible = this.floors[k] === F;
    F.scale.setScalar(Math.max(0.55, len * 0.72));
    F.position.x = (x0 + x1) * 0.4;
    // the person stands in front of its nose. A small one gets a football beside its tail instead
    const M = this.man,
      hi = top > 2.6;
    M.visible = !tiny;
    M.position.set(x1 * (hi ? 0.94 : 1) + (hi ? 0.55 : 0.62), 0, hi ? -0.25 : 0);
    M.rotation.y = Math.PI;
    if (tiny && !this.ball) S.add((this.ball = ball()));
    if (this.ball) {
      this.ball.visible = tiny;
      this.ball.position.set(x0 * 0.9, sw ? 0.055 : 0.11, zw + 0.15);
    }
    const P = (this.pts = []);
    if (tiny)
      for (const x of [-0.11, 0.11])
        for (const y of [sw ? -0.07 : 0, 0.22]) P.push([x0 * 0.9 + x, y, zw + 0.15]);
    for (const x of [x0, x1])
      for (const y of [0, top * (sw ? 0.55 : 1)]) for (const z of [-zw * 0.7, zw * 0.7]) P.push([x, y, z]);
    if (!tiny) for (const x of [-0.3, 0.3]) for (const y of [0, 1.8]) P.push([M.position.x + x, y, 0]);
    this.fk = "";
    const q = Math.max(1.1, len * 0.72 + (tiny ? 0 : 0.8)),
      K = this.key,
      c = K.shadow.camera;
    this.shR = q;
    c.left = c.bottom = -q;
    c.right = c.top = q;
    c.near = 0.1;
    c.far = q * 6 + 10;
    c.updateProjectionMatrix();
    K.target.position.set((x0 + x1) / 2, top * 0.3, 0);
    K.position.copy(K.target.position).addScaledVector(KEY, q * 2.5 + 4);
    K.shadow.bias = -0.0006;
    K.shadow.normalBias = ((2 * q) / K.shadow.mapSize.x) * 1.6;
    this.rim.position.copy(RIM).multiplyScalar(30);
    // it walks in from the side of the globe
    this.go = calm() ? 0 : Math.sqrt(9.81 * r.hip) * (sw ? 0.22 : 0.3);
    this.x = -this.go * 1.45;
    this.tw = 0;
    this.a = 0.62;
    this.zoom = 1;
    this.hold = 0;
    this.voice = 0;
    this.on = true;
  }
  turn(dx, dy) {
    this.a -= dx * 0.0085;
    this.p = clamp(this.p + dy * 0.004, -0.02, 0.8);
    this.hold = 7;
  }
  call() {
    const r = this.rig;
    if (!this.on || !r || !CALL[r.n]) return;
    const s = this.C.g.snd;
    s.start();
    s.play(CALL[r.n], r.len);
    this.voice = 1.4;
  }
  /** Every frame. R is the free part of the window: [left, top, width, height]. */
  tick(dt, R) {
    this.t += dt;
    const up = this.on && !this.away && !this.busy;
    this.vis = damp(this.vis, up ? 1 : 0, up ? 4.2 : 10, dt);
    if (!up && this.vis < 0.02) this.vis = 0;
    if (this.next && this.vis < 0.05) this.swap();
    const r = this.rig;
    this.live = !!r && (up || this.vis > 0);
    if (!this.live) {
      this.drawn = false;
      return;
    }
    const t = this.t,
      len = r.len,
      hip = r.hip,
      sw = this.sw;
    this.tw += dt;
    const v = this.go * (1 - ss(1.05, 1.85, this.tw));
    this.x = Math.min(0, this.x + v * dt);
    if (this.voice > 0) this.voice -= dt;
    r.v = v;
    r.turn = 0;
    r.acc = 0;
    r.float = sw;
    r.look = Math.sin(t * 0.31) * 0.42 - 0.12;
    r.lookY = 0.05 + 0.1 * Math.sin(t * 0.43);
    r.jaw = this.voice > 0 && r.n != "king" ? 0.35 * ss(0, 0.2, this.voice) * ss(1.4, 1.1, this.voice) : 0;
    r.update(
      dt,
      this.x,
      sw ? -hip * 0.93 + Math.sin(t * 1.5) * len * 0.008 : 0,
      0,
      0,
      sw ? null : () => 0,
      sw ? 0 : 1,
    );
    const c = this.cam,
      [l, tp, w, h] = R,
      W = innerWidth,
      H = innerHeight;
    c.aspect = w / h;
    c.setViewOffset(w, h, -l, -tp, W, H);
    const ty = Math.tan((c.fov * Math.PI) / 360),
      tx = (ty * w) / h,
      key = Math.round(w) + "x" + Math.round(h);
    if (this.fk != key) {
      this.fk = key;
      const X = this.pts.map((q) => q[0]),
        Y = this.pts.map((q) => q[1]),
        cx = (Math.min(...X) + Math.max(...X)) / 2,
        cy = Math.max(...Y) * 0.5;
      let d = 0;
      for (const a of [0.36, 0.62, 0.9])
        for (const q of this.pts) {
          const x = q[0] - cx,
            y = q[1] - cy,
            z = q[2],
            p = 0.11,
            sa = Math.sin(a),
            ca = Math.cos(a),
            sp = Math.sin(p),
            cp = Math.cos(p);
          d = Math.max(
            d,
            (x * sa * cp + y * sp + z * ca * cp) * 0.6 +
              Math.max(
                Math.abs(x * ca - z * sa) / (tx * 0.97),
                Math.abs(-x * sa * sp + y * cp - z * ca * sp) / (ty * 0.88),
              ),
          );
        }
      this.d = d;
      this.cx = cx;
      this.cy = cy;
    }
    if ((this.hold -= dt) < 0 && !calm()) {
      this.a = damp(this.a, 0.6 + 0.16 * Math.sin(t * 0.23), 0.8, dt);
      this.p = damp(this.p, 0.11, 0.8, dt);
    }
    const d = this.d * this.zoom,
      cp = Math.cos(this.p);
    c.position.set(
      this.cx + Math.sin(this.a) * cp * d,
      Math.max(0.04 * len, this.cy + Math.sin(this.p) * d),
      Math.cos(this.a) * cp * d,
    );
    c.lookAt(this.cx, this.cy, 0);
    c.updateMatrixWorld();
    this.glow.set((l + w * 0.5) / W, 1 - (tp + h * 0.52) / H, (w * 0.42) / W, (h * 0.55) / H);
  }
  /** Where a point of the room lands in the window. */
  at(x, y, z) {
    const v = this.v.set(x, y, z).project(this.cam);
    return [(v.x * 0.5 + 0.5) * innerWidth, (0.5 - v.y * 0.5) * innerHeight];
  }
  off() {
    this.dead = true;
    this.live = this.drawn = false;
    this.next?.r.dispose();
    if (this.rig) this.rig.dispose();
    this.key.shadow.map?.dispose();
    for (const k in this.floors) {
      const m = this.floors[k];
      m.geometry.dispose();
      m.material.map.dispose();
      m.material.dispose();
    }
    this.man.traverse((o) => {
      o.geometry?.dispose();
      o.material?.dispose();
    });
    if (this.ball) {
      this.ball.geometry.dispose();
      this.ball.material.map.dispose();
      this.ball.material.dispose();
    }
  }
}
