// How you died: what really happened, what it left on the bones, and how far the bones can prove it.
import { clamp, lerp, ss, rng } from "./util.js";
import { make, recall, PART } from "./injury.js";
import { KINDS } from "./data.js";
/** What a scientist could write on the label. */
export const WHY = {
  leg: "A broken leg",
  bite: "The teeth of another animal",
  blow: "A horn or a hard blow",
  rot: "An infection",
  hunger: "Hunger",
  water: "The river",
  fall: "A bad fall",
  none: "Nobody can tell",
};
const KIND = {
  nano: "bite",
  rex: "bite",
  raptor: "bite",
  pecti: "bite",
  croc: "bite",
  trike: "blow",
  toro: "blow",
  anky: "leg",
  denver: "blow",
  edmo: "blow",
  pachy: "blow",
  sphae: "blow",
  pachyj: "blow",
  fall: "fall",
  hunger: "hunger",
  water: "water",
};
const name = (k) => ({ rex: "Tyrannosaurus", fall: "fall" })[k] || KINDS[k]?.n || "animal",
  an = (n) => (/^[AEIOU]/.test(n) ? "an " + n : "a " + n),
  cap = (s) => s[0].toUpperCase() + s.slice(1);
/** The last chapter of a life that ran its full forty years. The game never tells it; the bones have to. */
function fate(I, K, rings, age, R) {
  const big = (K.trike || 0) + (K.toro || 0) + (K.anky || 0) + (K.denver || 0),
    sick = I.filter((i) => i.f),
    thin = rings.filter((r) => r.bad || r.q < 0.45).length,
    w = {
      leg: 1.2 + Math.min(3, big * 0.4),
      rot: 0.8 + (sick.length ? 2.4 : 0),
      hunger: 0.8 + Math.min(1.6, thin * 0.3),
      rival: 1.1 + Math.min(2, (K.rex || 0) * 0.4),
      water: 1.2,
      blow: 0.9,
    };
  let t = 0;
  for (const k in w) t += w[k];
  let r = R() * t,
    f = "leg";
  for (const k in w)
    if ((r -= w[k]) <= 0) {
      f = k;
      break;
    }
  const z = R() < 0.5 ? -1 : 1,
    p = () => +R().toFixed(2),
    wk = 3 + Math.round(R() * 4);
  if (f == "leg") {
    const by = R() < 0.6 ? "anky" : "trike";
    return {
      by,
      why: "leg",
      add: [{ y: age - wk / 52, k: by, b: by == "anky" ? "shin" : "thigh", m: "blow", s: 0.95, z, p: p() }],
      days: 2 + R() * 30,
      story:
        by == "anky"
          ? `An Ankylosaurus swung its tail once and broke your shin. You got away on one leg and lay down near the water. You lived for ${wk} more weeks and never caught anything again.`
          : `A Triceratops turned faster than you thought, and your thigh bone went. You dragged yourself out of reach. ${cap(["three", "four", "five", "six", "seven"][wk - 3])} weeks later you stopped getting up.`,
    };
  }
  if (f == "rot") {
    let i = sick.sort((a, b) => b.y - a.y)[0];
    const old = !!i;
    if (!i) i = { y: age - 1.1, k: "rex", b: R() < 0.5 ? "jaw" : "foot", m: "bite", s: 0.8, z, p: p(), f: 1 };
    else {
      i.y = Math.max(i.y, age - 1.6);
    }
    i.act = 1;
    return {
      by: "rot",
      why: "rot",
      add: old ? [] : [i],
      days: 3 + R() * 60,
      story:
        i.b == "jaw" || i.b == "face"
          ? `The bite in your ${PART[i.b]} never closed. Eating hurt, so you ate less. It took more than a year.`
          : `The bite in your ${PART[i.b]} went bad. It drained, it closed, it opened again, and every month you were a little slower. It took more than a year.`,
    };
  }
  if (f == "hunger")
    return {
      by: "hunger",
      why: "hunger",
      add: [],
      thin: 1,
      days: 4 + R() * 120,
      story:
        "The rains came two months late. The herds left for the coast, and something your size needs a lot of meat to follow them. You didn’t make it to the river.",
    };
  if (f == "rival")
    return {
      by: "rex",
      why: "bite",
      add: [
        { y: age, k: "rex", b: "neck", m: "bite", s: 0.9, z, p: p(), x: 1 },
        { y: age, k: "rex", b: "face", m: "bite", s: 0.8, z, p: p(), x: 1 },
        { y: age, k: "rex", b: "rib", m: "blow", s: 0.7, z, p: p(), x: 1 },
      ],
      days: 2 + R() * 50,
      story:
        "A younger Tyrannosaurus walked onto your plain and didn’t leave when you rumbled. You knew how that goes. You had done the same.",
    };
  if (f == "water")
    return {
      by: "water",
      why: "water",
      add: [],
      sand: 1,
      days: 0,
      story:
        "You were asleep on the sandbar when the river came up. It happened at night, and it was over quickly. The same water covered you with sand.",
    };
  return {
    by: "trike",
    why: "blow",
    add: [
      { y: age, k: "trike", b: "rib", m: "stab", s: 0.95, z, p: p(), x: 1 },
      { y: age, k: "trike", b: "rib", m: "blow", s: 0.8, z, p: p(), x: 1 },
    ],
    days: 2 + R() * 30,
    story:
      "One last Triceratops. You had done it many times. This one had learned from someone else’s mistake.",
  };
}

/** Everything there is to know about one death. l: a life, finished or not. d: {by, story, sand, len, pose} when it has just happened; full: it ran to the end. */
export function open(l, d = {}) {
  if (!d.by && !l.full && l.by) d = { ...d, by: l.by, story: l.story };
  const full = !!l.full && !d.by,
    years = l.years ?? l.year,
    seed =
      (((((l.start || l.at || 7) % 99991) * 0.6180339 + (l.deaths || 0) * 0.317 + (d.by ? 0.113 : 0)) % 1) +
        1) %
      1,
    R = rng(seed || 0.5),
    part = full ? 0.35 + 0.6 * R() : clamp(l.t ?? 0.5, 0.04, 0.98),
    age = (full ? years + 1 : years) + part,
    rings = (l.rings || []).map((r) => ({ ...r }));
  const I = recall(l)
    .map((i) => ({ ...i }))
    .filter((i) => i.y <= age + 0.01);
  let f;
  if (d.by && d.by != "lives") {
    const w = KIND[d.by] || "none",
      ex = ["bite", "blow", "leg", "fall"].includes(w),
      old = I.findLast((i) => i.x && age - i.y < 0.06),
      last = old || (ex ? { ...make(age, d.by, 0.8, R() - 0.5, R), x: 1 } : null),
      leg = last && last.m == "blow" && (last.b == "shin" || last.b == "thigh" || last.b == "foot");
    f = {
      by: d.by,
      why: w == "leg" || w == "blow" ? (leg ? "leg" : "blow") : w,
      add: last && !old ? [last] : [],
      days: d.by == "water" ? 0 : 1 + R() * (R() < 0.5 ? 20 : 260),
      story: d.story || "You died.",
      sand: d.sand,
    };
    if (last) last.y = age;
    if (d.by == "hunger") f.thin = 1;
  } else if (age < 18) {
    const by = ["nano", "nano", age < 6 ? "raptor" : "rex", age < 6 ? "croc" : "edmo", "hunger", "water"][
        Math.floor(R() * 6)
      ],
      w = KIND[by],
      ex = w == "bite" || w == "blow",
      i = ex ? { ...make(age, by, 0.8, R() - 0.5, R), x: 1 } : null;
    f = {
      by,
      why: w == "blow" && (i.b == "shin" || i.b == "thigh") ? "leg" : w,
      add: i ? [i] : [],
      days: by == "water" ? 0 : 1 + R() * (R() < 0.5 ? 20 : 200),
      thin: by == "hunger",
      sand: by == "water" || by == "croc" ? 1 : undefined,
      story: {
        nano: "A Nanotyrannus was faster than you.",
        raptor: "Something small with feathers waited until you slept.",
        rex: "A grown Tyrannosaurus found you on its plain.",
        croc: "You drank from the wrong side of the river.",
        edmo: "You tried a duckbill three times your size. It kicked.",
        hunger: "You didn’t find anything for eleven days.",
        water: "The river was stronger than it looked.",
      }[by],
    };
  } else f = fate(I, l.kills || {}, rings, age, R);
  for (const i of f.add) I.push(i);
  const stage = age < 6 ? 0 : age < 18 ? 1 : age < 35 ? 2 : 3,
    len = d.len || l.len || [1.6, 5, 9, 12][stage] * (0.9 + 0.2 * R()),
    sand = f.sand ?? d.sand ?? R() < 0.42,
    c = {
      l,
      full,
      age,
      years: Math.floor(age),
      stage,
      len,
      seed: seed || 0.5,
      by: f.by,
      why: f.why,
      story: f.story,
      sand: !!sand,
      days: f.days,
      rings,
      thin: !!f.thin,
      no: "FR " + (1000 + Math.floor(seed * 8999)),
      pose: d.pose || l.pose || null,
      name: l.name || "",
    };
  // the ring that was still growing
  rings.push({
    q: f.thin ? 0.13 : clamp(0.35 + 0.5 * R(), 0.3, 0.9),
    y: c.years,
    part: f.thin ? 0.55 : part,
    closed: false,
    bad: 0,
  });
  // small animals and time
  const k = ss(0, 240, f.days);
  c.lay = {
    loose: clamp(0.07 + 0.62 * k * (0.6 + 0.6 * R()), 0.05, 0.75),
    arch: f.days < 200 && R() < 0.62 ? 0.35 + 0.55 * R() : 0,
  };
  c.loss = stage ? clamp((stage == 1 ? 0.24 : 0.07) + 0.34 * k * (0.5 + 0.8 * R()), 0.04, 0.6) : 0.55;
  c.keep = stage ? null : ["jaw", "thigh bone", "shin bone", "toe claw", "tail vertebra", "rib", "hip bone"];
  if (f.days > 3 && stage && f.why != "bite" && R() < 0.5)
    I.push({
      y: age + 0.01,
      k: sand && R() < 0.6 ? "croc" : "nano",
      b: R() < 0.6 ? "hip" : "thigh",
      m: "bite",
      s: 0.6,
      z: R() < 0.5 ? -1 : 1,
      p: +R().toFixed(2),
      late: 1,
    });
  for (const i of I) {
    const dt = age - i.y;
    i.st = dt < 0.035 ? 0 : dt < 0.6 ? 1 : 2;
    if (i.act) i.st = 2;
    if (!i.st) delete i.f;
  }
  // a hatchling's bones are too few and too small to show more than the last blow. Otherwise the most telling ones first
  const score = (i) =>
      (i.x ? 9 : 0) + (i.act ? 8 : 0) + (i.st == 1 ? 7 : 0) + (i.late ? 5 : 0) + (i.f ? 2 : 0) + i.s * 2,
    S = [...I].sort((a, b) => score(b) - score(a)),
    seen = new Set();
  c.inj = S.filter((i) => {
    const k = i.b + (i.b == "neck" || i.b == "tail" || i.b == "rib" ? Math.round(i.p * 3) : "") + i.z;
    if (seen.has(k) || (!stage && !i.x)) return false;
    seen.add(k);
    return true;
  }).slice(0, 8);
  {
    const q = new Set();
    c.look = c.inj
      .filter((i) => {
        const k = i.b + i.m + (i.f ? 1 : 0) + (i.st < 2 ? 0 : 1);
        if (q.has(k)) return false;
        q.add(k);
        return true;
      })
      .slice(0, stage ? 4 : 1);
  }
  c.sup = weigh(c);
  return c;
}

/** How well the bones support every answer: 0 not at all, 1 it could be, 2 good evidence. */
function weigh(c) {
  const s = { leg: 0, bite: 0, blow: 0, rot: 0, hunger: 0, water: 0, fall: 0, none: 0 };
  for (const i of c.look) {
    const lg = i.b == "shin" || i.b == "thigh" || i.b == "foot";
    if (i.m == "blow" && i.st < 2) {
      if (lg) s.leg = 2;
      else {
        s.blow = Math.max(s.blow, i.b == "arm" ? 1 : 2);
        s.fall = Math.max(s.fall, 1);
      }
    }
    if (i.m == "stab" && i.st < 2) {
      s.blow = 2;
    }
    if (i.m == "bite" && !i.st) s.bite = 1;
    if (i.f) s.rot = Math.max(s.rot, i.act || c.age - i.y < 2 ? 2 : 1);
  }
  if (c.thin) s.hunger = 1;
  if (c.sand && c.lay.loose < 0.35) s.water = 1;
  const m = Math.max(...Object.values(s));
  if (m < 2) s.none = 2;
  return s;
}

const pct = (c) => Math.round(100 * (1 - c.loss * 0.55));
/** What the ground says, before a single bone has moved: a question, two answers, and what we know. */
export function field(c) {
  const Q = [];
  if (!c.stage)
    Q.push({
      t: "There’s hardly anything here.",
      q: "Why did so little of you last?",
      a: ["Small, thin bones don’t survive for long", "You only had a few bones"],
      ok: 0,
      x: "You had about as many bones as a grown one. But thin bones crack in the sun, dissolve in the soil and fit into small mouths. That’s why young dinosaurs are so rare in the ground.",
      s: "sizeb",
      n: "Very young, only the toughest bits left",
    });
  else if (c.lay.arch > 0.3 && c.lay.loose < 0.45)
    Q.push({
      t: "The neck is bent right back over the spine.",
      q: "What does that tell you about the death?",
      a: ["It hurt", "Nothing about the cause"],
      ok: 1,
      x: "Lots of skeletons lie like this. Some researchers think it happens while an animal is dying. Others got the same curve by putting dead chickens in water. Either way it doesn’t name a cause.",
      s: "reis",
      s2: "faux",
      n: "Neck bent back, which proves nothing",
    });
  else if (c.lay.loose > 0.36)
    Q.push({
      t: "The bones are scattered, and their skin is cracked.",
      q: "What happened between the death and the burial?",
      a: ["The body lay in the open for a long time", "The river covered it the same day"],
      ok: 0,
      x: "Sun and rain crack bone, then flake it. How far that has gone shows roughly how long a skeleton lay in the open. Yours was out there for months, long enough for others to carry pieces away.",
      s: "behr",
      n: "Lay in the open for months",
    });
  else
    Q.push({
      t: "Every bone still lies next to its neighbour.",
      q: "What happened after the death?",
      a: ["It was covered quickly", "It lay around for years"],
      ok: 0,
      x: "Leave a body in the open and it falls apart: animals pull at it, joints rot, bones roll downhill. This one was under mud before any of that could happen.",
      s: "behr",
      n: "Covered soon after death",
    });
  if (c.sand)
    Q.push({
      t: "You rub the rock between your fingers. It’s gritty, and the layers are tilted.",
      q: "What was this place?",
      a: ["A river bed", "A lake far from any river"],
      ok: 0,
      x: "Moving water rolls sand along and lays it down at a slant. So this was a river channel. Channels bury things fast, but they also carry bodies in from somewhere else.",
      s: "umdr",
      n: "Buried in river sand",
    });
  else
    Q.push({
      t: "You wet the rock and rub it. It turns to paste, smooth as flour, with black flecks in it.",
      q: "What was this place?",
      a: ["Land that flooded now and then", "A fast river"],
      ok: 0,
      x: "Mud only settles out of quiet water. The black flecks are leaves and twigs. This was flat, green land next to a river that sometimes came over its banks.",
      s: "umdr",
      n: "Buried in flood plain mud",
    });
  return Q;
}

/** The bone slice: what is left to count, and three guesses at the age. */
export function rings(c) {
  const n = c.rings.length - 1,
    lost = n < 9 ? 0 : n - Math.round(8 + 10 * ss(8, 40, n)),
    vis = Math.max(1, n - lost),
    a = Math.max(1, c.years),
    near =
      a < 4
        ? `About ${a} ${a == 1 ? "year" : "years"}`
        : `${Math.max(1, a - (a > 12 ? 2 : 1))} to ${a + (a > 12 ? 2 : 1)} years`,
    low = lost ? `${vis} years, one for each ring` : `${a + 6} to ${a + 9} years`,
    hi = a > 12 ? `More than ${Math.ceil((a + 18) / 10) * 10} years` : `More than ${a + 14} years`,
    o = [near, low, hi];
  const R = rng(c.seed * 0.37 + 0.2),
    p = [0, 1, 2].sort(() => R() - 0.5),
    bad = c.rings.slice(lost, -1).filter((r) => r.bad),
    end = c.age > 36;
  return {
    t: lost
      ? `A thin slice of your shin bone. You count ${vis} ${vis == 1 ? "ring" : "rings"}, and the middle is gone.`
      : `A thin slice of your shin bone, with ${n < 1 ? "no complete ring yet" : n + (n == 1 ? " ring" : " rings")}.`,
    q: "How old were you?",
    a: p.map((i) => o[i]),
    ok: p.indexOf(0),
    lost,
    x:
      (lost
        ? `Bone rebuilds itself from the inside, so the first ${lost} years have been erased. You work out how many are missing from the slices of younger animals.`
        : n < 1
          ? "You didn’t live long enough to finish one."
          : "So young that nothing has been erased yet. Every year is still there.") +
      (end ? " The outer rings are packed tight. You had stopped growing." : "") +
      (bad.length
        ? ` ${bad.length == 1 ? "One dark, thin ring" : cap(["", "", "two", "three", "four", "five", "six"][Math.min(6, bad.length)]) + " dark, thin rings"} in there: ${bad.length == 1 ? "a year" : "years"} you nearly didn’t survive.`
        : "") +
      (c.thin ? " And the last one, still growing, is as thin as a hair." : ""),
    s: "wood",
    n:
      (a < 4 ? `About ${a} ${a == 1 ? "year" : "years"} old` : near.replace(" years", " years old")) +
      (end ? ", full grown" : "") +
      (c.thin ? ", last ring very thin" : ""),
  };
}

const DEEP = {
  face: "the snout",
  jaw: "the lower jaw",
  neck: "the neck",
  rib: "a rib",
  hip: "the hip",
  thigh: "the thigh bone",
  shin: "the shin bone",
  foot: "the foot",
  tail: "the tail",
  arm: "the upper arm",
};
/** One injured bone on the bench. */
export function bone(c, i) {
  const w = DEEP[i.b],
    st = i.st,
    A = ["Sharp edges, no new bone", "Rough new bone, not finished", "Smooth, healed long ago"];
  let t, x, s, n;
  if (i.m == "blow") {
    t = `Something is wrong with ${w}.`;
    if (!st) {
      x = `The edges are as sharp as on a snapped stick. Bone starts to patch itself within days, and there’s no trace of that. So this broke right around the time you died${i.b == "rib" || i.b == "arm" ? ". From a horn, a tail or a fall? A broken bone doesn’t say" : ""}.`;
      s = "anne";
      n = `${cap(PART[i.b])}: broken at the very end`;
    } else if (st == 1) {
      x =
        "A collar of rough, spongy bone, and you can still see the break inside it. That takes weeks. You were alive with this, but not for long enough to finish the job.";
      s = "anne";
      n = `${cap(PART[i.b])}: broken weeks before death`;
    } else {
      x = `A thick, smooth lump, a bit out of line. Turning a break into this takes at least half a year. So it didn’t kill you. You were about ${Math.max(1, Math.round(i.y))} when it happened, going by its place in the rings.`;
      s = i.b == "rib" ? "hunt" : "anne";
      n = `${cap(PART[i.b])}: broken once, healed`;
    }
  } else if (i.m == "stab") {
    t = `There’s a hole in ${w}.`;
    if (!st) {
      x =
        "A round hole with cracks running out of it, and no new bone at all. Something pointed went in with a lot of weight behind it, right around the time you died.";
      s = "anne";
      n = `${cap(PART[i.b])}: a hole, not healed`;
    } else {
      x =
        "The hole has a thick, rounded rim. New bone grew around it, so you lived for a long time after that. Plenty of big hunters had wounds like this.";
      s = "foth";
      n = `${cap(PART[i.b])}: an old hole, healed`;
    }
  } else {
    t = `Marks in ${w}, side by side.`;
    if (!st) {
      x =
        i.k == "croc"
          ? "Round pits and short, shallow furrows: a crocodile, not a dinosaur. No healing. It may have caught you, or it may have found you already dead. Nobody can tell those two apart."
          : "Teeth did this. The grooves are clean, and nothing had begun to heal. So it happened as you died, or afterwards, while something was feeding. Nobody can tell those two apart.";
      s = "lgrb";
      n = `${cap(PART[i.b])}: fresh tooth marks, from a killer or a scavenger`;
    } else if (i.f) {
      x = `Teeth went in here, and dirt went in with them. The holes are drains for pus, and the bone around them is swollen and spongy. ${i.act ? "It was still open when you died." : "You lived with this for a long time."}`;
      s = "hann";
      n = `${cap(PART[i.b])}: infected bite${i.act ? ", still open at the end" : ", an old one"}`;
    } else {
      x =
        i.b == "face" || i.b == "jaw"
          ? "Shallow grooves with soft edges, long healed. Other tyrannosaurs did that. Most full-sized ones have scars like these on the face, and small ones have none, so it started when they were about half grown."
          : "Shallow grooves with soft edges. Whoever bit you, you got away and healed.";
      s = i.b == "face" || i.b == "jaw" ? "brwn" : "foth";
      n = `${cap(PART[i.b])}: an old bite, healed`;
    }
  }
  return { t, q: "How far had it healed?", a: A, ok: st, x, s, n };
}

/** The choices for the last question: what happened, what the bones hint at, and honest doubt. */
export function options(c) {
  const s = c.sup,
    R = rng(c.seed * 0.71 + 0.1),
    o = new Set([c.why]);
  for (const k of Object.keys(s)
    .filter((k) => k != "none")
    .sort((a, b) => s[b] - s[a] || R() - 0.5))
    if (o.size < 4) o.add(k);
  return [...Object.keys(WHY).filter((k) => o.has(k)), "none"];
}
/** What the bones make of your answer. g: 3 the best answer there is, 2 right without proof, 1 a fair guess, 0 no. */
export function judge(c, k) {
  const s = c.sup,
    t = c.why,
    pr = {
      leg: "A leg like that carries nobody. An animal on two legs that can’t walk can’t hunt.",
      blow: "Nothing had healed, so it happened at the end.",
      rot: "It was still draining when you died, and an infection in the bone spreads.",
    }[k];
  if (k == t && s[k] == 2)
    return {
      g: 3,
      h: "The bones back you up.",
      x: `${pr || ""} That’s as close to proof as this work ever gets.`,
    };
  if (k == t)
    return {
      g: 2,
      h: "You’re right, and you can’t prove it.",
      x:
        {
          bite: "Unhealed tooth marks look the same whether they came from the one that killed you or the one that found you.",
          hunger: "Hunger leaves almost nothing. A thin last ring is a hint, not proof.",
          water:
            "River sand is where a drowned animal ends up. So does one that died on the bank and got washed in.",
          fall: "A fall and a blow break bones the same way.",
          leg: "The break is there, but not the rest of the story.",
          blow: "It fits, but a fall would look the same.",
          rot: "It’s an old one. You can’t show it was still active.",
        }[k] || "It fits. That’s all you can say.",
    };
  if (k == "none")
    return s.none == 2
      ? {
          g: 3,
          h: "That’s the honest answer.",
          x: "There are hints, but nothing that would convince another scientist. For most dinosaurs that’s how it ends. Even for SUE, one of the best T. rex skeletons ever found, the cause of death is unknown.",
          s: "suew",
        }
      : {
          g: 1,
          h: "A bit too careful.",
          x: `The bones do say something here. ${s.leg == 2 ? "That leg never finished healing." : s.rot == 2 ? "That infection was still active." : "That wound never began to heal."}`,
        };
  if (s[k] == 2)
    return {
      g: 1,
      h: "Good reading, wrong story.",
      x: "The evidence is really there, and other scientists would probably have agreed with you. It still wasn’t what happened. That’s the part nobody ever finds out.",
    };
  if (s[k] == 1)
    return {
      g: 1,
      h: "It could have been.",
      x:
        {
          bite: "There are fresh tooth marks. But they only show that something chewed on you around then, not that it killed you.",
          hunger: "That last ring is thin. But that alone doesn’t make a case.",
          water: "You were in river sand, so it’s a fair guess. It’s only a guess, though.",
          fall: "Something broke at the end, and a fall can do that. So can a lot of other things.",
          rot: "You did have an infected wound. It had been quiet for a long time, though.",
        }[k] || "There’s a hint of it, not more.",
    };
  return {
    g: 0,
    h: "Nothing on the bones points there.",
    x:
      s.none == 2
        ? "And to be fair, they don’t point clearly at anything else either."
        : `Look again at ${s.leg == 2 ? "the leg" : s.rot == 2 ? "the infected bite" : "the wound that never healed"}.`,
  };
}

const tn = (c) => {
  const m = c.kg;
  return m < 1000
    ? `${m < 10 ? Math.round(m) : Math.round(m / 10) * 10} kg`
    : `${(m / 1000).toFixed(m < 1e4 ? 1 : 0)} tonnes`;
};
/** The label in the museum. */
export function label(c, k, found) {
  const s = c.sup,
    old = c.look.filter((i) => i.st == 2 && !i.act),
    nw = c.look.filter((i) => i.st < 2 || i.act),
    a = rings(c),
    sure =
      k == "none"
        ? "Unknown"
        : s[k] == 2
          ? "Probably " + WHY[k][0].toLowerCase() + WHY[k].slice(1)
          : s[k] == 1
            ? "Perhaps " + WHY[k][0].toLowerCase() + WHY[k].slice(1) + ", but there’s no proof"
            : "Unknown";
  return [
    ["Found in", "Hell Creek Formation, Montana"],
    ["Lived", "About 67 million years ago"],
    ["Age at death", a.n.split(",")[0].replace(" old", "")],
    ["Size", `${c.len < 3 ? c.len.toFixed(1) : c.len.toFixed(1)} m long, about ${tn(c)}`],
    ["Skeleton", `${found}% of the bones. The pale ones are copies.`],
    ...(old.length
      ? [
          [
            "Healed",
            cap(
              old
                .map((i) => DEEP[i.b].replace(/^(the|a) /, ""))
                .filter((q, i, l) => l.indexOf(q) == i)
                .join(", "),
            ),
          ],
        ]
      : []),
    ...(nw.length
      ? [
          [
            "Not healed",
            cap(
              nw
                .map((i) => DEEP[i.b].replace(/^(the|a) /, ""))
                .filter((q, i, l) => l.indexOf(q) == i)
                .join(", "),
            ),
          ],
        ]
      : []),
    ["Cause of death", sure],
  ];
}
export { pct, name, an };
