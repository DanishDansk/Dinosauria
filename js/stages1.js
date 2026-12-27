// The moving parts of the lessons, part one: map, then-and-now, timeline, rock making, formations, cliff reading, fossils, digging, dating.
import { clamp, lerp, damp, ss, noise, rng, $, esc } from "./util.js";
import { stamp } from "./figures.js";
export const TAU = Math.PI * 2,
  inl = (t) => esc(t).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
const IM = {};
export const pic = (n) =>
  (IM[n] ??= (() => {
    const i = new Image();
    i.decoding = "async";
    i.src = "assets/co_" + n;
    return i;
  })());
export const ok = (i) => i.complete && i.naturalWidth > 0;
export const seg = (cx, L, cb, sel, k = "seg") => {
  const d = document.createElement("div");
  d.className = k;
  d.innerHTML = L.map(
    ([id, n]) => `<button data-k="${id}" ${sel === null ? "" : `aria-pressed="${id == sel}"`}>${n}</button>`,
  ).join("");
  cx.append(d);
  d.onclick = (e) => {
    const b = e.target.closest("button");
    if (!b || b.disabled) return;
    if (sel !== null) for (const q of d.children) q.setAttribute("aria-pressed", q == b);
    cb(b.dataset.k, b);
  };
  d.pick = (id) => {
    for (const q of d.children) q.setAttribute("aria-pressed", q.dataset.k == id);
  };
  return d;
};
export const slide = (cx, { min = 0, max = 100, step = 1, val = 0, label = "", lo = "", hi = "" }, cb) => {
  const d = document.createElement("label");
  d.className = "sl";
  d.innerHTML = `<span class="slv" aria-live="off"></span><input type="range" min="${min}" max="${max}" step="${step}" value="${val}" aria-label="${label}"><span class="sll"><span>${lo}</span><span>${hi}</span></span>`;
  cx.append(d);
  const i = d.querySelector("input"),
    v = d.querySelector(".slv");
  i.oninput = () => cb(+i.value, 1);
  d.say = (t) => (v.innerHTML = t);
  d.set = (x) => {
    i.value = x;
  };
  d.in = i;
  return d;
};
export const note = (cx, h = "") => {
  const d = document.createElement("div");
  d.className = "note2";
  d.innerHTML = h;
  cx.append(d);
  return d;
};
/** Base for stages that draw on a flat canvas. */
export class Flat {
  constructor(C, el, cx) {
    this.C = C;
    this.el = el;
    this.cx = cx;
    C.flat = true;
    const c = (this.c = document.createElement("canvas"));
    c.className = "cvs";
    c.setAttribute("role", "img");
    c.setAttribute("aria-label", C.L ? C.L.n + ", interactive picture" : "Interactive picture");
    el.append(c);
    this.x = c.getContext("2d");
    this.t = 0;
    this.size();
    let P = null;
    const at = (e) => {
      const r = c.getBoundingClientRect();
      return [e.clientX - r.left, e.clientY - r.top];
    };
    c.addEventListener("pointerdown", (e) => {
      try {
        c.setPointerCapture(e.pointerId);
      } catch (q) {}
      P = { id: e.pointerId, m: 0, p: at(e) };
      this.down?.(...P.p, e);
    });
    c.addEventListener("pointermove", (e) => {
      const p = at(e);
      if (P && P.id == e.pointerId) {
        P.m += Math.hypot(p[0] - P.p[0], p[1] - P.p[1]);
        this.drag?.(p[0], p[1], p[0] - P.p[0], p[1] - P.p[1], e);
        P.p = p;
      } else this.hover?.(...p);
    });
    const up = (e) => {
      if (P && P.id == e.pointerId) {
        if (P.m < 9) this.tap?.(...P.p);
        this.up?.(...P.p);
        P = null;
      }
    };
    c.addEventListener("pointerup", up);
    c.addEventListener("pointercancel", () => {
      P = null;
      this.up?.(-1, -1);
    });
  }
  size() {
    const w = Math.max(40, this.el.clientWidth),
      h = Math.max(40, this.el.clientHeight),
      d = Math.min(devicePixelRatio || 1, 2);
    if (w == this.w && h == this.h && d == this.d) return;
    this.w = w;
    this.h = h;
    this.d = d;
    this.c.width = Math.round(w * d);
    this.c.height = Math.round(h * d);
    this.fit?.();
  }
  tick(dt) {
    this.t += dt;
    this.size();
    const x = this.x;
    x.setTransform(this.d, 0, 0, this.d, 0, 0);
    x.globalAlpha = 1;
    this.draw(x, this.w, this.h, Math.min(dt, 0.05));
  }
  text(s, x, y, o = {}) {
    const c = this.x;
    c.font = `${o.b || 600} ${o.s || 15}px ${o.f || "B"},system-ui,sans-serif`;
    c.textAlign = o.a || "center";
    c.textBaseline = "middle";
    if (o.o !== 0) {
      c.lineJoin = "round";
      c.lineWidth = o.w || 4;
      c.strokeStyle = o.sc || "rgba(10,14,11,.78)";
      c.strokeText(s, x, y);
    }
    c.fillStyle = o.c || "#f3f4ec";
    c.fillText(s, x, y);
  }
  off() {
    this.C.flat = false;
    this.c.remove();
  }
}
export const card = (x, l, t, w, h, r = 8, f = "rgba(13,18,14,.86)") => {
  x.beginPath();
  x.roundRect(l, t, w, h, r);
  x.fillStyle = f;
  x.fill();
};
/** Draws an image so that it fills a box, keeping its shape. Returns where it went. */
export const cover = (x, i, l, t, w, h, ax = 0.5, ay = 0.5) => {
  const W = i.naturalWidth,
    H = i.naturalHeight,
    k = Math.max(w / W, h / H),
    dw = W * k,
    dh = H * k,
    dx = l + (w - dw) * ax,
    dy = t + (h - dh) * ay;
  x.drawImage(i, dx, dy, dw, dh);
  return { k, x: dx, y: dy, w: dw, h: dh };
};
// real trees from the game, cut out: [x, y, width, height, metres tall]
const TREES = [
  [0, 2, 123, 290, 27.2],
  [125, 0, 130, 292, 27.3],
  [257, 0, 148, 292, 22.3],
  [407, 0, 147, 292, 22.3],
  [556, 83, 162, 209, 15.4],
  [720, 136, 154, 156, 12.5],
  [876, 108, 144, 184, 17.6],
  [1022, 120, 69, 172, 7.9],
  [1093, 205, 91, 87, 4.1],
  [1186, 204, 99, 88, 4.1],
];
/** Draws tree k standing at x, y. m = pixels per metre. */
const tree = (c, k, x, y, m) => {
  const i = pic("trees.webp");
  if (!ok(i)) return;
  const [a, b, w, h, H] = TREES[k],
    q = (H * m) / h;
  c.drawImage(i, a, b, w, h, x - (w * q) / 2, y - h * q, w * q, h * q);
};
/** Somebody out for a walk with a rucksack and a hammer. H = height in pixels, f = which way they face. */
export const walker = (c, x, y, H, f = 1, st = 0.5) => {
  const L = (p, w, k) => {
      c.strokeStyle = k;
      c.lineWidth = w * H;
      c.beginPath();
      p.forEach(([a, b], i) => (i ? c.lineTo(a * H, -b * H) : c.moveTo(a * H, -b * H)));
      c.stroke();
    },
    s = Math.sin(st) * 0.11;
  c.save();
  c.translate(x, y);
  c.scale(f, 1);
  c.lineCap = c.lineJoin = "round";
  L(
    [
      [0, 0.47],
      [-s * 0.7, 0.25],
      [-s * 1.5, 0.03],
    ],
    0.085,
    "#574a38",
  );
  L(
    [
      [-s * 1.5, 0.025],
      [-s * 1.5 + 0.06, 0.02],
    ],
    0.05,
    "#2f261c",
  );
  L(
    [
      [0, 0.47],
      [s * 0.9 + 0.02, 0.26],
      [s * 1.4, 0.03],
    ],
    0.09,
    "#6b5b44",
  );
  L(
    [
      [s * 1.4, 0.025],
      [s * 1.4 + 0.07, 0.02],
    ],
    0.055,
    "#3a2f22",
  );
  c.fillStyle = "#8c3f2a";
  c.beginPath();
  c.roundRect(-0.2 * H, -0.8 * H, 0.15 * H, 0.3 * H, 0.05 * H);
  c.fill();
  L(
    [
      [-0.005, 0.52],
      [0.015, 0.74],
    ],
    0.16,
    "#8496a0",
  );
  L(
    [
      [0.02, 0.75],
      [0.1, 0.61],
      [0.2, 0.6],
    ],
    0.055,
    "#8496a0",
  );
  L(
    [
      [0.2, 0.6],
      [0.215, 0.6],
    ],
    0.045,
    "#c99a74",
  );
  L(
    [
      [0.21, 0.52],
      [0.225, 0.7],
    ],
    0.018,
    "#6a4a2a",
  );
  L(
    [
      [0.19, 0.7],
      [0.265, 0.695],
    ],
    0.03,
    "#555b5e",
  );
  c.fillStyle = "#c99a74";
  c.beginPath();
  c.ellipse(0.035 * H, -0.885 * H, 0.058 * H, 0.07 * H, 0, 0, 7);
  c.fill();
  c.fillStyle = "#d9c391";
  c.beginPath();
  c.ellipse(0.035 * H, -0.925 * H, 0.125 * H, 0.024 * H, -0.05, 0, 7);
  c.fill();
  c.beginPath();
  c.roundRect(-0.03 * H, -1.0 * H, 0.13 * H, 0.08 * H, 0.035 * H);
  c.fill();
  c.restore();
  c.lineCap = "butt";
  c.lineJoin = "miter";
};
const T0 = [0, 4, 2, 8, 1, 7, 6, 3, 9, 5, 0, 2, 4, 1, 8, 3];
/* ------------------------------------------------------------------ the map */
const RD = Math.PI / 180,
  LC = (() => {
    const a = 33 * RD,
      b = 60 * RD,
      T = (p) => Math.tan(Math.PI / 4 + p / 2),
      n = Math.log(Math.cos(a) / Math.cos(b)) / Math.log(T(b) / T(a)),
      F = (Math.cos(a) * T(a) ** n) / n,
      r = (p) => F / T(p) ** n,
      r0 = r(47 * RD);
    return (lo, la) => {
      const R = r(la * RD),
        t = n * (lo + 100) * RD;
      return [R * Math.sin(t), R * Math.cos(t) - r0];
    };
  })();
const LAT = [72, 69, 66, 63, 60, 57, 54, 51, 49, 47, 45, 43, 41, 39, 37, 35, 33, 31, 29, 27];
// where the inland sea's two coasts ran, by latitude, at a few moments. Sketched from published maps.
const SEA = [
  [
    95,
    [
      -137, -136, -131, -127, -124, -121.5, -119, -116, -114, -112.7, -112.2, -112, -111.5, -111.5, -111.7,
      -110, -108.5, -107, -105, -103,
    ],
    [
      -118, -116, -113, -110, -106, -102, -99, -97, -96, -95.2, -94.8, -94.5, -94.6, -95, -95, -90.5, -85.5,
      -83, -82, -82,
    ],
  ],
  [
    75,
    [
      -130, -128, -124, -120, -117, -115, -114.5, -113.5, -112.3, -110.8, -109.5, -108.5, -108, -107.7, -108,
      -107, -105.5, -105, -103.5, -102,
    ],
    [
      -120, -118, -114, -110, -106, -102, -99.5, -98, -97, -96.3, -96, -96, -96, -96.2, -96.3, -90.8, -86,
      -83.5, -82, -82,
    ],
  ],
  [
    69.5,
    [
      -121, -119, -114, -110, -107, -105, -104.6, -105.6, -105.8, -105, -104.2, -103.6, -103, -102.6, -102,
      -101, -100.5, -101, -101, -100,
    ],
    [
      -121, -119, -114, -110, -107, -105, -103, -100, -99, -98, -97.6, -97.5, -97.5, -97.5, -97.5, -91.5, -88,
      -85.5, -83, -82.5,
    ],
  ],
  [
    67,
    [
      -121, -119, -114, -110, -107, -105, -102, -100.4, -101.3, -101, -100.3, -99.8, -99.4, -99.2, -99, -98.5,
      -98.5, -99, -99.5, -98.5,
    ],
    [
      -121, -119, -114, -110, -107, -105, -102, -99.6, -98.5, -97.5, -97.3, -97.2, -97, -97, -97, -92, -88.7,
      -86, -83.5, -82.5,
    ],
  ],
  [
    66,
    [
      -121, -119, -114, -110, -107, -105, -102, -100, -100.6, -100.4, -99.9, -99.4, -99, -98.8, -98.6, -98,
      -98, -98.6, -99, -98,
    ],
    [
      -121, -119, -114, -110, -107, -105, -102, -100, -98.7, -97.8, -97.5, -97.4, -97.2, -97.1, -97.1, -92.5,
      -89, -86.3, -83.6, -82.6,
    ],
  ],
];
const PINS = [
  [
    -107.1,
    47.63,
    "1902: the first one",
    "Barnum Brown dug up the skeleton that gave T. rex its name in the hills near Jordan. It’s in Pittsburgh now.",
  ],
  [
    -106.05,
    47.42,
    "1908: the famous one",
    "Brown’s next big find, near Big Dry Creek. For decades nearly every picture of T. rex was copied from this skeleton in New York.",
  ],
  [
    -106.55,
    47.78,
    "1988: the Wankel rex",
    "Rancher Kathy Wankel saw a bone poking out of the ground at Fort Peck Lake. It was the first T. rex with a whole arm. It’s in Washington now.",
  ],
  [
    -104.5,
    45.62,
    "2001: Jane",
    "For years the most famous teenage T. rex. Since 2025 the evidence says it’s a different animal, Nanotyrannus.",
  ],
  [-102.0, 45.1, "1990: Sue", "The most complete grown T. rex so far, from South Dakota. It’s in Chicago."],
  [
    -103.9,
    46.32,
    "2022: Teen Rex",
    "Three boys on a walk in the badlands of North Dakota found it. It’s in Denver.",
  ],
];
const ROCKS = [
  [
    "Hell Creek",
    [
      [-108.6, 47.95],
      [-107.7, 47.32],
      [-106.9, 47.2],
      [-105.9, 47.25],
      [-105.4, 47.75],
      [-106, 48.15],
      [-106.8, 47.8],
      [-107.7, 47.8],
    ],
  ],
  [
    "",
    [
      [-105.7, 46.8],
      [-104.6, 47],
      [-104.1, 46.2],
      [-104.2, 45.4],
      [-104.9, 45],
      [-105.5, 45.6],
      [-105.3, 46.2],
    ],
  ],
  [
    "",
    [
      [-104, 46.45],
      [-103.3, 46.35],
      [-102.5, 45.95],
      [-101.3, 46.4],
      [-100.7, 47],
      [-100.1, 46.6],
      [-100.7, 45.5],
      [-102, 45.2],
      [-103.3, 45.2],
      [-104.05, 45.4],
    ],
  ],
  [
    "Lance",
    [
      [-106.1, 44.3],
      [-105, 44.1],
      [-104.3, 43.4],
      [-104.9, 42.8],
      [-106, 43.2],
    ],
  ],
  [
    "Frenchman",
    [
      [-109.6, 49.75],
      [-108.3, 49.65],
      [-106.7, 49.35],
      [-106.9, 49.08],
      [-108.6, 49.12],
      [-109.8, 49.3],
    ],
  ],
  [
    "Scollard",
    [
      [-113.7, 52.7],
      [-112.8, 52.5],
      [-112.5, 51.7],
      [-113.2, 51.4],
      [-113.8, 52],
    ],
  ],
];
let MD;
export class MapS extends Flat {
  constructor(...a) {
    super(...a);
    this.v = [-0.02, 0, 1];
    this.s = 0;
    this.age = 0;
    this.pin = null;
    this.load();
    this.pd = document.createElement("div");
    this.pd.className = "pins";
    this.el.append(this.pd);
    PINS.forEach((p, i) => {
      const b = document.createElement("button");
      b.innerHTML = "<i></i>";
      b.setAttribute("aria-label", p[2]);
      b.onclick = () => {
        this.pin = i;
        this.info.innerHTML = `<b>${esc(p[2])}</b> ${esc(p[3])}`;
        for (const q of this.pd.children) q.classList.toggle("on", q == b);
      };
      this.pd.append(b);
    });
  }
  async load() {
    if (!MD) {
      const j = await (await fetch("assets/co_map.json")).json(),
        dec = (a) => {
          let x = 0,
            y = 0;
          const o = new Float32Array(a.length);
          for (let i = 0; i < a.length; i += 2) {
            x += a[i];
            y += a[i + 1];
            const p = LC(x / 200, y / 200);
            o[i] = p[0];
            o[i + 1] = p[1];
          }
          return o;
        };
      MD = {};
      for (const k in j) MD[k] = typeof j[k][0] == "number" ? [dec(j[k])] : j[k].map(dec);
    }
    this.M = MD;
  }
  aim(v) {
    const [x, y] = LC(v[0], v[1]),
      k = Math.min(this.w, this.h * 1.55) / (v[2] * RD * Math.cos(v[1] * RD));
    return [x, y, k];
  }
  set(p) {
    this.p = p;
    this.go = 0;
    this.from = this.v.slice();
    if (!this.first) {
      this.first = 1;
      this.from = this.aim([-99, 48, 90]);
    }
    this.free = false;
    this.cx.innerHTML = "";
    this.pin = null;
    this.pd.hidden = !p.pins;
    this.info = null;
    if (p.pins) this.info = note(this.cx, "<b>Six finds.</b> Tap a pin on the map. Places are rough.");
    if (p.sea) {
      const s = (this.sl = slide(
        this.cx,
        {
          min: -95,
          max: -66,
          step: 0.25,
          val: -p.t,
          label: "Millions of years ago",
          lo: "95 million years ago",
          hi: "66",
        },
        (v) => {
          this.sea = -v;
          this.say();
        },
      ));
      this.sea0 = this.sea;
      this.sea = p.t;
      this.say();
    }
  }
  say() {
    const t = this.sea,
      s =
        t > 86
          ? "The sea at its widest. The beach runs through Montana."
          : t > 78
            ? "Rivers push the coast east, the sea pushes back."
            : t > 71.5
              ? "The last big flood. Nearly all of Montana is under water."
              : t > 68.2
                ? "The sea lets go. The northern end closes."
                : "T. rex is here now. A last arm of the sea lies to the east.";
    this.sl.say(`<b>${t.toFixed(t % 1 ? 1 : 0)} million years ago.</b> ${s}`);
  }
  P(lo, la) {
    const [x, y] = LC(lo, la);
    return [(x - this.v[0]) * this.v[2] + this.w / 2, (y - this.v[1]) * this.v[2] + this.h / 2];
  }
  path(L, close = true) {
    const c = this.x,
      [a, b, k] = this.v,
      W = this.w / 2,
      H = this.h / 2;
    c.beginPath();
    for (const q of L) {
      for (let i = 0; i < q.length; i += 2) {
        const X = (q[i] - a) * k + W,
          Y = (q[i + 1] - b) * k + H;
        i ? c.lineTo(X, Y) : c.moveTo(X, Y);
      }
      if (close) c.closePath();
    }
  }
  down() {
    this.free = true;
  }
  drag(x, y, dx, dy) {
    this.v[0] -= dx / this.v[2];
    this.v[1] -= dy / this.v[2];
  }
  curve(P, close) {
    const c = this.x,
      m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    if (close) {
      const s = m(P.at(-1), P[0]);
      c.moveTo(...s);
      P.forEach((p, i) => c.quadraticCurveTo(...p, ...m(p, P[(i + 1) % P.length])));
      c.closePath();
    } else {
      c.moveTo(...P[0]);
      for (let i = 1; i < P.length - 1; i++) c.quadraticCurveTo(...P[i], ...m(P[i], P[i + 1]));
      c.lineTo(...P.at(-1));
    }
  }
  draw(c, w, h, dt) {
    const p = this.p || {},
      M = this.M;
    this.go = Math.min(1, this.go + dt / 1.5);
    if (!this.free) {
      const a = this.from,
        b = this.aim(p.v),
        e = ss(0, 1, this.go),
        k = Math.exp(lerp(Math.log(a[2]), Math.log(b[2]), e)),
        q = Math.abs(b[2] - a[2]) < 1 ? e : (1 / a[2] - 1 / k) / (1 / a[2] - 1 / b[2]);
      this.v = [lerp(a[0], b[0], q), lerp(a[1], b[1], q), k];
    }
    this.age = damp(this.age, p.sea ? 1 : 0, 3, dt);
    c.fillStyle = "#17343c";
    c.fillRect(0, 0, w, h);
    if (!M) {
      this.text("Unrolling the map", w / 2, h / 2, { o: 0, c: "#a9b0a4" });
      return;
    }
    const old = this.age,
      z = this.v[2] / Math.min(w, h * 1.55);
    this.path(M.land);
    c.fillStyle = "#6d7050";
    c.fill();
    c.save();
    c.clip();
    if (old > 0.01) {
      c.globalAlpha = old;
      c.fillStyle = "#5b7040";
      c.fillRect(0, 0, w, h);
      c.globalAlpha = 1;
      this.ss = damp(this.ss ?? this.sea, this.sea, 9, dt);
      const t = this.ss;
      let i = 0;
      while (i < SEA.length - 2 && SEA[i + 1][0] > t) i++;
      const A = SEA[i],
        B = SEA[i + 1],
        f = clamp((A[0] - t) / (A[0] - B[0]), 0, 1);
      let run = [];
      const runs = [];
      LAT.forEach((la, j) => {
        const W = lerp(A[1][j], B[1][j], f),
          E = lerp(A[2][j], B[2][j], f);
        if (E - W > 0.35) run.push([la, W, E]);
        else if (run.length) {
          runs.push(run);
          run = [];
        }
      });
      if (run.length) runs.push(run);
      for (const r of runs) {
        const wb = (i) => 0.35 * Math.sin(i * 2.7 + 1) + 0.25 * Math.sin(i * 5.1),
          L = r.map(([la, W], j) => this.P(W + wb(j), la)),
          Rr = r.map(([la, , E], j) => this.P(E + wb(j + 7), la)).reverse(),
          top = r[0][0] < 71 ? [this.P((r[0][1] + r[0][2]) / 2, r[0][0] + 1.6)] : [];
        for (const [lw, co] of [
          [z * 24 + 6, "rgba(214,196,146,.80)"],
          [0, "#2b6673"],
        ]) {
          c.beginPath();
          this.curve([...L, ...Rr, ...top], true);
          if (lw) {
            c.lineWidth = lw * old;
            c.strokeStyle = co;
            c.globalAlpha = old;
            c.stroke();
          } else {
            c.fillStyle = co;
            c.fill();
          }
        }
        c.globalAlpha = 1;
      }
    }
    c.restore();
    if (old < 0.99) {
      c.globalAlpha = 1 - old;
      this.path(M.lakes);
      c.fillStyle = "#17343c";
      c.fill();
      this.path(M.peck);
      c.fill();
      this.path(M.rivers, false);
      c.strokeStyle = "#3f7484";
      c.lineWidth = clamp(z * 3, 0.6, 2.2);
      c.stroke();
      c.globalAlpha = 1;
    }
    this.path(M.states);
    c.strokeStyle = `rgba(16,20,14,${lerp(0.55, 0.22, old)})`;
    c.lineWidth = clamp(z * 1.6, 0.6, 1.4);
    c.stroke();
    this.path(M.land);
    c.strokeStyle = "rgba(12,20,20,.6)";
    c.lineWidth = 1;
    c.stroke();
    this.path(M.mt);
    c.fillStyle = `rgba(233,176,74,${p.rocks || p.pins ? 0.16 : lerp(0.8, 0.3, old)})`;
    c.fill();
    c.strokeStyle = "#f0c065";
    c.lineWidth = 2;
    c.stroke();
    if (old < 0.5) {
      this.path(M.peck);
      c.fillStyle = "#2f7f95";
      if (z > 4) c.fill();
    }
    const rk = [];
    if (p.rocks)
      for (const [n, q] of ROCKS) {
        const P = q.map((a) => this.P(...a));
        c.beginPath();
        this.curve(P, true);
        c.fillStyle = "rgba(196,112,58,.62)";
        c.fill();
        c.strokeStyle = "#e79a62";
        c.lineWidth = 1.5;
        c.stroke();
        if (n) {
          const m = P.reduce((a, b) => [a[0] + b[0] / P.length, a[1] + b[1] / P.length], [0, 0]);
          rk.push([n, ...m]);
        }
      }
    const used = [],
      hat = h > 430 ? 56 : 46,
      sc = clamp(Math.min(w, h * 1.55) / 760, 0.5, 1),
      T = (s, lo, la, o = {}, at) => {
        const q = at || this.P(lo, la),
          z = o.s || 15;
        c.font = `${o.b || 600} ${z}px ${o.f || "B"},system-ui,sans-serif`;
        const W = c.measureText(s).width / 2;
        if (q[0] < -8 || q[0] > w + 8 || q[1] < hat - 8 || q[1] > h + 5) return;
        const box = (dx, dy) => {
            const X = clamp(o.a == "right" ? q[0] - W : q[0], W + 8, Math.max(W + 8, w - W - 8)) + dx,
              Y = clamp(q[1], hat + z * 0.6, h - z * 0.9) + dy;
            return [X - W, Y - z * 0.55, X + W, Y + z * 0.55];
          },
          bad = (b) =>
            b[0] < 2 ||
            b[2] > w - 2 ||
            b[1] < hat - 2 ||
            b[3] > h ||
            used.some((u) => b[0] < u[2] + 4 && b[2] > u[0] - 4 && b[1] < u[3] + 1 && b[3] > u[1] - 1);
        for (const [dx, dy] of [
          [0, 0],
          [0, z * 1.25],
          [0, -z * 1.25],
          [-W * 0.7, 0],
          [W * 0.7, 0],
          [-W - 14, 0],
          [W + 14, 0],
          [0, z * 2.4],
          [0, -z * 2.4],
        ]) {
          const b = box(dx, dy);
          if (bad(b)) continue;
          used.push(b);
          this.text(s, b[0] + W, (b[1] + b[3]) / 2, { ...o, a: "center" });
          return;
        }
      },
      MT = [
        [-113.6, 48.3],
        [-113, 46.8],
        [-112, 45.4],
        [-110.6, 43.6],
        [-108.4, 41],
      ],
      ms = clamp(z * 7 * sc, 7, 20);
    if (p.pins)
      for (const q of PINS) {
        const s = this.P(q[0], q[1]);
        used.push([s[0] - 11, s[1] - 27, s[0] + 11, s[1] + 1]);
      }
    if (p.flow && old > 0.5 && this.sea < 69)
      for (const m of MT) {
        const q = this.P(...m);
        used.push([q[0] - ms, q[1] - ms * 0.8, q[0] + ms * 1.3, q[1] + ms * 0.6]);
      }
    for (const [n, x, y] of rk) T(n, 0, 0, { s: 14 }, [x, y]);
    if (old > 0.5) {
      const big = clamp(w / 48, 14, 24);
      if (this.sea > 79) T("Laramidia", -117, 44, { s: big, f: "BC" });
      else T("Laramidia", -111, 42, { s: big, f: "BC" });
      T("Appalachia", -84, 39.5, { s: big, f: "BC" });
      if (this.sea > 71.5) {
        const q = this.P(-103, 43),
          r = this.P(-103, 49);
        c.save();
        c.translate(...q);
        c.rotate(Math.atan2(q[1] - r[1], q[0] - r[0]) + Math.PI);
        this.text("Western Interior Seaway", 0, 0, { s: big * 0.86, f: "BC", c: "#cfeaf0" });
        c.restore();
      } else T("What’s left of the sea", -98.6, 42.4, { s: 14, c: "#cfeaf0" });
      T("Montana", -109.4, 45.95, { s: 15, c: "#ffd894" });
      if (p.flow && this.sea < 69) {
        c.strokeStyle = "#8fd0de";
        c.lineWidth = 2.6;
        c.setLineDash([9, 9]);
        c.lineDashOffset = -this.t * 26;
        for (const [a, b, m] of [
          [
            [-111.5, 48.4],
            [-102.2, 48.6],
            [-106.5, 49.2],
          ],
          [
            [-111.6, 46.4],
            [-101.6, 47],
            [-106.8, 47.8],
          ],
          [
            [-110.2, 44.2],
            [-101, 45.3],
            [-105.4, 45.7],
          ],
          [
            [-107.4, 41.6],
            [-100, 43.2],
            [-103.4, 43.4],
          ],
        ]) {
          c.beginPath();
          c.moveTo(...this.P(...a));
          c.quadraticCurveTo(...this.P(...m), ...this.P(...b));
          c.stroke();
        }
        c.setLineDash([]);
        for (const [lo, la] of MT) {
          const q = this.P(lo, la),
            s = ms;
          c.beginPath();
          c.moveTo(q[0] - s, q[1] + s * 0.6);
          c.lineTo(q[0] - s * 0.1, q[1] - s * 0.8);
          c.lineTo(q[0] + s * 0.4, q[1] - s * 0.1);
          c.lineTo(q[0] + s * 0.7, q[1] - s * 0.45);
          c.lineTo(q[0] + s * 1.3, q[1] + s * 0.6);
          c.closePath();
          c.fillStyle = "#6b5a48";
          c.fill();
          c.strokeStyle = "rgba(20,16,12,.7)";
          c.lineWidth = 1.2;
          c.stroke();
        }
        T("Young mountains", -114, 43.7, { s: 14 });
      }
    } else {
      if (z < 3) T("Montana", -109.5, 47, { s: clamp(w / 46, 15, 26), f: "BC", c: "#1b1405", o: 0 });
      if (z < 1.7) {
        T("Canada", -104, 56.5, { s: 18, f: "BC" });
        T("United States", -97, 38.6, { s: 18, f: "BC" });
        T("Mexico", -102.5, 24.4, { s: 16, f: "BC" });
      }
      // small names first, so the names of the states make room for them
      if (p.pins) {
        const keep = (s, x, y, o) => {
          c.font = `600 ${o.s}px B,system-ui,sans-serif`;
          used.push([x - c.measureText(s).width, y - o.s * 0.6, x + 4, y + o.s * 0.6]);
          this.text(s, x, y, o);
        };
        T("Fort Peck Lake", -107.3, 48.02, { s: 13, c: "#bfe3ee", a: "right" });
        for (const [n, lo, la] of [["Jordan", -106.91, 47.32]]) {
          const q = this.P(lo, la);
          c.beginPath();
          c.arc(q[0], q[1], 4, 0, 7);
          c.fillStyle = "#fff";
          c.fill();
          c.lineWidth = 2;
          c.strokeStyle = "#1b1405";
          c.stroke();
          keep(n, q[0] - 10, q[1] + 12, { s: 14, a: "right" });
        }
        const a = this.P(-106.93, 47.35),
          b = this.P(-106.9, 47.62);
        c.beginPath();
        c.moveTo(...a);
        c.bezierCurveTo(a[0] + z * 2.4, lerp(a[1], b[1], 0.35), b[0] - z * 2.2, lerp(a[1], b[1], 0.7), ...b);
        c.strokeStyle = "#8fd0de";
        c.lineWidth = 2;
        c.stroke();
        keep("Hell Creek", (a[0] + b[0]) / 2 - 10, (a[1] + b[1]) / 2 + 2, {
          s: 14,
          a: "right",
          c: "#ffd894",
        });
      }
      if (z > 1.7) {
        for (const [n, lo, la] of [
          ["Montana", -109.7, 46.75],
          ["North Dakota", -100.6, 47.6],
          ["South Dakota", -100.4, 44.4],
          ["Wyoming", -107.7, 43],
          ["Saskatchewan", -105.4, 50.9],
          ["Alberta", -112.6, 50.6],
        ])
          T(n, lo, la, { s: clamp(z * 6, 13, 24), f: "BC", c: "rgba(240,241,230,.8)" });
      }
    }
    if (p.pins)
      PINS.forEach((q, i) => {
        const s = this.P(q[0], q[1]),
          b = this.pd.children[i];
        b.style.transform = `translate(${s[0]}px,${s[1]}px)`;
      });
  }
  off() {
    this.pd.remove();
    super.off();
  }
}
/* ------------------------------------------------------------------ then and now */
const PI = Math.PI,
  river = (k) =>
    [
      ["edmo", 11, 9, 27, PI * 0.96],
      ["edmo", 10, 15, 35, 0.35],
      ["edmo", 4.2, 8, 34, PI * 1.1],
      ["edmo", 10.5, 19, 46, PI * 0.8],
      ["trike", 8, 18, 20, PI * 1.12],
      ["croc", 3.2, 4.6, 9, PI * 0.86, "still"],
      ["turtle", 0.55, 5.6, 4.6, PI * 0.7, "still"],
      ["turtle", 0.45, 6.3, 5.6, PI * 0.9, "still"],
    ].map((e) => [e[0], e[1], e[2] - k, ...e.slice(3)]);
export class WipeS {
  constructor(C, el, cx) {
    this.C = C;
    this.cx = cx;
    C.flat = false;
    C.world(1280, 890, 14.4, -0.8, { d: 14, up: 3 });
    C.cast(river(0));
    const d = (this.d = document.createElement("div"));
    d.className = "wipe";
    d.innerHTML =
      '<div class="wnow"><img src="assets/co_today.webp" alt="Badlands with grey, white and black bands of rock under a blue sky"></div><b class="wl">Today</b><b class="wr">67 million years ago</b><div class="wh" role="slider" tabindex="0" aria-label="Move between today and then" aria-valuemin="0" aria-valuemax="100"><i></i></div>';
    el.append(d);
    this.k = d.querySelector(".wh");
    let on = false;
    const mv = (e) => {
      const r = d.getBoundingClientRect();
      this.to = this.x = clamp((e.clientX - r.left) / r.width, 0.02, 0.98);
      this.put();
    };
    d.onpointerdown = (e) => {
      on = true;
      d.setPointerCapture(e.pointerId);
      mv(e);
    };
    d.onpointermove = (e) => {
      if (on) mv(e);
    };
    d.onpointerup = d.onpointercancel = () => (on = false);
    this.k.onkeydown = (e) => {
      const q = { ArrowLeft: -0.05, ArrowRight: 0.05 }[e.key];
      if (q) {
        this.to = this.x = clamp(this.x + q, 0.02, 0.98);
        this.put();
        e.preventDefault();
        e.stopPropagation();
      }
    };
    this.x = 0.98;
    this.to = 0.5;
    this.put();
  }
  put() {
    const x = this.x * 100;
    this.d.style.setProperty("--x", x + "%");
    this.k.setAttribute("aria-valuenow", Math.round(x));
    this.d.querySelector(".wl").hidden = this.x < 0.14;
    this.d.querySelector(".wr").hidden = this.x > 0.8;
    this.tb && this.tb.classList.toggle("r", this.x < 0.5);
  }
  set(p) {
    this.to = p.x;
    if (!this.tb) {
      this.tb = note(this.cx);
      this.tb.className = "cmp";
      const R = [
        ["Average over the year", "7 °C", "7 to 27 °C"],
        ["Rain and snow", "32 cm", "around 150 cm"],
        ["Hard frost", "every winter", "hardly ever"],
        ["Tallest plants", "a few pines", "dawn redwoods"],
        ["Biggest animal", "a cow", "ten tonnes"],
      ];
      this.tb.innerHTML = `<i></i><b>Today</b><b>Then</b>${R.map((r) => `<i>${r[0]}</i><span>${r[1]}</span><span>${r[2]}</span>`).join("")}`;
    }
  }
  tick(dt) {
    if (Math.abs(this.to - this.x) > 0.002) {
      this.x = damp(this.x, this.to, 3.2, dt);
      this.put();
    }
  }
  off() {
    this.d.remove();
  }
}
/* ------------------------------------------------------------------ who lived when */
const ERA = [
  [
    208,
    "coelo",
    "Coelophysis",
    2.8,
    "Triassic. Thin, quick, and nobody’s idea of a king. Crocodile relatives run the place.",
  ],
  [
    186,
    "dilo",
    "Dilophosaurus",
    6.5,
    "Early Jurassic. The first big hunters, in a world still mostly joined together.",
  ],
  [152, "brachio", "Brachiosaurus", 22, "Late Jurassic. The time of the giants."],
  [150, "stego", "Stegosaurus", 7, "Late Jurassic. Same time and place as the giants."],
  [149, "allo", "Allosaurus", 8.5, "Late Jurassic. The big hunter before T. rex was ever thought of."],
  [95, "spino", "Spinosaurus", 14, "Middle of the Cretaceous, North Africa. Montana is mostly sea."],
  [70, "edmo", "Edmontosaurus", 11, "The last few million years. Duckbills in herds."],
  [67, "trike", "Triceratops", 8.2, "The neighbour, and lunch."],
  [66.5, "king", "T. rex", 12.2, "Here for the last two million years or so."],
  [
    0,
    "you",
    "You",
    1.75,
    "66 million years later. The dinosaurs outside your window have feathers and sing.",
  ],
];
const PERS = [
  [251.9, 201.4, "Triassic", "#9a6242"],
  [201.4, 143.1, "Jurassic", "#4f7a5b"],
  [143.1, 66, "Cretaceous", "#9a8238"],
  [66, 0, "", "#4d5660"],
];
export class EraS {
  constructor(C, el, cx) {
    this.C = C;
    this.el = el;
    this.cx = cx;
    C.flat = false;
    C.beasts();
    this.lb = document.createElement("div");
    this.lb.className = "big3";
    el.append(this.lb);
  }
  set(p) {
    this.cx.innerHTML = "";
    const bar = document.createElement("div");
    bar.className = "ebar";
    bar.innerHTML =
      PERS.map((q) => `<span style="flex:${q[0] - q[1]};background:${q[3]}">${q[2]}</span>`).join("") +
      "<b></b>" +
      (p.gap
        ? `<i style="left:${(1 - 150 / 251.9) * 100}%;right:${(67 / 251.9) * 100}%"><em>83 million years</em></i><i class="g2" style="left:${(1 - 66 / 251.9) * 100}%;right:0"><em>66 million</em></i>`
        : "");
    this.cx.append(bar);
    this.bar = bar.querySelector("b");
    this.sl = slide(
      this.cx,
      { min: 0, max: ERA.length - 1, val: 0, label: "Move through time", lo: "First dinosaurs", hi: "You" },
      (i) => this.pick(i),
    );
    let b = 0,
      d = 1e9;
    ERA.forEach((e, i) => {
      const q = Math.abs(e[0] - p.t);
      if (q < d) {
        d = q;
        b = i;
      }
    });
    if (p.gap) b = 3;
    this.sl.set(b);
    this.pick(b);
  }
  pick(i) {
    const e = ERA[i];
    this.bar.style.left = (1 - e[0] / 251.9) * 100 + "%";
    this.lb.innerHTML = `<b>${esc(e[2])}</b><span>${e[0] ? `${e[0]} million years ago` : "today"}</span>`;
    this.sl.say(esc(e[4]));
    if (this.i != i) {
      this.i = i;
      this.C.show(["", e[1], e[3]]);
    }
  }
  tick() {}
  off() {
    this.lb.remove();
    this.C.show(null);
  }
}
/* ------------------------------------------------------------------ the whole story squeezed into one year */
const MON = [
  ["Jan", 31],
  ["Feb", 28],
  ["Mar", 31],
  ["Apr", 30],
  ["May", 31],
  ["Jun", 30],
  ["Jul", 31],
  ["Aug", 31],
  ["Sep", 30],
  ["Oct", 31],
  ["Nov", 30],
  ["Dec", 31],
];
const YR = [
  [0, "1 January", "The first dinosaurs we know of. Small, and nobody important.", ""],
  [47, "16 February", "The Jurassic begins.", "dilo"],
  [128, "9 May", "Stegosaurus, Allosaurus and the first birds.", "stego"],
  [139, "19 May", "The Cretaceous begins.", ""],
  [159, "9 June", "The first clear traces of flowers.", ""],
  [215, "3 August", "Spinosaurus goes fishing in North Africa.", "spino"],
  [257, "15 September", "T. rex appears.", "rex"],
  [260, "18 September", "The asteroid. T. rex got three days.", ""],
  [
    364,
    "31 December",
    "People like us arrive at 12:40, after lunch. The pyramids go up at ten to midnight. If you’re about 80, you were born 11 seconds before the bells.",
    "",
  ],
];
export class YearS extends Flat {
  set() {
    this.cx.innerHTML = "";
    this.dy = 0;
    this.k = 0;
    this.wait = 1.6;
    this.auto = 1;
    this.sl = slide(
      this.cx,
      { min: 0, max: 364, val: 0, label: "Day of the year", lo: "1 January", hi: "31 December" },
      (v) => {
        this.auto = 0;
        this.go(v);
      },
    );
    this.go(0);
  }
  go(v) {
    this.dy = v;
    let k = 0;
    YR.forEach((y, i) => {
      if (v >= y[0]) k = i;
    });
    this.k = k;
    let d = Math.floor(v),
      m = 0;
    while (d >= MON[m][1]) {
      d -= MON[m][1];
      m++;
    }
    const ma = 231 - (v / 365) * 231;
    this.sl.set(v);
    this.sl.say(
      `<b>${d + 1} ${MON[m][0]}</b>, or ${v >= 364 ? "the last half a million years" : ma.toFixed(0) + " million years ago"}`,
    );
  }
  tap(x, y) {
    for (const c of this.cells || [])
      if (x >= c[1] && x < c[1] + c[3] && y >= c[2] && y < c[2] + c[3]) {
        this.auto = 0;
        this.go(c[0]);
        this.C.g.snd.play("ui");
        return;
      }
  }
  draw(c, w, h, dt) {
    c.fillStyle = "#141a16";
    c.fillRect(0, 0, w, h);
    if (this.auto) {
      if (this.wait > 0) this.wait -= dt;
      else {
        const n = YR[this.k + 1],
          v = Math.min(this.dy + dt * 46, n ? n[0] : 364);
        this.go(v);
        if (n && v >= n[0]) this.wait = n[0] == 364 ? 1e9 : 1.7;
      }
    }
    const top = h > 430 ? 168 : 124,
      L = w > h * 1.35 ? 6 : w > h * 0.78 ? 4 : 3,
      R = 12 / L,
      pad = clamp(w * 0.035, 12, 44),
      bw = (w - pad * 2) / L,
      bh = (h - top - 10) / R,
      s = Math.min((bw - 16) / 7, (bh - 26) / 5, 40),
      col = (d) => {
        const m = 231 - (d / 365) * 231;
        return m > 201.4 ? "#a8683f" : m > 143.1 ? "#58896a" : m > 66 ? "#b3963c" : "#5d6873";
      };
    this.cells = [];
    let d = 0;
    MON.forEach(([n, l], m) => {
      const X = pad + (m % L) * bw + (bw - s * 7) / 2,
        Y = top + Math.floor(m / L) * bh + 20;
      this.text(n, X + 1, Y - 10, { o: 0, a: "left", s: 14, c: "#a9b0a4" });
      for (let i = 0; i < l; i++, d++) {
        const x = X + (i % 7) * s,
          y = Y + Math.floor(i / 7) * s,
          on = d <= this.dy,
          ev = YR.findIndex((q) => q[0] == d);
        this.cells.push([d, x, y, s]);
        c.globalAlpha = on ? 1 : 0.26;
        c.fillStyle = ev == 7 ? "#e0532f" : col(d);
        c.beginPath();
        c.roundRect(x + 1.5, y + 1.5, s - 3, s - 3, Math.min(5, s * 0.2));
        c.fill();
        c.globalAlpha = 1;
        if (ev >= 0) {
          c.fillStyle = on ? "#fff" : "rgba(255,255,255,.55)";
          c.beginPath();
          c.arc(x + s / 2, y + s / 2, Math.max(2.4, s * 0.15), 0, 7);
          c.fill();
        }
        if (d == Math.floor(this.dy)) {
          c.strokeStyle = "#fff";
          c.lineWidth = 2.5;
          c.beginPath();
          c.roundRect(x, y, s, s, Math.min(6, s * 0.22));
          c.stroke();
        }
      }
    });
    const e = YR[this.k],
      big = h > 430,
      y0 = big ? 100 : 80,
      mw = Math.min(w - 32, 720),
      iw = big ? 120 : 80,
      has = !!e[3] && stamp(c, e[3], -9, -9, 1, 1);
    c.font = `600 ${big ? 38 : 26}px BC`;
    const tw = c.measureText(e[1]).width;
    c.font = "500 17px B";
    const words = e[2].split(" "),
      lim = mw - (has ? iw + 20 : 0),
      ln = [];
    let q = "";
    for (const t of words) {
      if (c.measureText(q + t).width > lim) {
        ln.push(q);
        q = "";
      }
      q += t + " ";
    }
    ln.push(q);
    const W = Math.max(tw, ...ln.map((t) => c.measureText(t).width)),
      x0 = (w - W - (has ? iw + 20 : 0)) / 2;
    if (has) {
      c.save();
      c.beginPath();
      c.roundRect(x0, y0 - 30, iw, iw * 0.625, 8);
      c.clip();
      stamp(c, e[3], x0, y0 - 30, iw, iw * 0.625);
      c.restore();
    }
    const tx = x0 + (has ? iw + 20 : 0);
    this.text(e[1], tx, y0 - (big ? 10 : 14), {
      o: 0,
      a: "left",
      s: big ? 38 : 26,
      f: "BC",
      c: e[0] == 260 ? "#ff9d7e" : "#ffd894",
    });
    ln.forEach((t, k) => this.text(t, tx, y0 + (big ? 20 : 10) + k * 22, { o: 0, a: "left", s: 17, b: 500 }));
  }
}
/* ------------------------------------------------------------------ make your own rock */
const KIND = {
  mud: {
    n: "River floods",
    c: "#7d7a6c",
    d: "Flood mud. The river burst its banks and dropped everything it was carrying.",
    h: [0.55, 1.1],
  },
  sand: {
    n: "River moves here",
    c: "#b89d6c",
    d: "River sand. The channel ran right through here for a while, then wandered off.",
    h: [0.9, 1.4],
  },
  swamp: {
    n: "Swamp grows",
    c: "#25201c",
    d: "Swamp. Plants sank faster than they could rot. Squeezed long enough, that’s coal.",
    h: [0.22, 0.34],
  },
  ash: {
    n: "Volcano far away",
    c: "#dcd6c6",
    d: "Volcanic ash, blown in from the west in a few days. The only layer with a clock in it.",
    h: [0.1, 0.16],
  },
  sea: {
    n: "Sea comes in",
    c: "#4d555b",
    d: "Sea mud, settled grain by grain in quiet water. Look for shells, not for dinosaurs.",
    h: [0.6, 1],
  },
};
const TX = {};
function tex(k) {
  if (TX[k]) return TX[k];
  const s = 256,
    c = document.createElement("canvas");
  c.width = c.height = s;
  const x = c.getContext("2d"),
    r = rng(k.length * 0.137 + k.charCodeAt(0) * 0.0071);
  x.fillStyle = KIND[k]?.c || k;
  x.fillRect(0, 0, s, s);
  const dot = (n, f, a = 1.6) => {
    for (let i = 0; i < n; i++) {
      x.fillStyle = f(r());
      const q = r() * a + 0.4;
      x.fillRect(r() * s, r() * s, q, q);
    }
  };
  if (k == "sand") {
    x.lineWidth = 1.3;
    for (let b = 0; b < 4; b++)
      for (let i = -6; i < 34; i++) {
        x.strokeStyle = `rgba(${i % 3 ? "96,72,40" : "240,222,180"},${0.16 + 0.12 * r()})`;
        x.beginPath();
        x.moveTo(i * 9, b * 64 + 64);
        x.quadraticCurveTo(i * 9 + 16, b * 64 + 46, i * 9 + 44, b * 64);
        x.stroke();
      }
    dot(2600, (v) => (v > 0.5 ? "rgba(255,240,205,.32)" : "rgba(70,50,26,.28)"));
  } else if (k == "mud") {
    for (let i = 0; i < 60; i++) {
      x.fillStyle = `rgba(${r() > 0.5 ? "40,38,32" : "190,184,166"},${0.05 + 0.09 * r()})`;
      x.fillRect(0, r() * s, s, 1 + r() * 3);
    }
    dot(1500, (v) => (v > 0.6 ? "rgba(210,204,184,.2)" : "rgba(40,36,30,.2)"));
  } else if (k == "swamp") {
    for (let i = 0; i < 150; i++) {
      x.fillStyle = `rgba(${r() > 0.6 ? "92,64,40" : "8,7,6"},${0.25 + 0.35 * r()})`;
      x.fillRect(r() * s - 20, r() * s, 20 + r() * 70, 1 + r() * 2);
    }
    dot(700, () => "rgba(120,92,60,.25)");
  } else if (k == "sea") {
    for (let y = 0; y < s; y += 3) {
      x.fillStyle = `rgba(${r() > 0.5 ? "20,24,28" : "124,134,140"},${0.06 + 0.12 * r()})`;
      x.fillRect(0, y, s, 1.4);
    }
    for (let i = 0; i < 9; i++) {
      const X = r() * s,
        Y = r() * s,
        q = 3 + r() * 4;
      x.strokeStyle = "rgba(220,206,176,.6)";
      x.lineWidth = 1.3;
      x.beginPath();
      for (let a = 0; a < 9; a += 0.3) x.lineTo(X + (Math.cos(a) * q * a) / 9, Y + (Math.sin(a) * q * a) / 9);
      x.stroke();
    }
  } else dot(2200, (v) => (v > 0.5 ? "rgba(255,255,255,.35)" : "rgba(90,80,64,.22)"));
  return (TX[k] = x.createPattern(c, "repeat"));
}
const NS = 73;
export class MudS extends Flat {
  constructor(...a) {
    super(...a);
    this.reset();
    this.off0 = Math.random() * 50;
    for (const n of ["dead.webp", "body.webp", "king.webp", "trees.webp"]) pic(n);
  }
  reset() {
    this.L = [];
    this.D = [];
    this.w8 = 0;
    this.ev = null;
    this.sel = -1;
    this.years = 0;
    this.top = Array.from({ length: NS }, (_, i) => 0.35 + 0.16 * noise(i * 0.13, 3.3));
    this.L.push({ k: "mud", b: Array(NS).fill(-3), t: this.top.slice(), first: 1 });
  }
  set(p) {
    this.m = p.m;
    this.cx.innerHTML = "";
    this.info = null;
    if (this.w8 > 0 && p.m < 2) this.reset();
    if (p.m >= 2 && this.L.length < 4) {
      for (const k of ["mud", "ash", "sand", "mud"]) this.lay(k, 1);
      if (!this.D.length) this.die(1);
      for (const k of ["mud", "swamp", "mud"]) this.lay(k, 1);
      for (const d of this.D) {
        d.dead = 0;
        d.gone = 0;
      }
    }
    if (p.m < 2) {
      const B = Object.entries(KIND).map(([k, q]) => [k, q.n]);
      if (p.m == 1) B.unshift(["die", "<strong>Something dies</strong>"]);
      seg(
        this.cx,
        B,
        (k) => {
          if (this.ev) return;
          k == "die" ? this.die() : this.lay(k);
        },
        null,
        "seg pals",
      );
      this.info = note(this.cx, p.m ? "Nothing buried yet." : "Lay down a few.");
    } else if (p.m == 2) {
      const d = document.createElement("button");
      d.className = "btn";
      d.textContent = this.w8 >= 1 ? "Do it again" : "Wait 66 million years";
      d.onclick = () => {
        if (this.w8 <= 0 || this.w8 >= 1) {
          this.w8 = 0.0001;
          d.disabled = true;
          this.wb = d;
        }
      };
      this.cx.append(d);
      this.info = note(this.cx, "");
    } else {
      this.w8 = 1;
      this.sel = -1;
      this.info = note(this.cx, "Tap a layer in the cliff.");
    }
  }
  say(t) {
    if (this.info) this.info.innerHTML = t;
  }
  lay(k, quick) {
    const K = KIND[k],
      r = Math.random,
      h = K.h[0] + r() * (K.h[1] - K.h[0]),
      s = r() * 99,
      b = this.top.slice();
    let t;
    if (k == "sand") {
      let c = 0;
      const w = 0.18 + r() * 0.09;
      for (let q = 0; q < 9; q++) {
        c = 0.22 + r() * 0.56;
        if (
          !this.D.some(
            (d) =>
              d.in && Math.abs(d.x - c) < w + 0.1 && this.top[Math.round(d.x * (NS - 1))] - d.y < h + 0.5,
          )
        )
          break;
      }
      const lv = Math.max(...b.filter((_, i) => Math.abs(i / (NS - 1) - c) < w)) + 0.06;
      t = b.map((y, i) => {
        const u = (i / (NS - 1) - c) / w;
        if (Math.abs(u) < 1) {
          b[i] = Math.min(y, lv - h * Math.sqrt(1 - u * u));
          return Math.max(lv, b[i]);
        }
        return y;
      });
    } else if (k == "mud" || k == "sea") {
      const m = b.reduce((a, q) => a + q) / NS;
      t = b.map((y, i) => Math.max(y + 0.05, lerp(y, m, 0.55) + h * (0.8 + 0.4 * noise(i * 0.1 + s, 1))));
    } else t = b.map((y, i) => y + h * (0.75 + 0.5 * noise(i * 0.22 + s, 2)));
    const l = {
      k,
      b,
      t,
      g: quick ? 1 : 0,
      yr: Math.round({ mud: 4, sand: 9, swamp: 14, ash: 0.01, sea: 40 }[k] * (0.6 + r() * 0.9)),
    };
    this.L.push(l);
    this.years += l.yr;
    for (const d of this.D)
      if (!d.in && !d.gone) {
        const i = Math.round(d.x * (NS - 1));
        if (t[i] - d.y > 0.25 || (k != "ash" && k != "swamp" && t[i] - d.y > 0.08)) {
          d.in = 1;
          d.lay = this.L.length - 1;
          this.say(
            k == "sand"
              ? "<b>Buried, just in time.</b> River sand works too, though the current may roll a few bones away."
              : `<b>Buried.</b> ${k == "sea" ? "Sea mud" : "Mud"} keeps the air out. This one has a chance.`,
          );
        } else if (k == "swamp" || k == "ash")
          this.say(
            k == "ash"
              ? "<b>Only a dusting.</b> Ash helps with the date later, but it doesn’t cover the body."
              : "<b>Not enough.</b> The swamp water is sour, and bone dissolves in it.",
          );
      }
    if (k == "sand")
      for (const d of this.D) {
        const i = Math.round(d.x * (NS - 1));
        if (d.in && d.lay < this.L.length - 1 && b[i] < d.y + 0.22 && !d.cut) {
          d.cut = 1;
          if (!quick)
            this.say(
              "<b>Oh no.</b> The river cut right through your buried T. rex and took part of it along. That happens a lot.",
            );
        }
      }
    this.top = t;
    if (!quick) {
      this.ev = { k, t: 0 };
      if (!this.D.some((d) => !d.gone))
        this.say(
          `${KIND[k].d} <b>${this.L.length - 1} ${this.L.length == 2 ? "layer" : "layers"}</b>, very roughly ${Math.max(1, this.years)} thousand years.`,
        );
    }
    if (this.L.length > 16) {
      this.L.splice(1, 1);
      for (const d of this.D) d.lay--;
    }
  }
  die(q) {
    if (this.D.some((d) => !d.in && !d.gone)) {
      this.say("One at a time. Bury that one first.");
      return;
    }
    const x = 0.24 + Math.random() * 0.5,
      i = Math.round(x * (NS - 1));
    if (this.D.length > 2) this.D.shift();
    this.D.push({ x, y: this.top[i], dead: 0, f: x < 0.5 ? 1 : -1, in: 0, wk: q ? 1 : 0, fall: q ? 1 : 0 });
    if (!q) this.say("A T. rex, on the open ground. The clock is running.");
  }
  yOf(i, k) {
    return this.gy - k * this.k;
  }
  draw(c, w, h, dt) {
    const wait = this.w8;
    if (wait > 0 && wait < 1) {
      this.w8 = Math.min(1, wait + dt / 9);
      if (this.w8 >= 1 && this.wb) {
        this.wb.disabled = false;
        this.wb.textContent = "Do it again";
        this.say(
          "<b>Done.</b> The river has cut through your layers, and the bones are showing. Press Next to read them.",
        );
      } else {
        const m = 66 * ss(0.02, 0.86, this.w8);
        this.say(
          this.w8 < 0.4
            ? `<b>${m.toFixed(0)} million years.</b> New mud keeps coming. Your layers sink and get squeezed.`
            : this.w8 < 0.66
              ? `<b>${m.toFixed(0)} million years.</b> The land rises.`
              : `<b>${m.toFixed(0)} million years.</b> A river starts to cut.`,
        );
      }
    }
    const sq = lerp(1, 0.6, ss(0.04, 0.42, wait)),
      hard = ss(0.1, 0.5, wait),
      up = ss(0.42, 0.66, wait),
      cut = ss(0.62, 1, wait);
    const ht = Math.max(...this.top) + 0.6;
    this.kk = damp(this.kk ?? h * 0.17, clamp((h * 0.64) / Math.max(ht * sq + 1.0, 3.1), 20, h * 0.2), 2, dt);
    const k = (this.k = this.kk),
      gy = (this.gy = h - 0.55 * k - up * 0.25 * k),
      X = (i) => (i / (NS - 1)) * w,
      Y = (y) => gy - y * k * sq;
    const night = wait > 0 && wait < 1 ? ss(0, 0.1, wait) * ss(1, 0.8, wait) * 0.5 : 0;
    let g = c.createLinearGradient(0, 0, 0, h);
    const ev = this.ev,
      dk = ev && ev.k == "ash" ? Math.sin(Math.min(1, ev.t) * Math.PI) : 0;
    const mc = (a, b, t) => `rgb(${a.map((v, i) => Math.round(lerp(v, b[i], t))).join()})`;
    g.addColorStop(0, mc(mc2([92, 148, 184], [142, 178, 206], cut), [52, 48, 46], Math.max(dk * 0.8, night)));
    g.addColorStop(1, mc([214, 222, 204], [96, 84, 72], Math.max(dk * 0.8, night)));
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    // hills behind
    for (let q = 0; q < 2; q++) {
      c.beginPath();
      c.moveTo(0, h);
      for (let x = 0; x <= w + 12; x += 12)
        c.lineTo(
          x,
          Y(Math.max(...this.top)) -
            k * (0.35 + 0.5 * q * 0) -
            noise(x * 0.006 + q * 7 + this.off0, q) * k * (1.2 - 0.5 * q),
        );
      c.lineTo(w + 12, h);
      c.fillStyle = mc(q ? [104, 124, 92] : [132, 150, 132], [150, 140, 120], cut);
      c.fill();
    }
    if (cut < 0.5) {
      c.globalAlpha = (1 - cut * 2) * 0.86;
      for (let i = 0; i < 14; i++) {
        const x = (w * (i + 0.7 * noise(i * 1.7 + this.off0, 3))) / 13.2;
        tree(
          c,
          T0[i],
          x,
          Y(Math.max(...this.top)) - k * 0.16 - noise(x * 0.006 + 7 + this.off0, 1) * k * 0.55,
          k * 0.235 * (0.3 + 0.14 * noise(i * 3.1, 7)),
        );
      }
      c.globalAlpha = 1;
    }
    const cutY = (x) => {
      if (cut <= 0) return 1e9;
      const u = x / w,
        edge = lerp(1.25, 0.4, cut);
      return u < edge ? 1e9 : lerp(1e9, 0, 0) - 0;
    };
    // the valley the river cuts: everything above this line is gone
    const prof = (i) => {
      const u = i / (NS - 1),
        e = lerp(1.3, 0.46, cut),
        tp = this.top[i] + 0.02;
      if (u < e) return tp;
      const d = (u - e) / 0.42;
      return Math.max(-0.2, tp - d * (ht + 0.4) * (1 + 0.12 * Math.sin(u * 40)) - 0.05);
    };
    c.save();
    if (cut > 0) {
      c.beginPath();
      c.moveTo(0, h);
      for (let i = 0; i < NS; i++) c.lineTo(X(i), Y(prof(i)));
      c.lineTo(w, h);
      c.closePath();
      c.clip();
    }
    this.L.forEach((l, j) => {
      l.g = Math.min(1, (l.g ?? 1) + dt / (l.k == "ash" ? 1.6 : 1.1));
      const G = ss(0, 1, l.g);
      c.beginPath();
      c.moveTo(0, Y(l.b[0]));
      for (let i = 0; i < NS; i++) c.lineTo(X(i), Y(lerp(l.b[i], l.t[i], G)));
      for (let i = NS - 1; i >= 0; i--) c.lineTo(X(i), Y(l.b[i]));
      c.closePath();
      c.save();
      c.translate(0, Y(l.t[0]) % 256);
      c.fillStyle = tex(l.k);
      c.fill();
      c.restore();
      if (hard > 0) {
        c.fillStyle = `rgba(${l.k == "mud" ? (j % 3 == 0 ? "92,74,96" : j % 3 == 1 ? "86,82,66" : "60,66,62") : "70,50,30"},${0.22 * hard})`;
        c.fill();
      }
      if (this.sel == j) {
        c.fillStyle = "rgba(255,216,148,.34)";
        c.fill();
      } else if (this.sel >= 0 && this.m == 3) {
        c.fillStyle = "rgba(10,12,10,.30)";
        c.fill();
      }
      c.strokeStyle = "rgba(20,16,12,.38)";
      c.lineWidth = 1.2;
      c.beginPath();
      for (let i = 0; i < NS; i++) {
        const y = Y(lerp(l.b[i], l.t[i], G));
        i ? c.lineTo(X(i), y) : c.moveTo(X(i), y);
      }
      c.stroke();
      this.bones(c, j, X, Y, k, sq, hard, dt);
    });
    c.restore();
    this.bones(c, -1, X, Y, k, sq, hard, dt);
    if (cut <= 0 || cut < 1) this.green(c, w, X, Y, k, 1 - Math.max(ss(0.02, 0.12, wait), dk));
    if (cut > 0.5) {
      c.globalAlpha = ss(0.5, 1, cut);
      for (let i = 0; i < NS; i += 1) {
        const u = i / (NS - 1),
          n = noise(i * 3.1, 8);
        if (n > 0.45 && u < 0.47) {
          const x = X(i),
            y = Y(prof(i)),
            s = k * 0.1 * (1 + n);
          c.strokeStyle = "#8c8a55";
          c.lineWidth = 1.4;
          for (let q = -2; q < 3; q++) {
            c.beginPath();
            c.moveTo(x + q, y);
            c.lineTo(x + q * s * 0.4, y - s);
            c.stroke();
          }
        }
      }
      c.globalAlpha = 1;
    }
    if (cut > 0.55) {
      const a = ss(0.55, 1, cut),
        y = Y(-0.2),
        x0 = w * lerp(1, 0.8, a);
      c.fillStyle = `rgba(74,132,146,${a})`;
      c.beginPath();
      c.moveTo(x0, y + 3);
      for (let x = x0; x <= w; x += 8) c.lineTo(x, y - k * 0.07 - Math.sin(x * 0.08 + this.t * 2) * 1.5);
      c.lineTo(w, y + k * 0.12);
      c.lineTo(x0 + k * 0.2, y + k * 0.1);
      c.fill();
    }
    // overburden sinking in from above while the ages pass
    if (wait > 0.02 && wait < 0.66) {
      const o = ss(0.02, 0.3, wait) * (1 - up * 1),
        d = k * 3.4 * o;
      const y0 = Y(Math.min(...this.top) + 0);
      c.save();
      c.beginPath();
      c.moveTo(0, Y(this.top[0]));
      for (let i = 0; i < NS; i++) c.lineTo(X(i), Y(this.top[i]));
      c.lineTo(w, Y(this.top[NS - 1]) - d);
      c.lineTo(0, Y(this.top[0]) - d);
      c.closePath();
      c.clip();
      for (let i = 0; i < 9; i++) {
        const y = y0 - (d * (i + 1)) / 8 + k * 0.3;
        c.save();
        c.translate(0, y);
        c.fillStyle = tex(["mud", "sand", "mud", "swamp", "mud", "mud", "sand", "mud", "swamp"][i]);
        c.fillRect(0, 0, w, (d / 8) * (i == 3 || i == 8 ? 0.35 : 1) + 2);
        if (i == 3 || i == 8) {
          c.fillStyle = tex("mud");
          c.fillRect(0, (d / 8) * 0.35, w, (d / 8) * 0.65 + 2);
        }
        c.fillStyle = `rgba(${["70,60,48", "60,64,56", "84,72,60"][i % 3]},.16)`;
        c.fillRect(0, 0, w, d / 8 + 2);
        c.restore();
      }
      c.restore();
    }
    if (ev) {
      ev.t += dt / (ev.k == "ash" ? 2.1 : 1.5);
      const q = Math.min(1, ev.t),
        A = Math.sin(q * Math.PI);
      if (ev.k == "mud" || ev.k == "sea") {
        const lv = Math.max(...this.top) + (ev.k == "sea" ? 0.9 : 0.45) * A;
        c.fillStyle =
          ev.k == "sea" ? `rgba(38,98,116,${0.75 * A + 0.1})` : `rgba(126,98,62,${0.72 * A + 0.1})`;
        c.beginPath();
        c.moveTo(0, h);
        for (let x = 0; x <= w + 10; x += 10) c.lineTo(x, Y(lv) + Math.sin(x * 0.03 + this.t * 4) * 3);
        c.lineTo(w, h);
        c.fill();
      } else if (ev.k == "sand") {
        const l = this.L.at(-1);
        c.fillStyle = `rgba(70,122,132,${0.8 * A})`;
        c.beginPath();
        let st = 0;
        for (let i = 0; i < NS; i++)
          if (l.t[i] - l.b[i] > 0.03) {
            st ? c.lineTo(X(i), Y(l.t[i]) - 2) : c.moveTo(X(i), Y(l.t[i]) - 2);
            st = 1;
          }
        for (let i = NS - 1; i >= 0; i--)
          if (l.t[i] - l.b[i] > 0.03) c.lineTo(X(i), Y(lerp(l.b[i], l.t[i], 0.6)));
        c.fill();
      } else if (ev.k == "ash") {
        c.fillStyle = "rgba(230,226,214,.8)";
        for (let i = 0; i < 90; i++) {
          const a = noise(i * 7.7, 1) * w * 1.6 - w * 0.3 + q * 40,
            b = (noise(i * 3.3, 9) * h * 1.4 + q * h * 1.1) % (h * 0.95);
          c.fillRect(a % w, b, 2.2, 2.2);
        }
      } else {
        c.globalAlpha = A;
        for (let i = 2; i < NS; i += 2) {
          const x = X(i),
            y = Y(this.top[i]);
          c.strokeStyle = "#4f6b2f";
          c.lineWidth = 2;
          for (let j = -1; j < 2; j++) {
            c.beginPath();
            c.moveTo(x, y);
            c.quadraticCurveTo(x + j * 4, y - k * 0.3, x + j * 9, y - k * (0.45 + 0.2 * noise(i, j)));
            c.stroke();
          }
        }
        c.globalAlpha = 1;
      }
      if (ev.t >= 1) this.ev = null;
    }
    if (this.m == 3 && this.L.length < 3) this.text("No layers yet", w / 2, h / 2);
  }
  green(c, w, X, Y, k, a) {
    if (a <= 0.01) return;
    c.globalAlpha = a;
    for (let i = 0; i < NS; i++) {
      const n = noise(i * 5.3 + this.L.length * 3, 4);
      if (n < 0.42) continue;
      const x = X(i) + n * 6,
        y = Y(this.top[i]),
        s = k * 0.22 * (0.5 + n);
      c.strokeStyle = n > 0.62 ? "#567a33" : "#6d8a3e";
      c.lineWidth = 1.6;
      for (let j = -2; j < 3; j++) {
        c.beginPath();
        c.moveTo(x, y + 1);
        c.quadraticCurveTo(
          x + j * s * 0.25,
          y - s * 0.9,
          x + j * s * 0.55,
          y - s * (1.05 - Math.abs(j) * 0.22),
        );
        c.stroke();
      }
    }
    c.globalAlpha = 1;
  }
  bones(c, j, X, Y, k, sq, hard, dt) {
    for (const d of this.D) {
      const mine = d.in ? d.lay : -1;
      if (mine != j || d.gone) continue;
      if (!d.in && this.w8 <= 0 && d.wk < 1) {
        d.wk = Math.min(1, d.wk + dt / 1.7);
        const K = pic("king.webp"),
          i = d.x * (NS - 1),
          L = k * 3.1,
          q = 1 - (1 - d.wk) ** 1.6;
        if (ok(K)) {
          c.save();
          c.translate(X(i) - d.f * (1 - q) * L * 1.2, Y(d.y) + Math.sin(d.wk * 24) * k * 0.02);
          c.scale(d.f, 1);
          c.globalAlpha = Math.min(1, d.wk * 4);
          c.drawImage(K, -L * 0.5, -L * 0.485, L, L * 0.5);
          c.restore();
          c.globalAlpha = 1;
        }
        continue;
      }
      if (!d.in && this.w8 <= 0) {
        d.fall = Math.min(1, (d.fall || 0) + dt * 1.6);
        d.dead += dt / 11;
        if (d.dead >= 1) {
          d.gone = 1;
          this.say(
            "<b>Too slow.</b> Scavengers and weather got it. Nothing left to find. That’s how nearly every story ends.",
          );
          continue;
        }
      }
      if (d.in) d.fall = Math.min(1, (d.fall || 0) + dt * 1.6);
      const i = d.x * (NS - 1),
        x = X(i),
        y = Y(d.y),
        L = k * 3.1,
        B = pic("dead.webp"),
        F = pic("body.webp"),
        rot = (1 - ss(0, 1, d.fall)) * -0.9 * d.f,
        fl = 1 - ss(0.25, 0.7, d.dead) * (d.in ? 0 : 1);
      c.save();
      c.translate(x, y - (d.in ? k * 0.16 * sq : k * 0.18));
      c.scale(d.f, lerp(1, 0.8, 1 - sq) * 0.62);
      c.rotate(rot);
      const flesh = d.in
        ? Math.max(0, (d.fz ??= 1 - ss(0.25, 0.7, d.dead)) - (d.in ? hardenAge(d, dt) : 0))
        : fl;
      if (ok(B)) {
        c.globalAlpha = d.in ? 1 : ss(1.0, 0.85, d.dead);
        c.drawImage(B, -L / 2, -L * 0.27, L, L * 0.5);
      }
      if (ok(F) && flesh > 0.01) {
        c.globalAlpha = flesh;
        c.drawImage(F, -L / 2, -L * 0.27, L, L * 0.5);
      }
      c.restore();
      c.globalAlpha = 1;
    }
  }
  tap(x, y) {
    if (this.m != 3) return;
    const i = Math.round((x / this.w) * (NS - 1)),
      sq = 0.6,
      yy = (this.gy - y) / (this.k * sq);
    let s = -1;
    this.L.forEach((l, j) => {
      if (yy <= l.t[i] && yy >= l.b[i]) s = j;
    });
    if (s < 0) return;
    this.sel = s;
    const l = this.L[s],
      n = this.D.find((d) => d.in && !d.gone && d.lay == s);
    this.say(
      l.first
        ? "<b>The ground before you started.</b> Every stack has one of these."
        : `<b>${KIND[l.k].n}.</b> ${KIND[l.k].d}${n ? " <b>And there’s your T. rex.</b>" : ""}`,
    );
  }
}
const mc2 = (a, b, t) => a.map((v, i) => lerp(v, b[i], t)),
  hardenAge = (d, dt) => (d.rt = Math.min(1, (d.rt || 0) + dt * 0.22));
/* ------------------------------------------------------------------ the cliff, shared by two lessons */
const FO = [
  ["bp", "Bearpaw Shale", -5, 15],
  ["fh", "Fox Hills Sandstone", 15, 29.5],
  ["hc", "Hell Creek Formation", 29.5, 97.5],
  ["fu", "Fort Union Formation", 97.5, 122],
];
let CD;
function cliffData() {
  if (CD || !ok(pic("cliff_id.png"))) return CD;
  const i = pic("cliff_id.png"),
    c = document.createElement("canvas");
  c.width = i.naturalWidth;
  c.height = i.naturalHeight;
  const x = c.getContext("2d", { willReadFrequently: true });
  x.drawImage(i, 0, 0);
  const d = x.getImageData(0, 0, c.width, c.height).data;
  return (CD = {
    w: c.width,
    h: c.height,
    d,
    id: (u, v) => {
      const X = clamp(Math.floor(u * c.width), 0, c.width - 1),
        Y = clamp(Math.floor(v * c.height), 0, c.height - 1),
        o = (Y * c.width + X) * 4;
      return [Math.round(d[o] / 20), d[o + 1] / 1.9 - 5];
    },
    row: (u, z) => {
      const X = clamp(Math.floor(u * c.width), 0, c.width - 1);
      for (let Y = c.height - 1; Y >= 0; Y--) {
        const o = (Y * c.width + X) * 4;
        if (!d[o]) continue;
        if (d[o + 1] / 1.9 - 5 >= z) return (Y + 0.5) / c.height;
      }
      return 0;
    },
  });
}
class CliffBase extends Flat {
  constructor(...a) {
    super(...a);
    this.im = pic("cliff.webp");
    pic("cliff_id.png");
    this.z = 1;
    this.px = 0.5;
    this.py = 0.62;
  }
  place(c, l, t, w, h) {
    const i = this.im;
    if (!ok(i)) {
      this.text("Loading the cliff", l + w / 2, t + h / 2, { o: 0, c: "#a9b0a4" });
      return null;
    }
    const W = i.naturalWidth,
      H = i.naturalHeight,
      k = Math.max(w / W, h / H) * this.z,
      dw = W * k,
      dh = H * k,
      B = (this.B = {
        k,
        w: dw,
        h: dh,
        x: l - (dw - w) * clamp(this.px, 0, 1),
        y: t - (dh - h) * clamp(this.py, 0, 1),
      });
    c.save();
    c.beginPath();
    c.rect(l, t, w, h);
    c.clip();
    c.imageSmoothingQuality = "high";
    c.drawImage(i, B.x, B.y, dw, dh);
    c.restore();
    return B;
  }
  uv(x, y) {
    const B = this.B;
    return [(x - B.x) / B.w, (y - B.y) / B.h];
  }
  at(x, y) {
    const D = cliffData();
    if (!D || !this.B) return [0, 0];
    return D.id(...this.uv(x, y));
  }
  yz(u, z) {
    const D = cliffData();
    return D && this.B ? this.B.y + D.row(u, z) * this.B.h : 0;
  }
  drag(x, y, dx, dy) {
    const B = this.B;
    if (!B) return;
    if (B.w > this.w + 1) this.px = clamp(this.px - dx / (B.w - this.w), 0, 1);
    if (B.h > this.h + 1) this.py = clamp(this.py - dy / (B.h - this.h), 0, 1);
  }
}
const LATER = [
  ["turtle", 0.65, 1.0, -0.2, PI * 0.86, "still"],
  ["mammal", 0.9, -0.9, -0.1, PI * 0.12],
  ["mammal", 0.75, -1.7, 1.3, PI * 0.3],
  ["croc", 3.4, 1.4, 5.6, PI * 0.93, "still"],
];
const SCN = {
  bp: [
    "Under water",
    "Dark grey mud from the floor of the sea. You’ll find ammonites, clams, and now and then a **mosasaur**, a swimming lizard as long as a bus.",
  ],
  fh: ["On the beach", "Pale sand, left behind while the sea pulled back. Ripples, burrows and shark teeth."],
  hc: [
    "On the river plain",
    "Grey and brown mud from floods, with bands of river sand. Bones, leaves, turtle shell, teeth. **This is T. rex country.**",
  ],
  fu: [
    "In the swamp",
    "Yellow-brown sand and mud, striped with black coal. Big swamps, lots of trees, mammals getting bigger. No dinosaurs, apart from birds.",
  ],
};
/** What is a formation: the stack on one side, the world that made each piece on the other. */
export class ColS extends CliffBase {
  constructor(...a) {
    super(...a);
    pic("ammo.webp");
    this.C.flat = false;
    this.sel = null;
    this.mix = 0;
    this.fish = [];
    const r = Math.random;
    for (let i = 0; i < 26; i++) this.fish.push([r(), r(), r(), r()]);
  }
  set(p) {
    this.p = p;
    this.cx.innerHTML = "";
    this.rule = !!p.rule;
    this.C.flat = this.rule;
    this.pick(p.sel ?? null, 1);
    if (p.tap) {
      this.info = note(this.cx, "");
      this.tell();
    } else if (this.rule) {
      this.info = note(this.cx, "");
      this.man = 0.35;
    } else this.info = null;
  }
  tell() {
    if (this.info && this.sel && this.p.tap)
      this.info.innerHTML = `<b>${FO.find((f) => f[0] == this.sel)[1]}. ${SCN[this.sel][0]}.</b> ${inl(SCN[this.sel][1])}`;
  }
  pick(s, q) {
    this.sel = s;
    this.C.world(
      ...({
        fh: [2246, -146, 10.5, 1.2, { d: 12, up: 2.6 }],
        fu: [1346.6, 903.8, 8.4, -2.3, { d: 6.4, up: 1.25 }],
      }[s] || [1287, 897, 14.4, -0.8, { d: 14, up: 3 }]),
    );
    if (!s || s == "hc") this.C.cast(river(9.6));
    if (s == "fu") this.C.cast(LATER);
    if (!q) this.tell();
  }
  box() {
    const w = this.w,
      h = this.h;
    return this.rule
      ? [0, 0, w, h]
      : w > h * 0.95
        ? [0, 0, Math.round(w * 0.46), h]
        : [0, 0, w, Math.round(h * 0.56)];
  }
  /** The part of the stage the 3D view may use. */
  free() {
    const [l, t, w, h] = this.box();
    return this.rule ? null : w < this.w ? [w, 0, this.w - w, this.h] : [0, h, this.w, this.h - h];
  }
  tap(x, y) {
    const [l, t, w, h] = this.box();
    if (x > l + w || y > t + h || this.rule || !this.p.tap) return;
    const z = this.at(x, y)[1],
      f = FO.find((f) => z >= f[2] && z < f[3]);
    if (f) this.pick(f[0]);
  }
  drag(x, y, dx, dy) {
    if (this.rule && this.B) {
      this.man = clamp(this.man - dy / (this.B.h * 0.62), 0, 1);
    }
  }
  draw(c, w, h, dt) {
    c.clearRect(0, 0, w, h);
    const [l, t, bw, bh] = this.box();
    if (this.rule) {
      this.z = 2.2;
      const z = lerp(29.5, 97.5, this.man);
      this.px = 0.42;
      const D = cliffData();
      if (D) {
        const v = D.row(0.44, z),
          H = this.B ? this.B.h : h * 2;
        this.py = damp(this.py, clamp((v * H - h * 0.55) / (H - h), 0, 1), 6, dt);
      }
      const B = this.place(c, l, t, bw, bh);
      if (!B || !D) return;
      const u = (w * 0.4 - B.x) / B.w,
        y = this.yz(u, z),
        mx = w * 0.4,
        m = ((B.h * 0.0148 * 1.75) / 1.0) * 0.54,
        mpx = B.h / 126;
      for (let q = 0; q <= 70; q += 10) {
        const yy = this.yz(u, 29.5 + q);
        c.strokeStyle = "rgba(255,255,255,.5)";
        c.lineWidth = 1.5;
        c.beginPath();
        c.moveTo(w * 0.4 + 70, yy);
        c.lineTo(w * 0.4 + 92, yy);
        c.stroke();
        if (q % 20 == 0 && yy > (h > 430 ? 64 : 50) && yy < h - 8)
          this.text(q + " m", w * 0.4 + 98, yy, { s: 13, a: "left" });
      }
      const ph = 1.75 * mpx;
      c.fillStyle = "#ffd894";
      c.strokeStyle = "rgba(10,14,11,.8)";
      c.lineWidth = 2.5;
      c.beginPath();
      c.arc(mx, y - ph * 0.9, ph * 0.12, 0, 7);
      c.moveTo(mx - ph * 0.13, y);
      c.lineTo(mx - ph * 0.09, y - ph * 0.45);
      c.lineTo(mx - ph * 0.16, y - ph * 0.74);
      c.lineTo(mx + ph * 0.16, y - ph * 0.74);
      c.lineTo(mx + ph * 0.09, y - ph * 0.45);
      c.lineTo(mx + ph * 0.13, y);
      c.closePath();
      c.stroke();
      c.fill();
      c.strokeStyle = "#ffd894";
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(mx + ph * 0.4, y);
      c.lineTo(mx + 66, y);
      c.stroke();
      const age = 68 - ((z - 29.5) / 68) * 2;
      const lw = 214,
        lx = clamp(mx - lw - 24, 8, w),
        ly = clamp(y - 34, 8, h - 66);
      card(c, lx, ly, lw, 58);
      this.text(`${age.toFixed(2)} million years ago`, lx + lw / 2, ly + 19, { o: 0, s: 16 });
      this.text(`${Math.round(z - 29.5)} m above the bottom`, lx + lw / 2, ly + 41, {
        o: 0,
        s: 13,
        c: "#a9b0a4",
        b: 500,
      });
      this.info.innerHTML =
        "Drag up and down. The dates are a rough average, as if the mud had piled up at a steady pace.";
      return;
    }
    this.z = 1;
    this.px = bw < bh * 1.2 ? 0.42 : 0.5;
    const B = this.place(c, l, t, bw, bh);
    if (!B) return;
    const D = cliffData();
    if (!D) return;
    const side = bw < w,
      U = (l + bw * 0.5 - B.x) / B.w;
    for (const [id, n, a, b] of FO) {
      const y0 = this.yz(U, b > 120 ? 113 : b),
        y1 = this.yz(U, Math.max(a, 0.6)),
        on = this.sel == id;
      if (this.sel && !on && this.p.tap) {
        c.fillStyle = "rgba(8,12,9,.42)";
        this.band(c, l, bw, a, b);
      }
      const lw = Math.min(bw - 24, 230),
        X = l + 12,
        Y = (y0 + y1) / 2;
      c.strokeStyle = on ? "#ffd894" : "rgba(255,255,255,.75)";
      c.lineWidth = on ? 4 : 2;
      c.beginPath();
      c.moveTo(l + bw - 8, y0 + 2);
      c.lineTo(l + bw - 16, y0 + 2);
      c.lineTo(l + bw - 16, y1 - 2);
      c.lineTo(l + bw - 8, y1 - 2);
      c.stroke();
      c.font = "600 15px B";
      const tw = c.measureText(n).width + 22;
      card(c, l + bw - 26 - tw, Y - 15, tw, 30, 6, on ? "#e6a53a" : "rgba(13,18,14,.82)");
      this.text(n, l + bw - 26 - tw / 2, Y + 1, { o: 0, s: 15, c: on ? "#1b1405" : "#f3f4ec" });
    }
    if (this.sel == "bp") this.sea(c, ...(side ? [bw, 0, w - bw, h] : [0, bh, w, h - bh]), dt);
    c.fillStyle = "rgba(8,12,9,.9)";
    side ? c.fillRect(bw - 1, 0, 3, h) : c.fillRect(0, bh - 1, w, 3);
  }
  band(c, l, bw, a, b) {
    c.beginPath();
    const n = 24;
    for (let i = 0; i <= n; i++) {
      const x = l + (bw * i) / n,
        u = (x - this.B.x) / this.B.w,
        y = b > 120 ? this.B.y : this.yz(u, b);
      i ? c.lineTo(x, y) : c.moveTo(x, y);
    }
    for (let i = n; i >= 0; i--) {
      const x = l + (bw * i) / n,
        u = (x - this.B.x) / this.B.w;
      c.lineTo(x, a < 0 ? this.B.y + this.B.h : this.yz(u, a));
    }
    c.closePath();
    c.fill();
  }
  /** The sea that left the Bearpaw mud behind. */
  sea(c, l, t, w, h, dt) {
    c.save();
    c.beginPath();
    c.rect(l, t, w, h);
    c.clip();
    const g = c.createLinearGradient(0, t, 0, t + h);
    g.addColorStop(0, "#3f93a6");
    g.addColorStop(0.5, "#1b5566");
    g.addColorStop(1, "#0c2a34");
    c.fillStyle = g;
    c.fillRect(l, t, w, h);
    const T = this.t;
    c.globalCompositeOperation = "lighter";
    for (let i = 0; i < 9; i++) {
      const x = l + w * (i / 7) - 40 + Math.sin(T * 0.2 + i) * 24,
        a = 0.11 + 0.05 * Math.sin(T * 0.5 + i * 2),
        q = c.createLinearGradient(0, t, 0, t + h * 0.92);
      q.addColorStop(0, `rgba(160,226,230,${a})`);
      q.addColorStop(1, "rgba(160,226,230,0)");
      c.fillStyle = q;
      c.beginPath();
      c.moveTo(x - 10, t);
      c.lineTo(x + 16, t);
      c.lineTo(x + 118, t + h * 0.92);
      c.lineTo(x + 20, t + h * 0.92);
      c.fill();
    }
    c.globalCompositeOperation = "source-over";
    c.fillStyle = "#26343a";
    c.beginPath();
    c.moveTo(l, t + h);
    for (let x = 0; x <= w; x += 10)
      c.lineTo(l + x, t + h * 0.9 + Math.sin(x * 0.02) * 5 + noise(x * 0.05, 2) * 9);
    c.lineTo(l + w, t + h);
    c.fill();
    for (const [a, b, s, o] of this.fish.slice(8)) {
      const x = l + ((a + T * (0.012 + 0.02 * s)) % 1.1) * w,
        y = t + h * (0.12 + 0.5 * b) + Math.sin(T + o * 9) * 5,
        q = 4 + s * 5;
      c.fillStyle = "rgba(190,220,222,.55)";
      c.beginPath();
      c.ellipse(x, y, q, q * 0.36, 0, 0, 7);
      c.moveTo(x - q * 0.8, y);
      c.lineTo(x - q * 1.6, y - q * 0.4);
      c.lineTo(x - q * 1.6, y + q * 0.4);
      c.fill();
    }
    {
      // a mosasaur, a lizard that went back to the sea
      const L = Math.min(w * 0.62, 430),
        X = l + w * 0.5 + Math.sin(T * 0.11) * w * 0.12,
        Y0 = t + h * 0.4 + Math.sin(T * 0.3) * 10;
      c.save();
      c.translate(X, Y0);
      const up = [],
        dn = [];
      for (let i = 0; i <= 30; i++) {
        const u = i / 30,
          x = (u - 0.5) * L,
          y = Math.sin(u * 5.2 - T * 1.6) * L * 0.045 * (u * u) * 1.5,
          r =
            L *
            (0.012 +
              0.06 *
                Math.sin(Math.min(1, u * 1.25 + 0.06) * Math.PI) ** 0.8 *
                (u < 0.8 ? 1 : 1 - (u - 0.8) * 4.4));
        up.push([-x, y - r]);
        dn.unshift([-x, y + r * 0.9]);
      }
      const f = (a, b, s) => {
        const i = Math.round(a * 30),
          p = up[i];
        c.beginPath();
        c.ellipse(
          p[0] - s * L * 0.035,
          p[1] + L * 0.115,
          L * (a < 0.4 ? 0.078 : 0.058),
          L * (a < 0.4 ? 0.026 : 0.021),
          b + Math.sin(T * 1.1 + a * 9) * 0.2,
          0,
          7,
        );
        c.fill();
      };
      c.fillStyle = "#16333b";
      f(0.26, -0.9, 1);
      f(0.6, -0.8, 1);
      c.beginPath();
      c.moveTo(...up[0]);
      for (const q of up) c.lineTo(...q);
      const e = up.at(-1);
      c.lineTo(e[0] + L * 0.012, e[1] - L * 0.022);
      c.lineTo(e[0] - L * 0.002, e[1] + L * 0.004);
      c.lineTo(e[0] - L * 0.055, e[1] + L * 0.098);
      c.lineTo(e[0] + L * 0.022, e[1] + L * 0.026);
      for (const q of dn) c.lineTo(...q);
      c.closePath();
      const gg = c.createLinearGradient(0, -L * 0.07, 0, L * 0.07);
      gg.addColorStop(0, "#1f4048");
      gg.addColorStop(1, "#86a7a6");
      c.fillStyle = gg;
      c.fill();
      const hd = up[2];
      c.fillStyle = "#e8d9a0";
      c.beginPath();
      c.arc(hd[0] - L * 0.012, hd[1] + L * 0.018, L * 0.0065, 0, 7);
      c.fill();
      c.strokeStyle = "rgba(12,30,36,.8)";
      c.lineWidth = 1.4;
      c.beginPath();
      c.moveTo(up[0][0], up[0][1] + L * 0.014);
      c.lineTo(hd[0] - L * 0.045, hd[1] + L * 0.048);
      c.stroke();
      c.restore();
    }
    const A = pic("ammo.webp");
    if (ok(A))
      for (let i = 0; i < 4; i++) {
        const [a, b, s] = this.fish[i],
          q = Math.min(w, h) * (0.07 + 0.07 * s),
          x = l + w * ((a + T * 0.006 * (i % 2 ? 1 : -1) + 2) % 1),
          y = t + h * (0.55 + 0.3 * b) + Math.sin(T * 0.7 + i * 2) * 6;
        c.save();
        c.translate(x, y);
        c.rotate(Math.sin(T * 0.5 + i) * 0.08);
        c.strokeStyle = "#d9b28c";
        c.lineWidth = 2;
        for (let j = 0; j < 6; j++) {
          const u = (j + 0.5) / 6,
            X = q * (0.1 + 0.1 * u),
            Y = q * (0.19 + 0.19 * u),
            wv = Math.sin(T * 2 + j) * q * 0.03;
          c.beginPath();
          c.moveTo(X, Y);
          c.quadraticCurveTo(
            X + q * 0.16,
            Y - q * 0.06 + wv,
            X + q * (0.26 + 0.05 * Math.sin(j * 2)),
            Y - q * 0.1 + (u - 0.5) * q * 0.22 + wv,
          );
          c.stroke();
        }
        c.drawImage(A, -q / 2, -q / 2, q, q);
        c.restore();
      }
    c.restore();
  }
}
/* ------------------------------------------------------------------ reading the cliff */
const RK = {
  1: [
    "sea",
    "Dark shale",
    "Fine mud that settled in deep, still water. The coiled shell is an **ammonite**, and ammonites only ever lived in the sea.",
  ],
  2: [
    "beach",
    "Pale sandstone",
    "Each tilted line was the front of a ripple. Moving water did that. Clean, even sand means waves, so this was a beach.",
  ],
  3: [
    "bone",
    "River sand",
    "Rivers roll bones and teeth along and drop them together. The holes in this one held marrow.",
  ],
  5: [
    "bone",
    "An old river bed",
    "Pale sand in a flat lens: a river ran here until it filled itself in. The holes in this piece of bone held marrow.",
  ],
  4: [
    "pop",
    "Popcorn mud",
    "Flood mud mixed with volcanic ash. It swells when wet and shrinks when dry, until it looks like popcorn. See this in Montana, and start looking for bones.",
  ],
  6: [
    "soil",
    "Brown band",
    "The floor of an old swamp. The black threads are **roots**, so plants stood right here. One of them dropped this leaf.",
  ],
  7: [
    "clay",
    "Two thin stripes",
    "Three centimetres of clay. The lower stripe fell from the sky as droplets of molten rock. The upper one holds iridium from space, and grains of quartz that a huge shock cracked. **This is the asteroid.**",
  ],
  8: [
    "coal",
    "Brown coal",
    "Lignite. Plants sank into a swamp faster than they could rot. Above the asteroid line there’s far more of it than below.",
  ],
  9: [
    "beach",
    "Yellow sand and silt",
    "Rivers again, but a different world. Search here your whole life and you won’t find a dinosaur.",
  ],
  10: [
    "clink",
    "Red clinker",
    "A coal seam caught fire and baked the rock above it like clay in a kiln. It’s hard, so it makes the cap of the hill.",
  ],
  11: [null, "Today", "Grass, soil and cow pats. The newest layer of all, and it’s being made right now."],
  12: [
    null,
    "The valley floor",
    "Everything that has washed off the cliff ends up here, bits of bone included. Plenty of digs start by following crumbs uphill.",
  ],
};
const WANT = [1, 2, 3, 4, 6, 7, 8, 10];
const ASK = {
  old: {
    im: "sea",
    ok: (i) => i == 1,
    y: "Sea mud, some 70 million years old or more. It was there first, so everything else had to land on top of it.",
    n: (i) =>
      i == 12 || i == 11
        ? "That’s today’s soil. It’s the newest thing in the picture."
        : "There’s something older underneath. Look further down.",
  },
  rex: {
    im: "pop",
    ok: (i, z) => [3, 4, 5, 6].includes(i),
    y: "Good place to start. Grey mud and river sand between the white beach and the first thick coal: that’s Hell Creek. Now walk slowly and look for anything brown that isn’t a rock.",
    n: (i, z) =>
      i == 1
        ? "You’d find a mosasaur here, if you’re lucky. T. rex didn’t live in the sea."
        : i == 2
          ? "Beach sand. A shark tooth, maybe. Go up a bit."
          : i == 12
            ? "Loose stuff at the bottom. A crumb of bone here would tell you to look further up."
            : "Too high. Up here they were already gone.",
  },
  river: {
    im: "bone",
    ok: (i) => i == 5 || i == 3,
    y: "That’s one. The flat top was the water’s surface, the curved bottom was the bed. The river cut into the mud, filled up with sand and moved on.",
    n: () => "Look for a pale lens inside the grey: flat on top, curved below.",
  },
  last: {
    im: "clay",
    ok: (i, z, d) => i == 7 || d < 17,
    y: "There it is. Below this line there are dinosaurs. Above it, there aren’t. Three centimetres thick, and you can put your finger on it.",
    n: (i, z) =>
      z < 96.2
        ? "Further up. The dinosaurs are still alive down here."
        : "A little lower. Look for the first thick black line above the grey.",
  },
};
export class ReadS extends CliffBase {
  constructor(...a) {
    super(...a);
    for (const r of Object.values(RK)) if (r[0]) pic("len_" + r[0] + ".webp");
    this.seen = new Set();
    this.lx = 0.5;
    this.ly = 0.5;
    this.fx = null;
  }
  set(p) {
    this.p = p;
    this.cx.innerHTML = "";
    this.hit = null;
    this.z = 1;
    this.last = 0;
    if (p.rule) this.info = null;
    else if (p.lens) {
      this.info = note(this.cx, "");
      this.cnt = note(this.cx, "");
      this.cnt.className = "dim";
      this.look(1);
    } else this.info = note(this.cx, '<span class="dim">Drag sideways to see more of the cliff.</span>');
  }
  look(f) {
    const w = this.w,
      h = this.h,
      x = this.lx * w,
      y = this.ly * h;
    let [i, z] = this.at(x, y);
    if (i && z > 96.6 && z < 98.3) i = 7;
    if (i == this.last && !f) return;
    this.last = i;
    const r = RK[i];
    if (!r) {
      this.info.innerHTML = "Nothing but sky up here.";
      return;
    }
    this.info.innerHTML = `<b>${r[1]}.</b> ${inl(r[2])}`;
    const k = i == 5 ? 3 : i;
    if (WANT.includes(k)) this.seen.add(k);
    this.cnt.textContent =
      this.seen.size >= 8
        ? "All eight found. You can read this cliff now."
        : `${this.seen.size} of 8 kinds found`;
  }
  down(x, y) {
    if (this.p.lens) this.mv(x, y);
  }
  drag(x, y, dx, dy) {
    this.p.lens ? this.mv(x, y) : super.drag(x, y, dx, dy);
  }
  hover(x, y) {
    if (this.p?.lens) this.mv(x, y);
  }
  mv(x, y) {
    this.lx = clamp(x / this.w, 0, 1);
    this.ly = clamp(y / this.h, 0, 1);
    this.used = 1;
    this.look();
  }
  tap(x, y) {
    const a = ASK[this.p.ask];
    if (!a) return;
    const [i, z] = this.at(x, y);
    if (!i) {
      this.info.innerHTML = "That’s the sky.";
      return;
    }
    const u = this.uv(x, y)[0],
      good = a.ok(i, z, Math.abs(this.yz(u, 97.5) - y));
    this.hit = { x: x / this.w, y: y / this.h, good, t: 0, im: a.im };
    this.info.innerHTML = `<b class="${good ? "yes" : "no"}">${good ? "Yes." : "Not quite."}</b> ${good ? a.y : a.n(i, z)}`;
    this.C.g.snd.play(good ? "note" : "ui");
  }
  draw(c, w, h, dt) {
    c.fillStyle = "#0c100d";
    c.fillRect(0, 0, w, h);
    const B = this.place(c, 0, 0, w, h);
    if (!B || !cliffData()) return;
    const p = this.p;
    if (p.rule) {
      const L = [
        [4, "1", "about 72 million years"],
        [22, "2", "70"],
        [52, "3", "67.5"],
        [80, "4", "66.5"],
        [105, "5", "65.5"],
      ];
      L.forEach(([z, n, a], i) => {
        const e = ss(i * 0.35, i * 0.35 + 0.5, this.t);
        if (e <= 0) return;
        const x = w * 0.5,
          y = this.yz((x - B.x) / B.w, z);
        c.globalAlpha = e;
        c.beginPath();
        c.arc(x, y, 17, 0, 7);
        c.fillStyle = "#e6a53a";
        c.fill();
        this.text(n, x, y + 1, { o: 0, s: 18, c: "#1b1405" });
        this.text(i ? a + " million" : a, x + 28, y + 1, { s: 15, a: "left" });
        c.globalAlpha = 1;
      });
      const e = ss(1.8, 2.4, this.t);
      if (e > 0) {
        c.globalAlpha = e;
        const x = w * 0.5 - 34,
          a = this.yz((x - B.x) / B.w, 3),
          b = this.yz((x - B.x) / B.w, 108);
        c.strokeStyle = "#ffd894";
        c.lineWidth = 3;
        c.beginPath();
        c.moveTo(x, a);
        c.lineTo(x, b);
        c.moveTo(x - 8, b + 12);
        c.lineTo(x, b);
        c.lineTo(x + 8, b + 12);
        c.stroke();
        this.text("younger", x - 12, b + 18, { s: 15, a: "right", c: "#ffd894" });
        this.text("older", x - 12, a - 6, { s: 15, a: "right", c: "#ffd894" });
        c.globalAlpha = 1;
      }
    }
    if (p.lens) {
      if (!this.used) {
        this.lx = 0.5 + 0.18 * Math.sin(this.t * 0.5);
        this.ly = 0.52 + 0.24 * Math.sin(this.t * 0.37 + 1);
        this.look();
      }
      const x = this.lx * w,
        y = this.ly * h,
        r = RK[this.last];
      this.glass(c, x, y, clamp(Math.min(w, h) * 0.24, 74, 132), r && r[0], w, h);
    }
    if (this.hit) {
      const q = this.hit;
      q.t += dt;
      const x = q.x * w,
        y = q.y * h;
      c.strokeStyle = q.good ? "#b9d58a" : "#ff9d7e";
      c.lineWidth = 4;
      c.beginPath();
      c.arc(x, y, 16 + 3 * Math.sin(q.t * 4), 0, 7);
      c.stroke();
      if (q.good) {
        c.globalAlpha = Math.max(0, 1 - q.t * 1.2);
        c.beginPath();
        c.arc(x, y, 16 + q.t * 120, 0, 7);
        c.stroke();
        c.globalAlpha = 1;
        const e = ss(0.25, 0.8, q.t);
        if (e > 0) this.glass(c, x, y, clamp(Math.min(w, h) * 0.24, 74, 132) * e, q.im, w, h);
      }
    }
  }
  /** A round hand lens next to a point, showing a close-up of that rock. */
  glass(c, x, y, R, n, w, h) {
    if (R < 8) return;
    const B = this.B,
      im = n && pic("len_" + n + ".webp"),
      ox = clamp(x, R + 6, w - R - 6),
      oy = y > R * 2.1 + 10 ? y - R * 1.12 - 8 : y + R * 1.12 + 8;
    c.save();
    c.shadowColor = "rgba(0,0,0,.6)";
    c.shadowBlur = 18;
    c.beginPath();
    c.arc(ox, oy, R, 0, 7);
    c.fillStyle = "#20241f";
    c.fill();
    c.restore();
    c.save();
    c.beginPath();
    c.arc(ox, oy, R, 0, 7);
    c.clip();
    if (im && ok(im)) {
      const s = R * 2.35,
        dx = (x / w - 0.5) * R * 0.35,
        dy = (y / h - 0.5) * R * 0.35;
      c.drawImage(im, ox - s / 2 - dx, oy - s / 2 - dy, s, s);
    } else {
      const s = 2.6,
        [u, v] = this.uv(x, y);
      c.drawImage(this.im, ox - u * B.w * s, oy - v * B.h * s, B.w * s, B.h * s);
    }
    const g = c.createRadialGradient(ox - R * 0.35, oy - R * 0.45, R * 0.1, ox, oy, R);
    g.addColorStop(0, "rgba(255,255,255,.16)");
    g.addColorStop(0.6, "rgba(255,255,255,0)");
    g.addColorStop(1, "rgba(0,0,0,.38)");
    c.fillStyle = g;
    c.fillRect(ox - R, oy - R, R * 2, R * 2);
    c.restore();
    c.lineWidth = 6;
    c.strokeStyle = "#d8d2c0";
    c.beginPath();
    c.arc(ox, oy, R, 0, 7);
    c.stroke();
    c.lineWidth = 1.5;
    c.strokeStyle = "rgba(20,18,12,.8)";
    c.beginPath();
    c.arc(ox, oy, R + 3, 0, 7);
    c.stroke();
    c.beginPath();
    c.arc(x, y, 7, 0, 7);
    c.strokeStyle = "#ffd894";
    c.lineWidth = 2.5;
    c.stroke();
    const a = Math.atan2(y - oy, x - ox);
    c.beginPath();
    c.moveTo(ox + Math.cos(a) * (R + 3), oy + Math.sin(a) * (R + 3));
    c.lineTo(x - Math.cos(a) * 7, y - Math.sin(a) * 7);
    c.stroke();
  }
}
/* ------------------------------------------------------------------ from river bank to stone */
export class StoneS extends Flat {
  constructor(...a) {
    super(...a);
    this.k = 0;
    this.to = 0;
    for (const n of ["dead.webp", "body.webp", "king.webp", "trees.webp"]) pic(n);
  }
  set(p) {
    if (!this.sl)
      this.sl = slide(
        this.cx,
        {
          min: 0,
          max: 1,
          step: 0.002,
          val: p.t,
          label: "Slide through time",
          lo: "67 million years ago",
          hi: "today",
        },
        (v) => {
          this.to = v;
          this.man = 1;
          this.near(v);
        },
      );
    this.to = p.t;
    this.man = 0;
    this.sl.set(p.t);
  }
  near(v) {
    const S = [0.12, 0.32, 0.52, 0.7, 0.9];
    let i = 0;
    while (i < S.length && v > S[i]) i++;
    this.C.capOnly(i);
  }
  draw(c, w, h, dt) {
    this.k = damp(this.k, this.to, this.man ? 14 : 1.7, dt);
    const t = this.k;
    if (!this.man) this.sl.set(t);
    const ago =
      t < 0.32 ? 67 : t < 0.62 ? lerp(66.9, 40, ss(0.32, 0.62, t)) : lerp(40, 0, ss(0.62, 0.985, t));
    this.sl.say(
      `<b>${t < 0.1 ? "67 million years ago" : t < 0.17 ? "A few weeks later" : t < 0.24 ? "The flood" : t < 0.33 ? "Some years later" : ago < 0.6 ? "Today" : `${ago.toFixed(0)} million years ago`}</b>`,
    );
    const u = Math.min(w / 11.2, h / 7.0),
      gx = w * 0.47,
      base = h * 0.72,
      flood = ss(0.13, 0.19, t) * ss(0.27, 0.22, t),
      bury = ss(0.16, 0.27, t),
      flesh = 1 - ss(0.19, 0.33, t),
      fall = ss(0.05, 0.095, t),
      min = ss(0.44, 0.66, t),
      fin = ss(0.8, 0.975, t),
      hard = ss(0.32, 0.6, t);
    // how much lies on top of the animal: a little mud, then hundreds of metres, then nearly nothing
    const C0 =
        t < 0.6
          ? 1.35 * bury + 28 * ss(0.3, 0.56, t)
          : Math.exp(lerp(Math.log(29.35), Math.log(3.6), ss(0.62, 0.8, t))),
      wet = ss(0.25, 0.12, t),
      x2 = w + 20;
    const S = (x) => {
      const d = (x - gx) / u,
        n = (noise(x * 0.007 + 4.2, 1) - 0.5) * 0.3;
      let a = C0 + n - wet * ss(4.0, 5.0, d) * 0.75;
      if (fin > 0)
        a = lerp(
          a,
          lerp(2.05, 0.4, ss(0.1, 4.3, d)) + ss(-1.8, -6.5, d) * 3.6 + 0.09 * Math.sin(d * 2.3) + n * 0.3,
          fin,
        );
      return base - a * u;
    };
    const g = c.createLinearGradient(0, 0, 0, h),
      mx = (a, b, q) => a.map((v, i) => Math.round(lerp(v, b[i], q))).join();
    g.addColorStop(0, `rgb(${mx(mc2([92, 150, 190], [120, 172, 208], fin), [66, 78, 90], flood)})`);
    g.addColorStop(1, `rgb(${mx(mc2([224, 226, 206], [226, 226, 212], fin), [150, 152, 146], flood)})`);
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    const S0 = S(gx);
    if (S0 > -120 && fin < 0.6) {
      const a = 1 - fin * 1.6;
      c.globalAlpha = a;
      for (const [q, k, al] of [
        [1.55, 0.16, 0.55],
        [0.62, 0.25, 0.9],
      ]) {
        c.fillStyle = t > 0.6 ? (q > 1 ? "#b3b08a" : "#a3a067") : q > 1 ? "#8fa58c" : "#6d8a5c";
        c.beginPath();
        c.moveTo(-20, h);
        for (let x = -20; x <= x2; x += 12)
          c.lineTo(x, S(x) - u * (q * 0.45 + q * 0.55 * noise(x * 0.006 + q * 9, 5)));
        c.lineTo(x2, h);
        c.fill();
        c.globalAlpha = t < 0.6 ? a * al : 0;
        for (let i = 0; t < 0.6 && i < 13; i++) {
          const x = (w * (i + 0.75 * noise(i * 1.9 + q * 7, 3))) / 12.2 - 8;
          tree(
            c,
            T0[(i * 3 + (q > 1 ? 5 : 0)) % 16],
            x,
            S(x) - u * (q * 0.4 + q * 0.55 * noise(x * 0.006 + q * 9, 5)),
            u * 0.62 * k * (0.85 + 0.4 * noise(i * 2.3, q * 5)),
          );
        }
        c.globalAlpha = a;
      }
      c.globalAlpha = 1;
    }
    if (fin > 0.2) {
      c.globalAlpha = ss(0.2, 0.7, fin);
      for (const [co, o, q] of [
        ["#c9c0a8", 1.35, 3],
        ["#b3a88d", 0.75, 8],
      ]) {
        c.fillStyle = co;
        c.beginPath();
        c.moveTo(-20, h);
        for (let x = -20; x <= x2; x += 10) c.lineTo(x, base - u * (o + 1.1 * noise(x * 0.006 + q, 4)));
        c.lineTo(x2, h);
        c.fill();
      }
      c.globalAlpha = 1;
    }
    // the ground, layer on layer
    c.save();
    c.beginPath();
    c.moveTo(-20, h + 9);
    for (let x = -20; x <= x2; x += 6) c.lineTo(x, S(x));
    c.lineTo(x2, h + 9);
    c.closePath();
    c.clip();
    const LY = [
        ["mud", -9, -1.75],
        ["sand", -1.75, -0.95],
        ["mud", -0.95, -0.02],
        ["mud", -0.02, 1.35],
        ["ash", 1.35, 1.5],
        ["mud", 1.5, 2.6],
        ["swamp", 2.6, 2.85],
        ["sand", 2.85, 3.9],
        ["mud", 3.9, 5.2],
        ["swamp", 5.2, 5.5],
        ["mud", 5.5, 7],
        ["sand", 7, 8.4],
        ["mud", 8.4, 40],
      ],
      press = lerp(1, 0.74, ss(0.34, 0.56, t)),
      wv = (x, i) => (noise(x * 0.007 + i * 3, 2) - 0.5) * u * 0.16;
    LY.forEach(([k, a, b], i) => {
      const q = a >= 0 ? press : 1,
        y0 = base - b * u * q,
        y1 = base - a * u * q;
      if (y1 < -20 || y0 > h + 20) return;
      const o = ((y1 % 256) + 256) % 256;
      c.save();
      c.translate(0, o);
      c.fillStyle = tex(k);
      c.beginPath();
      c.moveTo(-20, y1 + wv(-20, i) - o);
      for (let x = -20; x <= x2; x += 16) c.lineTo(x, y1 + wv(x, i) - o);
      for (let x = x2; x >= -20; x -= 16) c.lineTo(x, y0 - 1.5 + wv(x, i + 1) - o);
      c.closePath();
      c.fill();
      c.fillStyle = `rgba(${["86,70,60", "60,62,58", "78,66,84"][i % 3]},${0.26 * hard})`;
      c.fill();
      c.restore();
    });
    if (min > 0 && t < 0.8) {
      const a = ss(0.44, 0.5, t) * ss(0.8, 0.72, t);
      for (let i = 0; i < 110; i++) {
        const q = (noise(i * 7.1, 2) + this.t * (0.03 + 0.05 * noise(i * 2.3, 5))) % 1,
          x = noise(i * 3.7, 8) * w * 1.2 - w * 0.1,
          y = base - u * 3.4 + q * u * 5.4;
        c.fillStyle = `rgba(158,222,244,${a * 0.9 * Math.sin(q * Math.PI)})`;
        c.beginPath();
        c.ellipse(x + Math.sin(q * 9 + i) * 8, y, 2, 3.4, 0, 0, 7);
        c.fill();
      }
    }
    c.restore();
    if (wet > 0) {
      const X = gx + u * 4.4,
        Y = base + u * 0.2;
      c.globalAlpha = wet;
      c.fillStyle = "#4d8794";
      c.beginPath();
      c.moveTo(X, Y);
      for (let x = X; x <= x2; x += 9) c.lineTo(x, Y - Math.sin(x * 0.05 + this.t * 2) * 1.6);
      for (let x = x2; x >= X; x -= 8) c.lineTo(x, Math.max(Y, S(x) + 1));
      c.fill();
      c.globalAlpha = 1;
    }
    // the animal: walking, lying, bones, stone
    const L = u * 8.2,
      B = pic("dead.webp"),
      F = pic("body.webp"),
      K = pic("king.webp"),
      lie = () => {
        c.translate(gx, base - u * 0.18);
        c.scale(1, 0.6);
      };
    if (fall < 1 && ok(K)) {
      const e = ss(0, 0.035, t);
      c.save();
      c.globalAlpha = 1 - fall;
      c.translate(gx - (1 - e) * u * 1.2, base + u * 0.03);
      c.rotate(fall * 0.1);
      c.scale(1, 1 - fall * 0.35);
      c.drawImage(K, -L * 0.52, -L * 0.485, L, L * 0.5);
      c.restore();
    }
    if (fall > 0) {
      const a = ss(0.6, 0.2, flesh) * fall;
      if (ok(B) && a > 0) {
        c.save();
        c.globalAlpha = a;
        lie();
        c.drawImage(B, -L / 2, -L * 0.27, L, L * 0.5);
        if (min > 0) {
          this.dark ??= (() => {
            const q = document.createElement("canvas");
            q.width = B.naturalWidth;
            q.height = B.naturalHeight;
            const z = q.getContext("2d");
            z.drawImage(B, 0, 0);
            z.globalCompositeOperation = "multiply";
            z.fillStyle = "#7a4c2c";
            z.fillRect(0, 0, q.width, q.height);
            z.globalCompositeOperation = "destination-in";
            z.drawImage(B, 0, 0);
            return q;
          })();
          c.globalAlpha = a * min;
          c.drawImage(this.dark, -L / 2, -L * 0.27, L, L * 0.5);
        }
        c.restore();
      }
      if (ok(F) && flesh > 0) {
        c.save();
        c.globalAlpha = fall * flesh;
        lie();
        c.drawImage(F, -L / 2, -L * 0.27, L, L * 0.5);
        c.restore();
      }
    }
    if (flood > 0) {
      const lv = S(gx) - u * 1.1 * flood;
      c.fillStyle = `rgba(124,96,60,${0.8 * flood})`;
      c.beginPath();
      c.moveTo(-20, h);
      for (let x = -20; x <= x2; x += 8)
        c.lineTo(x, lv + Math.sin(x * 0.02 + this.t * 3) * 4 + Math.sin(x * 0.047 - this.t * 2) * 2);
      c.lineTo(x2, h);
      c.fill();
    }
    if (S0 > -40 && fin < 0.3) {
      c.globalAlpha = (1 - flood) * (1 - fin * 3);
      for (let i = 0; i < 54; i++) {
        const x = (w * i) / 53,
          s = u * 0.36 * (0.5 + noise(i * 5, 3)),
          n = noise(i * 9, 1);
        if (n < 0.36 || (wet > 0.1 && x > gx + u * 4.2)) continue;
        const y = S(x);
        c.strokeStyle = t > 0.6 ? "#9a9a55" : n > 0.66 ? "#5f8238" : "#739443";
        c.lineWidth = 1.7;
        for (let j = -2; j < 3; j++) {
          c.beginPath();
          c.moveTo(x, y + 2);
          c.quadraticCurveTo(
            x + j * s * 0.25,
            y - s * 0.9,
            x + j * s * 0.55,
            y - s * (1 - Math.abs(j) * 0.2),
          );
          c.stroke();
        }
      }
      c.globalAlpha = 1;
    }
    if (t > 0.31 && t < 0.79) {
      const a = ss(0.31, 0.4, t) * ss(0.79, 0.7, t);
      c.globalAlpha = a;
      const x = w - 34,
        y0 = h > 420 ? 76 : 62;
      c.strokeStyle = "#ffd894";
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(x, y0 + 4);
      c.lineTo(x, base - u * 1.2);
      c.moveTo(x - 8, y0 + 14);
      c.lineTo(x, y0 + 2);
      c.lineTo(x + 8, y0 + 14);
      c.stroke();
      this.text("hundreds of metres", x - 14, y0 + 26, { s: 15, a: "right" });
      this.text("of younger rock on top", x - 14, y0 + 46, { s: 15, a: "right" });
      c.globalAlpha = 1;
    }
    if (fin > 0.55) {
      c.globalAlpha = ss(0.55, 0.75, fin);
      for (let i = 0; i < 40; i++) {
        const n = noise(i * 3.7, 6);
        if (n < 0.55) continue;
        const x = (w * i) / 39,
          y = S(x),
          s = u * 0.12 * (1 + n);
        c.strokeStyle = "#8d8b58";
        c.lineWidth = 1.4;
        for (let j = -2; j < 3; j++) {
          c.beginPath();
          c.moveTo(x + j, y + 1);
          c.lineTo(x + j * s * 0.45, y - s);
          c.stroke();
        }
      }
      c.globalAlpha = 1;
    }
    if (fin > 0.86) {
      const a = ss(0.86, 1, fin),
        x = gx + u * lerp(6.6, 4.35, a);
      walker(c, x, S(x) + 3, u * 1.09, -1, a < 0.98 ? this.t * 7 : 1.0);
      if (a > 0.95) {
        c.globalAlpha = ss(0.95, 1, a) * (0.6 + 0.4 * Math.sin(this.t * 4));
        c.strokeStyle = "#ffd894";
        c.lineWidth = 3;
        c.beginPath();
        c.ellipse(gx + u * 2.3, base - u * 1.08, u * 0.8, u * 0.6, 0, 0, 7);
        c.stroke();
        c.globalAlpha = 1;
      }
    }
  }
}
/* ------------------------------------------------------------------ the dig */
const PARTS = [
  [
    "The skull",
    "Teeth like bananas, and a head that weighed as much as a cow. No question who this is.",
    0.745,
    0.215,
    0.075,
  ],
  ["The neck", "Bent back over the spine. Lots of skeletons end up like this.", 0.855, 0.36, 0.055],
  ["The ribs", "Still in rows, so the body was covered before it could fall apart.", 0.715, 0.5, 0.075],
  ["The hips", "As big as a dining table. This holds the leg muscles.", 0.585, 0.475, 0.055],
  ["A leg", "The thigh bone tells you the weight, and its rings tell you the age.", 0.61, 0.7, 0.085],
  ["An arm", "No longer than yours, twice as thick. Two fingers.", 0.785, 0.545, 0.04],
  ["The tail", "About forty bones, and all of them in order. That’s rare.", 0.36, 0.44, 0.13],
];
export class DigS extends Flat {
  constructor(...a) {
    super(...a);
    this.A = pic("dig_a.webp");
    this.Bi = pic("dig_b.webp");
    this.Ci = pic("dig_c.webp");
    this.K = pic("dig_mask.png");
    pic("stand.webp");
    this.tool = "pick";
    this.broke = 0;
    this.P = [];
    this.got = new Set();
    this.m = "find";
    this.jk = 0;
    this.gd = 0;
    this.G = 48 * 30;
    this.op = new Uint8Array(48 * 30);
  }
  fit() {
    this.cv = null;
  }
  /** Where the picture goes. On a wide screen the whole skeleton has to fit under the title; `side` fills what's left with bare ground. */
  box() {
    const r = 1.6,
      w = this.w,
      h = this.h,
      k = Math.min(Math.max(w / r, h), Math.max((h - 60) / 0.86, h, w / r / 1.56)),
      W = k * r;
    const ax = w / h < 1.6 ? 0.74 : 0.5;
    return [(w - W) * ax, clamp(56 - 0.07 * k, h - k, 0), W, k];
  }
  side(c, w, l, t, W, H) {
    if (l < 1) return;
    for (const x of [l, l + 2 * W]) {
      c.save();
      c.translate(x, t);
      c.scale(-1, 1);
      c.drawImage(this.A, 0, 0, W, H);
      c.restore();
    }
  }
  /** The covered picture with holes rubbed in it. */
  cover() {
    if (this.cv || !ok(this.A)) return;
    const c = (this.cv = document.createElement("canvas"));
    c.width = 1440;
    c.height = 900;
    const x = (this.cc = c.getContext("2d"));
    x.drawImage(this.A, 0, 0, 1440, 900);
    if (this.st) for (const q of this.st) this.rub(q[0], q[1], q[2], 1);
  }
  set(p) {
    this.m = p.m;
    this.cx.innerHTML = "";
    this.st ??= [];
    this.tl = this.info = null;
    if (p.m == "find")
      this.info = note(
        this.cx,
        '<span class="dim">Twelve metres of hillside, seen from above. Find what doesn’t belong.</span>',
      );
    if (p.m == "dig") {
      this.tl = seg(
        this.cx,
        [
          ["pick", "Pick"],
          ["brush", "Brush"],
          ["all", "Finish it for me"],
        ],
        (k) => {
          if (k == "all") {
            this.auto = 1;
            this.tl.pick(this.tool);
          } else this.tool = k;
        },
        this.tool,
      );
      this.info = note(this.cx, "");
      this.stat();
    } else if (p.m != "find" && !this.done) this.clear();
    if (p.m == "map")
      this.info = note(this.cx, "Each square is one metre. The animal was about 12 metres long.");
    if (p.m == "jacket")
      this.info = note(this.cx, "Seven jackets, numbered, so the lab knows which piece goes where.");
    if (p.m == "lab") {
      this.info = null;
      const d = document.createElement("div");
      d.className = "bars";
      d.innerHTML = [
        ["Digging it up", "about 1,000 hours", 3.4, ""],
        ["Cleaning it in the lab", "more than 30,000 hours", 100, "hi"],
      ]
        .map(
          ([n, t, v, k]) =>
            `<div class="bar ${k}"><span>${n}</span><i><b style="left:0;width:${v}%"></b></i><em>${t}</em></div>`,
        )
        .join("");
      this.cx.append(d);
      note(
        this.cx,
        '<span class="dim">All hands added up. The digging hours are our own sum, with ten-hour days.</span>',
      );
    }
  }
  clear() {
    this.done = 1;
    this.op.fill(1);
    this.cover();
    if (this.cc) this.cc.clearRect(0, 0, 1440, 900);
    for (let i = 0; i < PARTS.length; i++) this.got.add(i);
  }
  stat(t) {
    const n = this.op.reduce((a, b) => a + b, 0) / this.G;
    const k = Math.min(100, Math.round((n / 0.52) * 100));
    if (this.info)
      this.info.innerHTML = `${t || "Start where the bone sticks out."} <span class="dim">${k}% clear${this.broke ? `, ${this.broke} ${this.broke == 1 ? "bone" : "bones"} chipped` : ""}</span>`;
    if (k >= 100 && !this.done) {
      this.clear();
      this.info.innerHTML = `<b>That’s the whole animal.</b> ${this.broke ? `You chipped ${this.broke} ${this.broke == 1 ? "bone" : "bones"}. It happens to everyone, and glue exists.` : "And not a single chipped bone."}`;
      this.C.g.snd.play("note");
    }
  }
  uv(x, y) {
    const [l, t, w, h] = this.box();
    return [(x - l) / w, (y - t) / h];
  }
  bone(u, v) {
    if (!this.kd) {
      if (!ok(this.K)) return 0;
      const c = document.createElement("canvas");
      c.width = this.K.naturalWidth;
      c.height = this.K.naturalHeight;
      const x = c.getContext("2d");
      x.drawImage(this.K, 0, 0);
      this.kw = c.width;
      this.kh = c.height;
      this.kd = x.getImageData(0, 0, c.width, c.height).data;
    }
    const X = clamp(Math.floor(u * this.kw), 0, this.kw - 1),
      Y = clamp(Math.floor(v * this.kh), 0, this.kh - 1);
    return this.kd[(Y * this.kw + X) * 4] > 127;
  }
  rub(u, v, r, q) {
    const x = this.cc;
    if (!x) return;
    x.globalCompositeOperation = "destination-out";
    const X = u * 1440,
      Y = v * 900,
      n = q ? 1 : 3;
    for (let i = 0; i < n; i++) {
      const a = X + (Math.random() - 0.5) * r * 0.7,
        b = Y + (Math.random() - 0.5) * r * 0.7,
        R = r * (0.75 + Math.random() * 0.4),
        g = x.createRadialGradient(a, b, R * 0.45, a, b, R);
      g.addColorStop(0, "rgba(0,0,0,1)");
      g.addColorStop(1, "rgba(0,0,0,0)");
      x.fillStyle = g;
      x.beginPath();
      x.arc(a, b, R, 0, 7);
      x.fill();
    }
    x.globalCompositeOperation = "source-over";
    if (!q) this.st.push([u, v, r]);
    for (let i = -3; i < 4; i++)
      for (let j = -3; j < 4; j++) {
        const gx = Math.floor(u * 48) + i,
          gy = Math.floor(v * 30) + j;
        if (gx < 0 || gy < 0 || gx > 47 || gy > 29) continue;
        if (Math.hypot((gx + 0.5) * 30 - X, (gy + 0.5) * 30 - Y) < r * 0.85) this.op[gy * 48 + gx] = 1;
      }
  }
  work(x, y, s = 1) {
    if (this.m != "dig" || this.done) return;
    const [u, v] = this.uv(x, y);
    if (u < 0 || v < 0 || u > 1 || v > 1) return;
    this.cover();
    const pk = this.tool == "pick",
      now = this.t;
    if (now - (this.lw || 0) < (pk ? 0.1 : 0.03)) return;
    this.lw = now;
    const bn = this.bone(u, v) && !this.op[Math.floor(v * 30) * 48 + Math.floor(u * 48)];
    if (pk && bn && Math.random() < 0.55) {
      this.broke++;
      this.C.g.snd.play("clonk", 0.4);
      this.P.push({ x, y, t: 0, k: "x" });
      this.stat('<b class="no">Crack.</b> That was bone. Switch to the brush here.');
      return;
    }
    this.rub(u, v, pk ? 82 : 52);
    if (Math.random() < 0.5) this.C.g.snd.play(pk ? "step" : "sniff", pk ? 0.9 : 0.2, pk ? 0 : 8);
    for (let i = 0; i < (pk ? 5 : 3); i++)
      this.P.push({
        x,
        y,
        t: 0,
        vx: (Math.random() - 0.5) * (pk ? 170 : 70),
        vy: -40 - Math.random() * (pk ? 150 : 50),
        s: pk ? 2 + Math.random() * 4 : 6 + Math.random() * 12,
        k: pk ? "c" : "d",
      });
    let msg = "";
    PARTS.forEach((p, i) => {
      if (this.got.has(i)) return;
      let a = 0,
        b = 0;
      for (let gy = 0; gy < 30; gy++)
        for (let gx = 0; gx < 48; gx++) {
          const U = (gx + 0.5) / 48,
            V = (gy + 0.5) / 30;
          if (Math.hypot(U - p[2], (V - p[3]) * 0.625) < p[4]) {
            b++;
            a += this.op[gy * 48 + gx];
          }
        }
      if (a / b > 0.72) {
        this.got.add(i);
        msg = `<b>${p[0]}.</b> ${p[1]}`;
        this.C.g.snd.play("ui");
      }
    });
    if (msg) this.msg = msg;
    this.stat(this.msg || (pk ? "" : "Slow and gentle."));
  }
  down(x, y) {
    this.ptr = [x, y];
    this.work(x, y);
  }
  drag(x, y) {
    this.ptr = [x, y];
    this.work(x, y);
  }
  hover(x, y) {
    this.ptr = [x, y];
  }
  tap(x, y) {
    if (this.m != "find") return;
    const [u, v] = this.uv(x, y);
    if (Math.hypot(u - 0.66, (v - 0.41) * 0.625) < 0.085) {
      this.info.innerHTML =
        '<b class="yes">That’s it.</b> A row of spines from the back of something very big. Press Next and start digging.';
      this.fd = 1;
      this.C.g.snd.play("note");
    } else this.info.innerHTML = "Just mud. Look for a pattern: something brown, in a row.";
  }
  draw(c, w, h, dt) {
    c.fillStyle = "#4a443a";
    c.fillRect(0, 0, w, h);
    const [l, t, W, H] = this.box();
    if (!ok(this.A) || !ok(this.Bi)) {
      this.text("Walking to the site", w / 2, h / 2, { o: 0, c: "#a9b0a4" });
      return;
    }
    this.cover();
    const lab = this.m == "lab";
    this.lb = damp(this.lb || 0, lab ? 1 : 0, 3, dt);
    this.side(c, w, l, t, W, H);
    c.drawImage(this.Bi, l, t, W, H);
    this.jk = damp(this.jk, this.m == "jacket" ? 1 : 0, 3, dt);
    if (this.jk > 0.01 && ok(this.Ci)) {
      c.globalAlpha = this.jk;
      c.drawImage(this.Ci, l, t, W, H);
      c.globalAlpha = 1;
    }
    if (!this.done || this.fdg < 1) {
      if (this.done) this.fdg = Math.min(1, (this.fdg || 0) + dt * 2);
      c.globalAlpha = this.done ? 1 - this.fdg : 1;
      c.drawImage(this.m == "find" ? this.A : this.cv, l, t, W, H);
      c.globalAlpha = 1;
    }
    if (this.auto && !this.done) {
      this.at = (this.at || 0) + dt * 30;
      const n = Math.floor(this.at);
      for (let i = this.an || 0; i < n; i++) {
        const u = 0.06 + ((i * 0.137) % 0.88),
          v = 0.08 + ((i * 0.0619) % 0.84);
        this.rub(u, v, 90);
      }
      this.an = n;
      if (n > 150) {
        this.stat();
        this.clear();
        this.info.innerHTML = "<b>That’s the whole animal.</b>";
      }
    }
    this.gd = damp(this.gd, this.m == "map" ? 1 : 0, 3, dt);
    if (this.gd > 0.01) {
      const m = W / 12;
      c.globalAlpha = this.gd;
      c.strokeStyle = "rgba(255,255,255,.55)";
      c.lineWidth = 1.2;
      for (let x = (l + 0.6 * m) % m; x < w; x += m) {
        c.beginPath();
        c.moveTo(x, 0);
        c.lineTo(x, h);
        c.stroke();
      }
      for (let y = (t + 0.5 * m + m) % m; y < h; y += m) {
        c.beginPath();
        c.moveTo(0, y);
        c.lineTo(w, y);
        c.stroke();
      }
      PARTS.forEach((p) => {
        const x = l + p[2] * W,
          y = t + p[3] * H;
        if (x > 10 && x < w - 10) this.text(p[0], x, y, { s: 14 });
      });
      const X = w - 46,
        Y = h - 62;
      c.strokeStyle = "#ffd894";
      c.fillStyle = "#ffd894";
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(X, Y + 20);
      c.lineTo(X, Y - 14);
      c.stroke();
      c.beginPath();
      c.moveTo(X, Y - 24);
      c.lineTo(X - 8, Y - 8);
      c.lineTo(X + 8, Y - 8);
      c.fill();
      this.text("N", X, Y + 30, { s: 14, c: "#ffd894" });
      c.globalAlpha = 1;
    }
    if (this.jk > 0.5) {
      [
        [0.775, 0.215],
        [0.825, 0.43],
        [0.705, 0.47],
        [0.575, 0.45],
        [0.39, 0.44],
        [0.2, 0.32],
        [0.65, 0.67],
      ].forEach(([u, v], i) => {
        const x = l + u * W,
          y = t + v * H;
        c.globalAlpha = ss(0.5, 1, this.jk);
        c.beginPath();
        c.arc(x, y, 14, 0, 7);
        c.fillStyle = "#8c3a24";
        c.fill();
        this.text(i + 1, x, y + 1, { o: 0, s: 16 });
        c.globalAlpha = 1;
      });
    }
    if (this.m == "find") {
      const a = this.fd ? 1 : ss(7, 9, this.t) * (0.5 + 0.5 * Math.sin(this.t * 3));
      if (a > 0) {
        c.strokeStyle = `rgba(255,216,148,${a})`;
        c.lineWidth = 3;
        c.beginPath();
        c.ellipse(l + 0.66 * W, t + 0.41 * H, W * 0.075, H * 0.085, 0, 0, 7);
        c.stroke();
      }
    }
    for (const q of this.P) {
      q.t += dt;
      if (q.k == "x") {
        c.strokeStyle = `rgba(255,120,90,${1 - q.t})`;
        c.lineWidth = 3;
        c.beginPath();
        c.arc(q.x, q.y, 10 + q.t * 46, 0, 7);
        c.stroke();
        continue;
      }
      q.x += q.vx * dt;
      q.y += q.vy * dt;
      q.vy += (q.k == "c" ? 420 : 20) * dt;
      if (q.k == "c") {
        c.fillStyle = `rgba(120,110,92,${1 - q.t})`;
        c.fillRect(q.x, q.y, q.s, q.s);
      } else {
        c.fillStyle = `rgba(190,178,150,${0.22 * (1 - q.t)})`;
        c.beginPath();
        c.arc(q.x, q.y, q.s * (1 + q.t * 2), 0, 7);
        c.fill();
      }
    }
    this.P = this.P.filter((q) => q.t < 1).slice(-160);
    if (this.m == "dig" && !this.done && this.ptr) {
      const [x, y] = this.ptr,
        r = ((this.tool == "pick" ? 82 : 52) * W) / 1440;
      c.strokeStyle = "rgba(255,255,255,.8)";
      c.lineWidth = 2;
      c.beginPath();
      c.arc(x, y, r, 0, 7);
      c.stroke();
    }
    if (this.lb > 0.01) {
      c.globalAlpha = this.lb;
      c.fillStyle = "#161b18";
      c.fillRect(0, 0, w, h);
      const S = pic("stand.webp");
      if (ok(S)) {
        const top = h > 430 ? 56 : 20,
          k = Math.min(w * 0.94, (h - top) * 1.96),
          y = top + (h - top) * 0.5 - k * 0.25;
        c.fillStyle = "rgba(255,255,255,.05)";
        c.beginPath();
        c.ellipse(w / 2, y + k * 0.478, k * 0.36, k * 0.02, 0, 0, 7);
        c.fill();
        c.drawImage(S, w / 2 - k / 2, y, k, k / 2);
      }
      c.globalAlpha = 1;
    }
  }
}
/* ------------------------------------------------------------------ the clock in a crystal */
export class ClockS extends Flat {
  constructor(...a) {
    super(...a);
    pic("dead.webp");
    this.y = 0;
    this.T = 0;
    const r = rng(0.417),
      o = [...Array(100).keys()];
    for (let i = 99; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [o[i], o[j]] = [o[j], o[i]];
    }
    this.ord = [];
    o.forEach((q, i) => (this.ord[q] = i));
    this.jt = o.map(() => [r() - 0.5, r() - 0.5, r()]);
  }
  set(p) {
    this.m = p.m;
    this.cx.innerHTML = "";
    this.won = 0;
    this.sl = null;
    if (p.m == 0) {
      this.T = 0;
      this.info = note(
        this.cx,
        '<span class="dim">Gold is uranium, blue is lead. A real crystal is smaller than a grain of sugar and holds billions of atoms.</span>',
      );
    }
    if (p.m == 1 || p.m == 2) {
      this.sl = slide(
        this.cx,
        {
          min: 0,
          max: p.m == 1 ? 1400 : 200,
          step: p.m == 1 ? 2 : 1,
          val: 0,
          label: "Time in millions of years",
          lo: "The volcano erupts",
          hi: p.m == 1 ? "1,400 million years" : "200 million years",
        },
        (v) => {
          this.T = v;
          this.say();
        },
      );
      this.T = 0;
      this.info = note(this.cx, "");
      this.say();
    }
    if (p.m == 3)
      this.info = note(
        this.cx,
        "Two layers of ash, two dates, and a bone in the middle. <b>Between 66.3 and 67.1 million years old.</b> The numbers here are made up, but the method isn’t.",
      );
  }
  n() {
    return Math.round(100 * (1 - 2 ** (-this.T / 704)));
  }
  say() {
    const n = this.n();
    this.sl.say(`<b>${this.T.toLocaleString("en")} million years.</b> ${n} of 100 atoms are lead.`);
    if (this.m == 1)
      this.info.innerHTML =
        this.T < 5
          ? "Nothing yet. Keep going."
          : this.T < 600
            ? "It’s slow at first glance, but it never stops."
            : this.T < 790
              ? "<b>Half gone.</b> Now it takes another 704 million years to lose half of what’s left."
              : this.T > 1300
                ? "Half of the half. A quarter is still uranium."
                : "";
    else {
      const good = n == 6;
      if (good && !this.won) {
        this.won = 1;
        this.C.g.snd.play("note");
      }
      this.info.innerHTML = good
        ? '<b class="yes">That’s a match.</b> About 66 million years. You’ve just dated the end of the dinosaurs.'
        : n < 6
          ? `Too young. You have ${n}, the lab has 6.`
          : `Too old. You have ${n}, the lab has 6.`;
    }
  }
  draw(c, w, h, dt) {
    c.fillStyle = "#141a1c";
    c.fillRect(0, 0, w, h);
    const g = c.createRadialGradient(w / 2, h / 2, 20, w / 2, h / 2, Math.max(w, h) * 0.7);
    g.addColorStop(0, "rgba(120,150,150,.20)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    if (this.m == 3) return this.sand(c, w, h, dt);
    const lab = this.m == 2 && w > 560,
      s = Math.min((w * (lab ? 0.6 : 0.94)) / 11.8, h / 11.2),
      cx = lab ? w * 0.36 : w / 2,
      cy = h / 2;
    const cr = (X, Y, S) => {
      c.beginPath();
      const a = 4.35 * S,
        b = 3.7 * S,
        t = 1.55 * S;
      c.moveTo(X - a - t, Y);
      c.lineTo(X - a, Y - b);
      c.lineTo(X + a, Y - b);
      c.lineTo(X + a + t, Y);
      c.lineTo(X + a, Y + b);
      c.lineTo(X - a, Y + b);
      c.closePath();
      const q = c.createLinearGradient(X - a, Y - b, X + a, Y + b);
      q.addColorStop(0, "rgba(214,190,170,.34)");
      q.addColorStop(0.5, "rgba(190,140,120,.20)");
      q.addColorStop(1, "rgba(230,214,196,.30)");
      c.fillStyle = q;
      c.fill();
      c.strokeStyle = "rgba(250,232,214,.65)";
      c.lineWidth = 2;
      c.stroke();
      c.strokeStyle = "rgba(250,232,214,.22)";
      c.lineWidth = 1.4;
      c.beginPath();
      c.moveTo(X - a, Y - b);
      c.lineTo(X - a, Y + b);
      c.moveTo(X + a, Y - b);
      c.lineTo(X + a, Y + b);
      c.stroke();
    };
    this.nn = damp(this.nn ?? 0, this.n(), 12, dt);
    const atoms = (X, Y, S, n) => {
      for (let i = 0; i < 100; i++) {
        const u = (i % 10) - 4.5,
          v = Math.floor(i / 10) - 4.5,
          [a, b, d] = this.jt[i],
          pb = clamp(n - this.ord[i], 0, 1),
          x = X + (u * 0.84 + a * 0.16) * S + Math.sin(this.t * 1.4 + d * 9) * S * 0.02,
          y = Y + (v * 0.69 + b * 0.12) * S + Math.cos(this.t * 1.2 + d * 7) * S * 0.02,
          r = S * 0.26;
        c.beginPath();
        c.arc(x, y, r, 0, 7);
        const g = c.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
        const A = pb > 0.5 ? ["#cfe2ee", "#5d86a0", "#2c4656"] : ["#fff0b8", "#e2a02f", "#7c4d0c"];
        g.addColorStop(0, A[0]);
        g.addColorStop(0.5, A[1]);
        g.addColorStop(1, A[2]);
        c.fillStyle = g;
        c.fill();
        if (pb > 0 && pb < 1) {
          c.strokeStyle = `rgba(255,255,255,${1 - pb})`;
          c.lineWidth = 2;
          c.beginPath();
          c.arc(x, y, r * (1 + pb * 1.4), 0, 7);
          c.stroke();
        }
      }
    };
    cr(cx, cy, s);
    atoms(cx, cy, s, this.nn);
    if (lab) {
      const S = s * 0.44,
        X = w * 0.8,
        Y = cy;
      cr(X, Y, S);
      for (const k of [0]) atoms(X, Y, S, 6);
      this.text("What the lab counted", X, Y - S * 4.6 - 6, { o: 0, s: 15 });
      this.text("Yours", cx, cy - s * 3.7 - 16, { o: 0, s: 15 });
    }
  }
  sand(c, w, h) {
    const y = (q) => h * q,
      B = [
        ["mud", 0, 0.22],
        ["ash", 0.22, 0.27],
        ["mud", 0.27, 0.74],
        ["ash", 0.74, 0.79],
        ["mud", 0.79, 1.05],
      ];
    for (const [k, a, b] of B) {
      c.save();
      c.translate(0, y(a));
      c.fillStyle = tex(k);
      c.fillRect(0, 0, w, y(b) - y(a) + 1);
      c.restore();
    }
    c.strokeStyle = "rgba(20,16,12,.5)";
    for (const q of [0.22, 0.27, 0.74, 0.79]) {
      c.beginPath();
      c.moveTo(0, y(q));
      c.lineTo(w, y(q));
      c.stroke();
    }
    const D = pic("dead.webp"),
      L = Math.min(w * 0.72, h * 0.98);
    if (ok(D)) {
      c.save();
      c.translate(w * 0.44, h * 0.52);
      c.scale(1, 0.72);
      c.drawImage(D, -L / 2, -L * 0.28, L, L * 0.5);
      c.restore();
    }
    const f = (q, s, t) => {
      c.font = "600 17px B";
      const tw = Math.max(c.measureText(s).width, 120) + 28;
      card(c, w - tw - 14, y(q) - 27, tw, 54, 8, "rgba(13,18,14,.9)");
      this.text(s, w - 14 - tw / 2, y(q) - 8, { o: 0, s: 17 });
      this.text(t, w - 14 - tw / 2, y(q) + 12, { o: 0, s: 13, c: "#a9b0a4", b: 500 });
    };
    f(0.245, "66.3 million", "upper ash");
    f(0.765, "67.1 million", "lower ash");
    c.strokeStyle = "#ffd894";
    c.lineWidth = 2.5;
    const X = w - 60;
    c.beginPath();
    c.moveTo(X, y(0.245) + 34);
    c.lineTo(X, y(0.765) - 34);
    c.stroke();
    if (w > 760)
      this.text("the bone is somewhere in here", X - 12, y(0.5), { s: 15, a: "right", c: "#ffd894" });
    else {
      this.text("the bone is", X - 12, y(0.325), { s: 14.5, a: "right", c: "#ffd894" });
      this.text("somewhere in here", X - 12, y(0.325) + 18, { s: 14.5, a: "right", c: "#ffd894" });
    }
  }
}
