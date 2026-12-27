// All sound is made in code: wind, insects, water, rain, steps, voices and slow music.
import { clamp, lerp, damp } from "./util.js";
export class Sound {
  constructor() {
    this.vol = 0.8;
    this.on = false;
  }
  start() {
    if (this.on) {
      this.c.resume?.();
      return;
    }
    try {
      const c = (this.c = new (window.AudioContext || window.webkitAudioContext)());
      this.on = true;
      const m = (this.m = c.createGain());
      m.gain.value = this.vol;
      const k = c.createDynamicsCompressor();
      m.connect(k);
      k.connect(c.destination);
      const n = c.sampleRate * 3,
        b = (this.nb = c.createBuffer(1, n, c.sampleRate)),
        d = b.getChannelData(0);
      let p = 0;
      for (let i = 0; i < n; i++) {
        const w = Math.random() * 2 - 1;
        p = p * 0.6 + w * 0.4;
        d[i] = w * 0.6 + p * 0.6;
      }
      const loop = (type, f, q, g) => {
        const s = c.createBufferSource();
        s.buffer = b;
        s.loop = true;
        s.playbackRate.value = 0.7 + Math.random() * 0.5;
        const F = c.createBiquadFilter();
        F.type = type;
        F.frequency.value = f;
        F.Q.value = q;
        const G = c.createGain();
        G.gain.value = g;
        s.connect(F);
        F.connect(G);
        G.connect(m);
        s.start();
        return { F, G };
      };
      this.wind = loop("lowpass", 420, 0.4, 0.05);
      this.leaf = loop("bandpass", 2600, 0.6, 0.012);
      this.water = loop("bandpass", 900, 0.4, 0);
      this.rain = loop("highpass", 1800, 0.2, 0);
      const bug = (f, am, g) => {
        const o = c.createOscillator();
        o.type = "triangle";
        o.frequency.value = f;
        const G = c.createGain();
        G.gain.value = 0;
        const l = c.createOscillator();
        l.frequency.value = am;
        l.type = "square";
        const lg = c.createGain();
        lg.gain.value = 0.5;
        const A = c.createGain();
        A.gain.value = 0.5;
        l.connect(lg);
        lg.connect(A.gain);
        o.connect(A);
        A.connect(G);
        G.connect(m);
        o.start();
        l.start();
        return G;
      };
      this.bugs = [bug(4300, 13, 0), bug(5150, 8.3, 0), bug(3700, 21, 0)];
      const dl = (this.dl = c.createDelay(1));
      dl.delayTime.value = 0.37;
      const fb = c.createGain();
      fb.gain.value = 0.42;
      const lp = c.createBiquadFilter();
      lp.frequency.value = 1700;
      dl.connect(lp);
      lp.connect(fb);
      fb.connect(dl);
      lp.connect(m);
      this.nt = 2;
    } catch (e) {
      this.on = false;
    }
  }
  setVol(v) {
    this.vol = v;
    if (this.on) this.m.gain.value = v;
  }
  burst(t, dur, type, f0, f1, g, q = 1) {
    if (!this.on || g < 0.002) return;
    const c = this.c,
      s = c.createBufferSource();
    s.buffer = this.nb;
    const F = c.createBiquadFilter();
    F.type = type;
    F.Q.value = q;
    F.frequency.setValueAtTime(f0, t);
    F.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    const G = c.createGain();
    G.gain.setValueAtTime(0, t);
    G.gain.linearRampToValueAtTime(g, t + Math.min(0.012, dur * 0.2));
    G.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    s.connect(F);
    F.connect(G);
    G.connect(this.out || this.m);
    s.start(t, Math.random() * 2, dur + 0.05);
  }
  tone(t, dur, type, f0, f1, g, o = {}) {
    if (!this.on || g < 0.002) return;
    const c = this.c,
      s = c.createOscillator();
    s.type = type;
    s.frequency.setValueAtTime(f0, t);
    s.frequency.exponentialRampToValueAtTime(Math.max(8, f1), t + dur);
    const G = c.createGain();
    G.gain.setValueAtTime(0, t);
    G.gain.linearRampToValueAtTime(g, t + (o.a ?? 0.02));
    G.gain.setValueAtTime(g, t + dur * 0.5);
    G.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    let e = s;
    if (o.fm) {
      const l = c.createOscillator();
      l.frequency.value = o.fm;
      const lg = c.createGain();
      lg.gain.value = o.fd;
      l.connect(lg);
      lg.connect(s.frequency);
      l.start(t);
      l.stop(t + dur);
    }
    if (o.lp) {
      const F = c.createBiquadFilter();
      F.frequency.value = o.lp;
      s.connect(F);
      e = F;
    }
    e.connect(G);
    G.connect(this.out || this.m);
    if (o.echo) G.connect(this.dl);
    s.start(t);
    s.stop(t + dur + 0.05);
  }
  /** k = kind, len = size in metres, d = distance, pan = -1 left to 1 right */
  play(k, len = 1, d = 0, pan = 0) {
    if (!this.on) return;
    if (pan && this.c.createStereoPanner) {
      const p = this.c.createStereoPanner();
      p.pan.value = pan;
      p.connect(this.m);
      this.out = p;
      try {
        this.make(k, len, d);
      } finally {
        this.out = null;
      }
      setTimeout(() => p.disconnect(), 6000);
    } else this.make(k, len, d);
  }
  make(k, len, d) {
    const t = this.c.currentTime + 0.01,
      a = 1 / (1 + (d * d) / (60 + len * len * 9)),
      p = 1 / Math.sqrt(Math.max(0.4, len));
    if (k == "step") {
      const g = clamp(0.03 + len * 0.026, 0, 0.42) * a;
      this.burst(t, 0.05 + 0.02 * len, "lowpass", 900 * p + 120, 90, g * 0.8);
      if (len > 4) this.tone(t, 0.16 + 0.018 * len, "sine", 95 * p + 26, 24, g * 1.5);
      if (len < 4) this.burst(t, 0.04, "bandpass", 2600, 1400, 0.035 * a);
    } else if (k == "bite") {
      this.burst(t + 0.12, 0.07, "bandpass", 1500 * p + 300, 500, 0.16 * a);
      this.tone(t, 0.2, "sawtooth", 190 * p, 90 * p, 0.05 * a, { lp: 700 });
    } else if (k == "hit") {
      this.burst(t, 0.14, "lowpass", 1700, 180, 0.4 * a);
      this.burst(t + 0.03, 0.1, "bandpass", 2900, 900, 0.18 * a);
      this.tone(t, 0.2, "sine", 120 * p + 30, 38, 0.4 * a);
    } else if (k == "crunch") {
      for (let i = 0; i < 3; i++)
        this.burst(
          t + i * 0.06 * (1 + Math.random()),
          0.05,
          "bandpass",
          900 + Math.random() * 2600,
          600,
          0.13 * a,
          2,
        );
    } else if (k == "snort") {
      this.burst(t, 0.45, "bandpass", 420, 240, 0.3 * a, 1.4);
      this.tone(t, 0.5, "sawtooth", 70, 46, 0.18 * a, { lp: 320, fm: 23, fd: 14 });
    } else if (k == "growl") {
      this.tone(t, 1.1, "sawtooth", 64 * p + 30, 38, 0.3 * a, { lp: 420, fm: 27, fd: 18 });
      this.burst(t, 0.9, "bandpass", 500, 260, 0.12 * a);
    } else if (k == "hiss") {
      this.burst(t, 0.5, "highpass", 2300, 3200, 0.1 * a);
      this.tone(t, 0.35, "sawtooth", 230, 150, 0.06 * a, { lp: 900, fm: 40, fd: 40 });
    } else if (k == "call") {
      this.tone(t, 0.35, "triangle", 520 * p, 340 * p, 0.12 * a, { fm: 9, fd: 30, echo: 1 });
    } else if (k == "honk") {
      const f = clamp((260 / Math.sqrt(len)) * 1.6, 70, 220);
      this.tone(t, 1.15, "sawtooth", f * 0.82, f, 0.16 * a, { a: 0.14, lp: 620, fm: 5.5, fd: 4, echo: 1 });
      this.tone(t + 0.05, 1.05, "triangle", f * 1.64, f * 2, 0.07 * a, { a: 0.2, lp: 900, echo: 1 });
    } else if (k == "clonk") {
      this.burst(t, 0.09, "bandpass", 1250, 700, 0.42 * a, 2.2);
      this.tone(t, 0.16, "triangle", 340, 170, 0.26 * a);
      this.burst(t + 0.02, 0.18, "lowpass", 500, 120, 0.25 * a);
    } else if (k == "splash") {
      this.burst(t, 0.35 + 0.25 * len, "bandpass", 1500, 500, clamp(0.1 + 0.16 * len, 0, 0.34) * a, 0.5);
      this.burst(t + 0.05, 0.5 + 0.2 * len, "highpass", 2600, 1500, 0.06 * len * a);
      for (let i = 0; i < 3; i++)
        this.tone(
          t + 0.12 + i * 0.09 * Math.random() * 3,
          0.07,
          "sine",
          500 + Math.random() * 700,
          900 + Math.random() * 600,
          0.03 * a,
        );
    } else if (k == "squeak") {
      this.tone(t, 0.12, "triangle", 2300, 3100, 0.06 * a);
      this.tone(t + 0.14, 0.09, "triangle", 2700, 2100, 0.05 * a);
    } else if (k == "flap") {
      for (let i = 0; i < 9; i++)
        this.burst(
          t + i * 0.055 + Math.random() * 0.03,
          0.05,
          "bandpass",
          700 + Math.random() * 900,
          400,
          0.1 * a * (1 - i * 0.07),
          1.2,
        );
    } else if (k == "bird") {
      const b = 2100 + Math.random() * 1900,
        n = 2 + Math.floor(Math.random() * 4),
        up = Math.random() < 0.5;
      for (let i = 0; i < n; i++)
        this.tone(
          t + i * (0.09 + Math.random() * 0.05),
          0.075,
          "sine",
          b * (1 + (up ? i : -i) * 0.06),
          b * (1.12 + (up ? i : -i) * 0.06),
          0.035 * a,
          { echo: 1 },
        );
    } else if (k == "kree") {
      this.tone(t, 0.75, "sawtooth", 2300, 1250, 0.05 * a, { a: 0.03, lp: 3600, fm: 24, fd: 90, echo: 1 });
      this.tone(t, 0.7, "triangle", 2350, 1300, 0.07 * a, { a: 0.03, echo: 1 });
    } else if (k == "loon") {
      this.tone(t, 0.55, "triangle", 620, 930, 0.09 * a, { a: 0.08, echo: 1 });
      this.tone(t + 0.5, 1.1, "triangle", 930, 700, 0.09 * a, { a: 0.05, fm: 6, fd: 16, echo: 1 });
    } else if (k == "quack") {
      for (let i = 0; i < 3; i++)
        this.tone(t + i * 0.21, 0.15, "sawtooth", 430 - i * 24, 330 - i * 18, 0.1 * a, {
          a: 0.012,
          lp: 1500,
          fm: 48,
          fd: 26,
          echo: 1,
        });
    } else if (k == "horn") {
      const f = len > 9 ? 62 : 78;
      this.tone(t, 2.3, "sawtooth", f * 0.92, f * 1.04, 0.2 * a, {
        a: 0.3,
        lp: 380,
        fm: 4,
        fd: 1.4,
        echo: 1,
      });
      this.tone(t, 2.2, "triangle", f * 2, f * 2.08, 0.13 * a, { a: 0.35, echo: 1 });
      this.tone(t + 0.05, 2.1, "sine", f * 3, f * 3.1, 0.05 * a, { a: 0.4, echo: 1 });
    } else if (k == "croak") {
      const f = 170 + Math.random() * 120;
      for (let i = 0; i < 4; i++)
        this.tone(t + i * 0.055, 0.05, "square", f, f * 0.92, 0.035 * a, { lp: 900 });
    } else if (k == "pick") {
      this.burst(t, 0.035, "bandpass", 2600 + Math.random() * 900, 1400, 0.3 * a, 3);
      this.burst(t + 0.012, 0.12, "lowpass", 520, 120, 0.42 * a);
      for (let i = 0; i < 3; i++)
        this.burst(
          t + 0.07 + Math.random() * 0.2,
          0.03,
          "bandpass",
          1500 + Math.random() * 2200,
          900,
          0.05 * a,
          2,
        );
    } else if (k == "brush") {
      this.burst(
        t,
        0.16 + Math.random() * 0.06,
        "bandpass",
        3400 + Math.random() * 900,
        2300,
        0.055 * a,
        0.8,
      );
    } else if (k == "clonk") {
      this.tone(t, 0.13, "triangle", 610, 540, 0.16, { a: 0.002 });
      this.burst(t, 0.04, "bandpass", 2900, 2100, 0.22 * a, 4);
    } else if (k == "mud") {
      this.burst(t, 1.6, "lowpass", 420, 140, 0.3 * a);
      this.burst(t + 0.2, 1.1, "bandpass", 900, 400, 0.09 * a, 1);
    } else if (k == "heart") {
      this.tone(t, 0.16, "sine", 62, 38, 0.42, { a: 0.012 });
      this.tone(t + 0.21, 0.15, "sine", 54, 34, 0.26, { a: 0.012 });
    } else if (k == "crack") {
      const n = Math.min(9, Math.round(len));
      for (let i = 0; i < 2 + n; i++)
        this.burst(
          t + i * 0.022 * (1 + Math.random() * 1.6),
          0.016 + Math.random() * 0.03,
          "bandpass",
          2200 + Math.random() * 3800,
          1500,
          (0.1 + 0.02 * n) * a,
          3,
        );
      this.burst(t, 0.09, "lowpass", 620, 160, (0.12 + 0.03 * n) * a);
    } else if (k == "cheep") {
      const f = 1750 + Math.random() * 260;
      for (let i = 0; i < 2 + Math.round(Math.random()); i++)
        this.tone(t + i * 0.15, 0.11, "triangle", f * 0.8, f * 1.25, 0.075 * len * a, {
          a: 0.018,
          fm: 22,
          fd: 60,
          echo: 1,
        });
    } else if (k == "peep") {
      const f = 2500 + Math.random() * 500;
      this.tone(t, 0.13, "sine", f, f * 1.18, 0.022 * a, { echo: 1 });
    } else if (k == "ptero") {
      this.tone(t, 0.7, "sawtooth", 820, 430, 0.07 * a, { a: 0.06, lp: 1900, fm: 33, fd: 70, echo: 1 });
      this.burst(t, 0.5, "bandpass", 1900, 1100, 0.05 * a);
    } else if (k == "chirp") {
      for (let i = 0; i < 3; i++)
        this.tone(t + i * 0.11, 0.09, "triangle", 1500 + i * 180, 2100, 0.07 * a, { echo: 1 });
    } else if (k == "rumble") {
      this.tone(t, 3.4, "sine", 38, 26, 0.75 * a, { a: 0.5, fm: 5, fd: 3 });
      this.tone(t, 3.2, "triangle", 76, 52, 0.3 * a, { a: 0.5, fm: 7, fd: 4, lp: 260, echo: 1 });
      this.tone(t + 0.1, 2.9, "sawtooth", 57, 40, 0.1 * a, { a: 0.6, lp: 190, fm: 11, fd: 5 });
    } else if (k == "hurt") {
      this.tone(t, 0.4, "sawtooth", 420 * p, 170 * p, 0.16, { lp: 1300, fm: 31, fd: 40 });
    } else if (k == "sniff") {
      this.burst(t, 0.22, "bandpass", 1500, 2600, 0.07);
      this.burst(t + 0.3, 0.26, "bandpass", 1500, 2900, 0.08);
    } else if (k == "note") {
      this.tone(t, 1.2, "sine", 659, 659, 0.06, { echo: 1 });
      this.tone(t + 0.12, 1.4, "sine", 988, 988, 0.045, { echo: 1 });
    } else if (k == "year") {
      [220, 277, 330, 440, 554].forEach((f, i) =>
        this.tone(t + i * 0.16, 3.2, "triangle", f, f, 0.05, { a: 0.3, lp: 1200, echo: 1 }),
      );
    } else if (k == "die") {
      [220, 207, 165, 110].forEach((f, i) =>
        this.tone(t + i * 0.5, 2.6, "triangle", f, f * 0.98, 0.07, { a: 0.2, lp: 700, echo: 1 }),
      );
    } else if (k == "thunder") {
      this.burst(t, 2.8, "lowpass", 240, 46, 0.5 * a);
      this.tone(t, 2, "sine", 46, 24, 0.35 * a, { fm: 9, fd: 9 });
    } else if (k == "ui") this.tone(t, 0.09, "sine", 640, 700, 0.04);
  }
  update(dt, s) {
    if (!this.on) return;
    const g = (n, v, k = 1.5) => {
        n.gain.value = damp(n.gain.value, v, k, dt);
      },
      t = this.c.currentTime;
    const gust = 0.6 + 0.4 * Math.sin(t * 0.21) + 0.25 * Math.sin(t * 0.53 + 1);
    g(this.wind.G, (0.035 + 0.05 * s.storm + 0.02 * s.open) * gust);
    g(this.leaf.G, (0.006 + 0.012 * s.storm) * gust * (1 - s.open * 0.6));
    g(this.water.G, 0.1 * s.water);
    g(this.rain.G, 0.085 * s.rain);
    const q = (1 - s.storm) * (0.35 + 0.65 * s.night);
    this.bugs.forEach((b, i) => g(b, 0.0045 * q * (1 + Math.sin(t * (0.3 + i * 0.17) + i * 2)), 1));
    this.am = (this.am ?? 2) - dt;
    if (this.am < 0) {
      const day = 1 - s.night,
        q = Math.random();
      this.am = 0.25 + Math.random() * (s.night && s.water > 0.15 ? 0.5 : s.night ? 2.4 : 3.2);
      if (s.storm < 0.5) {
        if (s.night && q < 0.2 + s.water)
          this.play(
            Math.random() < 0.45 ? "croak" : "peep",
            0.2,
            (1 - s.water) * 30 + Math.random() * 26,
            Math.random() * 1.6 - 0.8,
          );
        else if (day && q < 0.75 - 0.35 * s.open)
          this.play("bird", 0.3, 14 + Math.random() * 40, Math.random() * 1.8 - 0.9);
      }
    }
    this.nt -= dt;
    if (this.nt < 0 && s.music) {
      this.nt = (s.title ? 2.6 : 7) + Math.random() * (s.title ? 2 : 9);
      const N = s.danger ? [110, 116.5, 164.8, 174.6] : [220, 246.9, 277.2, 329.6, 370, 440, 554.4],
        f = N[Math.floor(Math.random() * N.length)] * (Math.random() < 0.4 ? 0.5 : 1);
      this.tone(t + 0.02, 4.5, "sine", f, f, 0.042, { a: 0.9, echo: 1 });
      if (Math.random() < 0.5)
        this.tone(t + 0.9, 4, "triangle", f * 1.5, f * 1.5, 0.016, { a: 1, lp: 900, echo: 1 });
    }
  }
}
