// One life, forty-one years: growth, seasons, goals, death and the story around them.
import * as T from "../lib/three.module.min.js";
import { G } from "./engine.js";
import { AREAS } from "./land.js";
import { prop } from "./rig.js";
import { STAGES, KINDS, YEARS, NOTES, NOTE_ON, PLACES } from "./data.js";
import { Creature, Pool, Spawner } from "./creatures.js";
import { Corner, SHOW } from "./corner.js";
import { Player } from "./player.js";
import { Scent, Tracks, Puffs, Rain, Marks } from "./fx.js";
import { Life } from "./life.js";
import { Hatch } from "./hatch.js";
import { Self } from "./self.js";
import { add as wound, recall, skin } from "./injury.js";
import { clamp, lerp, damp, wrap, ss } from "./util.js";
export const PACE = {
  full: { n: "Long", s: 1800, d: "about 20 hours" },
  mid: { n: "Medium", s: 560, d: "about 7 hours" },
  quick: { n: "Short", s: 230, d: "about 3 hours" },
};
const KEY = "forty-rings-v1",
  area = (id) => AREAS.find((a) => a.id == id),
  place = (id) => PLACES.find((a) => a.id == id),
  R = Math.random;
const PL = {
    liz: "lizards",
    thes: "Thescelosaurus",
    orni: "ornithomimids",
    calf: "young Edmontosaurus",
    edmo: "Edmontosaurus",
    trike: "Triceratops",
    nano: "Nanotyrannus",
    pachy: "Pachycephalosaurus",
    anzu: "Anzu",
    raptor: "Acheroraptor",
    lepto: "Leptoceratops",
    trikej: "young Triceratops",
  },
  ONE = {
    liz: "a lizard",
    thes: "a Thescelosaurus",
    orni: "an ornithomimid",
    calf: "a young Edmontosaurus",
    edmo: "an adult Edmontosaurus",
    trike: "a Triceratops",
    nano: "a Nanotyrannus",
  };
export const stageOf = (y) => STAGES.findIndex((s) => y >= s.y0 && y <= s.y1);
export class Game {
  constructor(E, land, flora, snd, ui) {
    Object.assign(this, {
      E,
      land,
      flora,
      snd,
      ui,
      scene: E.scene,
      list: [],
      herds: new Set(),
      hunters: [],
      huntT: 25,
      solids: [],
      mouse: false,
      mode: "title",
      time: 0,
    });
    this.H = (x, z) => land.H(x, z);
    this.pool = new Pool();
    this.player = new Player(this);
    this.spawner = new Spawner(this);
    this.lab = new Corner(this);
    this.scent = new Scent(land);
    this.tracks = new Tracks(land);
    this.puffs = new Puffs();
    this.rain = new Rain();
    this.marks = new Marks();
    this.life3 = new Life(this);
    this.scene.add(this.scent.group, this.tracks.mesh, this.puffs.mesh, this.rain.mesh, this.marks.mesh);
    this.save = {
      v: 1,
      life: null,
      lives: [],
      o: { q: "auto", vol: 0.8, ms: 1, inv: false, music: true, marks: true },
    };
    try {
      const s = JSON.parse(localStorage.getItem(KEY) || "null");
      if (s && s.v == 1) this.save = { ...this.save, ...s, o: { ...this.save.o, ...s.o } };
    } catch (e) {}
    this.smellT = 0;
    this.danger = 0;
    this.boss = null;
    this.hz = 0;
    this.ev = 40;
  }
  // ---- places
  /** Fixed things in the world: the log, the nest, old skeletons. */
  dress() {
    for (const p of PLACES) {
      const q = prop(
        p.id == "log" ? "log" : p.id == "nest" ? "nest" : "bones",
        p.id == "log" ? 11 : p.id == "nest" ? 2.8 : p.id == "bones4" ? 10 : 8.4,
      );
      const yaw = { log: 0.5, nest: 1.2, bones1: 2, bones2: -0.6, bones3: 0.9, bones4: -1.9 }[p.id],
        L = this.land;
      const y = Math.min(
        L.H(p.x, p.z),
        L.H(p.x + 2, p.z) + 0.25,
        L.H(p.x - 2, p.z) + 0.25,
        L.H(p.x, p.z + 2) + 0.25,
        L.H(p.x, p.z - 2) + 0.25,
      );
      q.position.set(p.x, y - (p.id == "log" ? 0.12 : 0.04), p.z);
      q.rotation.y = yaw;
      this.scene.add(q);
      if (p.id == "log")
        this.solids.push({ x: p.x, z: p.z, yaw, hx: 5.4, hz: 0.95, under: 0.42, over: 1.75 });
    }
  }
  static clear(x, z, small) {
    if ((x - SHOW.x) ** 2 + (z - SHOW.z) ** 2 < (small ? SHOW.r * SHOW.r * 0.55 : SHOW.r * SHOW.r * 12))
      return true;
    for (const p of PLACES) {
      const r = p.id == "log" ? (small ? 4.6 : 14) : p.id == "nest" ? (small ? 2.3 : 6) : small ? 4 : 8;
      if ((x - p.x) ** 2 + (z - p.z) ** 2 < r * r) return true;
    }
    return false;
  }
  // ---- life
  fresh(pace, one) {
    return {
      v: 1,
      year: 0,
      t: 0,
      food: 62,
      rings: [],
      prog: 0,
      done: false,
      notes: {},
      grown: 0,
      x: -2146,
      z: 926,
      yaw: 0.6,
      hp: 1,
      pace,
      one,
      kills: {},
      deaths: 0,
      marks: [],
      fs: 0,
      fn: 0,
      hour: 7.2,
      seen: {},
      scars: 0,
      far: 0,
      start: Date.now(),
      bad: 0,
      inj: [],
    };
  }
  begin(life, isNew) {
    this.life = life;
    this.mode = "play";
    this.free = false;
    for (const c of [...this.list]) this.remove(c);
    this.setStage();
    const p = this.player;
    p.place(life.x, life.z, life.yaw);
    p.hp = p.maxhp * clamp(life.hp, 0.35, 1);
    this.E.hour = life.hour;
    this.E.envT = 0;
    this.boss = null;
    this.qt = 0;
    this.smellT = 0;
    this.danger = 0;
    this.ev = 60;
    this.E.stormT = 0;
    this.need = [];
    this.ui.hint("", 0.01);
    this.setup();
    this.spawner.fill();
    if (isNew) {
      this.note("size");
      if (this.fast) this.card();
      else {
        this.mode = "hatch";
        this.hat = new Hatch(this, place("nest"), () => {
          this.hat = null;
          this.note("egg");
          this.card();
        });
      }
    } else this.ui.touchTip && this.ui.touchTip();
    this.store();
  }
  setStage() {
    const L = this.life,
      s = stageOf(L.year);
    this.player.become(s, this.length());
    this.player.year = L.year;
    this.scar();
  }
  /** Old wounds show on the skin from the year after they happened. */
  scar() {
    const L = this.life,
      r = this.player.rig;
    r.scars(
      this.player.stage < 1
        ? []
        : recall(L)
            .filter((i) => i.y < L.year && i.y >= 4)
            .sort((a, b) => b.s - a.s)
            .map((i) => skin(r.M, i))
            .filter(Boolean)
            .slice(0, 8),
    );
  }
  length() {
    const L = this.life,
      s = STAGES[stageOf(L.year)],
      n = s.y1 - s.y0 + 1;
    return lerp(s.l0, s.l1, clamp((L.grown + clamp(L.t, 0, 1) * 0.8) / n, 0, 1));
  }
  store() {
    const L = this.life,
      p = this.player;
    if (L && this.mode != "title") {
      L.x = p.x;
      L.z = p.z;
      L.yaw = p.yaw;
      L.hp = p.hp / p.maxhp;
      L.hour = this.E.hour;
    }
    try {
      localStorage.setItem(KEY, JSON.stringify(this.save));
    } catch (e) {}
  }
  code() {
    return btoa(unescape(encodeURIComponent(JSON.stringify(this.save))));
  }
  load(code) {
    const s = JSON.parse(decodeURIComponent(escape(atob(code.trim()))));
    if (s.v != 1 || !s.o || !Array.isArray(s.lives)) throw 0;
    this.save = s;
    try {
      localStorage.setItem(KEY, JSON.stringify(s));
    } catch (e) {}
  }
  get goal() {
    return YEARS[this.life.year].g;
  }
  get gate() {
    return !!YEARS[this.life.year].gate;
  }
  get dry() {
    return this.life && this.life.t > 0.58;
  }
  get season() {
    return this.dry ? "Dry season" : "Wet season";
  }
  goalText() {
    const g = this.goal,
      n = g.n || 1,
      L = this.life,
      c = n > 1 ? ` (${Math.min(L.prog | 0, n)}\u00a0of\u00a0${n})` : "";
    switch (g.t) {
      case "small":
        return `Eat ${n} small meals` + c;
      case "eat":
        return (n > 1 ? `Catch and eat ${n} ${PL[g.k]}` : `Catch and eat ${ONE[g.k]}`) + c;
      case "kill":
        return (
          (g.k == "nano"
            ? n > 1
              ? `Beat ${n} Nanotyrannus`
              : "Beat a Nanotyrannus"
            : n > 1
              ? `Bring down ${n} ${PL[g.k]}`
              : `Bring down ${ONE[g.k]}`) + c
        );
      case "hide":
        return `Hide in the ferns until he has gone (${Math.min(100, Math.round(((L.prog || 0) / n) * 100))}%)`;
      case "go":
        return g.a == "log"
          ? L.year > 20
            ? "Go back to the fallen giant"
            : "Find the fallen giant"
          : `Go to the ${area(g.a).n.toLowerCase().replace("sea coast", "coast")}`;
      case "survive":
        return "Stay alive until the rains come";
      case "carcass":
        return (n > 1 ? `Find ${n} carcasses and feed` : "Find the carcass and feed") + c;
      case "notes":
        return (
          `Fill your journal: ${n} notes` + ` (${Math.min(Object.keys(L.notes).length, n)}\u00a0of\u00a0${n})`
        );
      case "win":
        return "Take the fern prairie from the Nanotyrannus" + c;
      case "rexfight":
        return (n > 1 ? `Beat ${n} rivals` : "Beat your rival") + c;
      case "king":
        return "Climb the high ground and beat the old king";
      case "rumble":
        return `Rumble in ${n} different places` + c;
      case "nest":
        return "Go back to where you hatched";
    }
  }
  /** Where the current goal is, if it is somewhere. */
  goalAt() {
    if (!this.life || this.life.done) return null;
    const g = this.goal,
      p = this.player;
    if (g.t == "go") return g.a == "log" ? place("log") : area(g.a);
    if (g.t == "nest") return place("nest");
    if (g.t == "king") return this.boss || { x: -1500, z: -1080 };
    if (g.t == "win") {
      const a = area("prairie");
      return this.need.find((c) => !c.dead && this.list.includes(c)) || a;
    }
    if (g.t == "rexfight" || g.t == "carcass") {
      const c = this.need.find((c) => this.list.includes(c) && (g.t == "carcass" ? !c.fed : !c.dead));
      return c || null;
    }
    if (g.t == "rumble") {
      let b = null,
        d = 1e9;
      for (const a of AREAS)
        if (!this.life.marks.includes(a.id)) {
          const q = Math.hypot(a.x - p.x, a.z - p.z);
          if (q < d) {
            d = q;
            b = a;
          }
        }
      return b;
    }
    if (g.t == "small") {
      let b = null,
        d = 1e9;
      for (const c of this.list)
        if ((c.K.tiny && !c.dead) || (c.dead && c.meat > 0 && !(c.meals >= 3))) {
          const q = c.dist(p) + (c.dead ? 14 : 0);
          if (q < d) {
            d = q;
            b = c;
          }
        }
      return b;
    }
    if (g.t == "eat" || g.t == "kill") {
      let b = null,
        d = 1e9;
      for (const c of this.list)
        if (c.kind == g.k && (!c.dead || (g.t == "eat" && c.meat > 0 && !c.fed && c.mine))) {
          const q =
            c.dist(p) +
            (c.kind == "trike" && c.herd ? 120 : 0) +
            (c.sp >= 1 && p.stage && !c.dead && c.kind != "trike" && c.kind != "nano" ? 70 : 0);
          if (q < d) {
            d = q;
            b = c;
          }
        }
      return b;
    }
    return null;
  }
  /** Called when a year starts. */
  setup() {
    const L = this.life,
      g = this.goal;
    this.need = [];
    this.qt = 2;
    if (g.t == "notes" && Object.keys(L.notes).length >= g.n) setTimeout(() => this.finish(), 0);
    if (L.year < 2)
      for (let i = 0; i < 3; i++) {
        const p = this.player,
          c = this.spawn("sib", p.x + (R() - 0.5) * 3, p.z + (R() - 0.5) * 3, {
            len: 0.75 + L.year * 0.24,
            exact: 1,
          });
        c.keep = true;
        c.st = "follow";
      }
    else for (const c of this.list) if (c.kind == "sib") c.keep = false;
  }
  step1(n = 1) {
    const L = this.life;
    if (L.done) return;
    L.prog = (L.prog || 0) + n;
    if (L.prog >= (this.goal.n || 1)) this.finish();
    else this.ui.dirty = true;
  }
  finish() {
    const L = this.life;
    if (L.done) return;
    L.done = true;
    L.prog = this.goal.n || 1;
    this.snd.play("note");
    this.ui.toast(
      "Goal done",
      "A thick ring this year. From midyear you can hold R to rest until the next.",
      "ok",
    );
    this.store();
  }
  note(k) {
    const L = this.life;
    if (!L || L.notes[k] || !NOTES[k]) return;
    L.notes[k] = Date.now();
    this.ui.toast("New in your journal", NOTES[k][0], "jn");
    this.snd.play("note");
    if (this.goal.t == "notes" && !L.done) {
      L.prog = Object.keys(L.notes).length;
      if (L.prog >= this.goal.n) this.finish();
    }
  }
  ring() {
    const L = this.life,
      f = L.fn ? L.fs / L.fn / 100 : 0.5;
    return {
      q: clamp(0.28 + 0.42 * ss(0.05, 0.62, f) + 0.3 * (L.done ? 1 : 0), 0.2, 1) * (L.bad ? 0.55 : 1),
      y: L.year,
      done: L.done,
      bad: L.bad,
    };
  }
  endYear() {
    const L = this.life;
    L.rings.push(this.ring());
    L.grown += lerp(0.72, 1, L.rings.at(-1).q);
    const s0 = stageOf(L.year);
    if (L.year >= YEARS.length - 1) return this.finale();
    L.year++;
    const s1 = stageOf(L.year);
    if (s1 != s0) L.grown = 0;
    L.t = 0;
    L.prog = 0;
    L.done = false;
    L.fs = L.fn = 0;
    L.bad = 0;
    L.marks = [];
    this.fadeTo(() => {
      for (const c of [...this.list]) if (c.keep || c.K.mood == "hunter") this.remove(c);
      if (L.year == 2) for (const c of [...this.list]) if (c.kind == "sib") this.remove(c);
      this.E.hour = 6.6 + R() * 2;
      this.E.stormT = 0;
      const p = this.player;
      if (s1 != s0) {
        const x = p.x,
          z = p.z,
          y = p.yaw;
        for (const c of [...this.list]) this.remove(c);
        this.setStage();
        p.place(x, z, y);
      } else {
        p.grow(this.length());
        this.scar();
      }
      p.year = L.year;
      p.hp = p.maxhp;
      p.stam = 1;
      p.snap = true;
      L.food = Math.max(L.food, 48);
      if (L.year == 1) this.note("rings");
      if (L.year == 3) this.note("grow");
      this.setup();
      this.snd.play("year");
      this.store();
      this.card(s1 != s0);
    });
  }
  card(stage) {
    this.mode = "card";
    this.mouse = false;
    this.ui.year(this.life, stage || this.life.year == 0, () => {
      this.mode = "play";
      this.ui.show("play");
    });
  }
  fadeTo(f, s = 1.1) {
    if (this.fd) return;
    this.fd = { t: 0, s, f };
  }
  // ---- events from the animals
  pan(x, z) {
    const c = this.E.cam.position,
      e = this.E.cam.matrixWorld.elements,
      dx = x - c.x,
      dz = z - c.z,
      d = Math.hypot(dx, dz);
    return d < 0.5 ? 0 : clamp((dx * e[0] + dz * e[2]) / d, -1, 1) * Math.min(1, d / 6) * 0.8;
  }
  splash(x, z, s = 1) {
    const p = this.player,
      d = Math.hypot(x - p.x, z - p.z);
    if (d > 90) return;
    this.snd.play("splash", s, d, this.pan(x, z));
    this.puffs.emit(x, 0.06, z, Math.round(7 + s * 7), {
      v: 1.1 * s + 0.5,
      up: 1.8 * s + 0.6,
      g: 7,
      s: 0.11 * s + 0.05,
      c: [0.8, 0.9, 0.93],
      a: 0.55,
      t: 0.75,
      e: 0.5,
    });
    this.life3 && this.life3.ring(x, z, s);
  }
  sound(k, c, v = 1) {
    this.snd.play(
      k,
      c.len,
      c === this.player ? 0 : c.dist(this.player) / v,
      c === this.player ? 0 : this.pan(c.x, c.z),
    );
    if (k == "snort" && c.d < 30 && (c.st == "warn" || c.st == "charge" || c.st == "idle") && !c.pair)
      this.ui.hint("It is about to charge. Step aside at the last moment.", 3);
  }
  step(c, l, me) {
    const p = this.player,
      d = me ? 0 : c.dist(p);
    if (d < 90 + c.len * 6) this.snd.play("step", c.len, d, me ? 0 : this.pan(c.x, c.z));
    if (!me && c.len > 7 && d < c.len * 6)
      p.shake = Math.max(p.shake || 0, (1 - d / (c.len * 6)) * (p.len < 3 ? 1.3 : 0.5));
    const yaw = c.yaw,
      x = l.lk ? l.wx : c.x + Math.cos(yaw) * l.F[0] * c.rig.s + Math.sin(yaw) * l.z * c.rig.s,
      z = l.lk ? l.wz : c.z - Math.sin(yaw) * l.F[0] * c.rig.s + Math.cos(yaw) * l.z * c.rig.s;
    if (d < 60 && !c.rig.quad && c.len > 0.8) this.tracks.add(x, z, yaw, c.rig.hip * 0.3);
    if (c.len > 4 && d < 50) {
      const y = this.land.H(x, z);
      if (y < 0.05)
        this.puffs.emit(x, 0.1, z, 5, {
          v: 1.4,
          up: 2,
          g: 6,
          s: 0.12 * c.len ** 0.5,
          c: [0.8, 0.9, 0.9],
          a: 0.5,
          t: 0.7,
          e: 0.5,
        });
      else if (c.v > c.len * 0.6)
        this.puffs.emit(x, y + 0.1, z, 2, {
          v: 0.5,
          up: 0.25,
          s: 0.2 * c.len ** 0.7,
          c: this.dry ? [0.62, 0.5, 0.34] : [0.36, 0.32, 0.22],
          a: this.dry ? 0.13 : 0.06,
          t: 1.4,
        });
    }
  }
  onDeath(c, by) {
    const p = this.player,
      L = this.life;
    if (by !== p) {
      c.natural = true;
      return;
    }
    c.mine = true;
    L.kills[c.kind] = (L.kills[c.kind] || 0) + 1;
    const g = this.goal;
    if (g.t == "kill" && g.k == c.kind) this.step1();
    if (c.kind == "nano" && g.t == "win") this.beat(c);
    if (c.duel && g.t == "rexfight") this.step1();
    if (c.boss) this.crown();
    if (c.kind != "liz" && c.kind != "sib") this.ui.hint("Hold the mouse button to eat", 4);
  }
  drivenOff(c) {
    const g = this.goal;
    if (c.beaten) return;
    c.beaten = true;
    this.ui.toast(c.name, "It has had enough. It’s running.", "ok");
    if (c.kind == "nano" && g.t == "kill" && g.k == "nano") this.step1();
    if (c.kind == "nano" && g.t == "win") this.beat(c);
    if (c.duel && g.t == "rexfight") {
      c.duel = false;
      this.step1();
    }
  }
  beat(c) {
    if (!c.counted) {
      c.counted = true;
      this.step1();
      if (!this.life.done) this.qt = 3;
    }
  }
  crown() {
    if (this.life.done) return;
    this.finish();
    this.note("old");
    this.boss = null;
    this.ui.toast("The high ground is yours", "Press Space to tell everyone.", "ok");
  }
  spotted(c) {
    if (!this.life.seen.h) {
      this.life.seen.h = 1;
      this.ui.hint(
        this.player.stage == 0
          ? "It has seen you. Get into tall ferns and hold C."
          : this.player.stage == 1
            ? "It has seen you. Fight, run, or hide in tall ferns with C."
            : "It has seen you. You are too big to hide now.",
        6,
      );
    }
  }
  lostYou(c) {
    this.ui.hint(this.player.stage < 2 ? "It has lost you." : "It has given up.", 3);
  }
  spawn(k, x, z, o = {}) {
    if (k == "thes" && this.player.stage == 0 && !o.len) o = { ...o, len: 2.1, sp: 0.72 };
    const c = new Creature(this, k, x, z, o);
    this.list.push(c);
    return c;
  }
  /** The old and the lame: slower, and the ones a hunter picks. */
  weak(c) {
    c.weak = true;
    c.sp = 0.76;
    c.hp = c.maxhp *= 0.75;
    return c;
  }
  remove(c) {
    const i = this.list.indexOf(c);
    c.on = false;
    if (i >= 0) {
      this.list.splice(i, 1);
      this.pool.put(c.rig);
    }
    if (this.boss === c) this.boss = null;
  }
  bound(x, z) {
    const S = this.player.S,
      s = this.player.stage;
    const w = area("woods");
    let m = null,
      f = null;
    if (s == 0) {
      const d = Math.hypot(x - w.x, z - w.z);
      if (d > w.r + 20) {
        m = "The woods are the only safe place at your size.";
        f = [((w.x - x) / d) * 7, ((w.z - z) / d) * 7];
      }
    } else {
      for (const a of AREAS)
        if (!S.areas.includes(a.id)) {
          const d = Math.hypot(x - a.x, z - a.z);
          if (d < a.r - 20) {
            const k = s == 1 ? 14 : 12;
            m = a.id == "high" ? "He is up there. You are not big enough yet." : "Not yet. Get bigger first.";
            f = [((x - a.x) / d) * k, ((z - a.z) / d) * k];
            if (a.id == "high" && !(this.bq > 0)) {
              this.bq = 9;
              this.snd.play("rumble", 12, 60);
              this.player.shake = 0.8;
            }
          }
        }
      if (s == 1 && x > 620) {
        m = "Too far from home. Get bigger first.";
        f = [-14, 0];
      }
    }
    if (x > 2760) {
      m = "There is nothing out there but water.";
      f = [-12, 0];
    }
    if (m) {
      this.ui.hint(m, 2.5);
      return f;
    }
    return null;
  }
  cover(x, z, h) {
    return this.flora.cover(x, z, h);
  }
  enemyClose() {
    const p = this.player;
    return this.list.some(
      (c) =>
        !c.dead &&
        (c.st == "hunt" || c.st == "charge" || c.st == "warn") &&
        c.d < p.len * 1.2 + c.len * 0.6 + 2,
    );
  }
  nearCarcass() {
    const p = this.player;
    let b = null,
      m = 1e9;
    for (const c of this.list)
      if (c.dead && c.meat > 0 && !c.K.tiny) {
        const o = c.body(p, (c.near ??= {})),
          q = c.rad * 1.15 + p.len * 0.5 + 0.22;
        if (o.d < q && o.d < m) {
          m = o.d;
          b = c;
        }
      }
    return b;
  }
  eatFrom(c, dt) {
    const L = this.life,
      p = this.player,
      rate = [8, 8, 6.5, 5.5][p.stage] * dt,
      m = Math.min((rate * p.S.eat) / 100, c.meat);
    c.meat -= m;
    c.eaten = (c.eaten || 0) + m;
    L.food = Math.min(100, L.food + (m / p.S.eat) * 100);
    c.rig.blood = Math.min(1.1, 0.7 + (c.eaten / c.food0) * 0.5);
    this.crT = (this.crT || 0) - dt;
    if (this.crT < 0) {
      this.crT = 0.55 + R() * 0.4;
      this.snd.play("crunch");
      c.tug(p, 0.9);
      {
        const e = c.near || c;
        c.rig.feed(e.x, e.z);
      }
      const e = c.near || c,
        y = this.land.H(e.x, e.z) + c.rad * 0.5;
      this.puffs.emit(e.x + (p.x - e.x) * 0.4, y, e.z + (p.z - e.z) * 0.4, 3, {
        v: 0.8,
        up: 1,
        g: 5,
        s: 0.05 * p.len ** 0.6,
        c: [0.28, 0.03, 0.02],
        a: 0.7,
        t: 0.6,
        e: 0.2,
      });
    }
    if (this.goal.t == "small" && !this.life.done) {
      const k = Math.min(3, Math.floor(c.eaten / 9));
      if (k > (c.meals || 0)) {
        c.meals = k;
        this.step1();
        if (k == 3 && !this.life.done)
          this.ui.hint("You’ve had your share of this one. Now catch something that moves.", 4);
      }
    }
    if (!c.fed && c.eaten > Math.min(p.S.eat * 0.16, c.food0 * 0.45)) {
      c.fed = true;
      const g = this.goal;
      if (g.t == "eat" && g.k == c.kind) this.step1();
      if (g.t == "carcass" && c.natural) this.step1();
      if (c.natural) this.note("scav");
      if (c.kind == "thes" || c.kind == "orni") this.note("prey");
      if (p.stage >= 2) this.note("bite");
      if (p.stage >= 1) this.note("lips");
    }
    if (c.meat <= 0) this.ui.hint("Nothing left but bones", 2);
  }
  /** Your bite lands. */
  playerBite() {
    const p = this.player,
      L = this.life;
    let b = null,
      m = 1e9;
    for (const c of this.list) {
      if (c.dead || c.kind == "sib") continue;
      const ty = c.K.tiny,
        d = c.dist(p),
        q =
          p.len * 0.4 +
          Math.max(c.rad * 1.15, c.len * 0.1) +
          0.12 +
          (p.stage == 1 ? 0.45 : 0) +
          (ty ? 0.4 : 0),
        a = Math.abs(wrap(Math.atan2(-(c.z - p.z), c.x - p.x) - p.yaw));
      if (d < q && a < (d < q * 0.6 || ty ? 1.35 : 0.8) && d - (ty ? 0.5 : 0) < m) {
        m = d - (ty ? 0.5 : 0);
        b = c;
      }
    }
    if (!b) return;
    if (b.K.tiny) {
      b.hp = 0;
      const f = b.K.food * (b.len / b.K.len);
      L.food = Math.min(100, L.food + f * (100 / p.S.eat));
      this.snd.play("crunch");
      this.snd.play("hit", 0.5);
      this.remove(b);
      L.kills[b.kind] = (L.kills[b.kind] || 0) + 1;
      if (this.goal.t == "small") this.step1();
      this.note(NOTE_ON[b.kind] || "liz");
      return;
    }
    if (b.kind == "turtle" && p.stage == 0) {
      this.snd.play("step", 1);
      this.ui.hint("Your jaws slide off the shell. Come back when you’re bigger.", 3);
      b.st = "slip";
      b.t = 8;
      return;
    }
    let dmg = p.dmg * (0.88 + R() * 0.24) * (p.stam < 0.1 ? 0.7 : 1);
    if (b.st != "hunt" && b.st != "charge" && b.st != "winded" && !b.hits) {
      dmg *= 1.7;
      this.ui.hint("Ambush. That one hurt.", 2);
    }
    const k = b.hurt(dmg, p);
    this.snd.play(k < 0.3 ? "step" : "hit", p.len);
    if (k < 0.3)
      this.ui.hint(
        b.kind == "anky" || b.kind == "denver"
          ? "You can’t bite through that armour."
          : "You hit the frill. Get to the side, or wait until it is winded.",
        3,
      );
    if (b.atk > 0.52 && k >= 0.3) {
      b.atk = 0;
      b.rig.bite = 0;
      b.cd = 1.2;
      b.back = 0.7;
    }
    const s = (p.P.m / (p.P.m + b.P.m)) * (p.v * 0.8 + 1.6),
      a = Math.atan2(b.z - p.z, b.x - p.x);
    b.kx += Math.cos(a) * s;
    b.kz += Math.sin(a) * s;
    const y = this.land.H(b.x, b.z) + b.rig.hip * 0.8;
    this.puffs.emit(b.x - Math.cos(a) * b.rad, y, b.z - Math.sin(a) * b.rad, 8, {
      v: 1.6,
      up: 1.6,
      g: 7,
      s: 0.045 * p.len ** 0.7,
      c: [0.32, 0.03, 0.02],
      a: 0.8,
      t: 0.6,
      e: 0.2,
    });
    p.shake = Math.max(p.shake || 0, 0.25);
  }
  hitPlayer(d, c, kn) {
    const p = this.player;
    if (p.dead || this.mode != "play") return;
    const e = c.dist(p);
    if (e > c.len * 0.62 + p.len * 0.3) return;
    d *= [0.62, 0.8, 0.85, 1][p.stage];
    p.rig.jolt(c.x - p.x, c.z - p.z, p.yaw, clamp((d / p.maxhp) * 2.6, 0.08, 1));
    p.rig.cut(c.x - p.x, c.z - p.z, p.yaw, 0.05 + 0.05 * Math.min(1, (d / p.maxhp) * 2));
    {
      const q = d / p.maxhp,
        end = p.hp - d <= 0,
        L = this.life;
      if (q > 0.13 || end) {
        const z = (c.x - p.x) * Math.sin(p.yaw) + (c.z - p.z) * Math.cos(p.yaw);
        wound(L, c.kind, 0.25 + q * 1.6, z, end);
        if (!end && p.stage && !L.seen.bone) {
          L.seen.bone = 1;
          this.ui.toast("That went down to the bone", "It heals, but your skeleton won’t forget it.", "warn");
        }
      }
    }
    this.hurt(d, c.kind, c);
    const a = Math.atan2(p.z - c.z, p.x - c.x),
      mr = c.P.m / (c.P.m + p.P.m),
      k = mr * (Math.max(c.v, 0) * 0.9 + (kn > 4 ? 2.4 : 1.6));
    p.kx += Math.cos(a) * k;
    p.kz += Math.sin(a) * k;
    this.snd.play("hit", c.len);
    p.shake = 1.1;
    if (c.kind == "rex" || c.kind == "nano") this.life.scars++;
    if (c.kind == "rex" && p.stage >= 2) this.note("scars");
  }
  /** Running into a tree: the heavier you are, the worse it is. */
  bumped(p, t, hd) {
    const v = p.v * hd;
    p.bump = 0.8;
    p.v *= 0.25;
    this.snd.play("hit", p.len);
    p.shake = Math.max(p.shake || 0, 0.3 + v * 0.07);
    if (p.P.m > 300) this.note("fall");
    if (p.P.m > 300) {
      const q = Math.min(0.12, 0.00055 * v * v * Math.log10(p.P.m)),
        end = p.hp <= p.maxhp * q;
      if (q > 0.085 || end) wound(this.life, "fall", 0.3 + q * 3, R() - 0.5, end);
      this.hurt(p.maxhp * q, "fall");
    }
  }
  hurt(d, by, c) {
    const p = this.player;
    if (p.dead || this.mode != "play") return;
    p.hp -= d;
    p.calm = 0;
    this.hz = Math.min(1, this.hz + 0.25 + (d / p.maxhp) * 1.6);
    if (d > p.maxhp * 0.03) this.snd.play("hurt", p.len);
    if (p.hp <= 0) {
      p.hp = 0;
      this.die(by, c);
    }
  }
  die(by, c) {
    const p = this.player,
      L = this.life;
    p.dead = true;
    p.deadT = 0;
    {
      const s = c ? (p.x - c.x) * Math.sin(p.yaw) + (p.z - c.z) * Math.cos(p.yaw) : R() - 0.5;
      p.rig.fall({ H: this.H, v: p.v, yaw: p.yaw, side: s > 0 ? 1 : -1, shove: [p.kx * 0.6, p.kz * 0.6] });
      p.v = 0;
      p.kx = p.kz = 0;
    }
    L.deaths++;
    L.bad++;
    this.snd.play("die");
    const w =
      {
        nano: "A Nanotyrannus caught you.",
        rex: "A bigger Tyrannosaurus caught you.",
        trike: "A Triceratops ran you through.",
        anky: "An Ankylosaurus broke your leg. You didn’t get up.",
        edmo: "An Edmontosaurus knocked you down.",
        hunger: "You starved.",
        water: "You drowned.",
        croc: "A crocodile was waiting in the shallows.",
        fall: "You hit a tree at full speed. At your weight, a fall can kill.",
      }[by] || "You died.";
    L.by = by;
    L.story = w;
    const on = () => {
      if (L.one) {
        this.archive(false);
        this.toTitle();
        return;
      }
      this.fadeTo(() => this.again(), 0.7);
      this.mode = "play";
      this.ui.show("play");
    };
    setTimeout(
      () => {
        if (this.life !== L || this.mode != "play") return;
        this.mode = "card";
        this.ui.dead(w, L, on, () => {
          const at = {
            by,
            story: w,
            live: true,
            len: p.len,
            sand: this.land.K(4, p.x, p.z) > 0.3 || this.land.H(p.x, p.z) < 1.6,
            after: L.one ? "Done" : "Try the year again",
          };
          this.dig(L, at, on);
        });
      },
      this.fast ? 0 : 2600,
    );
  }
  /** Sixty-seven million years later somebody finds you: you. */
  dig(life, d, done) {
    this.mode = "self";
    this.mouse = false;
    this.self = new Self(this, life, d, () => {
      this.self = null;
      done();
    });
  }
  again() {
    const L = this.life,
      p = this.player,
      s = p.stage;
    for (const c of [...this.list]) this.remove(c);
    const at = s == 0 ? place("nest") : { x: p.x, z: p.z };
    let x = at.x,
      z = at.z;
    if (s)
      for (let i = 0; i < 40; i++) {
        const a = R() * 6.28,
          r = 60 + R() * 90,
          u = at.x + Math.cos(a) * r,
          v = at.z + Math.sin(a) * r;
        if (this.land.H(u, v) > 1.5 && this.land.inside(u, v)) {
          const b = this.land.areaAt(u, v);
          if (b && !p.S.areas.includes(b.id)) continue;
          x = u;
          z = v;
          break;
        }
      }
    L.t = Math.min(L.t, 0.12);
    L.done = false;
    L.prog = 0;
    L.marks = [];
    L.food = 60;
    L.fs = L.fn = 0;
    this.setStage();
    p.place(x + 1.5, z + 1.5, R() * 6);
    p.hp = p.maxhp;
    this.E.hour = 7;
    this.E.stormT = 0;
    this.boss = null;
    this.ev = 60;
    this.setup();
    this.store();
  }
  archive(full) {
    const L = this.life;
    this.save.lives.push({
      by: full ? "" : L.by,
      story: full ? "" : L.story,
      pose: full ? null : L.pose,
      start: L.start,
      inj: recall(L),
      name: L.name || "",
      why: L.why || "",
      len: +this.player.len.toFixed(2),
      t: +clamp(L.t, 0, 1).toFixed(2),
      rings: L.rings,
      years: L.year,
      full,
      kills: L.kills,
      deaths: L.deaths,
      notes: Object.keys(L.notes).length,
      pace: L.pace,
      one: L.one,
      at: Date.now(),
      kept: L.notes,
    });
    this.save.life = null;
    this.life = null;
    this.store();
  }
  finale() {
    const L = this.life;
    this.note("end");
    this.fadeTo(() => {
      this.mode = "end";
      for (const c of [...this.list]) this.remove(c);
      const n = place("nest"),
        p = this.player;
      p.place(n.x - 6.2, n.z + 1.5, 0.25);
      p.rig.sit = 0.75;
      this.E.hour = 17.6;
      this.E.stormT = 0;
      this.free = true;
      this.endT = 0;
      for (let i = 0; i < 4; i++) {
        const c = this.spawn(
          "sib",
          n.x + Math.cos(i * 1.7) * (0.5 + i * 0.25),
          n.z + Math.sin(i * 1.7) * (0.5 + i * 0.2),
          { len: 0.75, exact: 1 },
        );
        c.keep = true;
        c.script = (c, dt) => {
          c.t -= 0;
          c.tv = Math.sin(c.age * 0.7 + i * 2) > 0.75 ? 0.5 : 0;
          const e = Math.hypot(c.x - n.x, c.z - n.z);
          if (e > 2.4) c.ty = Math.atan2(-(n.z - c.z), n.x - c.x);
          else if (c.tv && R() < 0.02) c.ty += R() - 0.5;
          c.rig.look = Math.sin(c.age * 0.9 + i * 2);
          c.rig.lookY = 0.3 + 0.3 * Math.sin(c.age * 0.5 + i);
        };
      }
      this.snd.play("year");
      const fin = (dig) => {
        this.player.rig.sit = 0;
        this.archive(true);
        if (!dig) {
          this.toTitle();
          return this.ui.newLife();
        }
        this.free = false;
        this.titleSet();
        this.dig(this.save.lives.at(-1), { after: "Start again as one of the four" }, () => {
          this.toTitle();
          this.ui.newLife();
        });
      };
      this.ui.end(
        L,
        () => fin(false),
        () => fin(true),
      );
    }, 1.6);
  }
  toTitle() {
    this.mode = "title";
    this.ui.show("title");
    this.titleSet();
  }
  /** The scene behind the title: a grown king in the morning woods. */
  titleSet() {
    for (const c of [...this.list]) this.remove(c);
    this.free = true;
    this.tt = 0;
    const p = this.player;
    if (this.life === undefined || this.life === null) this.life = null;
    p.become(3, 12.2);
    {
      const l = place("log"),
        y = 0.5;
      p.place(l.x + Math.sin(y) * 4.3 - Math.cos(y) * 0.5, l.z + Math.cos(y) * 4.3 + Math.sin(y) * 0.5, y);
    }
    p.year = 36;
    this.E.hour = 8.3;
    this.E.storm = this.E.stormT = 0;
    this.E.envT = 0;
    this.E.fade = 1;
    this.fadeIn = 1;
  }
  // ---- each frame
  smell() {
    if (this.mode != "play" || this.player.dead) return;
    this.smellT = this.smellT > 0 ? 0 : 9;
    if (this.smellT) {
      this.snd.play("sniff");
      this.note("nose");
      this.ensure(true);
    }
  }
  rumble() {
    const p = this.player,
      L = this.life;
    if (this.mode != "play" || p.dead || this.rcd > 0) return;
    const s = p.stage;
    this.rcd = s == 3 ? 5 : 2;
    p.roar = s == 3 ? 0 : 0.5;
    if (s == 0) {
      this.snd.play("chirp");
      for (const c of this.list) if (c.kind == "sib") c.t = -9;
      return;
    }
    if (s < 3) {
      this.snd.play("growl", p.len);
      for (const c of this.list)
        if (c.kind == "nano" && c.d < 22 && p.len > c.len * 1.25 && R() < 0.6) c.flee(p, 6);
      return;
    }
    this.snd.play("rumble");
    this.note("rumble");
    p.shake = 0.5;
    this.puffs.emit(p.x, this.land.H(p.x, p.z) + 0.3, p.z, 16, {
      v: 6,
      up: 0.4,
      s: 0.9,
      c: [0.5, 0.46, 0.34],
      a: 0.16,
      t: 2.2,
    });
    for (const c of this.list) {
      if (c.dead || c.d > 95) continue;
      if (c.K.mood == "flee" || c.K.mood == "herd" || c.kind == "nano") c.flee(p, 8 + R() * 4);
      else if (c.kind == "rex" && !c.boss) c.hunt();
    }
    const a = this.land.areaAt(p.x, p.z);
    if (this.goal.t == "rumble" && !L.done) {
      if (!a)
        this.ui.hint(
          "Nobody holds this bit of country. Rumble inside one of the named places on your map.",
          4,
        );
      else if (L.marks.includes(a.id)) this.ui.hint("They already know, here. Go somewhere else.", 3);
      else {
        L.marks.push(a.id);
        this.ui.toast(a.n, "They heard you.", "ok");
        this.step1();
      }
    }
  }
  at(r0, r1, ok) {
    const p = this.player;
    for (let i = 0; i < 60; i++) {
      const a = R() * 6.283,
        r = r0 + R() * (r1 - r0),
        x = p.x + Math.cos(a) * r,
        z = p.z + Math.sin(a) * r;
      if (!this.land.inside(x, z) || this.land.H(x, z) < 1) continue;
      const b = this.land.areaAt(x, z);
      if (b && !p.S.areas.includes(b.id)) continue;
      if (p.stage == 1 && x > 600) continue;
      if (ok && !ok(x, z, b)) continue;
      return [x, z];
    }
    return null;
  }
  /** Something small and edible right in front of the jaws. */
  snack() {
    const p = this.player;
    let b = null,
      m = 1e9;
    for (const c of this.list)
      if (!c.dead && c.K.tiny) {
        const d = c.dist(p),
          a = Math.abs(wrap(Math.atan2(-(c.z - p.z), c.x - p.x) - p.yaw));
        if (d < 1.25 + p.len * 0.55 && (a < 1.5 || d < p.len * 0.6) && d < m) {
          m = d;
          b = c;
        }
      }
    return b;
  }
  /** A hatchling can't kill much, but it can steal: there is always something dead within reach of its nose. */
  scraps() {
    const p = this.player;
    if (p.stage || this.goal.t == "hide" || this.list.some((c) => c.dead && c.meat > 0 && c.dist(p) < 130))
      return;
    const q = this.at(
      this.life.t < 0.03 && !this.life.year ? 26 : 40,
      this.life.t < 0.03 && !this.life.year ? 38 : 70,
      (x, z) => this.land.slope(x, z, 2) < 0.25 && this.cover(x, z, 1) < 0.5,
    );
    if (!q) return;
    const c = this.spawn(["calf", "thes", "lepto", "trikej"][Math.floor(R() * 4)], q[0], q[1], {
      dead: 1,
      len: 2.2 + R() * 1.5,
      exact: 1,
    });
    c.meat = c.food0 = 70;
    c.keep = true;
    return c;
  }
  /** Makes sure this year's goal can be reached from here. */
  ensure(now) {
    const L = this.life,
      g = this.goal,
      p = this.player;
    if (L.done || p.dead) return;
    const have = this.need.filter((c) => this.list.includes(c) && !c.dead && !c.beaten),
      far = p.stage == 0 ? [34, 60] : [110, 170];
    const add = (k, o, n = 1, r = far) => {
      const q = this.at(...r);
      if (!q) return [];
      const H = n > 1 ? {} : null,
        out = [];
      for (let i = 0; i < n; i++) {
        const c = this.spawn(k, q[0] + (R() - 0.5) * 6 * (i > 0), q[1] + (R() - 0.5) * 6 * (i > 0), {
          herd: H,
          ...o,
        });
        if (H && !i) H.lead = c;
        out.push(c);
      }
      return out;
    };
    if (g.t == "eat" || g.t == "kill") {
      if (!this.goalAt() && (now || this.qt <= 0)) {
        const n = g.k == "orni" ? 4 : g.k == "nano" ? 1 : g.k == "liz" ? 2 : 1;
        const l = add(
          g.k,
          g.k == "trike" ? { hp: KINDS.trike.hp * (L.year < 30 ? 0.8 : 1) } : {},
          n,
          g.k == "liz" ? [8, 20] : far,
        );
        if (g.k == "calf") add("edmo", { herd: l[0] && (l[0].herd = {}) }, 2);
        for (const c of l.slice(0, 1)) if (g.k != "trike" && g.k != "nano" && g.k != "liz") this.weak(c);
        this.qt = 14;
      }
    }
    if (g.t == "carcass" && !this.need.some((c) => this.list.includes(c) && !c.fed) && this.qt <= 0) {
      const k = R() < 0.6 ? "edmo" : "trike",
        q = this.at(180, 300, (x, z) => this.land.K(0, x, z) < 0.75);
      if (q) {
        const c = this.spawn(k, q[0], q[1], { dead: 1 });
        c.keep = true;
        this.need.push(c);
        const n = L.year < 20 ? 1 : 2;
        for (let i = 0; i < n; i++) {
          const s = this.spawn("nano", q[0] + 6 + i * 3, q[1] + 4, {});
          s.st = "feed";
          s.goal = c;
        }
      }
      this.qt = 12;
    }
    if (g.t == "win" && !have.length && this.qt <= 0) {
      const a = area("prairie");
      if (Math.hypot(p.x - a.x, p.z - a.z) < a.r * 0.8) {
        const l = add("nano", { len: 5.4, exact: 1 }, 1, [70, 110]);
        for (const c of l) {
          c.keep = true;
          c.duel = true;
          c.hunt();
          this.need.push(c);
        }
        this.ui.hint("Something is coming through the ferns.", 4);
      }
      this.qt = 2;
    }
    if (g.t == "rexfight" && !have.length && this.qt <= 0 && L.t > 0.04) {
      const l = add(
        "rex",
        {
          len: L.year < 34 ? 9.6 : 11.2,
          exact: 1,
          hp: L.year < 34 ? 620 : 1000,
          dmg: L.year < 34 ? 0.72 : 0.9,
          name: "Rival",
        },
        1,
        [120, 160],
      );
      for (const c of l) {
        c.keep = true;
        c.duel = true;
        this.need.push(c);
      }
      if (l.length) {
        this.snd.play("rumble", 11, 40);
        this.ui.hint("A rumble, not far off. That isn’t the old one. Press E to find him.", 5);
      }
      this.qt = 5;
    }
    if (g.t == "king" && !this.boss) {
      const x = -1500,
        z = -1080,
        d = Math.hypot(p.x - x, p.z - z);
      if (d < 330) {
        const c = this.spawn("rex", x, z, {
          len: 12.6,
          exact: 1,
          hp: 2150,
          dmg: 1.05,
          name: "The old king",
          boss: 1,
        });
        c.keep = true;
        c.rig.u.uTint.value.set("#a89c92");
        this.boss = c;
      }
    }
  }
  /** A hungry animal this size lives off other deaths as much as its own kills. */
  windfall() {
    const L = this.life,
      p = this.player;
    this.wf = (this.wf || 0) - 0.5;
    if (p.stage < 1 || L.food > 40 || this.wf > 0 || p.dead || this.goal.t == "carcass") return;
    if (this.list.some((c) => c.dead && c.meat > p.S.eat * 0.25 && c.dist(p) < 260)) return;
    const q = this.at(90, 170);
    if (!q) return;
    const k = p.stage == 1 ? "calf" : R() < 0.6 ? "edmo" : "trike",
      c = this.spawn(k, q[0], q[1], { dead: 1 });
    c.meat *= 0.6;
    c.fed = true;
    this.wf = 110;
    this.ui.hint("Something has died not far from here. Press E to smell where.", 6);
  }
  /** Things that happen to you rather than because of you. */
  events(dt) {
    const L = this.life,
      p = this.player,
      s = p.stage;
    if (this.goal.t == "hide") {
      let k = this.need[0];
      if (!L.done && (!k || !this.list.includes(k)) && this.qt <= 0 && L.t > 0.05) {
        const a = R() * 6.28,
          x = p.x + Math.cos(a) * 85,
          z = p.z + Math.sin(a) * 85;
        k = this.spawn("rex", x, z, { len: 12.4, exact: 1, name: "The old king" });
        k.keep = true;
        k.rig.u.uTint.value.set("#a89c92");
        k.phase = 0;
        k.script = (c, dt, d) => this.stalk(c, dt, d);
        this.need = [k];
        this.ui.hint("Get into the tall ferns and hold C. Don’t move.", 7);
      }
      if (k && !k.dead && !L.done && k.d < 62 && p.hidden) {
        L.prog = (L.prog || 0) + dt;
        this.ui.dirty = true;
        if (L.prog >= this.goal.n) {
          this.finish();
          k.leave = true;
        }
      }
      return;
    }
    this.ev -= dt;
    if (this.ev > 0 || (this.gate && this.goal.t == "king")) return;
    this.ev = (s == 0 ? 100 : 150) + R() * 110;
    const nHunt = this.list.filter((c) => !c.dead && (c.kind == "nano" || c.kind == "rex" || c.K.wee)).length;
    if (nHunt > 1 || L.t < 0.06) return;
    if (s == 0 && L.year > 1) {
      if (R() < 0.65) {
        const q = this.at(55, 75);
        if (q) {
          const rp = R() < 0.5,
            c = this.spawn(rp ? "raptor" : "nano", q[0], q[1], rp ? {} : { len: 4.6, dmg: 0.75 });
          c.ty = c.yaw = Math.atan2(-(p.z - q[1]), p.x - q[0]);
          c.st = "walk";
          c.t = 9;
        }
      } else {
        const a = R() * 6.28,
          k = this.spawn("rex", p.x + Math.cos(a) * 90, p.z + Math.sin(a) * 90, { len: 12 });
        k.script = (c, dt, d) => this.stalk(c, dt, d);
        k.passing = true;
      }
    } else if (s == 1 || s == 2) {
      const q = this.at(130, 170);
      if (q && R() < (s == 1 ? 0.55 : 0.4)) {
        const c = this.spawn("rex", q[0], q[1], {
          len: s == 1 ? 11 : 10.4,
          hp: s == 1 ? 1e3 : 640,
          dmg: s == 1 ? 1 : 0.75,
        });
        c.ty = c.yaw = Math.atan2(-(p.z - q[1]), p.x - q[0]);
        c.st = "walk";
        c.t = 14;
        this.snd.play("rumble", 11, 50);
      }
    }
  }
  /** A giant walks through the woods, close to where you are. */
  stalk(c, dt, d) {
    const p = this.player;
    c.age += 0;
    if (c.angry) {
      c.ty = Math.atan2(-(p.z - c.z), p.x - c.x);
      c.tv = c.K.run * 0.8;
      c.rig.jaw = 0.2;
      if (d < c.len * 0.5 && c.cd < 0) {
        c.cd = 2.4;
        c.rig.bite = 1;
        c.nb = 0.5;
      }
      if (c.rig.bite > 0) {
        c.rig.bite = Math.max(0, c.rig.bite - dt / 0.6);
        if (c.rig.bite < 0.5 && c.nb) {
          c.nb = 0;
          if (d < c.len * 0.5) this.hitPlayer(c.dmg, c, 5);
        }
      }
      c.lost = (p.hidden && d > 6) || d > 45 ? c.lost + dt : 0;
      if (c.lost > 2.5 || p.dead) {
        c.angry = false;
        c.cd = 9;
      }
      return;
    }
    c.w = c.w || { n: 0 };
    if (!c.w.x || Math.hypot(c.w.x - c.x, c.w.z - c.z) < 6 || c.w.t < 0) {
      c.w.n++;
      const a = R() * 6.28,
        out = c.leave || (c.passing && c.w.n > 3),
        r = out ? 240 : c.w.n == 1 ? 9 : 13 + R() * 22;
      c.w.x = (out ? c.x : p.x) + Math.cos(a) * r;
      c.w.z = (out ? c.z : p.z) + Math.sin(a) * r;
      c.w.t = out ? 200 : 26;
      c.stop = c.w.n > 1 && R() < 0.6 ? 2.5 + R() * 3 : 0;
      if (out) c.keep = false;
    }
    c.w.t -= dt;
    if (c.stop > 0) {
      c.stop -= dt;
      c.tv = 0;
      c.rig.look = damp(c.rig.look, Math.sin(c.age * 0.9) * 1.1, 2, dt);
      c.rig.lookY = damp(c.rig.lookY, -0.35, 2, dt);
    } else {
      c.tv = c.K.walk * 1.15;
      c.ty = Math.atan2(-(c.w.z - c.z), c.w.x - c.x);
      c.rig.look = damp(c.rig.look, Math.sin(c.age * 0.5) * 0.5, 2, dt);
      c.rig.lookY = damp(c.rig.lookY, -0.15, 2, dt);
    }
    if (!p.dead && !p.hidden && d < 30 * p.vis + 4 && c.cd < 0) {
      c.angry = true;
      c.lost = 0;
      this.snd.play("growl", 12, d);
      this.ui.hint("He has seen you. Run for the ferns and hold C.", 4);
    }
  }
  rest(on, dt) {
    const L = this.life,
      p = this.player;
    if (
      on &&
      !p.dead &&
      !this.list.some((c) => !c.dead && (c.st == "hunt" || c.st == "charge" || c.angry) && c.d < 70) &&
      p.swim < 0.3
    ) {
      p.rig.sit = damp(p.rig.sit, 0.8, 3, dt);
      p.v = damp(p.v, 0, 8, dt);
      if (L.done && L.t >= 0.4) {
        this.rt = (this.rt || 0) + dt;
        this.ui.rest(this.rt / 1.6);
        if (this.rt > 1.6) {
          this.rt = 0;
          this.ui.rest(0);
          if (this.goal.t != "survive") this.endYear();
        }
      } else {
        if (L.food > 5) p.hp = Math.min(p.maxhp, p.hp + p.maxhp * 0.035 * dt);
        this.E.hour += dt * 0.35;
        this.ui.hint("Resting. You heal faster while you lie still.", 1);
      }
    } else {
      this.rt = 0;
      this.ui.rest(0);
      p.rig.sit = damp(p.rig.sit, 0, 5, dt);
    }
  }
  update(dt) {
    const E = this.E,
      L = this.life,
      p = this.player,
      m = this.mode;
    this.time += dt;
    G.uTime.value += dt;
    if (this.rcd > 0) this.rcd -= dt;
    if (this.bq > 0) this.bq -= dt;
    if (this.fd) {
      const f = this.fd;
      f.t += dt / f.s;
      if (f.t >= 1 && !f.d) {
        f.d = 1;
        f.f();
      }
      E.fade = f.t < 1 ? ss(0, 1, f.t) : 1 - ss(0, 1, f.t - 1);
      if (f.t >= 2) {
        this.fd = null;
        E.fade = 0;
      }
    } else if (this.fadeIn > 0) {
      this.fadeIn -= dt * 0.45;
      E.fade = ss(0, 1, this.fadeIn);
    }
    const play = m == "play";
    if (m == "pause") return;
    if (m == "self") {
      this.self?.update(dt);
      return;
    }
    this.life3.update(dt);
    if (m == "hatch") {
      this.hat?.update(dt);
      return;
    }
    if (m == "lab") {
      this.lab.update(dt);
      return;
    }
    if (m == "title") {
      this.tt += dt;
      p.yaw = 0.5;
      p.rig.look = Math.sin(this.tt * 0.23) * 0.45;
      p.rig.lookY = 0.05 + 0.1 * Math.sin(this.tt * 0.31);
      p.rig.sit = 0;
      p.rig.v = 0;
      p.rig.crouch = 0;
      p.rig.blood = 0;
      p.rig.update(dt, p.x, (p.y = this.land.H(p.x, p.z)), p.z, p.yaw, this.H, 1);
      const up = ss(1.15, 0.62, innerWidth / innerHeight),
        a = lerp(0.5, 0.43, up) + Math.sin(this.tt * 0.05) * lerp(0.2, 0.12, up),
        d = lerp(13.2, 17, up),
        k = lerp(1.5, 0, up),
        l = lerp(-1.3, 1.5, up),
        c = E.cam;
      c.position.set(p.x + Math.sin(a) * d + k * Math.cos(a), 0, p.z + Math.cos(a) * d - k * Math.sin(a));
      c.position.y = this.land.H(c.position.x, c.position.z) + 1.35;
      c.lookAt(
        p.x + (up ? Math.cos(p.yaw) : Math.cos(a)) * l,
        p.y + lerp(3, 1.2, up),
        p.z - (up ? Math.sin(p.yaw) : Math.sin(a)) * l,
      );
      c.fov = lerp(48, 56, up);
      c.near = 0.1;
      c.updateProjectionMatrix();
      c.updateMatrixWorld();
      G.uFocus.value.set(p.x, p.y + 3, p.z, 2);
      G.uPush.value.set(p.x, p.z, 2.5, p.y);
      G.uFocusY.value = p.y;
      return;
    }
    if (m == "end") {
      this.endT += dt;
      p.rig.sit = 0.75;
      p.rig.v = 0;
      p.rig.look = damp(p.rig.look, -0.35 + 0.2 * Math.sin(this.endT * 0.3), 2, dt);
      p.rig.lookY = -0.45;
      p.rig.update(dt, p.x, (p.y = this.land.H(p.x, p.z)), p.z, p.yaw, this.H, 1);
      for (const c of this.list) c.update(dt);
      const n = place("nest"),
        a = 1.25 + this.endT * 0.018,
        d = 7.4,
        c = E.cam;
      c.position.set(n.x + Math.cos(a) * d, 0, n.z + Math.sin(a) * d);
      c.position.y = this.land.H(c.position.x, c.position.z) + 1.05;
      c.lookAt(n.x - 1.6, this.land.H(n.x, n.z) + 1.7, n.z);
      c.fov = 50;
      c.near = 0.08;
      c.updateProjectionMatrix();
      c.updateMatrixWorld();
      G.uFocus.value.set(n.x, p.y + 1, n.z, 1.4);
      G.uFocusY.value = p.y;
      return;
    }
    if (!L) return;
    if (play) {
      // time, food, growth
      const P = PACE[L.pace].s;
      L.t += dt / P;
      E.hour += ((dt * 24) / 720) * (E.hour % 24 < 5.2 || E.hour % 24 > 19.4 ? 1.9 : 1);
      L.fs += L.food * dt;
      L.fn += dt;
      const run = p.v > p.S.trot * 1.15;
      L.food = Math.max(
        0,
        L.food -
          ((dt * 100) / [480, 620, 780, 950][p.stage]) *
            (this.dry ? 1.3 : 1) *
            (run ? 1.7 : 1) *
            (p.rig.sit > 0.4 ? 0.6 : 1),
      );
      if (L.food <= 0 && !p.dead) {
        this.hung = (this.hung || 0) + dt;
        if (this.hung > 6) {
          p.hp -= p.maxhp * 0.011 * dt;
          if (p.hp <= 0) {
            p.hp = 0;
            this.die("hunger");
          }
        }
        this.ui.hint("You are starving. Eat something, anything.", 2);
      } else this.hung = 0;
      if (!p.dead) {
        const d = p.v * dt;
        L.far += d;
        this.gt = (this.gt || 0) - dt;
        if (this.gt < 0) {
          this.gt = 1;
          const r = p.hp / p.maxhp;
          p.grow(this.length());
          p.hp = r * p.maxhp;
        }
      }
      if (!this.fd && !p.dead) {
        if (L.t >= 1 && this.goal.t == "survive" && !L.done) this.finish();
        if (L.t >= 1 && (L.done || (L.t >= 1.6 && !this.gate))) this.endYear();
        else if (L.t >= 1 && !L.done && !L.seen["l" + L.year]) {
          L.seen["l" + L.year] = 1;
          this.ui.toast(
            "The year is nearly over",
            this.gate ? "You can’t move on until this is done." : "There is still time to do it.",
            "warn",
          );
        }
      }
      if (this.dry && !L.seen.dry) {
        L.seen.dry = 1;
        this.note("seasons");
        this.ui.toast(
          "Dry season",
          "Less to eat, and you get hungry faster. Food gathers near water.",
          "warn",
        );
      }
      this.wt = (this.wt ?? 60) - dt;
      if (this.wt < 0) {
        this.wt = 70 + R() * 150;
        E.stormT = this.dry ? 0 : R() < 0.42 ? 0.75 + R() * 0.25 : 0;
      }
      if (E.storm > 0.7 && R() < dt * 0.05) this.strike();
      this.qt -= dt;
      this.ck = (this.ck || 0) - dt;
      if (this.ck < 0) {
        this.ck = 0.5;
        this.ensure(false);
        this.windfall();
        this.scraps();
        this.watch();
      }
      this.events(dt);
      this.spawner.update(dt);
      this.sv = (this.sv || 0) + dt;
      if (this.sv > 12 && !p.dead) {
        this.sv = 0;
        this.store();
      }
      if (this.boss) {
        const b = this.boss;
        if (!b.dead && b.st != "hunt" && !b.beaten && b.d < 60 && !p.dead) {
          b.duel = true;
          b.hunt();
          this.snd.play("rumble", 12, b.d);
          p.shake = 0.7;
        }
        if (!b.dead && b.hp < b.maxhp * 0.13 && !b.beaten) {
          b.beaten = true;
          b.st = "flee";
          b.t = 60;
          b.fx = p.x;
          b.fz = p.z;
          b.jit = 0;
          b.keep = false;
          this.ui.toast("The old king", "He turns, and walks away. He won’t be back.", "ok");
          this.crown();
        }
      }
    }
    if (play || m == "card") {
      p.update(play ? dt : Math.min(dt, 0.03), play);
      if (play) this.rest(p.keys.KeyR, dt);
    }
    for (let i = this.list.length - 1; i >= 0; i--) {
      const c = this.list[i];
      if (m == "card" && c.d > 60) continue;
      c.update(dt);
      if (c.dead && c.meat <= 0) {
        c.gone = (c.gone || 0) + dt;
        c.rig.pose.position.y -= c.gone * 0.02;
        if (c.gone > 6 && !c.keep) this.remove(c);
      }
    }
    this.smellT = Math.max(0, this.smellT - dt);
    const on = this.smellT > 0;
    E.smell = damp(E.smell, on ? 1 : 0, 4, dt);
    if (on || this.scent.a > 0) {
      const t = [],
        g = this.goalAt();
      if (g) t.push({ x: g.x, z: g.z, c: "#8fe3dc" });
      let f = null,
        fd = 1e9,
        h = null,
        hd = 1e9;
      for (const c of this.list) {
        if (c === g) continue;
        const q = c.dist(p);
        if (
          ((c.dead && c.meat > 0) ||
            (c.K.tiny && !c.dead && p.stage == 0) ||
            (c.K.mood == "flee" && p.stage > 0)) &&
          q < fd
        ) {
          fd = q;
          f = c;
        }
        if (!c.dead && c.K.mood == "hunter" && q < hd) {
          hd = q;
          h = c;
        }
      }
      if (f) t.push({ x: f.x, z: f.z, c: "#a5e6df", w: 0.55 });
      if (h && hd < 200) t.push({ x: h.x, z: h.z, c: "#ff8a3c", w: 0.8 });
      this.scent.update(dt, p, t, on);
    }
    let dg = 0;
    for (const c of this.list)
      if (!c.dead && c.K.mood == "hunter") {
        if (c.st == "hunt" || c.angry) dg = Math.max(dg, 1);
        else if (c.d < 45 && c.len > p.len * 0.8 && c.st != "feed") dg = Math.max(dg, 0.45);
      } else if ((c.st == "charge" || c.st == "warn") && c.d < 30) dg = 1;
    this.danger = damp(this.danger, dg, dg > this.danger ? 5 : 0.7, dt);
    this.hz = Math.max(0, this.hz - dt * 0.9);
    E.hurt = clamp(this.hz + (1 - ss(0.0, 0.35, p.hp / p.maxhp)) * 0.55, 0, 1);
    this.mkT = (this.mkT || 0) - dt;
    const ml = [];
    if (play && this.save.o.marks && !p.dead)
      for (const c of this.list) {
        const d = c.d ?? c.dist(p),
          R1 = c.K.tiny && !c.dead ? (p.stage ? 0 : 11) : c.dead && c.meat > 0 ? 30 + p.len * 3 : 0;
        if (d >= R1 || (c.dead && this.player.eating)) continue;
        ml.push([
          c.x,
          c.y + (c.dead ? Math.max(0.5, c.rig.hip * 0.75) : 0.3) + p.len * 0.06,
          c.z,
          0.95 * ss(R1, R1 * 0.75, d) * ss(p.len * 0.3, p.len * 0.8, d),
        ]);
      }
    this.marks.set(ml, E.cam);
    this.puffs.update(dt);
    this.night = E.hour % 24 < 5.5 || E.hour % 24 > 19.2 ? 1 : 0;
  }
  /** Slow checks: places, notes, first sightings. */
  /** Lightning first, thunder a little later: sound needs about three seconds for a kilometre. */
  strike() {
    this.E.flash = matchMedia("(prefers-reduced-motion:reduce)").matches ? 0.2 : 1;
    setTimeout(() => this.mode != "title" && this.snd.play("thunder"), 500 + Math.random() * 2600);
  }
  watch() {
    const p = this.player,
      L = this.life,
      g = this.goal,
      a = this.land.areaAt(p.x, p.z);
    if (p.dead) return;
    if (a && this.ar !== a.id) {
      this.ar = a.id;
      this.ui.place(a.n);
      const n = { prairie: "plain", swamp: "cypress", burn: "burn", coast: "sea" }[a.id];
      if (n) this.note(n);
      if (a.id == "prairie") setTimeout(() => this.life && this.note("fern"), 9e3);
    } else if (!a) this.ar = null;
    if (g.t == "go" && !L.done) {
      const q = g.a == "log" ? place("log") : area(g.a),
        d = Math.hypot(p.x - q.x, p.z - q.z);
      if (d < (g.a == "log" ? 11 + p.len : q.r * 0.78)) this.finish();
    }
    if (g.t == "nest" && Math.hypot(p.x - place("nest").x, p.z - place("nest").z) < 14 && !L.done) {
      L.done = true;
      this.finale();
    }
    for (const q of PLACES) if (Math.hypot(p.x - q.x, p.z - q.z) < q.r + p.len * 0.6) this.note(q.note);
    for (const c of this.list) {
      if (c.kind == "sib") {
        if (c.d < 4 && L.t > 0.12) this.note("sibs");
        continue;
      }
      const k = NOTE_ON[c.kind];
      if (k && !L.notes[k] && c.d < (p.stage == 0 ? 22 : 45) && (c.kind != "rex" || p.stage > 1)) {
        const v = new T.Vector3(c.x, c.y + c.rig.hip, c.z).project(this.E.cam);
        if (v.z < 1 && Math.abs(v.x) < 0.9 && Math.abs(v.y) < 0.9) this.note(k);
      }
    }
    if (p.stage == 0 && L.t > 0.3) this.note("fluff");
    const mv = (k) => {
      if (!L.notes[k] && !(this.mn > this.time)) {
        this.mn = this.time + 22;
        this.note(k);
      }
    };
    if (p.stage >= 1 && p.v > p.S.run * 0.8) {
      mv("run");
      if (p.stage == 1) mv("young");
    }
    if (p.v > p.S.trot * 0.9 && L.year > 0) mv("toes");
    if (p.stage >= 1 && p.v > p.S.trot && L.t > 0.2) mv("tail");
    if (p.stage >= 1 && Math.abs(p.yr) > 0.8 && p.v > 2) mv("turn");
    if (p.stage >= 2 && p.v > 0.5 && p.v < p.S.walk * 1.15) mv("stroll");
    if (p.stage == 2 && L.t > 0.1) this.note("skin");
    if (p.swim > 0.6 && p.stage >= 1) this.note("swim");
    const F = this.life3;
    if (this.night > 0.7 && F.fire.material.uniforms.on.value > 0.35) mv("glow");
    if (L.t > 0.05 && F.glide.some((q) => q.low > 0 && q.ls > 95 && q.ls < 190)) mv("fly");
    for (const H of this.herds)
      if (H.m && H.m.length > 3 && H.lead.kind == "edmo" && H.lead.d < 70) mv("herd");
    if (this.list.some((c) => c.kind == "trike" && c.st == "spar" && c.d < 80)) mv("spar");
    this.ui.dirty = true;
  }
}
