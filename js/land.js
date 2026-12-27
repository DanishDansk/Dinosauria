// The river plain: height, terrain tiles that follow the camera, and water.
import * as T from "../lib/three.module.min.js";
import { G, prep, SKYCOL, FOG_PARS } from "./engine.js";
import { json, raw, texArray } from "./assets.js";
import { clamp, ss, fbm, noise } from "./util.js";
export const AREAS = [
  { id: "woods", n: "Hatching woods", x: -2050, z: 900, r: 720 },
  { id: "prairie", n: "Fern prairie", x: -300, z: 1330, r: 760 },
  { id: "bend", n: "Big bend", x: -300, z: -120, r: 430 },
  { id: "swamp", n: "Cypress swamp", x: 1350, z: 900, r: 620 },
  { id: "burn", n: "Burned forest", x: 300, z: -1300, r: 620 },
  { id: "high", n: "High ground", x: -1500, z: -1150, r: 680 },
  { id: "coast", n: "Sea coast", x: 2280, z: -200, r: 640 },
];
export class Land {
  async load() {
    const [m, h, k, c, n] = await Promise.all([
      json("land.json"),
      raw("height.bin"),
      raw("mask.bin"),
      texArray(
        ["litter", "moss", "mud", "sand", "prairie", "ash"].map((q) => `g_${q}_c.webp`),
        true,
      ),
      texArray(
        ["litter", "moss", "mud", "sand", "prairie", "ash"].map((q) => `g_${q}_n.webp`),
        false,
      ),
    ]);
    this.m = m;
    this.h = new Int16Array(h);
    this.k = new Uint8Array(k);
    this.tc = c;
    this.tn = n;
    this.tiles = new Map();
    this.queue = [];
    this.group = new T.Group();
    this.mat = this.material();
    this.makeWater();
  }
  base(x, z) {
    const m = this.m,
      h = this.h,
      fx = clamp((x - m.x0) / m.step, 1, m.nx - 2.001),
      fz = clamp((z - m.z0) / m.step, 1, m.nz - 2.001),
      i = fx | 0,
      j = fz | 0,
      u = fx - i,
      v = fz - j,
      W = (t) => [
        ((-0.5 * t + 1) * t - 0.5) * t,
        (1.5 * t - 2.5) * t * t + 1,
        ((-1.5 * t + 2) * t + 0.5) * t,
        (0.5 * t - 0.5) * t * t,
      ],
      a = W(u),
      b = W(v);
    let s = 0;
    for (let q = 0; q < 4; q++) {
      const o = (j - 1 + q) * m.nx + i - 1;
      s += b[q] * (a[0] * h[o] + a[1] * h[o + 1] + a[2] * h[o + 2] + a[3] * h[o + 3]);
    }
    return s / 50;
  }
  H(x, z) {
    const y = this.base(x, z),
      k = ss(0.5, 3.2, Math.abs(y - 0.2));
    return (
      y +
      k *
        ((noise(x * 0.071 + 3, z * 0.071 + 7) - 0.5) * 1.15 +
          (noise(x * 0.23 + 11, z * 0.23 + 5) - 0.5) * 0.34) +
      (noise(x * 0.9, z * 0.9) - 0.5) * 0.07
    );
  }
  /** mask channels: 0 forest, 1 prairie, 2 swamp, 3 burned, 4 sand, 5 high ground, 6 hatching woods */
  K(c, x, z) {
    const m = this.m,
      fx = clamp((x - m.x0) / (m.step * 2), 0, m.mx - 1.001),
      fz = clamp((z - m.z0) / (m.step * 2), 0, m.mz - 1.001),
      i = fx | 0,
      j = fz | 0,
      u = fx - i,
      v = fz - j,
      k = this.k,
      o = (j * m.mx + i) * 8 + c,
      w = m.mx * 8;
    return ((k[o] * (1 - u) + k[o + 8] * u) * (1 - v) + (k[o + w] * (1 - u) + k[o + w + 8] * u) * v) / 255;
  }
  areaAt(x, z) {
    let b = null,
      d = 1;
    for (const a of AREAS) {
      const q = Math.hypot(x - a.x, z - a.z) / a.r;
      if (q < d) {
        d = q;
        b = a;
      }
    }
    return b;
  }
  inside(x, z) {
    return x > -2960 && x < 2960 && z > -2110 && z < 2110;
  }
  /** Animal paths: 0 on one, 1 away from it. They wind along the level lines of a slow noise. */
  trail(x, z) {
    return ss(
      0.011,
      0.032,
      Math.abs(noise(x * 0.0135 + 41, z * 0.0135 + 17) + 0.35 * noise(x * 0.041 + 9, z * 0.041) - 0.675),
    );
  }
  slope(x, z, e = 1) {
    return Math.hypot(this.H(x + e, z) - this.H(x - e, z), this.H(x, z + e) - this.H(x, z - e)) / (2 * e);
  }
  material() {
    const m = prep(
      new T.MeshStandardMaterial({ roughness: 0.95, metalness: 0, envMapIntensity: 0.5 }),
      "land",
      (s) => {
        s.uniforms.tC = { value: this.tc };
        s.uniforms.tN = { value: this.tn };
        s.vertexShader = s.vertexShader
          .replace(
            "#include <common>",
            "#include <common>\nattribute vec4 w0,w1;varying vec4 vA,vB;varying vec3 vW;",
          )
          .replace(
            "#include <begin_vertex>",
            "#include <begin_vertex>\nvA=w0;vB=w1;vW=(modelMatrix*vec4(position,1.)).xyz;",
          );
        s.fragmentShader = s.fragmentShader
          .replace(
            "#include <common>",
            `#include <common>
        precision highp sampler2DArray;uniform sampler2DArray tC,tN;uniform float uWet,uTime;varying vec4 vA,vB;varying vec3 vW;
        float q1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float qn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(q1(i),q1(i+vec2(1,0)),f.x),mix(q1(i+vec2(0,1)),q1(i+1.),f.x),f.y);}
        vec3 gN;float gR;vec3 ground(vec2 p){float n=qn(p*.9)*.6+qn(p*3.1)*.4,m=qn(p*.17+4.);float w[6];w[0]=vA.x;w[1]=vA.y;w[2]=vA.z;w[3]=vA.w;w[4]=vB.x;w[5]=vB.y;float t=0.;for(int i=0;i<6;i++){w[i]=pow(max(w[i],0.),1.6)*(.55+.9*(.5+.5*sin(6.2832*(n*.9+float(i)*.37))));t+=w[i];}
          vec2 a=p/2.4,b=mat2(.8,.6,-.6,.8)*p/3.3+.37;vec2 ax=dFdx(a),ay=dFdy(a),bx=dFdx(b),by=dFdy(b);float k=smoothstep(.4,.6,m);vec3 c=vec3(0.),nn=vec3(0.);
          for(int i=0;i<6;i++){float g=w[i]/max(t,1e-4);if(g>.03){float l=float(i);if(k<.98){c+=g*(1.-k)*textureGrad(tC,vec3(a,l),ax,ay).rgb;nn+=g*(1.-k)*(textureGrad(tN,vec3(a,l),ax,ay).xyz*2.-1.);}if(k>.02){c+=g*k*textureGrad(tC,vec3(b,l),bx,by).rgb;vec3 q=textureGrad(tN,vec3(b,l),bx,by).xyz*2.-1.;q.xy=q.xy*mat2(.8,.6,-.6,.8);nn+=g*k*q;}}}
          gN=normalize(nn+vec3(0.,0.,.02));return c*(.72+.6*qn(p*.045+9.));}`,
          )
          .replace(
            "#include <map_fragment>",
            `vec3 gc=ground(vW.xz);float dF=length(vW-cameraPosition);gc*=mix(vec3(1.),vec3(.60,.72,.46),vB.x);gc=mix(gc,gc*vec3(.70,.80,.62)+vec3(.012,.022,.004),(vB.x*.6+vA.y*.45+vA.x*.25)*smoothstep(22.,75.,dF));gc*=mix(1.,.62+.85*qn(vW.xz*.083+2.)*(.5+qn(vW.xz*.31)),vB.x*smoothstep(12.,60.,dF)*.8);float wet=clamp(vB.z+uWet*.55*(.5+qn(vW.xz*.35)),0.,1.);float pud=uWet*smoothstep(.62,.72,qn(vW.xz*.21+3.))*smoothstep(.9,.98,normalize(vNormal*mat3(viewMatrix)).y);wet=max(wet,pud);gc=mix(vec3(dot(gc,vec3(.3,.59,.11))),gc,.74)*vec3(.96,1.,.94);diffuseColor.rgb=gc*1.28*mix(1.,.5,wet)*vB.w;gR=mix(.96,mix(.42,.08,pud),wet);gN=mix(gN,vec3(0.,0.,1.),pud*.9);`,
          )
          .replace("#include <roughnessmap_fragment>", "float roughnessFactor=gR;")
          .replace(
            "#include <normal_fragment_maps>",
            `{vec3 wn=normalize(normal*mat3(viewMatrix));float f=mix(1.25,.25,smoothstep(6.,60.,dF));vec3 T1=normalize(cross(vec3(0.,0.,-1.),wn)),B1=cross(wn,T1);wn=normalize(wn*gN.z+(T1*gN.x-B1*-gN.y)*f);normal=normalize(mat3(viewMatrix)*wn);}`,
          );
      },
    );
    return m;
  }
  /** Ground blend at a point: litter, moss, mud, sand, prairie, ash, wet, shade. */
  blend(x, z, y, sl, o, i) {
    const f = this.K(0, x, z),
      p = this.K(1, x, z),
      sw = this.K(2, x, z),
      b = this.K(3, x, z),
      sa = this.K(4, x, z);
    const n = noise(x * 0.05 + 2, z * 0.05),
      n2 = noise(x * 0.21, z * 0.21 + 8);
    let lit = 0.55 * f + 0.5 * ss(0.42, 0.7, n),
      mos = 0.45 + 0.5 * ss(0.5, 0.25, n) * (1 - b) + sw * 0.4,
      mud = ss(1.4, 0.3, y) * (0.7 + sw) + ss(0.72, 0.85, n2) * 0.6 + ss(0.45, 0.9, sl) * 1.4,
      sand = sa * 1.6 * ss(4.5, 1.5, y),
      pr = p * 2.2,
      ash = b * 2.6;
    lit *= 1 - p * 0.8;
    mos *= 1 - p * 0.6;
    lit *= 1 - b * 0.8;
    mos *= 1 - b * 0.95;
    mud *= 1 - sand * 0.45;
    lit *= 1 - sa * 0.85;
    mos *= 1 - sa * 0.9;
    const tr = 1 - this.trail(x, z);
    if (tr > 0 && y > 0.4) {
      mud += tr * 1.3;
      lit *= 1 - tr * 0.7;
      mos *= 1 - tr * 0.85;
      pr *= 1 - tr * 0.75;
    }
    if (y < 0.12) {
      mud += 1;
      mos *= 0.2;
      lit *= 0.2;
    }
    const t = lit + mos + mud + sand + pr + ash + 1e-4;
    o[i] = lit / t;
    o[i + 1] = mos / t;
    o[i + 2] = mud / t;
    o[i + 3] = sand / t;
    return [
      pr / t,
      ash / t,
      clamp(ss(0.75, 0.02, y) + sw * 0.3 * ss(2, 0.5, y), 0, 1),
      1 - 0.34 * f * ss(0.3, 0.8, noise(x * 0.13 + 5, z * 0.13) * 0.6 + f * 0.5),
    ];
  }
  build(t) {
    const N = 32,
      s = t.s / N,
      g = new T.BufferGeometry(),
      R = N + 3,
      hs = new Float32Array(R * R);
    for (let j = 0; j < R; j++)
      for (let i = 0; i < R; i++) hs[j * R + i] = this.H(t.x + (i - 1) * s, t.z + (j - 1) * s);
    const V = (N + 1) * (N + 1),
      S = 4 * (N + 1),
      P = new Float32Array((V + S) * 3),
      Q = new Float32Array((V + S) * 3),
      A = new Float32Array((V + S) * 4),
      B = new Float32Array((V + S) * 4);
    let lo = 1e9,
      hi = -1e9;
    for (let j = 0; j <= N; j++)
      for (let i = 0; i <= N; i++) {
        const k = j * (N + 1) + i,
          o = (j + 1) * R + i + 1,
          y = hs[o],
          dx = (hs[o - 1] - hs[o + 1]) / (2 * s),
          dz = (hs[o - R] - hs[o + R]) / (2 * s),
          l = Math.hypot(dx, 1, dz);
        P[k * 3] = i * s;
        P[k * 3 + 1] = y;
        P[k * 3 + 2] = j * s;
        Q[k * 3] = dx / l;
        Q[k * 3 + 1] = 1 / l;
        Q[k * 3 + 2] = dz / l;
        lo = Math.min(lo, y);
        hi = Math.max(hi, y);
        B.set(this.blend(t.x + i * s, t.z + j * s, y, Math.hypot(dx, dz), A, k * 4), k * 4);
      }
    const I = [];
    for (let j = 0; j < N; j++)
      for (let i = 0; i < N; i++) {
        const a = j * (N + 1) + i;
        I.push(a, a + N + 1, a + 1, a + 1, a + N + 1, a + N + 2);
      }
    let q = V;
    const sk = s * 1.6 + 0.25;
    for (let e = 0; e < 4; e++) {
      const st = q;
      for (let i = 0; i <= N; i++) {
        const k = e == 0 ? i : e == 1 ? N * (N + 1) + i : e == 2 ? i * (N + 1) : i * (N + 1) + N;
        P[q * 3] = P[k * 3];
        P[q * 3 + 1] = P[k * 3 + 1] - sk;
        P[q * 3 + 2] = P[k * 3 + 2];
        for (let c = 0; c < 3; c++) Q[q * 3 + c] = Q[k * 3 + c];
        for (let c = 0; c < 4; c++) {
          A[q * 4 + c] = A[k * 4 + c];
          B[q * 4 + c] = B[k * 4 + c];
        }
        if (i < N) {
          const n = e < 2 ? 1 : N + 1,
            f = e == 0 || e == 3;
          f ? I.push(k, k + n, q, q, k + n, q + 1) : I.push(k, q, k + n, k + n, q, q + 1);
        }
        q++;
      }
    }
    g.setAttribute("position", new T.BufferAttribute(P, 3));
    g.setAttribute("normal", new T.BufferAttribute(Q, 3));
    g.setAttribute("w0", new T.BufferAttribute(A, 4));
    g.setAttribute("w1", new T.BufferAttribute(B, 4));
    g.setIndex(I);
    g.boundingSphere = new T.Sphere(
      new T.Vector3(t.s / 2, (lo + hi) / 2, t.s / 2),
      Math.hypot(t.s * 0.71, (hi - lo) / 2 + sk),
    );
    const m = new T.Mesh(g, this.mat);
    m.position.set(t.x, 0, t.z);
    m.receiveShadow = true;
    m.matrixAutoUpdate = false;
    m.updateMatrix();
    return m;
  }
  /** Picks tiles around p; fine sets how small they get. */
  update(p, min, budget = 2) {
    const want = [],
      vis = (x) => x,
      far = G.uFar.value,
      go = (x, z, s) => {
        const cx = Math.max(x - p.x, 0, p.x - x - s),
          cz = Math.max(z - p.z, 0, p.z - z - s),
          d = Math.hypot(cx, cz);
        if (d > far * 1.05) return;
        if (s > min && d < s * 0.95) {
          const h = s / 2;
          go(x, z, h);
          go(x + h, z, h);
          go(x, z + h, h);
          go(x + h, z + h, h);
        } else want.push([x, z, s, d]);
      };
    for (let x = -4096; x < 4096; x += 1024) for (let z = -3072; z < 3072; z += 1024) go(x, z, 1024);
    want.sort((a, b) => a[3] - b[3]);
    const keep = new Set();
    let ready = true;
    for (const [x, z, s] of want) {
      const k = x + "," + z + "," + s;
      keep.add(k);
      if (!this.tiles.has(k)) {
        if (budget > 0) {
          budget--;
          const m = this.build({ x, z, s });
          m.visible = false;
          this.tiles.set(k, m);
          this.group.add(m);
        } else ready = false;
      }
    }
    if (ready)
      for (const [k, m] of this.tiles)
        if (!keep.has(k)) {
          this.group.remove(m);
          m.geometry.dispose();
          this.tiles.delete(k);
        } else m.visible = true;
    return ready;
  }
  makeWater() {
    const m = this.m,
      D = new Uint16Array(m.nx * m.nz);
    for (let i = 0; i < D.length; i++) D[i] = T.DataUtils.toHalfFloat(this.h[i] / 50);
    const ht = new T.DataTexture(D, m.nx, m.nz, T.RedFormat, T.HalfFloatType);
    ht.minFilter = ht.magFilter = T.LinearFilter;
    ht.needsUpdate = true;
    this.ht = ht;
    const mat = new T.ShaderMaterial({
      transparent: true,
      fog: false,
      uniforms: {
        ...G,
        hT: { value: ht },
        hO: { value: new T.Vector4(m.x0, m.z0, m.step * m.nx, m.step * m.nz) },
      },
      vertexShader:
        "varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}",
      fragmentShader: `varying vec3 w;uniform sampler2D hT;uniform vec4 hO;uniform float uTime,uFocusY,uWind;uniform vec3 uSunCol,uAmbS;${FOG_PARS}${SKYCOL}
      vec2 g(vec2 p){float e=.08;float a=n1(p);return vec2(n1(p+vec2(e,0.))-a,n1(p+vec2(0.,e))-a)/e;}
      void main(){float h=texture2D(hT,(w.xz-hO.xy)/hO.zw+.5/vec2(${m.nx}.,${m.nz}.)).r;float dep=max(-h,0.);vec3 V=w-cameraPosition;float L=length(V);vec3 d=V/L;float fl=smoothstep(2300.,1700.,w.x);
        float k=1./(1.+L*.035);vec2 p=w.xz;vec2 n=g(p*.55+vec2(uTime*.35*fl,uTime*.12))*.5+g(p*1.7+vec2(uTime*.7*fl,-uTime*.3))*.35*k+g(p*.13-uTime*.09)*.45;n*=(.05+.1*uStorm+.03*uWind)*(.35+.65*k);
        if(uStorm>.05){vec2 c=floor(p*2.2),f=fract(p*2.2)-.5;float ph=fract(uTime*1.3+h1(c));float r=length(f+(h1(c+3.)-.5)*.4);n+=normalize(f+1e-3)*sin((r-ph*.5)*60.)*smoothstep(.08,0.,abs(r-ph*.5))*(1.-ph)*.25*uStorm*k;}
        vec3 N=normalize(vec3(-n.x,1.,-n.y));vec3 R=reflect(d,N);R.y=abs(R.y);float F=.03+.97*pow(1.-max(dot(-d,N),0.),5.);
        vec3 sky=skyCol(R,uSunDir,uSunCol,uFogCol,uFogSun,uTime,0.);float tr=smoothstep(.34,.04,R.y+(n1(R.xz*9.)-.5)*.16);vec3 wood=mix(uFogCol*.55,uFogCol*.9,smoothstep(20.,160.,L))*vec3(.62,.72,.5);sky=mix(sky,wood,tr*.72*smoothstep(2500.,1900.,w.x));
        vec3 deep=(uAmbS*.045+uSunCol*.012)*vec3(1.05,1.,.62);vec3 c=mix(deep,sky,F);float sp=pow(max(dot(R,uSunDir),0.),420.);c+=uSunCol*sp*2.2*(1.-uStorm);
        float a=mix(smoothstep(.0,.5,dep),1.,F);a=max(a*smoothstep(-.02,.06,dep),0.);float foam=smoothstep(.12,.0,abs(dep-.09-.05*sin(uTime*.9+p.x*.2+n1(p*.7)*5.)))*n1(p*6.+uTime*.3)*smoothstep(1500.,2200.,w.x);c+=foam*(uAmbS*.5+uSunCol*.15);
        gl_FragColor=vec4(mist(c,w),a);}`,
    });
    this.water = new T.Mesh(new T.PlaneGeometry(9000, 8000, 1, 1).rotateX(-Math.PI / 2), mat);
    this.water.renderOrder = 2;
    this.water.frustumCulled = false;
  }
}
