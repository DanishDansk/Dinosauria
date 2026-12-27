// The paleontologist corner. A full-screen thing to play with, and the words right under it.
import * as T from "../lib/three.module.min.js";
import { G } from "./engine.js";
import { Rig, MODELS, loadModel } from "./rig.js";
import { CALL, FUR, OTHER, person, ball, reach, bodyMass, push, size, keep } from "./studio.js";
import { CHAPTERS, SRC } from "./library.js";
import { ANIMALS } from "./animals.js";
import { MORE, SITES } from "./animals2.js";
import { GlobeS, DatesS } from "./globe.js";
import { GROUPS, LESSONS } from "./lessons.js";
import { FIG, run, thumb } from "./figures.js";
import { $, esc, clamp, lerp, damp, ss } from "./util.js";
import {
  inl,
  seg,
  note,
  MapS,
  WipeS,
  EraS,
  YearS,
  MudS,
  ColS,
  ReadS,
  StoneS,
  DigS,
  ClockS,
} from "./stages1.js";
import {
  cite,
  FigS,
  AirS,
  SkyS,
  PlantS,
  WebS,
  BodyS,
  RingS,
  TrackS,
  RaceS,
  CardS,
  EndS,
  QuizS,
} from "./stages2.js";
const STG = {
  map: MapS,
  wipe: WipeS,
  era: EraS,
  year: YearS,
  mud: MudS,
  col: ColS,
  cliff: ReadS,
  stone: StoneS,
  dig: DigS,
  clock: ClockS,
  fig: FigS,
  air: AirS,
  sky: SkyS,
  plant: PlantS,
  web: WebS,
  body: BodyS,
  ring: RingS,
  track: TrackS,
  race: RaceS,
  cards: CardS,
  end: EndS,
  quiz: QuizS,
  globe: GlobeS,
  dates: DatesS,
};
/** An open, flat spot in the game world where animals are shown. */
export const SHOW = { x: 519, z: 1305, r: 15 };
/** Calm, shallow water for the ones that swim. */
export const POOL = { x: 871, z: 929 };
/** Turns the plain text of library.js, lessons.js and animals.js into HTML. */
const article = (t) =>
  t
    .trim()
    .split("\n")
    .map((l) =>
      l[0] == "#"
        ? `<h4>${inl(l.slice(2))}</h4>`
        : l[0] == "!"
          ? FIG[l.slice(1).trim()]()
          : l[0] == "@"
            ? cite(l.slice(1).trim().split(" "))
            : l[0] == ">"
              ? (([a, b]) => `<aside><h5>${inl(a.trim())}</h5><p>${inl(b.trim())}</p></aside>`)(
                  l.slice(1).split("|"),
                )
              : l.trim()
                ? `<p>${inl(l)}</p>`
                : "",
    )
    .join("");
// where to look while a section of an animal page is read: h head, n nose, a arms, b back, c belly, t tail, e tail tip, f feet, l legs, k neck
const LOOK = {
  rex: ["h", ""],
  nano: ["a", "l"],
  trike: ["h", "h", "n", ""],
  edmo: ["b", "t", ""],
  anky: ["b", "e", "n"],
  pachy: ["h", "h", "h"],
  raptor: ["h", "f", ""],
  anzu: ["a", "h", ""],
  orni: ["h", "a"],
  thes: ["h", "c"],
  small: [""],
  lepto: ["h", ""],
  croc: ["h", ""],
  turtle: ["b", ""],
  mammal: ["w", "", ""],
  coelo: ["", "c"],
  dilo: ["h", "h"],
  allo: ["h", ""],
  stego: ["b", "e", "h"],
  brachio: ["k", "h"],
  spino: ["h", "t", "b"],
};
const SPOTS = {
  h: ["head", 0.055, -0.01, 0.3],
  n: ["head", 0.09, -0.01, 0.22],
  a: ["armR", 0.02, -0.03, 0.26],
  b: ["chest", -0.06, 0.1, 0.6],
  c: ["chest", 0.02, -0.03, 0.42],
  t: ["tail2", -0.06, 0, 0.52],
  e: ["tail4", -0.12, 0, 0.34],
  f: ["legftR", 0.02, 0.0, 0.22],
  l: ["legloR", 0, -0.06, 0.52],
  k: ["neck2", 0.02, 0.05, 0.55],
  w: ["head", -0.06, -0.04, 0.62],
  z: ["head", 0.012, -0.008, 0.1],
  j: ["armR", 0.15, -0.13, 0.26],
};
const PLANTS = {
  c: { t: [3, 4] },
  b: { t: [0, 1, 2] },
  p1: { t: [5] },
  fern: { g: [0, 1], h: 1 },
  cyc: { g: [2], h: 1.1 },
  horse: { g: [4], h: 1.1 },
  pads: { g: [8], h: 0.3 },
  fl: { g: [6], h: 0.9 },
};
export class Corner {
  constructor(g) {
    this.g = g;
    this.a = 0.7;
    this.p = 0.12;
    this.zoom = 1;
    this.rig = null;
    this.walk = false;
    this.man = true;
    this.ptr = new Map();
    this.gloom = 0;
    this.flat = false;
    this.v3 = new T.Vector3();
  }
  open(from) {
    const g = this.g,
      E = g.E;
    this.from = from;
    this.keep = { hour: E.hour, storm: E.storm, stormT: E.stormT };
    this.hid = [];
    for (const r of [g.player.rig, ...g.list.map((c) => c.rig)])
      if (r.root.visible) {
        r.root.visible = false;
        this.hid.push(r);
      }
    for (const m of [g.scent.group, g.tracks.mesh, g.puffs.mesh, g.rain.mesh, g.marks.mesh])
      if (m.visible) {
        m.visible = false;
        this.hid.push({ root: m });
      }
    g.fd = null;
    g.fadeIn = 0;
    g.mode = "lab";
    E.storm = E.stormT = 0;
    this.at = null;
    this.go("");
  }
  close() {
    const g = this.g,
      E = g.E;
    this.leave();
    this.drop();
    this.dummy?.removeFromParent();
    this.bal?.removeFromParent();
    this.you?.removeFromParent();
    for (const r of this.hid) r.root.visible = true;
    Object.assign(E, this.keep);
    E.flash = 0;
    g.rain.update(E.storm);
    E.envT = 0;
    this.flat = false;
    G.uGloom.value = 0;
    if (this.from == "pause") {
      g.player.snap = true;
      g.mode = "play";
      g.update(1e-4);
      g.ui.pause();
      g.frame(1e-4, true);
    } else g.toTitle();
  }
  /** Escape: out of the long read, then out of the stop, then out of the corner. */
  esc() {
    if ($("sheet")) $("shx").click();
    else if ($("les")) this.go("");
    else if (this.c) this.go("");
    else this.close();
  }
  leave() {
    this.view = null;
    this.cast();
    this.S?.off();
    this.S = null;
    this.key = null;
    this.gloom = 0;
    this.focus = "";
    this.walk = false;
    this.g.E.stormT = 0;
    this.g.E.flash = 0;
  }
  drop() {
    this.you?.removeFromParent();
    if (this.rig) {
      this.rig.root.removeFromParent();
      this.rig.dispose();
      this.rig = null;
    }
  }
  // ---- pages. ids: '' = all stops, lesson ids, 'a:<animal>', 'src'
  go(id = "", step = 0) {
    this.leave();
    this.g.ui.scr = "lab";
    const L = LESSONS.find((q) => q.id == id),
      A = id.startsWith("a:") && ANIMALS.find((q) => q.id == id.slice(2));
    if (!L && !A) return this.home(id);
    if (!A) this.ret = null;
    else if (this.c && this.L && !this.A && LESSONS.some((q) => q.id == this.c)) this.ret = [this.c, this.i];
    if (this.c && !LESSONS.some((q) => q.id == this.c) && !this.c.startsWith("a:"))
      this.sy = $("home")?.scrollTop;
    this.c = id;
    const own = A
      ? this.animal(A)
      : {
          n: L.n,
          g: GROUPS.find((q) => q[2].includes(id))[0],
          steps: L.steps,
          more: L.more
            ? article(L.more)
            : L.ch
              ? article(CHAPTERS.find((c) => c.id == L.ch).t || "") + (L.plus ? article(L.plus) : "")
              : "",
          next: this.after(id),
        };
    this.L = own;
    this.A = A;
    this.g.ui.el(
      `<div class="les" id="les"><div class="stg" id="stg"></div><div class="ltop"><button class="lb" id="up">${A && this.ret ? "Back" : "All stops"}</button><p><b>${esc(own.n)}</b><span id="cnt"></span></p><button class="lb" id="x">Close</button></div><section class="cap" id="cap"><div class="cw" id="cw"><div class="ct" id="ct" aria-live="polite"></div><div class="cx" id="cx"></div></div><nav class="cn" aria-label="Steps"><button class="btn s" id="bk">Back</button><div class="dots" id="dots">${own.steps.length > 1 ? own.steps.map((s, i) => `<button data-i="${i}" aria-label="Step ${i + 1}${s.h ? ": " + esc(s.h.replace(/<[^>]+>/g, "")) : ""}"><i></i></button>`).join("") : ""}</div>${own.more ? '<button class="lnk" id="more">Read more</button>' : ""}<button class="btn" id="nx">Next</button></nav></section></div>`,
    );
    const U = this.g.ui;
    U.on("#x", () => this.close());
    U.on("#up", () => {
      const q = this.A && this.ret;
      q ? this.go(...q) : this.go("");
    });
    U.on("#bk", () => this.move(-1));
    U.on("#nx", () => this.move(1));
    U.on("#more", () => this.sheet());
    U.on(".dots button", (e, b) => this.step(+b.dataset.i));
    this.drag($("stg"));
    $("cw").onscroll = () => this.tail();
    this.minH = 0;
    this.ww = innerWidth;
    const box = $("les");
    box.tabIndex = -1;
    box.focus({ preventScroll: true });
    this.step(step);
  }
  after(id) {
    const F = GROUPS.flatMap((q) => q[2]),
      k = F.indexOf(id);
    return F[k + 1] || null;
  }
  move(d) {
    const n = this.L.steps.length,
      i = this.i + d;
    if (i < 0) return this.go("");
    if (i >= n) {
      if (this.L.next) this.go(this.L.next);
      else this.go("");
      return;
    }
    this.step(i);
  }
  /** Shows one step: its stage, its controls, its words. */
  step(i) {
    const s = this.L.steps[i];
    $("sheet")?.remove();
    this.capOnly(i);
    const cx = $("cx");
    if (s.s) {
      const K = STG[s.s];
      if (this.key != s.s) {
        this.S?.off();
        this.S = null;
        cx.innerHTML = "";
        this.key = s.s;
        this.S = new K(this, $("stg"), cx);
      }
      this.S.set(s.p || {});
    } else if (this.A) this.beast(s, i);
    $("cw").scrollTop = 0;
    this.tail();
    $("les").classList.toggle("flat", this.flat);
    $("les").classList.toggle("wide", !!s.wide || ["quiz", "cards"].includes(s.s));
    this.fitCap();
  }
  capOnly(i) {
    this.i = i;
    const s = this.L.steps[i],
      n = this.L.steps.length;
    $("ct").innerHTML =
      s.html ||
      `${s.h ? `<h2>${inl(s.h)}</h2>` : ""}${
        s.t
          ? s.t
              .split("\n\n")
              .map((q) => `<p>${inl(q)}</p>`)
              .join("")
          : ""
      }`;
    $("ct").hidden = !(s.html || s.h || s.t);
    $("cnt").textContent = n > 1 ? `${i + 1} of ${n}` : "";
    [...$("dots").children].forEach((d, k) => {
      d.className = k == i ? "on" : k < i ? "was" : "";
      k == i ? d.setAttribute("aria-current", "step") : d.removeAttribute("aria-current");
    });
    const N = this.L.next,
      nm =
        N &&
        (N.startsWith("a:") ? ANIMALS.find((q) => q.id == N.slice(2)).n : LESSONS.find((q) => q.id == N).n);
    $("nx").textContent =
      i < n - 1
        ? "Next"
        : nm
          ? innerWidth < 700 || innerHeight <= 480
            ? this.A
              ? "Next animal"
              : "Next stop"
            : `Next: ${nm}`
          : "All stops";
    $("nx").classList.toggle("end", i == n - 1);
    $("bk").style.visibility = i || n == 1 ? "" : "hidden";
    if (n == 1) $("bk").style.visibility = "hidden";
  }
  /** Keeps the panel from jumping up and down between steps. */
  fitCap() {
    const c = $("cap");
    if (!c) return;
    c.style.minHeight = "";
    if (innerHeight <= 480 || innerWidth != this.ww) {
      this.minH = 0;
      this.ww = innerWidth;
    }
    this.minH = Math.max(
      this.minH,
      Math.min(c.offsetHeight, innerHeight * (innerWidth < innerHeight ? 0.46 : 0.42)),
    );
    if (innerHeight > 480) c.style.minHeight = this.minH + "px";
    this.tail();
  }
  /** Fades the last line of the text while there is more to scroll. */
  tail() {
    const c = $("cw");
    c && c.classList.toggle("mo", c.scrollHeight - c.clientHeight - c.scrollTop > 10);
  }
  sheet() {
    const d = document.createElement("div");
    d.className = "sheet";
    d.id = "sheet";
    d.innerHTML = `<div class="sh"><div class="lhead"><h2>${esc(this.L.n)}</h2><button class="btn s" id="shx">Back to the stop</button></div><article>${this.L.more}</article><p><button class="lnk" id="shy">Back to the stop</button></p></div>`;
    $("les").append(d);
    const off = () => {
      d.remove();
      $("more")?.focus();
    };
    $("shx").onclick = $("shy").onclick = off;
    run(d, this);
    $("shx").focus({ preventScroll: true });
  }
  home(id) {
    this.mem = null;
    const g = this.g,
      was = this.c;
    this.c = id;
    this.ret = null;
    this.flat = true;
    this.show(null);
    if (id == "src") {
      g.ui.el(
        `<div class="home" id="home"><div class="hw text"><div class="lhead"><button class="lb" id="up">All stops</button><button class="lb" id="x">Close</button></div>${this.sources()}</div></div>`,
      );
    } else {
      const seen = g.save.o.seen || {};
      g.ui.el(
        `<div class="home" id="home"><div class="hw"><header class="hh"><h1>Paleontologist corner</h1><button class="lb" id="x">Close</button><p>Nineteen stops, from a map of Montana to the day the asteroid hit. You do something at every one of them: pile up mud, read a cliff, dig out a skeleton, count the rings in a bone. A few minutes each, in any order.</p><p><button class="lnk" id="jmp">Skip to the ${ANIMALS.length} animals</button></p></header><button class="me" id="me"><span><b>How did you die?</b><em>${g.save.life?.year ? "If it happened today, could anyone tell? " : ""}Dig up a T. rex, read its bones and work out what killed it. ${g.save.life?.year || g.save.lives.length ? "It’s you." : "Play a life first and it’s your own."}</em></span></button>${GROUPS.map(
          ([n, k, a]) =>
            `<section><h2>${esc(n)}</h2><p>${esc(k)}</p><div class="lcs">${a
              .map((q) => {
                const L = LESSONS.find((l) => l.id == q);
                return `<button class="lc" data-go="${q}"><i style="--c:${LESSONS.indexOf(L) % 6};--r:${Math.floor(LESSONS.indexOf(L) / 6)}"></i><b>${esc(L.n)}</b><span>${esc(L.k)}${seen[q] ? " <em>Done</em>" : ""}</span></button>`;
              })
              .join("")}</div></section>`,
        ).join(
          "",
        )}${this.gallery()}<section class="last"><button class="btn s" data-go="src">Sources, and how sure we are</button></section></div></div>`,
      );
    }
    const U = g.ui;
    U.on("#me", () => this.self());
    U.on("#x", () => this.close());
    U.on("#up", () => this.go(""));
    U.on("[data-go]", (e, b) => this.go(b.dataset.go));
    if ($("jmp"))
      $("jmp").onclick = () =>
        $("anis").scrollIntoView({
          behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth",
        });
    for (const q of U.root.querySelectorAll(".ani"))
      q.onclick = () => {
        g.snd.start();
        g.snd.play("ui");
        this.go("a:" + q.dataset.a);
      };
    const h = $("home");
    h.tabIndex = 0;
    h.focus({ preventScroll: true });
    if (!id && this.sy) h.scrollTop = this.sy;
  }
  /** Your own skeleton: the life you're living, or the last one, or a stranger's if you haven't lived yet. */
  self() {
    const g = this.g,
      L = g.save.life?.year ? g.save.life : null,
      O = g.save.lives.at(-1),
      y = 24 + Math.floor(Math.random() * 15),
      l = L
        ? {
            ...L,
            by: "",
            story: "",
            pose: null,
            start: (L.start || 1) + L.year * 7919 + Math.round((L.t || 0) * 50) * 31,
          }
        : O || {
            start: Math.floor(Math.random() * 1e9),
            years: y,
            rings: Array.from({ length: y }, (_, i) => ({
              q: 0.35 + 0.6 * Math.random(),
              y: i,
              done: Math.random() < 0.8,
              bad: Math.random() < 0.1 ? 1 : 0,
            })),
            kills: { trike: 3, rex: 1, edmo: 5 },
            deaths: 2,
            scars: 4,
            t: Math.random(),
          };
    this.sy = $("home")?.scrollTop;
    this.leave();
    g.dig(
      l,
      {
        after: "Back to the corner",
        who: L ? "This is how it could end for you." : O ? "" : "Nobody knows this one yet.",
      },
      () => {
        g.mode = "lab";
        g.ui.scr = "lab";
        this.at = null;
        this.go("");
      },
    );
  }
  gallery() {
    const card = (a) =>
        `<button class="ani" data-a="${a.id}">${thumb(a.id)}<span>${esc(a.n)}${a.neu ? " <i>new</i>" : ""}</span></button>`,
      G = [
        ["The rest of North America", "Same country, same time, different neighbours.", ["nm", "ca"]],
        ["Patagonia", "The far south of Argentina, where nobody had ever seen a tyrannosaur.", ["pa"]],
        ["Madagascar", "An island on its own for 20 million years.", ["mg"]],
        ["Morocco and India", "Two more pieces of land with sea all around them.", ["mo", "ind"]],
        ["Europe", "A scatter of warm, green islands.", ["ro", "be"]],
        [
          "Asia",
          "T. rex’s relatives live here. Some of the dates are shaky, and the pages say so.",
          ["am", "ga", "go"],
        ],
        ["Antarctica", "No ice, but long, dark winters.", ["an"]],
      ];
    return `<section id="anis"><h2>Meet the animals</h2><p>${ANIMALS.length} of them, in 3D. Turn them, make them walk, stand next to them. This first group lived together at Hell Creek, and you can run into all of them in the game.</p><div class="cards">${ANIMALS.filter(
      (a) => a.home,
    )
      .map(card)
      .join(
        "",
      )}</div><h2 class="mw">Meanwhile, somewhere else</h2><p>These were alive in the same last few million years, on other pieces of land. T. rex never met most of them. <button class="lnk" data-go="else">See where they lived, on a globe</button></p>${G.map(
      ([n, k, p]) =>
        `<h3>${esc(n)}</h3><p>${esc(k)}</p><div class="cards">${MORE.filter((a) => p.includes(a.pl))
          .map(card)
          .join("")}</div>`,
    ).join(
      "",
    )}<h2 class="mw">From other times</h2><p>Famous names from long before. They were gone tens of millions of years before the first T. rex hatched.</p><div class="cards">${ANIMALS.filter(
      (a) => !a.home && !a.pl,
    )
      .map(card)
      .join("")}</div></section>`;
  }
  sources() {
    const S = Object.values(SRC).sort((a, b) => a[0].localeCompare(b[0]));
    return `<h1>Sources</h1><article><p>Last checked in December 2026. We read some papers in full. For others we only saw a summary, a museum page or a news report about them, so follow the link before you quote one. For animals from far away we often used their Wikipedia page, which lists the original papers.</p><p>The links under each text show where it comes from. A text without a link is common textbook knowledge or our own reasoning, and we try to say so. When scientists disagree, we tell you both sides. When nobody knows, we say “nobody knows”.</p><p>The pictures of the cliff, the dig and the rocks are our own computer paintings. The coasts, borders and rivers on the map are real data from Natural Earth. The old sea on top of it is a sketch. The globe uses plate motions published by Matthews and others in 2016 and today’s coastlines, both shared by the EarthByte group under a Creative Commons licence.</p><p>All of this can change. That’s the point of science.</p></article><ul class="srcs">${S.map((q) => `<li><a href="${q[1]}" target="_blank" rel="noopener">${esc(q[0])}</a></li>`).join("")}</ul>`;
  }
  // ---- an animal: its text in small pieces, with the camera on the part each piece is about
  animal(A) {
    const P = A.t.trim().split(/\n(?=# )/),
      i = ANIMALS.indexOf(A),
      N = ANIMALS[(i + 1) % ANIMALS.length],
      K = A.look || LOOK[A.id] || [];
    const st = [
      {
        h: A.n,
        look: "",
        html: `<h2>${esc(A.n)}</h2>${A.say ? `<p class="say">Say it: ${esc(A.say)}</p>` : ""}<dl class="lf">${A.f.map(([a, b]) => `<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join("")}</dl>${article(P[0])}`,
      },
    ];
    P.slice(1).forEach((q, k) => {
      const j = q.indexOf("\n");
      st.push({
        h: q.slice(2, j),
        look: K[k] || "",
        html: `<h2>${inl(q.slice(2, j))}</h2>${article(q.slice(j))}`,
      });
    });
    if (A.game && A.game != "You.")
      st.push({
        h: "In the game",
        look: "",
        html: `<h2>In the game</h2><p>${esc(A.game)}</p><p class="dim">Colours and voices are always our guess.</p>`,
      });
    return { n: A.n, g: "", steps: st, more: "", next: "a:" + N.id };
  }
  beast(s, i) {
    const A = this.A,
      cx = $("cx"),
      rear = { e: -0.75, t: -0.42 };
    if (this.key == "beast") {
      const o = rear[this.focus],
        n = rear[s.look];
      if (o !== n) this.tw = this.yaw + (n ?? 0.95);
    }
    this.focus = s.look;
    if (this.key != "beast") {
      this.key = "beast";
      this.flat = false;
      this.beasts(A.swim);
      this.vi = A.v0 || 0;
      cx.innerHTML = '<p id="lw" class="lw"></p>';
      if (A.m.length > 1)
        seg(
          cx,
          A.m.map((m, k) => [k, m[0]]),
          (k) => {
            this.vi = +k;
            this.show(A.m[this.vi]);
          },
          this.vi,
        );
      const d = document.createElement("div");
      d.className = "seg";
      d.innerHTML = `<button id="wk" aria-pressed="false">${A.swim ? "Swim" : "Walk"}</button><button id="mn" aria-pressed="${this.man}">Person for size</button><button id="cl">Voice, our guess</button>`;
      cx.append(d);
      const g = this.g;
      $("wk").onclick = (e) => {
        this.walk = !this.walk;
        e.target.setAttribute("aria-pressed", this.walk);
        g.snd.play("ui");
      };
      $("mn").onclick = () => {
        const up = SPOTS[this.focus];
        if (up) {
          this.fo = this.focus;
          this.focus = "";
          this.man = true;
          this.tw = this.yaw + 0.95;
          this.mk = "";
        } else if (this.fo) {
          this.focus = this.fo;
          this.fo = "";
          if (rear[this.focus]) this.tw = this.yaw + rear[this.focus];
        } else this.man = !this.man;
        this.pm();
        g.snd.play("ui");
      };
      $("cl").onclick = () => {
        const m = A.m[this.vi];
        g.snd.start();
        g.snd.play(CALL[m[1]], m[2]);
        this.voice = 1.4;
      };
      $("cl").hidden = !CALL[A.m[0][1]];
      this.show(A.m[this.vi]);
    }
    this.fo = "";
    this.zoom = 1;
    this.pm();
  }
  /** Close-ups have no room for the person: the button is off there, and pressing it steps back to show both. */
  pm() {
    $("mn")?.setAttribute("aria-pressed", !!this.man && !SPOTS[this.focus]);
  }
  // ---- what the stages can ask for
  /** The live game world at x, z. */
  world(x, z, h, a = 0.7, o = {}) {
    this.show(null);
    this.view = { x, z, d: o.d || 11, up: o.up ?? 2.6 };
    this.a0 = a;
    this.cast();
    this.place(x, z, h, a);
    if (o.p != null) this.p = o.p;
  }
  /** Puts living animals into the view: [model, length, metres to the right, metres further back, way it faces (0 = right, PI = left), mood]. Moods: graze, look, flee, dead, still. */
  cast(A = [], open = false) {
    const st = $("stg"),
      fr = typeof this.S?.free == "function" ? this.S.free() : null,
      nw = clamp((fr ? fr[2] / fr[3] : st ? st.clientWidth / st.clientHeight : 2) / 1.75, 0.4, 1);
    for (const e of this.extras || []) {
      e.r.root.removeFromParent();
      e.r.dispose();
    }
    const V = this.view,
      a = this.a0 ?? this.a,
      L = this.g.land,
      near = Math.min(...A.map((q) => q[3]));
    this.extras = V
      ? A.map(([n, l, s, d, w = 0, m = "graze"], i) => {
          const r = new Rig(n, l, { fur: true, tint: ["#fff", "#e8e0d0", "#d8dccb"][i % 3] });
          r.setLen(l, bodyMass(n, l));
          r.t = i * 3.7;
          r.phase = (i * 0.37) % 1;
          this.g.scene.add(r.root);
          /* on open ground and a narrow screen, those behind stand further back, so they don't pile up */ const far =
              open && m != "dead" ? 1 + (1 - nw) * (d > near + 2 ? 1 : 0.35) : 1,
            S = s * nw * far;
          d *= far;
          return {
            r,
            m,
            x: V.x + Math.cos(a) * S - Math.sin(a) * d,
            z: V.z - Math.sin(a) * S - Math.cos(a) * d,
            w: a + w,
            t: i * 4.3,
            v: 0,
            k: i,
          };
        })
      : [];
    if (this.extras.length) this.force = true;
  }
  crowd(dt) {
    const g = this.g;
    for (const e of this.extras || []) {
      const r = e.r,
        fl = e.m == "flee";
      e.t += dt;
      e.v = damp(e.v, fl ? Math.sqrt(9.81 * r.hip) * 0.95 : 0, fl ? 0.7 : 3, dt);
      e.x += Math.cos(e.w) * e.v * dt;
      e.z -= Math.sin(e.w) * e.v * dt;
      const up = e.t % 17 > 12.5 || e.m != "graze";
      r.eat = damp(r.eat, up ? 0 : 1, 1.8, dt);
      r.look = damp(
        r.look,
        e.m == "look" ? Math.sin(e.k * 1.7) * 0.35 : up ? Math.sin(e.t * 0.4 + e.k) * 0.5 : 0,
        2,
        dt,
      );
      r.lookY = damp(r.lookY, e.m == "look" ? 0.45 : 0.05, 2, dt);
      r.v = e.v;
      r.turn = 0;
      r.acc = 0;
      if (e.m == "dead") {
        r.eat = 0;
        if (!r.limp) {
          r.update(dt, e.x, g.land.H(e.x, e.z), e.z, e.w, g.H, 1);
          r.fall({ H: g.H, yaw: e.w, side: Math.cos(e.w - (this.a0 ?? 0)) > 0 ? 1 : -1 }).settle();
        }
        r.update(dt);
        continue;
      }
      const y = Math.max(g.land.H(e.x, e.z), ["croc", "turtle"].includes(r.n) ? -0.06 * r.hip : -0.45);
      r.update(dt, e.x, y, e.z, e.w, g.H, 1);
    }
  }
  beasts(sw) {
    this.show(null);
    this.view = null;
    this.cast();
    const P = sw ? POOL : SHOW;
    this.place(P.x, P.z, 10.2, 0.95);
  }
  hour(h) {
    const E = this.g.E;
    if (Math.abs(E.hour - h) > 0.004) {
      E.hour = h;
      if (E.envT > 0.5) E.envT = 0.5;
    }
  }
  /** The nearest good-looking plant of a kind. */
  plant(k, x, z) {
    const p = this.findPlant(k, x, z);
    if (p) p.k = k;
    return p;
  }
  findPlant(k, x, z) {
    const F = this.g.flora,
      L = this.g.land,
      K = PLANTS[k];
    let b = null,
      m = 1e9;
    if (K.t)
      F.eachTree(x, z, 240, (t, d) => {
        if (!K.t.includes(t[5]) || t[3] < 0.8) return;
        let n = 0;
        F.eachTree(t[0], t[2], 15, () => n++);
        const q = Math.sqrt(d) * 0.5 + n * 22 - t[3] * 26;
        if (q < m) {
          m = q;
          b = {
            x: t[0],
            y: t[1],
            z: t[2],
            h: F.spec[["b1", "b2", "b3", "c1", "c2", "p1", "sh", "sn"][t[5]]].h * t[3],
          };
        }
      });
    else
      for (let i = Math.floor((x - 70) / 10); i <= Math.floor((x + 70) / 10); i++)
        for (let j = Math.floor((z - 70) / 10); j <= Math.floor((z + 70) / 10); j++)
          for (const f of F.fcell(i, j)) {
            if (!K.g.includes(f[5])) continue;
            let q = Math.hypot(f[0] - x, f[2] - z) * 0.4 - f[3] * 14;
            if (q < m) {
              let n = 0;
              F.eachTree(f[0], f[2], 3, () => n++);
              q += n * 6;
              if (q < m) {
                m = q;
                b = { x: f[0], y: f[1], z: f[2], h: K.h * f[3] };
              }
            }
          }
    return b;
  }
  /** Moves the eye to a plant. */
  fly(t) {
    this.cast();
    const far = this.view && !this.flat ? Math.hypot(this.x - t.x, this.z - t.z) : 1e9;
    this.show(null);
    const pm = t.k == "p1",
      d = t.h > 6 ? t.h * (pm ? 1.55 : 1.5) : Math.max(1.9, t.h * 1.15 + 1.2);
    this.view = { x: t.x, z: t.z, d, up: t.h * (pm ? 0.62 : 0.48), y: t.y, f: Math.max(0.25, t.h * 0.3) };
    this.x = t.x;
    this.z = t.z;
    this.zoom = 1;
    this.p = t.h > 6 ? -0.02 : 0.22;
    if (far > 90) {
      this.at = null;
      this.place(t.x, t.z, this.g.E.hour, this.a, 1);
    } else if (far > 18) this.slow = 1.6;
  }
  anchor(bone, o) {
    const r = this.rig,
      R = this.fr;
    if (!r || !R) return [0, 0, false, 1];
    const v = this.v3,
      c = this.g.E.cam;
    if (o == "eye") {
      const e = r.eyes.reduce(
        (a, b) =>
          b.getWorldPosition(v).distanceToSquared(c.position) < a[1]
            ? [b, v.distanceToSquared(c.position)]
            : a,
        [r.eyes[0], 1e9],
      )[0];
      e.getWorldPosition(v);
    } else (r.b[bone] || r.b.hips).localToWorld(v.set(...o));
    v.project(c);
    const x = (v.x * 0.5 + 0.5) * innerWidth - R.l,
      y = (0.5 - v.y * 0.5) * innerHeight - R.t;
    return [x, y, v.z < 1 && x > 4 && y > 4 && x < R.w - 4 && y < R.h - 4, R.w];
  }
  kgOf(n, l) {
    return bodyMass(n, l);
  }
  size(n, L) {
    if (this.rig && this.rig.n == n) {
      this.m = ["", n, L];
      this.kg = bodyMass(n, L);
      this.rig.setLen(L, this.kg);
    } else {
      const a = this.a,
        z = this.zoom;
      this.show(["", n, L]);
      this.a = a;
      this.zoom = z;
    }
  }
  place(x, z, h, a = 0.7, keep) {
    const E = this.g.E,
      k = [x, z, a] + "";
    this.x = x;
    this.z = z;
    if (Math.abs(E.hour - h) > 0.01) {
      E.hour = h;
      E.envT = 0;
    }
    if (this.at != k) {
      this.at = k;
      this.jump = true;
      this.a = a;
      if (!keep) {
        this.p = 0.12;
        this.zoom = 1;
      }
    }
  }
  /** m: [label, model, length]. Animals from other times are only downloaded when you look at them. */
  async show(m) {
    this.m = m;
    this.solo = !!m && m[1] == "you";
    if (!this.solo) this.you?.removeFromParent();
    if (!m) {
      this.drop();
      return;
    }
    if (this.solo) {
      this.drop();
      this.lx = null;
      this.a = 0.62;
      this.zoom = 1;
      this.p = 0.05;
      return;
    }
    this.t = 0;
    const n = m[1],
      lw = $("lw"),
      wt = lw || document.querySelector(".big3 span"),
      was = wt?.textContent;
    if (!MODELS[n]) {
      this.drop();
      if (wt) wt.textContent = "Fetching the bones";
      try {
        await loadModel(n, FUR.includes(n));
      } catch (e) {
        if (wt) wt.textContent = "This one didn’t load. Check your connection and try again.";
        return;
      }
      if (this.m !== m || this.g.mode != "lab") return;
      if (wt && !lw) wt.textContent = was;
    }
    keep(n);
    this.drop();
    this.yaw = 0;
    this.sp = 0;
    this.zoom = 1;
    this.p = 0.12;
    this.lx = null;
    this.rig = new Rig(n, m[2], { fur: true });
    this.kg = bodyMass(n, m[2]);
    this.rig.setLen(m[2], this.kg);
    this.mk = "";
    if ($("mn"))
      $("mn").textContent = this.rig.M.top * this.rig.s < 1.05 ? "Football for size" : "Person for size";
    if (lw) lw.textContent = size(m[2], this.kg);
    this.px = this.x;
    this.pz = this.z;
    this.a = 0.95;
    this.tw = null;
    this.g.scene.add(this.rig.root);
  }
  drag(v) {
    const P = this.ptr;
    P.clear();
    v.addEventListener("pointerdown", (e) => {
      if (this.flat || e.target.closest("button,.wipe")) return;
      if (e.target === v || e.target.tagName != "CANVAS")
        try {
          v.setPointerCapture(e.pointerId);
        } catch (q) {}
      P.set(e.pointerId, [e.clientX, e.clientY]);
      this.held = true;
    });
    v.addEventListener("pointermove", (e) => {
      const o = P.get(e.pointerId);
      if (!o) return;
      if (P.size == 1) {
        this.a -= (e.clientX - o[0]) * 0.0075;
        this.p = clamp(this.p + (e.clientY - o[1]) * 0.004, this.rig ? -0.08 : -0.25, 0.9);
      } else {
        const q = [...P.entries()].find(([k]) => k != e.pointerId)[1],
          d0 = Math.hypot(o[0] - q[0], o[1] - q[1]),
          d1 = Math.hypot(e.clientX - q[0], e.clientY - q[1]);
        this.zoom = clamp((this.zoom * d0) / Math.max(d1, 1), 0.35, 1.8);
      }
      P.set(e.pointerId, [e.clientX, e.clientY]);
    });
    for (const n of ["pointerup", "pointercancel"])
      v.addEventListener(n, (e) => {
        P.delete(e.pointerId);
        if (!P.size) this.held = false;
      });
    v.addEventListener(
      "wheel",
      (e) => {
        if (this.flat) return;
        e.preventDefault();
        this.zoom = clamp(this.zoom * (1 + Math.sign(e.deltaY) * 0.09), 0.35, 1.8);
      },
      { passive: false },
    );
  }
  update(dt) {
    const g = this.g,
      E = g.E;
    if (this.wasFlat && !this.flat) {
      this.force = true;
      E.envT = 0;
    }
    if (this.wasFlat !== this.flat) $("les")?.classList.toggle("flat", this.flat);
    this.wasFlat = this.flat;
    if (this.c && this.L && this.i == this.L.steps.length - 1 && !this.A) {
      const S = (g.save.o.seen ??= {});
      if (!S[this.c]) {
        S[this.c] = 1;
        g.store();
      }
    }
    if (this.flat) {
      E.fade = 0;
      this.S?.tick(dt);
      return;
    }
    const c = E.cam,
      L = g.land,
      r = this.rig,
      V = this.view,
      w = innerWidth,
      h = innerHeight,
      st = $("stg");
    this.t = (this.t || 0) + dt;
    // the free part of the screen, above or beside the words
    const b = st ? st.getBoundingClientRect() : { left: 0, top: 0, width: w, height: h },
      fr = this.S?.free?.();
    const R0 = (this.fr = { l: b.left, t: b.top, w: b.width, h: b.height });
    let l = b.left,
      t = b.top,
      fw = b.width,
      fh = b.height;
    if (fr) {
      l += fr[0];
      t += fr[1];
      fw = fr[2];
      fh = fr[3];
    }
    if (r || this.solo) {
      const q = Math.min(fh * 0.4, this.S?.lb ? (h > 480 ? 142 : 86) : h > 480 ? 58 : 30);
      t += q;
      fh -= q;
    }
    const ox = (2 * l + fw) / w - 1,
      oy = 1 - (2 * t + fh) / h;
    c.fov = r || this.solo ? 34 : lerp(34, 48, ss(1.15, 0.7, fw / fh));
    c.near = 0.03;
    let ty = Math.tan((c.fov * Math.PI) / 360),
      tx = (ty * w) / h,
      tX,
      tY,
      tZ,
      d,
      foc;
    if (r) {
      const len = r.len,
        hip = r.hip,
        R = len * 1.15 + 0.6,
        want = this.walk ? Math.sqrt(9.81 * hip) * lerp(0.42, 0.225, ss(1, 11, len)) : 0,
        ac = push(r.n, len, this.kg) * 0.5;
      this.sp = want > this.sp ? Math.min(want, this.sp + ac * dt) : Math.max(want, this.sp - ac * dt);
      const y0 = (this.sp / R) * (this.walk || this.sp > 0.01 ? 1 : 0);
      this.yaw += y0 * dt;
      this.px += Math.cos(this.yaw) * this.sp * dt;
      this.pz -= Math.sin(this.yaw) * this.sp * dt;
      if (this.voice > 0) this.voice -= dt;
      const F = this.focus && SPOTS[this.focus],
        calm = this.walk ? 0.4 : F ? 0.18 : 1;
      r.v = this.sp;
      r.turn = y0;
      r.acc = 0;
      r.look = Math.sin(this.t * 0.31) * 0.42 * calm;
      r.lookY = 0.06 + 0.1 * Math.sin(this.t * 0.43) * calm;
      r.jaw = this.voice > 0 && r.n != "king" ? 0.35 * ss(0, 0.2, this.voice) * ss(1.4, 1.1, this.voice) : 0;
      const sw = this.A && this.A.swim;
      r.float = !!sw;
      const y = sw ? -hip * 0.93 + Math.sin(this.t * 1.5) * len * 0.008 : L.H(this.px, this.pz);
      r.update(dt, this.px, y, this.pz, this.yaw, sw ? null : g.H, sw ? 0 : 1);
      // somebody to compare with, beside the animal as seen from here and just as far away, so it hides nothing and doesn't look too big. Small animals get a football
      const man = this.man && !F,
        mv = this.walk || this.sp > 0.01,
        [x0, x1, zw] = reach(r.M).map((q) => q * r.s),
        lo = sw ? hip * 0.93 - len * 0.03 : 0,
        top = sw ? hip * 0.93 + len * 0.3 : r.M.top * r.s,
        tiny = r.M.top * r.s < 1.05,
        fx = (tx * fw) / w,
        fy = (ty * fh) / h,
        P = [],
        a0 = this.tw ?? this.ab ?? this.a,
        rx = Math.cos(a0),
        rz = -Math.sin(a0),
        cy = Math.cos(this.yaw),
        sy = Math.sin(this.yaw),
        W = (x, z) => [x * cy + z * sy, z * cy - x * sy];
      for (const x of [x0, x1])
        for (const z of [-zw * 0.7, zw * 0.7]) {
          const q = W(x, z);
          P.push([q[0], lo, q[1]], [q[0], top, q[1]]);
        }
      const B = W((x0 + x1) / 2, 0),
        pr = (q) => (q[0] - B[0]) * rx + (q[2] - B[1]) * rz;
      if (man) {
        const D = tiny ? (this.bal ??= ball()) : (this.dummy ??= person());
        (tiny ? this.dummy : this.bal)?.removeFromParent();
        if (!D.parent) g.scene.add(D);
        let X = this.x,
          Z = this.z - R;
        if (!mv) {
          const k = [r.n, len, this.yaw, tiny] + "";
          if (this.mk != k) {
            this.mk = k;
            const e = Math.max(...P.map(pr));
            this.mp = tiny ? W(x0 * 0.9, zw + 0.15) : [B[0] + rx * (e + 0.6), B[1] + rz * (e + 0.6)];
          }
          const m = this.mp;
          X = this.px + m[0];
          Z = this.pz + m[1];
          for (const q of tiny ? [-0.12, 0.12] : [-0.32, 0.32])
            P.push(
              [m[0] + rx * q, lo, m[1] + rz * q],
              [m[0] + rx * q, lo + (tiny ? 0.22 : 1.8), m[1] + rz * q],
            );
        } else this.mk = "";
        D.position.set(X, tiny ? (sw ? 0.055 : L.H(X, Z) + 0.105) : L.H(X, Z), Z);
        if (!tiny) D.rotation.y = a0 - 1.1;
      } else {
        this.dummy?.removeFromParent();
        this.bal?.removeFromParent();
      }
      const e = P.map(pr),
        mid = (Math.min(...e) + Math.max(...e)) / 2,
        H = (lo + Math.max(...P.map((q) => q[1]))) / 2,
        cp = Math.cos(0.12),
        sp = Math.sin(0.12);
      let D0 = 0;
      for (const q of P) {
        const u = (q[0] - B[0]) * rx + (q[2] - B[1]) * rz - mid,
          n = -(q[0] - B[0]) * rz + (q[2] - B[1]) * rx,
          v = q[1] - H;
        D0 = Math.max(
          D0,
          (n * cp + v * sp) * 0.6 +
            Math.max(Math.abs(u) / (fx * 0.9), Math.abs(v * cp - n * sp) / (fy * 0.86)),
        );
      }
      if (!mv) this.d0 = D0;
      d = Math.max(this.d0 || D0, 0.5) * this.zoom;
      tX = this.px + B[0] + rx * mid * (mv ? 0 : 1);
      tZ = this.pz + B[1] + rz * mid * (mv ? 0 : 1);
      tY = y + H;
      foc = len * 0.3;
      if (F) {
        const q =
          r.b[F[0]] ||
          r.b[
            { tail4: r.b.tail3 ? "tail3" : "tail2", armR: "chest", neck2: "neck1", legftR: "legloR" }[F[0]]
          ] ||
          r.b.head;
        r.root.updateMatrixWorld(true);
        q.getWorldPosition(this.v3);
        tX = this.v3.x + Math.cos(this.yaw) * len * F[1];
        tZ = this.v3.z - Math.sin(this.yaw) * len * F[1];
        tY = Math.max(this.v3.y + len * F[2], y + len * 0.02);
        if (this.focus == "e") {
          const o = ((this.v3.x - this.px) * cy - (this.v3.z - this.pz) * sy - x0) * 0.55;
          tX = this.v3.x - cy * o;
          tZ = this.v3.z + sy * o;
        }
        d =
          ((len * F[3] * (this.focus == "a" && r.fur ? 1.8 : 1) * 0.5) / Math.min(fx, fy * 1.25)) *
            this.zoom +
          len * 0.06;
        foc = len * 0.16;
      }
      // not so far back that a tree gets in between: a wider lens instead
      if (d > 44) {
        const k = d / 44;
        c.fov = (Math.atan(ty * k) * 360) / Math.PI;
        tx *= k;
        ty *= k;
        d = 44;
      }
      // it sways a little around the angle you chose
      if (this.held) this.tw = null;
      if (this.tw != null) {
        this.a = this.ab = damp(this.a, this.tw, 3, dt);
        this.ph = 0;
        if (Math.abs(this.a - this.tw) < 0.01) this.tw = null;
      } else if (this.held || this.a !== this.la) {
        this.ab = this.a;
        this.ph = 0;
      } else if (!this.walk) {
        this.ph += dt;
        this.a = this.ab + 0.24 * Math.sin(this.ph * 0.22);
      }
      this.la = this.a;
    } else if (this.solo) {
      this.dummy?.removeFromParent();
      this.bal?.removeFromParent();
      const Y = (this.you ??= person(true));
      if (!Y.parent) g.scene.add(Y);
      const y = L.H(this.x, this.z);
      Y.position.set(this.x, y, this.z);
      Y.rotation.y = -0.35;
      tX = this.x;
      tZ = this.z;
      tY = y + 0.9;
      d = Math.max(1.06 / ((ty * fh) / h), 0.62 / ((tx * fw) / w)) * this.zoom;
      foc = 0.7;
      if (!this.held) this.a += dt * 0.05;
    } else {
      this.dummy?.removeFromParent();
      this.bal?.removeFromParent();
      d = (V ? V.d : 11) * this.zoom * Math.max(1, (0.62 * h) / fh);
      tX = this.x;
      tZ = this.z;
      tY = Math.max(V && V.y != null ? V.y : L.H(tX, tZ), 0) + (V ? V.up : 2.6);
      this.a += this.held ? 0 : Math.cos(this.t * 0.12) * 0.12 * 0.22 * dt;
      foc = (V && V.f) || 1;
    }
    this.crowd(dt);
    g.rain.update(this.dry ? 0 : E.storm);
    if (!this.dry && E.storm > 0.6 && Math.random() < dt * 0.16) g.strike();
    if (this.lx == null) {
      this.lx = tX;
      this.ly = tY;
      this.lz = tZ;
      this.ld = d;
    } else {
      const k = this.slow > 0 ? 1.7 : 6;
      if (this.slow > 0) this.slow -= dt;
      this.lx = damp(this.lx, tX, k, dt);
      this.ly = damp(this.ly, tY, k, dt);
      this.lz = damp(this.lz, tZ, k, dt);
      this.ld = damp(this.ld, d, k + 1, dt);
    }
    if (this.jump && !r && !this.solo) {
      this.lx = tX;
      this.ly = tY;
      this.lz = tZ;
      this.ld = d;
    }
    const cp = Math.cos(this.p),
      X = this.lx + Math.sin(this.a) * this.ld * cp,
      Z = this.lz + Math.cos(this.a) * this.ld * cp;
    let Y = this.ly + Math.sin(this.p) * this.ld;
    Y = Math.max(
      Y,
      L.H(X, Z) +
        (r || this.solo ? Math.min(0.35, (r ? r.len : 4) * 0.08) : V && V.f && V.f < 1 ? 0.35 : 1.1),
      0.3,
    );
    c.position.set(X, Y, Z);
    c.up.set(0, 1, 0);
    c.lookAt(this.lx, this.ly, this.lz);
    c.rotateY(Math.atan(ox * tx));
    c.rotateX(-Math.atan(oy * ty));
    c.updateProjectionMatrix();
    c.updateMatrixWorld();
    r || this.solo || (V && V.f)
      ? G.uFocus.value.set(this.lx, this.ly, this.lz, Math.max(r ? 0.5 : 0.2, foc))
      : G.uFocus.value.set(0, -99, 0, 1);
    G.uFocusY.value = L.H(this.x, this.z);
    G.uPush.value.set(this.x, this.z, r ? Math.max(1.2, r.len * 0.3) : 0.01, G.uFocusY.value);
    this.sh = r ? Math.max(1.6, r.len * 1.25) : this.solo ? 3 : V && V.d < 8 ? Math.max(4, V.d * 1.3) : 17;
    G.uGloom.value = this.gloom;
    E.fade = damp(E.fade, 0, 3, dt);
    if (this.jump) {
      this.jump = false;
      E.fade = 1;
      E.envT = 0;
      this.force = true;
    }
    this.S?.tick(dt);
  }
}
