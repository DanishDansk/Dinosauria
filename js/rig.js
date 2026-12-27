// Animal bodies: skinned models moved by a walking rig with real foot planting.
import * as T from "../lib/three.module.min.js";
import { G, prep } from "./engine.js";
import { bin, tex } from "./assets.js";
import { clamp, lerp, damp, dampA, wrap, ss } from "./util.js";
import { stride, bounce, g0 } from "./physics.js";
import { Limp } from "./limp.js";
export const MODELS = {};
const eyeTex = (iris, ring, pw = 0.2) => {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const x = c.getContext("2d");
  x.fillStyle = "#17100a";
  x.fillRect(0, 0, 128, 128);
  const g = x.createRadialGradient(64, 64, 5, 64, 64, 40);
  g.addColorStop(0, ring);
  g.addColorStop(0.55, iris);
  g.addColorStop(1, "#1c0f06");
  x.fillStyle = g;
  x.beginPath();
  x.arc(64, 64, 40, 0, 7);
  x.fill();
  x.strokeStyle = "rgba(30,14,4,.4)";
  for (let i = 0; i < 60; i++) {
    const a = i * 0.105 + Math.sin(i * 7) * 0.05;
    x.beginPath();
    x.moveTo(64 + Math.cos(a) * 12, 64 + Math.sin(a) * 12);
    x.lineTo(64 + Math.cos(a) * 38, 64 + Math.sin(a) * 38);
    x.stroke();
  }
  x.fillStyle = "#020202";
  x.beginPath();
  x.ellipse(64, 64, 40 * pw * 1.1, 30, 0, 0, 7);
  x.fill();
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  return t;
};
let eyeG,
  eyeM = {};
// healed wounds: the grooves of a bite, or the puckered hole of a horn
const SCAR = [
  `uniform vec4 uScar[8],uScarD[8];`,
  `float sc=0.,se=0.;for(int i=0;i<8;i++){float r=uScar[i].w;if(r<=0.)continue;vec3 q=vO-uScar[i].xyz;if(dot(q,q)>r*r*2.)continue;vec3 d=uScarD[i].xyz,n=vec3(-d.y,d.x,0.);float a=dot(q,d)/r,b=dot(q,n)/r+(kn(vO*3.1+float(i))-.5)*.16;
   if(uScarD[i].w<1.5){float k=b*2.9+a*a*.35,f=abs(fract(k+.5)-.5),on=step(abs(k),1.5),l=on*(1.-smoothstep(.50,1.,abs(a)+.16*abs(floor(k+.5))+(kn(vO*7.)-.5)*.3));sc=max(sc,l*smoothstep(.22,.05,f));se=max(se,l*smoothstep(.42,.2,f));}
   else{float R=length(vec2(a,b)),w=atan(b,a);R+=.05*sin(w*5.+float(i)*2.)+(kn(vO*5.+float(i)*3.)-.5)*.34;sc=max(sc,smoothstep(.62,.40,R)*(1.-.55*smoothstep(.22,.05,R)));se=max(se,smoothstep(.95,.55,R));}}
   diffuseColor.rgb=mix(diffuseColor.rgb*(1.-.20*se),diffuseColor.rgb*.50+vec3(.125,.080,.062),sc*.78);`,
  `{vec3 p1=dFdx(-vViewPosition),p2=dFdy(-vViewPosition);float hh=(sc-.6*se)*uScarH,gx=dFdx(hh),gy=dFdy(hh);vec3 r1=cross(p2,normal),r2=cross(normal,p1);float dt=dot(p1,r1);if(abs(dt)>0.)normal=normalize(abs(dt)*normal-sign(dt)*(gx*r1+gy*r2));}`,
];
const skinMat = (map, normalMap, o) => {
  const m = prep(
    new T.MeshStandardMaterial({
      map,
      normalMap,
      roughness: 0.72,
      envMapIntensity: 1,
      normalScale: new T.Vector2(1.15, 1.15),
      ...o,
    }),
    "skin",
    (s) => {
      s.vertexShader = s.vertexShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vO;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvO=position;");
      s.fragmentShader = s.fragmentShader
        .replace(
          "#include <common>",
          `#include <common>\nuniform float uWet,uBlood,uMud;uniform vec3 uTint;uniform vec4 uCut[3];varying vec3 vO;float k1(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}float kn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(k1(i),k1(i+vec3(1,0,0)),f.x),mix(k1(i+vec3(0,1,0)),k1(i+vec3(1,1,0)),f.x),f.y),mix(mix(k1(i+vec3(0,0,1)),k1(i+vec3(1,0,1)),f.x),mix(k1(i+vec3(0,1,1)),k1(i+1.),f.x),f.y),f.z);}`,
        )
        .replace(
          "#include <map_fragment>",
          `#include <map_fragment>\ndiffuseColor.rgb*=uTint;float hm=0.;for(int i=0;i<3;i++){float r=uCut[i].w;if(r>0.)hm=max(hm,1.-smoothstep(r*.35,r,distance(vO,uCut[i].xyz)+(kn(vO*2.1)-.5)*r*.9));}float bl=hm*smoothstep(1.02-uBlood*.62,1.12-uBlood*.55,kn(vO*1.7)*.75+kn(vO*6.)*.4+hm*.25);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.11,.007,.004),bl*step(.01,uBlood)*.88);`,
        )
        .replace(
          "#include <roughnessmap_fragment>",
          "float roughnessFactor=mix(mix(roughness,.3,uWet*.8),.28,bl*step(.01,uBlood));",
        );
      if (m.userData.scar)
        s.fragmentShader = s.fragmentShader
          .replace("varying vec3 vO;", "varying vec3 vO;uniform float uScarH;" + SCAR[0])
          .replace("float hm=0.;", SCAR[1] + "float hm=0.;")
          .replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\n" + SCAR[2]);
    },
  );
  m.customProgramCacheKey = () => (m.userData.scar ? "skinS" : "skin");
  return m;
};
/** You mostly see your own animal from behind. This gives the back of a T. rex head its real shape: a nape narrower than the skull, and a rounded crown between the two jaw muscles instead of a flat lid. */
function nape(g, m, snout) {
  const h = m.bones.find((b) => b.n == "head").x,
    q = m.bones.find((b) => b.n == "neck2").x,
    L = snout - h[0],
    ax = h[0] - q[0],
    ay = h[1] - q[1],
    a2 = ax * ax + ay * ay,
    P = g.attributes.position.array,
    N = g.attributes.normal.array,
    z0 = 0.245 * L,
    y0 = h[1] + 0.02 * L,
    yt = h[1] + 0.27 * L;
  const D = (x, y, z) => {
    const s = ((x - q[0]) * ax + (y - q[1]) * ay) / a2,
      u = (x - h[0]) / L,
      b = 0.25 * Math.exp(-(((s - 0.55) / 0.42) ** 2)),
      t = clamp((y - y0) / (yt - y0), 0, 1.15),
      r = Math.min(1.15, Math.abs(z) / z0),
      f = ss(-0.42, -0.16, u) * (1 - ss(0.17, 0.37, u)),
      w = 0.1 * Math.exp(-(((u - 0.13) / 0.16) ** 2)) * (1 - 0.75 * t);
    return [x, y + f * t * L * (0.036 - 0.105 * r * r), z * (1 - b) * (1 + w)];
  };
  const e = 0.004 * L;
  for (let i = 0; i < P.length; i += 3) {
    const x = P[i],
      y = P[i + 1],
      z = P[i + 2];
    if (x < q[0] - 0.6 * L || x > h[0] + 0.6 * L || y < q[1] - 0.5 * L) continue;
    const p = D(x, y, z),
      X = D(x + e, y, z),
      Y = D(x, y + e, z),
      Z = D(x, y, z + e),
      J = [0, 1, 2].map((k) => [(X[k] - p[k]) / e, (Y[k] - p[k]) / e, (Z[k] - p[k]) / e]),
      j = (i / 3) * 4,
      n = [N[j], N[j + 1], N[j + 2]],
      C = (a, b, c, d) => J[a][c] * J[b][d] - J[a][d] * J[b][c],
      o = [
        C(1, 2, 1, 2) * n[0] - C(1, 2, 0, 2) * n[1] + C(1, 2, 0, 1) * n[2],
        -C(0, 2, 1, 2) * n[0] + C(0, 2, 0, 2) * n[1] - C(0, 2, 0, 1) * n[2],
        C(0, 1, 1, 2) * n[0] - C(0, 1, 0, 2) * n[1] + C(0, 1, 0, 1) * n[2],
      ],
      l = Math.hypot(...o) || 1;
    P[i] = p[0];
    P[i + 1] = p[1];
    P[i + 2] = p[2];
    for (let k = 0; k < 3; k++) N[j + k] = Math.round((o[k] / l) * 127);
  }
}
const LD = {};
/** Frees the memory of a body nobody is looking at. */
export const unload = (n) => {
  const M = MODELS[n];
  if (!M) return;
  for (const k of ["g", "lod", "fur", "c", "nm"]) M[k]?.dispose();
  for (const k of ["c", "nm"]) M[k].image?.close?.();
  delete MODELS[n];
  delete LD[n];
};
/** Loads a body once; asking again gives the same one. */
export const loadModel = (n, fur) =>
  (LD[n] ??= load(n, fur).catch((e) => {
    delete LD[n];
    throw e;
  }));
async function load(n, fur) {
  const [b, c, nm, f] = await Promise.all([
    bin(n),
    tex(n + "_c.webp", true, { an: 8 }),
    tex(n + "_n.webp", false, { an: 8 }),
    fur ? bin(n + "_fur") : null,
  ]);
  if (f) {
    const a = f.g.attributes.color.array,
      o = new Float32Array((a.length / 4) * 3);
    for (let i = 0; i < a.length / 4; i++)
      for (let k = 0; k < 3; k++) o[i * 3 + k] = Math.min(1.4, (a[i * 4 + k] / 255) ** 2.2 * 1.25);
    f.g.setAttribute("color", new T.BufferAttribute(o, 3));
  }
  if (["king", "sub", "teen", "hatch"].includes(n)) {
    let sx = -9;
    const A = b.g.attributes.position.array;
    for (let i = 0; i < A.length; i += 3) if (A[i] > sx) sx = A[i];
    nape(b.g, b.m, sx);
    if (f) nape(f.g, b.m, sx);
  }
  const P = b.g.attributes.position.array;
  let top = 0;
  for (let i = 1; i < P.length; i += 3) if (P[i] > top) top = P[i];
  MODELS[n] = { ...b, c, nm, fur: f && f.g, top };
}
/** A light copy of a mesh for far-off animals: points in the same small box become one. */
function light(g, L, n = 34) {
  const P = g.attributes.position.array,
    U = g.attributes.uv.array,
    I = g.index.array,
    N = P.length / g.attributes.position.itemSize,
    st = g.attributes.position.itemSize,
    c = L / n,
    map = new Map(),
    to = new Uint32Array(N),
    us = U instanceof Uint16Array ? 65535 : 1;
  for (let i = 0; i < N; i++) {
    const k =
      Math.floor(P[i * st] / c) +
      "," +
      Math.floor(P[i * st + 1] / c) +
      "," +
      Math.floor(P[i * st + 2] / c) +
      "," +
      Math.floor((U[i * 2] / us) * 7) +
      "," +
      Math.floor((U[i * 2 + 1] / us) * 7);
    let v = map.get(k);
    if (v === undefined) map.set(k, (v = i));
    to[i] = v;
  }
  const o = [];
  for (let i = 0; i < I.length; i += 3) {
    const a = to[I[i]],
      b = to[I[i + 1]],
      d = to[I[i + 2]];
    if (a != b && b != d && a != d) o.push(a, b, d);
  }
  const q = new T.BufferGeometry();
  for (const k in g.attributes) q.setAttribute(k, g.attributes[k]);
  q.setIndex(o);
  return q;
}
/** A posable animal. len = body length in metres. */
export class Rig {
  constructor(n, len, { tint = "#fff", fur = false, cast = true } = {}) {
    const M = (this.M = MODELS[n]),
      m = (this.m = M.m);
    this.n = n;
    this.lips = true;
    this.root = new T.Group();
    this.root.rotation.order = "YZX";
    this.pose = new T.Group();
    this.root.add(this.pose);
    this.b = {};
    this.list = [];
    for (const b of m.bones) {
      const o = new T.Bone();
      const p = b.p < 0 ? [0, 0, 0] : m.bones[b.p].x;
      o.position.set(b.x[0] - p[0], b.x[1] - p[1], b.x[2] - p[2]);
      o.userData.r = o.position.clone();
      this.b[b.n] = o;
      this.list.push(o);
      (b.p < 0 ? this.pose : this.list[b.p]).add(o);
    }
    this.root.updateMatrixWorld(true);
    const sk = (this.sk = new T.Skeleton(this.list));
    this.u = {
      uBlood: { value: 0 },
      uTint: { value: new T.Color(tint) },
      uMud: { value: 0 },
      uCut: { value: [0, 1, 2].map(() => new T.Vector4()) },
    };
    this.cn = 0;
    const mat = (this.mat = skinMat(M.c, M.nm)),
      ns = ["king", "sub", "teen", "hatch", "trike"].includes(n) ? 0.8 : 0.95;
    mat.normalScale.set(ns, ns);
    mat.userData.u = this.u;
    const mk = (g, mt) => {
      const q = new T.SkinnedMesh(g, mt);
      q.bind(sk, new T.Matrix4());
      q.castShadow = cast;
      q.receiveShadow = true;
      q.boundingSphere = new T.Sphere(new T.Vector3(0, m.hip, 0), m.len * 0.75);
      this.pose.add(q);
      return q;
    };
    this.mesh = mk(M.g, mat);
    this.eyes = [];
    if (fur && M.fur) {
      this.furM = prep(
        new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.8 }),
        "fur",
        (s) => {
          s.fragmentShader = s.fragmentShader.replace(
            "#include <normal_fragment_begin>",
            "vec3 normal=normalize(normalize(vNormal)+(viewMatrix*vec4(0.,.75,0.,0.)).xyz);vec3 nonPerturbedNormal=normal;",
          );
        },
      );
      this.fur = mk(M.fur, this.furM);
      this.fur.castShadow = false;
    }
    if (m.eye) {
      eyeG ??= (() => {
        const g = new T.SphereGeometry(1, 20, 14),
          p = g.attributes.position,
          u = g.attributes.uv;
        for (let i = 0; i < p.count; i++)
          u.setXY(i, p.getZ(i) > 0 ? 0.5 + p.getX(i) * 0.5 : 0, p.getZ(i) > 0 ? 0.5 + p.getY(i) * 0.5 : 0);
        return g;
      })();
      const k = ["king", "sub", "teen", "hatch"].includes(n)
        ? "r"
        : n == "nano" || n == "croc"
          ? "b"
          : [
                "edmo",
                "anky",
                "thes",
                "trike",
                "pachy",
                "stego",
                "brachio",
                "orni",
                "lepto",
                "trikej",
                "turtle",
                "mammal",
                "frog",
                "toro",
                "denver",
                "sphae",
                "pachyj",
                "augus",
                "charo",
                "oloro",
                "minqa",
                "zalmo",
                "alamo",
                "titmy",
                "rapet",
                "isisa",
                "magya",
                "theri",
                "deino",
                "aster",
                "trier",
              ].includes(n)
            ? "d"
            : "a";
      eyeM[k] ??= prep(
        new T.MeshPhysicalMaterial({
          map: eyeTex(
            ...{ a: ["#b06a14", "#e8b04a"], b: ["#a8641c", "#d9c05a"], d: ["#4a2f16", "#7a5426", 0.34], r: ["#5a3410", "#a06c22", 0.6] }[k],
          ),
          roughness: 0.12,
          clearcoat: 1,
          clearcoatRoughness: 0.04,
        }),
        "eye",
      );
      const h = m.bones.find((b) => b.n == "head").x,
        [x, y, z, r] = m.eye;
      for (const s of [-1, 1]) {
        const e = new T.Mesh(eyeG, eyeM[k]);
        e.position.set(x - h[0], y - h[1], s * z - h[2]);
        e.scale.setScalar(r);
        e.rotation.set(0, s > 0 ? 0.27 : Math.PI - 0.27, 0);
        this.b.head.add(e);
        this.eyes.push(e);
      }
    }
    this.legs = [];
    for (const L of m.legs)
      for (const [s, z] of [
        ["R", 1],
        ["L", -1],
      ]) {
        const [U, K, A, F, Tt] = L.j,
          d = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]),
          an = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]);
        const cr = (A[0] - U[0]) * (K[1] - U[1]) - (A[1] - U[1]) * (K[0] - U[0]);
        this.legs.push({
          T: Tt,
          up: this.b[L.n + "up" + s],
          lo: this.b[L.n + "lo" + s],
          mt: this.b[L.n + "mt" + s],
          ft: this.b[L.n + "ft" + s],
          U,
          K,
          A,
          F,
          l1: d(U, K),
          l2: d(K, A),
          l3: d(A, F),
          a1: an(U, K),
          a2: an(K, A),
          a3: an(A, F),
          am: an(F, A),
          sg: cr > 0 ? 1 : -1,
          fore: L.n == "fore",
          ph: 0,
          z: z * L.w,
          g: 0,
          side: z,
        });
      }
    this.quad = this.legs.length > 2;
    if (this.quad) {
      const o = [0, 0.5, 0.75, 0.25];
      this.legs.forEach((l, i) => (l.ph = o[i]));
    } else this.legs.forEach((l, i) => (l.ph = i * 0.5));
    this.setLen(len);
    this.phase = Math.random();
    this.t = Math.random() * 50;
    this.v = 0;
    this.turn = 0;
    this.crouch = 0;
    this.jaw = 0;
    this.look = 0;
    this.lookY = 0;
    this.eat = 0;
    this.bite = 0;
    this.swing = 0;
    this.hurtT = 0;
    this.low = 0;
    this.sit = 0;
    this.pitch = 0;
    this.roll = 0;
    this.steps = [];
    this.kn = { on: false, x: [0, 0, 0, 0], v: [0, 0, 0, 0] };
    this.lodT = 0;
    this.rear = 0;
    this.breath = 1;
  }
  /** Far away, draw less. */
  thin(far) {
    if (far == this.isFar || !this.m.bones) return;
    this.isFar = far;
    const M = this.M;
    if (far && !M.lod) M.lod = light(M.g, this.m.len);
    this.mesh.geometry = far ? M.lod : M.g;
    for (const e of this.eyes) e.visible = !far;
    this.mesh.castShadow = !far;
  }
  setLen(l, m) {
    this.len = l;
    if (m) this.mass = m;
    this.s = l / this.m.len;
    this.pose.scale.setScalar(this.s);
    this.hip = this.m.hip * this.s;
  }
  /** Blood shows where something bit: dx, dz is the way to the biter, size a share of the body length. */
  cut(dx, dz, yaw, size = 0.07) {
    const m = this.m,
      s = this.s,
      c = Math.cos(yaw),
      q = Math.sin(yaw),
      w = m.hip * 0.27,
      u = clamp((dx * c - dz * q) / s, -m.len * 0.16, m.len * 0.3),
      z = Math.sign(dx * q + dz * c || 1) * w,
      y = m.hip * (u > m.len * 0.18 ? 1.12 : 0.92),
      L = this.u.uCut.value,
      r = m.len * size;
    for (const o of L)
      if (o.w && Math.hypot(o.x - u, o.z - z) < m.len * 0.1) {
        o.w = Math.min(m.len * 0.24, o.w + r * 0.35);
        return o;
      }
    const o = L[this.cn++ % 3];
    o.set(u, y, z, r);
    return o;
  }
  /** Every mouthful taken from a carcass at x, z makes the open place there a little bigger. */
  feed(x, z) {
    const L = this.limp;
    if (!L) return;
    let b = 0,
      d = 1e9;
    L.pl.N.forEach((o, i) => {
      if (o.c != 0) return;
      const e = Math.hypot(L.P[i * 3] - x, L.P[i * 3 + 2] - z) - (L.P[i * 3 + 1] - L.gy[i]) * 0.2;
      if (e < d) {
        d = e;
        b = i;
      }
    });
    const o = L.pl.N[b],
      B = this.m.bones.find((q) => q.n == o.b).x,
      p = [0, 1, 2].map((k) => B[k] + o.o[k]),
      l = this.m.len,
      C = this.u.uCut.value;
    for (const c of C)
      if (c.w && Math.hypot(c.x - p[0], c.y - p[1], c.z - p[2]) < l * 0.1) {
        c.w = Math.min(l * 0.2, c.w + l * 0.006);
        return;
      }
    C[this.cn++ % 3].set(...p, l * 0.05);
  }
  /** Healed wounds on the skin: [{p, d, r, k}], from injury.js. */
  scars(l) {
    const u = this.u;
    if (!l.length && !u.uScar) return;
    const n = !u.uScar;
    if (n) {
      for (const k of ["uScar", "uScarD"]) u[k] = { value: Array.from({ length: 8 }, () => new T.Vector4()) };
      u.uScarH = { value: this.s * 0.05 };
    }
    u.uScarH.value = this.s * 0.05;
    for (let i = 0; i < 8; i++) {
      const o = l[i];
      if (o) {
        u.uScar.value[i].set(...o.p, o.r);
        u.uScarD.value[i].set(...o.d, o.k);
      } else u.uScar.value[i].set(0, 0, 0, 0);
    }
    if (n) {
      this.mat.userData.scar = true;
      this.mat.needsUpdate = true;
    }
  }
  heal() {
    for (const o of this.u.uCut.value) o.set(0, 0, 0, 0);
    this.cn = 0;
  }
  /** A blow from the side of dx, dz: the body rocks away from it. k: 0 a nudge, 1 nearly knocked over. */
  jolt(dx, dz, yaw, k) {
    const l = Math.hypot(dx, dz) || 1,
      c = Math.cos(yaw),
      q = Math.sin(yaw),
      fw = (dx * c - dz * q) / l,
      sd = (dx * q + dz * c) / l,
      w = 9 / Math.sqrt(this.len),
      K = this.kn;
    K.on = true;
    K.v[0] -= sd * k * 0.42 * w;
    K.v[1] += fw * k * 0.2 * w;
    K.v[2] += sd * (fw > 0 ? -1 : 1) * k * 0.22 * w;
    K.v[3] += this.m.hip * 0.16 * k * w;
  }
  /** The muscles let go: from here on gravity moves the body, starting from the pose it was in. */
  fall(o = {}) {
    this.limp = new Limp(this, o);
    return this.limp;
  }
  /** Puts a fallen body back on its feet, for the next one who needs it. */
  rise() {
    if (!this.limp) return;
    this.limp = null;
    for (const b of this.list) {
      b.rotation.set(0, 0, 0);
      b.position.copy(b.userData.r);
    }
    for (const o of [this.root, this.pose]) {
      o.rotation.set(0, 0, 0);
      o.position.set(0, 0, 0);
    }
    for (const l of this.legs) l.lk = l.sw = 0;
    this.kn.on = false;
    this.kn.x.fill(0);
    this.kn.v.fill(0);
    this.ty = this.tv = null;
  }
  /** st: {v, turn, H(x,z), detail} */
  update(dt, x, y, z, yaw, H, detail = 1) {
    if (this.limp) {
      this.limp.step(dt);
      this.u.uBlood.value = damp(this.u.uBlood.value, this.blood || 0, 3, dt);
      return;
    }
    const m = this.m,
      b = this.b,
      s = this.s,
      R = (o, ax, a) => {
        o.rotation[ax] = a;
      };
    this.t += dt;
    const t = this.t;
    this.root.position.set(x, y, z);
    this.root.rotation.y = yaw;
    // gait from relative speed: turning on the spot also takes steps
    const LL = m.hip,
      hh = LL * s,
      M = (this.mass ||= Math.max(0.3, 8800 * (this.len / 12.3) ** 3)),
      q9 = Math.sqrt(g0 * hh),
      av = Math.abs(this.v),
      vt = Math.hypot(av, Math.abs(this.turn) * hh * 0.42),
      fr = vt / q9,
      v = av / s,
      run = ss(0.42, 1.7, fr),
      still = fr < 0.03 && !!m.legs.length;
    this.run = run;
    const G1 = stride(fr, M, this.quad),
      grow = ss(0, 0.16, fr),
      QF = this.quad
        ? lerp((this.qf ??= Math.sqrt(Math.min(1, ...this.legs.map((l) => l.U[1] / LL)))), 1, run)
        : 1,
      SL = Math.max(G1.s * QF * LL * lerp(0.35, 1, grow), 0.05 * LL),
      du = still ? 0.7 : G1.du,
      A = ((du * SL) / 2) * (vt > 1e-4 ? av / vt : 0);
    const old = this.phase;
    let pr = ((vt / s) * dt) / SL;
    if (still)
      pr = this.legs.some((l) => (this.phase + l.ph) % 1 >= du)
        ? (dt * 0.9) / Math.max(0.4, Math.sqrt(hh))
        : 0;
    this.phase = (this.phase + Math.min(pr, 0.3) * (this.v < 0 ? -1 : 1) + 1) % 1;
    const mv = ss(0, 0.1, fr);
    if (m.name == "frog") {
      this.hq = v > 0.4 || this.hq > 0 ? (this.hq || 0) + dt * 2.4 : 0;
      if (this.hq >= 1) this.hq = 0;
      const q = this.hq,
        up = Math.sin(Math.PI * q),
        go = q > 0 ? 1 : 0,
        br2 = Math.sin(t * 9) * 0.03 * (1 - go);
      R(b.hips, "z", go * 0.25 * Math.cos(Math.PI * q));
      R(b.chest, "z", br2 + go * 0.1);
      R(b.head, "z", br2);
      R(b.tail1, "z", -up * 1.1);
      R(b.tail2, "z", -up * 0.9);
      R(b.head, "y", this.look * 0.25);
      this.pose.rotation.z = go * Math.cos(Math.PI * q) * 0.55;
      this.pose.position.y = up * 1.15 * s;
      return;
    }
    if (!m.legs.length) {
      const w = Math.sin(t * 0 + this.phase * 6.28);
      this.phase = (this.phase + dt * v * 0.55) % 1;
      const p = this.phase * 6.283;
      R(b.hips, "y", Math.sin(p) * 0.22 * mv);
      R(b.chest, "y", -Math.sin(p) * 0.4 * mv);
      R(b.head, "y", Math.sin(p) * 0.2 * mv + this.look * 0.5);
      R(b.tail1, "y", Math.sin(p - 1) * 0.45 * mv + Math.sin(t * 0.8) * 0.05);
      R(b.tail2, "y", Math.sin(p - 2) * 0.6 * mv);
      this.pose.rotation.x = 0;
      return;
    }
    const cr = this.crouch,
      eat = this.eat,
      br = Math.sin((t * (1.1 + run * 3)) / (0.5 + s * 0.6)) * this.breath;
    // body
    const mid = this.phase - du / 2,
      bob =
        (bounce(fr, hh, vt, SL / LL, M, du) / s) * Math.cos(mid * 4 * Math.PI) * (this.quad ? 0.45 : 1) * mv;
    let low =
      LL *
      (0.33 * cr +
        (this.quad ? 0.06 * mv : 0.05 * run) +
        0.3 * eat * (this.quad ? 0.25 : 0.55) +
        0.5 * this.sit +
        0.02 * (this.low || 0) +
        Math.max(0, this.kn.x[3]));
    this.bank = damp(
      this.bank || 0,
      Math.atan(clamp((this.v * this.turn) / g0, -0.7, 0.7)) * (this.quad ? 0.45 : 0.8),
      7,
      dt,
    );
    this.push = damp(this.push || 0, clamp((this.acc || 0) / g0, -0.5, 0.5), 5, dt);
    // a blow makes the whole body rock, and the tail follows every turn a moment late, then swings past
    const K = this.kn,
      w0 = 9 / Math.sqrt(this.len),
      h1 = Math.min(dt, 0.05),
      nk = Math.ceil(h1 * w0 * 3) || 1;
    if (K.on) {
      for (let i = 0; i < nk; i++)
        for (const k of [0, 1, 2, 3]) {
          const q = h1 / nk;
          K.v[k] += (-K.x[k] * w0 * w0 - K.v[k] * w0 * 0.62) * q;
          K.x[k] += K.v[k] * q;
        }
      if (
        Math.abs(K.x[0]) +
          Math.abs(K.x[1]) +
          Math.abs(K.x[2]) +
          Math.abs(K.v[0]) +
          Math.abs(K.v[1]) +
          Math.abs(K.v[2]) <
        0.004
      ) {
        K.on = false;
        K.x.fill(0);
        K.v.fill(0);
      }
    }
    const lean = -this.bank + K.x[0];
    let gp = 0,
      gr = 0;
    if (detail && H) {
      const e = LL * s * 0.8,
        cx = Math.cos(yaw),
        sz = -Math.sin(yaw);
      gp = Math.atan2(H(x + cx * e, z + sz * e) - H(x - cx * e, z - sz * e), 2 * e);
      gr = Math.atan2(H(x - sz * e * 0.6, z + cx * e * 0.6) - H(x + sz * e * 0.6, z - cx * e * 0.6), 1.2 * e);
    }
    const kp = this.quad ? 0.95 : 0.35;
    this.pitch = damp(this.pitch, clamp(gp, -0.6, 0.6) * kp, 8, dt);
    this.roll = damp(this.roll, clamp(gr, -0.5, 0.5) * (this.quad ? 0.6 : 0.12), 8, dt);
    const hp =
        this.pitch -
        0.04 * run -
        this.push * (this.quad ? 0.12 : 0.42) -
        (this.quad ? 0.0 : 0.34) * eat -
        0.06 * cr +
        this.rear * 0.32 +
        0.018 * Math.sin(mid * 4 * Math.PI) * run +
        K.x[1],
      hipR = b.hips.userData.r;
    const sw1 = Math.cos(mid * 2 * Math.PI) * mv,
      sway = sw1 * LL * lerp(0.035, 0.012, run);
    this.pose.rotation.x = this.roll;
    this.root.rotation.set(0, yaw, 0);
    // legs: plant feet, then solve knee and ankle
    const gy = [];
    this.steps.length = 0;
    const cy = Math.cos(yaw),
      sy = -Math.sin(yaw);
    const lock = detail && H && !this.float,
      TL = (this.toe ??= Math.hypot(
        this.legs[0].T[0] - this.legs[0].F[0],
        this.legs[0].T[1] - this.legs[0].F[1],
      )),
      trot = this.quad && !["anky", "denver"].includes(m.name) ? ss(0.55, 1.2, fr) * 0.25 : 0,
      P2 = [];
    let drop = 0;
    for (const l of this.legs) {
      const p = (this.phase + l.ph - (l.fore ? trot : 0) + 1) % 1,
        A2 = l.fore ? A * 0.94 : A,
        foot = l.fore ? 0.45 : 1,
        tp0 = (this.quad ? 0.25 : lerp(0.42, 0.8, run)) * mv,
        moS = -0.16 * foot * mv,
        moE = lerp(0.5, 0.86, run) * mv * (l.fore ? 0.4 : this.quad ? 0.6 : 1);
      let fx,
        fz = l.z * (this.quad ? 1 : lerp(0.72, 0.5, run)),
        lift = 0,
        mo,
        ft = 0,
        q,
        tp = 0,
        fy = 0;
      if (p < du) {
        q = p / du;
        fx = lerp(A2, -A2, q);
        if (l.sw) {
          l.sw = 0;
          if (mv > 0.2 || still) this.steps.push(l);
          if (lock) {
            l.lk = 1;
            l.wx = x + (l.F[0] + fx) * s * cy - fz * s * sy;
            l.wz = z + (l.F[0] + fx) * s * sy + fz * s * cy;
            l.wy = yaw;
          }
        }
        if (lock) {
          if (!l.lk) {
            l.lk = 1;
            const X0 = still ? 0 : fx;
            l.wx = x + (l.F[0] + X0) * s * cy - fz * s * sy;
            l.wz = z + (l.F[0] + X0) * s * sy + fz * s * cy;
            l.wy = yaw;
          }
          const dx = l.wx - x,
            dz = l.wz - z,
            X = (dx * cy + dz * sy) / s - l.F[0],
            Z = (-dx * sy + dz * cy) / s,
            mx = Math.max(A2 * 1.3, LL * 0.34);
          if (Math.abs(X) < mx && Math.abs(Z - fz) < LL * 0.36) {
            fx = X;
            fz = Z;
            fy = clamp(wrap(l.wy - yaw), -0.6, 0.6);
          } else {
            fx = clamp(X, -mx, mx);
            fz += clamp(Z - fz, -LL * 0.3, LL * 0.3);
            l.wx = x + (l.F[0] + fx) * s * cy - fz * s * sy;
            l.wz = z + (l.F[0] + fx) * s * sy + fz * s * cy;
            l.wy = yaw;
          }
        } else l.lk = 0;
        tp = ss(0.6, 1, q) * tp0 * (still ? 0 : 1);
        mo = lerp(moS, moE, q * q * (still ? 0 : 1));
        l.px = fx;
        l.pz = fz;
        l.py = fy;
        l.mo = mo;
        l.tp = tp;
      } else {
        q = (p - du) / (1 - du);
        l.sw = 1;
        l.lk = 0;
        const a = l.px ?? -A2,
          vr = (-2 * A2 * (1 - du)) / du,
          q2 = q * q,
          q3 = q2 * q;
        fx = (2 * q3 - 3 * q2 + 1) * a + (q3 - 2 * q2 + q) * vr + (3 * q2 - 2 * q3) * A2 + (q3 - q2) * vr;
        fz = lerp(l.pz ?? fz, fz, ss(0, 0.8, q));
        fy = lerp(l.py || 0, 0, ss(0, 0.7, q));
        lift =
          Math.sin(Math.PI * Math.min(1, q ** 0.85)) *
          LL *
          ((this.quad ? 0.07 : 0.085) + (this.quad ? 0.08 : 0.21) * run) *
          Math.max(mv, ss(0.01, 0.05, fr), still ? 0.6 : 0);
        mo =
          lerp(l.mo ?? moE, moS, ss(0.22, 0.95, q)) +
          Math.sin(Math.PI * q) * (l.fore ? 0.35 : 0.42) * (0.35 + 0.65 * run) * mv;
        tp = (l.tp ?? tp0) * (1 - ss(0, 0.4, q));
        ft = -Math.sin(Math.PI * Math.min(1, q * 1.12)) * (0.35 + 0.35 * run) * Math.max(mv, 0.3);
      }
      if (detail && H) {
        const wx = x + (l.F[0] + fx) * s * cy - fz * s * sy,
          wz = z + (l.F[0] + fx) * s * sy + fz * s * cy;
        const g = clamp((H(wx, wz) - y) / s, -LL * 0.3, LL * 0.35);
        l.g = damp(l.g, g, 18, dt);
      }
      // the toes stay down while the rest of the foot peels off
      const tr = TL * (l.fore ? 0.5 : 1);
      ft -= tp;
      P2.push({ l, p, q, fx: fx + tr * (1 - Math.cos(tp)), fz, fy, lift: lift + tr * Math.sin(tp), mo, ft });
    }
    const c0 = Math.cos(hp),
      s0 = Math.sin(hp);
    for (const o of P2) {
      const l = o.l,
        dx = l.U[0] - hipR.x,
        dy = l.U[1] - hipR.y,
        am = l.am - o.mo,
        Ux = hipR.x - LL * 0.05 * eat + dx * c0 - dy * s0,
        Uy = hipR.y + bob - low + dx * s0 + dy * c0,
        Ax = l.F[0] + o.fx + Math.cos(am) * l.l3,
        Ay = l.F[1] + o.lift + l.g + Math.sin(am) * l.l3,
        mx = (l.l1 + l.l2) * 0.985,
        lat = o.fz - l.z,
        D = Math.sqrt(Math.max(0.01, mx * mx - (Ax - Ux) ** 2 - lat * lat));
      if (o.p < du) drop = Math.max(drop, Uy - Ay - D);
    }
    this.drop = drop > (this.drop || 0) ? drop : damp(this.drop || 0, drop, 14, dt);
    low += clamp(this.drop, 0, LL * 0.3);
    b.hips.position.set(hipR.x - LL * 0.05 * eat, hipR.y + bob - low, sway);
    b.hips.rotation.set(
      lean + sw1 * lerp(0.03, 0.015, run),
      Math.sin(mid * 2 * Math.PI) * -0.03 * mv * (this.quad ? 0.5 : 1) + K.x[2],
      hp,
    );
    for (const o of P2) {
      const l = o.l,
        { fx, fz, fy, lift, mo, ft } = o;
      const F = [l.F[0] + fx + (l.fore ? 0 : -LL * 0.02 * cr), l.F[1] + lift + l.g];
      const hz = b.hips,
        dx = l.U[0] - hipR.x,
        dy = l.U[1] - hipR.y,
        c = Math.cos(hp),
        sn = Math.sin(hp);
      let Ux = hz.position.x + dx * c - dy * sn,
        Uy = hz.position.y + dx * sn + dy * c;
      let par = hp;
      if (l.fore) {
        const ch = b.chest;
        par += ch.rotation.z;
      }
      const am = l.am - mo;
      const Ax = F[0] + Math.cos(am) * l.l3,
        Ay = F[1] + Math.sin(am) * l.l3;
      let D = Math.hypot(Ax - Ux, Ay - Uy);
      const mx = (l.l1 + l.l2) * 0.995;
      D = clamp(D, Math.abs(l.l1 - l.l2) * 1.02 + 1e-3, mx);
      const base = Math.atan2(Ay - Uy, Ax - Ux),
        ca = clamp((l.l1 * l.l1 + D * D - l.l2 * l.l2) / (2 * l.l1 * D), -1, 1);
      let t1 = base + l.sg * Math.acos(ca);
      // the thigh of a two-legged runner doesn't swing up past level
      if (!l.fore && !this.quad && o.p >= du) t1 = Math.min(t1, -0.3 + hp);
      const Kx = Ux + Math.cos(t1) * l.l1,
        Ky = Uy + Math.sin(t1) * l.l1,
        t2 = Math.atan2(Ay - Ky, Ax - Kx),
        t3 = am + Math.PI;
      const d1 = wrap(t1 - l.a1),
        d2 = wrap(t2 - l.a2),
        d3 = wrap(t3 - l.a3);
      l.up.rotation.z = d1 - par;
      l.lo.rotation.z = wrap(d2 - d1);
      l.mt.rotation.z = wrap(d3 - d2);
      l.ft.rotation.z = wrap(ft - d3);
      const ry = b.hips.rotation.y + (l.fore ? b.chest.rotation.y : 0),
        sd = Math.atan2(
          l.z + sway - (F[0] - hipR.x) * ry - fz - Math.sin(b.hips.rotation.x) * dy,
          Math.max(0.2 * LL, Uy - F[1]),
        );
      l.up.rotation.x = -b.hips.rotation.x * (l.fore ? 0.5 : 1) + sd;
      l.ft.rotation.x = -sd * 0.8;
      l.ft.rotation.y = fy;
    }
    // spine, tail, neck, head
    const ph = mid * 2 * Math.PI,
      t0 = clamp(-this.turn * 0.2 * Math.min(1, 0.5 + s), -0.5, 0.5) - K.x[2] * 0.8,
      wag = (this.quad ? 0.35 : 1) * lerp(0.05, 0.1, run) * lerp(1.15, 0.8, ss(1, 4, Math.log10(M))),
      sw = this.swing;
    R(b.chest, "z", -hp * 0.35 + 0.012 * br - 0.1 * eat * (this.quad ? 1.2 : 1));
    R(b.chest, "y", Math.sin(ph) * (0.05 + 0.03 * run) * mv * (this.quad ? 0.4 : 1) + this.turn * 0.05);
    const tn = ["tail1", "tail2", "tail3", "tail4"].filter((q) => b[q]);
    {
      const Y = (this.ty ??= [0, 0, 0, 0]),
        Z = (this.tv ??= [0, 0, 0, 0]),
        wt = Math.min(14, (8.5 / Math.sqrt(this.len)) * (this.quad ? 1.25 : 1)),
        n = Math.ceil(h1 * wt * 3) || 1;
      for (let k = 0; k < n; k++)
        for (let i = 0; i < 4; i++) {
          const q = h1 / n,
            to = i ? Y[i - 1] : t0;
          Z[i] += ((to - Y[i]) * wt * wt * (1.6 + i * 0.5) - Z[i] * wt * 1.05) * q;
          Y[i] += Z[i] * q;
        }
    }
    tn.forEach((q, i) => {
      b[q].rotation.y =
        clamp(this.ty[i], -0.7, 0.7) * (0.5 + i * 0.35) +
        Math.sin(ph - i * 0.55) * wag * (1 + 0.35 * i) * mv +
        Math.sin(t * 0.7 - i * 0.8) * 0.035 * (1 + i * 0.4) +
        sw * (0.5 + i * 0.25);
      b[q].rotation.z =
        -(hp * 0.55) * (i ? 0 : 1) +
        Math.cos(ph * 2 - 0.6 - i * 0.7) * (0.012 + 0.01 * i) * mv -
        0.02 * i +
        0.05 * cr * (i == 0);
    });
    const lk = clamp(this.look, -1.25, 1.25),
      ly = clamp(this.lookY, -0.7, 0.7),
      bt = this.bite > 0 ? this.bite : 0,
      lg = bt ? Math.sin(Math.min(1, (1 - bt) * 1.25) * Math.PI) : 0,
      hd = this.quad ? 1 : 0;
    const n1 = b.neck1,
      n2 = b.neck2,
      h = b.head;
    const eatZ = eat * (1 + 0.1 * Math.sin(t * 5) * Math.sin(t * 1.3));
    if (n2) {
      const ez = this.quad ? [-0.62, -0.42, -0.1] : [-0.62, -0.62, -0.12];
      const hy = -Math.sin(ph) * (0.05 + 0.03 * run) * mv * 0.5 - K.x[2] * 0.9;
      n1.rotation.set(
        0,
        lk * 0.33 + hy,
        -hp * 0.3 + ly * 0.25 - cr * 0.28 - run * 0.16 - lg * 0.34 + eatZ * ez[0] + 0.012 * br,
      );
      n2.rotation.set(0, lk * 0.33 + hy, ly * 0.3 - cr * 0.12 - run * 0.12 - lg * 0.22 + eatZ * ez[1]);
      h.rotation.set(
        lk * 0.12 + Math.sin(t * 5.2) * 0.12 * eat,
        lk * 0.38,
        -hp * 0.3 + ly * 0.5 + cr * 0.36 + run * 0.26 + lg * 0.38 + eatZ * ez[2] - (bob / LL) * 1.2,
      );
    } else {
      n1 && n1.rotation.set(0, lk * 0.45, -hp * 0.3 + ly * 0.3 - this.low * 0.35 - eatZ * 0.42);
      h.rotation.set(
        lk * 0.1,
        lk * 0.5,
        -hp * 0.3 +
          ly * 0.5 -
          this.low * 0.42 -
          eatZ * 0.4 +
          Math.sin(t * 4) * 0.05 * eat +
          sw * 0 +
          this.rear * 0.2,
      );
    }
    if (b.jaw) {
      const op = Math.max(
        this.jaw,
        bt ? (bt > 0.55 ? ss(1, 0.72, bt) : ss(0.4, 0.55, bt)) * 0.85 : 0,
        eat * (0.18 + 0.2 * Math.max(0, Math.sin(t * 7))),
        this.lips ? 0.025 * (br + 1) * run : 0.02 + 0.025 * (br + 1) * run,
      );
      b.jaw.rotation.z = m.jawRest * (this.lips ? (m.shut || 1) : 0.93) - op;
    }
    for (const q of ["armR", "armL"])
      if (b[q]) b[q].rotation.z = 0.03 * Math.sin(ph * 2) * mv + cr * 0.25 + eat * 0.3;
    this.u.uBlood.value = damp(this.u.uBlood.value, this.blood || 0, 3, dt);
  }
  mouth(o) {
    this.root.updateMatrixWorld(true);
    return (this.b.jaw || this.b.head).localToWorld(o.set(this.m.S ? 0 : 0.6 * (this.m.len / 12), 0, 0));
  }
  dispose() {
    this.mat.dispose();
    this.furM && this.furM.dispose();
    this.sk.dispose();
  }
}

/** A thing that doesn't move: a log, a nest, old bones. */
export function prop(n, len) {
  const M = MODELS[n],
    m = skinMat(M.c, M.nm);
  m.userData.u = {
    uBlood: { value: 0 },
    uTint: { value: new T.Color("#fff") },
    uMud: { value: 0 },
    uCut: { value: [0, 1, 2].map(() => new T.Vector4()) },
  };
  const q = new T.Mesh(M.g, m);
  q.scale.setScalar(len / M.m.len);
  q.castShadow = q.receiveShadow = true;
  return q;
}
