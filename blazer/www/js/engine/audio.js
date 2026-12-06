// Dźwięk syntetyzowany na żywo (Web Audio): muzyka w stylu chiptune z prostego sekwencera i efekty.
// Ścieżki zapisane jako wzory nut: każdy element to szesnastka; nazwa nuty (np. C4, F#3), "-" cisza, "." przedłużenie.

const NOTE = { C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, F: 5, 'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11 };
const freq = (n) => { const m = /^([A-G][#b]?)(-?\d)$/.exec(n); if (!m) return 0; return 440 * Math.pow(2, (NOTE[m[1]] + (+m[2] + 1) * 12 - 69) / 12); };
const bars = (...b) => b.join(' ').trim().split(/\s+/);

// ---------------------------------------------------------------------------------------------
// utwory
// ---------------------------------------------------------------------------------------------
const TRACKS = {
  // poranek w domu Blazera: leniwie, C-dur
  dom: {
    bpm: 92, swing: 0.12,
    ch: [
      { w: 'tri', v: 0.30, n: bars(
        'C2 . . - C3 - - - G2 . . - E2 - - -', 'A1 . . - A2 - - - E2 . . - C2 - - -', 'F1 . . - F2 - - - C2 . . - A1 - - -', 'G1 . . - G2 - - - D2 . . - B1 - - -',
        'C2 . . - C3 - - - G2 . . - E2 - - -', 'A1 . . - A2 - - - E2 . . - C2 - - -', 'F1 . . - F2 - - - G1 . . - G2 - - -', 'C2 . . - G1 - - - C2 . . . - - - -') },
      { w: 'sq25', v: 0.11, n: bars(
        'E4 . - G4 - C5 . . B4 . - G4 . . - -', 'A4 . - C5 - E5 . . D5 . - C5 . . - -', 'F4 . - A4 - C5 . . A4 . - F4 . . - -', 'G4 . - B4 - D5 . . C5 . B4 . A4 . G4 .',
        'E4 . - G4 - C5 . . E5 . - D5 - C5 - -', 'A4 . - C5 - E5 . . G5 . - E5 . . - -', 'F5 . E5 . D5 . C5 . B4 . A4 . G4 . . .', 'C5 . . . G4 . . . C5 . . . - - - -') },
      { w: 'sq12', v: 0.05, n: bars(
        'C4 - E4 - G4 - E4 - C4 - E4 - G4 - E4 -', 'C4 - E4 - A4 - E4 - C4 - E4 - A4 - E4 -', 'C4 - F4 - A4 - F4 - C4 - F4 - A4 - F4 -', 'D4 - G4 - B4 - G4 - D4 - G4 - B4 - G4 -',
        'C4 - E4 - G4 - E4 - C4 - E4 - G4 - E4 -', 'C4 - E4 - A4 - E4 - C4 - E4 - A4 - E4 -', 'C4 - F4 - A4 - F4 - D4 - G4 - B4 - G4 -', 'C4 - E4 - G4 - E4 - C4 . . . - - - -') },
      { w: 'drum', v: 0.22, n: bars(
        'k - h - s - h - k - h k s - h -', 'k - h - s - h - k - h k s - h -', 'k - h - s - h - k - h k s - h -', 'k - h - s - h - k - h k s - s s',
        'k - h - s - h - k - h k s - h -', 'k - h - s - h - k - h k s - h -', 'k - h - s - h - k - h k s - h -', 'k - h - s - h - k - - - - - - -') },
    ],
  },
  // osiedle w słoneczne przedpołudnie: G-dur, spacerowo
  osiedle: {
    bpm: 104, swing: 0.1,
    ch: [
      { w: 'tri', v: 0.30, n: bars(
        'G1 - - - D2 - - - G2 - - - D2 - B1 -', 'C2 - - - G2 - - - C3 - - - G2 - E2 -', 'A1 - - - E2 - - - D2 - - - F#2 - A2 -', 'G1 - - - D2 - - - G2 - D2 - G1 - - -',
        'E2 - - - B2 - - - E2 - - - B1 - - -', 'C2 - - - G2 - - - C2 - - - E2 - - -', 'A1 - - - E2 - - - D2 - - - D2 - F#2 -', 'G1 - - - D2 - - - G1 . . . - - - -') },
      { w: 'sq25', v: 0.1, n: bars(
        'B4 . D5 . G5 . . . F#5 . E5 . D5 . . .', 'E5 . . . G5 . E5 . C5 . . . - - - -', 'C5 . E5 . A5 . . . G5 . F#5 . E5 . D5 .', 'D5 . . . B4 . . . G4 . . . - - - -',
        'G5 . F#5 . E5 . B4 . E5 . F#5 . G5 . . .', 'E5 . D5 . C5 . G4 . C5 . D5 . E5 . . .', 'F#5 . E5 . D5 . A4 . D5 . E5 . F#5 . A5 .', 'G5 . . . D5 . . . G4 . . . - - - -') },
      { w: 'drum', v: 0.18, n: bars(
        'k - h - s - h h k - h - s - h -', 'k - h - s - h h k - h - s - h -', 'k - h - s - h h k - h - s - h -', 'k - h - s - h h k - s - s - s s',
        'k - h - s - h h k - h - s - h -', 'k - h - s - h h k - h - s - h -', 'k - h - s - h h k - h - s - h -', 'k - h - s - h - k - - - - - - -') },
    ],
  },
  // ogród Ryukiego: d-moll pentatonicznie, cicho, na palcach
  ogrod: {
    bpm: 78, swing: 0,
    ch: [
      { w: 'pluck', v: 0.32, n: bars(
        'D2 - - - A2 - - - D2 - - - C3 - A2 -', 'D2 - - - A2 - - - D2 - - - F2 - G2 -', 'G2 - - - D3 - - - G2 - - - F2 - D2 -', 'A1 - - - E2 - - - A2 - - - C3 - A2 -') },
      { w: 'koto', v: 0.16, n: bars(
        'A4 - C5 - D5 . . - C5 - A4 - G4 . - -', 'F4 - G4 - A4 . . - - - D4 - F4 - G4 -', 'A4 - C5 - D5 - F5 . . - D5 - C5 - A4 -', 'G4 - F4 - D4 . . . - - - - - - - -') },
      { w: 'drum', v: 0.1, n: bars(
        'w - - - - - w - - - w - - - - -', 'w - - - - - w - - - w - - - w -', 'w - - - - - w - - - w - - - - -', 'w - - - - - w - w - w - - - - -') },
    ],
  },
  // pościg: a-moll, szybko i nerwowo
  poscig: {
    bpm: 168, swing: 0,
    ch: [
      { w: 'sq50', v: 0.13, n: bars(
        'A2 - A2 - A3 - A2 - A2 - A2 - G2 - G3 -', 'F2 - F2 - F3 - F2 - E2 - E2 - E3 - E2 -', 'A2 - A2 - A3 - A2 - C3 - C3 - B2 - B2 -', 'F2 - F2 - E2 - E2 - E2 - G#2 - B2 - E3 -') },
      { w: 'sq25', v: 0.11, n: bars(
        'A4 . . . E5 . . . D5 . C5 . B4 . G4 .', 'A4 . . . - - C5 . B4 . A4 . G#4 . E4 .', 'A4 . C5 . E5 . A5 . G5 . E5 . C5 . D5 .', 'C5 . B4 . A4 . G#4 . B4 . . . E5 . . .') },
      { w: 'sq12', v: 0.05, n: bars(
        'E5 E5 - E5 E5 - E5 E5 - E5 E5 - D5 D5 - D5', 'C5 C5 - C5 C5 - C5 C5 - B4 B4 - B4 B4 - B4', 'E5 E5 - E5 E5 - E5 E5 - G5 G5 - G5 G5 - G5', 'A5 A5 - A5 G#5 - G#5 G#5 - B5 B5 - B5 B5 - B5') },
      { w: 'drum', v: 0.24, n: bars(
        'k h h h s h k h k h h h s h k h', 'k h h h s h k h k h h h s h s s', 'k h h h s h k h k h h h s h k h', 'k h k h s h k h k h s h s s s s') },
    ],
  },
  // rozdział 2: przesłodzona piosenka z kreskówki o kucykach (tortura dla Blazera)
  kucyki: {
    bpm: 132, swing: 0.15,
    ch: [
      { w: 'tri', v: 0.26, n: bars('F2 - C3 - F2 - C3 - Bb1 - F2 - Bb1 - F2 -', 'C2 - G2 - C2 - G2 - F2 - C3 - F2 - C3 -', 'D2 - A2 - D2 - A2 - Bb1 - F2 - Bb1 - F2 -', 'C2 - G2 - C2 - E2 - F2 - C3 - F2 . . .') },
      { w: 'sq12', v: 0.12, n: bars('A5 . C6 . A5 . F5 . G5 . A5 . Bb5 . . .', 'G5 . E5 . C5 . E5 . F5 . . . - - - -', 'A5 . C6 . D6 . C6 . Bb5 . A5 . G5 . F5 .', 'G5 . . . E5 . . . F5 . . . . - F6 -') },
      { w: 'sq25', v: 0.05, n: bars('F4 A4 C5 A4 F4 A4 C5 A4 D4 F4 Bb4 F4 D4 F4 Bb4 F4', 'E4 G4 C5 G4 E4 G4 C5 G4 F4 A4 C5 A4 F4 A4 C5 A4', 'F4 A4 D5 A4 F4 A4 D5 A4 D4 F4 Bb4 F4 D4 F4 Bb4 F4', 'E4 G4 C5 G4 E4 G4 Bb4 G4 F4 A4 C5 A4 F4 . . .') },
      { w: 'drum', v: 0.14, n: bars('k - h h s - h h k - h h s - h h', 'k - h h s - h h k - h h s - h h', 'k - h h s - h h k - h h s - h h', 'k - h h s - h h k - s s s s s s') },
    ],
  },
  // piwnica Ryukiego: ponuro, kapanie wody
  piwnica: {
    bpm: 64, swing: 0,
    ch: [
      { w: 'tri', v: 0.3, n: bars('D2 . . . . . . . C#2 . . . . . . .', 'C2 . . . . . . . B1 . . . Bb1 . . .') },
      { w: 'pluck', v: 0.12, n: bars('- - - - A4 - - - - - - - G#4 - - -', '- - - - F4 - - - - - E4 - - - - -') },
      { w: 'drum', v: 0.08, n: bars('w - - - - - - - - - - w - - - -', '- - - - w - - - - - - - - - w -') },
    ],
  },
  // wieczorne śledztwo Rudego i Ashera: e-moll, skradająco, z jazzowym basem
  sledztwo: {
    bpm: 96, swing: 0.2,
    ch: [
      { w: 'tri', v: 0.3, n: bars('E2 - G2 - B2 - G2 - E2 - G2 - B2 - D3 -', 'C2 - E2 - G2 - E2 - C2 - E2 - G2 - B2 -', 'A1 - C2 - E2 - C2 - B1 - D#2 - F#2 - A2 -', 'E2 - G2 - B2 - G2 - E2 . . . - - - -') },
      { w: 'sq25', v: 0.09, n: bars('B4 . . G4 - E4 . . F#4 . G4 . A4 . . .', 'G4 . . E4 - C4 . . D4 . E4 . G4 . . .', 'C5 . . A4 - E4 . . D#4 . F#4 . A4 . B4 .', 'G4 . F#4 . E4 . . . . . - - - - - -') },
      { w: 'drum', v: 0.14, n: bars('k - h - s - h k - - h - s - h -', 'k - h - s - h k - - h - s - h -', 'k - h - s - h k - - h - s - h -', 'k - h - s - h - k - s - s s s s') },
    ],
  },
  // walka z Zbyszkiem: c-moll, ciężko i szybko
  potwor: {
    bpm: 150, swing: 0,
    ch: [
      { w: 'sq50', v: 0.13, n: bars('C2 C2 - C2 C3 - C2 - Eb2 Eb2 - Eb2 Eb3 - Eb2 -', 'Ab1 Ab1 - Ab1 Ab2 - Ab1 - G1 G1 - G1 G2 - B1 -', 'C2 C2 - C2 C3 - C2 - F2 F2 - F2 F3 - F2 -', 'Ab1 Ab1 - Ab1 G1 G1 - G1 G1 - B1 - D2 - G2 -') },
      { w: 'sq25', v: 0.11, n: bars('C5 . . . G4 . . . Eb5 . D5 . C5 . G4 .', 'Ab4 . . . C5 . . . B4 . . . G4 . . .', 'C5 . Eb5 . G5 . . . F5 . Eb5 . D5 . C5 .', 'Ab4 . G4 . F4 . Eb4 . D4 . . . G4 . . .') },
      { w: 'drum', v: 0.26, n: bars('k h s h k k s h k h s h k k s s', 'k h s h k k s h k h s h k k s s', 'k h s h k k s h k h s h k k s s', 'k k s k k k s k s s s s s s s s') },
    ],
  },
  // koniec rozdziału
  // epidemia: wolny, ciężki puls w d-moll (filmowa scenka końca rozdziału 2)
  zaraza: {
    bpm: 66, swing: 0,
    ch: [
      { w: 'tri', v: 0.38, n: bars('D2 . . . . . . . D2 . . . . . . .', 'A#1 . . . . . . . A#1 . . . . . . .', 'G1 . . . . . . . G1 . . . . . . .', 'A1 . . . . . . . A1 . . . C#2 . . .') },
      { w: 'sq12', v: 0.05, n: bars('A4 . . . - - - - G#4 . . . - - - -', 'F4 . . . - - - - E4 . . . - - - -', 'D4 . . . - - - - D#4 . . . - - - -', 'E4 . . . - - - - C#4 . . . - - - -') },
      { w: 'drum', v: 0.3, n: bars('k - - - - - - - k - - k - - - -', 'k - - - - - - - k - - k - - - -', 'k - - - - - - - k - - k - - - -', 'k - - - - - - - k - k k - k k k') },
    ],
  },
  koniec: {
    bpm: 110, swing: 0.1,
    ch: [
      { w: 'tri', v: 0.3, n: bars('C2 - - - G2 - - - C3 - - - G2 - - -', 'F1 - - - C2 - - - F2 - - - C2 - - -', 'D2 - - - A2 - - - G1 - - - D2 - - -', 'C2 - - - G2 - - - C2 . . . - - - -') },
      { w: 'sq25', v: 0.11, n: bars('E5 . G5 . C6 . . . B5 . G5 . E5 . . .', 'F5 . A5 . C6 . . . A5 . F5 . C5 . . .', 'D5 . F5 . A5 . . . G5 . F5 . D5 . B4 .', 'C5 . E5 . G5 . C6 . . . . . - - - -') },
      { w: 'drum', v: 0.16, n: bars('k - h - s - h - k - h - s - h -', 'k - h - s - h - k - h - s - h -', 'k - h - s - h - k - h - s - h -', 'k - h - s - h - k - - - - - - -') },
    ],
  },
  // przegrana (bez zapętlenia)
  przegrana: {
    bpm: 70, swing: 0, once: true,
    ch: [
      { w: 'tri', v: 0.32, n: bars('A2 . . . G#2 . . . G2 . . . F#2 . . .', 'F2 . . . . . . . . . . . - - - -') },
      { w: 'sq25', v: 0.09, n: bars('E4 . . . D#4 . . . D4 . . . C#4 . . .', 'C4 . . . . . . . . . . . - - - -') },
    ],
  },
};

// ---------------------------------------------------------------------------------------------
export class Sound {
  constructor() {
    this.ctx = null;
    this.vol = { music: 0.55, sfx: 0.7 };
    this.cur = null; this.want = null;
    this.waves = {};
  }

  /** Uruchomienie dźwięku po pierwszym dotknięciu/klawiszu (wymóg przeglądarek). */
  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ctx = this.ctx = new AC();
    this.master = ctx.createGain(); this.master.gain.value = 0.9; this.master.connect(ctx.destination);
    this.mus = ctx.createGain(); this.mus.gain.value = this.vol.music; this.mus.connect(this.master);
    this.fx = ctx.createGain(); this.fx.gain.value = this.vol.sfx; this.fx.connect(this.master);
    // fale prostokątne o różnym wypełnieniu (brzmienie konsol 8-bitowych)
    const pulse = (duty) => {
      const n = 48, re = new Float32Array(n), im = new Float32Array(n);
      for (let k = 1; k < n; k++) { re[k] = 0; im[k] = (2 / (k * Math.PI)) * Math.sin(k * Math.PI * duty); }
      return ctx.createPeriodicWave(re, im);
    };
    this.waves = { sq12: pulse(0.125), sq25: pulse(0.25), sq50: pulse(0.5) };
    const len = ctx.sampleRate;
    this.noise = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.tick = setInterval(() => this.schedule(), 25);
    if (this.want) this.music(this.want, true);
  }

  setVolume(kind, v) {
    this.vol[kind] = v;
    if (!this.ctx) return;
    (kind === 'music' ? this.mus : this.fx).gain.setTargetAtTime(v, this.ctx.currentTime, 0.05);
  }

  // ---------------------------------------------------------------------------- muzyka
  music(name, force = false) {
    if (!force && this.want === name) return;
    this.want = name;
    if (!this.ctx) return;
    const ctx = this.ctx;
    if (this.cur) { const g = this.cur.gain; g.gain.setTargetAtTime(0, ctx.currentTime, 0.15); setTimeout(() => g.disconnect(), 900); }
    this.cur = null;
    if (!name || !TRACKS[name]) return;
    const T = TRACKS[name];
    const gain = ctx.createGain(); gain.gain.value = 1; gain.connect(this.mus);
    const len = Math.max(...T.ch.map((c) => c.n.length));
    this.cur = { name, T, gain, step: 0, len, t: ctx.currentTime + 0.08 };
  }

  schedule() {
    const s = this.cur;
    if (!s || !this.ctx) return;
    const ctx = this.ctx, T = s.T;
    const dur = 60 / T.bpm / 4;
    while (s.t < ctx.currentTime + 0.15) {
      if (T.once && s.step >= s.len) { this.cur = null; return; }
      const i = s.step % s.len;
      const sw = (i % 2 === 1 ? T.swing : 0) * dur;
      for (const ch of T.ch) {
        const tok = ch.n[i % ch.n.length];
        if (!tok || tok === '-' || tok === '.') continue;
        // długość nuty: liczba kropek po niej
        let k = 1;
        while (ch.n[(i + k) % ch.n.length] === '.' && k < 16) k++;
        this.voice(ch, tok, s.t + sw, dur * k, s.gain);
      }
      s.t += dur; s.step++;
    }
  }

  voice(ch, tok, t, len, out) {
    const ctx = this.ctx;
    if (ch.w === 'drum') { this.drum(tok, t, ch.v, out); return; }
    const f = freq(tok);
    if (!f) return;
    const o = ctx.createOscillator(), g = ctx.createGain();
    if (this.waves[ch.w]) o.setPeriodicWave(this.waves[ch.w]);
    else o.type = ch.w === 'tri' || ch.w === 'pluck' ? 'triangle' : ch.w === 'koto' ? 'square' : 'square';
    if (ch.w === 'koto') o.setPeriodicWave(this.waves.sq12);
    o.frequency.value = f;
    const v = ch.v;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(v, t + 0.006);
    if (ch.w === 'pluck' || ch.w === 'koto') {
      g.gain.exponentialRampToValueAtTime(Math.max(0.001, v * 0.08), t + Math.min(len, 0.5));
      g.gain.linearRampToValueAtTime(0, t + Math.min(len, 0.5) + 0.05);
    } else {
      g.gain.setValueAtTime(v * 0.85, t + Math.max(0.01, len - 0.04));
      g.gain.linearRampToValueAtTime(0, t + len);
    }
    o.connect(g); g.connect(out);
    o.start(t); o.stop(t + len + 0.1);
  }

  drum(tok, t, v, out) {
    const ctx = this.ctx;
    if (tok === 'k') {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine'; o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.12);
      g.gain.setValueAtTime(v * 2.2, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.2);
      return;
    }
    const src = ctx.createBufferSource(); src.buffer = this.noise;
    const f = ctx.createBiquadFilter(), g = ctx.createGain();
    if (tok === 'h') { f.type = 'highpass'; f.frequency.value = 7000; g.gain.setValueAtTime(v * 0.5, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.04); }
    else if (tok === 's') { f.type = 'bandpass'; f.frequency.value = 1800; f.Q.value = 0.7; g.gain.setValueAtTime(v * 1.4, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.14); }
    else if (tok === 'w') { f.type = 'bandpass'; f.frequency.value = 1200; f.Q.value = 8; g.gain.setValueAtTime(v * 2.5, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.06); }
    else return;
    src.connect(f); f.connect(g); g.connect(out);
    src.start(t, Math.random() * 0.5); src.stop(t + 0.2);
  }

  // ---------------------------------------------------------------------------- efekty
  sfx(name) {
    const ctx = this.ctx;
    if (!ctx) return;
    const t = ctx.currentTime + 0.01, out = this.fx;
    const tone = (f0, f1, t0, d, type = 'square', v = 0.18) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      if (this.waves[type]) o.setPeriodicWave(this.waves[type]); else o.type = type;
      o.frequency.setValueAtTime(f0, t0);
      if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t0 + d);
      g.gain.setValueAtTime(v, t0); g.gain.exponentialRampToValueAtTime(0.001, t0 + d);
      o.connect(g); g.connect(out); o.start(t0); o.stop(t0 + d + 0.02);
    };
    const noise = (t0, d, ftype, fq, v = 0.3, sweep = null) => {
      const src = ctx.createBufferSource(); src.buffer = this.noise;
      const f = ctx.createBiquadFilter(); f.type = ftype; f.frequency.setValueAtTime(fq, t0);
      if (sweep) f.frequency.exponentialRampToValueAtTime(sweep, t0 + d);
      const g = ctx.createGain(); g.gain.setValueAtTime(v, t0); g.gain.exponentialRampToValueAtTime(0.001, t0 + d);
      src.connect(f); f.connect(g); g.connect(out); src.start(t0); src.stop(t0 + d + 0.02);
    };
    switch (name) {
      case 'cursor': tone(1400, 1400, t, 0.03, 'sq50', 0.07); break;
      case 'ok': tone(880, 880, t, 0.05, 'sq25', 0.1); tone(1320, 1320, t + 0.05, 0.07, 'sq25', 0.1); break;
      case 'cancel': tone(660, 660, t, 0.05, 'sq25', 0.1); tone(440, 440, t + 0.05, 0.08, 'sq25', 0.1); break;
      case 'buzz': tone(140, 120, t, 0.18, 'sq50', 0.12); break;
      case 'text': tone(900 + Math.random() * 120, 900, t, 0.015, 'sq50', 0.025); break;
      case 'item': [523, 659, 784, 1047].forEach((f, i) => tone(f, f, t + i * 0.07, 0.12, 'sq25', 0.12)); tone(1568, 1568, t + 0.3, 0.35, 'sq12', 0.1); break;
      case 'alert': tone(1568, 1568, t, 0.06, 'sq25', 0.16); tone(2093, 2093, t + 0.07, 0.16, 'sq25', 0.16); break;
      case 'door': noise(t, 0.18, 'lowpass', 900, 0.4); tone(110, 70, t, 0.18, 'sine', 0.4); break;
      case 'slam': noise(t, 0.3, 'lowpass', 600, 0.7); tone(90, 45, t, 0.3, 'sine', 0.7); break;
      case 'bang': [0, 0.22, 0.44].forEach((d) => { noise(t + d, 0.12, 'lowpass', 500, 0.6); tone(80, 50, t + d, 0.14, 'sine', 0.6); }); break;
      case 'squeeze': {
        const o = ctx.createOscillator(), g = ctx.createGain(), lfo = ctx.createOscillator(), lg = ctx.createGain();
        o.type = 'sine'; o.frequency.setValueAtTime(950, t); o.frequency.exponentialRampToValueAtTime(260, t + 0.7);
        lfo.frequency.value = 9; lg.gain.value = 18; lfo.connect(lg); lg.connect(o.frequency);
        g.gain.setValueAtTime(0.16, t); g.gain.linearRampToValueAtTime(0.0, t + 0.75);
        o.connect(g); g.connect(out); o.start(t); lfo.start(t); o.stop(t + 0.8); lfo.stop(t + 0.8);
        break;
      }
      case 'pop': tone(300, 1200, t, 0.08, 'sine', 0.2); break;
      case 'caught': noise(t, 0.6, 'lowpass', 2400, 0.7, 200); tone(196, 98, t, 0.6, 'sq50', 0.16); break;
      case 'growl': { const o = ctx.createOscillator(), gg = ctx.createGain(), f = ctx.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.setValueAtTime(70, t); for (let i = 1; i < 12; i++) o.frequency.linearRampToValueAtTime(55 + (i % 3) * 22, t + i * 0.08); f.type = 'lowpass'; f.frequency.value = 320; gg.gain.setValueAtTime(0, t); gg.gain.linearRampToValueAtTime(0.5, t + 0.15); gg.gain.linearRampToValueAtTime(0.35, t + 0.6); gg.gain.linearRampToValueAtTime(0, t + 1.0); o.connect(f); f.connect(gg); gg.connect(out); o.start(t); o.stop(t + 1.05); break; }
      case 'chomp': noise(t, 0.07, 'bandpass', 1800, 0.35, 400); noise(t + 0.16, 0.07, 'bandpass', 1500, 0.3, 400); break;
      case 'bonk': noise(t, 0.05, 'highpass', 2500, 0.8); tone(900, 300, t, 0.08, 'sq25', 0.3); noise(t + 0.02, 0.4, 'lowpass', 400, 0.9); tone(120, 40, t + 0.02, 0.5, 'sine', 0.9); break;
      case 'rustle': noise(t, 0.35, 'highpass', 3000, 0.25); noise(t + 0.12, 0.25, 'highpass', 4000, 0.2); break;
      case 'step': noise(t, 0.08, 'lowpass', 500, 0.35); tone(90, 60, t, 0.06, 'sine', 0.25); break;
      case 'thud': noise(t, 0.25, 'lowpass', 300, 0.9); tone(70, 35, t, 0.3, 'sine', 0.9); break;
      case 'whoosh': noise(t, 0.35, 'bandpass', 1200, 0.35, 2000); break;
      case 'snore': { const o = ctx.createOscillator(), gg = ctx.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(90, t); o.frequency.linearRampToValueAtTime(70, t + 0.8); gg.gain.setValueAtTime(0, t); gg.gain.linearRampToValueAtTime(0.12, t + 0.3); gg.gain.linearRampToValueAtTime(0, t + 0.9); const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 500; o.connect(f); f.connect(gg); gg.connect(out); o.start(t); o.stop(t + 0.95); break; }
      case 'roar': { const o = ctx.createOscillator(), gg = ctx.createGain(), f = ctx.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.setValueAtTime(160, t); o.frequency.linearRampToValueAtTime(70, t + 0.9); f.type = 'lowpass'; f.frequency.setValueAtTime(900, t); f.frequency.linearRampToValueAtTime(300, t + 1); gg.gain.setValueAtTime(0, t); gg.gain.linearRampToValueAtTime(0.6, t + 0.08); gg.gain.linearRampToValueAtTime(0, t + 1.1); o.connect(f); f.connect(gg); gg.connect(out); o.start(t); o.stop(t + 1.15); noise(t, 0.9, 'bandpass', 700, 0.45, 300); break; }
      case 'burp': { const o = ctx.createOscillator(), gg = ctx.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(110, t); for (let i = 1; i < 8; i++) o.frequency.linearRampToValueAtTime(80 + (i % 2) * 30, t + i * 0.06); gg.gain.setValueAtTime(0, t); gg.gain.linearRampToValueAtTime(0.4, t + 0.05); gg.gain.linearRampToValueAtTime(0, t + 0.5); const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 500; o.connect(f); f.connect(gg); gg.connect(out); o.start(t); o.stop(t + 0.55); break; }
      case 'squish': noise(t, 0.25, 'lowpass', 900, 0.5, 200); tone(220, 90, t, 0.2, 'sine', 0.3); break;
      case 'pour': noise(t, 0.9, 'bandpass', 1600, 0.25, 800); noise(t + 0.2, 0.6, 'bandpass', 900, 0.2, 400); break;
      case 'creak': tone(320, 260, t, 0.35, 'sq50', 0.05); noise(t, 0.3, 'bandpass', 1200, 0.15, 600); break;
      case 'lock': noise(t, 0.04, 'highpass', 3000, 0.5); noise(t + 0.09, 0.05, 'highpass', 2500, 0.5); tone(1800, 1400, t + 0.09, 0.04, 'sq25', 0.1); break;
      case 'splash': noise(t, 0.5, 'bandpass', 2500, 0.4, 500); break;
      case 'heart': tone(70, 50, t, 0.12, 'sine', 0.5); tone(70, 50, t + 0.18, 0.12, 'sine', 0.4); break;
      case 'save': [784, 988, 1175].forEach((f, i) => tone(f, f, t + i * 0.06, 0.1, 'sq25', 0.08)); break;
      case 'meow': { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(600, t); o.frequency.linearRampToValueAtTime(900, t + 0.12); o.frequency.linearRampToValueAtTime(500, t + 0.35); const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1400; f.Q.value = 3; g.gain.setValueAtTime(0.0, t); g.gain.linearRampToValueAtTime(0.18, t + 0.05); g.gain.linearRampToValueAtTime(0, t + 0.38); o.connect(f); f.connect(g); g.connect(out); o.start(t); o.stop(t + 0.4); break; }
      // --- filmowa scenka
      case 'thunder': noise(t, 2.6, 'lowpass', 900, 0.9, 80); tone(60, 30, t, 2.2, 'sine', 0.6); noise(t + 0.05, 0.3, 'highpass', 1500, 0.4); break;
      case 'scream': {
        for (const [f0, v] of [[620, 0.22], [930, 0.12], [1240, 0.07]]) {
          const o = ctx.createOscillator(), gg = ctx.createGain(), f = ctx.createBiquadFilter();
          o.type = 'sawtooth'; o.frequency.setValueAtTime(f0 * 0.7, t); o.frequency.linearRampToValueAtTime(f0, t + 0.15);
          for (let i = 1; i < 20; i++) o.frequency.linearRampToValueAtTime(f0 * (1 + Math.sin(i * 1.7) * 0.04) * (1 - i * 0.012), t + 0.15 + i * 0.08);
          f.type = 'bandpass'; f.frequency.value = 1500; f.Q.value = 1.2;
          gg.gain.setValueAtTime(0, t); gg.gain.linearRampToValueAtTime(v, t + 0.08); gg.gain.setValueAtTime(v, t + 1.4); gg.gain.linearRampToValueAtTime(0, t + 1.9);
          o.connect(f); f.connect(gg); gg.connect(out); o.start(t); o.stop(t + 2);
        }
        noise(t, 1.8, 'bandpass', 2600, 0.12, 1800); break;
      }
      case 'splat': noise(t, 0.35, 'lowpass', 1400, 0.9, 150); tone(160, 50, t, 0.25, 'sine', 0.7); noise(t + 0.05, 0.6, 'bandpass', 3000, 0.25, 800); break;
      case 'bite': noise(t, 0.06, 'highpass', 2000, 0.9); noise(t + 0.03, 0.25, 'bandpass', 900, 0.8, 300); tone(200, 60, t, 0.2, 'sine', 0.6); break;
      case 'siren': { const o = ctx.createOscillator(), gg = ctx.createGain(); o.type = 'triangle'; for (let i = 0; i < 8; i++) { o.frequency.setValueAtTime(i % 2 ? 960 : 700, t + i * 0.45); } gg.gain.setValueAtTime(0, t); gg.gain.linearRampToValueAtTime(0.09, t + 0.3); gg.gain.setValueAtTime(0.09, t + 3.2); gg.gain.linearRampToValueAtTime(0, t + 3.6); o.connect(gg); gg.connect(out); o.start(t); o.stop(t + 3.7); break; }
      case 'flatline': tone(988, 988, t, 2.4, 'sine', 0.12); break;
      case 'beep': tone(988, 988, t, 0.12, 'sine', 0.12); break;
      case 'sting': noise(t, 1.2, 'highpass', 4000, 0.3, 9000); [0, 1, 2].forEach((i) => tone(110 * (i + 1) * 1.06, 55 * (i + 1), t, 1.4, 'sawtooth', 0.12)); break;
      case 'groan': { const o = ctx.createOscillator(), gg = ctx.createGain(), f = ctx.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.setValueAtTime(95, t); for (let i = 1; i < 14; i++) o.frequency.linearRampToValueAtTime(80 + Math.sin(i * 2.1) * 20, t + i * 0.1); f.type = 'bandpass'; f.frequency.value = 600; f.Q.value = 2; gg.gain.setValueAtTime(0, t); gg.gain.linearRampToValueAtTime(0.5, t + 0.2); gg.gain.linearRampToValueAtTime(0, t + 1.5); o.connect(f); f.connect(gg); gg.connect(out); o.start(t); o.stop(t + 1.55); break; }
      case 'screams': for (let i = 0; i < 6; i++) { const t0 = t + i * 0.35 + Math.random() * 0.2, f0 = 700 + Math.random() * 600; tone(f0, f0 * 0.8, t0, 0.6, 'sawtooth', 0.04); } noise(t, 2.5, 'bandpass', 1800, 0.08, 1200); break;
      case 'tick': noise(t, 0.03, 'highpass', 4000, 0.4); break;
      case 'hehe': [0, 0.14, 0.28].forEach((d) => { noise(t + d, 0.09, 'bandpass', 3200, 0.25, 2600); tone(520 - d * 300, 380, t + d, 0.08, 'sq25', 0.05); }); break;
      case 'gulp': [0, 0.35].forEach((d) => { tone(180, 90, t + d, 0.15, 'sine', 0.4); noise(t + d, 0.12, 'lowpass', 700, 0.3); }); break;
      case 'crash': noise(t, 1.0, 'highpass', 2500, 0.6, 6000); noise(t, 0.5, 'lowpass', 400, 0.8); break;
      default: break;
    }
  }

  // ---------------------------------------------------------------------------- tła (pętle)
  /** Ciągły dźwięk tła: 'rain', 'drone', 'fire', 'wind'; null wyłącza wszystkie. */
  amb(name, v = 1) {
    const ctx = this.ctx;
    this.ambs = this.ambs || {};
    if (!name) { for (const k of Object.keys(this.ambs)) this.amb(k, 0); return; }
    const cur = this.ambs[name];
    if (!ctx) return;
    if (v <= 0) { if (cur) { cur.g.gain.setTargetAtTime(0, ctx.currentTime, 0.3); const c = cur; setTimeout(() => { try { c.src.stop(); } catch (e) { /* już zatrzymane */ } }, 2000); delete this.ambs[name]; } return; }
    if (cur) { cur.g.gain.setTargetAtTime(cur.base * v, ctx.currentTime, 0.3); return; }
    const src = ctx.createBufferSource(); src.buffer = this.noise; src.loop = true;
    const f = ctx.createBiquadFilter(), g = ctx.createGain();
    let base = 0.2;
    if (name === 'rain') { f.type = 'highpass'; f.frequency.value = 1800; base = 0.16; }
    else if (name === 'drone') { f.type = 'lowpass'; f.frequency.value = 120; base = 0.9; }
    else if (name === 'fire') { f.type = 'bandpass'; f.frequency.value = 500; f.Q.value = 0.6; base = 0.3; }
    else { f.type = 'lowpass'; f.frequency.value = 500; base = 0.25; }
    g.gain.value = 0; g.gain.setTargetAtTime(base * v, ctx.currentTime, 0.4);
    src.connect(f); f.connect(g); g.connect(this.fx); src.start();
    this.ambs[name] = { src, g, base };
  }
}
