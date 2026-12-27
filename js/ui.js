// Everything on top of the picture: title, meters, journal, map, rings, settings.
import { STAGES, YEARS, NOTES, PLACES } from "./data.js";
import { AREAS } from "./land.js";
import { PACE, stageOf } from "./game.js";
import { $, esc, rng, clamp, lerp, wrap } from "./util.js";
/** Draws a slice of bone: one ring for each year lived. */
export function drawRings(cv, rings, o = {}) {
  const x = cv.getContext("2d"),
    S = cv.width,
    c = S / 2,
    n = o.n || clamp(rings.length + (o.cur ? 3 : 2), 7, 41),
    R0 = S * 0.075,
    Rm = S * 0.47;
  x.clearRect(0, 0, S, S);
  const wd = (Rm - R0) / n / 0.86;
  let r = R0;
  const wob = (a, k) =>
      1 +
      0.022 * Math.sin(a * 2 + 0.6) +
      0.013 * Math.sin(a * 3 + k * 0.21) +
      0.007 * Math.sin(a * 7 + k * 0.5),
    path = (q, k) => {
      x.beginPath();
      for (let i = 0; i <= 72; i++) {
        const a = (i / 72) * 6.2832,
          l = q * wob(a, k);
        x[i ? "lineTo" : "moveTo"](c + Math.cos(a) * l * 1.02, c + Math.sin(a) * l * 0.97);
      }
      x.closePath();
    };
  const L = [];
  const all = [...rings];
  if (o.cur) all.push(o.cur);
  let ro = R0;
  const rad = all.map((g) => (ro += wd * (0.3 + 0.7 * g.q) * (g.part ?? 1)));
  for (let i = all.length - 1; i >= 0; i--) {
    const g = all[i];
    path(rad[i], i);
    x.fillStyle = g.bad
      ? "#8f6a50"
      : i == o.hot
        ? "#f2c46a"
        : g.part != null && !g.closed
          ? "#e6a53a"
          : g.done
            ? "#e3d5b0"
            : "#cbb88f";
    x.fill();
    x.lineWidth = Math.max(1, S * 0.0045);
    x.strokeStyle = "rgba(58,40,24,.85)";
    x.stroke();
  }
  if (o.cur) {
    path((rad.at(-2) || R0) + wd, all.length - 1);
    x.lineWidth = S * 0.008;
    x.strokeStyle = "rgba(236,238,230,.55)";
    x.stroke();
  }
  path(R0, 0);
  x.fillStyle = "#4b3826";
  x.fill();
  x.save();
  path(rad.at(-1) || R0, 0);
  x.clip();
  const q = rng(0.37);
  x.fillStyle = "rgba(58,38,22,.30)";
  for (let i = 0; i < S * 1.1; i++) {
    const a = q() * 6.283,
      l = Math.sqrt(q()) * Rm;
    x.beginPath();
    x.ellipse(c + Math.cos(a) * l, c + Math.sin(a) * l, S * 0.0035, S * 0.0014, a + 1.57, 0, 7);
    x.fill();
  }
  x.restore();
  all.forEach((g, i) => {
    if (g.bad) {
      const a = 2.2 + i * 0.7;
      x.strokeStyle = "#2c1a10";
      x.lineWidth = S * 0.008;
      x.beginPath();
      const l = (rad[i] + (rad[i - 1] || R0)) / 2;
      x.arc(c, c, l, a, a + 0.5);
      x.stroke();
    }
  });
  return { rad, c, S };
}
const KEYS = [
  ["W A S D", "Move"],
  ["Shift", "Run"],
  ["Click", "Bite, hold to eat"],
  ["C", "Hide"],
  ["E", "Smell"],
  ["R", "Rest"],
  ["Space", ""],
  ["J", "Journal"],
  ["M", "Map"],
  ["H", "Hide this list"],
];
/** Rewrites key names for touch screens. */
const TW = [
  [/hold(ing)? C\b/g, "tap Hide"],
  [/Hold C\b/g, "Tap Hide"],
  [/with C\b/g, "with the Hide button"],
  [/Press E\b/g, "Tap Smell"],
  [/Press Space\b/g, "Tap Rumble"],
  [/press Space\b/g, "tap Rumble"],
  [/hold R\b/g, "hold Rest"],
  [/Hold R\b/g, "Hold Rest"],
  [/Hold the mouse button to eat/g, "Hold Bite to eat"],
  [/Click to snap/g, "Tap Bite to snap"],
  [/Run with Shift, and bite/g, "Push the stick to its edge to run, and bite"],
  [/Space is a rumble now/g, "Call is a rumble now"],
  [/Point at a ring/g, "Touch a ring"],
];
export const isTouch = () => document.body.classList.contains("touch");
const tx = (s) => (isTouch() ? TW.reduce((a, [r, t]) => a.replace(r, t), s) : s);
export class UI {
  constructor() {
    this.root = $("ui");
    this.hud = $("hud");
    this.kon = true;
    this.kt = 30;
    this.hintT = 0;
    this.dirty = true;
    this.t = 0;
    this.scr = null;
  }
  set(g) {
    this.g = g;
  }
  el(html, cls) {
    this.root.innerHTML = tx(html);
    if (cls) this.root.firstElementChild.className = cls;
    return this.root;
  }
  on(sel, f, ev = "click") {
    for (const e of this.root.querySelectorAll(sel))
      e.addEventListener(ev, (a) => {
        this.g.snd.start();
        ev == "click" && this.g.snd.play("ui");
        f(a, e);
      });
  }
  loading(p, msg) {
    if (!this.root.querySelector(".load"))
      this.el(`<div class="load"><h1>Forty Rings</h1><i><b></b></i><p>Growing a forest</p></div>`);
    this.root.querySelector(".load b").style.transform = `scaleX(${p})`;
    if (msg) this.root.querySelector(".load p").textContent = msg;
  }
  show(s) {
    this.scr = s;
    this.root.innerHTML = "";
    this.hud.hidden = s != "play";
    if (s == "title") this.title();
    if (s == "play") {
      this.dirty = true;
      this.keys();
      $("c").focus({ preventScroll: true });
    }
  }
  title() {
    const g = this.g,
      L = g.save.life;
    this.el(
      `<div><div class="shade"></div><div class="title"><h1>Forty Rings</h1><p>One Tyrannosaurus life, from a cat-sized hatchling to king of the plain.</p><div class="col">${L ? `<button class="btn" id="go">Continue${L.year ? ", year " + L.year : " your first year"}</button><button class="lnk" id="new">Start a new life</button>` : '<button class="btn" id="new">Begin</button>'}${g.save.lives.length ? `<button class="lnk" id="lives">Past lives (${g.save.lives.length})</button>` : ""}<button class="lnk" id="lab">Paleontologist corner</button><button class="lnk" id="set">Settings</button></div></div></div>`,
    );
    this.on("#lab", () => this.whenReady(() => g.lab.open("title")));
    this.on("#go", () => {
      this.play();
      this.whenReady(() => {
        g.begin(L, false);
        this.show("play");
      });
    });
    this.on("#new", () => this.newLife());
    this.on("#lives", () => this.lives());
    this.on("#set", () => this.settings(() => this.show("title")));
  }
  play() {
    this.lock && this.lock();
  }
  /** The valley's animals keep arriving behind the title. If someone is quicker than the download, they wait here. */
  whenReady(fn) {
    const g = this.g;
    if (!g.ready || g.readyP >= 1) return fn();
    this.el(
      `<div><div class="shade"></div><div class="load"><h1>Forty Rings</h1><i><b></b></i><p>Waking the animals</p></div></div>`,
    );
    const b = this.root.querySelector(".load b"),
      t = setInterval(() => b.isConnected && (b.style.transform = `scaleX(${g.readyP})`), 150);
    g.ready
      .then(() => {
        clearInterval(t);
        if (b.isConnected) fn();
      })
      .catch(() => {
        clearInterval(t);
        if (b.isConnected)
          this.root.querySelector(".load p").textContent =
            "Some game files didn’t load. Check your connection and refresh the page.";
      });
  }
  newLife() {
    const g = this.g;
    this.el(
      `<div class="box" role="dialog" aria-label="New life"><h2>A new life</h2><p>How long should it be? You can also rest through the end of any year once its goal is done.</p><fieldset class="pace">${Object.entries(
        PACE,
      )
        .map(
          ([k, p]) =>
            `<label><input type="radio" name="p" value="${k}" ${k == "mid" ? "checked" : ""}><span><b>${p.n}</b><span>Up to ${p.d.replace("about ", "")} or so, ${p.s >= 600 ? p.s / 60 + " minutes" : "about " + Math.round(p.s / 60) + " minutes"} a year</span></span></label>`,
        )
        .join(
          "",
        )}</fieldset><label class="row" style="margin-bottom:22px"><input type="checkbox" id="one"><span>One life only. If you die, it’s over.</span></label>${g.save.life ? '<p style="margin-bottom:18px;color:#ffb48a">This replaces the life you have now.</p>' : ""}<div class="row"><button class="btn" id="ok">Hatch</button><button class="btn s" id="no">Back</button></div></div>`,
    );
    this.on("#no", () => this.show("title"));
    this.on("#ok", () => {
      const p = this.root.querySelector("[name=p]:checked").value,
        one = $("one").checked;
      this.whenReady(() => {
        g.save.life = g.fresh(p, one);
        g.begin(g.save.life, true);
      });
    });
  }
  /** The card between years. */
  year(L, stage, done) {
    this.hud.hidden = true;
    const S = STAGES[stageOf(L.year)],
      y = YEARS[L.year],
      g = this.g;
    document.exitPointerLock?.();
    this.el(
      `<div class="full mid yr" style="background:rgba(8,12,9,.86)">${L.rings.length ? '<canvas width="360" height="360" style="width:180px;height:180px"></canvas>' : ""}<h2>${L.year == 0 ? "Your first year" : "Year " + L.year}</h2>${stage && L.year ? `<p class="big" style="font-size:28px;color:var(--am)">${S.n}</p><p>${esc(S.line)}</p>` : ""}<p>${esc(y.s)}</p><p style="color:var(--tx);font-weight:600">${esc(g.goalText())}</p>${stage ? `<p class="sub">${{ hatch: "Lizards count, and so do scraps from something dead. Click to snap. Hold C in tall ferns to hide. Press E to smell.", teen: "Run with Shift, and bite while you run to pounce.", sub: "You can swim now, and your bite goes through bone. After a Triceratops charges, it needs a moment. That’s yours.", king: "Space is a rumble now. Everything on the plain can feel it." }[S.id]}</p>` : ""}<button class="btn">${L.year ? "Go on" : "Open your eyes"}</button></div>`,
    );
    if (L.rings.length) drawRings(this.root.querySelector("canvas"), L.rings);
    const b = this.root.querySelector(".btn");
    b.focus();
    b.addEventListener(
      "click",
      () => {
        g.snd.start();
        this.play();
        done();
        if (L.year == 0) this.touchTip();
      },
      { once: true },
    );
  }
  /** The words over the egg: what to do, a line of science, and a way past it. */
  hatch(push, skip) {
    this.scr = "hatch";
    this.hud.hidden = true;
    document.exitPointerLock?.();
    const tch = document.body.classList.contains("touch");
    this.el(
      `<div class="egg" id="egg"><p id="eggs" aria-live="polite">${tch ? "Tap to push against the shell" : "Click, or press Space, to push against the shell"}</p><button class="btn s" id="eggx">Skip</button><i id="eggf"></i></div>`,
    );
    const e = $("egg");
    e.addEventListener("pointerdown", (a) => {
      if (a.target.id == "eggx") return;
      a.preventDefault();
      this.g.snd.start();
      push();
    });
    this.on("#eggx", skip);
  }
  say(t) {
    const e = $("eggs");
    if (!e) return;
    e.className = "off";
    clearTimeout(this.sy);
    this.sy = setTimeout(() => {
      e.textContent = tx(t);
      e.className = "";
    }, 260);
  }
  flash() {
    const f = $("eggf");
    if (f && !matchMedia("(prefers-reduced-motion:reduce)").matches) f.className = "on";
  }
  hatchOff() {
    clearTimeout(this.sy);
    this.root.innerHTML = "";
  }
  dead(w, L, done, dig) {
    this.hud.hidden = true;
    document.exitPointerLock?.();
    this.el(
      `<div class="full mid" style="background:rgba(12,8,7,.8)"><h2>${L.year == 0 ? "Your first year" : "Year " + L.year}</h2><p>${w}</p><p class="sub">${L.one ? `That was your one life. It lasted ${L.year} years.` : "Most of them never got this far. You start the year again, and its ring will be thin and dark."}</p><div class="row two"><button class="btn" id="go">${L.one ? "Let go" : "Try the year again"}</button><button class="btn s" id="du">Dig yourself up</button></div><p class="sub">67 million years later you’re the paleontologist. Could you tell how this one died?</p></div>`,
    );
    $("go").focus();
    let once = 0;
    $("go").addEventListener("click", () => {
      if (once++) return;
      this.g.snd.start();
      if (!L.one) this.play();
      done();
    });
    $("du").addEventListener("click", () => {
      if (once++) return;
      this.g.snd.start();
      dig();
    });
  }
  end(L, done, dig) {
    this.hud.hidden = true;
    document.exitPointerLock?.();
    const k = L.kills,
      big = (k.trike || 0) + (k.edmo || 0) + (k.anky || 0);
    this.el(
      `<div><div class="shade"></div><div class="endcard"><canvas width="340" height="340"></canvas><h2>Forty rings</h2><p>The ferns are moving. There are four of them, no bigger than cats, and they aren’t afraid of you yet.</p><p>You walked ${(L.far / 1000).toFixed(0)} km. You brought down ${big} giants and collected ${Object.keys(L.notes).length} notes. ${L.deaths ? `You nearly didn’t make it ${L.deaths == 1 ? "once" : L.deaths + " times"}.` : "Nothing ever caught you."}</p><p>How it ended after that, nobody wrote down. Your bones know.</p><div class="col"><button class="btn" id="du">67 million years later</button><button class="lnk" id="go">Start again as one of the four</button></div></div></div>`,
    );
    drawRings(this.root.querySelector("canvas"), L.rings);
    let once = 0;
    $("go").addEventListener("click", () => {
      if (!once++) done();
    });
    $("du").addEventListener("click", () => {
      if (once++) return;
      this.g.snd.start();
      dig();
    });
  }
  lives() {
    const g = this.g,
      A = g.save.lives,
      W = {
        leg: "a broken leg",
        bite: "teeth",
        blow: "a horn or a blow",
        rot: "an infection",
        hunger: "hunger",
        water: "the river",
        fall: "a fall",
        none: "nobody can tell",
      };
    this.el(
      `<div class="full"><div class="head"><h2>Past lives</h2><button class="btn" id="x">Back</button></div><div class="lives">${A.map(
        (l, i) =>
          `<div><canvas width="360" height="360"></canvas><h3>${l.name ? esc(l.name) : l.full ? "A full life" : "Died in year " + l.years}</h3><p>${l.name ? (l.full ? "A full life. " : "Died in year " + l.years + ". ") : ""}${l.notes} notes, ${l.deaths} close calls. ${PACE[l.pace]?.n || ""} life${l.one ? ", one try" : ""}.${l.why ? ` Your verdict: ${W[l.why] || ""}.` : ""}</p><button class="btn s" data-i="${i}">${l.why ? "Dig up again" : "Dig up"}</button></div>`,
      )
        .reverse()
        .join("")}</div></div>`,
    );
    [...this.root.querySelectorAll("canvas")].forEach((c, i) => drawRings(c, A[A.length - 1 - i].rings));
    this.on("#x", () => this.show("title"));
    this.on("[data-i]", (e, b) =>
      g.dig(A[+b.dataset.i], { after: "Back to past lives" }, () => {
        g.toTitle();
        this.lives();
      }),
    );
  }
  pause() {
    const g = this.g;
    if (g.mode != "play") return;
    g.mode = "pause";
    g.mouse = false;
    g.store();
    document.exitPointerLock?.();
    this.scr = "pause";
    this.hud.hidden = true;
    this.el(
      `<div class="full" style="background:rgba(9,13,10,.6)"><div class="box" role="dialog" aria-label="Paused"><h2>Paused</h2><div class="col"><button class="btn" id="b">Keep going</button><button class="lnk" id="j">Journal and map</button><button class="lnk" id="p">Paleontologist corner</button><button class="lnk" id="r">How real is it?</button><button class="lnk" id="s">Settings and keys</button><button class="lnk" id="t">Save and go to the title</button></div></div></div>`,
    );
    this.on("#b", () => this.resume());
    this.on("#j", () => this.journal("notes"));
    this.on("#r", () => this.real());
    this.on("#p", () => g.lab.open("pause"));
    this.on("#s", () =>
      this.settings(() => {
        g.mode = "play";
        this.pause();
      }),
    );
    this.on("#t", () => {
      g.store();
      g.life = null;
      g.toTitle();
    });
    this.root.querySelector(".btn").focus();
  }
  resume() {
    this.g.mode = "play";
    this.play();
    this.show("play");
  }
  /** What is physics and what is a game. */
  real() {
    const g = this.g,
      R = [
        [
          "Worked out from real physics",
          [
            "Top speed, push-off, braking and turning all come from your body weight, so they change as you grow.",
            "Stride length, how long each foot stays down and how much the body bounces follow equations measured in living animals, mostly birds.",
            "A foot that is on the ground stays put until it lifts.",
            "A shove moves a light animal a long way and a heavy one barely.",
            "You slow down uphill and in deep water.",
            "A dying animal doesn’t play an animation. Its joints go limp, and weight, speed and friction decide how it lands. That’s also how your skeleton lies in the rock later.",
          ],
        ],
        [
          "Our best guess",
          [
            "Your weight and speed between hatching and full size. Only the two ends have good estimates.",
            "How long you can sprint, and how fast each plant-eater runs.",
            "All colours and all voices.",
            "The egg. Nobody has ever found one from a T. rex.",
            "Which blow leaves which mark on your bones. How the marks heal is copied from real fossils.",
            "How these animals behaved toward each other.",
          ],
        ],
        [
          "Not real, on purpose",
          [
            "A year passes in minutes. Meals and healing are sped up to match.",
            "You can keep up a trot for much longer than a real giant would.",
            "Health bars, the scent you can see, yearly goals, and kings.",
            "Finding out how you died. Real skeletons rarely tell, and nobody ever gets to check.",
          ],
        ],
      ];
    this.el(
      `<div class="full"><div class="head"><h2>How real is it?</h2><button class="btn" id="b">Back</button></div><div class="notes">${R.map(([h, l]) => `<div class="note"><h3 style="font-size:20px">${h}</h3>${l.map((t) => `<p style="margin-top:9px">${t}</p>`).join("")}</div>`).join("")}</div><p class="legend" style="margin-top:14px">Sources for single facts are in your journal and in the paleontologist corner.</p></div>`,
    );
    this.on("#b", () => {
      g.mode = "play";
      this.pause();
    });
  }
  journal(tab) {
    const g = this.g,
      L = g.life;
    if (!L) return;
    if (g.mode == "play") g.mode = "pause";
    g.mouse = false;
    document.exitPointerLock?.();
    this.scr = "journal";
    this.hud.hidden = true;
    const T = { notes: "Field notes", map: "Map", rings: "Rings" };
    this.el(
      `<div class="full"><div class="head" role="tablist">${Object.entries(T)
        .map(
          ([k, n]) =>
            `<button class="tab" role="tab" data-k="${k}" aria-selected="${k == tab}">${n}</button>`,
        )
        .join(
          "",
        )}<button class="btn" id="x">Back<span class="lg"> to the plain</span></button></div><div id="jb"></div></div>`,
    );
    this.on(".tab", (e, b) => this.journal(b.dataset.k));
    this.on("#x", () => this.resume());
    const b = $("jb");
    if (tab == "notes") {
      const ks = Object.keys(L.notes).sort((a, c) => L.notes[c] - L.notes[a]),
        W = { known: "Known", debated: "Debated", made: "Made up for the game" };
      b.innerHTML = `<p class="legend">${ks.length} of ${Object.keys(NOTES).length} found. <span class="tag known">Known</span> means the fossils show it. <span class="tag debated">Debated</span> means scientists still argue. <span class="tag made">Made up for the game</span> means exactly that.</p><div class="notes">${ks
        .map((k) => {
          const n = NOTES[k];
          return `<div class="note"><h3>${esc(n[0])}</h3><p>${esc(n[2])}</p><small><span class="tag ${n[1]}">${W[n[1]]}</span>${n[1] == "made" ? "" : ". " + esc(n[3])}</small></div>`;
        })
        .join("")}</div>`;
    }
    if (tab == "map") {
      const p = g.player,
        q = g.life.done ? null : g.goalAt(),
        S = p.S,
        K = (i, t) => `<li><svg viewBox="0 0 24 24" aria-hidden="true">${i}</svg><span>${t}</span></li>`,
        shut = AREAS.some((a) => !S.areas.includes(a.id));
      b.innerHTML = `<div class="mapw"><div class="map"><img src="assets/map.webp" alt="Map of the river plain"><svg viewBox="-3000 -2150 6000 4300"></svg></div><ul class="mkey">${K('<path d="M12 2 20 21 12 16.5 4 21Z" fill="#e6a53a"/>', "You")}${K(q ? '<circle cx="12" cy="12" r="9" fill="none" stroke="#e6a53a" stroke-width="2.6" stroke-dasharray="6 4"/>' : g.life.done ? '<path d="M4 12.5 9.5 18 20 6.5" fill="none" stroke="#e6a53a" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>' : '<path d="M6.5 21V4h11l-2.6 4 2.6 4h-11" fill="none" stroke="#e6a53a" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>', `<b>${esc(g.goalText())}</b>`)}${K('<circle cx="12" cy="12" r="6" fill="#d9c9a3" stroke="#151b17" stroke-width="2"/>', "Places you’ve found")}${shut ? K('<path d="M7.5 11V8.5a4.5 4.5 0 0 1 9 0V11" fill="none" stroke="#bdbaae" stroke-width="2.2"/><rect x="5" y="11" width="14" height="10" rx="2" fill="#bdbaae"/>', "Still too dangerous for you") : ""}</ul></div>`;
      const M = b.querySelector(".map"),
        put = () => {
          if (!M.isConnected) return removeEventListener("resize", put);
          this.labels(M, p, q);
        };
      put();
      addEventListener("resize", put);
      document.fonts?.ready.then(put);
    }
    if (tab == "rings") {
      b.innerHTML = `<div class="rings"><canvas width="1040" height="1040"></canvas><div><h3></h3><p class="a"></p><p class="b"></p></div></div>`;
      const cv = b.querySelector("canvas"),
        cur = { ...g.ring(), part: clamp(L.t, 0.1, 1), closed: false },
        say = (i) => {
          const r = i == null || i < 0 ? null : L.rings[i];
          b.querySelector("h3").textContent = r
            ? r.y
              ? "Year " + r.y
              : "The year you hatched"
            : `${L.rings.length} ${L.rings.length == 1 ? "ring" : "rings"} so far`;
          b.querySelector(".a").textContent = r
            ? YEARS[r.y].s
            : "A good year with plenty to eat leaves a thick, pale ring. A hungry one is thin. A year you died in is dark.";
          b.querySelector(".b").textContent = r
            ? r.bad
              ? "You died in this year, more than you’d like to remember.".replace(
                  ", more than you’d like to remember",
                  r.bad > 1 ? `, ${r.bad} times` : ", once",
                )
              : r.done
                ? "A good year."
                : "You never got what you wanted that year."
            : tx("Point at a ring to remember that year.");
        };
      let m = drawRings(cv, L.rings, { cur });
      say();
      for (const ev of ["pointermove", "pointerdown"])
        cv.addEventListener(ev, (e) => {
          const r = cv.getBoundingClientRect(),
            d =
              (Math.hypot(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2) / r.width) *
              m.S;
          let i = m.rad.findIndex((q) => d < q);
          if (i >= L.rings.length || d < m.S * 0.07) i = -1;
          if (i != this.hot) {
            this.hot = i;
            m = drawRings(cv, L.rings, { cur, hot: i });
            say(i);
          }
        });
    }
  }
  /** Names on the map: sized for the screen, and moved out of each other's way and out of yours. */
  labels(M, p, q) {
    const g = this.g,
      S = p.S,
      L = g.life,
      k = 6000 / Math.max(200, M.clientWidth),
      big = clamp(M.clientWidth / 46, 13.5, 23) * k,
      sm = clamp(M.clientWidth / 60, 12.5, 16) * k,
      cx = (this.mc ??= document.createElement("canvas").getContext("2d")),
      W = (t, s) => {
        cx.font = '600 100px BC,"Arial Narrow",sans-serif';
        return (cx.measureText(t).width * s) / 100;
      },
      B = [[p.x - 17 * k, p.z - 17 * k, p.x + 17 * k, p.z + 17 * k]],
      hit = (b, f) => {
        let n = 0;
        for (const o of B) {
          const x = Math.min(b[2], o[2]) - Math.max(b[0], o[0]),
            y = Math.min(b[3], o[3]) - Math.max(b[1], o[1]);
          if (x > 0 && y > 0) n += x * y;
        }
        return n + (b[0] < -2960 || b[2] > 2960 || b[1] < -2110 || b[3] > 2110 ? 1e9 : 0);
      };
    const F = PLACES.filter((a) => L.notes[a.note] || a.id == "nest");
    for (const a of F) B.push([a.x - 7 * k, a.z - 7 * k, a.x + 7 * k, a.z + 7 * k]);
    const place = (t, x, y, s, C, w = W(t, s), h = s * 1.02) => {
      let m = 1 / 0,
        r;
      for (const [dx, dy] of C) {
        const X = x + dx * (w / 2 + 9 * k),
          Y = y + dy,
          b = [X - w / 2 - 3 * k, Y - h / 2, X + w / 2 + 3 * k, Y + h / 2],
          n = hit(b);
        if (n < m) {
          m = n;
          r = [X, Y, b];
        }
        if (!n) break;
      }
      if (m > w * h * 0.12) return null;
      B.push(r[2]);
      return r;
    };
    let o = "";
    for (const a of AREAS) {
      const on = S.areas.includes(a.id),
        s = on ? big : big * 0.9,
        ic = on ? 0 : s * 0.95,
        w = W(a.n, s),
        r = place(
          a.n,
          a.x,
          a.z,
          s,
          [
            [0, 0],
            [0, -s * 1.5],
            [0, s * 1.5],
            [0, -s * 2.6],
            [0, s * 2.6],
            [-0.6, 0],
            [0.6, 0],
            [-1, 0],
            [1, 0],
          ],
          w + ic,
        );
      if (!r) continue;
      o += `<g class="${on ? "" : "no"}">${on ? "" : `<g transform="translate(${r[0] - w / 2 - ic * 0.42} ${r[1]}) scale(${s / 26})"><path d="M-5-2v-4a5 5 0 0 1 10 0v4" fill="none" stroke="#bdbaae" stroke-width="2.6"/><rect x="-8" y="-2" width="16" height="12" rx="2" fill="#bdbaae" stroke="none"/></g>`}<text x="${r[0] + ic / 2}" y="${r[1]}" style="font-size:${s}px;stroke-width:${s * 0.16}px">${a.n}</text></g>`;
    }
    for (const a of F) {
      o += `<circle cx="${a.x}" cy="${a.z}" r="${5.5 * k}" fill="#d9c9a3" stroke="#151b17" stroke-width="${1.8 * k}"/>`;
      const r = place(a.n, a.x, a.z, sm, [
        [0, sm * 1.05],
        [0, -sm * 1.05],
        [1, 0],
        [-1, 0],
      ]);
      if (r)
        o += `<text x="${r[0]}" y="${r[1]}" style="font-size:${sm}px;stroke-width:${sm * 0.18}px">${a.n}</text>`;
    }
    if (q)
      o += `<circle cx="${q.x}" cy="${q.z}" r="${Math.max(q.r ? q.r * 0.78 : 60, 11 * k)}" fill="none" stroke="#e6a53a" stroke-width="${2.6 * k}" stroke-dasharray="${8 * k} ${5 * k}"/>`;
    M.querySelector("svg").innerHTML =
      o +
      `<g transform="translate(${p.x} ${p.z}) rotate(${-p.yaw * 57.3 + 90}) scale(${k * 0.115})"><path d="M0-150 92 110 0 54-92 110Z" fill="#e6a53a" stroke="#151b17" stroke-width="14"/></g>`;
  }
  settings(back) {
    const g = this.g,
      o = g.save.o;
    this.el(
      `<div class="full" style="background:rgba(9,13,10,.6)"><div class="box" role="dialog" aria-label="Settings"><h2>Settings</h2><div class="opt"><label for="q">Graphics</label><select id="q">${[
        ["auto", "Pick for me"],
        ["high", "High"],
        ["medium", "Medium"],
        ["low", "Low"],
      ]
        .map(
          ([k, n]) =>
            `<option value="${k}" ${o.q == k ? "selected" : ""}>${n}${k == "auto" && g.E.q ? ` (${g.E.q} now)` : ""}</option>`,
        )
        .join(
          "",
        )}</select><label for="v">Volume</label><input type="range" id="v" min="0" max="1" step=".05" value="${o.vol}"><label for="mu">Music</label><input type="checkbox" id="mu" ${o.music ? "checked" : ""}><label for="mk">Mark food nearby</label><input type="checkbox" id="mk" ${o.marks ? "checked" : ""}><label for="ms">Look speed</label><input type="range" id="ms" min=".3" max="2.5" step=".1" value="${o.ms}"><label for="iv">Flip up and down</label><input type="checkbox" id="iv" ${o.inv ? "checked" : ""}></div><h3 style="font-size:24px;margin-bottom:8px">Controls</h3>${isTouch() ? '<dl class="ks"><dt>Left side</dt><dd>Drag to move. A small push walks, a big one trots, all the way to the edge runs.</dd><dt>Right side</dt><dd>Drag to look around</dd><dt>Bite</dt><dd>Tap to bite, hold over a carcass to eat</dd><dt>Hide</dt><dd>Tap to get low, tap again to stand. Works best in ferns taller than you.</dd><dt>Smell</dt><dd>Blue leads to your goal or food, orange to danger</dd><dt>Rest</dt><dd>Hold to heal. When the year is half over and its goal is done, it skips to next year.</dd></dl><dl class="ks" hidden>' : '<dl class="ks">'}<dt>W A S D</dt><dd>Move. Keep going and you break into a trot.</dd><dt>Shift</dt><dd>Run</dd><dt>Click</dt><dd>Bite. Hold it over a carcass to eat.</dd><dt>C</dt><dd>Hide. Works best in ferns taller than you.</dd><dt>E</dt><dd>Smell. Blue leads to your goal or food, orange to danger.</dd><dt>R</dt><dd>Rest and heal. When the year’s goal is done, it skips to next year.</dd><dt>Space</dt><dd>Call. When you’re king, a rumble.</dd><dt>Mouse wheel</dt><dd>Move the camera closer or further away</dd><dt>J, M, Esc</dt><dd>Journal, map, pause</dd><dt>H</dt><dd>Show or hide the list of keys</dd></dl><details style="margin-bottom:20px"><summary>Move your save to another computer</summary><textarea id="code" aria-label="Save code" spellcheck="false">${g.code()}</textarea><div class="row"><button class="btn s" id="ld">Load this code</button><span id="cm" class="sub">Copy the code here, then paste it on the other computer and load it.</span></div></details><button class="btn" id="b">Done</button></div></div>`,
    );
    this.on(
      "#q",
      (e, s) => {
        o.q = s.value;
        g.applyQ();
      },
      "change",
    );
    this.on(
      "#v",
      (e, s) => {
        o.vol = +s.value;
        g.snd.setVol(o.vol);
      },
      "input",
    );
    this.on(
      "#ms",
      (e, s) => {
        o.ms = +s.value;
      },
      "input",
    );
    this.on(
      "#iv",
      (e, s) => {
        o.inv = s.checked;
      },
      "change",
    );
    this.on(
      "#mu",
      (e, s) => {
        o.music = s.checked;
      },
      "change",
    );
    this.on(
      "#mk",
      (e, s) => {
        o.marks = s.checked;
      },
      "change",
    );
    this.on("#b", () => {
      g.store();
      back();
    });
    this.on("#ld", () => {
      try {
        g.load($("code").value);
        g.life = null;
        g.toTitle();
      } catch (e) {
        $("cm").textContent = "That code doesn’t work. Check that you copied all of it.";
      }
    });
  }
  touchTip() {
    if (isTouch()) this.hint("Drag on the left to move, further to run. Drag on the right to look.", 7);
  }
  keys() {
    const s = this.g.player.stage;
    $("t-call").textContent = s == 3 ? "Rumble" : s == 0 ? "Call" : "Growl";
    $("keys").innerHTML = KEYS.map(
      ([k, n]) =>
        `<dt>${k}</dt><dd>${k == "Space" ? (s == 3 ? "Rumble" : s == 0 ? "Call" : "Growl") : n}</dd>`,
    ).join("");
    $("keys").classList.toggle("off", !this.kon);
  }
  /** Shows or hides the list of keys. */
  help(on = !this.kon) {
    this.kon = on;
    this.kt = 1e9;
    this.dirty = true;
    $("keys").classList.toggle("off", !on);
  }
  /** Messages wait for their turn: two at a time on a big screen, one on a small one. New notes share a card. */
  toast(t, s, c = "") {
    const q = (this.tq ??= []),
      k = c == "jn" && q.find((m) => m[2] == "jn");
    if (k) {
      if (!k[1].split(", ").includes(s)) k[1] += ", " + s;
    } else q.push([t, s, c]);
    this.pop();
  }
  pop() {
    const B = $("toasts"),
      q = this.tq,
      n = 1;
    while (q.length && B.children.length < n) {
      const [t, s, c] = q.shift(),
        d = document.createElement("div");
      d.className = "toast " + c;
      d.innerHTML = `<b>${esc(t)}</b><span>${esc(tx(s))}</span>`;
      B.append(d);
      const T = c == "jn" ? 3200 : q.length > 1 ? 3600 : q.length ? 4500 : 6000;
      setTimeout(() => d.classList.add("out"), T);
      setTimeout(() => {
        d.remove();
        this.pop();
      }, T + 450);
    }
  }
  hint(s, t = 3) {
    s = tx(s);
    const h = $("hint");
    if (this.hs != s || !this.hintT) {
      h.textContent = s;
      this.hs = s;
    }
    this.hintT = t;
    h.classList.add("on");
  }
  place(n) {
    const p = $("place");
    p.textContent = n;
    p.classList.add("on");
    clearTimeout(this.pt);
    this.pt = setTimeout(() => p.classList.remove("on"), 2600);
  }
  rest(k) {
    const r = $("restbar");
    r.style.opacity = k > 0 ? 1 : 0;
    r.firstElementChild.style.transform = `scaleX(${k})`;
  }
  update(dt) {
    if (this.hud.hidden) return;
    const g = this.g,
      L = g.life,
      p = g.player;
    if (!L) return;
    if (this.kon && (this.kt -= dt) < 0) this.help(false);
    if (this.hintT > 0) {
      this.hintT -= dt;
      if (this.hintT <= 0) {
        this.hintT = 0;
        $("hint").classList.remove("on");
      }
    }
    this.t -= dt;
    // A bar shows while its value moves, runs short, or the key list is up. Otherwise the view stays clear.
    const seen = (this.seen ??= {}),
      bar = (id, v, low, show, step) => {
        const e = $(id),
          m = (seen[id] ??= { v, t: 0 });
        if (Math.abs(v - m.v) > step) {
          m.v = v;
          m.t = 5;
        } else m.t -= dt;
        e.lastElementChild.firstElementChild.style.transform = `scaleX(${clamp(v, 0, 1)})`;
        e.classList.toggle("low", v < low);
        e.classList.toggle("q", !(this.kon || m.t > 0 || v < show));
      };
    bar("b-hp", p.hp / p.maxhp, 0.35, 0.7, 0.02);
    bar("b-fd", L.food / 100, 0.22, 0.4, 0.04);
    bar("b-st", p.stam, 0.15, 0.6, 0.03);
    const at = g.goalAt(),
      ar = $("arrow");
    ar.style.display = at && !L.done ? "" : "none";
    if (at) {
      const a = Math.atan2(-(at.z - p.z), at.x - p.x);
      ar.style.transform = `rotate(${-wrap(a - p.cy) * 57.3}deg)`;
    }
    if (this.t <= 0 || this.dirty) {
      this.t = 0.5;
      this.dirty = false;
      $("yr").textContent = L.year ? "Year " + L.year : "Your first year";
      $("ssn").innerHTML =
        `<span class="lg">${g.season} · ${p.S.n}, </span>${p.len < 1 ? Math.round(p.len * 100) + " cm" : p.len.toFixed(1) + " m"}, ${p.P.m < 10 ? p.P.m.toFixed(1) + " kg" : p.P.m < 1000 ? Math.round(p.P.m / 5) * 5 + " kg" : (p.P.m / 1000).toFixed(1) + " t"}`;
      const d = at && !L.done ? Math.hypot(at.x - p.x, at.z - p.z) : 0;
      $("goal").className = L.done ? "ok" : "";
      const gk = L.year + "|" + L.done + "|" + L.prog + "|" + (L.t >= 0.4);
      if (gk != this.gk) {
        this.gk = gk;
        this.gT = 14;
      } else this.gT -= 0.5;
      const calm = !this.kon && this.gT <= 0;
      $("ssn").classList.toggle("q", calm);
      $("gtext").textContent = calm
        ? d > 40
          ? d > 950
            ? (d / 1000).toFixed(1) + "\u00a0km"
            : Math.round(d / 10) * 10 + "\u00a0m"
          : ""
        : L.done
        ? L.t >= 0.4
          ? tx("Done. Hold R to rest until next year.")
          : "Done. Eat, explore, and rest from midyear."
        : g.goalText() +
          (d > 40
            ? `, ${d > 950 ? (d / 1000).toFixed(1) + "\u00a0km" : Math.round(d / 10) * 10 + "\u00a0m"}`
            : "");
      if (L.done && g.goal.t == "survive" && !calm) $("gtext").textContent = "The rains are coming.";
      drawRings($("meter"), L.rings, { cur: { ...g.ring(), part: clamp(L.t, 0.08, 1), closed: false } });
      const k = p.crouch > 0.5;
      $("hid").textContent = k
        ? p.hidden
          ? "Hidden"
          : p.cov > 0.25
            ? "Nearly hidden. Find thicker ferns."
            : "Not hidden here"
        : p.v > p.S.trot * 1.1
          ? Math.round(p.v * 3.6) + " km/h"
          : "";
      $("hid").style.color = k && !p.hidden ? "#ffcf8a" : "";
      const hh = g.list.some((c) => !c.dead && (c.st == "hunt" || c.angry)),
        h =
          g.danger > 0.7
            ? hh
              ? "Something is hunting you"
              : "It wants you gone"
            : g.danger > 0.3
              ? "Something is close"
              : "";
      const D = $("danger");
      if (h) D.textContent = h;
      D.style.opacity = h ? 1 : 0;
      const b = g.list.find((c) => (c.boss || c.duel) && !c.dead && c.d < 90 && !c.beaten),
        B = $("boss");
      B.hidden = !b;
      if (b) {
        B.firstElementChild.textContent = b.name;
      }
      this.bb = b;
    }
    if (this.bb)
      $("boss").lastElementChild.firstElementChild.style.transform =
        `scaleX(${clamp(this.bb.hp / this.bb.maxhp, 0, 1)})`;
  }
}
