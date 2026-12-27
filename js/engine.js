// Renderer, sky, time of day, mist, light and the final image pass.
import * as T from "../lib/three.module.min.js";
import { clamp, lerp, ss } from "./util.js";

// Uniforms every world material shares.
export const G = {
  uTime: { value: 0 },
  uSunDir: { value: new T.Vector3(0, 1, 0) },
  uSunCol: { value: new T.Color() },
  uAmbS: { value: new T.Color() },
  uAmbG: { value: new T.Color() },
  uFogCol: { value: new T.Color() },
  uFogSun: { value: new T.Color() },
  uFog: { value: new T.Vector4(0.008, 0.03, 8, 0.7) },
  uFar: { value: 420 },
  uWind: { value: 0.4 },
  uPush: { value: new T.Vector4(0, 0, 0, 1) },
  uFocus: { value: new T.Vector4(0, -99, 0, 1) },
  uWet: { value: 0 },
  uGloom: { value: 0 },
};

const FOG_PARS = `
uniform vec3 uSunDir,uFogCol,uFogSun;uniform vec4 uFog;uniform float uFar;
vec3 mist(vec3 c,vec3 p){vec3 v=p-cameraPosition;float L=length(v);vec3 d=v/max(L,1e-4);float D=max(L-uFog.z,0.);
  float ky=uFog.y*d.y;float od=uFog.x*exp(-uFog.y*max(cameraPosition.y-uFocusY,-10.))*(abs(ky*D)<1e-3?D:(1.-exp(-ky*D))/ky);
  float f=uFog.w*(1.-exp(-max(od,0.)));f=mix(f,1.,smoothstep(uFar*.55,uFar*.97,L));
  float s=max(dot(d,uSunDir),0.);return mix(c,mix(uFogCol,uFogSun,.75*pow(s,5.)),f);}`;
G.uFocusY = { value: 0 };
T.ShaderChunk.fog_pars_vertex = "#ifdef USE_FOG\nvarying vec3 vFogP;\n#endif";
T.ShaderChunk.fog_vertex = "#ifdef USE_FOG\nvFogP=cameraPosition+mvPosition.xyz*mat3(viewMatrix);\n#endif";
T.ShaderChunk.fog_pars_fragment =
  "#ifdef USE_FOG\nvarying vec3 vFogP;uniform float uFocusY;" + FOG_PARS + "\n#endif";
T.ShaderChunk.fog_fragment = "#ifdef USE_FOG\ngl_FragColor.rgb=mist(gl_FragColor.rgb,vFogP);\n#endif";
export { FOG_PARS };

/** Adds the shared uniforms, then lets the caller patch the shader. */
export function prep(mat, key, patch) {
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, G, mat.userData.u || {});
    patch && patch(s);
  };
  mat.customProgramCacheKey = () => key;
  return mat;
}

const C = (h) => new T.Color(h),
  FL = new T.Color("#cfdcf5");
// hour, sky top, horizon, mist, mist toward the sun, sun colour, sun strength, sky light, ground light, light strength, exposure, mist density
const KEYS = [
  [0, "#070d1a", "#101a2b", "#0c1421", "#16233a", "#8fb0e6", 0.55, "#2a3c5c", "#10141a", 1.7, 1.75, 0.0075],
  [4.8, "#0d1728", "#26303f", "#1b2433", "#34374a", "#8fb0e6", 0.5, "#31425e", "#14171c", 1.55, 1.65, 0.0095],
  [6.1, "#4f7396", "#e8a878", "#b58f78", "#ffb27a", "#ff9a5a", 2.2, "#8fa3bd", "#5a4530", 0.9, 1.1, 0.0105],
  [7.3, "#5a90be", "#dfd8c6", "#b9b9ae", "#f6dfb6", "#ffdcae", 4.9, "#a8c4d8", "#57523a", 1.0, 1.0, 0.0082],
  [10, "#4a8cc6", "#c6dde6", "#adc0c4", "#efe6cc", "#fff0d8", 5.2, "#aecfe6", "#5e5a3a", 1.15, 0.92, 0.0062],
  [13, "#437fb8", "#bcd6e0", "#a3b9be", "#e6e6d6", "#fff5e4", 5.6, "#aecfe6", "#5e5a3a", 1.2, 0.9, 0.0055],
  [16, "#4a82b4", "#d2d6cc", "#b3b3a2", "#f5dfb0", "#ffe4b4", 5.1, "#a8c4da", "#645537", 1.1, 0.95, 0.0066],
  [17.7, "#4d7299", "#f0b577", "#c79a72", "#ffc07c", "#ffb064", 4.6, "#94a5bd", "#6e4f30", 1, 1.05, 0.0082],
  [
    18.7,
    "#33496b",
    "#d9805a",
    "#8e6a62",
    "#ff9660",
    "#ff7a42",
    1.9,
    "#6f7f9c",
    "#4a3628",
    0.85,
    1.15,
    0.0095,
  ],
  [19.6, "#111b30", "#39364a", "#252838", "#4a3c4c", "#8fb0e6", 0.4, "#36425e", "#16181e", 1.5, 1.65, 0.009],
  [24, "#070d1a", "#101a2b", "#0c1421", "#16233a", "#8fb0e6", 0.55, "#2a3c5c", "#10141a", 1.7, 1.75, 0.0075],
].map((k) => k.map((v, i) => (typeof v == "string" ? C(v) : v)));
const STORM = {
  top: C("#3c474f"),
  hor: C("#8d9899"),
  fog: C("#7b8686"),
  fsun: C("#9aa3a0"),
  sky: C("#8c9a9e"),
  gnd: C("#43453a"),
};

const SKYF = `
float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n1(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+1.),f.x),f.y);}
float fb(vec2 p){float s=0.,m=.5;for(int i=0;i<5;i++){s+=m*n1(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;m*=.5;}return s;}`;
export const SKYCOL =
  `
uniform vec3 uTop,uHor;uniform float uNight,uCloud,uStorm;` +
  SKYF +
  `
vec3 skyCol(vec3 w,vec3 sd,vec3 sc,vec3 fc,vec3 fs,float t,float detail){
  float y=max(w.y,0.);float s=max(dot(w,sd),0.);vec3 c=mix(uHor,uTop,pow(smoothstep(0.,.62,y),.62));
  c+=sc*(.045*pow(s,8.)+.02*pow(s,2.)*(1.-y))*(1.-uStorm);
  vec2 p=w.xz/(w.y+.14);float k=fb(p*vec2(.55,.95)+t*.004+7.);float m=smoothstep(mix(.52,.3,uCloud),mix(.8,.66,uCloud),k)*smoothstep(.015,.2,w.y);
  float lit=detail>.5?clamp((fb(p*vec2(.55,.95)+t*.004+7.+sd.xz*.16)-k)*-3.+.6,0.,1.3):.7;
  vec3 cc=mix(mix(uHor,uTop,.35)*.75,uHor*.75+sc*.17,lit);cc=mix(cc,mix(uTop*.8,uHor*1.05,smoothstep(.25,.75,k)),uStorm);c=mix(c,cc,m*mix(.72,.97,uCloud));
  float hz=exp(-y*7.5);c=mix(c,mix(fc,fs,.75*pow(s,5.)),hz*.92);return c;}`;

export class Engine {
  constructor(canvas) {
    const r = (this.r = new T.WebGLRenderer({
      canvas,
      antialias: false,
      powerPreference: "high-performance",
      stencil: false,
    }));
    r.shadowMap.enabled = true;
    r.shadowMap.type = T.PCFSoftShadowMap;
    r.toneMapping = T.NoToneMapping;
    r.outputColorSpace = T.LinearSRGBColorSpace;
    r.info.autoReset = false;
    this.scene = new T.Scene();
    this.scene.fog = new T.Fog("#888", 1, 2);
    this.cam = new T.PerspectiveCamera(50, 1, 0.05, 2600);
    this.sun = new T.DirectionalLight("#fff", 1);
    this.sun.castShadow = true;
    this.scene.add(this.sun, this.sun.target);
    this.hemi = new T.HemisphereLight("#fff", "#444", 1);
    this.scene.add(this.hemi);
    this.hour = 8;
    this.storm = 0;
    this.stormT = 0;
    this.shR = 16;
    this.exposure = 1;
    this.fade = 0;
    this.hurt = 0;
    this.scale = 1;
    this.smell = 0;
    const u = (this.su = {
      uTop: { value: C("#fff") },
      uHor: { value: C("#fff") },
      uNight: { value: 0 },
      uCloud: { value: 0.4 },
      uStorm: { value: 0 },
      uMoon: { value: new T.Vector3(0.3, 0.6, 0.4).normalize() },
    });
    Object.assign(G, { uTop: u.uTop, uHor: u.uHor, uNight: u.uNight, uCloud: u.uCloud, uStorm: u.uStorm });
    const sm = (d) =>
      new T.ShaderMaterial({
        side: T.BackSide,
        depthWrite: false,
        depthTest: false,
        fog: false,
        uniforms: { ...G, ...u },
        vertexShader:
          "varying vec3 v;void main(){v=position;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=p;}",
        fragmentShader: `varying vec3 v;uniform vec3 uSunDir,uSunCol,uFogCol,uFogSun,uMoon;uniform float uTime;${SKYCOL}
      void main(){vec3 w=normalize(v);vec3 c=skyCol(w,uSunDir,uSunCol,uFogCol,uFogSun,uTime,${d}.);
      ${
        d
          ? `float s=dot(w,uSunDir);float cl=1.-uStorm;c+=uSunCol*smoothstep(.99985,.99997,s)*5.*cl*(1.-uNight)*smoothstep(-.01,.03,w.y);
      if(uNight>.01&&w.y>0.){vec3 q=floor(w*150.),hq=fract(sin(vec3(dot(q,vec3(12.9,78.2,37.7)),dot(q,vec3(39.3,11.1,83.1)),dot(q,vec3(73.1,52.2,9.1))))*43758.5);float hi=smoothstep(.02,.25,w.y)*uNight*cl;if(hq.x>.984){float b=pow(hq.y,5.)*1.7+.16,r=max(.0007+.0008*b,length(fwidth(w))*.85);c+=smoothstep(r,r*.15,length(w-normalize((q+.3+.4*hq.yzx)/150.)))*b*hi*mix(vec3(1.,.84,.66),vec3(.74,.86,1.),hq.z)*(.84+.16*sin(uTime*(2.+hq.z*4.)+hq.y*90.));}float mg=dot(w,normalize(vec3(.55,.30,-.78)));c+=vec3(.26,.30,.40)*exp(-mg*mg*26.)*(.15+1.1*pow(fb(w.xy*6.+w.zx*5.),1.6))*.16*hi;float m=dot(w,uMoon);c+=uNight*cl*(vec3(.9,.95,1.)*1.6*smoothstep(.99965,.9998,m)+vec3(.2,.27,.4)*.25*pow(max(m,0.),60.));}`
          : ""
      }
      gl_FragColor=vec4(c,1.);}`,
      });
    this.sky = new T.Mesh(new T.SphereGeometry(100, 48, 32), sm(1));
    this.sky.frustumCulled = false;
    this.sky.renderOrder = -10;
    this.scene.add(this.sky);
    this.envScene = new T.Scene();
    this.envSky = new T.Mesh(new T.SphereGeometry(10, 32, 24), sm(0));
    this.envSky.material.vertexShader =
      "varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}";
    this.envScene.add(this.envSky);
    const gnd = new T.Mesh(
      new T.CircleGeometry(9, 32),
      new T.MeshBasicMaterial({ color: "#2b2a1c", fog: false, side: T.DoubleSide }),
    );
    gnd.rotation.x = -Math.PI / 2;
    gnd.position.y = -0.6;
    this.envG = gnd;
    this.envScene.add(gnd);
    this.pm = new T.PMREMGenerator(r);
    this.envT = -99;
    this.post();
    this.setQuality("high");
    this.time(0);
  }
  setQuality(q) {
    this.q = q;
    const o = {
      low: { dpr: 1, ms: 0, sh: 1024, ao: 0, ray: 0, far: 300, near: 0.6, fern: 0.55 },
      medium: { dpr: 1.25, ms: 2, sh: 2048, ao: 0, ray: 1, far: 380, near: 0.8, fern: 0.8 },
      high: { dpr: 1.75, ms: 4, sh: 2048, ao: 1, ray: 1, far: 470, near: 1, fern: 1 },
    }[q];
    this.o = o;
    this.sun.shadow.mapSize.set(o.sh, o.sh);
    if (this.sun.shadow.map) {
      this.sun.shadow.map.dispose();
      this.sun.shadow.map = null;
    }
    G.uFar.value = o.far;
    this.resize();
  }
  /** A room with one animal costs very little, so weak devices can draw it sharper than the valley. */
  room(on) {
    if (on != !!this.inRoom) {
      this.inRoom = on;
      this.resize();
    }
  }
  resize() {
    const w = innerWidth,
      h = innerHeight,
      p =
        Math.min(
          devicePixelRatio || 1,
          this.inRoom ? Math.max(1.5, this.o.dpr) : this.o.dpr,
          Math.sqrt(4.4e6 / (w * h)),
        ) * this.scale,
      ms = this.inRoom ? Math.max(this.o.ms, w * h * p * p < 1.4e6 ? 4 : 2) : this.o.ms;
    this.r.setPixelRatio(p);
    this.r.setSize(w, h, false);
    this.cam.aspect = w / h;
    this.cam.updateProjectionMatrix();
    const W = Math.max(2, Math.floor(w * p)),
      H = Math.max(2, Math.floor(h * p));
    this.W = W;
    this.H = H;
    for (const k of ["rt", "a", "b", "c", "d", "ao1", "ao2"]) this[k] && this[k].dispose();
    const mk = (w, h, o = {}) =>
      new T.WebGLRenderTarget(Math.max(2, w | 0), Math.max(2, h | 0), {
        type: T.HalfFloatType,
        depthBuffer: false,
        ...o,
      });
    this.rt = mk(W, H, { depthBuffer: true, samples: ms });
    this.rt.depthTexture = new T.DepthTexture(W, H, T.UnsignedIntType);
    this.a = mk(W / 4, H / 4);
    this.b = mk(W / 4, H / 4);
    this.c = mk(W / 12, H / 12);
    this.d = mk(W / 12, H / 12);
    if (this.o.ao) {
      this.ao1 = mk(W / 2, H / 2, { type: T.UnsignedByteType });
      this.ao2 = mk(W / 2, H / 2, { type: T.UnsignedByteType });
    }
  }
  post() {
    this.fs = new T.Mesh(
      new T.BufferGeometry().setAttribute(
        "position",
        new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3),
      ),
      null,
    );
    this.fs.frustumCulled = false;
    this.oc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const V = "varying vec2 u;void main(){u=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}",
      M = (f, un) =>
        new T.ShaderMaterial({
          vertexShader: V,
          fragmentShader: "varying vec2 u;" + f,
          uniforms: un,
          depthTest: false,
          depthWrite: false,
          fog: false,
        });
    const t = () => ({ value: null }),
      v2 = () => ({ value: new T.Vector2() });
    this.pB = M(
      `uniform sampler2D t;uniform vec2 px;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(float(i%2)*2.-1.,float(i/2)*2.-1.)*px;c+=min(texture2D(t,u+o).rgb,vec3(12.));}c*=.25;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(.75,2.2,l),1.);}`,
      { t: t(), px: v2() },
    );
    this.pG = M(
      `uniform sampler2D t;uniform vec2 d;void main(){vec3 c=texture2D(t,u).rgb*.227;c+=(texture2D(t,u+d*1.385).rgb+texture2D(t,u-d*1.385).rgb)*.316;c+=(texture2D(t,u+d*3.231).rgb+texture2D(t,u-d*3.231).rgb)*.0703;gl_FragColor=vec4(c,1.);}`,
      { t: t(), d: v2() },
    );
    this.pA = M(
      `uniform sampler2D z;uniform vec2 nf,asp,px;uniform float rad,tt;float Z(vec2 p){float d=texture2D(z,p).r;return nf.x*nf.y/(nf.y-d*(nf.y-nf.x));}vec3 P(vec2 p){float d=Z(p);return vec3((p*2.-1.)*asp*d,-d);}
      void main(){float d0=Z(u);if(d0>90.){gl_FragColor=vec4(1.);return;}vec3 p=P(u);vec3 a=P(u+vec2(px.x,0.))-p,b=p-P(u-vec2(px.x,0.));vec3 dx=abs(a.z)<abs(b.z)?a:b;a=P(u+vec2(0.,px.y))-p;b=p-P(u-vec2(0.,px.y));vec3 dy=abs(a.z)<abs(b.z)?a:b;vec3 n=normalize(cross(dx,dy));
      float R=rad*clamp(d0*.09,.25,3.);float rs=min(R/(d0*asp.y),.12);float an=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5)*6.283;float o=0.;
      for(int i=0;i<11;i++){float q=(float(i)+.6)/11.;float g=an+float(i)*2.4;vec2 s=u+vec2(cos(g),sin(g)*asp.x/asp.y)*rs*q;vec3 v=P(s)-p;float l=length(v);o+=max(dot(v,n)/(l+1e-4)-.09,0.)*smoothstep(R*1.6,R*.2,l);}
      gl_FragColor=vec4(vec3(clamp(1.-o*.21,0.,1.)),1.);}`,
      { z: t(), nf: v2(), asp: v2(), px: v2(), rad: { value: 0.35 }, tt: { value: 0 } },
    );
    this.pAb = M(
      `uniform sampler2D t;uniform vec2 px;void main(){float s=0.;for(int x=0;x<4;x++)for(int y=0;y<4;y++)s+=texture2D(t,u+(vec2(float(x),float(y))-1.5)*px).r;gl_FragColor=vec4(vec3(s/16.),1.);}`,
      { t: t(), px: v2() },
    );
    this.pF = new T.ShaderMaterial({
      vertexShader: V,
      depthTest: false,
      depthWrite: false,
      fog: false,
      uniforms: {
        t: t(),
        b1: t(),
        b2: t(),
        ao: t(),
        aoOn: { value: 0 },
        toneMappingExposure: { value: 1 },
        sp: { value: new T.Vector3() },
        ray: { value: 0 },
        sc: { value: new T.Color() },
        fade: { value: 0 },
        hurt: { value: 0 },
        smell: { value: 0 },
        gloom: { value: 0 },
        tt: { value: 0 },
        ar: { value: 1 },
        nt: G.uNight,
        bg: { value: new T.Vector4() },
        gc: { value: new T.Vector4() },
        vis: { value: 1 },
      },
      fragmentShader: `varying vec2 u;uniform sampler2D t,b1,b2,ao;uniform float aoOn,ray,fade,hurt,smell,gloom,tt,ar,nt,vis;uniform vec3 sp,sc;uniform vec4 bg,gc;\n${T.ShaderChunk.tonemapping_pars_fragment}
      float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
      void main(){vec4 s=texture2D(t,u);vec3 c=s.rgb,B=bg.rgb;float al=1.;if(bg.a>.5){vec2 k=(u-gc.xy)/gc.zw;B+=vec3(.058,.084,.094)*exp(-dot(k,k)*1.6)*vis;al=clamp(s.a,0.,1.);if(al*vis<.003){gl_FragColor=vec4(B,1.);return;}c/=al;al*=vis;}if(aoOn>.5){float a=texture2D(ao,u).r;c*=mix(vec3(1.),vec3(a)*vec3(1.,.985,.97),1.);}
      if(bg.a<.5){vec3 g=texture2D(b1,u).rgb,g2=texture2D(b2,u).rgb;c+=g*.1+g2*.2;}
      if(ray>.01){vec2 d=(sp.xy-u)/30.;vec2 p=u+d*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));vec3 r=vec3(0.);float w=1.;for(int i=0;i<30;i++){r+=min(texture2D(b1,clamp(p,0.,1.)).rgb,vec3(1.6))*w;p+=d;w*=.95;}c+=r*ray*.024;}
      float l=dot(c,vec3(.3,.59,.11));c=mix(c,vec3(l)*vec3(.62,.82,1.18),nt*.55*smoothstep(.9,.12,l));if(smell>.001)c=mix(c,vec3(l)*vec3(.62,.82,.86),smell*.62);
      c=AgXToneMapping(c);float L=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(L),c,1.14);c=clamp(c,0.,1.);c=mix(c,pow(c,vec3(1.28))*1.12,.85);
      vec2 q=(u-.5)*vec2(min(ar,1.6)/1.6,1.);float v=dot(q,q);c*=1.-v*.62*(1.-bg.a);c=mix(c,c*vec3(.55,.6,.62),gloom*smoothstep(.05,.34,v));c=mix(c,vec3(.32,.02,.01),hurt*smoothstep(.06,.42,v));
      c=clamp(c,0.,1.);c=mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));c+=(h(gl_FragCoord.xy+fract(tt)*91.)-.5)*.014;gl_FragColor=vec4(mix(B,c*(1.-fade),al),1.);}`,
    });
  }
  blit(m, to) {
    this.fs.material = m;
    this.r.setRenderTarget(to);
    this.r.render(this.fs, this.oc);
  }
  /** Advances sky and light. storm is 0..1. */
  time(dt) {
    this.storm = lerp(this.storm, this.stormT, 1 - Math.exp(-dt * 0.25));
    const h = ((this.hour % 24) + 24) % 24,
      s = this.storm;
    let i = 0;
    while (i < KEYS.length - 2 && KEYS[i + 1][0] <= h) i++;
    const a = KEYS[i],
      b = KEYS[i + 1],
      t = (h - a[0]) / (b[0] - a[0]),
      L = (j) => (typeof a[j] == "number" ? lerp(a[j], b[j], t) : a[j].clone().lerp(b[j], t));
    const day = ss(5.4, 6.4, h) * ss(19.3, 18.6, h),
      dim = 0.12 + 0.88 * day,
      al = ((h - 6) / 12) * Math.PI,
      el = Math.sin(al) * 1.02,
      sd = G.uSunDir.value,
      st = (c, k) => c.clone().multiplyScalar(dim);
    const night = 1 - day;
    if (day > 0.02)
      sd.set(
        Math.cos(Math.asin(clamp(el * 0.92 + 0.06, -1, 1))) * Math.cos(al),
        clamp(el * 0.92 + 0.06, 0.05, 1),
        Math.cos(Math.asin(clamp(el * 0.92 + 0.06, -1, 1))) * Math.sin(al),
      ).normalize();
    else sd.copy(this.su.uMoon.value);
    const sc = L(5),
      si = L(6) * (1 - 0.86 * s) * (night > 0.5 ? 1 : 1);
    this.sun.color.copy(sc);
    this.sun.intensity = si;
    G.uSunCol.value.copy(sc).multiplyScalar(si);
    this.su.uTop.value.copy(L(1).lerp(st(STORM.top), s));
    this.su.uHor.value.copy(L(2).lerp(st(STORM.hor), s));
    this.su.uNight.value = night;
    this.su.uCloud.value = 0.22 + 0.78 * s;
    this.su.uStorm.value = s;
    G.uFogCol.value.copy(L(3).lerp(st(STORM.fog), s));
    G.uFogSun.value.copy(L(4).lerp(st(STORM.fsun), s));
    const as = L(7).lerp(st(STORM.sky), s),
      ag = L(8).lerp(st(STORM.gnd), s),
      ai = L(9) * (1 + 0.25 * s);
    this.hemi.color.copy(as);
    this.hemi.groundColor.copy(ag);
    this.hemi.intensity = ai * 0.95;
    G.uAmbS.value.copy(as).multiplyScalar(ai);
    G.uAmbG.value.copy(ag).multiplyScalar(ai);
    this.exposure = L(10) * (1 + 0.12 * s);
    G.uFog.value.set(
      L(11) * (this.mist ?? 1) * (1 + 0.45 * s) * (420 / G.uFar.value) ** 0.25,
      0.028,
      6,
      0.86,
    );
    G.uTime.value += dt;
    if (this.flash > 0) {
      this.flash = Math.max(0, this.flash - dt * 2.4);
      const f = this.flash * (0.55 + 0.45 * Math.sin(this.flash * 34));
      this.exposure *= 1 + f * 1.1;
      this.hemi.intensity *= 1 + f * 2.2;
      this.su.uHor.value.lerp(FL, f * 0.6);
      this.su.uTop.value.lerp(FL, f * 0.35);
      G.uFogCol.value.lerp(FL, f * 0.4);
    }
    G.uWet.value = lerp(G.uWet.value, s, 1 - Math.exp(-dt * 0.08));
    this.envT -= dt;
    if (this.envT <= 0) {
      this.envT = 5;
      this.envG.material.color.copy(ag).multiplyScalar(0.35);
      const rt = this.pm.fromScene(this.envScene, 0.02, 0.1, 30);
      this.scene.environment = rt.texture;
      this.scene.environmentIntensity = 0.42;
      this.envRT && this.envRT.dispose();
      this.envRT = rt;
    }
  }
  /** Keeps the shadow box centred on p with half-width R. */
  shadow(p, R) {
    const s = this.sun,
      c = s.shadow.camera;
    if (Math.abs(c.right - R) > R * 0.02) {
      c.left = c.bottom = -R;
      c.right = c.top = R;
      c.near = 1;
      c.far = R * 8 + 60;
      c.updateProjectionMatrix();
    }
    const d = G.uSunDir.value,
      tx = (2 * R) / s.shadow.mapSize.x;
    const z = d.clone(),
      x = new T.Vector3(0, 1, 0).cross(z).normalize(),
      y = z.clone().cross(x);
    const a = Math.round(p.dot(x) / tx) * tx,
      b = Math.round(p.dot(y) / tx) * tx,
      e = p.dot(z);
    const q = x.multiplyScalar(a).add(y.multiplyScalar(b)).add(z.multiplyScalar(e));
    s.target.position.copy(q);
    s.position.copy(q).addScaledVector(d, R * 4 + 20);
    s.target.updateMatrixWorld();
    s.shadow.bias = -0.0006;
    s.shadow.normalBias = tx * 1.6;
    s.shadow.radius = 2.2;
  }
  /** Draws the game world, or, given S, a room of its own ({scene, cam, bg, glow, vis, shR}) on a plain background. */
  render(S) {
    const r = this.r,
      c = S ? S.cam : this.cam,
      pe = c.projectionMatrix.elements,
      nt = G.uNight.value;
    r.info.reset();
    r.setRenderTarget(this.rt);
    r.setClearColor("#000", S ? 0 : 1);
    r.clear();
    r.render(S ? S.scene : this.scene, c);
    this.stats = { calls: r.info.render.calls, tris: r.info.render.triangles };
    if (!S) {
      const b = this.pB.uniforms;
      b.t.value = this.rt.texture;
      b.px.value.set(1 / this.W, 1 / this.H);
      this.blit(this.pB, this.a);
      const g = this.pG.uniforms,
        bl = (s, d, t) => {
          g.t.value = s.texture;
          g.d.value.set(1.2 / s.width, 0);
          this.blit(this.pG, t);
          g.t.value = t.texture;
          g.d.value.set(0, 1.2 / s.height);
          this.blit(this.pG, d);
        };
      bl(this.a, this.a, this.b);
      g.t.value = this.a.texture;
      g.d.value.set(0, 0);
      this.blit(this.pG, this.c);
      bl(this.c, this.c, this.d);
      bl(this.c, this.c, this.d);
    }
    if (this.o.ao) {
      const a = this.pA.uniforms;
      a.z.value = this.rt.depthTexture;
      a.nf.value.set(c.near, c.far);
      a.asp.value.set(1 / pe[0], 1 / pe[5]);
      a.px.value.set(1.5 / this.W, 1.5 / this.H);
      a.rad.value = clamp((S ? S.shR : this.shR) * 0.045, S ? 0.05 : 0.14, 1.5);
      this.blit(this.pA, this.ao1);
      const q = this.pAb.uniforms;
      q.t.value = this.ao1.texture;
      q.px.value.set(2 / this.W, 2 / this.H);
      this.blit(this.pAb, this.ao2);
    }
    const f = this.pF.uniforms;
    f.t.value = this.rt.texture;
    f.b1.value = this.a.texture;
    f.b2.value = this.c.texture;
    f.aoOn.value = this.o.ao;
    f.ao.value = this.o.ao ? this.ao2.texture : null;
    f.toneMappingExposure.value = (S ? 1 : this.exposure) * 1.9;
    if (S) {
      f.bg.value.set(...S.bg, 1);
      f.gc.value.copy(S.glow);
      f.vis.value = S.vis;
      G.uNight.value = 0;
    } else f.bg.value.w = 0;
    f.tt.value = G.uTime.value % 10;
    f.fade.value = S ? 0 : this.fade;
    f.hurt.value = S ? 0 : this.hurt;
    f.smell.value = S ? 0 : this.smell;
    f.gloom.value = S ? 0 : G.uGloom.value;
    f.ar.value = c.aspect;
    const v = G.uSunDir.value.clone().multiplyScalar(500).add(c.position).project(c),
      fr = new T.Vector3();
    c.getWorldDirection(fr);
    const k = fr.dot(G.uSunDir.value);
    f.sp.value.set(v.x * 0.5 + 0.5, v.y * 0.5 + 0.5, 0);
    f.ray.value =
      !S && this.o.ray && k > 0.1 ? ss(0.1, 0.6, k) * (1 - this.storm) * (1 - this.su.uNight.value) : 0;
    this.blit(this.pF, null);
    G.uNight.value = nt;
  }
}
