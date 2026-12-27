// Trees, ferns and ground plants, placed by rule so the forest is always the same.
import * as T from "../lib/three.module.min.js";
import { G, prep, FOG_PARS } from "./engine.js";
import { bin, tex, json } from "./assets.js";
import { hash, rng, noise, fbm, ss, clamp, lerp, pick } from "./util.js";
const SP = ["b1", "b2", "b3", "c1", "c2", "p1", "sh", "sn"],
  NEAR = ["b1", "b2", "b3", "c1", "c2", "p1", "sh", "sn"],
  TC = 48,
  FC = 10;
// ground plants: 0,1 ferns, 2 cycad, 3 leafy herb, 4 horsetail, 5 rock, 6 flowering bush, 7 reeds, 8 floating leaves, 9 creeper, 10 twigs and fallen leaves
const KN = ["fern0", "fern1", "cycad", "herb", "horse", "rock", "blos", "reed", "pads", "creep", "twig"],
  TALL = [1.05, 1.05, 1.1, 0.9, 1.2, 0, 1, 1.1, 0, 0, 0],
  WIDE = [1.15, 1.15, 1.4, 0.55, 0.4, 0, 0.6, 0.5, 0, 0, 0],
  FAR = [1, 1, 1, 0.95, 0.8, 1, 1, 1, 1, 0.62, 0.5];
const DITH = `float dz(){return fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));}`;
export class Flora {
  constructor(land) {
    this.land = land;
    this.group = new T.Group();
    this.cells = new Map();
    this.fc = new Map();
    this.last = new T.Vector3(1e9, 0, 0);
    this.lastF = new T.Vector3(1e9, 0, 0);
    this.q = 1;
  }
  async load() {
    const names = [];
    for (const s of NEAR) {
      names.push(s + "_bark");
      if (s != "sn") names.push(s + "_leaf");
    }
    const small = [
      "fern0",
      "fern1",
      "fern_lo",
      "cycad",
      "horse",
      "rock",
      "herb",
      "blos",
      "reed",
      "pads",
      "creep",
      "twig",
    ];
    const [bins, sm, lc, ln, tc, tn, bc, bn, rc, rn, spec] = await Promise.all([
      Promise.all(names.map(bin)),
      Promise.all(small.map(bin)),
      tex("foliage_c.webp"),
      tex("foliage_n.webp", false),
      tex("trees_c.webp"),
      tex("trees_n.webp", false),
      tex("bark_c.webp", true, { wrap: T.MirroredRepeatWrapping }),
      tex("bark_n.webp", false, { wrap: T.MirroredRepeatWrapping }),
      tex("rock_c.webp"),
      tex("rock_n.webp", false),
      json("trees.json"),
    ]);
    this.spec = spec;
    const R = [],
      leaf = this.leafMat(lc, 0),
      fern = this.leafMat(lc, 1),
      bark = this.barkMat(bc, bn);
    this.leafM = leaf;
    this.near = {};
    this.leafTex = lc;
    names.forEach((n, i) => {
      const [s, k] = n.split("_"),
        m = new T.InstancedMesh(bins[i].g, k == "leaf" ? leaf : bark, s == "sh" ? 420 : 170);
      m.count = 0;
      m.castShadow = true;
      m.receiveShadow = true;
      m.frustumCulled = false;
      m.instanceColor = new T.InstancedBufferAttribute(new Float32Array(m.instanceMatrix.count * 3), 3);
      (this.near[s] ??= []).push(m);
      this.group.add(m);
    });
    this.small = {};
    const cap = {
      fern0: 2400,
      fern1: 2400,
      fern_lo: 8000,
      cycad: 200,
      horse: 1500,
      rock: 700,
      herb: 3600,
      blos: 900,
      reed: 2600,
      pads: 700,
      creep: 3600,
      twig: 1100,
    };
    small.forEach((n, i) => {
      const mat =
          n == "rock"
            ? prep(new T.MeshStandardMaterial({ map: rc, normalMap: rn, roughness: 0.9 }), "rock")
            : fern,
        m = new T.InstancedMesh(sm[i].g, mat, cap[n]);
      m.count = 0;
      m.receiveShadow = true;
      m.castShadow = ["fern0", "fern1", "cycad", "rock", "blos", "herb"].includes(n);
      m.frustumCulled = false;
      m.instanceColor = new T.InstancedBufferAttribute(new Float32Array(cap[n] * 3), 3);
      this.small[n] = m;
      this.group.add(m);
    });
    this.makeFar(tc, tn);
    this.rockM = this.small.rock.material;
  }
  leafMat(map, fern) {
    const m = new T.MeshLambertMaterial({
      map,
      vertexColors: true,
      side: T.DoubleSide,
      alphaTest: fern ? 0.42 : 0.4,
      alphaToCoverage: true,
    });
    m.shadowSide = T.DoubleSide;
    return prep(m, "leaf" + fern, (s) => {
      s.uniforms.uNr = this.uNr ??= { value: 40 };
      s.vertexShader = s.vertexShader
        .replace(
          "#include <common>",
          `#include <common>\nuniform float uTime,uWind;uniform vec4 uPush;varying vec3 vW;varying float vH,vLi;`,
        )
        .replace(
          "#include <begin_vertex>",
          `vec3 transformed=position;vec4 iw=modelMatrix*instanceMatrix*vec4(position,1.);vec3 o=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz;float hh=iw.y-o.y;vH=hh;vLi=distance(o,cameraPosition);float ph=dot(o.xz,vec2(.13,.17))+hh*.3;
        float gu=pow(.5+.5*sin(dot(o.xz,vec2(.052,.031))-uTime*.75+sin(o.z*.021+uTime*.13)*2.2),4.);
        ${
          fern
            ? `float bend=clamp(length(position.xz)*.9+hh*.2,0.,1.5);vec3 dw=vec3(sin(uTime*1.7+ph),0.,cos(uTime*1.3+ph*1.3))*uWind*.05*bend*(1.+1.5*gu)+vec3(.13,-.03,.08)*gu*uWind*bend+vec3(sin(uTime*7.+ph*9.),0.,cos(uTime*6.3+ph*7.))*.014*gu*bend;vec2 pd=o.xz-uPush.xy;float pl=length(iw.xz-uPush.xy);float pk=smoothstep(uPush.z,uPush.z*.25,pl)*step(abs(o.y-uPush.w),uPush.z*2.+1.);dw.xz+=normalize(iw.xz-uPush.xy+1e-3)*pk*uPush.z*.32*bend;dw.y-=pk*hh*.55;`
            : `float k=hh*.004*uWind;vec3 dw=vec3(sin(uTime*.9+o.x*.05),0.,cos(uTime*.7+o.z*.05))*k*2.+vec3(.8,0.,.5)*k*3.2*gu;dw+=vec3(sin(uTime*2.6+iw.x*.9+iw.y),cos(uTime*3.1+iw.z*.8),sin(uTime*2.2+iw.y*1.1))*.035*uWind*(1.+1.6*gu);`
        }
        iw.xyz+=dw;vW=iw.xyz;transformed=(inverse(instanceMatrix)*vec4(iw.xyz,1.)).xyz;`,
        );
      s.fragmentShader = s.fragmentShader
        .replace(
          "#include <common>",
          `#include <common>\nuniform vec3 uSunCol;uniform vec4 uFocus;uniform float uNr,uWet;varying vec3 vW;varying float vH,vLi;${DITH}`,
        )
        .replace(
          "#include <alphatest_fragment>",
          `{float L=distance(vW,cameraPosition);${fern ? "" : "if(dz()<smoothstep(uNr-2.5,uNr,vLi))discard;"}
          vec3 a=uFocus.xyz-cameraPosition,b=vW-cameraPosition;float t=dot(a,b)/dot(a,a);float r=length(b-a*t);if(t>0.&&t<.96&&dz()>smoothstep(uFocus.w*.78,uFocus.w,r))discard;if(L<.35)discard;}
          {float A=diffuseColor.a;diffuseColor.a=(A-alphaTest)/max(fwidth(A),1e-3)+.5;if(diffuseColor.a<.3)discard;diffuseColor.a=min(diffuseColor.a,1.);}`,
        )
        .replace(
          "#include <normal_fragment_begin>",
          "vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;",
        )
        .replace(
          "#include <lights_fragment_end>",
          `#include <lights_fragment_end>
          {vec3 V=normalize(cameraPosition-vW);float b=pow(max(dot(-V,uSunDir),0.),2.5);float sh=1.;
          #if defined(USE_SHADOWMAP)&&NUM_DIR_LIGHT_SHADOWS>0
          sh=getShadow(directionalShadowMap[0],directionalLightShadows[0].shadowMapSize,directionalLightShadows[0].shadowIntensity,directionalLightShadows[0].shadowBias,directionalLightShadows[0].shadowRadius,vDirectionalShadowCoord[0]);
          #endif
          reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(1.35,1.25,.45)*uSunCol*(.05+.42*b)*sh;}`,
        )
        .replace(
          "#include <color_fragment>",
          `#include <color_fragment>\ndiffuseColor.rgb*=1.6*${fern ? "mix(.42,1.08,smoothstep(0.,.55,vH))" : "1."}*mix(1.,.78,uWet);`,
        );
    });
  }
  barkMat(map, normalMap) {
    return prep(
      new T.MeshStandardMaterial({ map, normalMap, normalScale: new T.Vector2(1.3, 1.3), roughness: 0.92 }),
      "bark",
      (s) => {
        s.uniforms.uNr = this.uNr ??= { value: 40 };
        s.vertexShader = s.vertexShader
          .replace("#include <common>", "#include <common>\nvarying vec3 vW;varying float vH,vLi;")
          .replace(
            "#include <begin_vertex>",
            "#include <begin_vertex>\nvW=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;vH=position.y;vLi=distance((modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz,cameraPosition);",
          )
          .replace(
            "#include <uv_vertex>",
            "#include <uv_vertex>\nvMapUv=vec2(uv.x*4.,uv.y*30.);vNormalMapUv=vMapUv;",
          );
        s.fragmentShader = s.fragmentShader
          .replace(
            "#include <common>",
            `#include <common>\nuniform vec4 uFocus;uniform float uNr;varying vec3 vW;varying float vH,vLi;${DITH}`,
          )
          .replace(
            "#include <map_fragment>",
            `{float L=distance(vW,cameraPosition);if(dz()<smoothstep(uNr-2.5,uNr,vLi))discard;vec3 a=uFocus.xyz-cameraPosition,b=vW-cameraPosition;float t=dot(a,b)/dot(a,a);float r=length(b-a*t);if(t>0.&&t<.9&&dz()>smoothstep(uFocus.w*.78,uFocus.w,r))discard;}
        #include <map_fragment>\ndiffuseColor.rgb*=1.35;{float m=smoothstep(.45,.75,fract(sin(dot(floor(vW*3.),vec3(12.9,78.2,37.7)))*43758.5)*.3+normalize(vNormal*mat3(viewMatrix)).z*.4+.35)*smoothstep(4.,.3,vH);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.05,.075,.02),m*.55);}`,
          );
      },
    );
  }
  makeFar(c, n) {
    const g = new T.InstancedBufferGeometry(),
      q = new T.PlaneGeometry(1, 1);
    g.index = q.index;
    g.setAttribute("position", q.attributes.position);
    g.setAttribute("uv", q.attributes.uv);
    const N = (this.farN = 15000);
    this.fA = new T.InstancedBufferAttribute(new Float32Array(N * 4), 4);
    this.fB = new T.InstancedBufferAttribute(new Float32Array(N * 4), 4);
    this.fA.setUsage(T.DynamicDrawUsage);
    this.fB.setUsage(T.DynamicDrawUsage);
    g.setAttribute("iA", this.fA);
    g.setAttribute("iB", this.fB);
    g.instanceCount = 0;
    const sz = SP.map((s) => new T.Vector3(this.spec[s].w, this.spec[s].h, this.spec[s].base)),
      fm = new T.ShaderMaterial({
        fog: false,
        side: T.DoubleSide,
        alphaToCoverage: true,
        uniforms: {
          ...G,
          tC: { value: c },
          tN: { value: n },
          sz: { value: sz },
          uNr: (this.uNr ??= { value: 40 }),
        },
        vertexShader: `attribute vec4 iA,iB;uniform vec3 sz[8];uniform float uNr;varying vec2 u0,u1;varying float vm,vL,vy;varying vec3 vW;varying float q0,q1;varying vec3 vt;
      void main(){int k=int(iB.y+.5);vec3 S=sz[k]*iA.w;vec3 o=iA.xyz;vec2 d=cameraPosition.xz-o.xz;float L=length(vec3(d.x,cameraPosition.y-o.y,d.y));d=normalize(d);vL=L;float a=atan(d.x,d.y);vec3 r=vec3(cos(a),0.,-sin(a));
        vec3 p=o+r*position.x*S.x+vec3(0.,(position.y+.5)*S.y+S.z,0.)+vec3(d.x,0.,d.y)*.2;vW=p;vy=position.y+.5;float f=mod((a-iB.x)/.78539816,8.);float f0=floor(f);vm=f-f0;float f1=mod(f0+1.,8.);
        u0=vec2((f0+uv.x)/8.,1.-(float(k)+1.-uv.y)/8.);u1=vec2((f1+uv.x)/8.,u0.y);q0=a+f0*.78539816;q1=a+f1*.78539816;vt=vec3(iB.zw,0.);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);if(L<uNr-9.)gl_Position=vec4(0.,0.,-9.,1.);}`,
        fragmentShader: `uniform sampler2D tC,tN;uniform float uNr,uFocusY,uWet;uniform vec3 uSunCol,uAmbS,uAmbG;uniform vec4 uFocus;varying vec2 u0,u1;varying float vm,vL,vy,q0,q1;varying vec3 vW,vt;${FOG_PARS}${DITH}
      void main(){float z=dz();if(z>smoothstep(uNr-2.5,uNr,vL)||vy>.974)discard;float vb=smoothstep(.3,.7,vm);vec4 c=mix(texture2D(tC,u0),texture2D(tC,u1),vb);bool b=vb>.5;float al=c.a;al=(al-.36)/max(fwidth(al),1e-3)+.5;if(al<.25)discard;vec3 m=texture2D(tN,b?u1:u0).xyz*2.-1.;float q=b?q1:q0;vec3 n=normalize(vec3(m.x*cos(q)+m.z*sin(q),m.y,-m.x*sin(q)+m.z*cos(q)));
        float green=smoothstep(.0,.05,c.g-c.r*.9);vec3 V=normalize(cameraPosition-vW);n=normalize(mix(n,normalize(vec3(V.x,.75,V.z)),green*.55));float up=n.y*.5+.5;float dl=max(dot(n,uSunDir),0.);float w=mix(dl,(dl+.4)/1.4,green*.7);float oc=mix(.42,1.,smoothstep(.0,.75,vy));
        vec3 a=c.rgb*1.3*vt.x*vec3(vt.y,1.,2.-vt.y)*mix(1.,.8,uWet);float bk=pow(max(dot(-V,uSunDir),0.),3.);vec3 L=mix(uAmbG,uAmbS,up)*.92*oc+uSunCol*(w*.3*oc*oc+green*bk*.22);gl_FragColor=vec4(mist(a*L,vW),clamp(al,0.,1.));}`,
      });
    this.far = new T.Mesh(g, fm);
    this.far.frustumCulled = false;
    this.group.add(this.far);
  }
  /** Trees of one cell: [x,y,z,scale,yaw,species,tint,hue,radius] */
  cell(i, j) {
    const k = i + "," + j;
    let c = this.cells.get(k);
    if (c) return c;
    c = [];
    const L = this.land,
      r = rng(hash(i * 7 + 1, j * 13 + 5)),
      n = 6,
      s = TC / n;
    for (let a = 0; a < n; a++)
      for (let b = 0; b < n; b++) {
        const x = (i + (a + 0.1 + 0.8 * r()) / n) * TC,
          z = (j + (b + 0.1 + 0.8 * r()) / n) * TC,
          u = r(),
          v = r(),
          w = r(),
          t = r();
        if (!L.inside(x, z)) continue;
        const p = L.K(0, x, z);
        const bu = L.K(3, x, z);
        let den = p * 0.92;
        if (den < 0.12 && bu < 0.1) {
          // open country: thickets, a few lone trees, bushes along the banks
          const y = L.H(x, z),
            sa = L.K(4, x, z);
          if (y < 0.9 || sa > 0.35 || (this.clear && this.clear(x, z)) || L.trail(x, z) < 0.6) continue;
          const th = ss(0.52, 0.66, fbm(x * 0.017 + 61, z * 0.017 + 23, 2)),
            bank = ss(3.4, 1.6, y) * 0.3;
          if (u < th * 0.34 + bank + 0.012)
            c.push([
              x,
              y - 0.12,
              z,
              0.55 + t * 0.75,
              (w * 37) % 6.28,
              6,
              0.8 + 0.35 * r(),
              0.95 + 0.12 * r(),
              0.12,
            ]);
          else if (u > 0.9945 - 0.006 * th) {
            const k = pick(w, [0, 2, 3, 1]);
            c.push([
              x,
              y - 0.12,
              z,
              0.62 + t * 0.4,
              (w * 37) % 6.28,
              k,
              0.82 + 0.3 * r(),
              0.95 + 0.1 * r(),
              k == 3 ? 0.4 : 0.35,
            ]);
          }
          continue;
        }
        const gl = fbm(x * 0.021 + 5, z * 0.021 + 11, 2);
        if (gl < 0.33) den *= 0.25;
        if (this.clear && this.clear(x, z)) continue;
        if (bu > 0.35) {
          if (u < 0.2) c.push([x, L.H(x, z) - 0.1, z, 0.7 + w * 0.55, t * 6.28, 7, 0.8, 1, 0.3]);
          continue;
        }
        if (u > den) continue;
        const y = L.H(x, z);
        if (y < 0.45) continue;
        const sw = L.K(2, x, z);
        let k2;
        if (y < 2.4 && v < 0.3) k2 = 5;
        else if (sw > 0.4) k2 = v < 0.72 ? 3 + (w > 0.5) : v < 0.9 ? 1 : 6;
        else if (v < 0.46) k2 = pick(w, [0, 1, 2]);
        else if (v < 0.76) k2 = 3 + (w > 0.5);
        else k2 = 6;
        const sc = k2 == 6 ? 0.75 + t * 0.9 : 0.72 + t * 0.62;
        c.push([
          x,
          y - 0.12,
          z,
          sc,
          (w * 37) % 6.28,
          k2,
          0.78 + 0.4 * r(),
          0.93 + 0.14 * r(),
          k2 == 6 ? 0.12 : k2 == 5 ? 0.2 : k2 > 2 ? 0.55 * sc : 0.48 * sc,
        ]);
      }
    this.cells.set(k, c);
    if (this.cells.size > 1400) {
      const it = this.cells.keys();
      for (let q = 0; q < 300; q++) this.cells.delete(it.next().value);
    }
    return c;
  }
  /** A long animal's neck and head reach far past its feet. Says how to shift and turn the body so that no trunk sticks through them, or null. */
  /** How firmly trunks hold a neck back, 0 to 1. Three trunks around a long animal could trap it for good, so when it gets nowhere for a second they let go until it is out. */
  grip(e, o, x, z, dt) {
    e.nt = o ? 0.5 : (e.nt || 0) - dt;
    if (e.jx == null || Math.hypot(x - e.jx, z - e.jz) > e.len * 0.22) {
      e.jx = x;
      e.jz = z;
      e.jam = 0;
    } else if (e.nt > 0 && e.v > 0.12) e.jam = (e.jam || 0) + dt;
    return clamp((1.2 - e.jam) / 0.3, 0, 1);
  }
  nose(x, z, yaw, len, rad) {
    const f = len * 0.37,
      h = len * 0.032 + 0.08,
      cx = Math.cos(yaw),
      cz = -Math.sin(yaw),
      sx = -Math.sin(yaw),
      sz = -Math.cos(yaw);
    let o = null;
    this.eachTree(x + cx * f * 0.5, z + cz * f * 0.5, f * 0.5 + 3 + h, (t) => {
      if (t[5] == 6) return;
      const u = clamp((t[0] - x) * cx + (t[2] - z) * cz, 0, f);
      if (u < rad * 0.3) return;
      const px = x + cx * u - t[0],
        pz = z + cz * u - t[2],
        e = Math.hypot(px, pz),
        q = t[8] + lerp(rad, h, u / f);
      if (e >= q) return;
      const p = q - e,
        nx = e > 0.02 ? px / e : sx,
        nz = e > 0.02 ? pz / e : sz,
        fw = nx * cx + nz * cz;
      let s = nx * sx + nz * sz;
      if (Math.abs(s) < 0.25) s = s < 0 ? -0.25 : 0.25;
      const k = (u / f) * 0.7;
      o ??= { x: 0, z: 0, a: 0, hd: 0, t };
      o.x += cx * fw * p + sx * s * p * (1 - k);
      o.z += cz * fw * p + sz * s * p * (1 - k);
      o.a += (s * p * k) / Math.max(u, f * 0.35);
      o.hd = Math.max(o.hd, -fw);
    });
    return o;
  }
  eachTree(x, z, R, f) {
    for (let i = Math.floor((x - R) / TC); i <= Math.floor((x + R) / TC); i++)
      for (let j = Math.floor((z - R) / TC); j <= Math.floor((z + R) / TC); j++)
        for (const t of this.cell(i, j)) {
          const d = (t[0] - x) ** 2 + (t[2] - z) ** 2;
          if (d < R * R) f(t, d);
        }
  }
  /** How well ground plants hide something of a given height here, 0 to 1. */
  cover(x, z, h) {
    let c = 0;
    const i0 = Math.floor(x / FC),
      j0 = Math.floor(z / FC);
    for (let i = i0 - 1; i <= i0 + 1; i++)
      for (let j = j0 - 1; j <= j0 + 1; j++)
        for (const f of this.fcell(i, j)) {
          const H = TALL[f[5]];
          if (!H) continue;
          const d = Math.hypot(f[0] - x, f[2] - z),
            R = f[3] * WIDE[f[5]];
          if (d < R + 0.3) c += clamp((f[3] * H) / h, 0, 1) * (1 - d / (R + 0.3)) * 1.25;
        }
    this.eachTree(x, z, 3, (t, d) => {
      if (t[5] == 6) c += clamp(1.6 / h, 0, 1) * 0.8;
    });
    return clamp(c, 0, 1);
  }
  /** Ground plants of one cell: [x,y,z,scale,yaw,kind,tint]. Kinds are listed in KN. */
  fcell(i, j) {
    const k = i + "," + j;
    let c = this.fc.get(k);
    if (c) return c;
    c = [];
    const L = this.land,
      r = rng(hash(i * 31 + 7, j * 17 + 3)),
      n = 7;
    for (let a = 0; a < n; a++)
      for (let b = 0; b < n; b++) {
        const x = (i + (a + r()) / n) * FC,
          z = (j + (b + r()) / n) * FC,
          u = r(),
          v = r(),
          w = r(),
          y = L.H(x, z),
          yaw = v * 6.28,
          tint = 0.74 + 0.5 * ((v * 7) % 1),
          sa = L.K(4, x, z);
        if (y < -0.12) {
          // floating leaves and drowned reeds
          if (y < -1.7 || x > 1950 || sa > 0.5) continue;
          const q = fbm(x * 0.055 + 5, z * 0.055 + 60, 2),
            sw = L.K(2, x, z);
          if (y > -0.55 && q > 0.47 - 0.1 * sw && u < 0.42)
            c.push([x, y - 0.05, z, 0.95 + w * 0.6, yaw, 7, tint]);
          else if (q < 0.5 + 0.14 * sw && q > 0.24 && u < 0.38 + 0.3 * sw)
            c.push([x, 0.012 + w * 0.012, z, 0.45 + w * 0.75, yaw, 8, 0.8 + 0.35 * w]);
          continue;
        }
        if (this.clear && this.clear(x, z, 1)) continue;
        const f = L.K(0, x, z),
          p = L.K(1, x, z),
          bu = L.K(3, x, z),
          sw = L.K(2, x, z);
        if ((y < 0.75 && sa < 0.95) || y < 0.5) {
          const q = fbm(x * 0.07 + 31, z * 0.07 + 12, 2);
          if (sa < 0.4 && q > 0.44 && u < 0.62) c.push([x, y - 0.04, z, 0.62 + w * 0.7, yaw, 7, tint]);
          else if (u < 0.5) c.push([x, y - 0.03, z, 0.6 + w * 0.8, yaw, 4, 0.8 + 0.4 * w]);
          else if (u < 0.64 && sa < 0.4) c.push([x, y + 0.005, z, 0.5 + w * 0.6, yaw, 9, 0.8 + 0.3 * w]);
          else if (u > 0.95) c.push([x, y - 0.05, z, 0.08 + w * w * 0.5, yaw, 5, 1]);
          continue;
        }
        const path = L.trail(x, z),
          nn = fbm(x * 0.13 + 70, z * 0.13, 2),
          hw = L.K(6, x, z),
          live = (1 - bu * 0.9) * (1 - sa * 0.9);
        let den =
          (ss(0.27 - 0.12 * hw, 0.46 - 0.14 * hw, nn) * (0.55 + 0.7 * f + 0.25 * hw) +
            p * 1.1 * ss(0.08, 0.3, nn)) *
          live *
          path;
        const n3 = fbm(x * 0.085 + 200, z * 0.085 + 31, 2),
          n4 = fbm(x * 0.05 + 90, z * 0.05 + 140, 2),
          edge = 1 - Math.abs(f - 0.45) * 1.6;
        if (p > 0.3 && live > 0.5 && path > 0.5 && y > 0.9 && (w * 17) % 1 < 0.75 * p)
          c.push([
            x + (v - 0.5) * 1.6,
            y + 0.006,
            z + (((w * 29) % 1) - 0.5) * 1.6,
            0.75 + ((v * 31) % 1) * 0.75,
            w * 6.28,
            9,
            0.72 + 0.4 * ((w * 53) % 1),
          ]);
        if (u < den) {
          const big = w > 0.965 && (v * 13) % 1 > 0.4;
          c.push([
            x,
            y - 0.03,
            z,
            big ? 0.8 + v * 0.4 : (0.42 + 0.2 * hw + w * 0.66) * (p > 0.5 ? 0.72 + 0.42 * nn : 1 + 0.18 * hw),
            yaw,
            big ? 2 : w > 0.5 ? 1 : 0,
            tint,
          ]);
          continue;
        }
        const s2 = (u - den) / Math.max(1 - den, 0.05),
          her = ss(0.46, 0.58, n3) * 0.62 * live * path * (1 - sw * 0.4),
          blo = ss(0.5, 0.62, n4) * clamp(edge, 0, 1) * 0.24 * live * path * (y > 1.1);
        if (s2 < blo) c.push([x, y - 0.03, z, 0.62 + w * 0.85, yaw, 6, 0.85 + 0.3 * w]);
        else if (s2 < blo + her) c.push([x, y - 0.03, z, 0.42 + w * 0.62, yaw, 3, tint]);
        else if (s2 < blo + her + (0.36 + 0.16 * f) * live * (0.35 + 0.65 * path))
          c.push([x, y + 0.004, z, 0.42 + w * 0.78, yaw, 9, 0.72 + 0.4 * w]);
        else if (s2 > 1 - 0.13 * f * (1 - p) - 0.05 * bu)
          c.push([x, y + 0.006, z, 0.55 + w * 0.95, yaw, 10, 0.75 + 0.4 * w]);
        else if (s2 > 0.9 && w < 0.22) c.push([x, y - 0.06, z, 0.05 + w * w * (sa > 0.3 ? 5 : 4), yaw, 5, 1]);
      }
    this.fc.set(k, c);
    if (this.fc.size > 2600) {
      const it = this.fc.keys();
      for (let q = 0; q < 700; q++) this.fc.delete(it.next().value);
    }
    return c;
  }
  update(p, o, force) {
    // p = camera position, o = quality ranges
    const nr = (this.uNr.value = o.nr * o.near),
      far = G.uFar.value;
    const M = (this._m ??= new T.Matrix4()),
      Q = (this._q ??= new T.Quaternion()),
      S = (this._s ??= new T.Vector3()),
      P = (this._p ??= new T.Vector3()),
      Y = (this._y ??= new T.Vector3(0, 1, 0));
    if (force || p.distanceToSquared(this.last) > (o.nr * 0.09) ** 2) {
      this.last.copy(p);
      const cnt = {};
      for (const s of NEAR) cnt[s] = 0;
      const lim = nr * nr;
      this.eachTree(p.x, p.z, nr, (t, d) => {
        const s = SP[t[5]],
          ms = this.near[s],
          i = cnt[s];
        if (i >= ms[0].instanceMatrix.count) return;
        P.set(t[0], t[1], t[2]);
        Q.setFromAxisAngle(Y, t[4]);
        S.setScalar(t[3]);
        M.compose(P, Q, S);
        const q = t[5] == 3 || t[5] == 4 ? 0.66 : 0.86;
        for (let z = 0; z < ms.length; z++) {
          const m = ms[z],
            l = z ? q : 1;
          m.setMatrixAt(i, M);
          m.instanceColor.setXYZ(i, t[6] * t[7] * l * (z ? 0.93 : 1), t[6] * l, t[6] * (2 - t[7]) * l);
        }
        cnt[s]++;
      });
      for (const s of NEAR)
        for (const m of this.near[s]) {
          m.count = cnt[s];
          m.instanceMatrix.needsUpdate = true;
          m.instanceColor.needsUpdate = true;
        }
      if (force || !this.lf || p.distanceToSquared(this.lf) > 12 * 12) {
        this.lf = p.clone();
        let i = 0;
        const A = this.fA.array,
          B = this.fB.array,
          n0 = Math.max(0, nr - 24);
        this.eachTree(p.x, p.z, far * 0.98, (t, d) => {
          if (i >= this.farN || d < n0 * n0 || (t[5] == 6 && d > 150 * 150)) return;
          const k = i * 4;
          A[k] = t[0];
          A[k + 1] = t[1];
          A[k + 2] = t[2];
          A[k + 3] = t[3];
          B[k] = t[4];
          B[k + 1] = t[5];
          B[k + 2] = t[6];
          B[k + 3] = t[7];
          i++;
        });
        this.far.geometry.instanceCount = i;
        for (const a of [this.fA, this.fB]) {
          a.clearUpdateRanges();
          a.addUpdateRange(0, i * 4);
          a.needsUpdate = true;
        }
      }
    }
    if (force || p.distanceToSquared(this.lastF) > (o.fr * 0.07) ** 2) {
      this.lastF.copy(p);
      const R = o.fr * o.fern,
        R2 = o.fl * o.fern,
        c = {};
      for (const n in this.small) c[n] = 0;
      const a0 = Math.floor((p.x - R2) / FC),
        a1 = Math.floor((p.x + R2) / FC),
        b0 = Math.floor((p.z - R2) / FC),
        b1 = Math.floor((p.z + R2) / FC),
        list = [];
      for (let i = a0; i <= a1; i++)
        for (let j = b0; j <= b1; j++) {
          const cx = (i + 0.5) * FC - p.x,
            cz = (j + 0.5) * FC - p.z,
            d = Math.hypot(cx, cz);
          if (d < R2 + 7) list.push([d, i, j]);
        }
      list.sort((a, b) => a[0] - b[0]);
      for (const [, i, j] of list)
        for (const t of this.fcell(i, j)) {
          const d = Math.hypot(t[0] - p.x, t[2] - p.z),
            e = R2 * FAR[t[5]];
          if (d > e || (t[3] < 0.25 && d > R * 0.6)) continue;
          const n = t[5] < 2 && d >= R ? "fern_lo" : KN[t[5]];
          const m = this.small[n],
            k = c[n];
          if (k >= m.instanceMatrix.count) continue;
          P.set(t[0], t[1], t[2]);
          Q.setFromAxisAngle(Y, t[4]);
          S.setScalar(t[3] * clamp((e - d) / 6, 0, 1) + 1e-3);
          M.compose(P, Q, S);
          m.setMatrixAt(k, M);
          m.instanceColor.setXYZ(k, t[6] * 0.74, t[6] * 0.8, t[6] * 0.76);
          c[n]++;
        }
      for (const n in c) {
        const m = this.small[n];
        m.count = c[n];
        m.instanceMatrix.needsUpdate = true;
        m.instanceColor.needsUpdate = true;
      }
      this.counts = c;
    }
  }
}
