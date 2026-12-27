// The small stuff that makes a place feel lived in: birds, pterosaurs, insects, jumping fish, fireflies, falling leaves.
import * as T from "../lib/three.module.min.js";
import { G, prep, FOG_PARS } from "./engine.js";
import { bank } from "./herds.js";
import { clamp, lerp, damp, dampA, wrap, ss, noise } from "./util.js";
const R = Math.random,
  C = (h) => new T.Color(h);
/** Builds a little mesh out of tubes and sheets. x is forward, z is sideways; w marks parts that flap. */
class Shape {
  constructor() {
    this.p = [];
    this.c = [];
    this.w = [];
    this.i = [];
  }
  v(x, y, z, c, w = 0) {
    this.p.push(x, y, z);
    this.c.push(c.r, c.g, c.b);
    this.w.push(w);
    return this.w.length - 1;
  }
  tube(st, seg, col) {
    const o = this.w.length;
    st.forEach(([x, y, r, h = r], k) => {
      for (let j = 0; j < seg; j++) {
        const a = (j / seg) * 6.283,
          u = Math.sin(a);
        this.v(x, y + u * h, Math.cos(a) * r, col(k / (st.length - 1), u));
      }
    });
    for (let k = 0; k < st.length - 1; k++)
      for (let j = 0; j < seg; j++) {
        const a = o + k * seg + j,
          b = o + k * seg + ((j + 1) % seg);
        this.i.push(a, b, a + seg, b, b + seg, a + seg);
      }
  }
  /** a wing or fin on both sides: stations [z, front x, back x, y] */
  wing(st, col, w = 1) {
    for (const s of [1, -1]) {
      const o = this.w.length;
      st.forEach(([z, f, b, y = 0], k) => {
        const u = k / (st.length - 1);
        this.v(f, y, z * s, col(u, 0), w);
        this.v((f + b) / 2, y + 0.012 * (1 - u), z * s, col(u, 0.5), w);
        this.v(b, y - 0.004, z * s, col(u, 1), w);
      });
      for (let k = 0; k < st.length - 1; k++)
        for (let j = 0; j < 2; j++) {
          const a = o + k * 3 + j;
          s > 0
            ? this.i.push(a, a + 1, a + 3, a + 1, a + 4, a + 3)
            : this.i.push(a, a + 3, a + 1, a + 1, a + 3, a + 4);
        }
    }
  }
  done() {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(this.p, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(this.c, 3));
    g.setAttribute("w", new T.Float32BufferAttribute(this.w, 1));
    g.setIndex(this.i);
    g.computeVertexNormals();
    return g;
  }
}
const mix = (a, b, t) => a.clone().lerp(b, clamp(t, 0, 1));
function bird() {
  const s = new Shape(),
    bk = C("#4a4650"),
    be = C("#e9dfc8"),
    hd = C("#23202a"),
    wg = C("#2c2a33"),
    bar = C("#e6d3a6"),
    bill = C("#b07a30");
  s.tube(
    [
      [-0.3, 0.01, 0.012],
      [-0.2, 0.005, 0.055],
      [-0.06, 0, 0.1],
      [0.1, 0.0, 0.115],
      [0.24, 0.03, 0.085],
      [0.31, 0.06, 0.062],
      [0.38, 0.085, 0.07],
      [0.45, 0.085, 0.06],
      [0.49, 0.075, 0.026],
      [0.6, 0.062, 0.004],
    ],
    8,
    (k, u) =>
      k > 0.86 ? bill : k > 0.58 ? mix(mix(hd, be, 0.75), hd, u * 1.6 + 0.5) : mix(be, bk, u * 1.4 + 0.45),
  );
  s.wing(
    [
      [0.05, 0.2, -0.1, 0.05],
      [0.22, 0.235, -0.07, 0.06],
      [0.42, 0.2, -0.06, 0.06],
      [0.62, 0.1, -0.08, 0.05],
      [0.8, -0.06, -0.1, 0.04],
    ],
    (u, v) => (v > 0.4 && v < 0.6 && u < 0.6 ? mix(bar, wg, u) : mix(bk, wg, u + 0.3 * v)),
  );
  s.wing(
    [
      [0, -0.24, -0.5, 0.01],
      [0.05, -0.25, -0.52, 0.01],
      [0.11, -0.3, -0.5, 0.01],
    ],
    (u, v) => mix(bk, wg, v),
    0,
  );
  return s.done();
}
function hawk() {
  const s = new Shape(),
    bk = C("#5a4028"),
    be = C("#e6d8ba"),
    hd = C("#8a6a47"),
    wg = C("#2e2016"),
    bar = C("#b89768"),
    bill = C("#4b4238");
  s.tube(
    [
      [-0.34, 0.0, 0.014],
      [-0.24, 0.0, 0.075],
      [-0.06, 0, 0.13],
      [0.12, 0.01, 0.14],
      [0.26, 0.035, 0.1],
      [0.34, 0.06, 0.075],
      [0.41, 0.075, 0.078],
      [0.47, 0.07, 0.062],
      [0.51, 0.06, 0.03],
      [0.6, 0.045, 0.006],
    ],
    8,
    (k, u) => (k > 0.88 ? bill : k > 0.6 ? mix(be, hd, u * 1.4 + 0.6) : mix(be, bk, u * 1.4 + 0.45)),
  );
  s.wing(
    [
      [0.06, 0.22, -0.18, 0.05],
      [0.3, 0.28, -0.16, 0.07],
      [0.58, 0.26, -0.15, 0.07],
      [0.86, 0.17, -0.17, 0.05],
      [1.1, 0.02, -0.17, 0.03],
      [1.24, -0.1, -0.17, 0.02],
    ],
    (u, v) => (v > 0.4 && v < 0.6 ? mix(bar, bk, u) : v > 0.9 ? wg : mix(bk, wg, u * u)),
  );
  s.wing(
    [
      [0, -0.26, -0.66, 0.01],
      [0.09, -0.27, -0.68, 0.01],
      [0.19, -0.34, -0.64, 0.01],
    ],
    (u, v) => (v > 0.9 ? wg : mix(bk, bar, v)),
    0,
  );
  return s.done();
}
function ptero() {
  const s = new Shape(),
    bk = C("#5b4a3c"),
    be = C("#c9b99c"),
    mem = C("#7a6450"),
    tip = C("#3d322a"),
    cr = C("#a2442a"),
    bill = C("#b89a66");
  s.tube(
    [
      [-0.3, 0.0, 0.02],
      [-0.2, 0.0, 0.075, 0.07],
      [0, 0.0, 0.11, 0.1],
      [0.17, 0.02, 0.085, 0.085],
      [0.27, 0.04, 0.05],
      [0.5, 0.09, 0.04],
      [0.74, 0.12, 0.045],
      [0.82, 0.125, 0.055, 0.075],
      [0.92, 0.11, 0.05, 0.075],
      [1.1, 0.085, 0.028, 0.04],
      [1.42, 0.055, 0.004],
    ],
    8,
    (k, u) => (k > 0.86 ? bill : mix(be, bk, u * 1.2 + 0.45)),
  );
  {
    // crest
    const o = s.w.length;
    s.v(0.8, 0.19, 0, cr);
    s.v(1.04, 0.13, 0, cr);
    s.v(0.74, 0.27, 0, cr);
    s.i.push(o, o + 1, o + 2);
  }
  s.wing(
    [
      [0.08, 0.12, -0.38, 0.05],
      [0.42, 0.2, -0.34, 0.05],
      [0.8, 0.34, -0.2, 0.06],
      [1.15, 0.24, -0.16, 0.05],
      [1.55, 0.02, -0.2, 0.03],
      [2.0, -0.34, -0.4, 0.0],
    ],
    (u, v) => (v < 0.1 ? bk : mix(mem, tip, u * u + 0.12 * v)),
  );
  for (const q of [1, -1]) {
    const o = s.w.length;
    s.v(-0.25, 0.0, 0.05 * q, bk);
    s.v(-0.25, -0.03, 0.07 * q, bk);
    s.v(-0.78, -0.02, 0.13 * q, tip);
    s.i.push(o, o + 1, o + 2);
  }
  return s.done();
}
function dragon() {
  const s = new Shape(),
    a = C("#1d4a52"),
    b = C("#4fb0a0"),
    w = C("#b9c8c8");
  s.tube(
    [
      [-0.62, 0, 0.01],
      [-0.55, 0, 0.022],
      [-0.1, 0, 0.022],
      [0, 0.01, 0.055],
      [0.16, 0.01, 0.06],
      [0.2, 0.0, 0.05],
      [0.27, 0, 0.065],
      [0.33, 0, 0.02],
    ],
    6,
    (k, u) => (Math.floor(k * 14) % 2 ? a : b),
  );
  for (const x of [0.13, -0.02])
    s.wing(
      [
        [0.03, x + 0.02, x - 0.05, 0.05],
        [0.3, x + 0.05, x - 0.06, 0.055],
        [0.62, x + 0.02, x - 0.03, 0.05],
      ],
      () => w,
    );
  return s.done();
}
function moth() {
  const s = new Shape(),
    d = C("#3a2a1c"),
    o = C("#d9a441"),
    p = C("#f0e2bc");
  s.tube(
    [
      [-0.3, 0, 0.01],
      [-0.2, 0, 0.05],
      [0.1, 0, 0.06],
      [0.25, 0, 0.03],
    ],
    5,
    () => d,
  );
  s.wing(
    [
      [0.03, 0.16, -0.14, 0.03],
      [0.35, 0.34, -0.22, 0.03],
      [0.62, 0.36, -0.05, 0.03],
    ],
    (u, v) => (u > 0.9 ? d : mix(o, p, u * 0.8 + v * 0.2)),
  );
  s.wing(
    [
      [0.03, -0.06, -0.24, 0.02],
      [0.32, -0.12, -0.42, 0.02],
      [0.42, -0.24, -0.4, 0.02],
    ],
    (u, v) => mix(p, o, u),
  );
  return s.done();
}
function fish() {
  const s = new Shape(),
    a = C("#4a5236"),
    b = C("#c9c6a4");
  s.tube(
    [
      [-0.5, 0, 0.012, 0.05],
      [-0.38, 0, 0.03, 0.06],
      [-0.1, 0, 0.055, 0.085],
      [0.2, 0, 0.055, 0.08],
      [0.34, 0, 0.04, 0.055],
      [0.44, -0.01, 0.018, 0.02],
      [0.62, -0.01, 0.006],
    ],
    8,
    (k, u) => mix(b, a, u * 1.1 + 0.5),
  );
  const o = s.w.length;
  s.v(-0.46, 0, 0, a);
  s.v(-0.66, 0.13, 0, a);
  s.v(-0.62, -0.12, 0, a);
  s.i.push(o, o + 1, o + 2);
  const q = s.w.length;
  s.v(-0.2, 0.07, 0, a);
  s.v(-0.34, 0.17, 0, a);
  s.v(-0.4, 0.05, 0, a);
  s.i.push(q, q + 1, q + 2);
  return s.done();
}
/** Many copies of one small animal. aF: flap phase, flap size, how far the wings are folded. */
class Swarm {
  constructor(geo, n, scene, sh, root = 0.07, lag = 1.1) {
    this.n = n;
    this.F = new T.InstancedBufferAttribute(new Float32Array(n * 3), 3);
    this.F.setUsage(T.DynamicDrawUsage);
    geo.setAttribute("aF", this.F);
    const m = prep(
      new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }),
      "fly" + root + lag,
      (s) => {
        s.vertexShader = s.vertexShader
          .replace("#include <common>", "#include <common>\nattribute vec3 aF;attribute float w;")
          .replace(
            "#include <begin_vertex>",
            `vec3 transformed=position;if(w>.5){float s=max(abs(position.z)-${root.toFixed(3)},0.),g=sign(position.z),a=aF.y*sin(aF.x-s*${lag.toFixed(2)})+aF.y*.12;vec3 o=vec3(position.x,position.y+s*sin(a),g*(${root.toFixed(3)}+s*cos(a)));vec3 f=vec3(position.x*.55-.12-s*.62,position.y-.01,g*(${root.toFixed(3)}+s*.10));transformed=mix(o,f,aF.z);}`,
          );
      },
    );
    this.m = new T.InstancedMesh(geo, m, n);
    this.m.frustumCulled = false;
    this.m.castShadow = sh;
    this.m.count = 0;
    scene.add(this.m);
    this.M = new T.Matrix4();
    this.Q = new T.Quaternion();
    this.E = new T.Euler(0, 0, 0, "YZX");
    this.S = new T.Vector3();
    this.P = new T.Vector3();
    this.k = 0;
  }
  begin() {
    this.k = 0;
  }
  add(x, y, z, yaw, pitch, roll, s, ph, amp, fold) {
    const k = this.k;
    if (k >= this.n) return;
    this.E.set(roll, yaw, pitch);
    this.Q.setFromEuler(this.E);
    this.M.compose(this.P.set(x, y, z), this.Q, this.S.setScalar(s));
    this.m.setMatrixAt(k, this.M);
    this.F.setXYZ(k, ph, amp, fold);
    this.k++;
  }
  end() {
    this.m.count = this.k;
    this.m.visible = this.k > 0;
    if (this.k) {
      this.m.instanceMatrix.needsUpdate = true;
      this.F.needsUpdate = true;
    }
  }
}
/** Specks that live entirely on the graphics card: they drift in a box that follows the camera. */
function specks(n, body, frag, add, u = {}) {
  const g = new T.BufferGeometry(),
    a = new Float32Array(n * 4);
  for (let i = 0; i < n * 4; i++) a[i] = R();
  g.setAttribute("position", new T.BufferAttribute(new Float32Array(n * 3), 3));
  g.setAttribute("r", new T.BufferAttribute(a, 4));
  const m = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    fog: false,
    blending: add ? T.AdditiveBlending : T.NormalBlending,
    uniforms: { t: G.uTime, on: { value: 0 }, dpr: { value: 1 }, sun: G.uSunCol, amb: G.uAmbS, ...u },
    vertexShader: `attribute vec4 r;uniform float t,on,dpr;varying float a;varying vec4 q;vec3 box(vec3 p,vec3 B,vec3 o){return mod(p-cameraPosition+o,B)-o+cameraPosition;}void main(){q=r;a=1.;vec3 p;float px=2.;${body}vec4 e=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*e;gl_PointSize=clamp(px*dpr/max(-e.z,.2),1.,60.);if(on<.01)gl_Position=vec4(0.,0.,-9.,1.);}`,
    fragmentShader: `varying float a;varying vec4 q;uniform float t,on;uniform vec3 sun,amb;void main(){vec2 u=gl_PointCoord*2.-1.;float d=dot(u,u);${frag}}`,
  });
  const o = new T.Points(g, m);
  o.frustumCulled = false;
  o.renderOrder = 5;
  return o;
}
export class Life {
  constructor(g) {
    this.g = g;
    const s = g.scene;
    this.birds = new Swarm(bird(), 90, s, true);
    this.pt = new Swarm(ptero(), 5, s, true, 0.09, 0.35);
    this.hw = new Swarm(hawk(), 5, s, true, 0.07, 0.5);
    this.df = new Swarm(dragon(), 16, s, false, 0.03, 0.2);
    this.mo = new Swarm(moth(), 18, s, false, 0.03, 0.2);
    this.fi = new Swarm(fish(), 4, s, true);
    this.flocks = [];
    for (let i = 0; i < 3; i++) this.flocks.push(this.flock(5 + Math.floor(R() * 8)));
    this.sky = { t: 18 + R() * 30, b: [] };
    this.glide = [];
    for (let i = 0; i < 3; i++)
      this.glide.push({
        a: R() * 6.28,
        r: 45 + R() * 60,
        h: 38 + R() * 42,
        cx: 1e9,
        cz: 0,
        s: 0.8 + R() * 0.35,
        ph: R() * 6,
        d: i % 2 ? 1 : -1,
        low: 0,
        t: 50 + i * 47 + R() * 30,
      });
    this.bugs = [];
    for (let i = 0; i < 16; i++) this.bugs.push({ k: 0, x: 1e9, ph: R() * 9, s: 0.075 + R() * 0.03, t: 0 });
    for (let i = 0; i < 18; i++) this.bugs.push({ k: 1, x: 1e9, ph: R() * 9, s: 0.045 + R() * 0.03, t: 0 });
    this.jumps = [];
    this.jt = 9;
    this.fire = specks(
      210,
      `p=box(vec3(r.x*40.,r.y*3.2,r.z*40.)+vec3(sin(t*.31+r.w*60.)*1.6+t*.12,sin(t*.7+r.w*30.)*.5,cos(t*.27+r.w*50.)*1.6),vec3(40.,3.2,40.),vec3(20.,1.4,20.));float c=fract(t*(.16+.12*r.w)+r.w*17.);a=smoothstep(0.,.06,c)*smoothstep(.42,.16,c)*on;px=26.;`,
      "float g=exp(-d*22.)*7.+exp(-d*3.2)*.32;gl_FragColor=vec4(vec3(.60,1.,.16)*g*a*max(0.,1.-d),1.);",
      true,
    );
    this.mote = specks(
      130,
      `p=box(vec3(r.x*16.+t*.16,r.y*7.+sin(t*.2+r.w*9.)*.4,r.z*16.+t*.05)+vec3(sin(t*.5+r.w*40.),sin(t*.37+r.w*70.),cos(t*.43+r.w*50.))*.35,vec3(16.,7.,16.),vec3(8.,2.6,8.));a=on*(.3+.7*r.w);px=3.6+3.4*r.y;`,
      "gl_FragColor=vec4(sun*.085*a*smoothstep(1.,.1,d),1.);",
      true,
    );
    this.flyP = new Float32Array(16);
    this.flies = specks(
      90,
      `int k=int(r.x*3.99);vec4 c=C[k];float h=r.w*6.283+t*(1.6+r.y*2.4)*(r.z>.5?1.:-1.);p=c.xyz+vec3(cos(h)*(.3+.7*r.y),.15+.75*r.z+.18*sin(t*3.+r.w*40.),sin(h)*(.3+.7*r.w))*c.w+vec3(sin(t*13.+r.w*90.),cos(t*11.+r.y*90.),sin(t*12.+r.z*90.))*.05*c.w;a=step(.001,c.w);px=11.;`,
      "if(d>1.||a<.5)discard;gl_FragColor=vec4(vec3(.012,.011,.01),.85);",
      false,
      { C: { value: [0, 1, 2, 3].map(() => new T.Vector4()) } },
    );
    this.flies.material.vertexShader = "uniform vec4 C[4];" + this.flies.material.vertexShader;
    this.leaves();
    this.rings();
    s.add(this.fire, this.mote, this.flies);
    this.wt = 0;
    this.near = null;
    this.pp = { x: 0, z: 0 };
  }
  flock(n) {
    const b = [];
    for (let i = 0; i < n; i++)
      b.push({
        ox: (R() - 0.5) * 6,
        oz: (R() - 0.5) * 6,
        x: 0,
        y: 0,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        ph: R() * 6,
        yaw: R() * 6,
        fold: 1,
        s: 0.33 + R() * 0.09,
        d: R() * 0.6,
        hop: R() * 5,
      });
    return { b, st: "away", t: 2 + R() * 6, x: 1e9, z: 0 };
  }
  /** Leaves that come loose and drift down through the wood. */
  leaves() {
    const n = 80,
      g = new T.InstancedBufferGeometry(),
      b = new T.PlaneGeometry(1, 0.46, 1, 1);
    g.index = b.index;
    g.attributes.position = b.attributes.position;
    const a = new Float32Array(n * 4);
    for (let i = 0; i < n * 4; i++) a[i] = R();
    g.setAttribute("r", new T.InstancedBufferAttribute(a, 4));
    g.instanceCount = n;
    this.lm = new T.ShaderMaterial({
      side: T.DoubleSide,
      fog: false,
      uniforms: { ...G, on: { value: 0 } },
      vertexShader:
        "attribute vec4 r;uniform float uTime,on;varying vec3 w,c;varying vec2 u;varying float k;void main(){vec3 B=vec3(34.,13.,34.),o=vec3(17.,4.,17.);float t=uTime,f=.55+.5*r.w;vec3 p=vec3(r.x*34.+t*.35+sin(t*1.3+r.w*30.)*.7,r.y*13.-t*f,r.z*34.+t*.2+cos(t*1.1+r.w*50.)*.7);p=mod(p-cameraPosition+o,B)-o+cameraPosition;float a=t*(1.2+r.x)+r.w*40.,b=sin(t*2.1+r.y*50.)*.9;vec3 q=position*(.055+.05*r.z);q.yz=mat2(cos(b),-sin(b),sin(b),cos(b))*q.yz;q.xz=mat2(cos(a),-sin(a),sin(a),cos(a))*q.xz;k=.55+.45*cos(b);u=position.xy*vec2(2.,4.3);w=p+q;c=r.w<.45?vec3(.23,.12,.035):r.w<.8?vec3(.30,.22,.05):vec3(.11,.17,.04);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);if(r.y>on)gl_Position=vec4(0.,0.,-9.,1.);}",
      fragmentShader: `varying vec3 w,c;varying vec2 u;varying float k;uniform float uFocusY;uniform vec3 uSunCol,uAmbS;${FOG_PARS}void main(){if(abs(u.y)>.95*(1.-u.x*u.x))discard;gl_FragColor=vec4(mist(c*(uAmbS*.8+uSunCol*.30*k),w),1.);}`,
    });
    this.lf = new T.Mesh(g, this.lm);
    this.lf.frustumCulled = false;
    this.g.scene.add(this.lf);
  }
  /** Rings that spread where something breaks the surface. */
  rings() {
    const n = (this.rn = 14),
      g = new T.InstancedBufferGeometry(),
      b = new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
    g.index = b.index;
    g.attributes.position = b.attributes.position;
    this.rA = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4);
    g.setAttribute("r", this.rA);
    this.rl = [];
    for (let i = 0; i < n; i++) this.rl.push({ l: 0, x: 0, z: 0, s: 1 });
    this.ri = 0;
    const m = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      fog: false,
      uniforms: { sun: G.uSunCol, amb: G.uAmbS },
      vertexShader:
        "attribute vec4 r;varying vec2 u;varying float a;void main(){u=position.xz;a=r.w;vec3 p=vec3(r.x,.02,r.y)+position*r.z;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);if(a<.01)gl_Position=vec4(0.,0.,-9.,1.);}",
      fragmentShader:
        "varying vec2 u;varying float a;uniform vec3 sun,amb;void main(){float d=length(u);float k=smoothstep(.16,.0,abs(d-.9))+.55*smoothstep(.10,.0,abs(d-.62))+.3*smoothstep(.08,.0,abs(d-.36));gl_FragColor=vec4(amb*.75+sun*.12,k*a*.5);}",
    });
    this.rm = new T.Mesh(g, m);
    this.rm.frustumCulled = false;
    this.rm.renderOrder = 3;
    this.g.scene.add(this.rm);
  }
  ring(x, z, s = 1) {
    const q = this.rl[(this.ri = (this.ri + 1) % this.rn)];
    q.l = 1;
    q.x = x;
    q.z = z;
    q.s = s;
  }
  H(x, z) {
    return Math.max(0, this.g.land.H(x, z));
  }
  update(dt) {
    const g = this.g,
      E = g.E,
      cam = E.cam.position,
      p = g.mode == "lab" ? { x: cam.x, z: cam.z, len: 2, speed: 0, dead: false, stage: 0 } : g.player,
      L = g.land,
      hr = E.hour % 24,
      night = E.su.uNight.value,
      day = ss(5.6, 6.8, hr) * ss(19.2, 18, hr) * (1 - ss(0.35, 0.7, E.storm)),
      wood = L.K(0, cam.x, cam.z),
      dpr = ((E.r.getPixelRatio() * innerHeight * 0.9) / 1000) * 1;
    // what surrounds the camera, looked at now and then
    if ((this.wt -= dt) < 0) {
      this.wt = 1.4;
      this.near = bank(L, p.x, p.z, 75);
    }
    const wet = this.near ? 1 - this.near.d / 75 : 0;
    const S = (o, on, k = 1) => {
      const u = o.material.uniforms;
      u.on.value = damp(u.on.value, on, k, dt);
      u.dpr.value = E.H;
      o.visible = u.on.value > 0.01;
    };
    S(
      this.fire,
      night *
        (1 - ss(0.2, 0.5, E.storm)) *
        clamp(0.25 + wood * 0.8 + wet * 0.6 - L.K(3, cam.x, cam.z) * 2, 0, 1),
      0.7,
    );
    S(this.mote, day * clamp(0.35 + wood * 0.6, 0, 1));
    this.fire.material.uniforms.dpr.value = E.H * 0.02;
    this.mote.material.uniforms.dpr.value = E.H * 0.003;
    this.lm.uniforms.on.value = damp(
      this.lm.uniforms.on.value,
      clamp(wood * 1.15 - L.K(3, cam.x, cam.z) * 2, 0, 1) * (0.35 + 0.5 * G.uWind.value),
      1,
      dt,
    );
    this.lf.visible = this.lm.uniforms.on.value > 0.02;
    this.hw.begin();
    if (g.mode != "lab")
      for (const c of g.list)
        if (c.air)
          this.hw.add(
            c.x,
            c.y,
            c.z,
            c.yaw,
            clamp((c.vy || 0) * 0.06, -0.35, 0.4),
            c.bankA || 0,
            c.len * 0.98,
            c.ph,
            c.gl ? 0.05 : 0.75,
            0,
          );
    this.hw.end();
    this.birdsUp(dt, p, day, E);
    this.soar(dt, p, day);
    this.insects(dt, p, day, night, wet, E);
    this.leap(dt, p, wet);
    {
      // flies find the dead quickly
      const a = this.flies.material.uniforms.C.value;
      let k = 0;
      if (day > 0.15 && g.mode != "lab")
        for (const c of g.list)
          if (c.dead && k < 4 && c.meat > 0 && (c.d ?? 99) < 45 && c.len > 1.5) {
            a[k].set(c.x, c.y + c.rig.hip * 0.35, c.z, Math.min(1.6, 0.35 + c.len * 0.16));
            k++;
          }
      for (; k < 4; k++) a[k].w = 0;
      this.flies.material.uniforms.on.value = 1;
      this.flies.material.uniforms.dpr.value = E.H * 0.0016;
      this.flies.visible = a[0].w > 0;
    }
    {
      const A = this.rA.array;
      let on = 0;
      this.rl.forEach((q, i) => {
        if (q.l > 0) {
          q.l -= dt / (1.6 + q.s * 0.6);
          on = 1;
        }
        A[i * 4] = q.x;
        A[i * 4 + 1] = q.z;
        A[i * 4 + 2] = q.s * (0.25 + 2.1 * (1 - q.l));
        A[i * 4 + 3] = Math.max(0, q.l);
      });
      this.rA.needsUpdate = true;
      this.rm.visible = !!on;
    }
  }
  birdsUp(dt, p, day, E) {
    const g = this.g,
      t = G.uTime.value,
      B = this.birds;
    B.begin();
    for (const F of this.flocks) {
      F.t -= dt;
      const d = Math.hypot(F.x - p.x, F.z - p.z);
      if (day < 0.12) {
        if (F.st != "away" && F.st != "fly") {
          F.st = "away";
          F.t = 30;
        }
        if (F.st == "away") continue;
      }
      if (F.st == "away" || d > 230) {
        if (F.t > 0 && F.st == "away") continue;
        for (let i = 0; i < 8; i++) {
          const a = R() * 6.28,
            r = 22 + R() * 46,
            x = p.x + Math.cos(a) * r,
            z = p.z + Math.sin(a) * r;
          if (g.land.H(x, z) < 0.35 || !g.land.inside(x, z)) continue;
          const v = new T.Vector3(x, g.land.H(x, z), z).project(E.cam);
          if (v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.2 && r < 55) continue;
          F.x = x;
          F.z = z;
          F.st = "down";
          F.t = 25 + R() * 60;
          for (const b of F.b) {
            b.x = x + b.ox;
            b.z = z + b.oz;
            b.y = this.H(b.x, b.z);
            b.fold = 1;
            b.vx = b.vy = b.vz = 0;
            b.air = 0;
          }
          break;
        }
        if (F.st != "down") {
          F.st = "away";
          F.t = 3;
          continue;
        }
      }
      if (F.st == "down") {
        let sc =
          !p.dead && d < 4.5 + Math.min(p.len, 6) * 0.9 + (p.speed || 0) * 1.1 * (1 - 0.6 * (p.crouch || 0));
        if (!sc && g.mode != "lab")
          for (const c of g.list)
            if (!c.dead && c.len > 2 && c.v > 1.4 && Math.hypot(c.x - F.x, c.z - F.z) < 3 + c.len * 0.6) {
              sc = true;
              break;
            }
        if (sc || F.t < 0) {
          F.st = "fly";
          F.t = 0;
          if (d < 60) g.snd.play("flap", 1, d, g.pan(F.x, F.z));
          const away = Math.atan2(F.z - p.z, F.x - p.x) + (R() - 0.5) * 1.2,
            r = sc ? 45 + R() * 55 : 20 + R() * 50,
            yw = p.yaw ?? 0;
          let x, z;
          for (let i = 0; i < 10; i++) {
            if (sc || R() < 0.4) {
              x = F.x + Math.cos(away + i * 0.5) * r;
              z = F.z + Math.sin(away + i * 0.5) * r;
            } else {
              const a = -yw + (R() - 0.5) * 2;
              x = p.x + Math.cos(a) * (22 + R() * 30);
              z = p.z + Math.sin(a) * (22 + R() * 30);
            }
            if (g.land.H(x, z) > 0.4) break;
          }
          F.tx = x;
          F.tz = z;
          F.D = Math.hypot(x - F.x, z - F.z) + 1;
          F.top = 4 + R() * 7;
          F.sx = F.x;
          F.sz = F.z;
          F.q = 0;
          for (const b of F.b) {
            b.wait = sc ? R() * 0.35 : R() * 1.6;
            b.ox = (R() - 0.5) * 7;
            b.oz = (R() - 0.5) * 7;
          }
        }
      } else if (F.st == "fly") {
        F.t += dt;
        F.q = Math.min(1, F.q + (dt * 8.5) / F.D);
        const k = F.q;
        F.x = lerp(F.sx, F.tx, k);
        F.z = lerp(F.sz, F.tz, k);
        if (k >= 1 && F.b.every((b) => !b.air)) {
          F.st = "down";
          F.t = 30 + R() * 70;
        }
      }
      for (const b of F.b) {
        if (F.st == "fly" && b.wait > 0) b.wait -= dt;
        else if (F.st == "fly" && F.q < 1 && !b.air) b.air = 1;
        if (b.air) {
          const k = F.q,
            ex = k >= 1,
            tx = F.x + b.ox + Math.sin(t * 1.1 + b.ph) * 1.3 * (1 - k),
            tz = F.z + b.oz + Math.cos(t * 0.9 + b.ph * 2) * 1.3 * (1 - k),
            gy = this.H(b.x, b.z),
            alt =
              gy +
              (ex ? 0 : F.top * ss(0, 0.25, k) * ss(1.02, 0.72, k) + 0.6 + Math.sin(t * 1.7 + b.ph) * 0.7),
            ax = (tx - b.x) * 2.6 - b.vx * 1.1,
            ay = (alt - b.y) * 4 - b.vy * 2.2,
            az = (tz - b.z) * 2.6 - b.vz * 1.1;
          b.vx += ax * dt;
          b.vy += ay * dt;
          b.vz += az * dt;
          const v = Math.hypot(b.vx, b.vz),
            mx = 12;
          if (v > mx) {
            b.vx *= mx / v;
            b.vz *= mx / v;
          }
          b.x += b.vx * dt;
          b.y = Math.max(gy, b.y + b.vy * dt);
          b.z += b.vz * dt;
          if (v > 0.6) b.yaw = dampA(b.yaw, Math.atan2(-b.vz, b.vx), 8, dt);
          const glide = Math.sin(t * 2.6 + b.ph * 3) > 0.62 && k > 0.2 && k < 0.9;
          b.fold = damp(b.fold, glide ? 0.45 : 0, 14, dt);
          b.fl = damp(b.fl ?? 1, glide ? 0 : 1, 12, dt);
          b.ph += dt * (46 + 6 * Math.sin(b.ph * 0.01));
          b.rl = damp(
            b.rl || 0,
            clamp(-(ax * Math.sin(b.yaw) + az * Math.cos(b.yaw)) * 0.03, -0.7, 0.7),
            5,
            dt,
          );
          if (ex && b.y - gy < 0.12 && Math.hypot(tx - b.x, tz - b.z) < 1.2) {
            b.air = 0;
            b.vx = b.vz = b.vy = 0;
          }
          B.add(
            b.x,
            b.y + 0.05,
            b.z,
            b.yaw,
            clamp(b.vy * 0.1, -0.6, 0.8),
            b.rl,
            b.s,
            b.ph,
            0.95 * b.fl,
            b.fold,
          );
        } else if (F.st != "away") {
          b.fold = damp(b.fold, 1, 9, dt);
          b.hop -= dt;
          if (b.hop < 0) {
            b.hop = 0.7 + R() * 3.5;
            b.yaw += (R() - 0.5) * 2;
            b.hv = R() < 0.6 ? 0.22 : 0;
            b.ht = 1;
          }
          let hy = 0;
          if (b.ht > 0) {
            b.ht -= dt * 4.5;
            hy = Math.sin(Math.max(0, b.ht) * 3.14) * 0.05;
            b.x += Math.cos(b.yaw) * b.hv * dt * 3;
            b.z -= Math.sin(b.yaw) * b.hv * dt * 3;
          }
          const peck = Math.max(0, Math.sin(t * 3.1 + b.ox * 9)) ** 6;
          B.add(b.x, this.H(b.x, b.z) + b.s * 0.3 + hy, b.z, b.yaw, 0.22 - 1.05 * peck, 0, b.s, 0, 0, b.fold);
        }
      }
    }
    // now and then a bigger flock crosses high up
    const K = this.sky;
    K.t -= dt;
    if (K.t < 0 && !K.b.length && day > 0.3) {
      const a = R() * 6.28,
        h = 34 + R() * 30,
        o = (R() - 0.5) * 90;
      K.a = a;
      K.h = h;
      K.x = p.x - Math.cos(a) * 260 - Math.sin(a) * o;
      K.z = p.z - Math.sin(a) * 260 + Math.cos(a) * o;
      K.s = 0;
      const n = 10 + Math.floor(R() * 14);
      for (let i = 0; i < n; i++)
        K.b.push({ r: ((i + 1) >> 1) * 2.3 + R() * 1.2, s: i % 2 ? 1 : -1, ph: R() * 6, j: R() * 6 });
    }
    if (K.b.length) {
      K.s += dt * 12.5;
      const c = Math.cos(K.a),
        s = Math.sin(K.a);
      for (const b of K.b) {
        b.ph += dt * 17;
        const f = K.s - b.r * 0.95 + Math.sin(t * 0.4 + b.j) * 1.6,
          o = b.s * b.r + Math.sin(t * 0.5 + b.j * 2) * 1.2;
        B.add(
          K.x + c * f - s * o,
          K.h + this.H(p.x, p.z) + Math.sin(t * 0.6 + b.j) * 1.4,
          K.z + s * f + c * o,
          -K.a,
          0,
          Math.sin(t * 0.5 + b.j) * 0.1,
          0.52,
          b.ph,
          0.62 * (Math.sin(t * 0.9 + b.j) > -0.4 ? 1 : 0.15),
          0,
        );
      }
      if (K.s > 560) {
        K.b = [];
        K.t = 45 + R() * 80;
      }
    }
    B.end();
  }
  /** Azhdarchids on rising air. Every couple of minutes one comes down for a look. */
  soar(dt, p, day) {
    const P = this.pt,
      t = G.uTime.value,
      g = this.g;
    P.begin();
    if (day > 0.05 || this.glide.some((q) => q.low > 0))
      for (const q of this.glide) {
        if (Math.hypot(q.cx - p.x, q.cz - p.z) > 260) {
          const a = R() * 6.28;
          q.cx = p.x + Math.cos(a) * 120;
          q.cz = p.z + Math.sin(a) * 120;
        }
        q.t -= dt;
        if (q.t < 0 && !(q.low > 0) && day > 0.4) {
          q.low = 1;
          q.t = 95 + R() * 110;
          const a = R() * 6.28;
          q.lx = p.x - Math.cos(a) * 150;
          q.lz = p.z - Math.sin(a) * 150;
          q.la = a;
          q.ls = 0;
          q.cry = 0;
        }
        if (q.low > 0) {
          q.ls += dt * 11.5;
          const c = Math.cos(q.la),
            s = Math.sin(q.la),
            f = q.ls,
            h = (p.len > 5 ? 15 : 9) + ((f - 150) / 150) ** 2 * 26 + Math.sin(f * 0.05) * 1.2,
            x = q.lx + c * f,
            z = q.lz + s * f,
            y = this.H(x, z) + h + 8 * this.g.land.K(0, x, z);
          if (!q.cry && f > 112) {
            q.cry = 1;
            g.snd.play("ptero", 2, 24, g.pan(x, z));
          }
          const fl = Math.sin(f * 0.045) > 0.1 ? 1 : 0.12;
          q.ph += dt * 6.6;
          q.am = damp(q.am || 0, fl * 0.42, 3, dt);
          P.add(
            x,
            y,
            z,
            -q.la,
            clamp((150 - f) * -0.0016, -0.25, 0.25),
            Math.sin(f * 0.03) * 0.22,
            q.s,
            q.ph,
            q.am,
            0,
          );
          if (f > 330) {
            q.low = 0;
            q.cx = p.x + c * 150;
            q.cz = p.z + s * 150;
          }
          continue;
        }
        const w = (10.5 / q.r) * q.d;
        q.a += w * dt;
        q.cx += Math.sin(t * 0.013 + q.ph) * 0.9 * dt;
        q.cz += Math.cos(t * 0.011 + q.ph) * 0.9 * dt;
        const x = q.cx + Math.cos(q.a) * q.r,
          z = q.cz + Math.sin(q.a) * q.r,
          fl = Math.sin(t * 0.35 + q.r) > 0.82 ? 1 : 0;
        q.am = damp(q.am || 0, fl * 0.4 + 0.02, 2, dt);
        q.ph += dt * (fl ? 6 : 1.2);
        P.add(
          x,
          this.H(p.x, p.z) + q.h + Math.sin(t * 0.12 + q.r) * 4,
          z,
          -(q.a + (Math.PI / 2) * q.d),
          0.02,
          0.42 * q.d,
          q.s,
          q.ph,
          q.am,
          0,
        );
      }
    P.end();
  }
  insects(dt, p, day, night, wet, E) {
    const D = this.df,
      M = this.mo,
      t = G.uTime.value;
    D.begin();
    M.begin();
    if (p.len < 8 && E.storm < 0.5)
      for (const b of this.bugs) {
        const dr = !b.k;
        if (dr ? wet < 0.15 || day < 0.2 : day < 0.1 && night > 0.5 && b.ph > 5) continue;
        if (!(Math.hypot(b.x - p.x, b.z - p.z) < (dr ? 20 : 15))) {
          const a = R() * 6.28,
            r = 2.5 + R() * (dr ? 13 : 9);
          b.x = p.x + Math.cos(a) * r;
          b.z = p.z + Math.sin(a) * r;
          if (dr && this.near && R() < 0.7) {
            b.x = this.near.x + (R() - 0.5) * 16;
            b.z = this.near.z + (R() - 0.5) * 16;
            if (Math.hypot(b.x - p.x, b.z - p.z) > 20) continue;
          }
          b.y = this.H(b.x, b.z) + 0.5 + R();
          b.tx = b.x;
          b.tz = b.z;
          b.ty = b.y;
          b.yaw = R() * 6;
        }
        b.t -= dt;
        if (b.t < 0) {
          if (dr) {
            b.t = R() < 0.6 ? 0.5 + R() * 0.8 : 1 + R() * 2.4;
            const a = R() * 6.28,
              r = 1 + R() * 4.5;
            b.tx = b.x + Math.cos(a) * r;
            b.tz = b.z + Math.sin(a) * r;
            b.ty = 0.35 + R() * 1.3;
          } else {
            b.t = 0.35 + R() * 0.7;
            const a = b.yaw + (R() - 0.5) * 3.2,
              r = 0.5 + R() * 0.9;
            b.tx = b.x + Math.cos(a) * r;
            b.tz = b.z - Math.sin(a) * r;
            b.ty = 0.35 + R() * 1.1;
          }
        }
        const gy = this.H(b.x, b.z),
          k = dr ? 5.5 : 2.6,
          ox = b.x,
          oz = b.z;
        b.x = damp(b.x, b.tx, k, dt);
        b.z = damp(b.z, b.tz, k, dt);
        b.y = damp(
          b.y,
          gy + b.ty + (dr ? 0.02 * Math.sin(t * 9 + b.ph) : 0.1 * Math.sin(t * 7 + b.ph)),
          k,
          dt,
        );
        const v = Math.hypot(b.x - ox, b.z - oz) / Math.max(dt, 0.001);
        if (v > 0.25) b.yaw = dampA(b.yaw, Math.atan2(-(b.z - oz), b.x - ox), dr ? 14 : 7, dt);
        b.ph += dt * (dr ? 160 : 38);
        if (this.g.mode == "lab" && Math.hypot(b.x - p.x, b.y - E.cam.position.y, b.z - p.z) < 6) continue;
        dr
          ? D.add(b.x, b.y, b.z, b.yaw, 0.05, 0, b.s, b.ph, 0.34, 0)
          : M.add(b.x, b.y, b.z, b.yaw, 0.25, 0, b.s * 1.25, b.ph, 1.15, 0);
      }
    D.end();
    M.end();
  }
  leap(dt, p, wet) {
    const F = this.fi,
      g = this.g;
    F.begin();
    this.jt -= dt;
    if (this.jt < 0) {
      this.jt = 5 + R() * 16;
      if (wet > 0.1 && this.near && g.mode != "lab") {
        const b = this.near;
        for (let i = 0; i < 8; i++) {
          const r = 5 + R() * 22,
            o = (R() - 0.5) * 34,
            x = b.x + b.dx * r - b.dz * o,
            z = b.z + b.dz * r + b.dx * o;
          if (g.land.H(x, z) > -0.6 || x > 1950) continue;
          if (R() < 0.45) {
            this.ring(x, z, 0.6);
            break;
          }
          const a = R() * 6.28,
            s = 0.5 + R() * 0.45;
          this.jumps.push({ x, z, y: -0.1, a, s, v: 3.1 + R() * 1.1, h: 1.5 + R() * 1.2, o: 0 });
          g.splash(x, z, 0.55 + s * 0.3);
          break;
        }
      }
    }
    for (let i = this.jumps.length - 1; i >= 0; i--) {
      const j = this.jumps[i];
      j.v -= 9.8 * dt;
      j.y += j.v * dt;
      j.x += Math.cos(j.a) * j.h * dt;
      j.z -= Math.sin(j.a) * j.h * dt;
      F.add(j.x, j.y, j.z, j.a, Math.atan2(j.v, j.h), Math.sin(j.v * 2) * 0.5, j.s, 0, 0, 0);
      if (j.y < -0.12 && j.v < 0) {
        g.splash(j.x, j.z, 0.6 + j.s * 0.4);
        this.jumps.splice(i, 1);
      }
    }
    F.end();
  }
}
