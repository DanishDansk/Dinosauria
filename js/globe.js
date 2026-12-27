// The globe of 66 million years ago, and the chart that shows how sure the dates are.
import { clamp, lerp, damp, ss, $, esc } from "./util.js";
import { Flat, slide, note, seg, inl, TAU } from "./stages1.js";
import { SITES } from "./animals2.js";
import { ANIMALS } from "./animals.js";
import { thumb } from "./figures.js";
import { Studio, bodyMass, size } from "./studio.js";
const RD = Math.PI / 180,
  V = (la, lo) => {
    const a = la * RD,
      o = lo * RD,
      c = Math.cos(a);
    return [c * Math.cos(o), c * Math.sin(o), Math.sin(a)];
  };
let W;
/** Coastlines and plate motions: [plate, age, points] and one turn (quaternion) per plate for every six million years. */
async function world() {
  if (W) return W;
  const j = await (await fetch("assets/co_world.json")).json(),
    P = {};
  let n = 0;
  for (const k in j.rot) {
    const a = j.rot[k],
      q = [];
    for (let i = 0; i < a.length; i += 4) {
      const v = [a[i], a[i + 1], a[i + 2], a[i + 3]],
        l = Math.hypot(...v) || 1;
      q.push(v.map((u) => u / l));
    }
    P[k] = { q, m: new Float32Array(9) };
  }
  const poly = (L) =>
    L.map(([p, b, a]) => {
      const o = new Float32Array((a.length / 2) * 3);
      for (let i = 0; i < a.length / 2; i++) o.set(V(a[i * 2] / 10, a[i * 2 + 1] / 10), i * 3);
      return { p: P[p], b, v: o };
    });
  return (W = {
    P,
    step: j.t[1],
    land: poly(j.land),
    shelf: poly(j.shelf),
    pin: Object.fromEntries(Object.entries(j.pins).map(([k, [p, a, b]]) => [k, { p: P[p], v: V(a, b) }])),
  });
}
/** Turn every plate to where it was t million years ago. */
function turn(w, t) {
  const f = clamp(t / w.step, 0, 11),
    i = Math.min(10, Math.floor(f)),
    u = f - i;
  for (const k in w.P) {
    const { q, m } = w.P[k],
      a = q[i],
      b = q[i + 1];
    let c0 = lerp(a[0], b[0], u),
      x = lerp(a[1], b[1], u),
      y = lerp(a[2], b[2], u),
      z = lerp(a[3], b[3], u);
    const l = Math.hypot(c0, x, y, z);
    c0 /= l;
    x /= l;
    y /= l;
    z /= l;
    m[0] = 1 - 2 * (y * y + z * z);
    m[1] = 2 * (x * y - c0 * z);
    m[2] = 2 * (x * z + c0 * y);
    m[3] = 2 * (x * y + c0 * z);
    m[4] = 1 - 2 * (x * x + z * z);
    m[5] = 2 * (y * z - c0 * x);
    m[6] = 2 * (x * z - c0 * y);
    m[7] = 2 * (y * z + c0 * x);
    m[8] = 1 - 2 * (x * x + y * y);
  }
}
const mv = (m, v) => [
  m[0] * v[0] + m[1] * v[1] + m[2] * v[2],
  m[3] * v[0] + m[4] * v[1] + m[5] * v[2],
  m[6] * v[0] + m[7] * v[1] + m[8] * v[2],
];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
// which big hunters ran each place: 0 tyrannosaurs, 1 the southern short-faced or big-clawed ones, 2 none known
const BOSS = { hc: 0, nm: 0, ca: 2, pa: 1, mg: 1, mo: 1, ind: 1, ro: 2, be: 2, am: 0, ga: 0, go: 0, an: 2 },
  BC = ["#f0b64a", "#e06a4c", "#a9b7b4"],
  WHO = {
    hc: "T. rex, with Nanotyrannus in second place.",
    nm: "T. rex again. This was the southern end of its range.",
    ca: "Nobody knows. Only a few dinosaur bones have come out of this sea floor. Here’s one of the animals we do know.",
    pa: "Carnotaurus, and the big-clawed Joaquinraptor.",
    mg: "Majungasaurus, and nothing else its size.",
    mo: "Chenanisaurus.",
    ind: "Rajasaurus and several short-faced relatives.",
    ro: "No big meat-eating dinosaur has ever been found. The job may have gone to a giant flying reptile, Hatzegopteryx. Here’s what there was to hunt.",
    be: "Only scraps. Europe’s hunters are badly known. What we do have is this little bird.",
    am: "Tyrannosaurs. So far mostly their teeth. Here’s what there was to hunt.",
    ga: "Qianzhousaurus and a short-snouted relative.",
    go: "Tarbosaurus, T. rex’s closest big cousin.",
    an: "Nothing T. rex-sized. A few smaller hunters lived nearby. The best-known animal from here is this bird.",
  };
// the hunter to bring out first when the question is who was in charge
const TOP = {
    hc: "rex",
    nm: "rex",
    pa: "carno",
    mg: "majun",
    mo: "chena",
    ind: "rajas",
    ga: "qianz",
    go: "tarbo",
  },
  BG = "#0d1216",
  AR = (d) =>
    `<svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="${d < 0 ? "M12.5 4 6.5 10l6 6" : "M7.5 4l6 6-6 6"}" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  short = (a) => a.n.replace("Tyrannosaurus rex", "T. rex");
export class GlobeS extends Flat {
  constructor(...a) {
    super(...a);
    this.la = 30;
    this.lo = -60;
    this.z = 1;
    this.T = 66;
    this.now = 66;
    this.sel = null;
    this.R = 100;
    this.k = 0;
    const E = (c, h = "") => {
      const d = document.createElement("div");
      d.className = c;
      d.innerHTML = h;
      this.el.append(d);
      return d;
    };
    this.pd = E("pins gl");
    SITES.forEach((s) => {
      const b = document.createElement("button");
      b.innerHTML = `<i></i><span>${esc(s.n)}</span>`;
      b.setAttribute("aria-label", s.n + ", " + s.c);
      b.onclick = () => this.pick(s.id, 1);
      this.pd.append(b);
      s.el = b;
      s.st = "";
    });
    // the animal that's out: its name on the stage, and its picture while the 3D one is on its way
    this.ph = E("gph");
    this.tg = E(
      "gd",
      `<b role="status"></b><span></span><div class="seg"><button class="ar" data-d="-1" aria-label="Previous animal">${AR(-1)}</button><button class="ar" data-d="1" aria-label="Next animal">${AR(1)}</button><button class="pg">All about it</button></div>`,
    );
    this.ph.hidden = this.tg.hidden = true;
    for (const b of this.tg.querySelectorAll(".ar"))
      b.onclick = () => {
        this.click();
        this.animal(this.i + +b.dataset.d);
      };
    this.tg.querySelector(".pg").onclick = () => {
      this.click();
      const C = this.C;
      if (this.p.pins) C.mem = [C.i, this.sel, this.i];
      C.go("a:" + this.A.id);
    };
    this.c.addEventListener(
      "wheel",
      (e) => {
        if (!this.over(e.offsetX, e.offsetY)) return;
        e.preventDefault();
        this.st.zoom = clamp(this.st.zoom * (1 + Math.sign(e.deltaY) * 0.08), 0.45, 1.5);
      },
      { passive: false },
    );
    // you can also start turning the globe on a pin; only a tap that stays put counts as a tap
    let Q = null;
    const pd = this.pd;
    pd.addEventListener("pointerdown", (e) => {
      Q = { id: e.pointerId, x: e.clientX, y: e.clientY, m: 0 };
    });
    pd.addEventListener("pointermove", (e) => {
      if (!Q || Q.id != e.pointerId || !e.buttons) return;
      const dx = e.clientX - Q.x,
        dy = e.clientY - Q.y;
      Q.m += Math.hypot(dx, dy);
      Q.x = e.clientX;
      Q.y = e.clientY;
      if (Q.m > 7) {
        try {
          e.target.setPointerCapture(e.pointerId);
        } catch (q) {}
        this.side = false;
        this.drag(0, 0, dx, dy);
      }
    });
    pd.addEventListener(
      "click",
      (e) => {
        const m = Q && Q.m;
        Q = null;
        if (m > 9 && e.detail) {
          e.stopPropagation();
          e.preventDefault();
        }
      },
      true,
    );
    // two fingers on the animal zoom
    const F = new Map(),
      c = this.c;
    c.addEventListener("pointerdown", (e) => F.set(e.pointerId, [e.offsetX, e.offsetY]));
    c.addEventListener("pointermove", (e) => {
      const o = F.get(e.pointerId);
      if (!o) return;
      if (F.size == 2 && this.side && this.A) {
        const q = [...F].find(([k]) => k != e.pointerId)[1],
          a = Math.hypot(o[0] - q[0], o[1] - q[1]),
          b = Math.hypot(e.offsetX - q[0], e.offsetY - q[1]);
        this.st.zoom = clamp((this.st.zoom * a) / Math.max(b, 1), 0.45, 1.5);
      }
      F.set(e.pointerId, [e.offsetX, e.offsetY]);
    });
    for (const n of ["pointerup", "pointercancel"]) c.addEventListener(n, (e) => F.delete(e.pointerId));
    world()
      .then((w) => {
        this.w0 = w;
        turn(w, this.now);
        if (this.want) {
          const k = this.want;
          this.want = null;
          this.pick(...k);
        }
      })
      .catch(() => (this.bad = 1));
  }
  off() {
    this.st?.off();
    this.pd.remove();
    this.tg.remove();
    this.ph.remove();
    $("les")?.classList.remove("see");
    super.off();
  }
  click() {
    const s = this.C.g.snd;
    s.start();
    s.play("ui");
  }
  set(p) {
    this.p = p;
    this.T = p.t ?? 66;
    this.cx.innerHTML = "";
    this.z1 = p.z || 1;
    if (p.at) {
      this.to = [...p.at];
      this.hold = 0;
    }
    this.boom = 0;
    this.pd.classList.toggle("off", !p.pins);
    this.info = null;
    this.sel = null;
    for (const s of SITES) s.el.classList.remove("on");
    const m = this.C.mem;
    this.C.mem = null;
    if (p.pins && !p.boom && !p.two) {
      const r = document.createElement("div");
      r.className = "seg";
      r.innerHTML = '<button data-k="-1">Previous place</button><button data-k="1">Next place</button>';
      r.onclick = (e) => {
        const b = e.target.closest("button");
        if (!b) return;
        const i = SITES.findIndex((s) => s.id == this.sel);
        this.pick(SITES[(i + +b.dataset.k + SITES.length) % SITES.length].id, 1);
      };
      this.cx.append(r);
    }
    if (p.pins)
      this.info = note(
        this.cx,
        p.two
          ? "Tap a pin to see who was in charge there."
          : p.boom
            ? "Tap a pin to see how far it was from the crater."
            : "",
      );
    this.pd.classList.toggle("two", !!p.two);
    if (p.slide) {
      this.sl = slide(
        this.cx,
        {
          min: 0,
          max: 66,
          step: 1,
          val: 66,
          label: "Millions of years ago",
          lo: "66 million years ago",
          hi: "Today",
        },
        (v) => {
          this.T = 66 - v;
          this.say();
        },
      );
      this.sl.set(66 - this.T);
    }
    if (m && m[0] == this.C.i && p.pins) this.pick(m[1], 0, m[2]);
    else if (p.sel) this.pick(p.sel);
    else if (p.who) {
      this.L = [ANIMALS.find((a) => a.id == p.who)];
      this.animal(0);
    } else this.away();
    if (p.slide) this.say();
  }
  say() {
    const t = Math.round(this.T);
    this.sl.say(t ? `<b>${t}</b> million years ago` : "<b>Today</b>");
    this.st?.gone(t < 66);
    if (this.A) this.sub(t < 66 ? "Died out 66 million years ago" : "");
  }
  /** Turns the globe to a place, tells its story and brings out its animals. */
  pick(id, tap, n = 0) {
    if (!this.w0) {
      this.want = [id, tap, n];
      return;
    }
    if (tap) this.click();
    this.sel = id;
    const p = this.p,
      s = SITES.find((q) => q.id == id),
      top = p.two && TOP[id],
      w0 = this.w0;
    for (const q of SITES) q.el.classList.toggle("on", q === s);
    const v = mv(w0.pin[id].p.m, w0.pin[id].v);
    this.to = [clamp((Math.asin(v[2]) / RD) * 0.8, -60, 60), Math.atan2(v[1], v[0]) / RD];
    let h;
    if (p.two) h = `<p><b>${esc(s.n)}</b> ${esc(WHO[id])}</p>`;
    else if (p.boom) {
      const d = Math.acos(clamp(dot(mv(w0.pin.cx.p.m, w0.pin.cx.v), v), -1, 1)) * 6371;
      h = `<p><b>${esc(s.n)}</b> was about <strong>${(Math.round(d / 100) * 100).toLocaleString("en-US")} km</strong> from the crater. ${d < 4000 ? "Close enough for shock, heat and a rain of glass beads within the hour." : d < 9000 ? "Hot dust and beads fell from the sky here too, and then it went dark." : "Too far for the blast. The dark and the cold came all the same."}</p>`;
    } else h = `<p><b>${esc(s.n)}</b>, ${esc(s.c)}. ${inl(s.t)}</p>`;
    this.L = (top ? [top, ...s.a.filter((q) => q != top)] : s.a).map((q) => ANIMALS.find((a) => a.id == q));
    this.info.innerHTML =
      h +
      `<div class="cards gs">${this.L.map((a, i) => `<button class="ani" data-i="${i}">${thumb(a.id)}<span>${esc(short(a))}</span></button>`).join("")}</div>`;
    for (const b of this.info.querySelectorAll(".ani"))
      b.onclick = () => {
        this.click();
        this.animal(+b.dataset.i);
      };
    this.animal(n);
    this.C.fitCap();
  }
  /** Puts one of the animals of this place next to the globe. */
  animal(i) {
    const n = this.L.length;
    i = this.i = (i + n) % n;
    const A = (this.A = this.L[i]),
      m = A.m[A.v0 || 0],
      T = this.tg;
    T.hidden = false;
    T.querySelector("b").textContent = short(A);
    this.sub("");
    for (const b of T.querySelectorAll(".ar")) b.hidden = n < 2;
    for (const b of this.info?.querySelectorAll(".ani") || [])
      b.setAttribute("aria-pressed", +b.dataset.i == i);
    const st = (this.st ??= new Studio(this.C)),
      P = this.ph;
    st.gone(false);
    P.hidden = true;
    P.innerHTML = thumb(A.id) + "<span>Fetching the bones</span>";
    clearTimeout(this.tm);
    this.tm = setTimeout(() => {
      if (this.A === A && st.busy) P.hidden = false;
    }, 260);
    st.show(m[1], m[2], A.swim).then((ok) => {
      if (this.A !== A || st.dead) return;
      P.hidden = ok;
      if (!ok) P.lastChild.textContent = "The 3D one didn’t load, so here’s a picture.";
    });
  }
  sub(t) {
    const m = this.A.m[this.A.v0 || 0];
    this.tg.querySelector("span").textContent = t || size(m[2], bodyMass(m[1], m[2]));
  }
  /** No animal: the globe goes back to the middle. */
  away() {
    this.A = null;
    this.st?.hide();
    this.tg.hidden = this.ph.hidden = true;
  }
  /** Where things go while an animal is out: next to the globe, or under it on a narrow screen. d: the animal, l: its name. */
  lay(w, h) {
    const top = h > 430 ? 54 : 42,
      wide = w / h > 1.45;
    let R, X, Y, d, l;
    if (wide) {
      R = Math.min((h - top) / 2 - 10, w * 0.2);
      X = Math.max(R + 24, w * 0.21);
      Y = top + (h - top) / 2;
      const x0 = X + R + Math.min(64, w * 0.04);
      d = [x0, top, w - x0, h - top];
      l = [x0 + 4, top + 12, Math.min(320, w - x0 - 20)];
    } else {
      R = Math.min((h - top) * 0.25, w * 0.235);
      X = R + 18;
      Y = top + R + 15;
      const y0 = Y + R + 4;
      d = [0, y0, w, h - y0];
      l = [X + R + 18, top + 12, w - X - R - 28];
    }
    return { top, wide, R, X, Y, d, l };
  }
  /** Is this point on the animal's side? */
  over(x, y) {
    const d = this.A && this.D && this.D.d;
    return !!d && x > d[0] - (this.D.wide ? 24 : 0) && y > d[1];
  }
  down(x, y) {
    this.side = this.over(x, y);
  }
  drag(x, y, dx, dy) {
    if (this.side) {
      this.st.turn(dx, dy);
      return;
    }
    this.lo -= (dx / this.R / RD) * 0.9;
    this.la = clamp(this.la + (dy / this.R / RD) * 0.9, -85, 85);
    this.to = null;
    this.hold = 6;
  }
  tap(x, y) {
    if (this.over(x, y)) {
      this.st.call();
      return;
    }
    if (!this.p.pins) return;
    let b = null,
      m = 34;
    for (const s of SITES)
      if (s.xy && s.xy[2] > 0) {
        const d = Math.hypot(s.xy[0] - x, s.xy[1] - y);
        if (d < m) {
          m = d;
          b = s;
        }
      }
    if (b) this.pick(b.id, 1);
  }
  draw(x, w, h, dt) {
    // the room with the animal shows through where this canvas is clear
    const D = (this.D = this.lay(w, h)),
      st = this.st,
      see = !!(st && st.drawn);
    if (see != this.see) $("les")?.classList.toggle("see", (this.see = see));
    if (see) x.clearRect(0, 0, w, h);
    else {
      x.fillStyle = BG;
      x.fillRect(0, 0, w, h);
    }
    this.k = damp(this.k, this.A ? 1 : 0, 3.6, dt);
    if (this.k < 0.002) this.k = 0;
    const k = this.k;
    if (st) {
      const b = this.c.getBoundingClientRect(),
        [l, t, W, H] = D.d;
      st.tick(this.k > 0.45 || !this.A ? dt : 0, [b.left + l, b.top + t, W, H]);
    }
    if (this.A) {
      const T = this.tg.style,
        P = this.ph.style,
        [l, t, W, H] = D.d,
        key = [w, h] + "";
      if (key != this.lk) {
        this.lk = key;
        T.left = D.l[0] + "px";
        T.top = D.l[1] + "px";
        T.maxWidth = D.l[2] + "px";
        P.left = l + "px";
        P.top = t + "px";
        P.width = W + "px";
        P.height = H + "px";
      }
    }
    const w0 = this.w0;
    if (!w0) {
      this.text(
        this.bad ? "The map didn’t load. Check your connection." : "Drawing the coastlines",
        w / 2,
        h / 2,
        { s: 15, c: "#a9b0a4", o: 0 },
      );
      return;
    }
    if (Math.abs(this.now - this.T) > 0.01) {
      this.now = damp(this.now, this.T, this.sl ? 9 : 2.2, dt);
      if (Math.abs(this.now - this.T) < 0.02) this.now = this.T;
      turn(w0, this.now);
    }
    if (this.to) {
      const k = 2.6;
      this.la = damp(this.la, this.to[0], k, dt);
      let d = ((((this.to[1] - this.lo) % 360) + 540) % 360) - 180;
      this.lo += d * (1 - Math.exp(-k * dt));
      if (Math.abs(d) < 0.2 && Math.abs(this.la - this.to[0]) < 0.2) this.to = null;
    } else if ((this.hold = (this.hold || 0) - dt) < 0 && !this.p.still && !this.sel) this.lo += dt * 2.2;
    this.z = damp(this.z, this.z1, 3, dt);
    const top = D.top,
      R = (this.R = lerp(Math.max(40, Math.min((h - top) / 2 - 10, w / 2 - 14)), D.R, k) * this.z),
      X = lerp(w / 2, D.X, k),
      Y = lerp(top + (h - top) / 2, D.Y, k),
      la = this.la * RD,
      lo = this.lo * RD,
      sl = Math.sin(lo),
      cl = Math.cos(lo),
      sf = Math.sin(la),
      cf = Math.cos(la),
      r = [-sl, cl, 0],
      u = [-sf * cl, -sf * sl, cf],
      f = [cf * cl, cf * sl, sf];
    // stars, glow and sea
    for (let i = 0; i < 70; i++) {
      const b = ((i * 97) % 100) / 100,
        sx = w * ((i * 0.618) % 1),
        sy = h * ((b + i * 0.013) % 1),
        o = sx > D.d[0] && sy > D.d[1] ? 1 - k : 1;
      if (o < 0.02) continue;
      x.fillStyle = `rgba(220,230,235,${(0.1 + (0.22 * (i % 5)) / 5) * o})`;
      x.fillRect(sx, sy, 1.3, 1.3);
    }
    let g = x.createRadialGradient(X, Y, R * 0.94, X, Y, R * 1.13);
    g.addColorStop(0, "rgba(120,190,215,.42)");
    g.addColorStop(1, "rgba(120,190,215,0)");
    x.fillStyle = g;
    x.beginPath();
    x.arc(X, Y, R * 1.13, 0, TAU);
    x.fill();
    g = x.createRadialGradient(X - R * 0.35, Y - R * 0.4, R * 0.1, X, Y, R);
    g.addColorStop(0, "#2f6f8a");
    g.addColorStop(0.7, "#1c4a63");
    g.addColorStop(1, "#0f2c3f");
    x.fillStyle = g;
    x.beginPath();
    x.arc(X, Y, R, 0, TAU);
    x.fill();
    x.save();
    x.beginPath();
    x.arc(X, Y, R, 0, TAU);
    x.clip();
    const lay = (L, fill, line, lw, old) => {
      x.beginPath();
      for (const q of L) {
        if (q.b < this.now - 3) continue;
        const m = q.p.m,
          a0 = r[0] * m[0] + r[1] * m[3] + r[2] * m[6],
          a1 = r[0] * m[1] + r[1] * m[4] + r[2] * m[7],
          a2 = r[0] * m[2] + r[1] * m[5] + r[2] * m[8],
          b0 = u[0] * m[0] + u[1] * m[3] + u[2] * m[6],
          b1 = u[0] * m[1] + u[1] * m[4] + u[2] * m[7],
          b2 = u[0] * m[2] + u[1] * m[5] + u[2] * m[8],
          c0 = f[0] * m[0] + f[1] * m[3] + f[2] * m[6],
          c1 = f[0] * m[1] + f[1] * m[4] + f[2] * m[7],
          c2 = f[0] * m[2] + f[1] * m[5] + f[2] * m[8],
          v = q.v;
        let vis = 0,
          P = [];
        for (let i = 0; i < v.length; i += 3) {
          let px = a0 * v[i] + a1 * v[i + 1] + a2 * v[i + 2],
            py = b0 * v[i] + b1 * v[i + 1] + b2 * v[i + 2];
          if (c0 * v[i] + c1 * v[i + 1] + c2 * v[i + 2] < 0) {
            const l = Math.hypot(px, py) || 1;
            px /= l;
            py /= l;
          } else vis = 1;
          P.push(px, py);
        }
        if (!vis) continue;
        for (let i = 0; i < P.length; i += 2)
          i ? x.lineTo(X + P[i] * R, Y - P[i + 1] * R) : x.moveTo(X + P[i] * R, Y - P[i + 1] * R);
        x.closePath();
      }
      if (line) {
        x.strokeStyle = line;
        x.lineWidth = lw;
        x.lineJoin = "round";
        x.stroke();
      }
      x.fillStyle = fill;
      x.fill();
    };
    lay(w0.shelf, "rgba(98,168,178,.44)");
    x.lineWidth = 1;
    for (const L of [0, 23.5, -23.5, 66.5, -66.5]) {
      x.strokeStyle = L ? "rgba(230,240,240,.10)" : "rgba(230,240,240,.26)";
      x.beginPath();
      let on = 0;
      for (let i = 0; i <= 90; i++) {
        const v = V(L, i * 4),
          z = dot(v, f);
        if (z < 0) {
          on = 0;
          continue;
        }
        const px = X + dot(v, r) * R,
          py = Y - dot(v, u) * R;
        on ? x.lineTo(px, py) : x.moveTo(px, py);
        on = 1;
      }
      x.stroke();
    }
    lay(w0.land, "#8c9a5b", "rgba(236,230,190,.75)", 2.2);
    // rings around the crater
    const at = (k) => {
      const q = w0.pin[k],
        v = mv(q.p.m, q.v),
        z = dot(v, f);
      return [X + dot(v, r) * R, Y - dot(v, u) * R, z, v];
    };
    if (this.p.boom) {
      this.boom += dt;
      const c = at("cx"),
        v = c[3],
        e = Math.abs(v[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0],
        a = [v[1] * e[2] - v[2] * e[1], v[2] * e[0] - v[0] * e[2], v[0] * e[1] - v[1] * e[0]],
        al = Math.hypot(...a),
        A = a.map((q) => q / al),
        B = [v[1] * A[2] - v[2] * A[1], v[2] * A[0] - v[0] * A[2], v[0] * A[1] - v[1] * A[0]],
        ring = (km, st, lw) => {
          const t = km / 6371,
            s = Math.sin(t),
            k = Math.cos(t);
          x.beginPath();
          let on = 0;
          for (let i = 0; i <= 72; i++) {
            const h = (i / 72) * TAU,
              q = [0, 1, 2].map((j) => v[j] * k + (A[j] * Math.cos(h) + B[j] * Math.sin(h)) * s);
            if (dot(q, f) < 0) {
              on = 0;
              continue;
            }
            const px = X + dot(q, r) * R,
              py = Y - dot(q, u) * R;
            on ? x.lineTo(px, py) : x.moveTo(px, py);
            on = 1;
          }
          x.strokeStyle = st;
          x.lineWidth = lw;
          x.stroke();
        };
      for (const km of [2000, 5000, 10000, 15000]) ring(km, "rgba(255,214,150,.30)", 1.2);
      const s = (this.boom * 2300) % 21000;
      ring(s, `rgba(255,150,70,${0.95 * (1 - s / 21000)})`, 3.5);
      if (c[2] > 0) {
        const gg = x.createRadialGradient(c[0], c[1], 0, c[0], c[1], R * 0.16);
        gg.addColorStop(0, "rgba(255,240,200,.95)");
        gg.addColorStop(0.25, "rgba(255,140,60,.7)");
        gg.addColorStop(1, "rgba(255,90,40,0)");
        x.fillStyle = gg;
        x.beginPath();
        x.arc(c[0], c[1], R * 0.16, 0, TAU);
        x.fill();
      }
    }
    g = x.createRadialGradient(X - R * 0.4, Y - R * 0.45, R * 0.2, X, Y, R * 1.02);
    g.addColorStop(0, "rgba(255,255,240,.10)");
    g.addColorStop(0.62, "rgba(0,0,0,0)");
    g.addColorStop(1, "rgba(4,10,16,.62)");
    x.fillStyle = g;
    x.fillRect(X - R, Y - R, R * 2, R * 2);
    x.restore();
    if (this.p.boom) {
      const c = at("cx"),
        y = c[1] - R * 0.13 - 6;
      if (c[2] > 0.1)
        this.text("The impact", c[0], y < top + 4 ? c[1] + R * 0.17 + 6 : y, { s: 14, c: "#ffd9a0" });
    }
    if (this.p.tag && w0) {
      const c = at(this.p.tag);
      if (c[2] > 0.12) this.text(this.p.tagn, c[0], c[1] - 16, { s: 15, c: "#ffd894" });
    }
    // the pins are real buttons that follow the globe. Their names never lie on top of each other: the chosen one goes first, then whatever faces you most
    const on = [];
    for (const s of SITES) {
      const q = (s.xy = at(s.id)),
        v = this.p.pins && q[2] > 0.06;
      s.el.style.display = v ? "" : "none";
      if (v) {
        on.push(s);
        s.el.style.transform = `translate(${q[0].toFixed(1)}px,${q[1].toFixed(1)}px)`;
        s.el.style.setProperty("--pc", this.p.two ? BC[BOSS[s.id]] : "");
      }
    }
    if (on.length) {
      x.font = "600 13.5px B,system-ui,sans-serif";
      on.sort((a, b) => (b.id == this.sel) - (a.id == this.sel) || b.xy[2] - a.xy[2]);
      const B = [[0, w < 560 ? 60 : 172, h - (h > 430 ? 24 : 16)]];
      for (const s of on) {
        const [px, py] = s.xy,
          lim = k > 0.5 ? (D.wide && py > D.l[1] + 128 ? D.d[0] + 14 : D.l[0] - 8) : w - 6,
          n = (s.lw ??= x.measureText(s.n).width) + 3,
          fit = (l) => {
            const a = l ? px - 14 - n : px + 14,
              b = a + n;
            if (a < 4 || b > lim) return 0;
            for (const q of B) if (a < q[1] + 6 && b > q[0] - 6 && Math.abs(py - q[2]) < 17) return 0;
            for (const q of on)
              if (q !== s && q.xy[0] > a - 9 && q.xy[0] < b + 9 && Math.abs(q.xy[1] - py) < 14) return 0;
            return 1;
          };
        let l = s.st == "l" ? 1 : 0,
          c;
        if (fit(l) || ((l = 1 - l), fit(l))) c = l ? "l" : "r";
        else {
          l = px + 14 + n > lim ? 1 : 0;
          c = s.id == this.sel ? (l ? "l" : "r") : "no";
        }
        if (c != "no") B.push([l ? px - 14 - n : px + 14, l ? px - 14 : px + 14 + n, py]);
        if (c != s.st) {
          s.st = c;
          s.el.classList.toggle("l", c == "l");
          s.el.classList.toggle("no", c == "no");
        }
      }
    }
    this.text(
      this.now < 0.5
        ? "Today"
        : w < 560
          ? `${Math.round(this.now)} Ma`
          : `${Math.round(this.now)} million years ago`,
      w < 560 ? 14 : 26,
      h - (h > 430 ? 24 : 16),
      { s: w < 560 ? 14 : 16, a: "left", c: "#cfd6ca" },
    );
  }
}
/** Every place as a bar: how old its rocks are, and how solid that number is. */
export class DatesS extends Flat {
  set(p) {
    this.p = p;
    this.cx.innerHTML = "";
    this.k ??= null;
    this.gr = 0;
    this.info = note(this.cx, "Tap a bar to see how it was dated.");
  }
  tap(x, y) {
    const i = Math.floor((y - this.y0) / this.rh);
    if (i < 0 || i >= SITES.length) return;
    this.k = i;
    const s = SITES[i];
    this.info.innerHTML = `<b>${esc(s.n)}</b> ${s.ma[0]} to ${s.ma[1]} million years. ${esc(s.by)}. ${["", "<strong>Solid.</strong> Measured directly.", "<strong>Good clues.</strong> The top and bottom are known, the exact spot isn’t.", "<strong>Still argued.</strong> It could be older than the bar says."][s.sure]}<div class="cards gs">${s.a.map((q) => `<button class="ani" data-a="${q}">${thumb(q)}<span>${esc(short(ANIMALS.find((a) => a.id == q)))}</span></button>`).join("")}</div>`;
    for (const b of this.info.querySelectorAll(".ani"))
      b.onclick = () => {
        const n = this.C.g.snd;
        n.start();
        n.play("ui");
        this.C.go("a:" + b.dataset.a);
      };
    this.C.fitCap();
  }
  draw(x, w, h, dt) {
    x.fillStyle = "#10161a";
    x.fillRect(0, 0, w, h);
    this.gr = Math.min(1, this.gr + dt * 0.8);
    const top = h > 430 ? 92 : 80,
      n = SITES.length,
      L = w < 560 ? 112 : 180,
      R = w - (w < 560 ? 18 : 54),
      rh = (this.rh = Math.min(38, (h - top - 30) / n)),
      y0 = (this.y0 = top),
      X = (m) => lerp(L, R, (73 - m) / 7),
      yb = y0 + n * rh;
    x.fillStyle = "rgba(240,182,74,.15)";
    x.fillRect(X(68), y0 - 6, X(66) - X(68), yb - y0 + 10);
    this.text("T. rex", (X(68) + X(66)) / 2, y0 - 19, { s: 14, c: "#ffd894" });
    for (let m = 72; m >= 66; m--) {
      x.strokeStyle = "rgba(236,238,230,.10)";
      x.lineWidth = 1;
      x.beginPath();
      x.moveTo(X(m), y0 - 6);
      x.lineTo(X(m), yb + 4);
      x.stroke();
      if (w > 560 || m % 2 == 0) this.text(m, X(m), yb + 17, { s: 13, b: 500, c: "#a9b0a4", o: 0 });
    }
    x.strokeStyle = "#ff9a5c";
    x.lineWidth = 2.5;
    x.beginPath();
    x.moveTo(X(66), y0 - 10);
    x.lineTo(X(66), yb + 6);
    x.stroke();
    if (w >= 560) this.text("Asteroid", X(66) - 4, y0 - 19, { s: 13, c: "#ffb48a", a: "left" });
    SITES.forEach((s, i) => {
      const y = y0 + i * rh,
        a = X(s.ma[0]),
        b = X(s.ma[1]),
        gr = ss(i * 0.04, i * 0.04 + 0.5, this.gr),
        B = a + (Math.max(b, a + 6) - a) * gr,
        H = Math.min(17, rh * 0.56),
        t = y + (rh - H) / 2,
        on = this.k == i;
      if (on) {
        x.fillStyle = "rgba(236,238,230,.08)";
        x.fillRect(0, y, w, rh);
      }
      const c = ["", "#8fc7a0", "#8fb4c7", "#b39bc9"][s.sure];
      if (s.sure == 1) x.fillStyle = c;
      else {
        const g = x.createLinearGradient(a, 0, b, 0);
        g.addColorStop(0, c + (s.sure == 3 ? "12" : "30"));
        g.addColorStop(s.sure == 3 ? 0.55 : 0.35, c + (s.sure == 3 ? "88" : "dd"));
        g.addColorStop(1, c + (s.sure == 3 ? "66" : "cc"));
        x.fillStyle = g;
      }
      x.beginPath();
      x.roundRect(a, t, B - a, H, 4);
      x.fill();
      if (s.sure == 3) {
        x.setLineDash([4, 4]);
        x.strokeStyle = c;
        x.lineWidth = 1.2;
        x.stroke();
        x.setLineDash([]);
      }
      this.text(
        s.n
          .replace("The Amur river", "Amur river")
          .replace("Hațeg Island", w < 560 ? "Hațeg" : "Hațeg Island"),
        L - 10,
        y + rh / 2,
        { s: Math.min(15, rh * 0.56), a: "right", b: on ? 600 : 500, c: on ? "#ffd894" : "#dfe3d8", o: 0 },
      );
    });
  }
}
