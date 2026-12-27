// The first minute of a life. You break out of the egg yourself: seen from inside first, then from the edge of the nest.
// Nobody has ever found a T. rex egg. Its size here follows from the smallest T. rex bones, the rest from crocodiles and birds.
import * as T from "../lib/three.module.min.js";
import { G, prep } from "./engine.js";
import { clamp, lerp, damp, ss, rng, noise } from "./util.js";
const PUSHES = 6,
  L0 = 0.34,
  W0 = 0.172,
  T0 = 2.6;

/** An egg made of loose pieces. x is the long axis, the blunt end points to +x. */
function shell(seed, n = 44, L = L0, W = W0) {
  const R = rng(seed),
    g = new T.IcosahedronGeometry(1, 13).attributes.position.array,
    S = [],
    grp = new T.Group();
  for (let i = 0; i < n; i++) {
    const y = 1 - (2 * (i + 0.5)) / n,
      r = Math.sqrt(1 - y * y),
      a = i * 2.39996 + (R() - 0.5) * 0.5;
    S.push([y + (R() - 0.5) * 0.1, r * Math.cos(a), r * Math.sin(a)]);
  }
  const egg = (x, y, z, k = 1) => [
      ((x * L) / 2) * k,
      ((y * W) / 2) * (1 + 0.12 * x) * k,
      ((z * W) / 2) * (1 + 0.12 * x) * k,
    ],
    tri = S.map(() => []);
  for (let i = 0; i < g.length; i += 9) {
    const c = [0, 1, 2].map((k) => (g[i + k] + g[i + 3 + k] + g[i + 6 + k]) / 3);
    let b = 0,
      d = 9;
    S.forEach((s, j) => {
      const e =
        (c[0] - s[0]) ** 2 +
        (c[1] - s[1]) ** 2 +
        (c[2] - s[2]) ** 2 +
        noise(c[0] * 9 + j * 7, c[1] * 9 + c[2] * 5) * 0.055;
      if (e < d) {
        d = e;
        b = j;
      }
    });
    tri[b].push(i);
  }
  const mat = prep(
    new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, side: T.DoubleSide }),
    "egg",
  );
  const parts = tri
    .map((I, j) => {
      if (!I.length) return null;
      const P = [],
        N = [],
        C = [],
        ed = new Map(),
        K = (p) => p.map((v) => Math.round(v * 4e3)).join(),
        put = (p, q, c) => {
          P.push(...p);
          N.push(...q);
          C.push(...c);
        },
        cen = [0, 0, 0];
      let m = 0;
      const nr = (p) => {
          const l = Math.hypot(p[0] / (L * L), p[1] / (W * W), p[2] / (W * W));
          return [p[0] / (L * L) / l, p[1] / (W * W) / l, p[2] / (W * W) / l];
        },
        col = (v) => {
          const s =
              noise(v[0] * 17 + 3, v[1] * 17 + v[2] * 13) * 0.55 +
              noise(v[0] * 46, v[2] * 46 + v[1] * 31) * 0.45,
            k = ss(0.5, 0.66, s);
          return [lerp(0.6, 0.27, k), lerp(0.545, 0.215, k), lerp(0.41, 0.14, k)];
        };
      for (const i of I) {
        const V = [0, 3, 6].map((k) => [g[i + k], g[i + k + 1], g[i + k + 2]]),
          O = V.map((v) => egg(...v)),
          Q = V.map((v) => egg(...v, 0.975));
        O.forEach((p, k) => {
          put(p, nr(p), col(V[k]));
          for (let a = 0; a < 3; a++) cen[a] += p[a];
          m++;
        });
        for (const k of [2, 1, 0])
          put(
            Q[k],
            nr(Q[k]).map((v) => -v),
            [0.8, 0.66, 0.55],
          );
        for (let k = 0; k < 3; k++) {
          const a = K(V[k]),
            b = K(V[(k + 1) % 3]),
            r = b + "|" + a;
          if (ed.has(r)) ed.delete(r);
          else ed.set(a + "|" + b, [O[k], O[(k + 1) % 3], Q[(k + 1) % 3], Q[k]]);
        }
      }
      for (const [a, b, c, d] of ed.values()) {
        const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
          v = nr(a),
          w = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]],
          l = Math.hypot(...w) || 1,
          q = w.map((x) => x / l);
        for (const p of [a, b, c, a, c, d]) put(p, q, [0.86, 0.82, 0.74]);
      }
      const c = cen.map((v) => v / m);
      for (let i = 0; i < P.length; i += 3) for (let k = 0; k < 3; k++) P[i + k] -= c[k];
      const G1 = new T.BufferGeometry();
      G1.setAttribute("position", new T.Float32BufferAttribute(P, 3));
      G1.setAttribute("normal", new T.Float32BufferAttribute(N, 3));
      G1.setAttribute("color", new T.Float32BufferAttribute(C, 3));
      const o = new T.Mesh(G1, mat);
      o.position.set(...c);
      o.castShadow = o.receiveShadow = true;
      grp.add(o);
      return {
        o,
        c: new T.Vector3(...c),
        n: new T.Vector3(...nr(c)),
        r: R(),
        r2: R(),
        fly: false,
        v: new T.Vector3(),
        w: new T.Vector3(),
      };
    })
    .filter(Boolean);
  return {
    grp,
    parts,
    off() {
      for (const p of parts) p.o.geometry.dispose();
      mat.dispose();
      grp.removeFromParent();
    },
  };
}

const DOME = `varying vec3 d;uniform vec3 uH,uL;uniform float uR,uO,uB,uP,uK;uniform vec2 uS;
float h(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}vec3 h3(vec3 p){return fract(sin(vec3(dot(p,vec3(127.1,311.7,74.7)),dot(p,vec3(269.5,183.3,246.1)),dot(p,vec3(113.5,271.9,124.6))))*43758.5453);}
float n(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+1.),f.x),f.y),f.z);}
float fb(vec3 p){return n(p)*.5+n(p*2.1+3.)*.3+n(p*4.3+7.)*.2;}
void main(){vec3 w=normalize(d);float s=max(dot(w,uL),0.);vec3 c=mix(vec3(.050,.006,.003),vec3(.95,.215,.040),pow(.12+.88*s,2.1))*(.45+.95*fb(w*3.1))*(.86+.28*n(w*38.));
  vec3 q=w*2.3+(vec3(fb(w*2.6),fb(w*2.6+5.),fb(w*2.6+9.))-.5)*1.7;float v=min(abs(n(q*1.5)-.5)*2.,min(abs(n(q*3.1+4.)-.5)*2.+.10,abs(n(q*6.7+9.)-.5)*2.+.22));c=mix(c,c*vec3(.34,.07,.06),smoothstep(.15+.04*uB,.02,v)*.85);c*=1.+.16*uB;
  vec3 p=w*4.6+(vec3(n(w*13.),n(w*13.+3.),n(w*13.+6.))-.5)*.34,g=floor(p),f=fract(p);float a1=9.,a2=9.;vec3 id=g,ce=w;for(int x=-1;x<2;x++)for(int y=-1;y<2;y++)for(int z=-1;z<2;z++){vec3 o=vec3(x,y,z),r=o+h3(g+o)-f;float e=dot(r,r);if(e<a1){a2=a1;a1=e;id=g+o;ce=g+o+h3(g+o);}else if(e<a2)a2=e;}
  float e=sqrt(a2)-sqrt(a1),a=acos(clamp(dot(w,uH),-1.,1.)),ac=acos(clamp(dot(normalize(ce),uH),-1.,1.)),on=smoothstep(uR,uR-.16,a+(n(w*7.)-.5)*.40);
  float op=step(ac+(h(id)-.5)*.16,uO);if(op>.5&&e>.05+.05*n(w*30.))discard;vec3 day=vec3(1.9,2.15,2.);c+=day*on*(smoothstep(.060,.0,e)*1.6+smoothstep(.34,.0,e)*.09*(1.-op));c=mix(c,vec3(.95,.78,.60),op*.85);c+=vec3(.55,.42,.30)*smoothstep(uO+.7,uO,a)*step(.01,uO)*.5;
  vec2 u=(gl_FragCoord.xy/uS*2.-1.)*vec2(uS.x/uS.y,1.);float up=uP*.30;vec2 k=u-vec2(.0,-1.02+up);float sn=length(k/vec2(.40+.10*smoothstep(.1,-.6,k.y),.50));float ed=n(vec3(u*26.,1.))*.05;float in1=smoothstep(1.,.93,sn+ed);vec3 fc=mix(vec3(.030,.014,.008),vec3(.17,.085,.045),smoothstep(.45,1.,sn)*(.35+.65*uK))*(.7+.6*n(vec3(u*vec2(60.,16.),4.)));fc+=vec3(.55,.5,.42)*uK*smoothstep(.80,1.,sn)*.5;
  vec2 no=vec2(abs(k.x)-.115,k.y-.34);fc*=1.-.85*smoothstep(.055,.03,length(no*vec2(1.,1.5)));float to=smoothstep(.030,.018,length((k-vec2(0.,.452))*vec2(1.,.75)));fc=mix(fc,vec3(.75,.68,.55),to);c=mix(c,fc,in1);
  c*=1.-.45*dot(u*.55,u*.55)*step(0.,1.);gl_FragColor=vec4(max(c,0.),1.);}`;

export class Hatch {
  constructor(g, at, done) {
    this.g = g;
    this.done = done;
    this.t = 0;
    this.n = 0;
    this.cool = 0;
    this.out = -1;
    this.k = 0;
    this.reach = 0;
    this.open = 0;
    this.idle = 0;
    this.bits = [];
    const p = (this.p = g.player),
      L = g.land,
      x = at.x - 0.03,
      z = at.z - 0.2;
    this.x = x;
    this.z = z;
    this.y = L.H(x, z);
    this.back = { x: p.x, z: p.z, yaw: p.yaw, h: g.E.hour };
    this.yaw = 0.55;
    g.E.hour = 7.9;
    g.E.envT = 0;
    const e = (this.egg = shell(0.31));
    e.grp.position.set(x, this.y + W0 * 0.36, z);
    e.grp.rotation.set(0, this.yaw, 0.16, "YZX");
    g.scene.add(e.grp);
    // two that will take a little longer
    this.more = [
      [-0.46, 0.12, 1.9, 0.62],
      [-0.2, -0.5, -0.7, 0.13],
    ].map(([a, b, w, s]) => {
      const o = shell(s, 30);
      o.grp.position.set(x + a, L.H(x + a, z + b) + W0 * 0.3, z + b);
      o.grp.rotation.set(0, w, 0.1, "YZX");
      g.scene.add(o.grp);
      o.w = w;
      return o;
    });
    const r = p.rig;
    p.place(x, z, this.yaw);
    r.root.visible = false;
    if (r.fur) r.fur.visible = false;
    r.mat.userData.u.uWet = { value: 1.25 };
    r.mat.needsUpdate = true;
    this.coat(r);
    this.sib = g.list.filter((c) => c.kind == "sib");
    this.sib.forEach((c, i) => {
      c.x = x + [0.1, -0.86, 2.6][i % 3];
      c.z = z + [-1.02, -0.22, 1.6][i % 3];
      c.yaw = [-1.75, -0.12, -2.2][i % 3];
      c.y = L.H(c.x, c.z);
      c.rig.sit = 0.9;
      c.rig.v = 0;
    });
    this.sun = G.uSunDir.value;
    const u = (this.u = {
      uH: { value: new T.Vector3() },
      uL: { value: new T.Vector3() },
      uR: { value: 0 },
      uO: { value: 0 },
      uB: { value: 0 },
      uP: { value: 0 },
      uK: { value: 0 },
      uS: { value: new T.Vector2(1, 1) },
    });
    this.dome = new T.Mesh(
      new T.SphereGeometry(0.4, 48, 32),
      new T.ShaderMaterial({
        uniforms: u,
        side: T.BackSide,
        fog: false,
        depthTest: false,
        vertexShader:
          "varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
        fragmentShader: DOME,
      }),
    );
    this.dome.renderOrder = 999;
    this.dome.frustumCulled = false;
    g.scene.add(this.dome);
    this.look = 0.95;
    this.still = matchMedia("(prefers-reduced-motion:reduce)").matches;
    this.cam();
    g.ui.hatch(
      () => this.poke(),
      () => this.end(),
    );
  }
  /** A coat of its own, so that the hairs can lie flat while they are wet. Every hair is one triangle: two corners at the root, one at the tip. */
  coat(r) {
    const f = r.fur;
    if (!f) return;
    const G0 = (this.g0 = f.geometry),
      g = (this.g1 = new T.BufferGeometry()),
      P = G0.attributes.position.array;
    for (const k in G0.attributes) if (k != "position") g.setAttribute(k, G0.attributes[k]);
    g.setIndex(G0.index);
    g.setAttribute("position", new T.BufferAttribute(new Float32Array(P), 3));
    g.boundingSphere = G0.boundingSphere;
    f.geometry = g;
    this.hair(r, 0.3);
  }
  hair(r, k) {
    if (!this.g1 || Math.abs(k - (this.hk ?? 9)) < 0.004) return;
    this.hk = k;
    const P = this.g0.attributes.position.array,
      Q = this.g1.attributes.position.array;
    for (let i = 0; i < P.length; i += 9)
      for (let j = 0; j < 3; j++) {
        const o = (P[i + j] + P[i + 3 + j]) / 2;
        Q[i + 6 + j] = o + (P[i + 6 + j] - o) * k;
      }
    this.g1.attributes.position.needsUpdate = true;
    r.furM.color.setScalar(lerp(0.3, 1, ss(0.3, 1, k)));
  }
  /** One push against the shell. */
  poke() {
    if (this.out >= 0 || this.cool > 0) return;
    this.cool = 0.42;
    this.idle = 0;
    this.n++;
    this.k = 1;
    const s = this.g.snd;
    s.play("crack", this.n);
    if (this.n % 2) s.play("cheep", 0.8);
    if (this.n == 2)
      this.g.ui.say(
        "Baby crocodiles call from inside the egg, so that everyone hatches together. Maybe you did too.",
      );
    if (this.n >= PUSHES) setTimeout(() => this.burst(), 260);
  }
  burst() {
    if (this.out >= 0 || this.over) return;
    this.out = 0;
    const g = this.g,
      s = g.snd;
    s.play("crack", 9);
    g.ui.flash();
    this.dome.removeFromParent();
    this.p.rig.root.visible = true;
    const e = this.egg,
      gp = e.grp;
    gp.updateMatrixWorld(true);
    const w = new T.Vector3();
    // the hole you made is at the blunt end, near the top; the pieces around it go first
    this.rim = e.parts
      .map((q) => ({
        q,
        d: Math.acos(
          clamp(
            ((q.c.x / (L0 / 2)) * 0.72 + (q.c.y / (W0 / 2)) * 0.7) /
              Math.max(0.2, Math.hypot(q.c.x / (L0 / 2), q.c.y / (W0 / 2), q.c.z / (W0 / 2))),
            -1,
            1,
          ),
        ),
      }))
      .sort((a, b) => a.d - b.d)
      .map((o) => o.q);
    for (const q of this.rim.splice(0, 2)) this.loose(gp, q, 0.8);
    g.ui.say(
      "Nobody has ever found a T. rex egg. The size is worked out from tiny bones, the rest is our guess.",
    );
  }
  /** The shell gives way: everything above the middle flies off. */
  split() {
    const e = this.egg,
      gp = e.grp,
      w = new T.Vector3();
    gp.updateMatrixWorld(true);
    this.g.snd.play("crack", 9);
    for (const q of e.parts) {
      if (q.fly) continue;
      gp.localToWorld(w.copy(q.c));
      const up = (w.y - gp.position.y) / (W0 / 2),
        fr = q.c.x / (L0 / 2);
      if (up > -0.05 + 0.25 * q.r || (fr > 0.58 && up > -0.6)) this.loose(gp, q, 0.75 + q.r * 0.9);
    }
  }
  /** Sends a piece of shell flying from where it is. */
  loose(gp, q, v) {
    if (q.fly) return;
    q.fly = true;
    gp.updateMatrixWorld(true);
    const o = q.o,
      P = new T.Vector3(),
      Q = new T.Quaternion(),
      S = new T.Vector3();
    o.matrixWorld.decompose(P, Q, S);
    const n = q.n.clone().applyQuaternion(gp.quaternion);
    this.g.scene.add(o);
    o.position.copy(P);
    o.quaternion.copy(Q);
    q.v
      .copy(n)
      .multiplyScalar(v * (0.5 + 0.6 * q.r2))
      .add(new T.Vector3(0, 0.75 * v, 0));
    q.w.set(q.r - 0.5, q.r2 - 0.5, q.r * q.r2 - 0.3).multiplyScalar(26);
    q.h = 0.006;
    this.bits.push(q);
  }
  cam() {
    const g = this.g,
      c = g.E.cam,
      L = g.land,
      x = this.x,
      z = this.z;
    if (this.out < 0) {
      const a = this.look + Math.sin(this.t * 0.7) * 0.05,
        b = 0.36 + Math.sin(this.t * 0.9) * 0.03 + this.k * 0.05;
      c.position.set(x, this.y + W0 * 0.6, z);
      c.lookAt(x + Math.cos(a) * Math.cos(b), this.y + W0 * 0.6 + Math.sin(b), z + Math.sin(a) * Math.cos(b));
      if (!this.still) c.rotateZ(Math.sin(this.t * 1.1) * 0.03 + this.k * 0.04 * (this.n % 2 ? 1 : -1));
      c.fov = innerWidth < innerHeight ? 78 : 62;
      c.near = 0.02;
      this.dome.position.copy(c.position);
      G.uFocus.value.set(x, this.y + 0.1, z, 0.2);
    } else {
      const t = this.out,
        w = innerWidth / innerHeight,
        far = lerp(2.05, 1, ss(0.42, 1.3, w)),
        a = lerp(0.86, 1.42, ss(0, 10, t)),
        d = lerp(0.8, 1.18, ss(T0, T0 + 6, t)) * far,
        px = lerp(x, this.p.x, 0.7),
        pz = lerp(z, this.p.z, 0.7);
      c.position.set(px + Math.sin(a) * d, 0, pz + Math.cos(a) * d);
      c.position.y = Math.max(
        L.H(c.position.x, c.position.z) + 0.1,
        this.y + lerp(0.3, 0.36, ss(1, 8, t)) * far,
      );
      c.lookAt(px, this.y + lerp(0.075, 0.135, ss(T0 + 1, T0 + 4.5, t)), pz);
      c.fov = 38;
      c.near = 0.02;
      G.uFocus.value.set(px, this.y + 0.1, pz, 0.16);
    }
    c.updateProjectionMatrix();
    c.updateMatrixWorld();
    G.uFocusY.value = this.y;
    G.uPush.value.set(this.x, this.z, 0.5, this.y);
  }
  end() {
    if (this.over) return;
    this.over = true;
    const g = this.g;
    g.fadeTo(() => {
      this.off();
      this.done();
    }, 0.7);
  }
  off() {
    const g = this.g,
      p = this.p,
      r = p.rig;
    this.dome.removeFromParent();
    this.dome.geometry.dispose();
    this.dome.material.dispose();
    for (const q of this.bits) q.o.removeFromParent();
    this.egg.off();
    for (const o of this.more) o.off();
    r.root.visible = true;
    if (r.fur) r.fur.visible = true;
    delete r.mat.userData.u.uWet;
    r.mat.needsUpdate = true;
    r.sit = 0;
    r.root.scale.setScalar(1);
    for (const b of r.list) b.scale.set(1, 1, 1);
    if (this.g1) {
      r.fur.geometry = this.g0;
      r.furM.color.setScalar(1);
      for (const k in this.g0.attributes) if (k != "position") this.g1.deleteAttribute(k);
      this.g1.setIndex(null);
      this.g1.dispose();
      this.g1 = null;
    }
    const b = this.back;
    p.place(b.x, b.z, b.yaw);
    g.E.hour = b.h;
    g.E.envT = 0;
    g.ui.hatchOff();
    for (const c of this.sib) {
      c.x = b.x + (Math.random() - 0.5) * 3;
      c.z = b.z + (Math.random() - 0.5) * 3;
      c.rig.sit = 0;
    }
  }
  update(dt) {
    const g = this.g,
      s = g.snd,
      L = g.land;
    this.t += dt;
    this.cool -= dt;
    this.idle += dt;
    this.k = damp(this.k, 0, 7, dt);
    if (this.out < 0) {
      const u = this.u,
        bt = (this.t * 1.25) % 1;
      u.uB.value = Math.exp(-bt * 9) + 0.6 * Math.exp(-Math.max(0, bt - 0.26) * 9) * (bt > 0.26 ? 1 : 0);
      if ((this.bb = (this.bb || 0) - dt) < 0) {
        this.bb = 0.8;
        s.play("heart");
      }
      const to = this.n / PUSHES;
      this.reach = damp(this.reach, this.n ? 0.14 + to * 0.88 : 0, 9, dt);
      this.open = damp(this.open, this.n < 3 ? 0 : 0.12 + (this.n - 3) * 0.13, 9, dt);
      u.uR.value = this.reach;
      u.uO.value = this.open;
      u.uP.value = this.k + 0.12 * Math.sin(this.t * 1.7);
      u.uK.value = clamp(to * 1.1, 0, 1);
      const a = this.look,
        b = 0.52;
      u.uH.value.set(Math.cos(a) * Math.cos(b), Math.sin(b), Math.sin(a) * Math.cos(b));
      u.uL.value.copy(this.sun).lerp(u.uH.value, 0.55).normalize();
      u.uS.value.set(g.E.W, g.E.H);
      // it gets there by itself if nobody helps
      if (this.idle > (this.n ? 3 : 5.5)) this.poke();
      if (Math.random() < dt * 0.25) s.play("cheep", 0.5, 14, Math.random() * 1.4 - 0.7);
    } else this.after(dt);
    // pieces of shell: fall, bounce once, lie still
    for (const q of this.bits) {
      if (q.v.lengthSq() < 1e-6) continue;
      q.v.y -= 9.81 * dt;
      q.o.position.addScaledVector(q.v, dt);
      const h = L.H(q.o.position.x, q.o.position.z) + q.h;
      const w = q.w.length();
      if (w > 0.01) q.o.rotateOnWorldAxis(q.w.clone().multiplyScalar(1 / w), w * dt);
      if (q.o.position.y < h) {
        q.o.position.y = h;
        if (Math.abs(q.v.y) > 0.35) {
          q.v.y *= -0.28;
          q.v.x *= 0.5;
          q.v.z *= 0.5;
          q.w.multiplyScalar(0.45);
        } else {
          q.v.set(0, 0, 0);
          q.w.set(0, 0, 0);
        }
      }
    }
    // the others rock, and one of them gets a crack
    this.more.forEach((o, i) => {
      const f = Math.max(0, Math.sin(this.t * (0.9 + i * 0.37) + i * 2) - 0.55),
        q = Math.sin(this.t * 17 + i) * f * 0.2;
      o.grp.rotation.set(q, o.w, 0.1 + q * 0.3, "YZX");
      if (i == 0 && this.out > T0 + 4.6 && !o.br) {
        o.br = 1;
        s.play("crack", 2, 1);
        s.play("cheep", 0.6, 2, -0.5);
        for (const p of o.parts) if (p.c.x > L0 * 0.3 && p.c.y > 0) this.loose(o.grp, p, 0.55);
      }
    });
    this.sib.forEach((c, i) => {
      const r = c.rig;
      if (i == 1 && this.out > 7) {
        c.v = damp(c.v, this.out < 9.6 ? 0.15 : 0, 3, dt);
        r.sit = damp(r.sit, 0, 3, dt);
      } else c.v = 0;
      c.x += Math.cos(c.yaw) * c.v * dt;
      c.z -= Math.sin(c.yaw) * c.v * dt;
      r.v = c.v;
      r.turn = 0;
      r.look = Math.sin(this.t * 0.9 + i * 2) * 0.5;
      r.lookY = 0.1 + 0.3 * Math.sin(this.t * 0.6 + i);
      c.y = L.H(c.x, c.z);
      r.update(dt, c.x, c.y, c.z, c.yaw, g.H, 1);
    });
    if (g.puffs) g.puffs.update(dt);
    this.cam();
  }
  /** Out in the open: a snout in a hole, then the shell gives way. Curled up, then the head, then the legs, then a shake. */
  after(dt) {
    const g = this.g,
      p = this.p,
      r = p.rig,
      b = r.b,
      L = g.land,
      s = g.snd,
      t = (this.out += dt) - T0,
      on = (k, at) => {
        if (t >= at && !this["d" + k]) {
          this["d" + k] = 1;
          return true;
        }
        return false;
      },
      un = ss(-0.02, 0.32, t),
      cn = t < 0 ? lerp(1, 0.06, ss(-1.9, -1.05, t)) : lerp(0.06, 1, ss(0, 0.35, t)) * (1 - ss(0.75, 2.4, t)),
      bk = -0.055 * (1 - ss(-1.4, 0.2, t)),
      cl = 1 - ss(2.5, 4.2, t),
      ct = 1 - ss(2.0, 4.8, t),
      sh = ss(6.3, 6.5, t) * ss(7.5, 7.2, t),
      pk = t < 0 ? Math.max(0, Math.sin((t + T0) * 7.4)) : 0;
    const v = t > 4.3 && t < 6.1 ? 0.17 * ss(4.3, 4.7, t) * ss(6.1, 5.7, t) : 0;
    p.x += Math.cos(this.yaw) * v * dt;
    p.z -= Math.sin(this.yaw) * v * dt;
    p.y = L.H(p.x, p.z) + 0.012 * cl;
    r.v = v;
    r.turn = 0;
    r.acc = 0;
    r.crouch = 0;
    r.eat = 0;
    r.sit = 1.02 * cl;
    r.look =
      (t < 0 ? 0.75 * Math.sin((t + 0.95) * 5.2) * ss(-1, -0.8, t) * ss(-0.02, -0.2, t) : 0) +
      0.35 * Math.sin(t * 1.9) * ss(1.2, 2, t) * (1 - sh) +
      (t > 7.6 ? 0.45 * ss(7.6, 8.2, t) : 0);
    r.lookY = 0.15 * Math.sin(t * 2.7) + 0.35 * ss(7.6, 8.2, t);
    r.jaw =
      0.4 *
        (ss(1.95, 2.1, t) * ss(2.5, 2.3, t) +
          ss(5.35, 5.45, t) * ss(5.8, 5.65, t) +
          ss(8.1, 8.2, t) * ss(8.6, 8.45, t)) +
      0.16 * pk;
    r.update(dt, p.x + Math.cos(this.yaw) * bk, p.y, p.z - Math.sin(this.yaw) * bk, this.yaw, g.H, 1);
    r.root.scale.setScalar(lerp(0.6, 1, un));
    if (b.tail1) b.tail1.scale.setScalar(lerp(0.04, 1, un));
    const wb = (1 - ss(5, 8, t)) * ss(0.8, 1.4, t),
      j = Math.sin(t * 43) * sh;
    b.neck1.rotation.z -= 0.95 * cn - 0.1 * pk;
    b.neck2.rotation.z -= 0.95 * cn - 0.1 * pk;
    b.head.rotation.z -= 0.75 * cn - 0.14 * pk;
    b.neck1.rotation.y += 0.35 * cn;
    ["tail1", "tail2", "tail3", "tail4"].forEach((k, i) => {
      if (b[k]) b[k].rotation.y += (i ? 1.0 : 0.55) * ct;
    });
    b.neck1.rotation.x += Math.sin(t * 5.3) * 0.05 * wb + j * 0.35;
    b.head.rotation.x += Math.sin(t * 6.1 + 1) * 0.09 * wb + j * 0.85;
    b.head.rotation.z += Math.sin(t * 4.4) * 0.07 * wb;
    b.hips.rotation.x += Math.sin(t * 4.9) * 0.07 * wb * (1 - cl) + j * 0.16;
    for (const [i, k] of ["tail1", "tail2", "tail3"].entries())
      if (b[k]) b[k].rotation.y += Math.sin(t * 43 - i * 1.1) * sh * 0.18;
    // the egg rocks with every push from inside
    if (t < 0) {
      this.egg.grp.rotation.set(Math.sin((t + T0) * 7.4) * 0.07, this.yaw, 0.16 + pk * 0.05, "YZX");
      for (const [i, at] of [-2.15, -1.7, -1.2].entries())
        if (on("p" + i, at)) {
          s.play("crack", 3 + i);
          if (i == 1) s.play("cheep", 0.9);
          for (const q of this.rim.splice(0, 1 + i)) this.loose(this.egg.grp, q, 0.55);
        }
    }
    if (on("q", -0.75)) s.play("cheep", 0.8);
    if (on("a", 0)) {
      this.split();
      s.play("step", 1);
    }
    if (on("b", 2.0)) s.play("cheep", 1);
    if (on("c", 2.9)) s.play("cheep", 0.7, 2, 0.6);
    if (on("e", 3.1))
      for (const q of this.egg.parts)
        if (!q.fly && Math.abs(q.c.z) > W0 * 0.18) this.loose(this.egg.grp, q, 0.35);
    if (on("f", 5.05)) {
      r.jolt(1, 0.6, 0, 0.55);
      s.play("step", 0.5);
    }
    if (on("g", 5.4)) s.play("cheep", 1.1);
    // shaken dry
    if (on("h", 6.4)) {
      s.play("flap", 0.4, 6);
      g.ui.say("Smaller tyrannosaurs had fluff. For a baby T. rex that’s a good guess, not a find.");
    }
    if (r.fur) {
      r.fur.visible = true;
      this.hair(
        r,
        t < 6.4
          ? 0.3
          : lerp(0.3, 1, ss(6.4, 7.5, t)) + 0.16 * Math.sin(clamp((t - 6.4) / 1.5, 0, 1) * Math.PI),
      );
    }
    r.mat.userData.u.uWet.value = lerp(1.25, 0, ss(6.4, 7.6, t));
    if (sh > 0.3 && Math.random() < dt * 60)
      g.puffs.emit(p.x, p.y + 0.16, p.z, 1, {
        v: 0.9,
        up: 0.5,
        g: 4,
        s: 0.007,
        c: [0.8, 0.86, 0.9],
        a: 0.55,
        t: 0.5,
        e: 0.1,
      });
    if (on("i", 8.12)) s.play("cheep", 1.2);
    if (on("k", 8.7)) s.play("cheep", 0.7, 2, -0.6);
    if (t > 10) this.end();
  }
}
