// From dinosaur to paleontologist: the river buries you, 67 million years go by,
// and then you dig yourself up and work out from your own bones how you died.
import * as T from "../lib/three.module.min.js";
import { G, prep } from "./engine.js";
import { skeleton, assemble, fossil, bench, REGION } from "./bones.js";
import { Quarry } from "./quarry.js";
import { open, field, rings, bone, options, judge, label, WHY } from "./case.js";
import { Rig } from "./rig.js";
import { STAGES } from "./data.js";
import { person, room } from "./studio.js";
import { drawRings, isTouch } from "./ui.js";
import { SRC } from "./sources.js";
import { mass } from "./physics.js";
import { $, esc, clamp, lerp, damp, ss } from "./util.js";
const YEARS = 67e6,
  V = new T.Vector3(),
  W = new T.Vector3(),
  RC = new T.Raycaster(),
  calm = () => matchMedia("(prefers-reduced-motion:reduce)").matches;
/** The hour of the day while the years race past: long days, short nights. */
const day = (x) => {
  const p = x % 1;
  return p < 0.84 ? 6.1 + (12.6 * p) / 0.84 : (18.7 + (11.4 * (p - 0.84)) / 0.16) % 24;
};
/** What the river, the mountains and the ice did while you were away: seconds, then words. */
const TALE = [
    [0, "The river comes up and covers you with mud."],
    [4.4, "A million years later an asteroid hits. Nobody like you is left."],
    [6.3, "Water creeps through your bones and leaves stone behind."],
    [7.9, "The Rocky Mountains rise. The sea drains away."],
    [9.3, "Ice, grass, bison, people. Rain cuts the land open."],
  ],
  T1 = 11.2;
/** One line for each part of the body, the moment it comes out of the rock. */
const FOUND = {
  skull: "Skull|The teeth are brown because the rock stained them.",
  jaw: "Lower jaw|About sixty teeth in the whole mouth, and new ones on the way.",
  neck: "Neck|Short, thick and curved like an S.",
  back: "Backbone|Every ridge on it held muscle.",
  ribs: "Ribs|The thin ones are belly ribs. They never touched the spine.",
  hips: "Hips|Wide and heavy. The leg muscles started here.",
  tail: "Tail|About forty bones. It balanced the big head.",
  legR: "Right leg|From how thick the thigh bone is you can work out a body’s weight.",
  legL: "Left leg|From how thick the thigh bone is you can work out a body’s weight.",
  arms: "Arms|A metre long, with two fingers.",
};
const ICON = {
  pick: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9.5C7.5 4.500 14.500 3 21 6.500c-4.500-.6-7.300.2-9.600 1.900M13.200 6.900 5.200 21" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  brush:
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.500 3.500 11.800 12.200M9.300 11.400l3.300 3.300c1.200 3-1.700 6-8.600 5.800 1.700-1.500 1.300-3 2-5.300.6-2 1.800-3.400 3.300-3.800Z" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"/></svg>',
};

/** Puts a body back into a pose that was saved earlier. */
function lie(r, p) {
  const q = (k) => new T.Quaternion(...p[k]),
    B = r.m.bones;
  r.root.position.set(0, p.y, 0);
  r.root.rotation.set(0, 0, 0);
  r.pose.rotation.set(0, 0, 0);
  r.pose.position.set(0, 0, 0);
  r.b.hips.position.set(0, 0, 0);
  for (const b of B) {
    const o = r.b[b.n];
    if (!p[b.n] || !o) continue;
    const pa = b.p < 0 ? null : B[b.p].n;
    o.quaternion.copy(q(b.n));
    if (pa && p[pa]) o.quaternion.premultiply(q(pa).invert());
  }
  r.root.updateMatrixWorld(true);
}

export class Self {
  /** life: whose skeleton. d: how it died, if that has just happened (see case.js), with live:true while the body is still lying there. done: what comes afterwards. */
  constructor(g, life, d, done) {
    this.g = g;
    this.life = life;
    this.d = d || {};
    this.done = done;
    this.t = 0;
    this.st = "load";
    this.a = 0.5;
    this.e = 0.4;
    this.dist = 20;
    this.tx = this.ty = this.tz = 0;
    this.zm = 1;
    this.ra = this.rp = 0;
    this.ptr = new Map();
    this.tool = "pick";
    this.notes = [];
    this.fr = 0;
    this.ok = 0;
    this.free = [0, 0, innerWidth, innerHeight];
    const E = g.E;
    E.hurt = 0;
    E.smell = 0;
    this.was = {
      hour: E.hour,
      storm: E.storm,
      stormT: E.stormT,
      fov: E.cam.fov,
      near: E.cam.near,
      far: E.cam.far,
      free: g.free,
    };
    g.ui.scr = "self";
    g.ui.hud.hidden = true;
    document.exitPointerLock?.();
    g.ui.el(
      `<div class="dig" id="dig"><div class="dgs" id="dgs"></div><div class="dgv"></div><canvas class="dgr" id="dgr" width="760" height="760" hidden></canvas><div class="dgc" id="dgc"><b></b><p aria-live="polite"></p></div><i class="dgb" id="dgb" hidden><span></span></i><div class="pinl" id="dgl"></div><div class="dgh"><div id="dgt"></div><button class="lb" id="dgx">Skip</button></div><div class="dgf" id="dgf" role="status"></div><div class="dgp" id="dgp" tabindex="-1" hidden></div></div>`,
    );
    $("dgx").addEventListener("click", () => {
      g.snd.start();
      g.snd.play("ui");
      this.st == "bury" ? (this.skip = 1) : this.end();
    });
    this.input();
    this.load().catch((e) => {
      console.error(e);
      this.dead || this.end();
    });
  }
  async load() {
    const g = this.g,
      E = g.E,
      S = (this.S = await skeleton());
    if (this.dead) return;
    const k = (this.k = open(this.life, this.d)),
      n = STAGES[k.stage].m;
    k.kg = mass("me", k.len);
    const young = (this.young = [1, clamp(1 - (k.len - 3) / 5, 0.35, 1), 0.12, 0][k.stage]);
    // the body, lying where and how it fell
    let r,
      own = false;
    if (this.d.live && g.player.rig.limp) {
      r = this.rig = g.player.rig;
      r.limp.settle();
    } else {
      own = true;
      r = this.rig = new Rig(n, k.len, { fur: k.stage == 0 });
      r.setLen(k.len, k.kg);
      r.v = k.why == "water" ? 0 : 1.2;
      for (let i = 0; i < 24; i++) r.update(1 / 30, 0, 0, 0, 0, () => 0, 1);
      if (this.life.pose) lie(r, this.life.pose);
      else r.fall({ H: () => 0, v: r.v, side: k.seed > 0.5 ? 1 : -1 }).settle();
    }
    this.own = own;
    const pose = r.limp ? r.limp.save() : this.life.pose,
      hp = r.b.hips.getWorldPosition(new T.Vector3()),
      A = (this.A = assemble(S, {
        len: k.len,
        pose,
        young,
        lay: k.lay,
        miss: { loss: k.loss, keep: k.keep },
        inj: k.inj,
        seed: k.seed,
      })),
      Q = (this.Q = new Quarry(g, A, { len: k.len, sand: k.sand, seed: k.seed }));
    k.found = Math.round((100 * A.info.filter((p) => !p.gone).length) / A.info.length);
    this.life.pose = pose;
    const m = (this.mat = fossil(A.s, A.marks));
    m.userData.u.uDust.value = 0.85;
    m.userData.u.uRock.value.set(k.sand ? "#a08a63" : "#7f7360");
    const B = (this.bones = new T.Mesh(A.g, m));
    B.castShadow = B.receiveShadow = true;
    B.frustumCulled = false;
    Q.grp.add(B);
    const w = (this.wrap = new T.Group()),
      c = Math.cos(A.yaw),
      s = Math.sin(A.yaw);
    w.matrixAutoUpdate = false;
    w.matrix.makeRotationY(A.yaw);
    const o = V.set(hp.x, hp.y - pose.y, hp.z);
    w.matrix.setPosition(
      -(o.x * c + o.z * s) - A.off.x * A.s,
      -o.y - 0.03 * Q.u,
      -(-o.x * s + o.z * c) - A.off.z * A.s,
    );
    this.home = r.root.parent;
    w.add(r.root);
    r.root.visible = true;
    if (r.fur) r.fur.visible = k.stage == 0;
    Q.grp.add(w);
    // everything that belongs to the living valley steps aside
    this.hid = [];
    for (const q of g.scene.children)
      if (!q.isLight && q !== E.sky && q !== E.sun.target && q !== g.puffs?.mesh && q.visible) {
        this.hid.push(q);
        q.visible = false;
      }
    g.scene.add(Q.grp);
    Q.show(false);
    this.tools();
    this.steps = [
      ...field(k).map((q) => ({ ...q, w: "field" })),
      { ...rings(k), w: "rings" },
      ...k.look.map((i) => ({ ...bone(k, i), w: "bone", i })),
    ];
    Q.uni.uMud.value = 1;
    Q.uni.uEr.value = 0;
    Q.cover(0);
    Q.far.position.y = -Q.D;
    this.bones.visible = false;
    E.hurt = E.smell = 0;
    G.uGloom.value = 0;
    {
      let y = -1e9;
      const l = r.limp;
      if (l) for (let i = 0; i < l.n; i++) y = Math.max(y, l.P[i * 3 + 1] + l.R[i]);
      else y = hp.y + r.hip * 0.35;
      this.sink = Math.max(0.05 * Q.u, y - (hp.y - pose.y) - Q.D * 0.8);
      this.w0 = w.matrix.elements[13] - 0.05 * Q.u;
    }
    E.storm = E.stormT = 0.85;
    E.hour = 16.6;
    E.envT = 0;
    this.fit(0.42);
    this.a = this.ga - 0.35;
    this.e = 0.34;
    this.dist = this.gd * 0.8;
    this.st = "bury";
    this.t = 0;
    g.E.fade = 1;
    this.in = 1;
    g.snd.play("mud");
  }

  // ---- the frame
  update(dt) {
    const g = this.g,
      E = g.E;
    this.t += dt;
    if (this.st == "load") return;
    const Q = this.Q,
      t = this.t;
    if (this.in > 0) {
      this.in = Math.max(0, this.in - dt * 1.3);
      E.fade = this.in;
    }
    if ((this.fr -= 1) < 0) {
      this.fr = 12;
      this.space();
    }
    if (this.st == "bury") this.bury(dt, t);
    else if (this.st == "dig") this.dig(dt);
    else {
      const k = 1 - Math.exp(-dt * 2.6);
      E.hour = 9.35;
      if (this.lab) this.bench(dt);
      else this.orbit(k);
    }
    if (g.puffs) g.puffs.update(dt);
    this.pins();
    G.uFocus.value.set(0, -99, 0, 1);
    G.uFocusY.value = 0;
  }
  /** The free part of the window: what the panel and the title leave over. */
  space() {
    const p = $("dgp"),
      h = $("dgt"),
      W = innerWidth,
      H = innerHeight,
      top = Math.min(H * 0.22, (h?.getBoundingClientRect().bottom || 60) + 8);
    let r = [0, top, W, H - top - 16];
    if (p && !p.hidden) {
      const b = p.getBoundingClientRect();
      if (b.width > W * 0.72 || this.st == "dig") r = [0, top, W, Math.max(H * 0.25, b.top - top - 8)];
      else r = [0, top, Math.max(W * 0.3, b.left - 6), H - top - 16];
    }
    this.free = r;
    const c = $("dgr");
    if (c && !c.hidden) {
      const s = Math.min(r[2] - 24, r[3] - 8, 620);
      c.style.width = c.style.height = s + "px";
      c.style.left = r[0] + (r[2] - s) / 2 + "px";
      c.style.top = r[1] + (r[3] - s) / 2 + "px";
    }
  }
  /** Works out from where the whole skeleton fits into the free part of the window. */
  fit(e = 1.0, wide = 1.1) {
    const [, , w, h] = this.free,
      b = this.A.box,
      hx = (b[1] - b[0]) / 2,
      hz = (b[5] - b[4]) / 2,
      up = w / h < 0.95,
      a = up ? -Math.PI / 2 : 0.1,
      f = Math.tan((20 * Math.PI) / 180),
      H = innerHeight,
      sx = Math.abs(Math.cos(a)) * hx + Math.abs(Math.sin(a)) * hz,
      sz = Math.abs(Math.sin(a)) * hx + Math.abs(Math.cos(a)) * hz;
    this.ga = a;
    this.ge = e;
    this.gd =
      Math.max(sx / ((f * w) / H), (sz * Math.sin(e) + 0.3 * this.Q.u) / ((f * h) / H)) * wide +
      sz * Math.cos(e) * 0.8;
  }
  aim(cam, a, e, d, x, y, z, fov) {
    const [l, t, w, h] = this.free,
      H = innerHeight,
      k = (2 * d * Math.tan((fov * Math.PI) / 360)) / H,
      dx = (l + w / 2 - innerWidth / 2) * k,
      dy = (t + h / 2 - H / 2) * k,
      ce = Math.cos(e),
      se = Math.sin(e),
      sa = Math.sin(a),
      ca = Math.cos(a),
      ox = -dx * ca - dy * se * sa * 1,
      oz = dx * sa - dy * se * ca,
      oy = dy * ce;
    cam.position.set(x + sa * ce * d + ox, y + se * d + oy, z + ca * ce * d + oz);
    cam.lookAt(x + ox, y + oy, z + oz);
    cam.fov = fov;
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
  }
  /** Turns the view of the pit towards where it should be. */
  orbit(k) {
    const c = this.g.E.cam,
      Q = this.Q;
    this.a = lerp(this.a, this.ga + this.ra, k);
    this.e = lerp(this.e, clamp(this.ge + this.rp, 0.12, 1.5), k);
    this.dist = lerp(this.dist, this.gd * this.zm, k);
    this.tx = lerp(this.tx, this.gx || 0, k);
    this.ty = lerp(this.ty, this.gy || 0, k);
    this.tz = lerp(this.tz, this.gz || 0, k);
    c.near = Math.max(0.02, this.dist * 0.02);
    c.far = 900;
    this.aim(c, this.a, this.e, this.dist, this.tx, this.ty, this.tz, 40);
    const y = Q.y(c.position.x, c.position.z) + 0.1 * Q.u + 0.05;
    if (c.position.y < y) {
      c.position.y = y;
      c.updateMatrixWorld();
    }
    this.shR = clamp(this.dist * 0.62, 0.5 * Q.u, Math.hypot(Q.ax, Q.az) * 1.08);
  }

  // ---- the river, the years
  bury(dt, t) {
    const g = this.g,
      E = g.E,
      Q = this.Q,
      u = Q.uni;
    if (this.skip) {
      this.skip = 0;
      if (t < T1) this.t = t = T1;
    }
    const c = ss(1.3, 4.3, t);
    if (t < 4.6 || !this.cv) {
      Q.cover(c, t);
      Q.far.position.y = -Q.D * (1 - c);
      this.cv = t >= 4.6;
      const m = this.wrap.matrix.elements;
      m[13] = this.w0 - this.sink * ss(0.15, 0.92, c);
      this.wrap.matrixWorldNeedsUpdate = true;
      if (this.cv) {
        this.wrap.visible = false;
        this.bones.visible = true;
      }
    }
    const yr = Math.round((YEARS * ss(4.2, T1 - 0.2, t) ** 1.25) / 1e4) * 1e4,
      q = TALE.findLastIndex((a) => t >= a[0]);
    if (q != this.tq && t < T1) {
      this.tq = q;
      const p = $("dgc").lastElementChild;
      p.className = "off";
      setTimeout(
        () => {
          if (!this.dead) {
            p.textContent = TALE[q][1];
            p.className = "";
          }
        },
        q ? 220 : 0,
      );
    }
    $("dgc").firstElementChild.textContent = t < 4.2 ? "" : yr.toLocaleString("en-US") + " years";
    $("dgc").className = "dgc on";
    u.uEr.value = ss(6.2, T1 - 0.7, t);
    u.uMud.value = 1 - ss(4.4, 6.8, t);
    E.stormT = t < 4.4 ? 0.85 : 0.12;
    E.storm = lerp(E.storm, E.stormT, 1 - Math.exp(-dt * 1.2));
    // the days fly past, slowly enough not to flicker
    E.hour = calm()
      ? lerp(16.6, 9.35, ss(4.2, T1, t))
      : t < 4.2
        ? 16.6
        : t < T1 - 1
          ? day((t - 4.2) / 1.75 + 0.84)
          : lerp(6.4, 9.35, ss(T1 - 1, T1, t));
    E.envT = Math.min(E.envT, 0.3);
    const k = 1 - Math.exp(-dt * 1.1);
    if (t < 4.2) {
      this.ge = 0.36;
      this.e += dt * 0.012;
      this.a += dt * 0.035;
      this.dist *= 1 + dt * 0.012;
    } else {
      this.a += dt * 0.045;
      this.e = lerp(this.e, 0.05, k * 1.5);
      this.dist = lerp(this.dist, this.gd * 0.95 + 4 * Q.u, k);
    }
    this.free = [0, innerHeight * 0.06, innerWidth, innerHeight * 0.74];
    const cm = E.cam;
    cm.near = 0.03;
    cm.far = 900;
    this.aim(
      cm,
      this.a,
      this.e,
      this.dist,
      0,
      lerp(0.12, Q.D + 3.4 * Q.u + 0.8, ss(4.2, 7, t)),
      0,
      lerp(40, 50, ss(4.2, 7, t)),
    );
    this.shR = clamp(this.dist * 0.62, 1 * Q.u, 12 * Q.u + 1);
    if (t >= T1) this.today();
  }
  /** Montana, now. The digging can begin. */
  today() {
    const g = this.g,
      Q = this.Q,
      k = this.k;
    Q.cover(1);
    Q.far.position.y = 0;
    Q.uni.uEr.value = 1;
    Q.uni.uMud.value = 0;
    g.E.stormT = 0;
    g.E.storm = 0;
    g.E.hour = 9.35;
    g.E.envT = 0;
    this.wrap.visible = false;
    this.bones.visible = true;
    Q.show(true);
    this.st = "dig";
    $("dgc").className = "dgc";
    $("dgx").textContent = "Leave";
    this.ga = 0.1;
    this.a = ((this.a + Math.PI) % (2 * Math.PI)) - Math.PI;
    this.head(
      "Montana, today",
      `Somewhere under the string lies a Tyrannosaurus${k.stage < 2 ? ", a young one" : ""}. ${this.d.who || "You know this one."}`,
    );
    this.panel(
      `<div class="dtools"><button class="dtl" id="tp" aria-pressed="true">${ICON.pick}<span>Pick</span></button><button class="dtl" id="tb" aria-pressed="false">${ICON.brush}<span>Brush</span></button><div class="dpg"><i><b></b></i><span id="pgt">Rock left</span></div><button class="btn s" id="hp">Get help</button></div>`,
      "dock",
    );
    for (const [i, n] of [
      ["tp", "pick"],
      ["tb", "brush"],
    ])
      $(i).addEventListener("click", () => {
        g.snd.start();
        this.pick(n);
      });
    $("hp").addEventListener("click", () => {
      g.snd.start();
      this.help();
    });
    this.space();
    this.fit(innerWidth / innerHeight > 1 ? 0.9 : 1.12, 1.14);
    g.snd.play("note");
    this.tell(
      isTouch() ? "Drag to dig" : "Hold the mouse button to dig",
      (isTouch() ? "Two fingers turn the view. " : "The right button turns the view, the wheel zooms. ") +
        "The pick is fast, the brush is safe near bone.",
      7.5,
    );
  }
  pick(n) {
    this.tool = n;
    $("tp")?.setAttribute("aria-pressed", n == "pick");
    $("tb")?.setAttribute("aria-pressed", n == "brush");
    this.g.snd.play("ui");
  }
  /** Models of the two tools, so there's something to see at work. */
  tools() {
    const s = Math.max(0.3, Math.sqrt(this.Q.u)),
      M = (c, r = 0.8, m = 0) =>
        prep(new T.MeshStandardMaterial({ color: c, roughness: r, metalness: m }), "dummy"),
      add = (P, g, m, x, y, z, rz = 0) => {
        const q = new T.Mesh(g, m);
        q.position.set(x, y, z);
        q.rotation.z = rz;
        q.castShadow = true;
        P.add(q);
        return q;
      },
      wd = M("#8a5a33"),
      st = M("#8d9396", 0.42, 0.7),
      A = (this.mp = new T.Group()),
      B = (this.mb = new T.Group());
    add(A, new T.CylinderGeometry(0.02, 0.024, 0.62, 10), wd, 0.3, 0.2, 0, Math.PI / 2);
    const h = add(A, new T.CylinderGeometry(0.004, 0.034, 0.3, 8), st, 0, 0.07, 0, Math.PI);
    h.scale.z = 0.7;
    add(A, new T.BoxGeometry(0.07, 0.16, 0.05), st, 0, 0.27, 0);
    add(B, new T.CylinderGeometry(0.016, 0.024, 0.34, 10), M("#b5452e", 0.5), 0.12, 0.3, 0, -0.5);
    add(B, new T.BoxGeometry(0.15, 0.06, 0.04), st, 0.03, 0.13, 0);
    const br = add(B, new T.BoxGeometry(0.14, 0.12, 0.03), M("#d8c39a"), 0.03, 0.05, 0);
    br.scale.set(1, 1, 1);
    for (const q of [A, B]) {
      q.scale.setScalar(s * 1.15);
      q.visible = false;
      this.Q.grp.add(q);
    }
    const R = (this.cur = new T.Mesh(
      new T.RingGeometry(0.93, 1, 48).rotateX(-Math.PI / 2),
      new T.MeshBasicMaterial({
        color: "#ffd894",
        transparent: true,
        opacity: 0.75,
        depthTest: false,
        fog: false,
      }),
    ));
    R.visible = false;
    R.renderOrder = 6;
    this.Q.grp.add(R);
  }
  hit(e) {
    const r = [(e.x / innerWidth) * 2 - 1, 1 - (e.y / innerHeight) * 2];
    RC.setFromCamera(V.set(r[0], r[1], 0), this.g.E.cam);
    return this.Q.ray(RC.ray.origin, RC.ray.direction);
  }
  dig(dt) {
    const g = this.g,
      Q = this.Q,
      s = g.snd,
      k = 1 - Math.exp(-dt * 2.4),
      u = Q.u;
    g.E.hour = 9.35;
    this.orbit(k);
    if (this.settling > 0) this.settling -= dt;
    const P = this.dp || this.hv,
      p = P && !this.auto ? this.hit(P) : null,
      on = !!(this.dp && p && Math.abs(p.x) < Q.ax && Math.abs(p.z) < Q.az);
    this.cur.visible = !!p && !this.auto;
    if (p) {
      this.cur.position.set(p.x, p.y + 0.03 * u, p.z);
      this.cur.scale.setScalar(u * (this.tool == "pick" ? 0.52 : 0.48));
    }
    this.mp.visible = on && this.tool == "pick";
    this.mb.visible = on && this.tool == "brush";
    this.sw = (this.sw || 0) + dt;
    if (on) {
      const ri = this.a;
      if (this.tool == "pick") {
        const T0 = 0.24;
        this.mp.position.set(p.x, p.y + 0.02 * u, p.z);
        this.mp.rotation.set(0, ri, 0);
        const f = (this.sw % T0) / T0;
        this.mp.rotateZ(
          f < 0.55 ? -1.0 * Math.sin(((f / 0.55) * Math.PI) / 2) : -1.0 * (1 - ss(0.55, 0.95, f)),
        );
        if (this.sw >= T0) {
          this.sw %= T0;
          const w = Q.work(p.x, p.z, "pick", T0);
          s.play("pick", 1);
          if (w.vol > 1e-7) this.dust(p, w.vol, 1);
          if (w.chip) this.chip(w.chip);
        }
      } else {
        this.mb.position.set(
          p.x + Math.cos(ri) * Math.sin(this.sw * 13) * 0.13 * u,
          p.y + 0.02 * u,
          p.z - Math.sin(ri) * Math.sin(this.sw * 13) * 0.13 * u,
        );
        this.mb.rotation.set(0, ri, 0);
        this.mb.rotateZ(Math.cos(this.sw * 13) * 0.22);
        const w = Q.work(p.x, p.z, "brush", dt);
        if ((this.bs = (this.bs || 0) - dt) < 0) {
          this.bs = 0.24;
          s.play("brush");
          if (w.vol > 1e-7) this.dust(p, w.vol * 6, 0);
        }
      }
    } else if (!this.dp) this.sw = 0.13;
    if (this.auto) {
      const go = Q.helpers(dt * (calm() ? 3 : 1.25));
      if ((this.bs = (this.bs || 0) - dt) < 0 && go) {
        this.bs = 0.13;
        const i = Q.info.filter((q) => !q.gone),
          b = i[Math.floor(Math.random() * i.length)];
        s.play(Math.random() < 0.5 ? "pick" : "brush", 0.35, 2.5, Math.random() * 1.4 - 0.7);
        this.dust({ x: b.c.x, y: Q.y(b.c.x, b.c.z), z: b.c.z }, 0.004 * u * u * u * 20, 1);
      }
      if (!go) {
        this.auto = 0;
        this.cleared();
        return;
      }
    }
    if ((this.ck = (this.ck || 0) - dt) < 0) {
      this.ck = 0.35;
      const l = Q.left() / Q.total,
        b = $("dgp").querySelector(".dpg b");
      if (b) b.style.transform = `scaleX(${clamp(l, 0, 1)})`;
      const S = Q.seen((q) => q.g);
      for (const r in S)
        if (S[r] > 0.58 && !this["f_" + r]) {
          this["f_" + r] = 1;
          const [h, x] = FOUND[r].split("|");
          this.tell(h, x, 4.2);
          if (!this.auto) s.play("note");
        }
      if (this.k.look.length) {
        const N = Q.seen((q) => q.n + q.i + q.z);
        for (const m of this.A.marks) {
          const i = m.i;
          if (i.fl || !this.k.look.includes(i)) continue;
          const y = Q.y(m.p.x, m.p.z);
          if (y < m.p.y + 0.02 * u) {
            i.fl = 1;
            this.mat.userData.u.uHot.value.set(m.p.x, m.p.y, m.p.z, m.r * 2.6);
            this.hotT = 3.4;
            this.tell("Something’s wrong with this bone", "You mark it for the lab.", 3.8);
            s.play("clonk");
          }
        }
      }
      if (l < 0.07 && !this.auto && !this.dp) this.help(1);
    }
    if (this.hotT > 0 && (this.hotT -= dt) <= 0) this.mat.userData.u.uHot.value.w = 0;
  }
  dust(p, v, hard) {
    const g = this.g,
      Q = this.Q,
      u = Q.u,
      c = this.k.sand ? [0.44, 0.35, 0.23] : [0.33, 0.29, 0.23],
      n = clamp(Math.round((v / (u * u * u)) * 90), 1, 5);
    g.puffs.emit(p.x, p.y + 0.04 * u, p.z, n, {
      v: 0.7 * u,
      up: 0.7 * u,
      g: 0.6 * u,
      s: 0.32 * u,
      c,
      a: 0.13,
      t: 0.9,
    });
    if (hard)
      g.puffs.emit(p.x, p.y + 0.03 * u, p.z, 3, {
        v: 1.5 * u + 0.2,
        up: 2.0 * u + 0.3,
        g: 9,
        s: 0.055 * u,
        c: c.map((q) => q * 0.55),
        a: 0.95,
        t: 0.55,
        e: 0.05,
      });
  }
  /** The pick went into a bone. A fresh break is pale, so nobody will take it for an old one. */
  chip(c) {
    const u = this.mat.userData.u,
      n = (this.nc = (this.nc || 0) + 1);
    if (this.t - (this.ct || -9) < 1.2) return;
    this.ct = this.t;
    u.uChip.value[(n - 1) % 10].set(c.x, c.y, c.z, 0.05 * this.Q.u);
    this.g.snd.play("clonk");
    this.tell(
      "Crack. That was you.",
      n < 2
        ? "New breaks in old bone are pale, so nobody will mix them up with the real ones. Use the brush here."
        : "Use the brush near bone.",
      4.5,
    );
  }
  help(quiet) {
    if (this.auto) return;
    this.auto = 1;
    this.dp = null;
    if (!quiet) this.tell("A few friends climb into the pit", "Four hands are good. Twelve are better.", 3.5);
    const b = $("hp");
    if (b) b.disabled = true;
    $("dgp").classList.add("dbusy");
  }
  /** Everything is out. */
  cleared() {
    this.cur.visible = this.mp.visible = this.mb.visible = false;
    this.mat.userData.u.uDust.value = 0.45;
    this.Q.redo(0, 0, this.Q.nx - 1, this.Q.nz - 1);
    this.g.snd.play("year");
    clearTimeout(this.ft);
    $("dgf").classList.remove("on");
    this.st = "ask";
    this.si = -1;
    this.hv = null;
    this.next();
  }

  // ---- questions
  next() {
    this.si++;
    const q = this.steps[this.si],
      k = this.k,
      u = this.Q.u;
    this.ra = this.rp = 0;
    this.zm = 1;
    $("dgb").hidden = true;
    $("dgr").hidden = true;
    if (!q) return this.verdict();
    if (q.w == "field") {
      this.head("In the field", `Before you move a single bone. ${this.si + 1} of ${this.steps.length}`);
      this.ask(q);
      this.space();
      this.fit(0.92);
      if (this.si == 0) {
        const b =
          this.k.lay.arch > 0.3 && k.stage
            ? this.A.info.filter(
                (p) => !p.gone && (p.g == "neck" || p.g == "skull" || (p.n == "back vertebra" && p.i > 7)),
              )
            : null;
        if (b?.length) {
          let x = 0,
            z = 0;
          for (const p of b) {
            x += p.c.x;
            z += p.c.z;
          }
          this.gx = x / b.length;
          this.gz = z / b.length;
          this.gy = 0.2 * u;
          this.gd = Math.max((4.6 * u) / Math.min(1, this.free[2] / this.free[3]), this.gd * 0.42);
          this.ge = 1.05;
        }
      } else this.wall();
    } else if (q.w == "rings") {
      this.go(() => {
        this.studio();
        this.head(
          "In the lab",
          `The bones came here wrapped in plaster. ${this.si + 1} of ${this.steps.length}`,
        );
        this.show(null);
        this.slice(q);
        this.ask(q);
      });
    } else {
      const f = () => {
        this.studio();
        this.head(
          "In the lab",
          `${isTouch() ? "Drag to turn it, pinch to zoom." : "Drag to turn it, scroll to zoom."} ${this.si + 1} of ${this.steps.length}`,
        );
        this.show(q.i);
        this.ask(q);
      };
      this.lab ? f() : this.go(f);
    }
  }
  /** Looks at the side of the pit from close by, where the layers show. */
  wall() {
    const Q = this.Q,
      u = Q.u,
      { nx, nz } = Q;
    let b = null,
      v = 0;
    for (let i = Math.round(nx * 0.2); i < nx * 0.8; i += 2) {
      for (let j = Math.round(nz * 0.5); j > 4; j--) {
        const k = j * nx + i;
        if (Q.h0[k] - Q.h[k] > 0.55 * Q.D && Q.h0[k - 3 * nx] - Q.h[k - 3 * nx] < 0.25 * Q.D) {
          const s = 1 - Math.abs(i / nx - 0.5) + (j / nz) * 0.4;
          if (s > v) {
            v = s;
            b = Q.at(i, j - 2);
          }
          break;
        }
      }
    }
    if (!b) b = [0, -Q.az * 0.6];
    this.gx = b[0];
    this.gz = b[1];
    this.gy = 0.55 * Q.D;
    this.ga = 0.12;
    this.ge = 0.36;
    this.gd = (2.7 * u) / Math.min(1, this.free[2] / this.free[3]);
  }
  ask(q) {
    const src = q.s && SRC[q.s];
    this.panel(
      `<h3>${esc(q.t)}</h3><p class="dqq">${esc(q.q)}</p><div class="dq">${q.a.map((a, i) => `<button data-i="${i}">${esc(a)}</button>`).join("")}</div><div class="dqx" hidden><p></p>${src ? `<small>Source: <a href="${src[1]}" target="_blank" rel="noopener">${esc(src[0])}</a>${q.s2 && SRC[q.s2] ? `, <a href="${SRC[q.s2][1]}" target="_blank" rel="noopener">${esc(SRC[q.s2][0])}</a>` : ""}</small>` : ""}<button class="btn" id="qn">Next</button></div>`,
    );
    const P = $("dgp"),
      B = [...P.querySelectorAll(".dq button")];
    for (const b of B)
      b.addEventListener("click", () => {
        const i = +b.dataset.i,
          s = this.g.snd;
        s.start();
        const right = i == q.ok;
        if (right) this.ok++;
        s.play(right ? "note" : "ui");
        B.forEach((c, j) => {
          c.disabled = true;
          c.className = j == q.ok ? "ok" : j == i ? "no" : "mut";
        });
        P.querySelector(".dqx").hidden = false;
        P.querySelector(".dqx p").innerHTML = `<b>${right ? "Yes." : "Not quite."}</b> ${esc(q.x)}`;
        this.notes.push(q.n);
        const n = $("qn");
        n.addEventListener("click", () => {
          s.play("ui");
          this.next();
        });
        n.focus({ preventScroll: true });
        this.space();
        P.scrollTo?.({ top: P.scrollHeight, behavior: calm() ? "auto" : "smooth" });
      });
  }
  /** The slice of bone, with the middle eaten away. */
  slice(q) {
    const c = $("dgr"),
      r = this.k.rings;
    c.hidden = false;
    const m = drawRings(
        c,
        r.map((q) => ({ ...q, closed: true })),
        { n: clamp(r.length + 1, 5, 41) },
      ),
      x = c.getContext("2d"),
      R = q.lost ? m.rad[q.lost - 1] : m.S * 0.06;
    x.save();
    x.beginPath();
    for (let i = 0; i <= 90; i++) {
      const a = (i / 90) * 6.2832,
        l = R * (1 + 0.05 * Math.sin(a * 3 + 1) + 0.04 * Math.sin(a * 7) + 0.03 * Math.sin(a * 13 + 2));
      x[i ? "lineTo" : "moveTo"](m.c + Math.cos(a) * l, m.c + Math.sin(a) * l);
    }
    x.closePath();
    x.fillStyle = "#1c130c";
    x.fill();
    x.clip();
    const h = (a, b) => {
      const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
      return s - Math.floor(s);
    };
    for (let i = 0; i < (R * R) / 60; i++) {
      const a = h(i, 1) * 6.283,
        l = Math.sqrt(h(i, 2)) * R;
      x.fillStyle = `rgba(${(120 + 60 * h(i, 3)) | 0},${(92 + 44 * h(i, 3)) | 0},62,${0.1 + 0.55 * (l / R) ** 3})`;
      x.beginPath();
      x.arc(m.c + Math.cos(a) * l, m.c + Math.sin(a) * l, 2 + 4 * h(i, 4), 0, 7);
      x.fill();
    }
    x.restore();
  }

  // ---- the lab and the museum: rooms of their own
  studio() {
    if (this.lab) return;
    const S = (this.lab = new T.Scene());
    this.lab = {
      scene: S,
      cam: new T.PerspectiveCamera(28, 1, 0.01, 200),
      bg: [15 / 255, 19 / 255, 20 / 255],
      glow: new T.Vector4(0.4, 0.55, 0.5, 0.5),
      vis: 1,
      shR: 1,
    };
    S.environment = room(this.g.E).texture;
    S.environmentIntensity = 0.55;
    const K = (this.kl = new T.DirectionalLight("#fff0dc", 4.4));
    K.castShadow = true;
    K.shadow.mapSize.setScalar(this.g.E.o.sh > 1024 ? 2048 : 1024);
    K.shadow.radius = 2.2;
    this.rim = new T.DirectionalLight("#9ad6ea", 2.2);
    S.add(K, K.target, this.rim, this.rim.target, new T.HemisphereLight("#b4cbd6", "#4a4432", 0.85));
    this.piv = new T.Group();
    S.add(this.piv);
  }
  show(i) {
    const P = this.piv;
    P.clear();
    this.obj?.g.dispose();
    this.om?.dispose();
    this.obj = null;
    if (!i) return;
    const k = this.k,
      B = bench(this.S, { ...i }, { len: k.len, young: this.young });
    if (!B) return;
    this.obj = B;
    const m = (this.om = fossil(B.s, B.marks));
    m.userData.u.uDust.value = 0.1;
    const M = new T.Mesh(B.g, m);
    M.castShadow = M.receiveShadow = true;
    P.add(M);
    this.or = Math.min(B.marks[0].r * 8.5, B.g.boundingSphere.radius * 1.05);
    this.ra = -0.35;
    this.rp = 0.18;
    this.t0 = this.t;
  }
  bench(dt) {
    const L = this.lab,
      c = L.cam,
      [l, t, w, h] = this.free,
      W = innerWidth,
      H = innerHeight;
    c.aspect = W / H;
    L.glow.set((l + w / 2) / W, 1 - (t + h / 2) / H, (0.55 * w) / W, (0.55 * h) / H);
    if (this.hall) {
      this.tour(dt);
      return;
    }
    if (!this.obj) {
      c.updateProjectionMatrix();
      return;
    }
    const f = 28,
      tn = Math.tan((f * Math.PI) / 360),
      d = (this.or / ((tn * Math.min(w, h * 1.5)) / H)) * this.zm,
      q = 1 - Math.exp(-dt * 9);
    if (!this.held && !calm()) this.ra += Math.cos((this.t - this.t0) * 0.55) * 0.055 * dt;
    this.pa = lerp(this.pa ?? 0, this.ra, q);
    this.pp = lerp(this.pp ?? 0, this.rp, q);
    this.piv.rotation.set(this.pp, this.pa, 0, "XYZ");
    c.near = d * 0.05;
    c.far = d * 8;
    this.aim(c, 0, 0, d, 0, 0, 0, f);
    const R = this.or * 1.3,
      K = this.kl,
      s = K.shadow.camera;
    L.shR = R;
    K.target.position.set(0, 0, 0);
    K.position.set(-1.1 * R, 1.9 * R, 1.7 * R);
    s.left = s.bottom = -R * 1.4;
    s.right = s.top = R * 1.4;
    s.near = R * 0.1;
    s.far = R * 6;
    s.updateProjectionMatrix();
    K.shadow.bias = -0.0004;
    K.shadow.normalBias = R * 0.004;
    this.rim.position.set(1.6 * R, 0.5 * R, -1.8 * R);
    // a scale that stays honest while you zoom
    const px = H / (2 * d * tn),
      o = [0.005, 0.01, 0.02, 0.05, 0.1, 0.2, 0.5].find((v) => v * px > 54) || 0.5,
      b = $("dgb");
    b.hidden = false;
    b.style.width = o * px + "px";
    b.style.left = l + w / 2 - (o * px) / 2 + "px";
    b.style.top = t + h - 26 + "px";
    const tx = o < 0.01 ? "5 mm" : Math.round(o * 100) + " cm";
    if (this.bt != tx) b.firstElementChild.textContent = this.bt = tx;
  }

  // ---- the verdict
  verdict() {
    const k = this.k,
      O = options(k);
    this.studio();
    this.mount();
    this.head("What killed you?", "You know what you know. Now decide.");
    this.panel(
      `<h3>What the bones told you</h3><ul class="dnb">${this.notes.map((n) => `<li>${esc(n)}</li>`).join("")}</ul><p class="dqq">So how did you die?</p><div class="dq two">${O.map((o) => `<button data-k="${o}">${WHY[o]}</button>`).join("")}</div>`,
    );
    const P = $("dgp"),
      B = [...P.querySelectorAll(".dq button")];
    for (const b of B) b.addEventListener("click", () => this.answer(b.dataset.k));
    this.space();
  }
  answer(w) {
    const k = this.k,
      j = judge(k, w),
      s = this.g.snd,
      n = this.steps.length,
      src = j.s && SRC[j.s];
    this.pickd = w;
    this.gr = j.g;
    s.start();
    s.play(j.g > 1 ? "year" : "note");
    this.panel(
      `<small class="dbig">${WHY[w]}</small><h3>${j.h}</h3><p>${j.x}</p>${src ? `<small>Source: <a href="${src[1]}" target="_blank" rel="noopener">${esc(src[0])}</a></small>` : ""}<p class="mut">You read ${this.ok} of ${n} clues right.</p><div class="dq"><button class="btn" id="tr">What really happened?</button></div>`,
    );
    $("tr").addEventListener("click", () => {
      s.play("ui");
      this.head("What really happened", "No scientist will ever read this. Only you know.");
      this.panel(
        `<h3>${WHY[k.why]}${k.full ? `, in year ${k.years}` : ""}</h3><p>${esc(k.story)}</p><p class="mut">${w == k.why ? "You got it." : k.sup[k.why] < 2 ? "The bones couldn’t have told you." : "It was there in the bones."}</p><button class="btn" id="mu">Put it in the museum</button>`,
      );
      $("mu").addEventListener("click", () => {
        s.play("ui");
        this.museum();
      });
      this.space();
    });
    this.space();
  }
  /** The skeleton on its feet again. Copies fill the gaps. */
  mount() {
    if (this.hall) return;
    const k = this.k,
      B = this.S.bones,
      qz = (a) => new T.Quaternion().setFromAxisAngle(V.set(0, 0, 1), a),
      qy = (a) => new T.Quaternion().setFromAxisAngle(V.set(0, 1, 0), a),
      arr = (q) => [q.x, q.y, q.z, q.w],
      P = {},
      kl = 1 + 0.2 * this.young,
      D = (p, c) => [B[c][1][0] - B[p][1][0], B[c][1][1] - B[p][1][1]],
      Y = (a, s) => {
        let y = B["legup" + s][1][1];
        [
          ["legup", "leglo"],
          ["leglo", "legmt"],
          ["legmt", "legft"],
        ].forEach(([p, c], i) => {
          const [dx, dy] = D(p + s, c + s);
          y += (dx * Math.sin(a[i]) + dy * Math.cos(a[i])) * (i ? kl : kl);
        });
        return y;
      };
    // one foot in front of the other, both on the ground
    const f = [0.3, 0.16, 0.02],
      b = [-0.24, -0.2, -0.3],
      y = Math.max(Y(f, "L"), Y(b, "R")),
      fix = (a, s) => {
        let lo = -0.9,
          hi = 0.9;
        const y0 = Y(a, s);
        if (Math.abs(y0 - y) < 1e-4) return;
        const g = (t) => Y([a[0] + t, a[1] - t * 0.6, a[2]], s) - y;
        for (let i = 0; i < 40; i++) {
          const m = (lo + hi) / 2;
          Math.sign(g(m)) == Math.sign(g(hi)) ? (hi = m) : (lo = m);
        }
        const t = (lo + hi) / 2;
        if (Math.abs(g(t)) < 0.02) {
          a[0] += t;
          a[1] -= t * 0.6;
        }
      };
    fix(f, "L");
    fix(b, "R");
    for (const [a, s] of [
      [f, "L"],
      [b, "R"],
    ]) {
      P["legup" + s] = arr(qz(a[0]));
      P["leglo" + s] = arr(qz(a[1]));
      P["legmt" + s] = arr(qz(a[2]));
      P["legft" + s] = arr(qz(0));
    }
    P.hips = P.chest = [0, 0, 0, 1];
    ["neck1", "neck2", "head"].forEach((n, i) => (P[n] = arr(qy(0.09 * (i + 1)))));
    P.jaw = arr(qy(0.27).multiply(qz(-0.2)));
    ["tail1", "tail2", "tail3", "tail4"].forEach(
      (n, i) => (P[n] = arr(qy([0.03, 0.09, 0.17, 0.27][i]).multiply(qz(-0.015 * (i + 1))))),
    );
    const A = (this.hall = assemble(this.S, {
        len: k.len,
        pose: P,
        young: this.young,
        miss: { loss: k.loss, keep: k.keep, cast: 1 },
        inj: k.inj,
        seed: k.seed,
      })),
      m = (this.om2 = fossil(A.s, A.marks));
    m.userData.u.uDust.value = 0;
    m.envMapIntensity = 1;
    const g = this.piv;
    g.clear();
    g.rotation.set(0, 0, 0);
    const M = new T.Mesh(A.g, m);
    M.castShadow = M.receiveShadow = true;
    g.add(M);
    const s = A.s,
      st = prep(new T.MeshStandardMaterial({ color: "#1c1f20", roughness: 0.5, metalness: 0.8 }), "dummy"),
      rod = (x, y, z) => {
        const q = new T.Mesh(new T.CylinderGeometry(0.022 * s, 0.022 * s, y, 10), st);
        q.position.set(x, y / 2, z);
        q.castShadow = true;
        g.add(q);
      };
    const by = (n) => A.info.find((p) => p.n == n && p.i == (n == "back vertebra" ? 8 : 2)),
      h1 = by("hip vertebra"),
      h2 = by("back vertebra");
    for (const h of [h1, h2]) if (h?.c) rod(h.c.x, h.c.y - 0.12 * s, h.c.z);
    const F = new T.Mesh(
      new T.CircleGeometry(1, 72).rotateX(-Math.PI / 2),
      prep(
        new T.MeshStandardMaterial({ color: "#2b2d2a", roughness: 0.75, transparent: true }),
        "hall",
        (q) => {
          q.vertexShader = q.vertexShader
            .replace("#include <common>", "#include <common>\nvarying vec2 vF;")
            .replace("#include <begin_vertex>", "#include <begin_vertex>\nvF=position.xz;");
          q.fragmentShader = q.fragmentShader
            .replace("#include <common>", "#include <common>\nvarying vec2 vF;")
            .replace(
              "#include <opaque_fragment>",
              "diffuseColor.a*=smoothstep(1.,.45,length(vF));\n#include <opaque_fragment>",
            );
        },
      ),
    );
    F.scale.setScalar(k.len * 0.86);
    F.position.x = -0.8 * s;
    F.receiveShadow = true;
    g.add(F);
    const you = person(true);
    you.position.set(A.box[1] + 0.55 + 0.25 * s, 0, 0.35 * s + 0.35);
    you.rotation.y = Math.PI - 0.25;
    g.add(you);
    this.top = Math.max(1.78, A.box[3]);
    this.sx = [A.box[0], you.position.x + 0.4];
    this.ra = 0.72;
    this.rp = 0;
    this.zm = 1;
    this.pa = 1.15;
    this.t0 = this.t;
    this.obj = null;
  }
  tour(dt) {
    const L = this.lab,
      c = L.cam,
      [, , w, h] = this.free,
      H = innerHeight,
      f = 28,
      tn = Math.tan((f * Math.PI) / 360),
      q = 1 - Math.exp(-dt * 4),
      x = (this.sx[0] + this.sx[1]) / 2,
      hx = (this.sx[1] - this.sx[0]) / 2;
    if (!this.held && !calm()) this.ra += Math.cos((this.t - this.t0) * 0.16 + 1.9) * 0.045 * dt;
    this.pa = lerp(this.pa, this.ra, q);
    this.pp = lerp(this.pp ?? 0, this.rp, q);
    const wd = Math.abs(Math.cos(this.pa)) * hx + Math.abs(Math.sin(this.pa)) * 1.2,
      d =
        (Math.max(wd / ((tn * w) / H), (this.top * 0.62) / ((tn * h) / H)) * 1.03 +
          hx * Math.abs(Math.sin(this.pa)) * 0.42) *
        this.zm;
    this.dd = lerp(this.dd ?? d, d, q);
    c.near = 0.05;
    c.far = 200;
    this.aim(c, this.pa, clamp(0.1 + this.pp, 0.02, 1.1), this.dd, x, this.top * 0.47, 0, f);
    const R = hx * 1.12,
      K = this.kl,
      s = K.shadow.camera;
    L.shR = R;
    K.target.position.set(x, 0, 0);
    K.position.set(x - R * 0.7, R * 2.1, R * 1.1);
    s.left = s.bottom = -R * 1.1;
    s.right = s.top = R * 1.1;
    s.near = 0.1;
    s.far = R * 6;
    s.updateProjectionMatrix();
    K.shadow.bias = -0.0005;
    K.shadow.normalBias = R * 0.003;
    this.rim.position.set(x + R, R * 0.8, -R * 1.5);
    this.rim.target.position.set(x, this.top * 0.4, 0);
  }
  museum() {
    const k = this.k,
      g = this.g,
      L = label(k, this.pickd, k.found);
    this.pinned = 1;
    this.head("You, on your feet again", "Every famous one has a nickname. SUE, Stan, Scotty.");
    this.panel(
      `<label class="dnm">Your nickname<input type="text" id="nm" maxlength="24" autocomplete="off" spellcheck="false" value="${esc(k.name)}" placeholder="Type one"></label><h3 id="nl"></h3><p class="dsp"><i>Tyrannosaurus rex</i>, ${k.no}</p><dl class="dml">${L.map(([a, b]) => `<dt>${a}</dt><dd>${esc(b)}</dd>`).join("")}</dl><button class="btn" id="fin">${esc(this.d.after || "Done")}</button>`,
    );
    const i = $("nm"),
      h = $("nl"),
      up = () => {
        h.textContent = i.value.trim() || "No name yet";
      };
    up();
    i.addEventListener("input", up);
    i.addEventListener("keydown", (e) => {
      if (e.key == "Enter") i.blur();
    });
    $("fin").addEventListener("click", () => {
      const n = i.value.trim();
      this.life.name = n;
      this.life.why = this.pickd;
      if (this.life.kg == null) this.life.len = +k.len.toFixed(2);
      g.store();
      g.snd.play("ui");
      this.end();
    });
    g.snd.play("year");
    this.space();
  }
  /** Small signs next to the old wounds, in the museum. */
  pins() {
    const e = $("dgl");
    if (!e) return;
    if (!this.pinned || !this.hall) {
      if (e.childElementCount) e.innerHTML = "";
      return;
    }
    const M = this.hall.marks.filter((m) => this.k.look.includes(m.i)).slice(0, 4);
    if (e.childElementCount != M.length)
      e.innerHTML = M.map(
        (m) =>
          `<span><i></i><b>${esc(m.i.st == 2 && !m.i.act ? (m.i.f ? "Infected bite" : m.i.m == "blow" ? "Healed break" : m.i.m == "stab" ? "Healed hole" : "Healed bite") : m.i.m == "blow" ? "Broken" : m.i.m == "stab" ? "Hole" : m.i.act ? "Infected bite" : "Tooth marks")}</b></span>`,
      ).join("");
    const c = this.lab.cam,
      W = innerWidth,
      H = innerHeight,
      [l, t, w, h] = this.free;
    const A = M.map((m) => {
      V.copy(m.p).project(c);
      return [(V.x * 0.5 + 0.5) * W, (0.5 - V.y * 0.5) * H];
    });
    M.forEach((m, i) => {
      const s = e.children[i],
        [x, y] = A[i],
        on = x > l + 8 && x < l + w - 8 && y > t && y < t + h;
      s.style.display = on ? "" : "none";
      const e2 =
        x > l + w - 130 ||
        (x > l + 130 &&
          A.some(
            ([a, b], j) => j != i && Math.abs(b - y) < 27 && a - x < 150 && (a > x || (a == x && j > i)),
          ));
      s.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)${e2 ? " translateX(-100%)" : ""}`;
      s.className = e2 ? "l" : "";
    });
  }

  // ---- screen
  head(t, p) {
    $("dgt").innerHTML = `<h2>${esc(t)}</h2><p>${esc(p)}</p>`;
  }
  panel(h, c = "") {
    const p = $("dgp");
    p.hidden = false;
    p.className = "dgp " + c;
    p.innerHTML = h;
    p.scrollTop = 0;
    if (!c) p.focus({ preventScroll: true });
    this.fr = 0;
  }
  /** A short message at the top of the pit. A newer one replaces it. */
  tell(h, x, s = 4) {
    const e = $("dgf");
    if (!e) return;
    e.innerHTML = `<b>${esc(h)}</b><span>${esc(x)}</span>`;
    e.classList.add("on");
    clearTimeout(this.ft);
    this.ft = setTimeout(() => e.classList.remove("on"), s * 1000);
  }
  /** Through black to another room. */
  go(f) {
    const e = $("dig");
    e.classList.add("dk");
    $("dgp").hidden = true;
    clearTimeout(this.gt);
    this.gt = setTimeout(
      () => {
        if (this.dead) return;
        $("dgf").classList.remove("on");
        f();
        this.fr = 0;
        this.space();
        setTimeout(() => e.classList.remove("dk"), 60);
      },
      calm() ? 40 : 420,
    );
  }
  input() {
    const s = $("dgs"),
      P = this.ptr,
      xy = (e) => ({ x: e.clientX, y: e.clientY }),
      two = () => {
        const [a, b] = [...P.values()];
        return { d: Math.hypot(a.x - b.x, a.y - b.y), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      },
      turn = (x, y) => {
        if (this.st == "dig") {
          this.ra -= x * 0.006;
          this.rp = clamp(this.rp + y * 0.004, 0.35 - this.ge, 1.45 - this.ge);
        } else if (this.lab && !this.hall) {
          this.ra += x * 0.009;
          this.rp = clamp(this.rp + y * 0.009, -1.5, 1.5);
        } else if (this.hall) {
          this.ra -= x * 0.007;
          this.rp = clamp(this.rp + y * 0.004, -0.08, 0.9);
        } else {
          this.ra -= x * 0.005;
          this.rp = clamp(this.rp + y * 0.004, 0.25 - this.ge, 1.45 - this.ge);
        }
      };
    s.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      this.g.snd.start();
      try {
        s.setPointerCapture(e.pointerId);
      } catch (q) {}
      P.set(e.pointerId, xy(e));
      if (P.size == 2) {
        this.dp = null;
        this.pz = two();
      } else if (P.size == 1) {
        this.held = 1;
        const rot = this.st != "dig" || e.button || e.ctrlKey;
        this.rot = rot;
        if (!rot && !this.auto) this.dp = xy(e);
      }
      document.activeElement?.blur?.();
    });
    s.addEventListener("pointermove", (e) => {
      const p = P.get(e.pointerId);
      if (!p) {
        this.hv = e.pointerType == "touch" ? null : xy(e);
        return;
      }
      const x = e.clientX - p.x,
        y = e.clientY - p.y;
      p.x = e.clientX;
      p.y = e.clientY;
      if (P.size == 2) {
        const n = two(),
          o = this.pz;
        if (o) {
          this.zm = clamp((this.zm * o.d) / Math.max(20, n.d), 0.32, 2);
          turn(n.x - o.x, n.y - o.y);
        }
        this.pz = n;
      } else if (this.rot) turn(x, y);
      else if (this.dp) this.dp = xy(e);
    });
    const up = (e) => {
      P.delete(e.pointerId);
      if (!P.size) {
        this.held = 0;
        this.dp = null;
        this.pz = null;
        if (e.pointerType == "touch") this.hv = null;
      } else {
        this.pz = null;
        this.dp = null;
        this.rot = 1;
      }
    };
    s.addEventListener("pointerup", up);
    s.addEventListener("pointercancel", up);
    s.addEventListener("contextmenu", (e) => e.preventDefault());
    s.addEventListener("pointerleave", () => {
      this.hv = null;
    });
    s.addEventListener(
      "wheel",
      (e) => {
        e.preventDefault();
        this.zm = clamp(this.zm * (1 + Math.sign(e.deltaY) * 0.09), 0.32, 2);
      },
      { passive: false },
    );
  }
  key(c) {
    if (this.st == "bury") {
      if (c == "Escape" || c == "Space" || c == "Enter") this.skip = 1;
      return;
    }
    if (this.st == "dig") {
      if (c == "Digit1" || c == "KeyP") this.pick("pick");
      if (c == "Digit2" || c == "KeyB") this.pick("brush");
    }
    if (c == "Escape") this.end();
  }
  end() {
    if (this.dead) return;
    this.dead = true;
    clearTimeout(this.gt);
    clearTimeout(this.ft);
    const e = $("dig");
    e?.classList.add("dk");
    setTimeout(
      () => {
        this.off();
        this.done();
      },
      calm() ? 40 : 420,
    );
  }
  off() {
    const g = this.g,
      E = g.E,
      w = this.was;
    if (this.hid) for (const q of this.hid) q.visible = true;
    if (this.rig) {
      if (this.own) {
        this.rig.root.removeFromParent();
        this.rig.dispose();
      } else this.home?.add(this.rig.root);
    }
    this.Q?.off();
    this.A?.g.dispose();
    this.mat?.dispose();
    for (const q of [this.obj?.g, this.om, this.hall?.g, this.om2]) q?.dispose();
    this.lab?.scene.traverse((o) => {
      if (o.isMesh) {
        o.geometry.dispose();
        o.material.dispose?.();
      }
    });
    if (this.kl?.shadow.map) this.kl.shadow.map.dispose();
    this.lab = null;
    E.hour = w.hour;
    E.storm = w.storm;
    E.stormT = w.stormT;
    E.envT = 0;
    E.fade = 0;
    Object.assign(E.cam, { fov: w.fov, near: w.near, far: w.far });
    E.cam.updateProjectionMatrix();
    g.free = w.free;
    g.ui.root.innerHTML = "";
  }
}
