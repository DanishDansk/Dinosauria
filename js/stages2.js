// The moving parts of the lessons, part two: air, sky, plants, food web, the animal, rings, tracks, cards, the last day, the quiz.
import { G } from "./engine.js";
import { STAGES } from "./data.js";
import { rexTop, rexWalk } from "./physics.js";
import { FIG, run, thumb } from "./figures.js";
import { MYTHS, SRC } from "./library.js";
import { CARDS } from "./lessons.js";
import { ANIMALS } from "./animals.js";
import { clamp, lerp, damp, ss, noise, esc } from "./util.js";
import { Flat, seg, slide, note, inl, card, pic, ok, walker } from "./stages1.js";
export const cite = (a) =>
  a && a.length
    ? `<p class="src">${a
        .map((k) =>
          SRC[k] ? `<a href="${SRC[k][1]}" target="_blank" rel="noopener">${esc(SRC[k][0])}</a>` : "",
        )
        .filter(Boolean)
        .join(". ")}.</p>`
    : "";
const div = (p, c, h = "") => {
  const d = document.createElement("div");
  d.className = c;
  d.innerHTML = h;
  p.append(d);
  return d;
};
/** A plain picture from figures.js, large. */
export class FigS {
  constructor(C, el, cx) {
    this.C = C;
    C.flat = true;
    this.d = div(el, "figs");
  }
  set(p) {
    this.d.innerHTML = "<div>" + FIG[p.f]() + "</div>";
    run(this.d, this.C);
    this.d.scrollTop = 0;
  }
  tick() {}
  off() {
    this.C.flat = false;
    this.d.remove();
  }
}
/* ------------------------------------------------------------------ air */
const ANS = [
  [12, "Amber"],
  [21, "Today"],
  [27, "Charcoal"],
];
export class AirS {
  constructor(C, el, cx) {
    this.C = C;
    this.cx = cx;
    C.flat = false;
    C.world(-2262, 590, 8.2, 0.7, { d: 11, up: 2.4 });
    this.o = this.to = 21;
    this.d = div(
      el,
      "airs",
      `<div class="aph"><b></b><span>oxygen in the air</span></div><div class="ahr"><svg viewBox="0 0 48 44" aria-hidden="true"><path d="M24 41C6 28 3 20 3 13.5 3 7 8 3 13.5 3 18 3 22 5.5 24 10c2-4.500 6-7 10.500-7C40 3 45 7 45 13.500 45 20 42 28 24 41Z"/></svg><span>You</span></div><div class="afl"><svg viewBox="0 0 40 52" aria-hidden="true"><path class="o" d="M20 2c3 9 15 15 15 30a15 15 0 0 1-30 0c0-7 4-10 6-15 1 4 3 6 5 7 1-8 0-15 4-22Z"/><path class="i" d="M20 24c2 5 8 8 8 15a8 8 0 0 1-16 0c0-5 3-7 4-10 1 2 2 3 3 4 1-4 0-6 1-9Z"/></svg><span>Fire</span></div>`,
    );
    this.b = this.d.querySelector(".aph b");
    this.hs = this.d.querySelector(".ahr svg");
    this.fs = this.d.querySelector(".afl svg");
    this.ph = 0;
    this.sl = slide(
      cx,
      { min: 10, max: 32, val: 21, label: "Oxygen in the air, percent", lo: "10%", hi: "32%" },
      (v) => {
        this.to = v;
        this.q = 1;
        this.say();
      },
    );
    seg(
      cx,
      ANS.map(([v, n]) => [v, `${n}: ${v}%`]),
      (k) => {
        this.to = +k;
        this.sl.set(k);
        this.say();
      },
      null,
      "seg",
    );
    this.tx = note(cx, "");
  }
  set(p) {
    this.to = p.o;
    this.sl.set(p.o);
    this.say();
  }
  say() {
    const o = this.to,
      up = 44330 * (1 - (o / 21) ** 0.19),
      m = Math.abs(Math.round(up / 100) * 100).toLocaleString("en"),
      you =
        o < 11.5
          ? `Like standing ${m} m up, higher than almost any town on Earth. Coming straight from sea level could kill you.`
          : o < 14.5
            ? `Like standing ${m} m up. A few steps leave you gasping, and you’d feel ill for days.`
            : o < 18
              ? `Like standing ${m} m up. Fine if you sit, short of breath if you run.`
              : o < 20
                ? `Like standing ${m} m up. You’d hardly notice.`
                : o < 22.5
                  ? "What you’re breathing right now."
                  : o < 28
                    ? "You could run a little longer. Mostly you’d notice nothing."
                    : "More than your body can use.",
      fire =
        o < 15
          ? "Fires go out on their own."
          : o < 18
            ? "Only very dry wood burns."
            : o < 23
              ? "Fire behaves the way you know it."
              : o < 28
                ? "Fires start easily and burn hotter."
                : "Even damp wood burns. Lightning is a nightmare.";
    this.sl.say(`<b>${o}%</b>`);
    this.tx.innerHTML = `<b>You:</b> ${you} <b>Fire:</b> ${fire}`;
  }
  tick(dt) {
    this.o = damp(this.o, this.to, 5, dt);
    this.b.textContent = Math.round(this.o) + "%";
    const lo = ss(17, 11, this.o);
    this.ph += dt * lerp(1.15, 2.7, lo);
    const k = Math.max(0, Math.sin(this.ph * Math.PI * 2)) ** 3;
    this.hs.style.transform = `scale(${1 + 0.2 * k * (1 + lo * 0.6)})`;
    const f = clamp((this.o - 14.5) / 15, 0.02, 1.2);
    this.fs.style.transform = `scale(${(0.25 + f) * (1 + 0.06 * Math.sin(this.ph * 9))},${(0.25 + f * 1.15) * (1 + 0.08 * Math.sin(this.ph * 13))})`;
    this.fs.style.opacity = this.o < 15 ? 0.35 : 1;
    this.C.gloom = lo * (0.75 + 0.45 * k);
  }
  off() {
    this.C.gloom = 0;
    this.d.remove();
  }
}
/* ------------------------------------------------------------------ sky, rain, day length */
export class SkyS {
  constructor(C, el, cx) {
    this.C = C;
    this.cx = cx;
    C.flat = false;
    this.el = el;
  }
  set(p) {
    this.p = p;
    this.cx.innerHTML = "";
    const C = this.C;
    this.lb?.remove();
    this.lb = null;
    C.g.E.stormT = p.storm ? 0.95 : 0;
    if (p.find) {
      const t = C.plant(p.find, 2246, -146);
      t ? C.fly(t) : C.world(2246, -146, p.h, 1.2, { d: 12, up: 2.6 });
      C.a = 1.0;
      C.hour(p.h);
    } else
      C.world(
        ...(p.storm
          ? [1280, 890, p.h, -0.8, { d: 14, up: 3 }]
          : p.day
            ? [-600, 1250, p.h, 2.98, { d: 14, up: 4, p: 0.0 }]
            : [-600, 1250, p.h, 0.7, { d: 14, up: 7, p: -0.24 }]),
      );
    if (p.storm)
      C.cast([
        ["edmo", 11, 9, 27, PI * 0.9, "look"],
        ["edmo", 10, 15, 35, PI * 0.85, "look"],
        ["edmo", 4.2, 7.5, 31, PI * 0.95],
        ["trike", 8, 18, 20, PI * 1.12],
        ["croc", 3.2, 4.6, 9, PI * 0.86, "still"],
      ]);
    if (p.day)
      C.cast(
        [
          ["edmo", 11, 8, 26, PI * 0.9],
          ["edmo", 10, 15, 33, PI * 1.1],
          ["edmo", 4.2, 5, 30, PI * 0.8],
          ["trike", 8, -10, 18, PI * 0.15],
        ],
        true,
      );
    if (p.day) {
      this.lb = div(this.el, "big3", "<b></b><span></span>");
      this.sl = slide(
        this.cx,
        {
          min: 0,
          max: 23.5,
          step: 0.05,
          val: p.h,
          label: "Time of day",
          lo: "midnight",
          hi: "midnight again, half an hour early",
        },
        (v) => {
          this.play = 0;
          this.put(v);
        },
      );
      this.play = 1;
      this.v = p.h;
      this.put(p.h);
    } else if (p.h > 20) {
      note(
        this.cx,
        '<span class="dim">The stars in the game are scattered by chance, on purpose. Nobody can draw you the real ones.</span>',
      );
    } else if (p.storm) note(this.cx, '<span class="dim">Give it a few seconds to roll in.</span>');
    else note(this.cx, '<span class="dim">Palms still can’t live where the ground freezes hard.</span>');
  }
  put(v) {
    this.v = v;
    this.C.hour((v * 24) / 23.5);
    const h = Math.floor(v),
      m = Math.floor((v - h) * 60);
    this.lb.innerHTML = `<b>${h}:${String(m).padStart(2, "0")}</b><span>of 23:30</span>`;
    this.sl.set(v);
  }
  tick(dt) {
    if (this.p.day && this.play) {
      this.v = (this.v + dt * 1.1) % 23.5;
      this.put(this.v);
    }
  }
  off() {
    this.C.g.E.stormT = 0;
    this.lb?.remove();
  }
}
/* ------------------------------------------------------------------ plants */
const PLT = {
  c: [
    "Dawn redwood",
    "The commonest plant at one well-studied site. Scientists knew it only as a fossil until the 1940s, when living ones turned up in a valley in China. You can buy one for your garden.",
  ],
  b: [
    "Broadleaf trees",
    "Laurels, magnolias, planes, katsuras. Most kinds of leaf in these rocks come from trees like these, some as big as a dinner plate.",
  ],
  p1: ["Palms", "No hard frost allowed. If you find a palm leaf, you know the winters were mild."],
  fern: [
    "Ferns",
    "Under the trees, and probably on open ground too. Nobody has found a fossil fern prairie here, so that part of the game is a guess.",
  ],
  cyc: ["Cycads", "They stand in every dinosaur picture. Exactly one kind is known from these rocks."],
  horse: [
    "Horsetails",
    "One single kind, at the water’s edge. Its relatives grow in wet ditches today, and they haven’t changed much.",
  ],
  pads: [
    "Floating plants",
    "Rosettes of leaves drifting on quiet water, like a giant water lettuce. The ones in the game are modelled on a fossil called Cobbania.",
  ],
  fl: [
    "Flowers",
    "Small ones, mostly. They’d taken over the world by now, and brought a crowd of new insects with them.",
  ],
};
export class PlantS {
  constructor(C, el, cx) {
    this.C = C;
    C.flat = false;
    this.sg = seg(
      cx,
      Object.entries(PLT).map(([k, v]) => [k, v[0]]),
      (k) => this.go(k),
      "c",
      "seg pals",
    );
    this.tx = note(cx, "");
  }
  set(p) {
    this.go(p.k);
    this.sg.pick(p.k);
  }
  go(k) {
    const C = this.C,
      at = {
        c: [-300, 1330],
        b: [-300, 1330],
        p1: [2246, -146],
        fern: [-1900, 1040],
        cyc: [-600, 1250],
        horse: [1280, 890],
        pads: [1280, 890],
        fl: [-600, 1250],
      }[k];
    const t = C.plant(k, ...at);
    if (t) C.fly(t);
    else C.world(at[0], at[1], 10, 0.7, { d: 9, up: 2 });
    C.hour(k == "pads" ? 9 : 10.5);
    this.tx.innerHTML = `<b>${PLT[k][0]}.</b> ${inl(PLT[k][1])}`;
  }
  tick() {}
  off() {}
}
/* ------------------------------------------------------------------ food web */
const NODE = {
  rex: ["T. rex", "rex", 0.3, 0],
  nano: ["Nano­tyrannus", "nano", 0.56, 0],
  raptor: ["Achero­raptor", "raptor", 0.8, 0],
  trike: ["Tricera­tops", "trike", 0.1, 1],
  edmo: ["Edmonto­saurus", "edmo", 0.26, 1],
  anky: ["Ankylo­saurus", "anky", 0.42, 1],
  pachy: ["Pachy­cephalo­saurus", "pachy", 0.58, 1],
  thes: ["Thescelo­saurus", "thes", 0.74, 1],
  orni: ["Ornitho­mimids", "orni", 0.9, 1],
  lepto: ["Lepto­ceratops", "lepto", 0.1, 2],
  anzu: ["Anzu", "anzu", 0.26, 2],
  croc: ["Croco­diles", "croc", 0.42, 2],
  turtle: ["Turtles", "turtle", 0.58, 2],
  mammal: ["Didel­phodon", "mammal", 0.74, 2],
  small: ["Lizards, frogs", "small", 0.9, 2],
  plant: ["Leaves, seeds, twigs", "", 0.25, 3],
  bug: ["Insects, snails", "", 0.52, 3],
  fish: ["Fish, clams", "", 0.79, 3],
};
const EAT = {
  rex: ["trike", "edmo", "anky", "pachy", "thes", "orni", "nano", "anzu"],
  nano: ["thes", "orni", "pachy", "lepto", "anzu", "small"],
  raptor: ["lepto", "small", "mammal"],
  trike: ["plant"],
  edmo: ["plant"],
  anky: ["plant"],
  pachy: ["plant"],
  thes: ["plant", "bug"],
  orni: ["plant", "bug"],
  lepto: ["plant"],
  anzu: ["plant", "small", "bug"],
  croc: ["fish", "turtle", "small", "thes"],
  turtle: ["plant", "fish", "bug"],
  mammal: ["small", "bug", "fish", "turtle"],
  small: ["bug", "plant"],
};
const WT = {
  rex: "Took on the two biggest animals here, and we have the healed wounds to prove it. A dead one was fine too.",
  nano: "Quick and slim. It would have gone for things a grown T. rex couldn’t catch.",
  raptor: "Dog-sized. Anything it could pin down with one foot.",
  trike: "Tough, low plants, by the bathtub. Its horns kept even T. rex careful.",
  edmo: "Leaves, twigs, conifer needles. A tail with a T. rex tooth in it says it was hunted, and that it sometimes got away.",
  anky: "Hardly worth the trouble. Armour on top, a club at the back.",
  pachy: "Mostly plants. Its small, sharp teeth would have handled a beetle as well.",
  thes: "Small, tasty, and probably good at hiding. It may have dug burrows.",
  orni: "No teeth. It could outrun nearly everything here, and it had to.",
  lepto: "No horns, no club, no speed. It seems to have lived in burrows, young and adults together.",
  anzu: "A beak for everything: plants, eggs, lizards, whatever turned up.",
  croc: "Waited at the edge of the water for anybody who got thirsty.",
  turtle: "Many kinds, from pond turtles to big land ones. A shell works, unless you meet a crocodile.",
  mammal:
    "As big as an opossum, with one of the strongest bites for its size of any mammal we know. It could crack bones and shells.",
  small: "What a T. rex hatchling eats in its first weeks. Food for almost everybody.",
  plant: "Everything here is made of this, one way or another.",
  bug: "New flowers, new insects. The snack bar of the Cretaceous.",
  fish: "Armoured gar, sturgeon, bowfin, and rays that lived in rivers.",
};
export class WebS {
  constructor(C, el, cx) {
    this.C = C;
    this.cx = cx;
    C.flat = true;
    this.d = div(el, "webs", '<svg aria-hidden="true"></svg>');
    this.sv = this.d.querySelector("svg");
    this.b = {};
    for (const k in NODE) {
      const n = NODE[k],
        b = document.createElement("button");
      b.className = "wn" + (n[1] ? "" : " pl");
      b.style.left = n[2] * 100 + "%";
      b.style.top = [13, 40, 67, 91][n[3]] + "%";
      b.innerHTML = (n[1] ? `<u>${thumb(n[1])}</u>` : "") + `<span>${n[0]}</span>`;
      b.onclick = () => {
        this.pick(k);
        this.C.g.snd.play("ui");
      };
      this.d.append(b);
      this.b[k] = b;
    }
    this.w = 0;
  }
  set(p) {
    this.cx.innerHTML = "";
    this.cb?.remove();
    this.cb = null;
    this.d.hidden = !!p.count;
    if (p.count) {
      const X = (v) => (Math.log(v / 1000) / Math.log(500)) * 100;
      this.cb = div(
        this.d.parentNode,
        "cnt",
        `<div><b class="hn">20,000</b><p>grown T. rex alive at any one time</p><div class="ax"><i style="left:${X(1300)}%;right:${100 - X(328000)}%"></i><b style="left:${X(20000)}%"></b>${[1000, 10000, 100000].map((v) => `<span style="left:${X(v)}%">${v.toLocaleString("en")}</span>`).join("")}</div><p class="dim">The bar is the honest range: 1,300 to 328,000. Each step on this scale is ten times the one before.</p></div>`,
      );
      return;
    }
    this.tx = note(this.cx, "");
    this.pick(p.k);
  }
  pick(k) {
    this.k = k;
    const e = EAT[k] || [],
      by = Object.keys(EAT).filter((q) => EAT[q].includes(k));
    for (const q in this.b) {
      const b = this.b[q];
      b.classList.toggle("sel", q == k);
      b.classList.toggle("eat", e.includes(q));
      b.classList.toggle("by", by.includes(q));
      b.classList.toggle("off", q != k && !e.includes(q) && !by.includes(q));
    }
    this.tx.innerHTML = `<b>${NODE[k][0].replace(/\u00ad/g, "")}.</b> ${WT[k]} <span class="dim">${[e.length ? `<span class="ke">Green</span>: what it ate.` : "", by.length ? `<span class="kb">Red</span>: what ate it.` : ""].join(" ")}</span>`;
    this.w = 0;
  }
  tick() {
    const r = this.d.getBoundingClientRect();
    if (this.w == r.width + r.height * 2e3 || this.d.hidden) return;
    this.w = r.width + r.height * 2e3;
    this.sv.setAttribute("viewBox", `0 0 ${r.width} ${r.height}`);
    const P = (q) => {
      const b = this.b[q].getBoundingClientRect();
      return [b.left - r.left + b.width / 2, b.top - r.top + b.height / 2, b.height / 2];
    };
    let s = "";
    const L = (a, b, c) => {
      const A = P(a),
        B = P(b),
        dn = B[1] > A[1] + 4,
        same = Math.abs(B[1] - A[1]) < 6;
      const y0 = A[1] + (same ? -A[2] : dn ? A[2] : -A[2]),
        y1 = B[1] + (same ? -B[2] : dn ? -B[2] : B[2]),
        m = same ? Math.min(A[1], B[1]) - A[2] - 34 : (y0 + y1) / 2;
      s += `<path class="${c}" d="M${A[0]} ${y0}C${A[0]} ${m} ${B[0]} ${m} ${B[0]} ${y1}"/>`;
    };
    for (const q of EAT[this.k] || []) L(this.k, q, "e");
    for (const q in EAT) if (EAT[q].includes(this.k)) L(this.k, q, "b");
    this.sv.innerHTML = s;
  }
  off() {
    this.C.flat = false;
    this.cb?.remove();
    this.d.remove();
  }
}
/* ------------------------------------------------------------------ the animal itself */
// name, bone, offset in metres on a 12 m animal, text, sources, where the camera looks (see SPOTS in corner.js), side of the label
const SPOT = [
  [
    "Nose",
    "head",
    [1.42, 0.02, 0],
    "The part of the brain for smell is enormous. It could follow a scent the way a bloodhound does, day or night.",
    ["witm", "trex"],
    "n",
    "r",
  ],
  [
    "Eyes",
    "head",
    "eye",
    "They point forward, so both see the same thing, and that lets you judge distance. Hawks do it, and so do you.",
    ["trex"],
    "h",
    "u",
  ],
  [
    "Brain",
    "head",
    [-0.05, 0.4, 0],
    "Long, narrow, and loose in its case. A 2024 study puts it about level with a crocodile of that size. Crocodiles aren’t stupid. They hunt very well.",
    ["casp"],
    "h",
    "l",
  ],
  [
    "Teeth",
    "head",
    [0.95, -0.36, 0.2],
    "Thick spikes, not steak knives. They went straight through bone, and its droppings are full of the pieces. Estimates of the bite run from 8,500 to 57,000 newtons.",
    ["gign"],
    "n",
    "d",
  ],
  [
    "Arms",
    "armR",
    [0.1, -0.42, 0],
    "About a metre long, two claws, strong for their size. For holding prey? For getting up? For nothing? A hundred years of ideas, no answer.",
    ["trex"],
    "a",
    "r",
  ],
  [
    "Body heat",
    "chest",
    [0.5, 0.15, 0.75],
    "In 2026 three teeth gave its temperature: about 36 °C, like you. How it stayed that warm is still argued about.",
    ["flor", "mota"],
    "c",
    "d",
  ],
  [
    "Skin",
    "hips",
    [0.1, 1.0, 0.25],
    "Patches show scales a millimetre across or less. If it had feathers, they were only on the back. The colour is our guess.",
    ["bell"],
    "b",
    "u",
  ],
  [
    "Legs",
    "legloR",
    [0, -0.4, 0],
    "Everything rests on two of them. A 2026 study says it landed toes first, like a running bird.",
    ["boey"],
    "l",
    "r",
  ],
  [
    "Tail",
    "tail2",
    [-0.6, 0.1, 0.3],
    "It balances the head, and it holds the muscle that pulls the leg back with every step. It never dragged on the ground.",
    ["trex"],
    "t",
    "u",
  ],
];
export class BodyS {
  constructor(C, el, cx) {
    this.C = C;
    this.el = el;
    this.cx = cx;
    C.flat = false;
    C.beasts();
    C.man = true;
    this.d = div(el, "spots");
    this.lb = div(el, "big3", "");
  }
  set(p) {
    this.p = p;
    this.cx.innerHTML = "";
    this.d.innerHTML = "";
    this.lb.innerHTML = "";
    this.C.walk = false;
    if (p.grow) {
      this.sl = slide(
        this.cx,
        { min: 0, max: 40, step: 1, val: 0, label: "Age in years", lo: "Hatchling", hi: "40 years" },
        (v) => {
          this.auto = 0;
          this.age(v);
        },
      );
      this.a = 0;
      this.auto = 1;
      this.age(0);
    } else this.C.show(["", "king", 12.2]);
    this.C.focus = "";
    this.C.man = !p.spots;
    if (p.spots) {
      this.C.a = 0.42;
      this.sg = seg(
        this.cx,
        [["x", "Whole animal"], ...SPOT.map((s, i) => [i, s[0]])],
        (k) => this.part(k),
        "x",
        "seg pals",
      );
      this.tx = note(this.cx, '<span class="dim">Drag to turn it, pinch or scroll to get closer.</span>');
      SPOT.forEach((s, i) => {
        const b = document.createElement("button");
        b.className = s[6];
        b.innerHTML = `<i></i><span>${s[0]}</span>`;
        b.onclick = () => {
          this.part(this.sel == i ? "x" : i);
          this.sg.pick(this.sel);
          this.C.g.snd.play("ui");
        };
        this.d.append(b);
      });
      this.part("x");
    }
    if (p.walk) {
      this.C.walk = true;
      seg(
        this.cx,
        [
          ["king", "Full grown"],
          ["teen", "Teenager"],
          ["hatch", "Hatchling"],
        ],
        (k) => {
          const L = { king: 12.2, teen: 5, hatch: 1 }[k];
          this.C.show(["", k, L]);
          this.sp(k, L);
        },
        "king",
      );
      this.tx = note(this.cx, "");
      this.sp("king", 12.2);
    }
  }
  part(k) {
    this.sel = k;
    const s = SPOT[k];
    [...this.d.children].forEach((b, i) => b.classList.toggle("on", i == k));
    this.C.focus = s ? s[5] : "";
    this.C.zoom = 1;
    if (s) this.C.a = { n: 0.95, h: 0.7, a: 0.6, b: 0.35, c: 0.4, l: 0.55, t: 0.25 }[s[5]] ?? 0.42;
    this.tx.innerHTML = s
      ? `<b>${s[0]}.</b> ${inl(s[3])}${cite(s[4])}`
      : '<span class="dim">Drag to turn it, pinch or scroll to get closer.</span>';
  }
  sp(k, L) {
    this.tx.innerHTML = `<b>Top speed in this game: ${Math.round(rexTop(L) * 3.6)} km/h.</b> ${k == "king" ? "Slower than you’d think. It never needed to sprint after lunch." : k == "teen" ? "The quickest age of all. Long legs, light body." : "Fast for its size, which is the size of a cat."}`;
  }
  age(v) {
    this.a = v;
    this.sl.set(v);
    const i = STAGES.findIndex((s) => v >= s.y0 && v <= s.y1),
      s = STAGES[i],
      L = v >= 40 ? 12.3 : s.l0 + ((s.l1 - s.l0) * (v - s.y0)) / (s.y1 - s.y0 + 1);
    this.C.size(s.m, L);
    const kg = this.C.kgOf("king", L);
    this.lb.innerHTML = `<b>${v ? v + (v == 1 ? " year" : " years") : "Just hatched"}</b><span>${L < 1 ? Math.round(L * 100) + " cm" : L.toFixed(1) + " m"}, ${kg < 10 ? kg.toFixed(1) + " kg" : kg < 1000 ? Math.round(kg / 10) * 10 + " kg" : (kg / 1000).toFixed(1) + " tonnes"}</span>`;
    this.sl.say(
      v < 1
        ? "A house cat with a big head."
        : v < 6
          ? "Fluffy, we think. Lizards, insects, scraps."
          : v < 18
            ? "All legs. Hunts small, quick animals."
            : v < 35
              ? "The bite gets serious. Bone breaks now."
              : "Full size. Big, slow prey, and nobody argues.",
    );
  }
  tick(dt) {
    if (this.p.grow && this.auto) {
      this.w = (this.w || 0) + dt;
      if (this.w > 0.55) {
        this.w = 0;
        if (this.a < 40) this.age(this.a + 1);
        else this.auto = 0;
      }
    }
    if (this.p.spots)
      SPOT.forEach((s, i) => {
        const b = this.d.children[i],
          q = this.C.anchor(s[1], s[2]);
        b.style.transform = `translate(${q[0].toFixed(1)}px,${q[1].toFixed(1)}px)`;
        const vis = q[2] && (this.sel == "x" || this.sel == i);
        b.style.opacity = vis ? 1 : 0;
        b.style.pointerEvents = vis ? "" : "none";
      });
  }
  off() {
    this.C.walk = false;
    this.C.focus = "";
    this.C.man = true;
    this.d.remove();
    this.lb.remove();
    this.C.show(null);
  }
}
/* ------------------------------------------------------------------ rings and tracks */
const RR = [0.97, 0.945, 0.915, 0.875, 0.825, 0.765, 0.695, 0.615, 0.53];
export class RingS extends Flat {
  set() {
    this.on = [];
    this.info = note(this.cx, "Start at the edge and work inwards. <b>0 rings</b>");
  }
  tap(x, y) {
    const R = this.R,
      d = Math.hypot(x - this.w / 2, (y - this.cy) / 0.86) / R;
    if (d < 0.44) {
      this.info.innerHTML = "That’s the hollow middle. Nothing to count in there, and that’s the problem.";
      return;
    }
    let b = -1,
      m = 0.05;
    RR.forEach((r, i) => {
      const q = Math.abs(r - d);
      if (q < m && !this.on.includes(i)) {
        m = q;
        b = i;
      }
    });
    if (b < 0) return;
    this.on.push(b);
    this.C.g.snd.play("ui");
    const n = this.on.length;
    this.info.innerHTML =
      n < 9
        ? `<b>${n} ${n == 1 ? "ring" : "rings"}.</b> ${n == 3 ? "See how close together the outer ones are? It was nearly full grown." : n == 6 ? "Wide gaps now. These were the years when it shot up." : "Keep going."}`
        : "<b>Nine rings, so nine years old? No.</b> While the animal grew, the middle of the bone hollowed out and took the first rings with it. You have to estimate those. This one was probably twelve or thirteen.";
    if (n == 9) this.C.g.snd.play("note");
  }
  draw(c, w, h, dt) {
    c.fillStyle = "#141a17";
    c.fillRect(0, 0, w, h);
    const top = h > 430 ? 58 : 8,
      R = (this.R = Math.min(w * 0.46, (h - top - 14) * 0.575));
    this.cy = top + (h - top) / 2;
    c.save();
    c.translate(w / 2, this.cy);
    c.scale(1, 0.86);
    c.beginPath();
    c.arc(0, 0, R, 0, 7);
    c.fillStyle = "#d9c59c";
    c.shadowColor = "rgba(0,0,0,.6)";
    c.shadowBlur = 30;
    c.fill();
    c.shadowBlur = 0;
    if (!this.dt) {
      this.dt = [];
      for (let i = 0; i < 1500; i++) {
        const a = noise(i * 1.7, 3) * 50,
          r = Math.sqrt(0.2 + 0.8 * noise(i * 2.9, 8));
        this.dt.push([Math.cos(a) * r, Math.sin(a) * r, a]);
      }
    }
    c.fillStyle = "rgba(110,78,40,.28)";
    for (const [a, b, q] of this.dt) {
      c.save();
      c.translate(a * R, b * R);
      c.rotate(q);
      c.fillRect(-R * 0.008, -R * 0.0022, R * 0.016, R * 0.0044);
      c.restore();
    }
    RR.forEach((r, i) => {
      const o = this.on.includes(i);
      c.beginPath();
      for (let a = 0; a < 6.25; a += 0.07) {
        const q = r * R * (1 + 0.01 * Math.sin(a * 3 + i) + 0.006 * Math.sin(a * 7 + i * 2));
        c.lineTo(Math.cos(a) * q, Math.sin(a) * q);
      }
      c.closePath();
      c.strokeStyle = o ? "#c4571d" : "rgba(94,64,30,.62)";
      c.lineWidth = o ? 4 : 2.4;
      c.stroke();
    });
    const g = c.createRadialGradient(0, 0, R * 0.1, 0, 0, R * 0.46);
    g.addColorStop(0, "#0e0c0a");
    g.addColorStop(0.86, "#1d1711");
    g.addColorStop(1, "#5a4428");
    c.fillStyle = g;
    c.beginPath();
    c.arc(0, 0, R * 0.44, 0, 7);
    c.fill();
    if (this.on.length == 9) {
      c.setLineDash([7, 8]);
      c.strokeStyle = "rgba(230,200,150,.55)";
      c.lineWidth = 2;
      for (const r of [0.36, 0.25, 0.14]) {
        c.beginPath();
        c.arc(0, 0, R * r, 0, 7);
        c.stroke();
      }
      c.setLineDash([]);
    }
    c.restore();
    if (this.on.length == 9) this.text("lost years", w / 2, this.cy, { s: 15, c: "#e8d3a8", o: 0 });
    [...this.on].forEach((i, n) => {
      const a = -0.55 - n * 0.13,
        x = w / 2 + Math.cos(a) * RR[i] * R,
        y = this.cy + Math.sin(a) * RR[i] * R * 0.86;
      c.beginPath();
      c.arc(x, y, 11, 0, 7);
      c.fillStyle = "#c4571d";
      c.fill();
      this.text(n + 1, x, y + 1, { o: 0, s: 13 });
    });
  }
}
const TRK = { rex: ["T. rex", 0.8, 2.4, 8.5, 3.7], orni: ["Ornithomimid", 0.28, 1, 6.2, 1.9] };
export class TrackS extends Flat {
  set() {
    this.cx.innerHTML = "";
    this.k = "rex";
    seg(
      this.cx,
      Object.entries(TRK).map(([k, v]) => [k, v[0]]),
      (k) => {
        this.k = k;
        this.mk();
      },
      "rex",
    );
    this.hold = document.createElement("div");
    this.cx.append(this.hold);
    this.mk();
  }
  mk() {
    const T = TRK[this.k];
    this.hold.innerHTML = "";
    this.sl = slide(
      this.hold,
      {
        min: T[2],
        max: T[3],
        step: 0.05,
        val: T[4],
        label: "Distance between two prints of the same foot",
        lo: "short steps",
        hi: "long steps",
      },
      (v) => {
        this.S = v;
        this.say();
      },
    );
    this.tx = note(this.hold, "");
    this.S = T[4];
    this.sh = this.S;
    this.say();
  }
  v() {
    const f = TRK[this.k][1],
      h = 4 * f;
    return 0.25 * Math.sqrt(9.81) * this.S ** 1.67 * h ** -1.17;
  }
  say() {
    const f = TRK[this.k][1],
      h = 4 * f,
      v = this.v(),
      r = this.S / h;
    this.sl.say(
      `<b>${(v * 3.6).toFixed(0)} km/h.</b> ${r < 2 ? "Walking." : r < 2.9 ? "Trotting, one foot barely leaving the ground." : "Running."}`,
    );
    this.tx.innerHTML = `<span class="dim">The print is ${Math.round(f * 100)} cm long. A leg is about four times that, so ${h.toFixed(1)} m to the hip. One full stride is ${this.S.toFixed(1)} m. That’s all you need.</span>`;
  }
  foot(c, x, y, s, m, pass) {
    if (!pass) {
      this.foot(c, x - s * 0.035, y - s * 0.045, s * 1.05, m, "rgba(236,220,186,.42)");
      this.foot(c, x, y, s * 1.03, m, "rgba(64,46,28,.55)");
      this.foot(c, x + s * 0.012, y + s * 0.018, s * 0.93, m, "rgba(34,24,15,.72)");
      return;
    }
    c.save();
    c.translate(x, y);
    c.scale(s, s * m);
    c.fillStyle = pass;
    c.globalCompositeOperation = "source-over";
    for (const [a, l] of [
      [-0.52, 0.62],
      [0, 0.8],
      [0.52, 0.62],
    ]) {
      c.save();
      c.rotate(a);
      c.beginPath();
      c.ellipse(l * 0.52, 0, l * 0.5, 0.1, 0, 0, 7);
      c.fill();
      c.beginPath();
      c.moveTo(l * 0.92, -0.07);
      c.lineTo(l * 1.18, 0);
      c.lineTo(l * 0.92, 0.07);
      c.fill();
      c.restore();
    }
    c.beginPath();
    c.ellipse(0.02, 0, 0.2, 0.17, 0, 0, 7);
    c.fill();
    c.restore();
  }
  draw(c, w, h, dt) {
    this.sh = damp(this.sh, this.S, 10, dt);
    const f = TRK[this.k][1],
      k = Math.max(w / (this.k == "rex" ? 11.5 : 6), h / (this.k == "rex" ? 7 : 3.6));
    if (!this.gp) {
      const q = document.createElement("canvas");
      q.width = q.height = 300;
      const x = q.getContext("2d");
      x.fillStyle = "#a08a68";
      x.fillRect(0, 0, 300, 300);
      for (let i = 0; i < 4200; i++) {
        const n = noise(i * 3.1, 7);
        x.fillStyle = n > 0.5 ? "rgba(214,196,160,.35)" : "rgba(70,54,34,.28)";
        x.fillRect(noise(i * 1.3, 2) * 420 - 60, noise(i * 2.7, 5) * 420 - 60, 2 + n * 2, 2);
      }
      this.gp = c.createPattern(q, "repeat");
    }
    c.fillStyle = this.gp;
    c.fillRect(0, 0, w, h);
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, "rgba(20,16,10,.45)");
    g.addColorStop(0.4, "rgba(20,16,10,0)");
    g.addColorStop(1, "rgba(20,16,10,.35)");
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    const st = (this.sh / 2) * k,
      y = h * 0.54,
      gap = f * k * 0.55,
      off = (this.t * this.v() * k * 0.35) % (st * 2);
    for (let i = -2; i < w / st + 3; i++) {
      const x = w - (-off + i * st) - st;
      const L = ((i % 2) + 2) % 2;
      this.foot(c, x, y + (L ? gap : -gap), f * k, 1);
    }
    const x0 = w * 0.5 - st,
      x1 = w * 0.5 + st,
      Y = y + gap + f * k * 0.62 + 18;
    c.strokeStyle = "#ffd894";
    c.lineWidth = 2.5;
    c.beginPath();
    c.moveTo(x0, Y);
    c.lineTo(x1, Y);
    c.moveTo(x0, Y - 7);
    c.lineTo(x0, Y + 7);
    c.moveTo(x1, Y - 7);
    c.lineTo(x1, Y + 7);
    c.stroke();
    this.text(`one stride, ${this.S.toFixed(1)} m`, w / 2, Y + 18, { s: 15, c: "#ffd894" });
  }
}
/* ------------------------------------------------------------------ a hundred metres */
const RUN = [
  ["You, jogging", 10, "j"],
  ["T. rex, slow answer", 18, "x"],
  ["An elephant", 25, "e"],
  ["T. rex, fast answer", 40, "x"],
  ["Fastest human, for a moment", 44, "s"],
];
export class RaceS extends Flat {
  set() {
    this.cx.innerHTML = "";
    pic("king.webp");
    this.T = -1;
    const b = (this.b = document.createElement("button"));
    b.className = "btn";
    b.textContent = "Go";
    b.onclick = () => {
      this.T = 0;
      b.textContent = "Again";
      this.C.g.snd.start();
      this.C.g.snd.play("call", 8);
    };
    this.cx.append(b);
    note(
      this.cx,
      '<span class="dim">A hundred metres, three times faster than real life. T. rex has two lanes because nobody knows its top speed. Numbers for people and elephants are rounded.</span>',
    );
  }
  draw(c, w, h, dt) {
    if (this.T >= 0) this.T += dt * 3;
    const top = h > 430 ? 70 : 52,
      n = RUN.length,
      lh = (h - top - 26) / n,
      x0 = w * 0.1,
      x1 = w * 0.9,
      px = (x1 - x0) / 100;
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, "#a9c4cc");
    g.addColorStop(0.25, "#cfd8c8");
    g.addColorStop(0.26, "#8f9d62");
    g.addColorStop(1, "#6f7f49");
    c.fillStyle = "#7c8b52";
    c.fillRect(0, 0, w, h);
    RUN.forEach((r, i) => {
      c.fillStyle = i % 2 ? "#76854d" : "#849358";
      c.fillRect(0, top + i * lh, w, lh);
    });
    c.fillStyle = "#141a16";
    c.fillRect(0, 0, w, top);
    for (let m = 0; m <= 100; m += 10) {
      c.fillStyle = m == 100 ? "#fff" : "rgba(255,255,255,.28)";
      c.fillRect(x0 + m * px - (m == 100 ? 2 : 1), top, m == 100 ? 4 : 2, h - top);
      if (m % 20 == 0) this.text(m + " m", x0 + m * px, h - 10, { s: 13 });
    }
    const lx = x0 + Math.max(20, Math.min(lh * 2.25, w * 0.2) * 0.14 + 12);
    RUN.forEach(([nm, v], i) => {
      const y = top + i * lh + lh * 0.5;
      this.text(nm, lx, y - 10, {
        a: "left",
        s: w < 560 ? 15 : 17,
        w: 3,
        sc: "rgba(20,28,14,.5)",
        c: "#fff",
      });
      this.text(`${v} km/h`, lx, y + 10, {
        a: "left",
        s: 14,
        b: 500,
        w: 3,
        sc: "rgba(20,28,14,.5)",
        c: "#f3f4ec",
      });
    });
    RUN.forEach(([nm, v, k], i) => {
      const y = top + (i + 1) * lh - 6,
        ms = v / 3.6,
        d = Math.min(this.T < 0 ? 0 : ms * this.T, 100),
        X = x0 + d * px,
        done = d >= 100,
        t = 100 / ms,
        mv = this.T >= 0 && !done;
      const H = Math.min(lh * 0.62, 58);
      if (k == "x") {
        const K = pic("king.webp"),
          L = Math.min(lh * 2.25, w * 0.2);
        if (ok(K))
          c.drawImage(
            K,
            X - L * 0.86,
            y - L * 0.485 + (mv ? Math.abs(Math.sin(this.T * ms * 1.2)) * -3 : 0),
            L,
            L * 0.5,
          );
      } else if (k == "e") {
        this.eleph(c, X, y, lh * 0.92, mv ? this.T * ms * 0.9 : 0);
      } else
        walker(
          c,
          X - H * 0.1,
          y + (mv ? -Math.abs(Math.sin(this.T * ms * 1.6)) * 3 : 0),
          H,
          1,
          mv ? this.T * ms * 1.6 : 0.5,
        );
      if (done)
        this.text(t.toFixed(1) + " s", Math.min(x1 + 34, w - 30), y - lh * 0.42, { s: 17, c: "#ffd894" });
    });
  }
  eleph(c, x, y, H, ph) {
    const s = Math.sin(ph) * 0.06;
    c.save();
    c.translate(x - H * 0.55, y);
    c.fillStyle = "#6f6b66";
    const leg = (a, o) => {
      c.save();
      c.translate(a * H, -0.42 * H);
      c.rotate(o);
      c.beginPath();
      c.roundRect(-0.055 * H, 0, 0.12 * H, 0.43 * H, 0.03 * H);
      c.fill();
      c.restore();
    };
    c.globalAlpha = 0.8;
    leg(-0.22, s);
    leg(0.24, -s);
    c.globalAlpha = 1;
    leg(-0.3, -s);
    leg(0.32, s);
    c.beginPath();
    c.ellipse(0, -0.62 * H, 0.42 * H, 0.29 * H, 0, 0, 7);
    c.fill();
    c.beginPath();
    c.ellipse(0.44 * H, -0.74 * H, 0.17 * H, 0.18 * H, 0, 0, 7);
    c.fill();
    c.strokeStyle = "#6f6b66";
    c.lineCap = "round";
    c.lineWidth = 0.085 * H;
    c.beginPath();
    c.moveTo(0.56 * H, -0.68 * H);
    c.quadraticCurveTo(0.66 * H, -0.42 * H, 0.6 * H, -0.2 * H);
    c.stroke();
    c.lineWidth = 0.02 * H;
    c.beginPath();
    c.moveTo(-0.41 * H, -0.68 * H);
    c.quadraticCurveTo(-0.5 * H, -0.5 * H, -0.46 * H, -0.34 * H);
    c.stroke();
    c.fillStyle = "#8a857f";
    c.beginPath();
    c.ellipse(0.34 * H, -0.7 * H, 0.13 * H, 0.19 * H, 0.1, 0, 7);
    c.fill();
    c.strokeStyle = "#efe6d0";
    c.lineWidth = 0.028 * H;
    c.beginPath();
    c.moveTo(0.53 * H, -0.6 * H);
    c.quadraticCurveTo(0.6 * H, -0.5 * H, 0.7 * H, -0.54 * H);
    c.stroke();
    c.fillStyle = "#1b1712";
    c.beginPath();
    c.arc(0.5 * H, -0.79 * H, 0.014 * H, 0, 7);
    c.fill();
    c.restore();
    c.lineCap = "butt";
  }
}
/* ------------------------------------------------------------------ cards */
export class CardS {
  constructor(C, el) {
    this.C = C;
    C.flat = true;
    this.d = div(el, "crds");
  }
  set(p) {
    this.d.innerHTML =
      "<div>" +
      CARDS[p.set]
        .map(([q, a, s]) => `<details><summary>${esc(q)}</summary><p>${inl(a)}</p>${cite(s)}</details>`)
        .join("") +
      "</div>";
    this.d.scrollTop = 0;
    for (const q of this.d.querySelectorAll("details"))
      q.addEventListener("toggle", () => {
        if (q.open) for (const o of this.d.querySelectorAll("details")) if (o != q) o.open = false;
      });
  }
  tick() {}
  off() {
    this.C.flat = false;
    this.d.remove();
  }
}
/* ------------------------------------------------------------------ the last day, seen from the ground */
const PI = Math.PI,
  HERD = (m, o = 0) => [
    ["trike", 8, -7, 11, PI * (0.2 + o * 0.7), m],
    ["edmo", 11, 8, 24, PI * (0.9 + o * 0.1), m],
    ["edmo", 10, 15, 33, PI * (1.05 - o * 0.1), m],
    ["edmo", 4.2, 5.5, 29, PI * (0.8 + o * 0.2), m],
    ["orni", 3.6, -15, 26, PI * (0.2 + o * 0.9), m],
    ["orni", 3.7, -18, 29, PI * (0.1 + o), m],
  ];
const END = [
  { at: [-600, 1250, 9, 0.7], h: 9, st: 0, a: HERD("graze") },
  { h: 9.6, st: 0, fl: 1, a: HERD("look"), c: "rgba(255,150,60,.34)" },
  { h: 18.62, st: 0.25, p: "e", a: HERD("flee", 1), c: "rgba(190,50,10,.30)" },
  {
    h: 12,
    st: 1,
    p: "a",
    a: [
      ["edmo", 11, 5, 17, PI * 0.9, "dead"],
      ["king", 12, -7, 27, PI * 0.06, "still"],
    ],
    c: "rgba(12,10,9,.64)",
    gl: 1,
  },
  { h: 12, st: 1, p: "s", a: [["king", 12.2, -1, 13, PI * 0.12, "dead"]], c: "rgba(38,52,66,.60)", gl: 0.8 },
  {
    at: [-600, 1250, 9, 0.7],
    o: { d: 3.6, up: 0.62, p: 0.1 },
    h: 9.5,
    st: 0,
    p: "b",
    a: [
      ["turtle", 0.6, 0.75, 0.1, PI * 0.88, "still"],
      ["mammal", 0.75, -0.65, 0.0, PI * 0.1],
      ["mammal", 0.6, -1.0, 1.4, PI * 0.35],
    ],
  },
];
export class EndS extends Flat {
  constructor(...a) {
    super(...a);
    this.C.flat = false;
    this.c.classList.add("thru");
    this.C.dry = true;
    this.k = 0;
    this.col = [0, 0, 0, 0];
    this.b = [...Array(120)].map(() => [Math.random(), Math.random(), Math.random()]);
    this.c.style.pointerEvents = "none";
  }
  set(p) {
    const e = (this.e = END[p.m]),
      E = this.C.g.E;
    this.T = 0;
    if (!this.at || e.at) {
      this.C.world(...(e.at || END[0].at), e.o || { d: 12, up: 2.6, p: 0.045 });
      this.at = 1;
    }
    this.C.cast(e.a, true);
    this.C.hour(e.h);
    E.stormT = e.st;
    if (p.m > 2) E.storm = Math.max(E.storm, e.st * 0.8);
    if (e.fl) this.C.g.snd.play("thunder");
    if (p.m == 2) this.C.g.snd.play("rumble");
  }
  draw(c, w, h, dt) {
    this.T += dt;
    const e = this.e,
      m = (e.c || "rgba(0,0,0,0)").match(/[\d.]+/g).map(Number);
    this.col = this.col.map((v, i) => damp(v, m[i], 1.6, dt));
    c.clearRect(0, 0, w, h);
    this.C.gloom = damp(this.C.gloom || 0, e.gl || 0, 1, dt);
    const [r, g, b, a] = this.col;
    if (e.fl) {
      const G1 = c.createLinearGradient(0, 0, 0, h);
      G1.addColorStop(0, `rgba(${r},${g},${b},${a * 0.4})`);
      G1.addColorStop(0.52, `rgba(255,236,190,${a * 1.6})`);
      G1.addColorStop(0.75, `rgba(${r},${g},${b},${a * 0.5})`);
      c.fillStyle = G1;
    } else c.fillStyle = `rgba(${r},${g},${b},${a})`;
    c.fillRect(0, 0, w, h);
    if (e.fl) {
      const f = ss(0, 0.15, this.T) * ss(2.6, 0.5, this.T);
      if (f > 0) {
        c.fillStyle = `rgba(255,252,240,${f})`;
        c.fillRect(0, 0, w, h);
      }
    }
    if (e.p) {
      const s = ss(0, 1.5, this.T);
      for (const q of this.b) {
        if (e.p == "e") {
          const y = ((q[1] + this.t * (0.1 + 0.16 * q[2])) % 1.1) * h,
            x = ((q[0] + this.t * 0.03) % 1) * w;
          c.strokeStyle = `rgba(255,${(130 + 100 * q[2]) | 0},60,${s * (0.5 + 0.5 * q[2])})`;
          c.lineWidth = 1.5 + q[2] * 1.8;
          c.beginPath();
          c.moveTo(x, y);
          c.lineTo(x - 6 - 8 * q[2], y - 20 - 34 * q[2]);
          c.stroke();
        } else if (e.p != "b") {
          const snow = e.p == "s",
            y = ((q[1] + this.t * (snow ? 0.05 : 0.035) * (1 + q[2])) % 1.05) * h,
            x = ((q[0] + Math.sin(this.t * 0.5 + q[2] * 9) * 0.03 + this.t * 0.01) % 1) * w;
          c.fillStyle = snow
            ? `rgba(226,234,240,${s * (0.4 + 0.5 * q[2])})`
            : `rgba(150,140,132,${s * (0.3 + 0.4 * q[2])})`;
          c.beginPath();
          c.arc(x, y, (snow ? 1.6 : 1.3) + q[2] * 2, 0, 7);
          c.fill();
        }
      }
    }
  }
  off() {
    this.C.gloom = 0;
    this.C.dry = false;
    this.C.g.E.stormT = 0;
    this.C.g.E.storm = 0;
    super.off();
  }
}
/* ------------------------------------------------------------------ true or false */
const TRUE = [
  [
    "T. rex lived closer in time to you than to Stegosaurus",
    "True",
    "66 million years lie between T. rex and you. Between Stegosaurus and T. rex it’s nearly 80 million.",
    ["icsc", "fowl"],
  ],
  [
    "It took a T. rex 35 years or more to grow up",
    "True",
    "A study of 17 skeletons in 2026 found rings everyone had missed. The old answer was 20 years.",
    ["wood"],
  ],
  [
    "A day was shorter when T. rex was alive",
    "True",
    "By about half an hour. The growth lines of a clam gave it away.",
    ["dewi"],
  ],
  [
    "You wouldn’t find a meadow at Hell Creek",
    "True",
    "Grass existed somewhere on Earth, but grassland came tens of millions of years later. Open ground was ferns, leafy plants and mud.",
    ["pras", "stro"],
  ],
  [
    "A mammal lived here that could crack bones",
    "True",
    "Didelphodon, about as big as an opossum. For its size, one of the strongest bites of any mammal ever measured.",
    ["didi"],
  ],
  [
    "Fireflies are older than T. rex",
    "True",
    "One was found in amber about 99 million years old, with its lamp still in place.",
    ["caif"],
  ],
  [
    "T. rex ran as warm as you do",
    "True",
    "About 36 °C, measured from three teeth in 2026. How it managed that is still argued about.",
    ["flor"],
  ],
  [
    "Rays lived in the rivers of Montana",
    "True",
    "Freshwater rays, next to gar with armoured scales. Their teeth turn up all the time.",
    ["pale"],
  ],
];
export class QuizS {
  constructor(C, el, cx) {
    this.C = C;
    C.flat = true;
    this.d = div(el, "quiz");
  }
  set() {
    const Q = [...MYTHS, ...TRUE];
    for (let i = Q.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [Q[i], Q[j]] = [Q[j], Q[i]];
    }
    this.Q = Q;
    this.i = 0;
    this.n = 0;
    this.ask();
  }
  ask() {
    const q = this.Q[this.i];
    if (!q) {
      const p = this.n / this.Q.length;
      this.d.innerHTML = `<div><p class="dim">Done</p><h3>${this.n} of ${this.Q.length}</h3><p>${p > 0.85 ? "You could give the tour yourself." : p > 0.6 ? "Better than most films." : "Films have a lot to answer for."}</p><button class="btn">Play again</button></div>`;
      this.d.querySelector("button").onclick = () => this.set();
      return;
    }
    this.d.innerHTML = `<div><p class="dim">${this.i + 1} of ${this.Q.length}${this.i ? `, ${this.n} right so far` : ""}</p><h3>${esc(q[0])}</h3><div class="qb">${[
      ["t", "True"],
      ["f", "False"],
      ["c", "It’s complicated"],
    ]
      .map(([k, n]) => `<button data-k="${k}">${n}</button>`)
      .join("")}</div><div class="qa" aria-live="polite"></div></div>`;
    for (const b of this.d.querySelectorAll(".qb button")) b.onclick = () => this.ans(b.dataset.k, b);
  }
  ans(k, b) {
    const q = this.Q[this.i],
      v = q[1],
      T = /^True/.test(v) ? "t" : /^(False|Both false)/.test(v) ? "f" : "c",
      ok = k == T || (/^Probably false|^False for/.test(v) && (k == "f" || k == "c"));
    if (ok) this.n++;
    this.C.g.snd.play(ok ? "note" : "ui");
    for (const o of this.d.querySelectorAll(".qb button")) {
      o.disabled = true;
      o.classList.toggle("good", o.dataset.k == T);
      o.classList.toggle("bad", o == b && !ok);
    }
    this.d.querySelector(".qa").innerHTML =
      `<p><b class="${ok ? "yes" : "no"}">${ok ? "Right." : "No."}</b> <b>${esc(v)}.</b> ${esc(q[2])}</p>${cite(q[3])}<button class="btn">${this.i < this.Q.length - 1 ? "Next one" : "How did I do?"}</button>`;
    this.d.querySelector(".qa .btn").onclick = () => {
      this.i++;
      this.ask();
    };
  }
  tick() {}
  off() {
    this.C.flat = false;
    this.d.remove();
  }
}
