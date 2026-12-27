// Animal minds: herd life, fleeing, charging, hunting, basking and fighting.
import * as T from "../lib/three.module.min.js";
import { Rig, MODELS } from "./rig.js";
import { KINDS, TABLE } from "./data.js";
import { limits, drive, grade, rexTop, rexWalk, isRex, mass } from "./physics.js";
import { clamp, lerp, damp, wrap, ss, hash, pick } from "./util.js";
import { bank, clash, herdTick } from "./herds.js";
const R = Math.random;
let ID = 1;
export class Creature {
  constructor(g, kind, x, z, o = {}) {
    let K = (this.K = KINDS[kind]);
    this.g = g;
    this.kind = kind;
    this.id = ID++;
    this.x = x;
    this.z = z;
    this.yaw = o.yaw ?? R() * 6.28;
    this.len = (o.len || K.len) * (o.exact ? 1 : 0.9 + R() * 0.2);
    const q = this.len / K.len;
    this.maxhp = this.hp = (o.hp || K.hp) * q ** 1.5;
    this.dmg = (K.dmg || 0) * (o.dmg || 1);
    this.meat = K.food * q ** 1.6;
    this.food0 = this.meat;
    this.P = limits(kind, this.len);
    this.rig = g.pool.get(K.m, this.len, pick(R(), K.tint), this.P.m);
    if (isRex(kind)) K = this.K = { ...K, run: rexTop(this.len), walk: rexWalk(this.len, this.rig.hip) };
    this.yr = 0;
    this.rad = this.rig.hip * (this.rig.quad ? 0.62 : 0.34);
    this.st = "idle";
    this.t = R() * 4;
    this.v = 0;
    this.tv = 0;
    this.ty = this.yaw;
    this.tired = 0;
    this.alert = 0;
    this.cd = 1;
    this.lost = 0;
    this.on = true;
    this.herd = ["flee", "herd", "brute"].includes(K.mood) && !o.dead ? o.herd || {} : null;
    this.herd0 = o.herd || null;
    if (this.herd) {
      (this.herd.m ??= []).push(this);
      this.herd.lead ??= this;
      g.herds.add(this.herd);
    }
    this.weak = false;
    this.name = o.name || K.n;
    this.boss = !!o.boss;
    this.script = o.script || null;
    this.home = [x, z];
    this.y = g.land.H(x, z);
    this.rig.float = K.mood == "diver";
    this.air = false;
    this.fr = 0;
    this.age = 0;
    this.sp = o.sp || 1;
    this.kx = this.kz = 0;
    this.hits = 0;
    g.scene.add(this.rig.root);
    this.rig.blood = 0;
    if (o.dead) {
      this.hp = 0;
      this.st = "dead";
      this.rig.v = 0;
      this.rig.update(0.02, x, this.y, z, this.yaw, g.H, 1);
      this.rig.fall({ H: g.H, yaw: this.yaw }).settle();
      this.lie();
      this.rig.blood = this.rig.u.uBlood.value = 0.85;
      this.rig.cut(R() - 0.5, R() - 0.5, 0, 0.12);
      this.rig.cut(this.len * 0.3, R() - 0.5, 0, 0.07);
      this.natural = true;
    }
  }
  /** A body lies where it came to rest, not where it was standing. */
  lie() {
    const a = this.rig.limp.axis((this.ax ??= {}));
    this.x = a.x;
    this.z = a.z;
    this.yaw = a.yaw;
    this.y = this.g.land.H(a.x, a.z);
  }
  get dead() {
    return this.hp <= 0;
  }
  dist(p) {
    return Math.hypot(p.x - this.x, p.z - this.z);
  }
  /** Nearest point on the body, for eating it or bumping into it. */
  body(p, o = {}) {
    const c = Math.cos(this.yaw),
      s = -Math.sin(this.yaw),
      t = clamp((p.x - this.x) * c + (p.z - this.z) * s, -this.len * 0.32, this.len * 0.36);
    o.x = this.x + c * t;
    o.z = this.z + s * t;
    o.d = Math.hypot(p.x - o.x, p.z - o.z);
    return o;
  }
  hurt(d, from, o = {}) {
    if (this.dead) return 0;
    const K = this.K,
      p = this.g.player;
    let m = 1;
    const a = Math.abs(wrap(Math.atan2(-(from.z - this.z), from.x - this.x) - this.yaw));
    if (this.kind == "anky") m = 0.12;
    else if (this.kind == "denver") m = 0.2;
    else if (this.kind == "trike" || this.kind == "toro") m = this.st == "winded" ? 1.9 : a < 0.7 ? 0.22 : 1;
    else if (this.kind == "edmo") m = 1;
    this.hp -= d * m;
    this.hits++;
    this.slow = 1.3;
    this.rig.blood = clamp(1 - this.hp / this.maxhp, 0.25, 0.9);
    this.rig.jolt(from.x - this.x, from.z - this.z, this.yaw, clamp(((d * m) / this.maxhp) * 2.6, 0.06, 1));
    if (m >= 0.3)
      this.rig.cut(
        from.x - this.x,
        from.z - this.z,
        this.yaw,
        0.055 + 0.05 * clamp((d * m) / this.maxhp, 0, 1),
      );
    this.alert = 12;
    this.rig.swing = (R() - 0.5) * 0.5;
    if (this.hp <= 0) this.die(from);
    else {
      if (K.mood == "flee" || K.tiny || K.mood == "herd" || K.mood == "sib") this.flee(from, 7);
      else if (K.mood == "brute") {
        if (this.st != "charge" && this.st != "winded" && this.st != "warn") {
          if (!this.busy()) {
            this.st = "warn";
            this.t = 1.15;
          } else this.cd = 2;
        }
      } else if (K.mood == "croc") {
        this.st = "slip";
        this.t = 30;
      } else if (this.st != "run" && from === this.g.player) this.hunt();
      else if (from !== this.g.player) this.flee(from, 5);
      if (this.herd)
        for (const c of this.g.list)
          if (c.herd === this.herd && c !== this && !c.dead && c.K.mood != "brute") c.flee(from, 6 + R() * 3);
    }
    return m;
  }
  die(by) {
    this.hp = 0;
    this.st = "dead";
    this.t = 0;
    const s =
      by && by.x != null
        ? (this.x - by.x) * Math.sin(this.yaw) + (this.z - by.z) * Math.cos(this.yaw)
        : R() - 0.5;
    this.rig.fall({
      H: this.g.H,
      v: this.v,
      yaw: this.yaw,
      side: s > 0 ? 1 : -1,
      shove: [this.kx * 0.5, this.kz * 0.5],
    });
    this.v = 0;
    this.kx = this.kz = 0;
    this.g.onDeath(this, by);
  }
  /** Something bites into the body and pulls: the lighter the body, the more it moves. */
  tug(o, k = 1) {
    const L = this.rig.limp;
    if (!L) return;
    const c = Math.cos(o.yaw),
      s = -Math.sin(o.yaw),
      q = clamp(((o.P?.m || 1) / this.P.m) * 1.6, 0, 1) * k * Math.sqrt(this.len) * 0.55;
    if (q < 0.12) return;
    L.tug(o.x + c * o.len * 0.42, o.z + s * o.len * 0.42, -c + (R() - 0.5) * 0.9, -s + (R() - 0.5) * 0.9, q);
    this.settled = false;
  }
  flee(from, t = 6) {
    if (this.dead) return;
    this.st = "flee";
    this.t = t;
    this.from = from.K ? from : null;
    this.fx = from.x;
    this.fz = from.z;
    this.jit = (R() - 0.5) * 0.9;
  }
  hunt(o) {
    this.st = "hunt";
    this.t = 0;
    this.lost = 0;
    this.prey = o || this.g.player;
  }
  /** How far this animal can notice the player right now. */
  sees() {
    const p = this.g.player;
    return this.K.see * p.vis * (this.alert > 0 ? 1.35 : 1);
  }
  update(dt) {
    const g = this.g,
      p = g.player,
      K = this.K,
      rig = this.rig;
    this.age += dt;
    this.t -= dt;
    this.cd -= dt;
    this.alert -= dt;
    const d = this.dist(p);
    this.d = d;
    if (this.dead) {
      const L = rig.limp;
      if (this.settled && L.asleep && Math.abs(rig.u.uBlood.value - (rig.blood || 0)) < 0.01) return;
      if (!L.asleep && this.d > 170) L.settle();
      rig.update(dt);
      this.lie();
      this.settled = L.asleep;
      return;
    }
    this.tv = 0;
    let turn = 9;
    const see = this.sees(),
      big = p.len / this.len;
    const rs = this.st == "idle" && this.herd ? this.rest || 0 : 0;
    rig.sit = damp(rig.sit, rs, rs > rig.sit ? 1.1 : 3.2, dt);
    this.rest = 0;
    const eyes = () => {
      if (d > 70) return;
      rig.look = damp(
        rig.look,
        clamp(wrap(Math.atan2(-(p.z - this.z), p.x - this.x) - this.yaw), -1.2, 1.2),
        4,
        dt,
      );
    };
    if (this.script) this.script(this, dt, d);
    else if (K.mood == "tiny") this.scurry(dt, d);
    else if (K.mood == "mammal") this.forage(dt, d);
    else if (K.mood == "croc") this.lurk(dt, d);
    else if (K.mood == "turtle") this.bask(dt, d);
    else if (K.mood == "bird") {
      if (this.perch(dt, d)) return;
    } else if (K.mood == "diver") {
      this.dive(dt, d);
      return;
    } else
      switch (this.st) {
        case "idle":
        case "walk":
          this.graze(dt, d, see, big);
          break;
        case "spar":
          if ((this.scared(big) && d < see * 0.8) || this.threat()) {
            this.st = "idle";
            break;
          }
          clash(this, dt, g);
          break;
        case "stalk":
        case "chase":
          this.chase(dt, d, see);
          turn *= 1.15;
          break;
        case "alert":
          eyes();
          rig.eat = damp(rig.eat, 0, 6, dt);
          if (d < see * 0.62 && this.scared(big)) this.flee(p);
          else if (this.t < 0) {
            this.st = "idle";
            this.t = 2;
          }
          break;
        case "flee": {
          const a =
            Math.atan2(-(this.z - this.fz), this.x - this.fx) +
            this.jit +
            Math.sin(this.age * 1.7 + this.id) * 0.35 * (this.len < 4 ? 1 : 0.4);
          this.ty = a;
          this.tired += dt;
          this.tv =
            K.run *
            this.sp *
            (this.tired > 9 ? 0.74 : 1) *
            (this.hp < this.maxhp * 0.45 ? 0.72 : 1) *
            (this.slow > 0 ? 0.5 : 1);
          this.slow -= dt;
          turn *= 1.5;
          rig.look *= 0.9;
          if (this.from && !this.from.dead && this.from.on && this.from.st == "chase") {
            this.fx = this.from.x;
            this.fz = this.from.z;
            if (this.from.dist(this) < 40) this.t = Math.max(this.t, 1);
          } else if (d < see * 1.5 && this.scared(big)) {
            this.fx = p.x;
            this.fz = p.z;
            this.t = Math.max(this.t, 1.5);
          }
          if (this.t < 0) {
            this.st = "alert";
            this.t = 3;
            if (this.herd) this.herd.t = Math.min(this.herd.t ?? 0, 20);
          }
          if (this.kind == "pachy" && d < 4.5 && this.cd < 0 && !p.dead && p.len > 1.8 && p.len < 8.5) {
            this.st = "charge";
            this.t = 2.6;
            this.cd = 9;
            g.sound("snort", this);
            break;
          }
          if (this.kind == "edmo" && d < this.len * 0.62 && this.cd < 0 && !p.dead && p.len > 3) {
            const back = Math.abs(wrap(Math.atan2(-(p.z - this.z), p.x - this.x) - this.yaw));
            if (back > 1.9) {
              this.cd = 3.2;
              this.swipe = 0.55;
            }
          }
          break;
        }
        case "warn":
          eyes();
          rig.low = damp(rig.low, 1, 5, dt);
          this.ty = Math.atan2(-(p.z - this.z), p.x - this.x);
          turn = 9;
          if (this.t < 0) {
            if (d < (this.hits ? 46 : 19) && !p.dead && !this.busy()) {
              this.st = "charge";
              this.t = 5;
              g.sound("snort", this);
            } else {
              this.st = "idle";
              this.t = 2;
            }
          }
          break;
        case "charge":
          rig.low = 1;
          this.ty = Math.atan2(-(p.z - this.z), p.x - this.x);
          turn = this.kind == "pachy" ? 2.6 : 0.42;
          this.tv = K.run;
          if (d < this.len * 0.45 + p.len * 0.18 && Math.abs(wrap(this.ty - this.yaw)) < 0.75) {
            g.hitPlayer(this.dmg * (0.35 + 0.65 * clamp(this.v / 7, 0, 1)), this, 9);
            this.st = "winded";
            this.t = this.kind == "pachy" ? 1.2 : 4;
          } else if (
            this.t < 0 ||
            (this.kind != "pachy" && this.v > 2.5 && Math.abs(wrap(this.ty - this.yaw)) > 1.15)
          ) {
            this.st = "winded";
            this.t = 4.4;
          }
          break;
        case "winded":
          rig.low = damp(rig.low, 0.25, 3, dt);
          rig.breath = 2.4;
          if (this.t < 0) {
            rig.breath = 1;
            if (this.hp < this.maxhp * 0.3 || this.kind == "pachy") this.flee(p, 14);
            else {
              this.st = "warn";
              this.t = 1.1;
            }
          }
          break;
        case "club":
          rig.look *= 0.9;
          this.ty = Math.atan2(-(p.z - this.z), p.x - this.x) + Math.PI * 0.86;
          turn = 9;
          if (this.t < 0.35 && !this.done) {
            this.done = 1;
            this.swipe = 0.4;
          }
          if (this.t < 0) {
            this.st = "idle";
            this.t = 1;
          }
          break;
        case "hunt":
          this.hunting(dt, d, see, big, eyes);
          if (this.st == "hunt") turn *= 1.15;
          break;
        case "feed": {
          const c = this.goal;
          if (!c || c.meat <= 0 || !g.list.includes(c)) {
            this.st = "idle";
            break;
          }
          const e = this.dist(c);
          if (e > c.rad + this.len * 0.3) {
            this.ty = Math.atan2(-(c.z - this.z), c.x - this.x);
            this.tv = K.walk * 2.2;
          } else {
            rig.eat = damp(rig.eat, 1, 3, dt);
            c.meat -= dt * 2;
            if (R() < dt * 0.9) {
              c.tug(this);
              c.rig.feed(
                this.x + Math.cos(this.yaw) * this.len * 0.4,
                this.z - Math.sin(this.yaw) * this.len * 0.4,
              );
            }
            if (d < 14 && !p.dead && p.len < this.len * 1.35) {
              this.hunt();
            } else if (d < 16 && p.len >= this.len * 1.35) this.flee(p);
          }
          break;
        }
        case "follow":
          this.follow(dt, d);
          break;
      }
    if (this.swipe > 0) {
      this.swipe -= dt;
      rig.swing = Math.sin((0.55 - this.swipe) * 9) * 1.15;
      if (this.swipe < 0.25 && !this.swept) {
        this.swept = 1;
        if (
          d < this.len * 0.6 + p.len * 0.15 &&
          Math.abs(wrap(Math.atan2(-(p.z - this.z), p.x - this.x) - this.yaw)) > 1.3
        )
          g.hitPlayer(this.dmg, this, 7);
      }
    } else {
      this.swept = 0;
      rig.swing = damp(rig.swing, 0, 4, dt);
    }
    this.move(dt, turn);
    const near = d < 130;
    rig.thin(d > 40 + this.len * 4);
    if (rig.fur) rig.fur.visible = d < (g.E.q == "high" ? 48 : g.E.q == "medium" ? 30 : 14);
    this.fr++;
    const skip = d > 150 ? 4 : d > 75 ? 2 : 1;
    this.acc = (this.acc || 0) + dt;
    if (this.fr % skip == 0) {
      rig.v = this.v;
      rig.turn = damp(rig.turn, this.tr || 0, 12, dt * skip);
      rig.update(this.acc, this.x, this.y, this.z, this.yaw, near ? g.H : null, near ? 1 : 0);
      this.acc = 0;
      if (near && this.len > 3) for (const l of rig.steps) g.step(this, l);
    }
  }
  /** Only one of a group comes at you at a time. */
  busy() {
    return this.g.list.some(
      (c) =>
        c !== this &&
        c.kind == this.kind &&
        !c.dead &&
        (c.st == "charge" || c.st == "winded" || c.st == "warn") &&
        c.d < 60,
    );
  }
  scared(big) {
    const p = this.g.player;
    if (p.dead) return false;
    const m = this.K.mood;
    return this.K.tiny
      ? 1
      : m == "flee"
        ? p.len > 1.8 && big > 0.42
        : m == "herd"
          ? p.len > 5 && big > 0.5
          : false;
  }
  /** The nearest hunter this animal should worry about. */
  threat() {
    if (this.K.mood == "brute" || this.kind == "sib") return null;
    for (const h of this.g.hunters) {
      if (h === this || h.dead || !h.on) continue;
      const e = this.dist(h);
      if (
        h.st == "chase"
          ? (h.prey === this && e < 34) || (e < this.K.see * 0.55 && h.len > this.len * 0.5)
          : e < h.len * (h.st == "feed" ? 1.2 : h.st == "stalk" ? 0.9 : 1.6) && h.len > this.len * 0.62
      )
        return h;
    }
    return null;
  }
  graze(dt, d, see, big) {
    const g = this.g,
      p = g.player,
      rig = this.rig,
      K = this.K;
    rig.low = damp(rig.low, 0, 2, dt);
    this.tired = Math.max(0, this.tired - dt * 1.5);
    if (this.scared(big) && d < see) {
      if (d < see * 0.55 || p.speed > p.S.run * 0.6) this.flee(p, 5 + R() * 3);
      else {
        this.st = "alert";
        this.t = 2.5 + R() * 2;
        g.sound("call", this);
      }
      if (this.herd)
        for (const c of g.list)
          if (c.herd === this.herd && c.st != "flee" && !c.dead) {
            if (this.st == "flee") c.flee(p, 5 + R() * 3);
            else {
              c.st = "alert";
              c.t = 3;
            }
          }
      return;
    }
    const th = (this.thT = (this.thT || 0) - dt) < 0 ? ((this.thT = 0.3), this.threat()) : null;
    if (th) {
      this.flee(th, 5 + R() * 3);
      if (R() < 0.4) g.sound("call", this);
      if (this.herd)
        for (const c of this.herd.m) if (c !== this && c.st != "flee" && !c.dead) c.flee(th, 4 + R() * 3);
      return;
    }
    if (K.mood == "brute" && !p.dead && p.len > 2.6) {
      if (this.kind == "anky") {
        if (d < this.len * 0.75 && this.cd < 0) {
          this.st = "club";
          this.t = 0.9;
          this.done = 0;
          this.cd = 2.6;
          return;
        }
      } else if (d < 15 && this.cd < 0 && !this.busy()) {
        this.st = "warn";
        this.t = 1.7;
        this.cd = 5;
        g.sound("snort", this);
        return;
      }
    }
    if (K.mood == "hunter") {
      this.prowl(dt, d, see, big);
      if (this.st != "idle" && this.st != "walk") return;
    }
    if (K.mood == "sib") {
      this.st = "follow";
      return;
    }
    if (this.herd) {
      this.job(dt, d);
      return;
    }
    if (this.t < 0) {
      if (this.st == "idle" && R() < 0.7) {
        this.st = "walk";
        this.t = 5 + R() * 9;
        this.ty = this.yaw + (R() - 0.5) * 1.7;
      } else {
        this.st = "idle";
        this.t = 2 + R() * 6;
      }
    }
    if (this.st == "walk") {
      this.tv = K.walk;
      rig.eat = damp(rig.eat, 0, 3, dt);
    } else rig.eat = damp(rig.eat, 0, 1.6, dt);
    rig.look = damp(rig.look, Math.sin(this.age * 0.37 + this.id * 2) * 0.7 * (1 - rig.eat), 1.5, dt);
    rig.lookY = damp(rig.lookY, -0.12 + 0.16 * Math.sin(this.age * 0.6 + this.id), 1.5, dt);
  }
  /** This animal's own part in what its herd is doing right now. */
  job(dt, d) {
    const H = this.herd,
      S = this.slot,
      rig = this.rig,
      K = this.K,
      len = this.len;
    if (this.yield > 0) {
      this.yield -= dt;
      this.tv = K.walk * 1.6;
      this.st = "walk";
      rig.eat = damp(rig.eat, 0, 4, dt);
      return;
    }
    if (!S) {
      rig.eat = damp(rig.eat, 1, 1.6, dt);
      return;
    }
    const e = Math.hypot(S.x - this.x, S.z - this.z),
      go = H.st == "travel" || H.st == "drink",
      young = len < H.lead.len * 0.62;
    let eat = 0,
      look = Math.sin(this.age * 0.37 + this.id * 2) * 0.55,
      up = 0;
    if (
      this.mov
        ? e > Math.max(0.3, len * 0.12)
        : e > len * (H.st == "travel" ? 0.22 : H.st == "drink" ? 0.3 : young ? 0.7 : 0.85)
    ) {
      this.mov = true;
      const a = Math.atan2(-(S.z - this.z), S.x - this.x);
      if (rig.sit < 0.25) {
        this.ty = e < len * 0.5 && go && this.v > 0.2 && Math.abs(wrap(a - this.yaw)) > 1.6 ? this.yaw : a;
        this.tv = clamp(e * 0.7, K.walk * 0.45, K.walk * (e > len * 3 ? 2.1 : 1.35));
      }
      this.st = "walk";
      look *= 0.5;
    } else {
      this.mov = false;
      this.st = "idle";
      if (H.st == "graze" || H.st == "travel") {
        eat = H.st == "graze" && Math.sin(this.age * 0.23 + this.id) > -0.4 ? 1 : 0;
        if (this.t < 0) {
          this.t = 5 + R() * 10;
          this.ty = this.yaw + (R() - 0.5) * 1.3;
          if (R() < 0.05 && d < 90) this.g.sound(this.kind == "edmo" ? "honk" : "call", this, 0.6);
        }
        up = eat ? 0 : 0.12;
      } else if (H.st == "drink") {
        this.ty = Math.atan2(-H.w.dz, H.w.dx);
        eat = Math.sin(this.age * 0.33 + this.id * 1.7) > -0.5 ? 1 : 0;
        up = 0.15;
        if (eat && d < 40 && R() < dt * 0.5) {
          const q = len * 0.42;
          this.g.puffs.emit(this.x + Math.cos(this.yaw) * q, 0.08, this.z - Math.sin(this.yaw) * q, 2, {
            v: 0.4,
            up: 0.5,
            g: 4,
            s: 0.05 * len ** 0.5,
            c: [0.75, 0.85, 0.88],
            a: 0.4,
            t: 0.5,
            e: 0.4,
          });
        }
      } else {
        this.dz = (this.dz ?? 3) - dt;
        const guard = this === H.lead && H.m.length > 1;
        if (this.dz < 0 && !guard) this.rest = 0.92;
        look *= guard ? 1.5 : 0.35;
        up = guard ? 0.2 : -0.15;
      }
    }
    rig.eat = damp(rig.eat, eat, this.mov ? 4 : 1.5, dt);
    rig.look = damp(rig.look, look * (1 - rig.eat), 1.5, dt);
    rig.lookY = damp(rig.lookY, up * (1 - rig.eat), 1.5, dt);
  }
  /** Small cold-blooded animals dash a short way, then freeze. They need the sun to get going, so mornings are easy. */
  scurry(dt, d) {
    const p = this.g.player,
      K = this.K,
      rig = this.rig,
      h = this.g.E.hour % 24,
      warm = this.kind == "frog" ? 1 : lerp(0.55, 1, ss(6.5, 11.5, h) * ss(20, 17.5, h));
    this.warm = warm;
    const hu =
      (this.thT = (this.thT || 0) - dt) < 0
        ? ((this.thT = 0.25),
          this.g.hunters.find((c) => c.st == "chase" && c.prey === this && this.dist(c) < 3))
        : null;
    if (hu && this.st != "flee") {
      this.st = "flee";
      this.fx = hu.x;
      this.fz = hu.z;
      this.t = 0.8;
      this.jit = 0;
      this.cd = 2;
    }
    const near = d < K.see * lerp(0.55, 1.15, p.noise) * (p.crouch > 0.5 ? 0.6 : 1);
    if (this.st != "flee" && this.cd < 0 && near && !p.dead) {
      this.st = "flee";
      this.fx = p.x;
      this.fz = p.z;
      this.t = 0.55 + R() * 0.55;
      this.jit = (R() - 0.5) * 1.6;
      this.cd = 2.8 + R() * 1.6;
    }
    if (this.kind == "frog" && this.st == "flee" && this.g.land.H(this.x, this.z) < -0.02) {
      this.g.splash(this.x, this.z, 0.35);
      this.g.remove(this);
      return;
    }
    if (this.st == "flee") {
      this.ty = Math.atan2(-(this.z - this.fz), this.x - this.fx) + this.jit;
      this.tv = K.run * warm;
      if (this.t < 0) {
        this.st = "alert";
        this.t = 2 + R() * 2.5;
      }
    } else if (this.st == "walk") {
      this.tv = K.walk * warm;
      if (this.t < 0) {
        this.st = "idle";
        this.t = 3 + R() * 8;
      }
    } else if (this.t < 0) {
      if (R() < 0.55) {
        this.st = "walk";
        this.t = 0.8 + R() * 1.8;
        this.ty = this.yaw + (R() - 0.5) * 2.6;
      } else this.t = 2 + R() * 4;
      if (this.st == "alert") this.st = "idle";
    }
    rig.look = damp(
      rig.look,
      Math.sin(this.age * 0.8 + this.id * 2) * 0.55 * (this.st == "flee" ? 0 : 1),
      5,
      dt,
    );
  }
  /** A furry animal out after dark: short walks, a lot of digging, and a dash for its hole. */
  forage(dt, d) {
    const g = this.g,
      p = g.player,
      K = this.K,
      rig = this.rig,
      near = d < K.see * lerp(0.5, 1.1, p.noise) * (p.crouch > 0.5 ? 0.55 : 1) && !p.dead;
    if (this.st != "flee" && (near || g.hunters.some((c) => c.st == "chase" && c.prey === this))) {
      this.st = "flee";
      this.t = 2.6;
      const a = Math.atan2(this.z - p.z, this.x - p.x) + (R() - 0.5) * 0.8;
      this.hx = this.x + Math.cos(a) * 7;
      this.hz = this.z + Math.sin(a) * 7;
      g.sound("squeak", this);
    }
    if (this.st == "flee") {
      this.ty = Math.atan2(-(this.hz - this.z), this.hx - this.x);
      this.tv = K.run;
      rig.eat = damp(rig.eat, 0, 8, dt);
      if (this.t < 0 || Math.hypot(this.hx - this.x, this.hz - this.z) < 0.6) {
        if (d < 40)
          g.puffs.emit(this.x, this.y + 0.08, this.z, 6, {
            v: 0.8,
            up: 0.7,
            g: 3,
            s: 0.13,
            c: [0.26, 0.19, 0.12],
            a: 0.35,
            t: 0.8,
          });
        g.remove(this);
      }
      return;
    }
    if (this.t < 0) {
      if (this.st == "walk") {
        this.st = "idle";
        this.t = 3 + R() * 7;
      } else {
        this.st = "walk";
        this.t = 1.5 + R() * 3;
        this.ty = this.yaw + (R() - 0.5) * 2.2;
      }
    }
    if (this.st == "walk") this.tv = K.walk;
    rig.eat = damp(rig.eat, this.st == "idle" && Math.sin(this.age * 0.7 + this.id) > -0.3 ? 1 : 0, 3, dt);
    rig.look = damp(rig.look, Math.sin(this.age * 0.9 + this.id) * 0.8 * (1 - rig.eat), 4, dt);
  }
  /** Crocodiles: belly on the bank, mouth open, until something comes too close. Then the water, and patience. */
  lurk(dt, d) {
    const g = this.g,
      p = g.player,
      L = g.land,
      K = this.K,
      rig = this.rig,
      y = L.H(this.x, this.z),
      wet = y < -0.3;
    this.w ??= bank(L, this.x, this.z, 70);
    const w = this.w;
    if (!w) {
      this.tv = 0;
      return;
    }
    if (this.st == "idle" || this.st == "walk") {
      this.st = "bask";
      this.t = 40 + R() * 80;
    }
    const small = !p.dead && p.len < 3.4,
      shore = L.H(p.x, p.z) < 1.1,
      reach = wet ? 5 : 3.6;
    if (
      this.st != "lunge" &&
      this.cd < 0 &&
      small &&
      shore &&
      d < reach &&
      Math.abs(wrap(Math.atan2(-(p.z - this.z), p.x - this.x) - this.yaw)) < (wet ? 3.2 : 1.2)
    ) {
      this.st = "lunge";
      this.t = 0.95;
      this.bit = 0;
      g.sound("hiss", this);
    }
    if (this.st == "bask") {
      this.rest0 = 1;
      rig.jaw = damp(rig.jaw, g.night ? 0 : 0.34, 1.5, dt);
      rig.look = damp(rig.look, Math.sin(this.age * 0.2 + this.id) * 0.2, 1, dt);
      if (
        (!p.dead && p.len > 3.4 && d < p.len * 0.9 + 5) ||
        this.t < 0 ||
        g.list.some((c) => c.len > 6 && !c.dead && c !== this && this.dist(c) < 6)
      ) {
        this.st = "slip";
        this.t = 30;
      }
    } else if (this.st == "slip") {
      rig.jaw = damp(rig.jaw, 0, 5, dt);
      this.ty = Math.atan2(-w.dz, w.dx);
      this.tv = wet ? 0.7 : 2.1;
      if (
        !wet &&
        L.H(this.x + Math.cos(this.yaw) * 1.4, this.z - Math.sin(this.yaw) * 1.4) < 0 &&
        !this.spl
      ) {
        this.spl = 1;
        g.splash(this.x + Math.cos(this.yaw), this.z - Math.sin(this.yaw), 1);
      }
      if (y < -0.62 || (this.t < 0 && wet)) {
        this.st = "float";
        this.t = 35 + R() * 60;
        this.spl = 0;
      }
    } else if (this.st == "float") {
      rig.jaw = damp(rig.jaw, 0, 5, dt);
      this.ty =
        small && shore && d < 16 ? Math.atan2(-(p.z - this.z), p.x - this.x) : Math.atan2(w.dz, -w.dx);
      this.tv = small && shore && d < 16 && d > 3 && y < -0.45 ? 0.35 : 0;
      if (this.t < 0 && !(p.len > 3.4 && d < 24)) {
        this.st = "haul";
        this.t = 25;
      }
    } else if (this.st == "haul") {
      const hx = w.x - w.dx * 1.9,
        hz = w.z - w.dz * 1.9,
        e = Math.hypot(hx - this.x, hz - this.z);
      this.ty = Math.atan2(-(hz - this.z), hx - this.x);
      this.tv = 0.6;
      if (e < 0.7 || this.t < 0) {
        this.st = "bask";
        this.t = 60 + R() * 90;
      }
    } else if (this.st == "lunge") {
      this.ty = Math.atan2(-(p.z - this.z), p.x - this.x);
      this.tv = this.t > 0.25 ? 4.4 : 0;
      rig.jaw = damp(rig.jaw, this.bit ? 0 : 0.75, 14, dt);
      if (!this.bit && d < this.len * 0.47 + p.len * 0.2) {
        this.bit = 1;
        g.sound("bite", this);
        g.hitPlayer(this.dmg, this, 3);
        if (wet) g.splash(this.x + Math.cos(this.yaw), this.z - Math.sin(this.yaw), 1);
      }
      if (this.t < 0) {
        this.st = "slip";
        this.t = 20;
        this.cd = 11;
      }
    }
    rig.sit = damp(rig.sit, this.st == "bask" || wet ? 1 : 0, 2.5, dt);
  }
  /** Turtles line up in the sun and drop into the water when anything comes near. */
  bask(dt, d) {
    const g = this.g,
      p = g.player,
      L = g.land,
      K = this.K,
      rig = this.rig,
      y = L.H(this.x, this.z);
    this.w ??= bank(L, this.x, this.z, 40);
    const w = this.w;
    if (
      this.st != "slip" &&
      (d < K.see * (p.crouch > 0.5 ? 0.5 : 1) + p.len * 0.5 ||
        g.list.some((c) => c.len > 3 && !c.dead && this.dist(c) < c.len * 0.7))
    ) {
      this.st = "slip";
      this.t = 8;
    }
    if (this.st == "slip" && w) {
      this.ty = Math.atan2(-w.dz, w.dx);
      this.tv = K.run;
      if (y < -0.16) {
        if (d < 40) g.splash(this.x, this.z, 0.5);
        g.remove(this);
        return;
      }
      if (this.t < 0) {
        this.st = "idle";
      }
    } else {
      this.tv = 0;
      rig.sit = 0.6;
      rig.look = damp(rig.look, Math.sin(this.age * 0.25 + this.id * 2) * 0.6, 1, dt);
      rig.lookY = 0.35;
    }
  }
  /** Off the ground: the body is swapped for a light one with beating wings (see life.js). */
  off(quiet) {
    this.air = true;
    this.rig.root.visible = false;
    this.ft = 0;
    this.go = null;
    this.vy = 3.4;
    this.v = 6;
    this.ph = R() * 6;
    const p = this.g.player;
    this.yaw = -Math.atan2(this.z - p.z, this.x - p.x) + (R() - 0.5) * 1.2;
    if (!quiet) this.g.sound("flap", this, 0.8);
  }
  /** A bird of prey: stands by a carcass or on open ground, and is gone before you get there. True while it is in the air. */
  perch(dt, d) {
    const g = this.g,
      p = g.player,
      L = g.land,
      rig = this.rig,
      K = this.K;
    if (this.air) {
      this.ft += dt;
      this.ph += dt * (this.gl ? 1.2 : 9.5);
      const gr = Math.max(0, L.H(this.x, this.z));
      if (!this.go) {
        if (this.ft > 7 + (this.id % 5) && !g.night) {
          for (let i = 0; i < 8 && !this.go; i++) {
            const c =
                i < 3 &&
                g.list.find((c) => c.dead && c.meat > 20 && c.len > 1.5 && c.dist(p) > 20 && c.dist(p) < 130),
              a = R() * 6.28,
              r = 38 + R() * 55,
              x = c ? c.x + (R() - 0.5) * c.len * 1.2 : p.x + Math.cos(a) * r,
              z = c ? c.z + (R() - 0.5) * c.len * 1.2 : p.z + Math.sin(a) * r;
            if (L.H(x, z) > 0.3 && L.inside(x, z) && L.K(0, x, z) < 0.75) this.go = [x, z];
          }
        }
        this.ty = this.ty ?? this.yaw;
        this.yaw = wrap(this.yaw + dt * (this.ft < 3 ? 0 : 0.42) * (this.id % 2 ? 1 : -1));
        this.vy = damp(this.vy, this.y - gr < 24 ? 2.6 : 0, 1.2, dt);
      } else {
        const dx = this.go[0] - this.x,
          dz = this.go[1] - this.z,
          e = Math.hypot(dx, dz),
          h = this.y - L.H(...this.go);
        this.yaw = wrap(this.yaw + clamp(wrap(Math.atan2(-dz, dx) - this.yaw), -1.6 * dt, 1.6 * dt));
        this.vy = damp(this.vy, e < 70 ? -h / Math.max(0.6, e / Math.max(this.v, 2)) : 0, 2.4, dt);
        this.v = damp(this.v, e < 9 ? 2.4 : 7.5, 1.6, dt);
        if ((e < 1.1 && h < 1.6) || h < 0.12) {
          this.air = false;
          this.y = L.H(this.x, this.z);
          rig.root.visible = true;
          this.st = "idle";
          this.t = 4 + R() * 6;
          this.v = 0;
          this.cd = 2;
          this.stay = 25 + R() * 50;
          this.go = null;
          return true;
        }
        if (this.ft > 45) {
          this.go = null;
          this.ft = 3;
        }
      }
      if (!this.go) this.v = damp(this.v, 8.2, 0.8, dt);
      this.gl = this.vy < 0.6 && this.ft % 9 > 2.6;
      this.bankA = damp(this.bankA || 0, this.go ? 0 : this.id % 2 ? -0.45 : 0.45, 1.5, dt);
      this.x += Math.cos(this.yaw) * this.v * dt;
      this.z -= Math.sin(this.yaw) * this.v * dt;
      this.y = Math.max(gr + 0.1, this.y + this.vy * dt);
      return true;
    }
    this.stay = (this.stay ?? 30 + R() * 40) - dt;
    const near =
      !p.dead && d < K.see * lerp(0.45, 1.25, p.noise) * (p.crouch > 0.5 ? 0.45 : 1) + p.len * 0.55;
    if (
      near ||
      this.stay < 0 ||
      g.night ||
      g.list.some((c) => c.len > 3 && !c.dead && c.v > 1 && this.dist(c) < c.len * 0.7)
    ) {
      this.off();
      return true;
    }
    const c =
      (this.ct = (this.ct || 0) - dt) < 0
        ? ((this.ct = 1),
          (this.food = g.list.find((c) => c.dead && c.meat > 0 && c.len > 1.2 && this.dist(c) < 12)))
        : this.food;
    if (c && c.on && this.dist(c) > c.rad + 0.35) {
      this.ty = Math.atan2(-(c.z - this.z), c.x - this.x);
      this.tv = K.walk;
      rig.eat = damp(rig.eat, 0, 5, dt);
    } else if (c && c.on) {
      rig.eat = damp(rig.eat, Math.sin(this.age * 1.1 + this.id) > -0.1 ? 1 : 0, 6, dt);
      c.meat -= dt * 0.02;
    } else {
      if (this.t < 0) {
        this.t = 1.5 + R() * 4;
        if (R() < 0.5) {
          this.st = this.st == "walk" ? "idle" : "walk";
          this.ty = this.yaw + (R() - 0.5) * 2.4;
        }
      }
      if (this.st == "walk") this.tv = K.walk;
      rig.eat = damp(rig.eat, 0, 5, dt);
    }
    rig.look = damp(
      rig.look,
      Math.sin(Math.floor(this.age * 0.9 + this.id) * 2.3) * 0.9 * (1 - rig.eat),
      9,
      dt,
    );
    rig.lookY = damp(rig.lookY, 0.1, 3, dt);
    return false;
  }
  /** A diving bird: drifts, paddles, and goes under when something big wades in. */
  dive(dt, d) {
    const g = this.g,
      p = g.player,
      L = g.land,
      rig = this.rig,
      K = this.K,
      wl = -rig.hip * K.swim;
    if (
      this.st != "under" &&
      ((!p.dead && d < K.see * (p.crouch > 0.5 ? 0.55 : 1) + p.len * 0.8) || (this.t < 0 && R() < 0.5))
    ) {
      this.st = "under";
      this.t = 4 + R() * 5;
      this.dy = 0;
      g.life3?.ring(this.x, this.z, 0.8);
      if (d < 45) g.splash(this.x, this.z, 0.35);
      this.ty = -Math.atan2(this.z - p.z, this.x - p.x) + (R() - 0.5) * 1.4;
    }
    const under = this.st == "under",
      out = (x, z) => L.H(x, z) > -0.4 || !L.inside(x, z),
      ax = this.x + Math.cos(this.yaw) * 2.2,
      az = this.z - Math.sin(this.yaw) * 2.2;
    if (out(ax, az)) {
      const w = [0.6, -0.6, 1.3, -1.3, 2.2, -2.2, 3.1].find(
        (q) => !out(this.x + Math.cos(this.yaw + q) * 2.6, this.z - Math.sin(this.yaw + q) * 2.6),
      );
      this.ty = this.yaw + (w ?? 3.1);
    } else if (!under && (this.mt = (this.mt ?? 2) - dt) < 0) {
      this.mt = 4 + R() * 7;
      this.ty = this.yaw + (R() - 0.5) * 2;
      this.want = R() < 0.35 ? 0 : K.walk * (0.6 + R());
    }
    this.yaw = wrap(this.yaw + clamp(wrap(this.ty - this.yaw), -1.9 * dt, 1.9 * dt));
    this.v = damp(this.v, under ? 1.9 : this.want || 0, 2, dt);
    const nx = this.x + Math.cos(this.yaw) * this.v * dt,
      nz = this.z - Math.sin(this.yaw) * this.v * dt;
    if (L.H(nx, nz) < -0.28) {
      this.x = nx;
      this.z = nz;
    }
    this.y = damp(
      this.y,
      under ? wl - 1.1 : wl + Math.sin(this.age * 1.5 + this.id) * 0.012,
      under ? 3.4 : 4.5,
      dt,
    );
    if (under && this.t < 0 && d > 9) {
      this.st = "idle";
      this.t = 18 + R() * 30;
      this.mt = 1;
      g.life3?.ring(this.x, this.z, 0.6);
    }
    rig.root.visible = this.y > wl - 0.55;
    rig.look = damp(rig.look, Math.sin(this.age * 0.7 + this.id) * 0.8, 2, dt);
    rig.lookY = 0.05;
    rig.v = this.v;
    rig.turn = 0;
    this.acc = (this.acc || 0) + dt;
    rig.thin(d > 40);
    if (rig.fur) rig.fur.visible = d < (g.E.q == "high" ? 40 : g.E.q == "medium" ? 25 : 12);
    if (d < 130 || this.fr++ % 4 == 0) {
      rig.update(this.acc, this.x, this.y, this.z, this.yaw, null, 0);
      this.acc = 0;
    }
  }
  /** A hunter after something that isn't you. */
  chase(dt, d, see) {
    const g = this.g,
      p = g.player,
      c = this.prey,
      K = this.K,
      rig = this.rig;
    if (!c || c === p || c.dead || !c.on) {
      this.st = "idle";
      this.t = 3;
      this.cd = 20;
      rig.crouch = 0;
      return;
    }
    const e = this.dist(c),
      a = Math.atan2(-(c.z - this.z), c.x - this.x),
      f = Math.abs(wrap(a - this.yaw)),
      reach = this.len * 0.42 + Math.max(c.rad, c.len * 0.12) + 0.1;
    if (
      d < 6 + this.len * 0.5 &&
      !p.dead &&
      p.len < this.len * 1.15 &&
      !p.hidden &&
      !K.wee &&
      p.stage > 0 &&
      R() < dt * 0.8
    ) {
      this.hunt();
      g.spotted(this);
      return;
    }
    if (this.st == "stalk") {
      this.ty = a;
      this.tv = K.walk * 1.55;
      rig.crouch = damp(rig.crouch, 0.55, 3, dt);
      if (e < Math.max(this.len * 2.3, c.K.tiny ? 2.6 : 0) || (c.st == "flee" && e < 45)) {
        this.st = "chase";
        this.t = 8 + R() * 6;
        this.cd = 0;
        if (!c.K.tiny) {
          g.sound(this.kind == "rex" ? "growl" : "hiss", this);
          c.flee(this, 9);
          if (c.herd) for (const q of c.herd.m) if (q !== c && !q.dead) q.flee(this, 7);
        }
      } else if (this.t < 0) {
        this.st = "idle";
        this.t = 4;
        this.cd = 25;
        rig.crouch = 0;
      }
      return;
    }
    rig.crouch = damp(rig.crouch, 0, 6, dt);
    this.ty = Math.atan2(
      -(c.z - Math.sin(c.yaw) * c.v * e * 0.05 - this.z),
      c.x + Math.cos(c.yaw) * c.v * e * 0.05 - this.x,
    );
    this.tv = e > reach * 0.85 ? K.run * (c.K.tiny ? 0.6 : 1) : c.v;
    if (this.atk > 0) {
      this.atk -= dt / 0.6;
      rig.bite = Math.max(0, this.atk);
      if (this.atk < 0.52 && !this.bit) {
        this.bit = 1;
        if (e < reach * 1.25 && f < 1) {
          if (c.K.tiny) {
            g.remove(c);
            this.st = "idle";
            this.t = 5;
            this.cd = 60;
            rig.bite = 0;
            this.atk = 0;
            return;
          }
          c.hurt(this.dmg * (this.kind == "rex" ? 2.4 : 2.2), this);
          g.sound("hit", this);
          if (!c.dead) c.flee(this, 8);
        }
      }
      if (this.atk <= 0) {
        rig.bite = 0;
        this.bc = 0.7;
      }
    } else if ((this.bc = (this.bc || 0) - dt) < 0 && e < reach && f < 0.75) {
      this.atk = 1;
      this.bit = 0;
      g.sound("bite", this);
    }
    if (c.dead) {
      this.st = "feed";
      this.goal = c;
      c.natural = true;
      rig.bite = 0;
      this.atk = 0;
      for (const q of g.hunters)
        if (q.herd0 && q.herd0 === this.herd0 && !q.dead) {
          q.st = "feed";
          q.goal = c;
        }
      return;
    }
    if (this.t < 0) {
      this.st = "idle";
      this.t = 6;
      this.cd = 50 + R() * 40;
      rig.bite = 0;
      this.atk = 0;
      rig.breath = 2.2;
      setTimeout(() => (rig.breath = 1), 6e3);
    }
  }
  /** Now and then a hunter picks out something other than you. */
  pickPrey() {
    const g = this.g,
      p = g.player,
      ok = {
        nano: ["thes", "orni", "calf", "lepto", "trikej", "pachy", "pachyj", "sphae", "eoneo", "trier"],
        raptor: ["liz", "frog", "mammal", "thes", "lepto", "trier"],
        pecti: ["liz", "frog", "mammal"],
        rex: ["edmo", "calf", "trikej", "thes", "pachy"],
      }[this.kind];
    if (!ok) return null;
    let b = null,
      m = 1e9;
    for (const c of g.list) {
      if (
        c.dead ||
        c.keep ||
        !ok.includes(c.kind) ||
        (c.len > this.len * (this.kind == "rex" ? 1.05 : 0.95) && !c.K.tiny) ||
        (this.K.wee && !c.K.tiny && c.len > 2.3)
      )
        continue;
      const e = this.dist(c),
        q = c.dist(p);
      if (e > (this.K.wee ? 26 : 95) || q > 150) continue;
      const s = e * (c.weak ? 0.35 : 1) * (c.sp < 1 ? 0.5 : 1) + (c.kind == "edmo" && !c.weak ? 80 : 0);
      if (s < m) {
        m = s;
        b = c;
      }
    }
    return b;
  }
  prowl(dt, d, see, big) {
    const g = this.g,
      p = g.player;
    if (p.dead) return;
    if (p.len > (this.K.wee || 99) || (this.kind == "nano" && p.len > 7.6)) {
      if (d < see * 0.8) {
        this.flee(p, 8);
        return;
      }
    }
    if (this.cd < 0) {
      const c = g.list.find((c) => c.dead && c.meat > 25 && this.dist(c) < 65 && c.len > 2);
      if (c && R() < 0.02) {
        this.st = "feed";
        this.goal = c;
        return;
      }
      if (g.huntT < 0 && !this.boss && !this.duel && !this.keep && R() < dt * 0.7) {
        const q = this.pickPrey();
        if (q) {
          this.st = "stalk";
          this.prey = q;
          this.t = 40;
          g.huntT = 55 + R() * 70;
          return;
        }
      }
    }
    if (
      d < see &&
      !(p.len > (this.K.wee || 99) || (this.kind == "nano" && p.len > 7.6)) &&
      (this.kind != "rex" || p.len < 5 || d < 26)
    ) {
      if (this.kind == "rex" && p.len < 1.8 && R() > 0.012 && d > 9) return;
      this.hunt();
      g.spotted(this);
    }
  }
  hunting(dt, d, see, big, eyes) {
    const g = this.g,
      p = g.player,
      K = this.K,
      rig = this.rig,
      reach = this.len * 0.42 + p.len * 0.16;
    eyes();
    rig.eat = damp(rig.eat, 0, 8, dt);
    this.t += 2 * dt;
    const tm = this.t;
    if (p.dead) {
      this.st = "idle";
      this.t = 4;
      return;
    }
    if (!this.boss && this.hp < this.maxhp * (this.kind == "rex" ? 0.26 : 0.3)) {
      this.flee(p, 16);
      this.st = "flee";
      g.drivenOff(this);
      return;
    }
    if (d > see * 1.7 || (p.hidden && d > 5)) {
      this.lost += dt;
      if (this.lost > (p.hidden ? 2.2 : 4) && !this.duel) {
        this.st = "idle";
        this.t = 3;
        this.cd = 6;
        g.lostYou(this);
        return;
      }
    } else this.lost = 0;
    const gx = this.lost > 0.3 ? (this.lx ?? p.x) : p.x,
      gz = this.lost > 0.3 ? (this.lz ?? p.z) : p.z;
    if (this.lost <= 0.3) {
      this.lx = p.x;
      this.lz = p.z;
    }
    const a = Math.atan2(-(gz - this.z), gx - this.x);
    this.ty = a;
    const f = Math.abs(wrap(a - this.yaw));
    if (this.atk > 0) {
      this.atk -= dt / 0.62;
      rig.bite = Math.max(0, this.atk);
      if (this.atk < 0.52 && !this.bit) {
        this.bit = 1;
        if (d < reach * 1.12 && f < 0.8)
          g.hitPlayer(this.dmg * (0.85 + R() * 0.3), this, this.kind == "rex" ? 5 : 2.4);
      }
      this.tv = K.run * 0.35;
      if (this.atk <= 0) {
        rig.bite = 0;
        this.cd = (this.kind == "rex" ? 1.5 : 1.25) * (this.boss ? 0.8 : 1) + R() * 0.7;
        this.back = this.kind == "rex" ? 0.5 + R() * 0.8 : 0.9 + R() * 0.9;
      }
      return;
    }
    if (this.back > 0 && p.len > 2.4) {
      this.back -= dt;
      this.ty = a + (this.id % 2 ? 1.35 : -1.35);
      this.tv = K.run * 0.42;
      rig.jaw = damp(rig.jaw, 0.22, 5, dt);
      return;
    }
    rig.jaw = damp(rig.jaw, d < 12 ? 0.16 : 0, 4, dt);
    this.tv =
      d > reach * 0.9
        ? Math.min(
            K.run * (tm > 14 && !this.duel ? 0.8 : 1),
            Math.sqrt(2 * this.P.brk * 0.8 * Math.max(0.02, d - reach * 0.8)) +
              Math.max(0, p.v * Math.cos(p.yaw - this.yaw)),
          )
        : 0;
    if (d < reach && f < 0.6 && this.cd < 0) {
      this.atk = 1;
      this.bit = 0;
      g.sound(this.kind == "rex" ? "growl" : "hiss", this);
    }
    if (this.kind == "rex" && p.len < 5 && tm > 26 && !this.duel) {
      this.st = "idle";
      this.t = 5;
      this.cd = 14;
      g.lostYou(this);
    }
  }
  follow(dt, d) {
    const g = this.g,
      p = g.player,
      rig = this.rig;
    const th = g.list.find((c) => !c.dead && (c.kind == "rex" || c.kind == "nano") && this.dist(c) < 16);
    if (th) {
      this.flee(th, 4);
      return;
    }
    const a = this.id * 2.4,
      tx = p.x + Math.cos(a) * (1.8 + (this.id % 3)),
      tz = p.z + Math.sin(a) * (1.8 + (this.id % 3)),
      e = Math.hypot(tx - this.x, tz - this.z);
    if (e > 1.2 || (this.t > 0 && this.v > 0.4)) {
      this.ty = Math.atan2(-(tz - this.z), tx - this.x);
      this.tv = e > 7 ? this.K.run : e > 2.6 ? 2.6 : this.K.walk;
      if (e < 1) this.t = -1;
    } else if (this.t < -2 - R() * 3) {
      this.t = 1 + R();
      this.ty = this.yaw + (R() - 0.5) * 3;
      this.tv = 0.8;
    }
    rig.look = damp(rig.look, Math.sin(this.age * 1.3 + this.id) * 0.9, 3, dt);
    rig.eat = damp(rig.eat, Math.sin(this.age * 0.5 + this.id * 3) > 0.8 && this.v < 0.2 ? 1 : 0, 3, dt);
    rig.crouch = damp(rig.crouch, p.crouch, 3, dt);
  }
  move(dt, turn) {
    const g = this.g,
      L = g.land,
      c0 = Math.cos(this.yaw),
      s0 = Math.sin(this.yaw),
      e0 = Math.max(0.6, this.rig.hip * 1.3);
    let tv = this.tv;
    if (this.d < 160 && this.v > 0.4) {
      const sl = clamp(
        (L.H(this.x + c0 * e0, this.z - s0 * e0) - L.H(this.x - c0 * e0, this.z + s0 * e0)) / (2 * e0),
        -1,
        1,
      );
      tv *= grade(sl, this.P.m);
    }
    drive(this, this.P, dt, tv, this.ty, this.K.run, turn);
    this.tr = this.yr;
    this.rig.acc = this.a;
    let nx = this.x + Math.cos(this.yaw) * this.v * dt + this.kx * dt,
      nz = this.z - Math.sin(this.yaw) * this.v * dt + this.kz * dt;
    {
      const kv = Math.hypot(this.kx, this.kz),
        f = kv > 0.01 ? Math.max(0, 1 - (this.P.brk * 0.8 * dt) / kv) : 0;
      this.kx *= f;
      this.kz *= f;
    }
    let h = L.H(nx, nz);
    const sw = this.K.swim,
      wade = sw ? -3 : this.kind == "frog" ? -0.3 : this.len > 9 ? -1.5 : -0.35 * this.rig.hip;
    if ((h < wade && h < this.y) || !L.inside(nx, nz)) {
      this.ty = wrap(this.ty + (this.id % 2 ? 1.6 : -1.6) * (1 + dt));
      this.jit = (this.jit || 0) + 0.9;
      nx = this.x;
      nz = this.z;
      h = L.H(nx, nz);
      if (this.st == "walk") this.t = 0;
    }
    if (this.d < 110 && this.v > 0.05) {
      const rr = this.rad + 0.05;
      g.flora.eachTree(nx, nz, 3.2 + rr, (t, d2) => {
        const q = t[8] + rr;
        if (d2 < q * q && t[5] != 6) {
          const e = Math.sqrt(d2) || 0.01;
          nx = t[0] + ((nx - t[0]) / e) * q;
          nz = t[2] + ((nz - t[2]) / e) * q;
        }
      });
      if (this.len > 4 && this.d < 70) {
        const o = g.flora.nose(nx, nz, this.yaw, this.len, this.rad),
          k = g.flora.grip(this, o, nx, nz, dt);
        if (o && k) {
          nx += o.x * k;
          nz += o.z * k;
          this.yaw += o.a * k;
        }
      }
      if (this.len > 1.2)
        for (const c of g.list)
          if (c !== this && !c.dead && c.len > 2 && c.st != "spar") {
            const q = (c.rad + this.rad) * 1.1,
              e = Math.hypot(nx - c.x, nz - c.z);
            if (e < q && e > 0.01) {
              nx = c.x + ((nx - c.x) / e) * lerp(e, q, 0.2);
              nz = c.z + ((nz - c.z) / e) * lerp(e, q, 0.2);
            }
          }
    }
    this.x = nx;
    this.z = nz;
    this.y = damp(this.y, sw ? Math.max(L.H(nx, nz), -this.rig.hip * sw) : L.H(nx, nz), 14, dt);
  }
}
/** Reuses animal bodies so new ones don't stutter. */
export class Pool {
  constructor() {
    this.free = {};
  }
  get(m, len, tint, kg) {
    const f = this.free[m]?.pop(),
      r = f || new Rig(m, len, { fur: true });
    r.setLen(len, kg);
    for (const l of r.legs) l.lk = l.sw = 0;
    r.bank = r.push = r.drop = 0;
    r.acc = 0;
    r.float = false;
    r.u.uTint.value.set(tint);
    r.u.uBlood.value = 0;
    r.thin(false);
    Object.assign(r, {
      sit: 0,
      hq: 0,
      lookY: 0,
      rear: 0,
      blood: 0,
      eat: 0,
      bite: 0,
      jaw: 0,
      look: 0,
      low: 0,
      swing: 0,
      crouch: 0,
      v: 0,
      turn: 0,
      breath: 1,
    });
    r.root.visible = true;
    return r;
  }
  put(r) {
    r.rise();
    r.heal();
    r.root.removeFromParent();
    (this.free[r.n] ??= []).push(r);
  }
}
/** Keeps the country around the player populated. */
const SMALL = { liz: 1, frog: 1, mammal: 1, turtle: 1, croc: 1, avis: 1, broda: 1 },
  LIM = {
    toro: 2,
    denver: 1,
    sphae: 5,
    trier: 2,
    pecti: 2,
    eoneo: 4,
    anky: 2,
    nano: 3,
    raptor: 3,
    anzu: 4,
    lepto: 6,
    thes: 6,
    pachy: 5,
    orni: 12,
    edmo: 13,
    trike: 8,
  };
export class Spawner {
  constructor(g) {
    this.g = g;
    this.t = 0;
  }
  update(dt) {
    const g = this.g,
      p = g.player,
      L = g.land;
    g.huntT -= dt;
    if ((this.ht = (this.ht || 0) - dt) < 0) {
      this.ht = 0.25;
      g.hunters = g.list.filter((c) => !c.dead && c.K.mood == "hunter");
    }
    for (const H of g.herds) if (!herdTick(H, g, dt)) g.herds.delete(H);
    this.t -= dt;
    if (this.t > 0 || g.quiet) return;
    this.t = 0.8;
    const S = p.stage,
      rO = S == 0 ? 125 : 330;
    for (let i = g.list.length - 1; i >= 0; i--) {
      const c = g.list[i];
      if (c.keep) continue;
      const d = c.dist(p);
      if (d > (SMALL[c.kind] ? (S ? 130 : 85) : rO) || (c.dead && c.meat <= 0 && c.gone > 4)) g.remove(c);
    }
    const a = L.areaAt(p.x, p.z),
      tb = { ...TABLE[a ? a.id : "wild"] };
    if (S == 0) {
      tb.thes *= 0.7;
      delete tb.nano;
      if (p.year < 2) {
        delete tb.raptor;
        delete tb.pecti;
      }
    } else if (p.year < 10) delete tb.nano;
    if (p.year < 17 && S == 1 && tb.nano) tb.nano *= 0.7;
    if (S > 1 && tb.nano) tb.nano *= 0.6;
    if (tb.pecti) tb.pecti *= g.night ? 2.6 : 0.3;
    for (const k in tb) if (!MODELS[KINDS[k].m]) delete tb[k];
    if (g.dry) {
      for (const k in tb) tb[k] *= 0.8;
      if (a && a.id == "bend") tb.edmo *= 1.8;
    }
    let live = 0;
    const n = {};
    for (const c of g.list) {
      if (c.dead || c.keep) continue;
      n[c.kind] = (n[c.kind] || 0) + 1;
      if (!SMALL[c.kind]) live++;
    }
    // small things close by: what a hatchling eats, and what makes a bank feel lived in
    const nt = g.night,
      want =
        S == 0
          ? {
              liz: nt ? 4 : g.dry ? 7 : 9,
              frog: nt ? 6 : 4,
              mammal: nt ? 3 : 0.4,
              turtle: 4,
              croc: 1,
              avis: nt ? 0 : 1,
              broda: nt ? 0 : 1,
            }
          : {
              avis: nt ? 0 : 1,
              broda: nt ? 0 : a && (a.id == "swamp" || a.id == "bend") ? 3 : 2,
              liz: 2,
              frog: 2,
              mammal: nt ? 2 : 0.2,
              turtle: 5,
              croc: a && (a.id == "swamp" || a.id == "bend") ? 3 : 1.4,
            };
    const R0 = Math.random,
      kinds = Object.keys(want).filter(
        (k) => MODELS[KINDS[k].m] && (n[k] || 0) < want[k] && (want[k] >= 1 || R0() < want[k] * 0.05),
      );
    if (kinds.length) {
      const k = pick(R0(), kinds);
      this.put(
        k,
        k == "avis"
          ? 55 + R0() * 45
          : k == "liz" || k == "frog" || k == "mammal"
            ? (S ? 10 : 7) + R0() * (S ? 34 : 18)
            : (S ? 24 : 16) + R0() * (S ? 60 : 34),
      );
    }
    const max = (S == 0 ? 14 : 27) * (g.dry ? 0.85 : 1) * ({ low: 0.7, medium: 0.9, high: 1.1 }[g.E.q] || 1);
    if (live >= max) return;
    for (const k in LIM) if ((n[k] || 0) >= LIM[k]) delete tb[k];
    let s = 0;
    for (const k in tb) s += tb[k];
    let u = R0() * s,
      k = null;
    for (const q in tb) {
      u -= tb[q];
      if (u <= 0) {
        k = q;
        break;
      }
    }
    if (k) this.put(k, S == 0 ? 34 + R0() * 40 : 75 + R0() * (KINDS[k].len > 6 ? 150 : 95));
  }
  /** Fills the country at once, so nobody starts in an empty world. */
  fill(n = 70) {
    this.free = true;
    for (let i = 0; i < n; i++) {
      this.t = 0;
      this.update(0);
    }
    this.free = false;
  }
  put(k, r) {
    const g = this.g,
      p = g.player,
      K = KINDS[k],
      L = g.land,
      Q = Math.random;
    for (let i = 0; i < 8; i++) {
      const f = Q() * 6.283;
      let x = p.x + Math.cos(f) * r,
        z = p.z + Math.sin(f) * r;
      if (k == "broda") {
        const b = bank(L, x, z, 70);
        if (!b) continue;
        const q = 3 + Q() * 7,
          u = b.x + b.dx * q,
          v = b.z + b.dz * q,
          d = Math.hypot(u - p.x, v - p.z);
        if (L.H(u, v) > -0.45 || d < 14 || d > 120) continue;
        g.spawn(k, u, v);
        return true;
      }
      if (k == "avis") {
        const c = g.list.find(
          (c) => c.dead && c.meat > 20 && c.len > 1.5 && c.dist(p) > 25 && c.dist(p) < 110,
        );
        if (c && Q() < 0.75) {
          x = c.x + (Q() - 0.5) * c.len;
          z = c.z + (Q() - 0.5) * c.len;
        }
        if (L.H(x, z) < 0.3 || !L.inside(x, z)) continue;
        const a = Q() * 6.28,
          r1 = 70 + Q() * 40,
          o = g.spawn(k, x + Math.cos(a) * r1, z + Math.sin(a) * r1);
        o.off(1);
        o.y = L.H(o.x, o.z) + 26 + Q() * 16;
        o.go = [x, z];
        o.ft = 9;
        return true;
      }
      if (k == "croc" || k == "turtle" || (k == "frog" && Q() < 0.6)) {
        const b = bank(L, x, z, 60);
        if (!b) {
          if (k != "frog") continue;
        } else {
          x = b.x - b.dx * (k == "croc" ? 1.9 : 0.8);
          z = b.z - b.dz * (k == "croc" ? 1.9 : 0.8);
          const d = Math.hypot(x - p.x, z - p.z);
          if (d < (k == "frog" ? 5 : k == "croc" ? 16 : 9) || d > r + 60 || L.H(x, z) > 1.2) continue;
          const m = k == "turtle" ? 1 + Math.floor(Q() * 4) : 1;
          for (let j = 0; j < m; j++) {
            const u = x - b.dz * j * 0.8 * (0.8 + Q() * 0.5),
              v = z + b.dx * j * 0.8 * (0.8 + Q() * 0.5),
              y = L.H(u, v);
            if (y < 0.02 || y > 1.3) continue;
            g.spawn(k, u, v, {
              yaw:
                Math.atan2(-b.dz, b.dx) +
                (Q() - 0.5) * (k == "turtle" ? 1.6 : 1) +
                (k == "croc" && Q() < 0.5 ? Math.PI * 0.8 : 0),
            });
          }
          return true;
        }
      }
      if (!L.inside(x, z) || L.H(x, z) < 0.6) continue;
      if (r < 150 && !SMALL[k] && !this.free) {
        const v = new T.Vector3(x, L.H(x, z) + 1, z).project(g.E.cam);
        if (v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.2) continue;
      }
      if (p.stage == 2 && p.year < 35) {
        const h = L.areaAt(x, z);
        if (h && h.id == "high") continue;
      }
      const n = K.herd ? K.herd[0] + Math.floor(Q() * (K.herd[1] - K.herd[0] + 1)) : 1,
        H = n > 1 ? {} : null,
        near = (q, c0) => [x + (Q() - 0.5) * 4 * K.len ** 0.6 * q, z + (Q() - 0.5) * 4 * K.len ** 0.6 * q];
      for (let j = 0; j < n; j++) {
        const [u, v] = near(j > 0 ? 1 : 0);
        const c = g.spawn(k, u, v, { herd: H });
        if (H && !j) H.lead = c;
      }
      if (H && n > 2 && Q() < 0.6) g.weak(g.list.at(-1));
      const kid = { edmo: ["calf", 0.6, 3], trike: ["trikej", 0.6, 2], pachy: ["pachyj", 0.6, 2] }[k];
      if (kid && MODELS[KINDS[kid[0]].m] && H && Q() < kid[1])
        for (let j = 1 + Math.floor(Q() * kid[2]); j > 0; j--) {
          const [u, v] = near(1);
          g.spawn(kid[0], u, v, { herd: H });
        }
      return true;
    }
    return false;
  }
}
