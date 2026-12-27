// Small effects: scent trails, footprints, dust and rain.
import * as T from "../lib/three.module.min.js";
import { G, prep } from "./engine.js";
import { clamp, lerp, noise, ss } from "./util.js";
export class Scent {
  // ribbons of scent that lie on the air and lead somewhere
  constructor(land) {
    this.land = land;
    this.group = new T.Group();
    this.list = [];
    this.a = 0;
    for (let i = 0; i < 4; i++) {
      const N = 72,
        g = new T.BufferGeometry();
      g.setAttribute("position", new T.BufferAttribute(new Float32Array(N * 2 * 3), 3));
      const uv = new Float32Array(N * 4);
      for (let k = 0; k < N; k++) {
        uv[k * 4] = k / (N - 1);
        uv[k * 4 + 1] = 0;
        uv[k * 4 + 2] = k / (N - 1);
        uv[k * 4 + 3] = 1;
      }
      g.setAttribute("uv", new T.BufferAttribute(uv, 2));
      const I = [];
      for (let k = 0; k < N - 1; k++) I.push(k * 2, k * 2 + 1, k * 2 + 2, k * 2 + 2, k * 2 + 1, k * 2 + 3);
      g.setIndex(I);
      const m = new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: T.DoubleSide,
        fog: false,
        blending: T.AdditiveBlending,
        uniforms: { t: G.uTime, c: { value: new T.Color("#8fe3dc") }, a: { value: 0 }, len: { value: 10 } },
        vertexShader:
          "varying vec2 u;varying float d;void main(){u=uv;vec4 p=modelViewMatrix*vec4(position,1.);d=-p.z;gl_Position=projectionMatrix*p;}",
        fragmentShader: `varying vec2 u;varying float d;uniform float t,a,len;uniform vec3 c;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
        void main(){float x=u.x*len;float w=n(vec2(x*.55+t*1.1,u.y*3.+t*.2))*.6+n(vec2(x*1.7+t*2.2,u.y*6.))*.4;float e=smoothstep(0.,.5,u.y)*smoothstep(1.,.5,u.y);float k=pow(e,1.4)*smoothstep(.28,.8,w)*smoothstep(0.,.05,u.x)*smoothstep(1.,.9,u.x);gl_FragColor=vec4(c*k*a*1.1*smoothstep(.2,1.2,d),1.);}`,
      });
      const q = new T.Mesh(g, m);
      q.frustumCulled = false;
      q.renderOrder = 5;
      q.visible = false;
      this.group.add(q);
      this.list.push(q);
    }
  }
  /** targets: [{x,z,c}] */
  update(dt, p, targets, on) {
    this.a = clamp(this.a + (on ? dt * 2.2 : -dt * 1.1), 0, 1);
    this.list.forEach((q, i) => {
      const t = targets[i];
      q.visible = !!t && this.a > 0;
      if (!q.visible) return;
      q.material.uniforms.a.value = this.a * (t.w ?? 1);
      q.material.uniforms.c.value.set(t.c);
      const dx = t.x - p.x,
        dz = t.z - p.z,
        D = Math.hypot(dx, dz) || 1,
        L = Math.min(D, 45 + p.len * 14);
      const N = 72,
        A = q.geometry.attributes.position.array,
        h = p.hip * 0.55 + 0.12,
        wd = (0.09 + p.len * 0.055) * (t.w ?? 1);
      q.material.uniforms.len.value = L / (p.len * 0.45 + 0.4);
      const ux = dx / D,
        uz = dz / D;
      let px = p.x,
        pz = p.z;
      for (let k = 0; k < N; k++) {
        const s = (k / (N - 1)) * L,
          b = Math.sin(Math.PI * Math.min(1, (k / (N - 1)) * 1.0)) * Math.min(L * 0.1, 6),
          o = (noise((s * 0.06) / Math.max(0.3, p.len * 0.12) + i * 9, 3.1 + i) - 0.5) * 2 * b;
        const x = p.x + ux * s - uz * o,
          z = p.z + uz * s + ux * o,
          y =
            Math.max(0, this.land.H(x, z)) +
            h * (0.8 + 0.5 * noise((s * 0.5) / p.len + i * 5, G.uTime.value * 0.3));
        A[k * 6] = x;
        A[k * 6 + 1] = y - wd;
        A[k * 6 + 2] = z;
        A[k * 6 + 3] = x;
        A[k * 6 + 4] = y + wd;
        A[k * 6 + 5] = z;
      }
      q.geometry.attributes.position.needsUpdate = true;
    });
  }
}
const canvasTex = (s, f) => {
  const c = document.createElement("canvas");
  c.width = c.height = s;
  f(c.getContext("2d"), s);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  return t;
};
export class Tracks {
  // three-toed prints in soft ground
  constructor(land) {
    this.land = land;
    this.n = 160;
    const tx = canvasTex(128, (x, s) => {
      x.filter = "blur(3px)";
      x.fillStyle = "rgba(20,14,8,.75)";
      for (const [a, l] of [
        [-0.55, 42],
        [0, 54],
        [0.55, 42],
      ]) {
        x.save();
        x.translate(64, 84);
        x.rotate(a);
        x.beginPath();
        x.ellipse(0, -l * 0.55, 8, l * 0.55, 0, 0, 7);
        x.fill();
        x.beginPath();
        x.moveTo(-6, -l);
        x.lineTo(0, -l - 15);
        x.lineTo(6, -l);
        x.fill();
        x.restore();
      }
      x.beginPath();
      x.ellipse(64, 88, 15, 17, 0, 0, 7);
      x.fill();
    });
    const m = prep(
      new T.MeshStandardMaterial({
        map: tx,
        transparent: true,
        depthWrite: false,
        roughness: 0.75,
        polygonOffset: true,
        polygonOffsetFactor: -4,
        polygonOffsetUnits: -4,
      }),
      "track",
    );
    this.mesh = new T.InstancedMesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), m, this.n);
    this.mesh.frustumCulled = false;
    this.mesh.receiveShadow = true;
    const z = new T.Matrix4().makeScale(0, 0, 0);
    for (let i = 0; i < this.n; i++) this.mesh.setMatrixAt(i, z);
    this.i = 0;
    this.mesh.renderOrder = 1;
  }
  add(x, z, yaw, size) {
    const L = this.land,
      y = L.H(x, z);
    if (y < 0.02) return;
    const e = size * 0.5,
      nx = (L.H(x - e, z) - L.H(x + e, z)) / (2 * e),
      nz = (L.H(x, z - e) - L.H(x, z + e)) / (2 * e);
    const N = new T.Vector3(nx, 1, nz).normalize(),
      q = new T.Quaternion()
        .setFromUnitVectors(new T.Vector3(0, 1, 0), N)
        .multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), yaw - Math.PI / 2));
    this.mesh.setMatrixAt(
      this.i,
      new T.Matrix4().compose(new T.Vector3(x, y + 0.012 + size * 0.012, z), q, new T.Vector3(size, 1, size)),
    );
    this.i = (this.i + 1) % this.n;
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
export class Puffs {
  // dust, spray, flesh
  constructor() {
    this.n = 140;
    this.p = [];
    for (let i = 0; i < this.n; i++) this.p.push({ l: 0 });
    const g = new T.InstancedBufferGeometry(),
      b = new T.PlaneGeometry(1, 1);
    g.index = b.index;
    g.attributes.position = b.attributes.position;
    g.attributes.uv = b.attributes.uv;
    this.A = new T.InstancedBufferAttribute(new Float32Array(this.n * 4), 4);
    this.C = new T.InstancedBufferAttribute(new Float32Array(this.n * 4), 4);
    g.setAttribute("iA", this.A);
    g.setAttribute("iC", this.C);
    const m = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      fog: false,
      uniforms: { s: G.uSunCol, k: G.uAmbS },
      vertexShader:
        "attribute vec4 iA,iC;varying vec2 u;varying vec4 c;void main(){u=uv*2.-1.;c=iC;vec4 p=viewMatrix*vec4(iA.xyz,1.);p.xy+=position.xy*iA.w;gl_Position=projectionMatrix*p;}",
      fragmentShader:
        "varying vec2 u;varying vec4 c;uniform vec3 s,k;void main(){float d=dot(u,u);float a=c.a*smoothstep(1.,.1,d);if(a<.004)discard;gl_FragColor=vec4(c.rgb*(k*.55+s*.3),a);}",
    });
    this.mesh = new T.Mesh(g, m);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 4;
    this.i = 0;
  }
  emit(x, y, z, n, o) {
    for (let k = 0; k < n; k++) {
      const q = this.p[this.i];
      this.i = (this.i + 1) % this.n;
      const a = Math.random() * 6.28,
        s = (o.v || 1) * (0.4 + Math.random() * 0.8);
      Object.assign(q, {
        x,
        y,
        z,
        vx: Math.cos(a) * s,
        vy: (o.up || 0.5) * (0.5 + Math.random()),
        vz: Math.sin(a) * s,
        s: (o.s || 0.4) * (0.6 + Math.random() * 0.8),
        l: 1,
        d: 1 / (o.t || 1.2),
        g: o.g || 0,
        c: o.c,
        a: o.a || 0.3,
        e: o.e ?? 1.4,
      });
    }
  }
  update(dt) {
    const A = this.A.array,
      C = this.C.array;
    this.p.forEach((q, i) => {
      if (q.l > 0) {
        q.l -= dt * q.d;
        q.x += q.vx * dt;
        q.y += q.vy * dt;
        q.z += q.vz * dt;
        q.vy -= q.g * dt;
        q.vx *= 1 - 1.8 * dt;
        q.vz *= 1 - 1.8 * dt;
        q.s *= 1 + q.e * dt * 0.6;
        A.set([q.x, q.y, q.z, q.s], i * 4);
        C.set([q.c[0], q.c[1], q.c[2], Math.max(0, q.l) * q.a], i * 4);
      } else C[i * 4 + 3] = A[i * 4 + 3] = 0;
    });
    this.A.needsUpdate = this.C.needsUpdate = true;
  }
}
/** Small markers that float over food you could reach. They keep the same size on screen. */
export class Marks {
  constructor() {
    const n = (this.n = 28),
      g = new T.InstancedBufferGeometry(),
      b = new T.PlaneGeometry(1, 1);
    g.index = b.index;
    g.attributes.position = b.attributes.position;
    this.A = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4);
    g.setAttribute("iA", this.A);
    this.m = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      depthTest: false,
      fog: false,
      uniforms: { asp: { value: 1.6 }, px: { value: 0.052 } },
      vertexShader:
        "attribute vec4 iA;uniform float asp,px;varying vec2 u;varying float a;void main(){u=position.xy*2.;a=iA.w;vec4 p=projectionMatrix*viewMatrix*vec4(iA.xyz,1.);p.xy+=position.xy*px*vec2(1./asp,1.)*p.w;gl_Position=a>.01?p:vec4(0.,0.,-9.,1.);}",
      fragmentShader:
        "varying vec2 u;varying float a;void main(){float d=max(abs(u.x)*.88-u.y*.48-.24,u.y-.42);float f=smoothstep(.04,-.04,d),o=smoothstep(.26,.05,d);if(o<.01)discard;gl_FragColor=vec4(mix(vec3(.012,.016,.012),vec3(.95,.36,.045),f),a*mix(o*.6,1.,f));}",
    });
    this.mesh = new T.Mesh(g, this.m);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 7;
  }
  /** list: [x,y,z,alpha] */
  set(l, cam) {
    const A = this.A.array;
    A.fill(0);
    l.slice(0, this.n).forEach((q, i) => A.set(q, i * 4));
    this.A.needsUpdate = true;
    this.m.uniforms.asp.value = cam.aspect;
    this.mesh.visible = l.length > 0;
  }
}
export class Rain {
  constructor() {
    const n = 1400,
      P = new Float32Array(n * 6),
      S = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) {
      const x = Math.random(),
        y = Math.random(),
        z = Math.random();
      P.set([x, y, z, x, y, z], i * 6);
      S[i * 2] = 0;
      S[i * 2 + 1] = 1;
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.BufferAttribute(P, 3));
    g.setAttribute("e", new T.BufferAttribute(S, 1));
    this.m = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      fog: false,
      uniforms: { t: G.uTime, a: { value: 0 }, k: G.uAmbS },
      vertexShader:
        "attribute float e;uniform float t;varying float v;void main(){vec3 B=vec3(22.,14.,22.),p=position*B;p.y-=t*13.;p.x+=t*2.2;p=mod(p-cameraPosition,B)-B*.5+cameraPosition;p+=e*vec3(-.07,.42,0.);vec4 q=viewMatrix*vec4(p,1.);v=smoothstep(.4,2.,-q.z)*(1.-.6*e);gl_Position=projectionMatrix*q;}",
      fragmentShader:
        "uniform float a;uniform vec3 k;varying float v;void main(){gl_FragColor=vec4(k*.9+.05,a*v*.32);}",
    });
    this.mesh = new T.LineSegments(g, this.m);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 6;
  }
  update(s) {
    this.m.uniforms.a.value = ss(0.35, 0.8, s);
    this.mesh.visible = s > 0.36;
  }
}
