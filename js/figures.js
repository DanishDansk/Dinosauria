// The pictures inside the paleontologist corner. Each one returns HTML; run(el, corner) wires up the ones that react.
import { STAGES } from "./data.js";
import { mass } from "./physics.js";
import { esc } from "./util.js";
import { ANIMALS } from "./animals.js";
const cap = (t) => `<figcaption>${t}</figcaption>`,
  fig = (h, c, k = "") => `<figure class="fg ${k}">${h}${c ? cap(c) : ""}</figure>`,
  name = (id) => ANIMALS.find((a) => a.id == id).n;
/* ---- the air: slide the oxygen, read what it does. Height is worked out from the pressure of the oxygen you'd get. */
const AIR = [
  ["Late Triassic, high answer", 25],
  ["Jurassic, low answer", 14],
  ["T. rex’s time, amber answer", 12],
  ["T. rex’s time, charcoal answer", 27],
  ["Today", 21],
];
function feel(o) {
  const up = 44330 * (1 - (o / 21) ** 0.19),
    m = Math.abs(Math.round(up / 100) * 100).toLocaleString("en");
  const you =
    o < 11.5
      ? `Like standing ${m} m up, higher than almost any town on Earth. Headache, no sleep, and your judgement starts to go. Arriving straight from sea level could kill you.`
      : o < 14.5
        ? `Like standing ${m} m up, on a very high mountain. Climbing a few steps leaves you gasping, and you’d feel ill for the first days.`
        : o < 18
          ? `Like standing ${m} m up. Fine if you sit down, short of breath if you run. After a week or two you’d get used to it.`
          : o < 20
            ? `Like standing ${m} m up. You’d hardly notice.`
            : o < 22.5
              ? "This is what you’re breathing now, at sea level."
              : o < 28
                ? "Easier than today. You could run a little longer. Your body doesn’t need this much, so mostly you’d notice nothing."
                : "More than your body can use. Breathing it for years might even harm you a little.";
  const fire =
    o < 15
      ? "Forest fires can’t keep themselves going."
      : o < 18
        ? "Fires start only in very dry wood."
        : o < 23
          ? "Fires behave the way you know them."
          : o < 28
            ? "Fires start more easily and burn hotter."
            : "Lightning is a nightmare. Even damp wood burns.";
  return [you, fire];
}
/* ---- food web */
const TIER = [
  ["Hunters", ["rex", "nano", "raptor"]],
  ["Plant-eaters, and a few that eat anything", ["trike", "edmo", "anky", "pachy", "thes", "orni", "anzu"]],
  ["The small world", ["small"]],
];
/** All animal pictures sit in one sheet, six across, in this order (made by concept/thumbs.py). */
export const TH = [
    "rex",
    "nano",
    "trike",
    "edmo",
    "anky",
    "pachy",
    "raptor",
    "anzu",
    "orni",
    "thes",
    "lepto",
    "croc",
    "turtle",
    "mammal",
    "small",
    "toro",
    "denver",
    "sphae",
    "trier",
    "pecti",
    "eoneo",
    "avis",
    "broda",
    "alamo",
    "dineo",
    "augus",
    "carno",
    "joaq",
    "titmy",
    "majun",
    "masia",
    "rapet",
    "rahon",
    "minqa",
    "chena",
    "rajas",
    "isisa",
    "magya",
    "zalmo",
    "aster",
    "charo",
    "oloro",
    "qianz",
    "coryt",
    "tarbo",
    "theri",
    "deino",
    "vega",
    "coelo",
    "dilo",
    "allo",
    "stego",
    "brachio",
    "spino",
  ],
  TW = 360,
  THH = 225;
export const thumb = (id, c = "") => {
  const k = TH.indexOf(id);
  return `<b class="th ${c}" style="--c:${k % 6};--r:${Math.floor(k / 6)}"></b>`;
};
let sheet; /** Draws one of them on a canvas. */
export const stamp = (x, id, l, t, w, h) => {
  if (!sheet) {
    sheet = new Image();
    sheet.src = "assets/th_animals.webp";
  }
  if (!sheet.complete || !sheet.naturalWidth) return false;
  const k = TH.indexOf(id);
  x.drawImage(sheet, (k % 6) * TW, Math.floor(k / 6) * THH, TW, THH, l, t, w, h);
  return true;
};
/* ---- calendar */
const CAL = [
  ["1 Jan", "The first known dinosaurs, in Argentina", 231],
  ["16 Feb", "Jurassic begins", 201],
  ["9 May", "Stegosaurus, Allosaurus and the first birds", 150],
  ["19 May", "Cretaceous begins", 143],
  ["9 Jun", "First clear traces of flowers", 130],
  ["15 Sep", "<b>T. rex appears</b>", 68],
  ["18 Sep", "<b>The asteroid</b>", 66],
  ["31 Dec, 12:40", "The first people like us", 0.3],
  ["31 Dec, 23:50", "The pyramids are built", 0.005],
  ["11 seconds to midnight", "You are born, if you’re about 80", 0],
];
const PER = [
    ["Triassic", 251.9, 201.4, "#8a5a3c"],
    ["Jurassic", 201.4, 143.1, "#4f7a5b"],
    ["Cretaceous", 143.1, 66, "#9a8238"],
    ["Since then", 66, 0, "#4d5660"],
  ],
  MARK = [
    [231, "First dinosaurs", "l"],
    [150, "Stegosaurus", ""],
    [67, "T. rex", ""],
    [0, "You", "r"],
  ];
const bars = (A, max, u) =>
  `<div class="bars">${A.map(([n, a, b, k]) => `<div class="bar ${k || ""}"><span>${n}</span><i><b style="left:${b != null ? (a / max) * 100 : 0}%;width:${((b != null ? b - a : a) / max) * 100}%"></b></i><em>${b != null ? `${a} to ${b}` : a.toLocaleString("en")}${u}</em></div>`).join("")}</div>`;
const DAY = [
  [
    "Second 0",
    "The rock goes straight through the sea, the sea floor and kilometres of stone. It leaves a hole <b>180 to 200 km</b> wide.",
  ],
  [
    "Minutes",
    "Everything within sight is gone. The ground shakes harder than in any earthquake people have ever felt.",
  ],
  [
    "Hours",
    "Blown-out rock rides around the whole planet in <b>4 to 5 hours</b> and rains back down, glowing. Fires start. In North Dakota a wave of river water buries fish alive.",
  ],
  ["Weeks", "Dust, soot and sulfur spread out. Noon looks like dusk, then like night. Leaves stop growing."],
  [
    "Years 2 to 4",
    "The coldest time. <b>15 to 26 °C</b> colder than before in the models. Rain drops by up to 80%. The big animals are gone or starving.",
  ],
  [
    "15 to 30 years",
    "Temperatures crawl back. The first plants to return are ferns, from spores in the soil.",
  ],
  ["300,000 years", "In New Mexico, new kinds of mammals are spreading into the empty places."],
];
const T = (x, y, s, a = "start", c = "") =>
  `<text x="${x}" y="${y}" text-anchor="${a}" class="${c}">${s}</text>`;
export const FIG = {
  air: () =>
    fig(
      `<div class="air"><div class="seg pre">${AIR.map(([n, v]) => `<button data-o="${v}">${n}</button>`).join("")}</div><div class="airn"><output id="ao">21%</output><span>oxygen in the air</span></div><input type="range" id="ar" min="10" max="32" step="1" value="21" aria-label="Oxygen in the air, percent" ><dl><dt>You</dt><dd id="ay"></dd><dt>Fire</dt><dd id="af"></dd></dl></div>`,
      "The heights are our own sum: the height today at which you’d get the same amount of oxygen per breath. The Jurassic low answer is an older computer model.",
    ),
  co2: () =>
    fig(
      bars(
        [
          ["Before factories, 1800", 280],
          ["Today, roughly", 425],
          ["T. rex’s time", 750, null, "hi"],
          ["Late Jurassic", 1200, null, "hi"],
        ],
        1300,
        " ppm",
      ),
      "Carbon dioxide in parts per million. The two dinosaur values come from teeth and could be off by 150 to 200.",
    ),
  lung: () =>
    fig(
      `<svg viewBox="0 0 360 236" role="img" aria-label="Your lungs fill and empty through one pipe. A bird’s air sacs keep fresh air flowing one way through the lung."><g>${T(80, 16, "You", "middle", "h")}<path class="sac" d="M80 70C40 70 34 120 40 160c10 16 34 12 38-6zM80 70c40 0 46 50 40 90-10 16-34 12-38-6z"/><path class="flow both" d="M80 28V150"/>${T(80, 196, "In and out by the same pipe.", "middle")}${T(80, 212, "Stale air stays behind.", "middle")}</g><g>${T(265, 16, "A bird, or T. rex", "middle", "h")}<rect class="lng" x="232" y="78" width="66" height="44" rx="8"/><ellipse class="sac" cx="205" cy="134" rx="26" ry="20"/><ellipse class="sac" cx="326" cy="134" rx="26" ry="20"/><path class="flow one" d="M196 28V62C196 74 204 112 205 124M205 124C206 112 216 109 232 109H298C318 109 325 112 326 124M326 124C328 80 318 52 236 46H212V28"/>${T(265, 96, "lung", "middle", "k")}${T(205, 145, "sac", "middle", "k")}${T(326, 145, "sac", "middle", "k")}${T(265, 196, "Sacs pump, the lung sits still.", "middle")}${T(265, 212, "Fresh air flows one way.", "middle")}</g></svg>`,
      "Simplified. A real bird has about nine sacs, and one breath needs two rounds to get through.",
    ),
  line: () => {
    const w = (x) => ((251.9 - x) / 251.9) * 100;
    return fig(
      `<div class="tl"><div class="tlb">${PER.map((p) => `<div class="per" style="width:${((p[1] - p[2]) / 251.9) * 100}%;background:${p[3]}">${p[0]}</div>`).join("")}</div><div class="tlm">${MARK.map(([x, n, c]) => `<span style="left:${w(x)}%" class="${c}">${n}</span>`).join("")}</div></div>`,
      "252 million years, drawn to scale.",
    );
  },
  year: () =>
    fig(`<ol class="cal">${CAL.map(([d, t]) => `<li><b>${d}</b><span>${t}</span></li>`).join("")}</ol>`),
  grow: () => {
    const len = (a) => {
        const i = STAGES.findIndex((s) => a >= s.y0 && a <= s.y1),
          s = STAGES[i];
        return s.l0 + ((s.l1 - s.l0) * (a - s.y0)) / (s.y1 - s.y0 + 1);
      },
      X = (a) => 34 + (a / 40) * 312,
      Y = (t) => 176 - (t / 9.4) * 150,
      P = [];
    for (let a = 0; a <= 40; a++) P.push([X(a), Y(mass("rex", a == 40 ? 12.3 : len(a)) / 1000)]);
    return fig(
      `<svg viewBox="0 0 360 222" role="img" aria-label="Weight of a T. rex by age, from a few kilograms to almost nine tonnes at 40"><g class="gr">${[0, 3, 6, 9].map((t) => `<path d="M34 ${Y(t)}H346"/>${T(28, Y(t) + 4, t ? t + " t" : "0", "end", "k")}`).join("")}${[0, 10, 20, 30, 40].map((a) => T(X(a), 194, a, "middle", "k")).join("")}</g><path class="ln2" d="M${P.map((p) => p.map((v) => v.toFixed(1)).join(" ")).join("L")}"/>${T(190, 214, "Age in years", "middle")}<circle cx="${P[1][0]}" cy="${P[1][1]}" r="4"/>${T(P[1][0] + 4, P[1][1] - 12, "Cat")}<circle cx="${P[12][0]}" cy="${P[12][1]}" r="4"/>${T(P[12][0] - 4, P[12][1] - 12, "Cow", "middle")}<circle cx="${P[26][0]}" cy="${P[26][1]}" r="4"/>${T(P[26][0] - 10, P[26][1] - 8, "Rhino", "end")}<circle cx="${P[40][0]}" cy="${P[40][1]}" r="4"/>${T(P[40][0] - 10, P[40][1] - 2, "More than an elephant", "end")}</svg>`,
      "The growth curve this game uses. The end is measured from bones. The middle is our best line between a few points.",
    );
  },
  speed: () =>
    fig(
      bars(
        [
          ["You, jogging", 10],
          ["African elephant", 25],
          ["Grown T. rex", 18, 40, "hi"],
          ["Fastest human, for a moment", 44],
        ],
        50,
        " km/h",
      ),
      "Speeds for living runners are rounded, common figures.",
    ),
  web: () =>
    fig(
      `<div class="webt">${TIER.map(
        ([n, a], i) =>
          `<div class="tier t${i}"><h5>${n}</h5><div>${a.map((k) => `<button class="ani" data-a="${k}">${thumb(k)}<span>${esc(name(k).replace("Tyrannosaurus rex", "T. rex").replace("Lizards and other small things", "Lizards").replace("cephalo", "cephalo\u00ad"))}</span></button>`).join("")}</div></div>`,
      )
        .join('<p class="eats">eaten by</p>')
        .replace(
          /<p class="eats">eaten by<\/p>/g,
          '<p class="eats">eat</p>',
        )}<p class="eats">eat</p><div class="tier t3"><h5>Leaves, seeds, twigs, insects and sunlight</h5></div></div>`,
      "Healed bites prove T. rex attacked Triceratops and duckbills. The other links are likely, from teeth and size.",
    ),
  day: () =>
    fig(`<ol class="cal day">${DAY.map(([d, t]) => `<li><b>${d}</b><span>${t}</span></li>`).join("")}</ol>`),
  layers: () =>
    fig(
      `<svg viewBox="0 0 360 250" role="img" aria-label="Rock layers in Montana, youngest on top"><rect y="8" width="360" height="52" fill="#6d5a43"/><rect y="60" width="360" height="5" fill="#e9b04a"/><rect y="65" width="360" height="104" fill="#7e735c"/><rect y="169" width="360" height="34" fill="#b39d6c"/><rect y="203" width="360" height="40" fill="#48525a"/><path d="M0 92h360M0 140h360" stroke="#d9d6cc" stroke-width="3" stroke-dasharray="9 4"/><path d="M262 118c12-9 34-9 48 0m-40-3 2 9m8-11 1 12m9-12-1 12m9-10-4 9" stroke="#efe7d2" stroke-width="3" fill="none" stroke-linecap="round"/>${T(10, 38, "After the dinosaurs: swamps and coal")}${T(10, 82, "Asteroid layer, 66 million years", "start", "h")}${T(10, 120, "Hell Creek: river mud with bones")}${T(350, 88, "ash, dated", "end", "k")}${T(10, 157, "50 to 100 m thick", "start", "k")}${T(10, 190, "Beach sand", "start", "d")}${T(10, 227, "Mud from the sea floor")}</svg>`,
      "The sea leaves, rivers take over, the asteroid comes. All in one cliff. Not to scale.",
    ),
  rings: () =>
    fig(
      `<svg viewBox="0 0 360 210" role="img" aria-label="Slice through a leg bone with growth rings and a hollow centre"><g transform="translate(116 105)">${[96, 92, 88, 83, 77, 70, 62, 53, 45].map((r, i) => `<circle r="${r}" fill="${i % 2 ? "#cdb78c" : "#dcc9a2"}" stroke="#7a6034" stroke-width="${i == 5 ? 2.6 : 1.4}"/>`).join("")}<circle r="36" fill="#17120c"/><circle r="28" fill="none" stroke="#6b5735" stroke-dasharray="4 5"/><circle r="19" fill="none" stroke="#6b5735" stroke-dasharray="4 5"/></g><path class="ld" d="M206 72H228M150 105H228M207 146H228"/>${T(234, 76, "Close together:")}${T(234, 91, "nearly full grown")}${T(234, 109, "Hollow. The first")}${T(234, 124, "years are lost")}${T(234, 150, "Wide gap: a good year")}</svg>`,
      "One dark line a year, when growth stopped for the lean season.",
    ),
};
export function run(el, C) {
  const r = el.querySelector("#ar");
  if (r) {
    const set = (v) => {
      r.value = v;
      el.querySelector("#ao").textContent = v + "%";
      const [a, b] = feel(+v);
      el.querySelector("#ay").textContent = a;
      el.querySelector("#af").textContent = b;
      for (const q of el.querySelectorAll("[data-o]")) q.setAttribute("aria-pressed", q.dataset.o == v);
    };
    r.oninput = () => set(r.value);
    for (const q of el.querySelectorAll("[data-o]")) q.onclick = () => set(q.dataset.o);
    set(12);
  }
  for (const q of el.querySelectorAll(".ani")) q.onclick = () => C.go("a:" + q.dataset.a);
}
