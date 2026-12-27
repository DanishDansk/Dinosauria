// Start-up, input, quality and the frame loop.
import * as T from "../lib/three.module.min.js";
import { Engine, G } from "./engine.js";
import { Land } from "./land.js";
import { Flora } from "./flora.js";
import { loadModel, MODELS } from "./rig.js";
import { prog } from "./assets.js";
import { Game } from "./game.js";
import { UI } from "./ui.js";
import { Sound } from "./audio.js";
import { FUR } from "./studio.js";
import { clamp, ss, damp } from "./util.js";
const cv = document.getElementById("c"),
  ui = new UI(),
  snd = new Sound();
let E, land, flora, g;
const fail = (m) => {
  ui.el(`<div class="load"><h1>Forty Rings</h1><p>${m}</p></div>`);
};
async function boot() {
  ui.loading(0);
  if (location.protocol == "file:")
    return fail(
      "Browsers won’t run this game straight from a folder. Put it on GitHub Pages, or run a small local server. The README shows how.",
    );
  try {
    E = new Engine(cv);
  } catch (e) {
    return fail(
      "This browser can’t show 3D graphics. Try a recent Chrome, Edge, Firefox or Safari, and check that hardware acceleration is on.",
    );
  }
  prog.t = 79;
  prog.cb = (p) =>
    ui.loading(
      Math.min(0.96, p),
      p < 0.35 ? "Growing a forest" : p < 0.75 ? "Waking the animals" : "Nearly there",
    );
  land = new Land();
  flora = new Flora(land);
  flora.clear = Game.clear;
  // Only what the title scene needs comes first. The valley's other animals follow while the title is up.
  const M = ["king", "hatch", "log", "nest", "bones"];
  try {
    await land.load();
    await Promise.all([
      flora.load(),
      ...M.map((m) => loadModel(m, ["hatch", "orni", "raptor", "anzu", "mammal"].includes(m))),
    ]);
  } catch (e) {
    console.error(e);
    return fail("Some game files didn’t load. Check your connection and refresh the page.");
  }
  prog.cb = null;
  E.scene.add(land.group, land.water, flora.group);
  g = new Game(E, land, flora, snd, ui);
  ui.set(g);
  ui.lock = lock;
  g.dress();
  for (const m of Object.values(MODELS)) {
    E.r.initTexture(m.c);
    E.r.initTexture(m.nm);
  }
  g.applyQ = () => {
    const q = g.save.o.q;
    auto = q == "auto";
    E.scale = 1;
    E.setQuality(auto ? guess() : q);
    slow = 0;
    warm = 0;
  };
  g.applyQ();
  snd.setVol(g.save.o.vol);
  window.__game = Object.assign(g, { T, frame, G });
  g.titleSet();
  await new Promise((r) => setTimeout(r, 30));
  frame(0.016, true);
  ui.show("title");
  if (!window.__hold) requestAnimationFrame(loop);
  g.ready = rest();
}
/** The valley's animals arrive while the title is up. Play waits for the first group; the rarer ones may come later. */
const NEED = [
  ...["teen", "sub", "liz", "frog", "mammal", "turtle", "lepto", "thes", "edmo"],
  ...["trike", "trikej", "orni", "croc", "nano", "anky", "pachy", "raptor", "anzu"],
];
const RARE = ["toro", "denver", "sphae", "pachyj", "trier", "pecti", "eoneo", "avis", "broda"];
const FURRY = ["hatch", "orni", "raptor", "anzu", "mammal"];
async function fetchModel(m) {
  await loadModel(m, FURRY.includes(m) || FUR.includes(m));
  E.r.initTexture(MODELS[m].c);
  E.r.initTexture(MODELS[m].nm);
}
async function rest() {
  g.readyP = 0;
  let n = 0;
  for (let i = 0; i < NEED.length; i += 3) {
    await Promise.all(NEED.slice(i, i + 3).map(fetchModel));
    g.readyP = (n += 3) / NEED.length;
  }
  g.readyP = 1;
  (async () => {
    for (const m of RARE)
      try {
        await fetchModel(m);
        await new Promise((r) => setTimeout(r, 60));
      } catch (e) {
        console.warn(m, e);
        return;
      }
  })();
}
/** A first guess from the name of the graphics card; the loop corrects it. */
function guess() {
  let n = "";
  try {
    const gl = E.r.getContext(),
      x = gl.getExtension("WEBGL_debug_renderer_info");
    n = gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER);
  } catch (e) {}
  if (/swiftshader|llvmpipe|basic render/i.test(n)) return "low";
  if (/RTX|RX ?[5-9]\d{3}|Radeon Pro|Apple M|GTX 1[06-9]|Arc\b/i.test(n)) return "high";
  return Math.min(screen.width, screen.height) < 500 || /Intel|UHD|Iris|Mali|Adreno/i.test(n)
    ? "low"
    : "medium";
}
const FV = new T.Vector3();
let auto = true,
  slow = 0,
  warm = 0,
  last = 0;
function lock() {
  if (document.body.classList.contains("touch")) return;
  try {
    const r = cv.requestPointerLock?.();
    r && r.catch && r.catch(() => {});
  } catch (e) {}
}
const LV = [
  { fr: 12, fl: 30, nr: 36, sh: 7, min: 16 },
  { fr: 17, fl: 48, nr: 44, sh: 13, min: 32 },
  { fr: 21, fl: 64, nr: 54, sh: 22, min: 32 },
  { fr: 24, fl: 78, nr: 62, sh: 30, min: 32 },
];
function frame(dt, force) {
  if (E.lost) return;
  g.update(dt);
  if (g.mode == "lab" && g.lab.flat) {
    const R = g.lab.S?.st;
    if (R?.live) {
      E.room(true);
      E.render(R);
      R.drawn = true;
    }
    ui.update(dt);
    snd.update(dt, {
      storm: 0,
      rain: 0,
      night: 0,
      open: 0.5,
      water: 0,
      danger: false,
      music: g.save.o.music,
      title: true,
      quiet: true,
    });
    return;
  }
  if (g.mode == "self") {
    const s = g.self;
    ui.update(dt);
    snd.update(dt, {
      storm: E.storm * 0.7,
      rain: ss(0.45, 0.8, E.storm),
      night: 0,
      open: 0.6,
      water: 0,
      danger: false,
      music: g.save.o.music,
      title: true,
      quiet: !!s?.lab,
    });
    if (!s || s.st == "load") {
      E.r.setRenderTarget(null);
      E.r.setClearColor("#0b0f0c", 1);
      E.r.clear();
      return;
    }
    if (s.lab) {
      E.room(true);
      E.render(s.lab);
    } else {
      E.room(false);
      E.mist = 0.14;
      E.time(dt);
      E.shR = s.shR;
      E.shadow(FV.set(s.tx, 0, s.tz), s.shR);
      E.render();
    }
    return;
  }
  E.room(false);
  if (g.mode != "pause" || force) {
    E.mist = damp(
      E.mist ?? 1,
      g.mode == "lab" ? 0.3 : 0.52 + 0.48 * land.K(0, E.cam.position.x, E.cam.position.z),
      force ? 99 : 0.6,
      dt,
    );
    E.time(g.mode == "pause" ? 0 : dt);
  }
  if (g.lab.force) {
    g.lab.force = false;
    force = true;
  }
  const s =
      g.mode == "lab"
        ? { fr: 19, fl: 60, nr: 48, min: 16, sh: g.lab.sh || 16 }
        : g.mode == "title"
          ? { ...LV[3], sh: 17 }
          : g.mode == "hatch"
            ? { ...LV[0], sh: 2.4 }
            : g.mode == "end"
              ? { ...LV[1], sh: 13 }
              : LV[g.player.stage],
    o = E.o,
    c = E.cam.position;
  const f = G.uFocus.value;
  let n = 0;
  do {
    var rd = land.update(c, s.min, force ? 80 : 2);
  } while (force && !rd && n++ < 30);
  flora.update(
    c,
    { near: o.near, fern: o.fern, nr: s.nr * o.near, fr: s.fr, fl: s.fl * (0.6 + 0.4 * o.fern) },
    !!force,
  );
  const p = g.player;
  E.shR = s.sh;
  E.shadow(FV.set(f.x, f.y, f.z), s.sh);
  E.render();
  ui.update(dt);
  const a = land.areaAt(c.x, c.z);
  snd.update(dt, {
    storm: E.storm,
    rain: ss(0.35, 0.8, E.storm),
    night: g.night || 0,
    open: 1 - land.K(0, c.x, c.z),
    water: wat(c),
    danger: g.danger > 0.6,
    music: g.save.o.music,
    title: g.mode != "play",
  });
}
let wa = 0,
  wt = 0;
function wat(c) {
  if ((wt -= 1) < 0) {
    wt = 20;
    let m = 0;
    for (let i = 0; i < 8; i++)
      for (const r of [10, 28, 55])
        if (land.H(c.x + Math.cos(i * 0.785) * r, c.z + Math.sin(i * 0.785) * r) < 0)
          m = Math.max(m, 1 - r / 70);
    wa = m;
  }
  return wa;
}
function loop(t) {
  requestAnimationFrame(loop);
  const raw = (t - last) / 1000;
  last = t;
  if (document.hidden) return;
  const dt = clamp(raw, 0.001, 0.05);
  if (g.mode == "play" && (edge[0] || edge[1]) && document.hasFocus())
    turn(edge[0] * 900 * dt, edge[1] * 400 * dt);
  frame(dt);
  if (auto && raw < 0.5 && (g.mode == "play" || g.mode == "title" || g.mode == "lab" || g.mode == "self")) {
    warm += raw;
    if (warm > 3) {
      slow = damp(slow || raw, raw, 0.8, raw);
      if (warm > 6 && slow > 1 / 38) {
        warm = 1;
        slow = 0;
        if (E.q == "high") E.setQuality("medium");
        else if (E.q == "medium") E.setQuality("low");
        else if (E.scale > 0.62) {
          E.scale -= 0.16;
          E.resize();
        }
      }
    }
  }
}
// ---- input
addEventListener("resize", () => E && E.resize());
addEventListener("keydown", (e) => {
  if (!g) return;
  if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
  const k = e.code,
    m = g.mode;
  if (m == "play") {
    if (
      ["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Tab"].includes(k) ||
      (e.ctrlKey && /Key[SDWACR]/.test(k))
    )
      e.preventDefault();
    g.player.keys[k] = true;
    if (e.repeat) return;
    if (k == "KeyE") g.smell();
    if (k == "Space") g.rumble();
    if (k == "KeyJ" || k == "Tab") ui.journal("notes");
    if (k == "KeyM") ui.journal("map");
    if (k == "KeyH") ui.help();
    if (k == "Escape" || k == "KeyP") ui.pause();
  } else if (m == "hatch") {
    if (e.repeat) return;
    if (k == "Escape") g.hat?.end();
    else if (!e.ctrlKey && !e.metaKey && !e.altKey && k != "Tab") {
      e.preventDefault();
      g.hat?.poke();
    }
  } else if (m == "self") {
    if (!e.repeat) g.self?.key(k);
  } else if (m == "lab") {
    if (k == "Escape") {
      e.preventDefault();
      g.lab.esc();
    } else if (k == "ArrowRight" || k == "ArrowLeft") {
      if (g.lab.L && document.getElementById("les") && !document.getElementById("sheet")) {
        e.preventDefault();
        g.lab.move(k == "ArrowRight" ? 1 : -1);
      }
    }
  } else if (
    m == "pause" &&
    !e.repeat &&
    (k == "Escape" || (ui.scr == "journal" && (k == "KeyJ" || k == "KeyM" || k == "Tab")) || k == "KeyP")
  ) {
    e.preventDefault();
    ui.resume();
  }
});
addEventListener("keyup", (e) => {
  if (g) delete g.player.keys[e.code];
});
addEventListener("blur", () => {
  if (g) {
    g.player.keys = {};
    g.mouse = false;
  }
});
let edge = [0, 0];
const turn = (x, y) => {
  const o = g.save.o,
    p = g.player,
    k = 0.0023 * o.ms;
  p.cy = (p.cy - x * k) % (Math.PI * 2);
  p.cp = clamp(p.cp + y * k * (o.inv ? -1 : 1), -0.42, 1.15);
  p.idleLook = 0;
};
addEventListener("mousemove", (e) => {
  if (!g || g.mode != "play") return;
  const w = innerWidth,
    h = innerHeight,
    z = 0.045;
  edge = document.pointerLockElement
    ? [0, 0]
    : [
        e.clientX < w * z ? -1 : e.clientX > w * (1 - z) ? 1 : 0,
        e.clientY < h * z ? -1 : e.clientY > h * (1 - z) ? 1 : 0,
      ];
  turn(clamp(e.movementX, -180, 180), clamp(e.movementY, -180, 180));
});
cv.addEventListener("mousedown", (e) => {
  if (!g || g.mode != "play") return;
  snd.start();
  if (e.button == 0) {
    if (!document.pointerLockElement) lock();
    g.mouse = true;
  }
});
addEventListener("mouseup", () => {
  if (g) g.mouse = false;
});
cv.addEventListener("contextmenu", (e) => e.preventDefault());
addEventListener(
  "wheel",
  (e) => {
    if (g && g.mode == "play")
      g.player.zoom = clamp(g.player.zoom * (1 + Math.sign(e.deltaY) * 0.08), 0.6, 1.7);
  },
  { passive: true },
);
// ---- touch
const B = document.body.classList,
  setTouch = (on) => {
    if (B.contains("touch") != on) {
      B.toggle("touch", on);
      if (g) {
        g.player.keys = {};
        g.player.stick = null;
        g.mouse = false;
      }
    }
  };
if (matchMedia("(pointer:coarse)").matches) setTouch(true);
addEventListener("pointerdown", (e) => setTouch(e.pointerType == "touch"), true);
addEventListener("keydown", () => setTouch(false), true);
const sk = document.getElementById("stick"),
  nub = sk.firstElementChild;
let mv = null,
  lk = null;
const drop = () => {
  mv = null;
  if (g) g.player.stick = null;
  sk.className = "";
  sk.style.left = sk.style.top = "";
  nub.style.transform = "";
};
cv.addEventListener(
  "touchstart",
  (e) => {
    e.preventDefault();
    if (!g || g.mode != "play") return;
    snd.start();
    for (const t of e.changedTouches) {
      if (t.clientX < innerWidth * 0.45 && !mv) {
        mv = { id: t.identifier, x: t.clientX, y: t.clientY };
        sk.className = "live";
        sk.style.left = t.clientX + "px";
        sk.style.top = t.clientY + "px";
        g.player.stick = { x: 0, y: 0, m: 0 };
      } else if (!lk) lk = { id: t.identifier, x: t.clientX, y: t.clientY };
    }
  },
  { passive: false },
);
cv.addEventListener(
  "touchmove",
  (e) => {
    e.preventDefault();
    if (!g || g.mode != "play") return;
    for (const t of e.changedTouches) {
      if (mv && t.identifier == mv.id) {
        const x = t.clientX - mv.x,
          y = t.clientY - mv.y,
          d = Math.hypot(x, y),
          R = 62,
          k = d > R ? R / d : 1,
          m = Math.min(1, d / R);
        g.player.stick = { x: x / (d || 1), y: y / (d || 1), m };
        nub.style.transform = `translate(${x * k}px,${y * k}px)`;
        sk.className = m > 0.97 ? "live run" : "live";
      } else if (lk && t.identifier == lk.id) {
        turn((t.clientX - lk.x) * 2.3, (t.clientY - lk.y) * 1.9);
        lk.x = t.clientX;
        lk.y = t.clientY;
      }
    }
  },
  { passive: false },
);
const lift = (e) => {
  for (const t of e.changedTouches) {
    if (mv && t.identifier == mv.id) drop();
    if (lk && t.identifier == lk.id) lk = null;
  }
};
for (const n of ["touchend", "touchcancel"]) cv.addEventListener(n, lift);
const hold = (id, on, off) => {
  const b = document.getElementById(id);
  b.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    if (!g || g.mode != "play") return;
    try {
      b.setPointerCapture(e.pointerId);
    } catch (q) {}
    b.classList.add("on");
    snd.start();
    on();
  });
  for (const n of ["pointerup", "pointercancel", "lostpointercapture"])
    b.addEventListener(n, () => {
      b.classList.remove("on");
      off && g && off();
    });
  b.addEventListener("contextmenu", (e) => e.preventDefault());
};
hold(
  "t-bite",
  () => (g.mouse = true),
  () => (g.mouse = false),
);
hold(
  "t-rest",
  () => (g.player.keys.KeyR = true),
  () => delete g.player.keys.KeyR,
);
hold("t-smell", () => g.smell());
hold("t-call", () => g.rumble());
hold("t-hide", () => {
  const k = g.player.keys;
  k.KeyC ? delete k.KeyC : (k.KeyC = true);
});
document.getElementById("t-pause").addEventListener("click", () => ui.pause());
document.getElementById("t-map").addEventListener("click", () => ui.journal("map"));
let hid = false;
setInterval(() => {
  if (!g) return;
  const h = !!g.player.keys.KeyC;
  if (h != hid) {
    hid = h;
    document.getElementById("t-hide").setAttribute("aria-pressed", h);
  }
  if (g.mode != "play") {
    if (mv) drop();
    lk = null;
    if (g.player.keys.KeyR) delete g.player.keys.KeyR;
  }
}, 120);
let was = false;
document.addEventListener("pointerlockchange", () => {
  const on = !!document.pointerLockElement;
  if (was && !on && g && g.mode == "play") ui.pause();
  was = on;
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden && g && g.life && g.mode == "play") ui.pause();
});
cv.addEventListener("webglcontextlost", (e) => {
  e.preventDefault();
  E.lost = true;
  fail("The graphics card stopped answering. Refresh the page. Your life is saved.");
});
boot();
