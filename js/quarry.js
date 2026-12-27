// Montana today: a slope in the badlands with a skeleton under it, rock that can be dug away, and the hills around it.
import * as T from "../lib/three.module.min.js";
import { G, prep } from "./engine.js";
import { person } from "./studio.js";
import { clamp, lerp, ss, rng, noise, fbm } from "./util.js";
const GL = `precision highp sampler2DArray;uniform sampler2DArray tC,tN;float q1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float q2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(q1(i),q1(i+vec2(1,0)),f.x),mix(q1(i+vec2(0,1)),q1(i+1.),f.x),f.y);}float q3(vec2 p){return q2(p)*.55+q2(p*2.17+3.)*.28+q2(p*4.6+7.)*.17;}
 float t3(vec3 p,vec3 w){return q2(p.yz)*w.x+q2(p.xz+17.)*w.y+q2(p.xy+31.)*w.z;}
 // a ground texture laid on from three sides: brightness comes back, the bumps go to tn
 vec3 tn;float grain(vec3 p,vec3 w,float l,vec3 N){vec3 g=vec3(.3,.59,.11);float a=dot(texture(tC,vec3(p.zy,l)).rgb,g),b=dot(texture(tC,vec3(p.xz,l)).rgb,g),c=dot(texture(tC,vec3(p.xy,l)).rgb,g);vec2 x=texture(tN,vec3(p.zy,l)).xy*2.-1.,y=texture(tN,vec3(p.xz,l)).xy*2.-1.,z=texture(tN,vec3(p.xy,l)).xy*2.-1.;tn=vec3(0.,x.y,x.x)*w.x+vec3(y.x,0.,y.y)*w.y+vec3(z.x,z.y,0.)*w.z;return a*w.x+b*w.y+c*w.z;}
 // the colours of the layers: grey and tan mud, pale river sand, thin black bands of old swamp, rusty lines of iron
 vec3 beds(float y){float a=q2(vec2(y*.31,2.)),b=q2(vec2(y*1.3,5.)),c=q2(vec2(y*4.1,9.));vec3 m=mix(vec3(.150,.134,.113),vec3(.262,.220,.160),smoothstep(.30,.62,a));m=mix(m,vec3(.365,.312,.230),smoothstep(.56,.74,a*.7+b*.35));m=mix(m,vec3(.050,.043,.038),smoothstep(.70,.77,b)*smoothstep(.30,.55,c+a*.3));m=mix(m,vec3(.215,.112,.055),smoothstep(.80,.86,c)*.6);return m*(.86+.28*c);}`;

export class Quarry {
  /** A: the skeleton as it lies (bones.js). sand: river sand instead of mud. */
  constructor(g, A, { len, sand, seed }) {
    const u = (this.u = clamp(len / 12, 0.1, 1.1)),
      R = rng(seed * 0.77 + 0.1),
      B = A.box;
    this.g = g;
    this.sand = sand;
    this.sd = seed * 50;
    this.grp = new T.Group();
    this.ax = Math.max(-B[0], B[1]) + 1.15 * u;
    this.az = Math.max(-B[4], B[5]) + 1.15 * u;
    this.D = Math.max(0.62 * u, B[3] + 0.2 * u);
    const nx = (this.nx = innerWidth < 700 ? 130 : 168),
      nz = (this.nz = Math.max(40, Math.min(150, Math.round((nx * this.az) / this.ax))));
    this.cx = (2 * this.ax) / (nx - 1);
    this.cz = (2 * this.az) / (nz - 1);
    const n = nx * nz;
    this.h = new Float32Array(n);
    this.h0 = new Float32Array(n);
    this.f = new Float32Array(n);
    this.b = new Float32Array(n).fill(-9);
    this.m = new Float32Array(n);
    this.o = new Int16Array(n).fill(-1);
    for (let j = 0; j < nz; j++)
      for (let i = 0; i < nx; i++) {
        const k = j * nx + i,
          [x, z] = this.at(i, j);
        this.h0[k] = this.h[k] = this.H0(x, z);
        this.f[k] =
          u *
          (-0.03 +
            0.1 * (fbm((x / u) * 0.9 + this.sd, (z / u) * 0.9) - 0.5) +
            0.05 * (noise((x / u) * 5, (z / u) * 5) - 0.5));
      }
    this.stamp(A);
    this.uni = {
      uK: { value: 1 / u },
      uSand: { value: sand ? 1 : 0 },
      uEr: { value: 1 },
      uMud: { value: 0 },
    };
    this.rock();
    this.hills();
    this.props(R);
    this.total = this.left();
    this.reg = {};
    this.chips = [];
    this.hit = 0;
  }
  at(i, j) {
    return [-this.ax + i * this.cx, -this.az + j * this.cz];
  }
  /** The surface before anybody dug: a gentle slope, hills behind, a wide valley in front. */
  H0(x, z) {
    const u = this.u,
      s = this.sd,
      w = Math.max(u, 0.42),
      l = Math.hypot(x, z) || 1,
      d = l / w,
      near =
        u * 0.16 * (fbm((x / u) * 0.42 + s, (z / u) * 0.42) - 0.45) +
        u * 0.03 * (noise((x / u) * 2.3 + s, (z / u) * 2.3) - 0.5);
    if (d < 11) return this.D + near;
    const bk = ss(0.5, -0.38, z / l + 0.45 * (noise(x * 0.017 + s, z * 0.017) - 0.5)),
      wx = x + 9 * (noise(x * 0.045 + s, z * 0.045 + 4) - 0.5),
      wz = z + 9 * (noise(x * 0.045 + s + 7, z * 0.045) - 0.5),
      f = fbm(wx * 0.017 + s, wz * 0.017 + 3, 5),
      r1 = 1 - Math.abs(2 * noise(wx * 0.046 + s * 2, wz * 0.046) - 1),
      r2 = 1 - Math.abs(2 * noise(wx * 0.118 + s, wz * 0.118 + 9) - 1),
      r3 = 1 - Math.abs(2 * noise(x * 0.31 + s * 3, z * 0.31) - 1);
    let h =
      bk *
        (ss(16, 46, d) * (1.0 + 6.5 * f) + ss(52, 165, d) * (5 + 40 * f * f + 8 * f)) *
        (0.42 + 0.46 * r1 + 0.32 * r2) -
      ss(12, 60, d) * (1 - bk) * (4 + 6 * f);
    h +=
      (1 - bk) *
      ss(80, 160, d) *
      ss(0.5, 0.585, noise(x * 0.0085 + s * 3, z * 0.0085)) *
      (15 + 16 * f) *
      (0.8 + 0.3 * r2);
    const st = 2.9,
      q = h / st,
      t = (Math.floor(q) + ss(0.1, 0.72, q - Math.floor(q))) * st;
    h = lerp(h, t, 0.55 * ss(1, 5, Math.abs(h)));
    h -= (1 - r3) * ss(1.5, 8, Math.abs(h)) * 1.7;
    return this.D + near + h;
  }
  /** Notes for every spot how high the bone under it reaches, and which bone it is. */
  stamp(A) {
    const P = A.g.attributes.position.array,
      I = A.g.index.array,
      { nx, nz, b, o } = this;
    A.info.forEach((p, pi) => {
      if (p.gone) return;
      for (let t = p.t0; t < p.t1; t += 3) {
        let x0 = 1e9,
          x1 = -1e9,
          z0 = 1e9,
          z1 = -1e9,
          y = -9;
        for (let k = 0; k < 3; k++) {
          const q = I[t + k] * 3,
            x = (P[q] + this.ax) / this.cx,
            z = (P[q + 2] + this.az) / this.cz;
          if (x < x0) x0 = x;
          if (x > x1) x1 = x;
          if (z < z0) z0 = z;
          if (z > z1) z1 = z;
          y = Math.max(y, P[q + 1]);
        }
        for (let j = Math.max(0, Math.round(z0)); j <= Math.min(nz - 1, Math.round(z1)); j++)
          for (let i = Math.max(0, Math.round(x0)); i <= Math.min(nx - 1, Math.round(x1)); i++) {
            const k = j * nx + i;
            if (y > b[k]) {
              b[k] = y;
              o[k] = pi;
            }
          }
      }
    });
    // how far every spot is from the nearest bone: that is what has to be cleared
    const d = new Float32Array(nx * nz).fill(99),
      c = [this.cx, this.cz];
    for (let k = 0; k < d.length; k++) if (o[k] >= 0) d[k] = 0;
    for (let r = 0; r < 2; r++) {
      for (let j = 0; j < nz; j++)
        for (let i = 0; i < nx; i++) {
          const k = j * nx + i;
          if (i) d[k] = Math.min(d[k], d[k - 1] + c[0]);
          if (j) d[k] = Math.min(d[k], d[k - nx] + c[1]);
          if (i && j) d[k] = Math.min(d[k], d[k - nx - 1] + c[0] * 1.41);
        }
      for (let j = nz - 1; j >= 0; j--)
        for (let i = nx - 1; i >= 0; i--) {
          const k = j * nx + i;
          if (i < nx - 1) d[k] = Math.min(d[k], d[k + 1] + c[0]);
          if (j < nz - 1) d[k] = Math.min(d[k], d[k + nx] + c[1]);
          if (i < nx - 1 && j < nz - 1) d[k] = Math.min(d[k], d[k + nx + 1] + c[0] * 1.41);
        }
    }
    this.d = d;
    for (let k = 0; k < d.length; k++) this.m[k] = ss(0.62 * this.u, 0.3 * this.u, d[k]);
    this.info = A.info;
  }
  mat(rock) {
    const m = new T.MeshStandardMaterial({ roughness: 0.97, metalness: 0, envMapIntensity: 0.35 });
    m.userData.u = { ...this.uni, tC: { value: this.g.land.tc }, tN: { value: this.g.land.tn } };
    return prep(m, rock ? "rock" : "hills", (s) => {
      s.vertexShader = s.vertexShader
        .replace(
          "#include <common>",
          `#include <common>\n${rock ? "attribute float aD;varying float vD;" : "attribute float aF;uniform float uEr;"}varying vec3 vP,vN;`,
        )
        .replace(
          "#include <beginnormal_vertex>",
          `#include <beginnormal_vertex>\n${rock ? "" : "objectNormal=normalize(mix(vec3(0.,1.,0.),objectNormal,uEr));"}vN=objectNormal;`,
        )
        .replace(
          "#include <begin_vertex>",
          `#include <begin_vertex>\n${rock ? "vD=aD;" : "transformed.y=mix(aF,transformed.y,uEr);"}vP=transformed;`,
        );
      // the crumbly surface near the pit is the same on both sides of the string
      const TOP = `float pc=t3(p*5.1,w)*.5+t3(p*11.,w)*.5;vec3 tp=vec3(.262,.226,.172)*(.52+.62*pc)*(.80+.42*q3(p.xz*.45));`;
      s.fragmentShader = s.fragmentShader
        .replace(
          "#include <common>",
          `#include <common>\nvarying vec3 vP,vN;uniform float uK,uSand,uMud;${rock ? "varying float vD;" : ""}float bk;${GL}
 float fine(vec3 w,float l){float k=.36*max(1.,uK*.6);float a=grain(vP*k,w,l,vN);vec3 t1=tn;float b=grain(vP*k*4.3+.31,w,l,vN);tn=t1*.6+tn*.7;return a*.55+b*.45;}
 vec3 wetc(float gr){return mix(vec3(.050,.036,.022),vec3(.088,.065,.040),q3(vP.xz*.5))*(.6+1.9*gr);}`,
        )
        .replace(
          "#include <map_fragment>",
          rock
            ? `
      vec3 p=vP*uK,w=abs(vN);w=pow(w,vec3(2.));w/=w.x+w.y+w.z;float n1=t3(p*1.7,w),n2=t3(p*7.,w),ds=smoothstep(.02,.20,vD)*(1.-step(.001,uMud)),gr=fine(w,ds>.5&&uSand>.5?3.:2.);
      // thin layers: slanted in river sand, flat in mud
      float sl=p.y+.34*uSand*(p.x*.35+p.z*.2)+n1*.10;float lm=q2(vec2(sl*mix(19.,34.,uSand),1.))*.6+q2(vec2(sl*71.,4.))*.4;
      vec3 sd=mix(vec3(.235,.176,.108),vec3(.375,.295,.194),smoothstep(.25,.75,lm*.65+n1*.4)),md=mix(vec3(.105,.092,.076),vec3(.205,.178,.141),smoothstep(.25,.75,lm*.5+n1*.55));md=mix(md,vec3(.165,.092,.045),smoothstep(.74,.86,n1)*.55);vec3 c=mix(md,sd,uSand);c*=(.72+.36*n2)*(.55+2.1*gr);
      c=mix(c,vec3(.022,.018,.015),smoothstep(.655,.70,t3(p*vec3(52.,78.,52.),w)*.6+n2*.25)*(1.-uSand)*.75);${TOP}c=mix(tp*(.45+2.5*gr),c*.92,ds);
      c=mix(c,wetc(gr),uMud);bk=mix(1.15,.8,ds)*(1.-uMud*.6);diffuseColor.rgb=c;`
            : `vec3 w=abs(vN);w=pow(w,vec3(2.));w/=w.x+w.y+w.z;float dv=length(vP-cameraPosition),l0=length(vP.xz),n1=q3(vP.xz*.031),n2=t3(vP*.55,w),n3=t3(vP*2.6,w);float nr=l0*uK/6.5,gr=nr<2.4?fine(w,2.):mix(grain(vP*.36,w,2.,vN),.24,smoothstep(40.,160.,dv));vec3 tm=tn;float y=vP.y+n1*2.4+n2*.4;vec3 c=beds(y*.62);float fl=smoothstep(.84,.97,vN.y);c=mix(c,vec3(.240,.205,.152)*(.72+.5*n1),max(.16,fl*.88));c*=(.70+.40*n3)*(.50+2.2*gr);
      // rain runs down the slopes and leaves darker gullies
      c*=mix(1.,.62+.62*n2,1.-fl);
      // dry grass and sage where it is level enough to hold on, but not where people walk
      float gs=fl*smoothstep(.40,.60,n1*.45+n2*.55+.05)*smoothstep(1.5,3.4,l0*uK/6.5);c=mix(c,mix(vec3(.118,.104,.052),vec3(.235,.196,.098),n3)*(.45+2.3*gr),gs*.85);c=mix(c,vec3(.055,.066,.044)*(.6+1.6*gr),gs*smoothstep(.62,.74,t3(vP*.9+5.,w)*.6+n3*.4)*.85);
      vec3 p=vP*uK;{${TOP}c=mix(tp*(.45+2.5*gr),c,smoothstep(1.02,2.1,l0*uK/6.5+(n2-.5)*.8));}c=mix(c,wetc(gr),uMud);tn=tm;bk=1.15*smoothstep(170.,25.,dv)*(1.-uMud*.6);diffuseColor.rgb=c;`,
        )
        .replace("#include <roughnessmap_fragment>", "float roughnessFactor=mix(.97,.30,uMud);")
        .replace(
          "#include <normal_fragment_maps>",
          "normal=normalize(mat3(viewMatrix)*normalize(normal*mat3(viewMatrix)+tn*bk));",
        );
    });
  }
  rock() {
    const { nx, nz } = this,
      g = new T.BufferGeometry(),
      P = (this.P = new Float32Array(nx * nz * 3)),
      N = (this.N = new Float32Array(nx * nz * 3)),
      C = (this.C = new Float32Array(nx * nz)),
      I = [];
    for (let j = 0; j < nz; j++)
      for (let i = 0; i < nx; i++) {
        const k = j * nx + i,
          [x, z] = this.at(i, j);
        P[k * 3] = x;
        P[k * 3 + 2] = z;
        if (i < nx - 1 && j < nz - 1)
          (i + j) % 2
            ? I.push(k, k + nx, k + 1, k + 1, k + nx, k + nx + 1)
            : I.push(k, k + nx, k + nx + 1, k, k + nx + 1, k + 1);
      }
    g.setAttribute("position", (this.pA = new T.BufferAttribute(P, 3).setUsage(T.DynamicDrawUsage)));
    g.setAttribute("normal", (this.nA = new T.BufferAttribute(N, 3).setUsage(T.DynamicDrawUsage)));
    g.setAttribute("aD", (this.cA = new T.BufferAttribute(C, 1).setUsage(T.DynamicDrawUsage)));
    g.setIndex(I);
    this.redo(0, 0, nx - 1, nz - 1);
    const m = (this.top = new T.Mesh(g, this.mat(1)));
    m.frustumCulled = false;
    m.castShadow = m.receiveShadow = true;
    this.grp.add(m);
  }
  /** Brings the drawn surface up to date inside a rectangle of cells. */
  redo(i0, j0, i1, j1) {
    const { nx, nz, h, P, N, C } = this;
    i0 = Math.max(0, i0 - 1);
    j0 = Math.max(0, j0 - 1);
    i1 = Math.min(nx - 1, i1 + 1);
    j1 = Math.min(nz - 1, j1 + 1);
    for (let j = j0; j <= j1; j++)
      for (let i = i0; i <= i1; i++) {
        const k = j * nx + i,
          dx = (h[j * nx + Math.max(0, i - 1)] - h[j * nx + Math.min(nx - 1, i + 1)]) / (2 * this.cx),
          dz = (h[Math.max(0, j - 1) * nx + i] - h[Math.min(nz - 1, j + 1) * nx + i]) / (2 * this.cz),
          l = Math.hypot(dx, 1, dz);
        P[k * 3 + 1] = h[k];
        N[k * 3] = dx / l;
        N[k * 3 + 1] = 1 / l;
        N[k * 3 + 2] = dz / l;
        C[k] = (this.h0[k] - h[k]) / this.u;
      }
    this.pA.needsUpdate = this.nA.needsUpdate = this.cA.needsUpdate = true;
  }
  hills() {
    const w = Math.max(this.u, 0.42),
      na = innerWidth < 700 ? 152 : 208,
      { ax, az } = this,
      C = [],
      per = 4 * (ax + az);
    for (let a = 0; a < na; a++) {
      let q = (a / na) * per;
      const c = [
        [2 * ax, 1, 0, -ax, -az],
        [2 * az, 0, 1, ax, -az],
        [2 * ax, -1, 0, ax, az],
        [2 * az, 0, -1, -ax, az],
      ];
      for (const [L, dx, dz, x0, z0] of c) {
        if (q < L - 1e-6) {
          const m = Math.max(1, Math.round((L / per) * na)),
            t = Math.round((q / L) * m) / m;
          C.push([x0 + dx * L * t, z0 + dz * L * t]);
          break;
        }
        q -= L;
      }
    }
    const R0 = Math.hypot(ax, az),
      rs = [0];
    let r = R0 * 1.03,
      k = 0;
    while (r < 450) {
      rs.push(r);
      r *= k++ < 7 ? 1.045 : 1.052;
    }
    const nr = rs.length,
      n = na * nr,
      P = new Float32Array(n * 3),
      F = new Float32Array(n),
      I = [];
    for (let i = 0; i < nr; i++)
      for (let a = 0; a < na; a++) {
        const o = (i * na + a) * 3,
          [x0, z0] = C[a],
          l = Math.hypot(x0, z0),
          t = ss(0, 9, i),
          q = i ? lerp(l * (1 + 0.045 * i), rs[i], t) : l,
          x = (x0 / l) * q,
          z = (z0 / l) * q;
        P[o] = x;
        P[o + 2] = z;
        const y = this.H0(x, z);
        P[o + 1] = y;
        F[i * na + a] = this.D + (y - this.D) * ss(12, 9, Math.hypot(x, z) / w);
        if (i < nr - 1) {
          const b = (a + 1) % na,
            u = i * na,
            v = u + na;
          (i + a) % 2
            ? I.push(u + a, u + b, v + b, u + a, v + b, v + a)
            : I.push(u + a, u + b, v + a, u + b, v + b, v + a);
        }
      }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.BufferAttribute(P, 3));
    g.setAttribute("aF", new T.BufferAttribute(F, 1));
    g.setIndex(I);
    g.computeVertexNormals();
    const N = g.attributes.normal.array;
    let up = 0;
    for (let i = 1; i < N.length; i += 3) up += N[i];
    if (up < 0) {
      for (let i = 0; i < N.length; i++) N[i] *= -1;
      for (let i = 0; i < I.length; i += 3) {
        const t = I[i];
        I[i] = I[i + 1];
        I[i + 1] = t;
      }
      g.setIndex(I);
    }
    const m = (this.far = new T.Mesh(g, this.mat(0)));
    m.frustumCulled = false;
    m.castShadow = m.receiveShadow = true;
    this.grp.add(m);
  }
  props(R) {
    const P = (this.pr = new T.Group()),
      u = this.u,
      M = (c, r = 0.9) => prep(new T.MeshStandardMaterial({ color: c, roughness: r }), "dummy"),
      add = (g, m, x, y, z, o = {}) => {
        const q = new T.Mesh(g, m);
        q.position.set(x, y, z);
        q.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0);
        if (o.s) q.scale.set(...o.s);
        q.castShadow = q.receiveShadow = true;
        P.add(q);
        return q;
      },
      H = (x, z) => this.H0(x, z);
    const man = (this.man = person(true)),
      mx = -this.ax * 0.52,
      mz = -this.az - Math.max(0.75, 0.9 * u);
    man.position.set(mx, H(mx, mz) - 0.01, mz);
    man.rotation.y = -1.25;
    P.add(man);
    // pegs and string around the pit
    const wd = M("#c9b48a"),
      st = M("#efeade"),
      k = Math.max(0.35, Math.sqrt(u)),
      cs = [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ].map(([a, b]) => [a * (this.ax + 0.16 * k), b * (this.az + 0.16 * k)]);
    cs.forEach(([x, z], i) => {
      add(new T.CylinderGeometry(0.014 * k, 0.01 * k, 0.34 * k, 8), wd, x, H(x, z) + 0.11 * k, z);
      const [p, q] = cs[(i + 1) % 4],
        y0 = H(x, z) + 0.22 * k,
        y1 = H(p, q) + 0.22 * k,
        l = Math.hypot(p - x, y1 - y0, q - z),
        s = add(
          new T.CylinderGeometry(0.0035 * k, 0.0035 * k, l, 5),
          st,
          (x + p) / 2,
          (y0 + y1) / 2,
          (z + q) / 2,
        );
      s.quaternion.setFromUnitVectors(
        new T.Vector3(0, 1, 0),
        new T.Vector3((p - x) / l, (y1 - y0) / l, (q - z) / l),
      );
    });
    // a scale bar, a bucket, and two bones already packed in plaster
    const bl = u > 0.5 ? 1 : u > 0.2 ? 0.5 : 0.1,
      sx = -this.ax * 0.98,
      sz = this.az + 0.42 * k;
    for (let i = 0; i < 4; i++) {
      const x = sx + ((i + 0.5) * bl) / 4;
      add(
        new T.BoxGeometry(bl / 4, 0.012 * k, 0.05 * k),
        i % 2 ? st : M("#15140f"),
        x,
        H(x, sz) + 0.012 * k,
        sz,
      );
    }
    this.bar = { x: sx + bl / 2, z: sz, l: bl };
    const bx = mx + 0.85,
      bz = mz - 0.1;
    add(
      new T.CylinderGeometry(0.15, 0.12, 0.28, 20, 1, true),
      M("#3f5f70", 0.5),
      bx,
      H(bx, bz) + 0.14,
      bz,
    ).material.side = T.DoubleSide;
    add(new T.CircleGeometry(0.135, 20), M("#6f6250"), bx, H(bx, bz) + 0.21, bz, { rx: -Math.PI / 2 });
    const pl = M("#e4dfd0");
    for (const [x, z, a, l, r] of [
      [this.ax * 0.62, -this.az - 1.0 * k - 0.3, 0.4, 0.9, 0.24],
      [this.ax * 0.62 + 1.15, -this.az - 1.35 * k - 0.3, -0.5, 0.6, 0.2],
    ])
      add(new T.CapsuleGeometry(r, l * 0.8, 6, 16), pl, x, H(x, z) + r * 0.55, z, {
        rz: Math.PI / 2,
        ry: a,
        s: [1, 1, 0.8],
      });
    this.grp.add(P);
  }
  show(on) {
    this.pr.visible = on;
  }
  i(x, z) {
    return [(x + this.ax) / this.cx, (z + this.az) / this.cz];
  }
  /** Height of the rock as it is now. */
  y(x, z) {
    const [a, b] = this.i(x, z),
      { nx, nz, h } = this;
    if (a < 0 || b < 0 || a > nx - 1.001 || b > nz - 1.001) return this.H0(x, z);
    const i = a | 0,
      j = b | 0,
      u = a - i,
      v = b - j,
      k = j * nx + i;
    return (h[k] * (1 - u) + h[k + 1] * u) * (1 - v) + (h[k + nx] * (1 - u) + h[k + nx + 1] * u) * v;
  }
  /** Where a ray meets the rock. */
  ray(o, d) {
    let t = 0;
    const top = this.D + 0.5 * this.u;
    if (o.y > top) {
      if (d.y >= 0) return null;
      t = (top - o.y) / d.y;
    }
    const st = 0.045 * this.u;
    for (let k = 0; k < 400; k++) {
      const x = o.x + d.x * t,
        y = o.y + d.y * t,
        z = o.z + d.z * t;
      if (y <= this.y(x, z)) return { x, y, z };
      t += Math.max(st, (y - this.y(x, z)) * 0.5);
      if (t > 60 * this.u + 40) return null;
    }
    return null;
  }
  /** One blow of the pick, or one moment of brushing. Returns what came of it. */
  work(x, z, tool, dt) {
    const { nx, nz, h, b, f, u, D } = this,
      pk = tool == "pick",
      r = u * (pk ? 0.66 : 0.6),
      [ci, cj] = this.i(x, z),
      ri = r / this.cx,
      rj = r / this.cz,
      i0 = Math.max(3, Math.floor(ci - ri)),
      i1 = Math.min(nx - 4, Math.ceil(ci + ri)),
      j0 = Math.max(3, Math.floor(cj - rj)),
      j1 = Math.min(nz - 4, Math.ceil(cj + rj));
    let vol = 0,
      chip = null;
    for (let j = j0; j <= j1; j++)
      for (let i = i0; i <= i1; i++) {
        const e = ((i - ci) / ri) ** 2 + ((j - cj) / rj) ** 2;
        if (e >= 1) continue;
        const k = j * nx + i,
          q = (1 - e) * (1 - e),
          n = 0.62 + 0.76 * noise(i * 0.55 + this.sd, j * 0.55),
          crust = b[k] > -1 ? b[k] + 0.055 * u : -9;
        let y = h[k];
        if (pk) {
          const y2 = Math.max(f[k], crust, y - 0.38 * D * q * n);
          if (b[k] > -1 && y <= crust + 0.03 * u && y > b[k] - 0.02 * u && e < 0.22 && Math.random() < 0.1)
            chip = [i, j, k];
          if (y2 < y) {
            vol += y - y2;
            h[k] = y2;
          }
        } else {
          const thin = b[k] > -1 ? ss(0.34 * u, 0.08 * u, y - b[k]) : 0.35,
            y2 = Math.max(f[k], y - dt * D * (0.6 + 1.25 * thin) * Math.sqrt(q) * n);
          if (y2 < y) {
            vol += y - y2;
            h[k] = y2;
          }
        }
      }
    if (i1 >= i0 && j1 >= j0) this.redo(i0, j0, i1, j1);
    return {
      vol: vol * this.cx * this.cz,
      chip: chip && {
        x: -this.ax + chip[0] * this.cx,
        z: -this.az + chip[1] * this.cz,
        y: b[chip[2]],
        piece: this.info[this.o[chip[2]]],
      },
    };
  }
  /** Lowers everything that still covers the bones a little; the helpers do the rest. */
  helpers(dt) {
    const { nx, nz, h, b, f, d, u } = this,
      lim = 0.78 * u;
    let go = false;
    for (let j = 3; j < nz - 3; j++)
      for (let i = 3; i < nx - 3; i++) {
        const k = j * nx + i,
          w = ss(lim, lim * 0.62, d[k] + u * 0.22 * (noise(i * 0.21 + this.sd, j * 0.21) - 0.5));
        if (w <= 0) continue;
        const y1 = lerp(this.h0[k], f[k], w);
        if (h[k] > y1 + 0.001) {
          h[k] = Math.max(y1, h[k] - dt * u * (0.5 + 1.1 * noise(i * 0.13, j * 0.13 + this.sd)));
          go = true;
        }
      }
    this.redo(0, 0, nx - 1, nz - 1);
    return go;
  }
  /** How much rock still lies over and around the bones, 0 to 1 when divided by the total. */
  left() {
    let s = 0;
    const { h, f, b, m } = this;
    for (let k = 0; k < h.length; k++)
      if (m[k] > 0.3) s += Math.max(0, h[k] - (b[k] > -1 ? Math.max(f[k], b[k] - 0.05 * this.u) : f[k]));
    return s;
  }
  /** Which share of a bone, or of a whole region, can be seen. */
  seen(by) {
    const S = {},
      { h, b, o, info } = this;
    for (let k = 0; k < h.length; k++)
      if (o[k] >= 0) {
        const q = info[o[k]],
          n = by(q);
        if (n == null) continue;
        const e = (S[n] ??= [0, 0]);
        e[1]++;
        if (h[k] < b[k] - 0.012 * this.u) e[0]++;
      }
    for (const n in S) S[n] = S[n][0] / S[n][1];
    return S;
  }
  /** Puts the rock back: used when the river buries the body. k: 0 bare ground, 1 as it was found. */
  cover(k, t = 0) {
    const { h, h0, f, nx, nz, D } = this,
      rp = 0.016 * this.u * ss(0, 0.06, k) * ss(1, 0.9, k);
    for (let j = 0; j < nz; j++)
      for (let i = 0; i < nx; i++) {
        const q = j * nx + i,
          e = ss(0.62, 0.97, Math.max(Math.abs((i / (nx - 1)) * 2 - 1), Math.abs((j / (nz - 1)) * 2 - 1))),
          w = lerp(clamp(k * 1.25 - 0.25 * noise(i * 0.045 + this.sd, j * 0.045), 0, 1), k, e);
        h[q] =
          lerp(lerp(f[q] - 0.05 * this.u, h0[q] - D, e), h0[q], w) +
          rp * (1 - e) * Math.sin(i * 0.31 + t * 3.1) * Math.sin(j * 0.27 - t * 2.3);
      }
    this.redo(0, 0, nx - 1, nz - 1);
  }
  off() {
    this.grp.traverse((o) => {
      if (o.isMesh) {
        o.geometry.dispose();
        o.material.dispose();
      }
    });
    this.grp.removeFromParent();
  }
}
