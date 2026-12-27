// You: movement, camera, hiding, biting, eating.
import * as T from "../lib/three.module.min.js";
import { Rig } from "./rig.js";
import { STAGES } from "./data.js";
import { clamp, lerp, damp, dampA, wrap, ss } from "./util.js";
import { G } from "./engine.js";
import { limits, drive, grade, rexTop, rexWalk, rexTrot } from "./physics.js";
export class Player {
  constructor(g) {
    this.g = g;
    this.cy = 0;
    this.cp = 0.18;
    this.zoom = 1;
    this.look = new T.Vector3();
    this.keys = {};
    this.stam = 1;
    this.crouch = 0;
    this.vis = 1;
    this.noise = 0;
    this.hidden = false;
    this.pos = new T.Vector3();
    this.camP = new T.Vector3();
    this.idleLook = 0;
  }
  /** Puts the player in the body for a life stage. */
  become(si, len) {
    const S = (this.S = { ...STAGES[si] });
    this.stage = si;
    if (this.rig && this.rig.n !== S.m) {
      this.rig.root.removeFromParent();
      this.rig.dispose();
      this.rig = null;
    }
    this.len = len;
    if (!this.rig) {
      this.rig = new Rig(S.m, len, { fur: si == 0 });
      this.g.scene.add(this.rig.root);
    } else this.rig.setLen(len);
    this.grow(len);
    this.hp = this.maxhp;
  }
  grow(len) {
    this.len = len;
    const S = this.S,
      q = clamp((len - S.l0) / (S.l1 - S.l0), 0, 1.1);
    this.maxhp = S.hp * (0.75 + 0.5 * q);
    this.dmg = S.dmg * (0.75 + 0.5 * q);
    this.P = limits("me", len);
    this.rig.setLen(len, this.P.m);
    this.hip = this.rig.hip;
    S.run = rexTop(len);
    S.walk = rexWalk(len, this.hip);
    S.trot = Math.min(rexTrot(len, this.hip), S.run * 0.8);
    this.rad = this.hip * 0.3;
  }
  place(x, z, yaw = 0) {
    this.x = x;
    this.z = z;
    this.y = this.g.land.H(x, z);
    this.yaw = yaw;
    this.v = 0;
    this.speed = 0;
    this.cy = yaw + 0.35;
    this.kx = this.kz = 0;
    this.crouch = 0;
    this.bt = 0;
    this.stam = 1;
    this.swim = 0;
    this.dead = false;
    this.deadT = 0;
    this.snap = true;
    this.rig.rise();
    this.rig.heal();
    this.rig.blood = 0;
    this.rig.eat = 0;
    this.yr = 0;
    this.a = 0;
    for (const l of this.rig.legs) l.lk = l.sw = 0;
    this.calm = 99;
    this.y0 = null;
    this.fy = this.y;
  }
  key(k) {
    return this.keys[k];
  }
  update(dt, active) {
    const g = this.g,
      S = this.S,
      rig = this.rig,
      L = g.land,
      k = this.keys;
    let ix = 0,
      iz = 0;
    if (active && !this.dead) {
      ix = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0);
      iz = (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0);
      const q = this.stick;
      if (q && q.m > 0.14) {
        ix = q.x;
        iz = -q.y;
      }
    }
    const sm = this.stick && this.stick.m > 0.14 && !this.dead && active ? this.stick.m : 0;
    const mv = (ix || iz) && !(this.eating > 0 && this.eatLock > 0),
      hide = active && !this.dead && (k.KeyC || k.ControlLeft);
    let run = active && (k.ShiftLeft || k.ShiftRight || sm > 0.97) && mv && !hide;
    if (run && this.stam <= 0) this.gas = 1;
    if (this.gas && this.stam > 0.25) this.gas = 0;
    if (this.gas) run = false;
    const drain = [16, 22, 18, 14][this.stage];
    this.stam = clamp(
      this.stam + (run ? -dt / drain : (dt / (this.v < 0.3 ? 5 : 9)) * (g.life.food > 12 ? 1 : 0.5)),
      0,
      1,
    );
    const deep = -L.H(this.x, this.z);
    this.swim = damp(this.swim, deep > this.hip * 0.85 ? 1 : 0, 5, dt);
    const hungry = g.life.food <= 0 ? 0.82 : 1;
    this.go = mv && !hide && !(sm && sm < 0.5) ? (this.go || 0) + dt : 0;
    const cruise = lerp(S.walk, S.trot, ss(0.5, 2.2, this.go));
    let top =
      (run ? S.run : cruise) *
      (hide ? (this.stage ? 1 : 0.7) : 1) *
      hungry *
      lerp(1, 0.45, clamp(deep / (this.hip * 0.9), 0, 1));
    if (this.pounce > 0) {
      this.pounce -= dt;
      top = S.run;
    }
    const L0 = Math.max(0.6, this.hip * 1.3),
      sl = clamp(
        (L.H(this.x + Math.cos(this.yaw) * L0, this.z - Math.sin(this.yaw) * L0) -
          L.H(this.x - Math.cos(this.yaw) * L0, this.z + Math.sin(this.yaw) * L0)) /
          (2 * L0),
        -1,
        1,
      );
    this.sl = damp(this.sl || 0, sl, 4, dt);
    top *= grade(this.sl, this.P.m);
    if (sm && !run) top *= clamp(0.35 + sm, 0.4, 1);
    const lunge = this.pounce > 0 ? { ...this.P, acc: this.P.acc * 2.2 } : this.P;
    const tg = this.pounce > 0 && this.tgt;
    drive(
      this,
      lunge,
      dt,
      tg
        ? Math.min(top, Math.max(0, (Math.hypot(tg.x - this.x, tg.z - this.z) - this.len * 0.34) * 7))
        : mv || this.pounce > 0
          ? top
          : 0,
      tg ? Math.atan2(-(tg.z - this.z), tg.x - this.x) : mv ? this.cy - Math.atan2(ix, iz) : this.yaw,
      S.run,
    );
    this.tr = this.yr;
    if (this.v < 0.02 && !mv) this.v = 0;
    rig.acc = this.a;
    let nx = this.x + (Math.cos(this.yaw) * this.v + this.kx) * dt,
      nz = this.z + (-Math.sin(this.yaw) * this.v + this.kz) * dt;
    {
      const kv = Math.hypot(this.kx, this.kz),
        f = kv > 0.01 ? Math.max(0, 1 - (this.P.brk * 0.8 * dt) / kv) : 0;
      this.kx *= f;
      this.kz *= f;
    }
    const rr = this.rad;
    g.flora.eachTree(nx, nz, 3.2 + rr, (t, d2) => {
      if (t[5] == 6 && this.len > 2.5) return;
      const q = t[8] + rr;
      if (d2 < q * q) {
        const e = Math.sqrt(d2) || 0.01;
        const hd = ((t[0] - nx) * Math.cos(this.yaw) - (t[2] - nz) * Math.sin(this.yaw)) / e;
        if (hd > 0.55 && this.v > 3.2 && !(this.bump > 0)) g.bumped(this, t, hd);
        nx = t[0] + ((nx - t[0]) / e) * q;
        nz = t[2] + ((nz - t[2]) / e) * q;
      }
    });
    if (this.len > 2.5) {
      const o = g.flora.nose(nx, nz, this.yaw, this.len, this.rad),
        k = g.flora.grip(this, o, nx, nz, dt);
      if (o && k) {
        if (o.hd > 0.72 && this.v > 3.2 && !(this.bump > 0)) g.bumped(this, o.t, o.hd);
        nx += o.x * k;
        nz += o.z * k;
        this.yaw += o.a * k;
      }
    }
    if (this.bump > 0) this.bump -= dt;
    for (const s of g.solids) {
      const dx = nx - s.x,
        dz = nz - s.z,
        c = Math.cos(s.yaw),
        q = Math.sin(s.yaw),
        lx = dx * c - dz * q,
        lz = dx * q + dz * c;
      if (Math.abs(lx) < s.hx && Math.abs(lz) < s.hz + rr && this.hip * 1.0 > s.under && this.hip < s.over) {
        const z2 = Math.sign(lz || 1) * (s.hz + rr);
        nx = s.x + lx * c + z2 * q;
        nz = s.z - lx * q + z2 * c;
      }
    }
    for (const c of g.list)
      if (!c.dead && c.len > 1.6) {
        const q = (c.rad + rr) * 1.05,
          e = Math.hypot(nx - c.x, nz - c.z);
        if (e < q && e > 0.01) {
          nx = c.x + ((nx - c.x) / e) * q;
          nz = c.z + ((nz - c.z) / e) * q;
        }
      }
    for (const c of g.list)
      if (c.dead && c.len > 1.6 && c.d < c.len) {
        const o = c.body({ x: nx, z: nz }, (this.bo ??= {})),
          q = c.rad * 0.85 + rr * 0.7;
        if (o.d < q && o.d > 0.01) {
          nx = o.x + ((nx - o.x) / o.d) * q;
          nz = o.z + ((nz - o.z) / o.d) * q;
        }
      }
    const b = g.bound(nx, nz);
    if (b) {
      nx += b[0] * dt;
      nz += b[1] * dt;
    }
    nx = clamp(nx, -2955, 2955);
    nz = clamp(nz, -2105, 2105);
    const h2 = L.H(nx, nz),
      wall = (h2 - L.H(this.x, this.z)) / Math.max(0.02, Math.hypot(nx - this.x, nz - this.z));
    if (wall > 1.5 && h2 > 0.5) {
      nx = this.x + (nx - this.x) * 0.2;
      nz = this.z + (nz - this.z) * 0.2;
    }
    this.speed = Math.hypot(nx - this.x, nz - this.z) / Math.max(dt, 1e-3);
    this.x = nx;
    this.z = nz;
    const gy = L.H(nx, nz),
      fy = Math.max(gy, -this.hip * 0.78);
    this.y = damp(this.y, fy, 18, dt);
    if (this.swim > 0.5 && !this.dead) {
      g.wet = 1;
      const can = this.stage >= 2;
      this.stam = Math.max(0, this.stam - dt / (can ? 60 : 9));
      if (this.stam <= 0 && !can) g.hurt(this.maxhp * 0.16 * dt, "water");
    }
    this.crouch = damp(this.crouch, hide ? 1 : 0, 7, dt);
    // hiding: ferns taller than you, staying low, staying still
    this.covT = (this.covT || 0) - dt;
    if (this.covT < 0) {
      this.covT = 0.2;
      this.cov = g.cover(this.x, this.z, this.hip * lerp(1.9, 1.35, this.crouch));
    }
    const nz0 = ss(S.walk * 0.9, S.run * 0.85, this.v);
    this.noise = nz0;
    const v0 =
      lerp(1, 0.2, this.cov * (0.45 + 0.55 * this.crouch)) *
      lerp(1, 0.72, this.crouch) *
      lerp(0.86, 1.3, nz0) *
      (g.night > 0.6 ? 0.7 : 1) *
      (g.E.storm > 0.6 ? 0.8 : 1);
    this.vis = damp(this.vis, v0, 5, dt);
    this.hidden = this.cov > 0.55 && this.crouch > 0.5 && this.v < S.walk * 1.2;
    // bite, eat
    this.bcd = (this.bcd || 0) - dt;
    const want = active && !this.dead && g.mouse;
    this.eatLock = (this.eatLock || 0) - dt;
    const c = g.nearCarcass();
    if (want && c && !g.enemyClose()) {
      this.eating = 1;
      this.eatLock = 0.35;
      this.v = damp(this.v, 0, 8, dt);
      const e = c.near || c,
        a = Math.atan2(-(e.z - this.z), e.x - this.x);
      this.yaw = dampA(this.yaw, a, 3, dt);
      g.eatFrom(c, dt);
    } else {
      this.eating = 0;
      if (want && this.bcd <= 0 && !(this.bt > 0)) {
        this.bt = 1;
        this.bit = 0;
        this.bcd = [0.55, 0.72, 0.95, 1.15][this.stage];
        this.tgt = g.snack();
        if (this.tgt) this.pounce = 0.3;
        if (this.stage == 1 && run && this.stam > 0.12) {
          this.pounce = 0.32;
          this.stam -= 0.1;
        }
        g.sound("bite", this);
      }
    }
    const dur = [0.34, 0.42, 0.52, 0.6][this.stage];
    if (this.bt > 0) {
      this.bt -= dt / dur;
      if (this.bt < 0.55 && !this.bit) {
        this.bit = 1;
        g.playerBite();
      }
      if (this.bt < 0) this.bt = 0;
    }
    rig.bite = this.bt || 0;
    rig.eat = damp(rig.eat, this.eating, 5, dt);
    rig.crouch = this.crouch;
    rig.v = this.v;
    rig.turn = damp(rig.turn, this.tr || 0, 12, dt);
    rig.float = this.swim > 0.5;
    rig.jaw = damp(rig.jaw, this.roar > 0 ? 0.42 : 0, 7, dt);
    this.roar = (this.roar || 0) - dt;
    const la = wrap(this.cy - this.yaw);
    rig.look = damp(rig.look, this.eating ? 0 : Math.abs(la) < 2.1 ? clamp(la, -1.1, 1.1) : 0, 4, dt);
    rig.lookY = damp(
      rig.lookY,
      clamp(-this.cp * 0.7 + 0.12, -0.4, 0.5) * (this.v > S.walk * 1.6 ? 0.4 : 1),
      4,
      dt,
    );
    rig.blood = clamp(1 - (this.hp / this.maxhp) * 1.15, 0, 0.75);
    if (this.dead) {
      this.deadT += dt;
      if (rig.limp) {
        const a = rig.limp.axis((this.ax ??= {}));
        this.x = a.x;
        this.z = a.z;
        this.y = L.H(a.x, a.z);
      }
    }
    rig.breath = 1 + (1 - this.stam) * 1.4;
    rig.update(dt, this.x, this.y, this.z, this.yaw, this.swim > 0.5 ? null : g.H, 1);
    for (const l of rig.steps) g.step(this, l, true);
    G.uPush.value.set(this.x, this.z, 0.35 + this.len * 0.17, this.y);
    this.pos.set(this.x, this.y, this.z);
    this.calm = (this.calm || 0) + dt;
    if (!this.dead && this.calm > 7 && g.life.food > 25 && this.hp < this.maxhp)
      this.hp = Math.min(this.maxhp, this.hp + this.maxhp * 0.014 * dt * (this.eating ? 4 : 1));
    this.camera(dt, mv);
  }
  camera(dt, mv) {
    const g = this.g,
      c = g.E.cam,
      L = g.land,
      S = this.S;
    this.idleLook += dt;
    if (this.idleLook > 2.2 && mv && this.v > 0.4 && !g.free) {
      this.cy = dampA(this.cy, this.yaw, 0.9, dt);
      this.cp = damp(this.cp, 0.16, 0.5, dt);
    }
    const D = (0.45 + this.len * 1.16) * this.zoom * lerp(1, 1.07, ss(S.walk, S.run, this.v)),
      hy = this.hip * lerp(1.12, 0.82, this.crouch) + 0.03 * this.len;
    const fx = this.x + Math.cos(this.yaw) * this.len * 0.06,
      fz = this.z - Math.sin(this.yaw) * this.len * 0.06;
    this.fy = this.snap ? this.y : damp(this.fy, this.y, 10, dt);
    const F = (this.F ??= new T.Vector3());
    F.set(fx, this.fy + hy, fz);
    const cp = Math.cos(this.cp),
      side = this.len * 0.1;
    const dir = (this.dir ??= new T.Vector3());
    dir.set(-Math.cos(this.cy) * cp, Math.sin(this.cp), Math.sin(this.cy) * cp);
    const rx = Math.sin(this.cy),
      rz = Math.cos(this.cy);
    let d = D;
    const min = 0.1 + 0.035 * this.len;
    for (let i = 1; i <= 8; i++) {
      const q = (D * i) / 8,
        h = Math.max(L.H(F.x + dir.x * q + rx * side, F.z + dir.z * q + rz * side), 0);
      if (F.y + dir.y * q < h + min && dir.y < 0) {
        d = Math.max((D * (i - 1)) / 8, D * 0.35);
        break;
      }
    }
    // keep tree trunks out of the way
    const rm = 0.12 + 0.05 * this.len;
    g.flora.eachTree(F.x + dir.x * d * 0.5, F.z + dir.z * d * 0.5, d * 0.6 + 2.5, (t) => {
      if (t[5] == 6) return;
      const ax = F.x + rx * side,
        az = F.z + rz * side,
        L2 = dir.x * dir.x + dir.z * dir.z;
      if (L2 < 0.02) return;
      const q = t[8] + rm,
        k = ((t[0] - ax) * dir.x + (t[2] - az) * dir.z) / L2;
      if (k < 0 || k > d + q) return;
      const e = Math.hypot(ax + dir.x * k - t[0], az + dir.z * k - t[2]);
      if (e < q) d = Math.max(Math.min(d, k - Math.sqrt(q * q - e * e) / Math.sqrt(L2)), D * 0.3);
    });
    this.cd = this.snap || d < (this.cd ?? d) ? d : damp(this.cd, d, 3, dt);
    d = this.cd;
    const P = (this.camT ??= new T.Vector3());
    P.copy(F).addScaledVector(dir, d);
    P.x += rx * side;
    P.z += rz * side;
    const h = Math.max(L.H(P.x, P.z), 0) + min;
    if (P.y < h) P.y = h;
    if (this.snap) {
      this.camP.copy(P);
      this.look.copy(F);
    } else {
      const k = 1 - Math.exp(-14 * dt);
      this.camP.lerp(P, k);
      this.look.lerp(F, 1 - Math.exp(-18 * dt));
    }
    this.snap = false;
    c.position.copy(this.camP);
    if (this.shake > 0) {
      this.shake -= dt * 1.6;
      const q = this.shake * this.len * 0.012;
      c.position.x += (Math.random() - 0.5) * q;
      c.position.y += (Math.random() - 0.5) * q;
    }
    c.lookAt(this.look.x + rx * side * 0.5, this.look.y + this.len * 0.02, this.look.z + rz * side * 0.5);
    c.fov = damp(c.fov, S.fov + 3.5 * ss(S.walk * 1.5, S.run, this.v), 4, dt);
    c.near = 0.02 + 0.012 * this.len;
    c.updateProjectionMatrix();
    c.updateMatrixWorld();
    G.uFocus.value.set(this.x, this.fy + this.hip, this.z, 0.12 + this.len * 0.16);
    G.uFocusY.value = this.fy;
  }
}
