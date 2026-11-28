// Widok meczu 3D (tryb zawodnika): realistyczne modele piłkarzy (MakeHuman CC0) z animacjami z nagrań ruchu (CMU)
// i ręcznymi, stadion, piłka, kamera telewizyjna z góry z trybuny bocznej (jak w grach FIFA), minimapa.
// Ten sam interfejs co Pitch2D (play, pause, destroy, attach, setRate), więc ekran meczu może przełączać widoki.
import * as THREE from '../vendor/three/three.module.min.js';
import { GLTFLoader } from '../vendor/three/GLTFLoader.js';
import { clone as skClone } from '../vendor/three/SkeletonUtils.js';
import { matchKits } from '../data/kits.js';

const PW = 68, PL = 105;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const wrapA = (a) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
const MODELS = 'models/';
const VARIANTS = 10;
const LOD_FAR = 24; // m: dalej uproszczony model

/** Z boiska (x 0..68, y 0..105) do świata 3D (x w prawo, y w górę, z do kamery). */
export const W3 = (x, y) => [x - PW / 2, PL / 2 - y];
/** Kąt kierunku na boisku → obrót modelu wokół osi Y (model patrzy w +Z). */
const yawOf = (f) => Math.atan2(Math.cos(f), -Math.sin(f));

const hashPid = (p) => { let h = 2166136261; for (const c of String(p)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return Math.abs(h); };

// ---------------------------------------------------------------------------------------------
// tekstury proceduralne
// ---------------------------------------------------------------------------------------------
function canvasTex(w, h, draw, opts = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = opts.srgb === false ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  if (opts.repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...opts.repeat); }
  t.anisotropy = opts.aniso || 4;
  return t;
}

/** Faktura trawy (drobne źdźbła), powtarzana na murawie. */
function grassTex() {
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#808080'; g.fillRect(0, 0, w, h);
    let s = 12345;
    const rnd = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; };
    for (let i = 0; i < 26000; i++) {
      const x = rnd() * w, y = rnd() * h, l = 2 + rnd() * 5, v = 95 + rnd() * 70;
      g.strokeStyle = `rgb(${v},${v + 8},${v})`; g.lineWidth = 0.8;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rnd() - 0.5) * 1.5, y - l); g.stroke();
    }
  }, { repeat: [1, 1], aniso: 8, srgb: false });
}

/** Piłka: klasyczny wzór (12 czarnych pięciokątów na białej skórze), szwy, mapowanie równokątne. */
function ballTex() {
  const phi = (1 + Math.sqrt(5)) / 2;
  const V = [[-1, phi, 0], [1, phi, 0], [-1, -phi, 0], [1, -phi, 0], [0, -1, phi], [0, 1, phi], [0, -1, -phi], [0, 1, -phi], [phi, 0, -1], [phi, 0, 1], [-phi, 0, -1], [-phi, 0, 1]]
    .map((v) => { const l = Math.hypot(...v); return v.map((x) => x / l); });
  return canvasTex(1024, 512, (g, w, h) => {
    const img = g.createImageData(w, h), d = img.data;
    for (let y = 0; y < h; y++) {
      const lat = Math.PI * (y / h);
      for (let x = 0; x < w; x++) {
        const lon = 2 * Math.PI * (x / w);
        const p = [Math.sin(lat) * Math.cos(lon), Math.cos(lat), Math.sin(lat) * Math.sin(lon)];
        let best = -2, second = -2;
        for (const v of V) { const c = p[0] * v[0] + p[1] * v[1] + p[2] * v[2]; if (c > best) { second = best; best = c; } else if (c > second) second = c; }
        let col = 245;
        if (best > 0.93) col = 22;
        else if (best - second < 0.012 || Math.abs(best - 0.93) < 0.004) col = 150; // szwy
        const k = (y * w + x) * 4;
        d[k] = d[k + 1] = d[k + 2] = col; d[k + 3] = 255;
      }
    }
    g.putImageData(img, 0, 0);
  });
}

/** Siatka bramki (przezroczysta). */
function netTex() {
  return canvasTex(128, 128, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 3;
    for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo((i * w) / 8, 0); g.lineTo((i * w) / 8, h); g.stroke(); g.beginPath(); g.moveTo(0, (i * h) / 8); g.lineTo(w, (i * h) / 8); g.stroke(); }
  }, { repeat: [20, 5] });
}

/** Kibice na trybunach: rzędy kolorowych postaci. */
function crowdTex(colors) {
  return canvasTex(512, 256, (g, w, h) => {
    g.fillStyle = '#1b2230'; g.fillRect(0, 0, w, h);
    let s = 777;
    const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    for (let row = 0; row < 16; row++) {
      for (let i = 0; i < 64; i++) {
        const x = i * 8 + (row % 2) * 4 + rnd() * 2, y = row * 16 + 3;
        const c = rnd() < 0.55 ? colors[Math.floor(rnd() * colors.length)] : ['#c9c9c9', '#3a3a3a', '#7a5a40', '#e8d0b0', '#2b3d6b'][Math.floor(rnd() * 5)];
        g.fillStyle = c; g.fillRect(x, y + 5, 6, 8);
        g.fillStyle = ['#e9c9a8', '#c99a72', '#8a5a3a', '#5a3a22'][Math.floor(rnd() * 4)]; g.beginPath(); g.arc(x + 3, y + 3, 2.6, 0, 7); g.fill();
      }
    }
  }, { repeat: [10, 1] });
}

/** Cień pod zawodnikiem (miękka plama). */
function blobTex() {
  return canvasTex(64, 64, (g, w) => {
    const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    gr.addColorStop(0, 'rgba(0,0,0,0.55)'); gr.addColorStop(0.6, 'rgba(0,0,0,0.25)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, w);
  }, { srgb: false });
}

// ---------------------------------------------------------------------------------------------
// stroje: kolory i wzory w shaderze (pozycja w pozie spoczynkowej → pasy, szachownica, szarfa, poziomy pas)
// ---------------------------------------------------------------------------------------------
const PAT = { '': 0, s: 1, c: 2, d: 3, h: 4 };
function kitMaterial(base, main, second, pat) {
  const m = base.clone();
  m.color = new THREE.Color(main);
  m.userData.kit = { main: new THREE.Color(main), second: new THREE.Color(second), pat: PAT[pat] || 0 };
  if (!m.userData.kit.pat) return m;
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uSecond = { value: m.userData.kit.second };
    sh.uniforms.uPat = { value: m.userData.kit.pat };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vBind;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvBind = position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vBind;\nuniform vec3 uSecond;\nuniform int uPat;')
      .replace('#include <color_fragment>', `#include <color_fragment>
      {
        float m = 0.0;
        if (uPat == 1) m = step(0.5, fract(vBind.x / 0.16 + 0.25));
        else if (uPat == 2) m = mod(floor(vBind.x / 0.1) + floor(vBind.y / 0.1), 2.0);
        else if (uPat == 3) m = step(abs(vBind.x * 0.9 + (vBind.y - 1.25) * 0.9), 0.07);
        else if (uPat == 4) m = step(abs(vBind.y - 1.3), 0.08);
        diffuseColor.rgb = mix(diffuseColor.rgb, uSecond, m);
      }`);
  };
  m.customProgramCacheKey = () => `kitpat${m.userData.kit.pat}`;
  return m;
}

/** Nadruk na plecach: nazwisko i numer. Z przodu: herb klubu i mały numer. */
function backDecal(name, num, color) {
  return canvasTex(256, 256, (g) => {
    g.clearRect(0, 0, 256, 256);
    g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    const nm = String(name || '').toUpperCase();
    g.font = `bold ${nm.length > 10 ? 26 : 32}px Arial, sans-serif`;
    g.fillText(nm, 128, 50);
    g.font = 'bold 150px Arial, sans-serif';
    g.fillText(String(num), 128, 208);
  });
}
function frontDecal(num, color, crest) {
  return canvasTex(256, 256, (g) => {
    g.clearRect(0, 0, 256, 256);
    // herb na lewej piersi zawodnika (prawa strona tekstury)
    g.fillStyle = crest[0]; g.strokeStyle = crest[1]; g.lineWidth = 4;
    g.beginPath(); g.moveTo(178, 42); g.lineTo(212, 42); g.lineTo(212, 70); g.quadraticCurveTo(195, 92, 195, 92); g.quadraticCurveTo(178, 80, 178, 70); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = color; g.font = 'bold 44px Arial, sans-serif'; g.textAlign = 'center';
    g.fillText(String(num), 128, 118);
  });
}

// ---------------------------------------------------------------------------------------------
// zawodnik: model, animacje, wybór ruchu
// ---------------------------------------------------------------------------------------------
// Ruch: drabina prędkości do przodu (chód → trucht → bieg → sprint) z jedną wspólną fazą kroku, więc
// przejścia są płynne i stopy nie ślizgają się; do tego cofanie się i krok odstawno-dostawny w obie strony.
const FWD = ['walk', 'jog', 'run', 'sprint'];
const DIRS = ['walk_back', 'shuffle_r', 'shuffle_l'];
const POSES = ['idle', 'gk_ready', 'gk_hold'];
const KICKS = new Set(['shot', 'pass', 'header', 'throw_in']);
const HOLD = { fall: 'down', gk_dive_left: 'dive', gk_dive_right: 'dive', slide: 'slide' };
// kopnięcie: animacja startuje tuż przed uderzeniem i jest przyspieszona, piłka czeka przy stopie do kontaktu
const SYNC_LEAD = 0.085, SYNC_SCALE = 1.4;
const ease = (cur, tgt, dt, tau) => cur + (tgt - cur) * (1 - Math.exp(-dt / tau));
const sstep = (x) => { const t = clamp(x, 0, 1); return t * t * (3 - 2 * t); };

class PlayerView {
  constructor(view, agent, side, variant, opts) {
    this.v = view; this.a = agent; this.side = side; this.variant = variant;
    const T = view.templates[variant];
    this.root = skClone(T.scene);
    this.root.name = `p${side}_${agent.pid}`;
    this.root.rotation.order = 'YXZ';
    this.lod0 = []; this.lod1 = []; this.gkOnly = []; this.fieldOnly = []; this.faceParts = [];
    const isGk = !!agent.gk || opts.gk;
    this.isGk = isGk;
    this.root.traverse((o) => {
      if (!o.isMesh) return;
      const grp = (o.parent && o.parent.type === 'Group' && !o.parent.isBone) ? o.parent.name : o.name;
      const top = grp.replace(/_\d+$/, '');
      const base = top.replace('_lod1', '');
      o.frustumCulled = true;
      o.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.95, 0), 1.9);
      o.castShadow = view.quality >= 2;
      if (top.endsWith('_lod1')) this.lod1.push(o); else if (base !== 'hair') this.lod0.push(o);
      if (['eyes', 'eyebrows', 'eyelashes'].includes(base)) this.faceParts.push(o);
      if (['gk_shirt', 'gk_gloves', 'gk_decal_back'].includes(base)) this.gkOnly.push(o);
      if (['kit_shirt', 'body_forearms', 'kit_decal_front', 'kit_decal_back'].includes(base)) this.fieldOnly.push(o);
      if (base === 'hair') this.hair = o;
      // stroje drużyny
      const mats = isGk ? view.gkMats[side] : view.teamMats[side];
      const mn = o.material.name;
      if (mats[mn]) o.material = mats[mn];
      if (mn === 'kit_boots') o.material = view.bootMat(hashPid(agent.pid));
      if (side === 2 && mn.includes('decal')) o.visible = false; // sędziowie bez nadruków
      else if (mn === 'kit_decal_back' || mn === 'gk_decal_back') o.material = view.decalMat('b', side, agent, isGk);
      else if (mn === 'kit_decal_front') o.material = view.decalMat('f', side, agent, false);
    });
    for (const o of isGk ? this.fieldOnly : this.gkOnly) o.visible = false;
    if (opts.bald && this.hair) this.hair.visible = false;
    if (opts.hairTint && this.hair) { this.hair.material = this.hair.material.clone(); this.hair.material.color = new THREE.Color(opts.hairTint); }
    this.lodLevel = -1;
    this.setLod(0);
    // cień
    this.blob = new THREE.Mesh(view.blobGeo, view.blobMat);
    this.blob.rotation.x = -Math.PI / 2; this.blob.position.y = 0.012; this.blob.renderOrder = 1;
    this.root.add(this.blob);
    view.scene.add(this.root);
    // animacje
    this.mixer = new THREE.AnimationMixer(this.root);
    this.actions = {};
    for (const [name, clip] of Object.entries(view.clipsFor(variant))) {
      const act = this.mixer.clipAction(clip);
      const meta = view.clipMeta[name] || {};
      if (!meta.loop) { act.setLoop(THREE.LoopOnce, 1); act.clampWhenFinished = true; }
      this.actions[name] = act;
    }
    this.hips = this.root.getObjectByName('Hips');
    this.head = this.root.getObjectByName('Head');
    // wzrost wariantu: dłuższe nogi, dłuższy krok
    this.k = this.hips ? this.hips.position.y / (view.hipsRest[1] || 1) : 1;
    const h = hashPid(`${side}${agent.pid}`);
    this.loco = {};
    for (const name of [...POSES, ...FWD, 'dribble', ...DIRS]) {
      const act = this.actions[name];
      if (!act) continue;
      const meta = view.clipMeta[name] || {};
      const dur = act.getClip().duration;
      const sync = !POSES.includes(name);
      act.enabled = true; act.setEffectiveTimeScale(sync ? 0 : 1); act.setEffectiveWeight(0); act.play();
      if (!sync) act.time = ((h % 97) / 97) * dur; // postawy nie w jednym rytmie u wszystkich
      this.loco[name] = { act, w: 0, dur, sync, speed: (meta.speed || 0) * this.k, stride: (meta.speed || 0) * dur * this.k };
    }
    this.ladder = FWD.filter((n) => this.loco[n]).map((n) => this.loco[n]).map((l, i) => ({ ...l, name: FWD.filter((n) => this.loco[n])[i] }));
    this.phase = (h % 101) / 101;
    this.os = null; this.osOld = null;
    this.yaw = yawOf(agent.face || 0); this.yawRate = 0; this.roll = 0; this.leanF = 0;
    this.vx = 0; this.vy = 0; this.spd = 0; this.acc = 0;
    this.px = agent.x; this.py = agent.y;
    this.faceBall = false;
    this.lastState = agent.state;
    this.prevKickT = 0; this.lastShot = -9;
    this.loco[isGk ? 'gk_ready' : 'idle'] && (this.loco[isGk ? 'gk_ready' : 'idle'].w = 1);
  }

  setLod(l) {
    if (l === this.lodLevel) return;
    this.lodLevel = l;
    const gk = this.isGk;
    const okKit = (o) => !(gk ? this.fieldOnly : this.gkOnly).includes(o) && !this.lodHidden?.has(o);
    for (const o of this.lod0) o.visible = l === 0 && okKit(o);
    for (const o of this.lod1) {
      const nm = ((o.parent && o.parent.type === 'Group' && !o.parent.isBone) ? o.parent.name : o.name).replace(/_\d+$/, '').replace('_lod1', '');
      o.visible = l === 1 && !(gk ? ['kit_shirt', 'body_forearms', 'kit_decal_back'] : ['gk_shirt', 'gk_gloves', 'gk_decal_back']).includes(nm);
    }
  }

  /** Ruch jednorazowy (strzał, podanie, parada, upadek…) nałożony na chód i bieg z płynnym wejściem i wyjściem.
   *  sync: kopnięcie zgrane z chwilą uderzenia piłki (krótki zamach przyspieszony). */
  shot(name, opts = {}) {
    const act = this.actions[name];
    if (!act) return;
    const meta = this.v.clipMeta[name] || {};
    let time = opts.time ?? 0, scale = opts.scale ?? 1;
    if (opts.sync && meta.event != null) { time = Math.max(0, meta.event - SYNC_LEAD * SYNC_SCALE); scale = opts.scale ?? SYNC_SCALE; }
    const prev = this.os;
    if (prev && prev.act !== act) {
      if (this.osOld) this.osOld.act.stop();
      this.osOld = { act: prev.act, w: prev.w };
    }
    act.reset(); act.time = time; act.setEffectiveTimeScale(scale); act.play();
    this.os = { name, act, w: prev && prev.act === act ? prev.w : 0, fadeIn: opts.fade ?? 0.1, out: false, dur: act.getClip().duration, kick: KICKS.has(name), ev: meta.event };
    act.setEffectiveWeight(this.os.w);
    this.lastShot = this.v.sim.t;
  }

  /** Wagi chodu/biegu dla prędkości s (m/s): drabina do przodu, przy prowadzeniu piłki krok dryblingu. */
  ladderAt(s, own) {
    const L = this.ladder, w = {};
    let stride;
    if (!L.length) return { w, stride: 1.5 };
    if (s <= L[0].speed) { w[L[0].name] = 1; stride = L[0].stride; }
    else if (s >= L[L.length - 1].speed) {
      const top = L[L.length - 1];
      w[top.name] = 1;
      // powyżej prędkości nagrania: dłuższy krok i szybsze tempo po równo
      stride = top.stride * Math.sqrt(s / top.speed);
    } else {
      for (let i = 0; i < L.length - 1; i++) {
        if (s > L[i + 1].speed) continue;
        const t = (s - L[i].speed) / (L[i + 1].speed - L[i].speed);
        w[L[i].name] = 1 - t; w[L[i + 1].name] = t;
        stride = lerp(L[i].stride, L[i + 1].stride, t);
        break;
      }
    }
    const D = this.loco.dribble;
    if (own && D) {
      const d = s <= 3.8 ? 1 : s >= 5.4 ? 0 : (5.4 - s) / 1.6;
      if (d > 0) {
        for (const k of Object.keys(w)) w[k] *= 1 - d;
        w.dribble = d;
        stride = lerp(stride, D.stride * Math.max(1, Math.sqrt(s / D.speed)), d);
      }
    }
    return { w, stride };
  }

  update(dt, camPos) {
    const a = this.a, v = this.v, sim = v.sim;
    if (a.state === 'gone') { this.root.visible = false; return; }
    this.root.visible = true;
    const [x, z] = W3(a.x, a.y);
    // czas animacji: czas boiska (tempo, zwolnienia); gdy mecz stoi, postacie oddychają w czasie rzeczywistym
    const moving = v.simDt > 0;
    const adt = moving ? v.simDt : Math.min(dt, 0.05);
    // prędkość z rzeczywistego przesunięcia (także przepychanki i sędziowie); przeniesienie przy stałym fragmencie to nie bieg
    let tvx = 0, tvy = 0;
    if (moving) {
      const dx = a.x - this.px, dy = a.y - this.py;
      if (Math.hypot(dx, dy) < 12 * v.simDt + 0.5) { tvx = dx / v.simDt; tvy = dy / v.simDt; }
    }
    this.px = a.x; this.py = a.y;
    const st = a.state;
    const still = a.frozenT > 0 || st === 'down';
    if (still) { tvx = 0; tvy = 0; }
    this.vx = ease(this.vx, tvx, adt, 0.09); this.vy = ease(this.vy, tvy, adt, 0.09);
    const s0 = this.spd;
    this.spd = Math.hypot(this.vx, this.vy);
    const s = this.spd;
    this.acc = ease(this.acc, adt > 0 ? (s - s0) / adt : 0, adt, 0.2);
    // stan zawodnika → ruch jednorazowy
    if (st !== this.lastState) {
      if (st === 'slide') this.shot('slide', { time: 0.1, fade: 0.08 });
      else if (st === 'dive') {
        const left = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw)); // lewa ręka modelu
        const dir = new THREE.Vector3(a.diveDir || 1, 0, 0);
        this.shot(left.dot(dir) > 0 ? 'gk_dive_left' : 'gk_dive_right', { time: 0.06, scale: 1.15, fade: 0.08 });
      } else if (st === 'down') this.shot('fall', { time: 0.05, scale: 1.1, fade: 0.1 });
      else if (st === 'stumble') this.shot('stumble', { fade: 0.1 });
      else if (st === 'jump') this.shot('header', { time: 0.28, fade: 0.1 });
      else if (st === 'play' && this.lastState === 'down') this.shot('getup', { time: 0.4, scale: 2.4, fade: 0.25 });
      this.lastState = st;
    }
    // kopnięcie bez zdarzenia (stałe fragmenty): wykryte po starcie licznika kopnięcia
    if (a.kickT > this.prevKickT + 0.1 && sim.t - this.lastShot > 0.25) {
      const b = sim.ball, sp = Math.hypot(b.vx, b.vy, b.vz || 0);
      if (v.prevDead === 'throw') this.shot('throw_in', { sync: true });
      else this.shot(sp > 22 ? 'shot' : 'pass', { sync: true });
      v.kickLag(a);
    }
    this.prevKickT = a.kickT;
    // radość po golu (stojąc)
    if (v.celebrating(a) && s < 0.6 && this.celebGoal !== v.goalT && !this.os) { this.celebGoal = v.goalT; this.shot('celebrate', { fade: 0.3 }); }
    // ---- kierunek ciała ----
    const b = sim.ball;
    const own = b.owner === a;
    const mvA = Math.atan2(this.vy, this.vx), ballA = Math.atan2(b.y - a.y, b.x - a.x);
    const dBall = Math.hypot(b.x - a.x, b.y - a.y);
    // powolny ruch od akcji: twarzą do piłki (cofanie się, krok boczny), jak obrońca albo bramkarz
    // (tyłem: piłka za plecami ruchu; bokiem: tylko blisko akcji, dalej zwykły trucht)
    const lim = this.isGk ? 4.4 : this.mine ? 2.4 : 3.1;
    const off = Math.abs(wrapA(mvA - ballA));
    const near = this.isGk || dBall < 22;
    if (own || still || a.kickT > 0) this.faceBall = false;
    else if (this.faceBall) { if (s > lim + 0.5 || off < 0.8 || dBall > 50 || (!near && off < 1.9)) this.faceBall = false; }
    else if (s > 0.25 && s < lim && dBall < 45 && (off > 2.0 || (near && off > 1.4))) this.faceBall = true;
    let faceA;
    if (this.faceBall && !still) faceA = ballA;
    else if (s < 0.5 || still) faceA = a.face || 0;
    else if (this.faceBall) faceA = ballA;
    else faceA = mvA;
    const want = yawOf(faceA);
    const dy = wrapA(want - this.yaw);
    // obrót: szybki w miejscu, łagodniejszy w pełnym biegu (ostre zwroty i tak hamują w silniku)
    const maxRate = (s < 1.2 ? 11 : s < 4 ? 8 : 6) * (Math.abs(dy) > 1.6 ? 1.4 : 1);
    const stepY = clamp(dy * (1 - Math.exp(-adt * 12)), -maxRate * adt, maxRate * adt);
    this.yaw = wrapA(this.yaw + stepY);
    this.yawRate = ease(this.yawRate, adt > 0 ? stepY / adt : 0, adt, 0.1);
    // ---- ruchy jednorazowe: wejście, utrzymanie, wyjście ----
    const o = this.os;
    if (o) {
      const rem = (o.dur - o.act.time) / Math.max(0.05, Math.abs(o.act.timeScale) || 1);
      const hold = HOLD[o.name] && st === HOLD[o.name];
      // po kopnięciu w biegu: szybki powrót do biegu (bez sunięcia w pozie strzału)
      const early = (o.kick && o.ev != null && o.act.time > o.ev + 0.18 && s > 1.6) || (o.name === 'celebrate' && s > 1.4) || (o.name === 'getup' && s > 2.5 && o.act.time > 1.6);
      if (!o.out && !hold && (rem <= 0.22 || early)) o.out = true;
      o.w = o.out ? o.w - adt / 0.22 : Math.min(1, o.w + adt / o.fadeIn);
      if (o.out && o.w <= 0) { o.act.stop(); this.os = null; }
    }
    if (this.osOld) { this.osOld.w -= adt / 0.12; if (this.osOld.w <= 0) { this.osOld.act.stop(); this.osOld = null; } }
    const osW = this.os ? clamp(this.os.w, 0, 1) : 0;
    const oldW = this.osOld ? Math.min(this.osOld.w, 1 - osW) : 0;
    const locoK = Math.max(0, 1 - osW - oldW);
    // ---- chód i bieg: wagi docelowe ----
    const pose = this.isGk && own && a.holdT > 0 ? 'gk_hold' : this.isGk && v.gkAlert(a) ? 'gk_ready' : 'idle';
    const T = {};
    for (const k in this.loco) T[k] = 0;
    const m = sstep((s - 0.15) / 0.75);
    T[this.loco[pose] ? pose : 'idle'] = 1 - m;
    let stride = this.ladder.length ? this.ladder[0].stride : 1.5;
    if (m > 0) {
      // kierunek ruchu względem tułowia: przód, tył, prawo, lewo
      const fx = Math.sin(this.yaw), fz = Math.cos(this.yaw); // przód modelu w świecie 3D
      const wx = this.vx, wz = -this.vy;
      // prawo modelu w świecie: (-cos, sin); kąt 0 = do przodu, +π/2 = w prawo
      const th = Math.atan2(wx * -fz + wz * fx, wx * fx + wz * fz);
      const c = Math.cos(th), sn = Math.sin(th);
      let wf = c > 0 ? c * c : 0, wb = c < 0 ? c * c : 0, wr = sn > 0 ? sn * sn : 0, wl = sn < 0 ? sn * sn : 0;
      // w szybkim biegu zawsze krok do przodu (tył i bok tylko w wolnym ruchu)
      const allow = clamp((4.4 - s) / 1.4, 0, 1);
      wf += (wb + wr + wl) * (1 - allow); wb *= allow; wr *= allow; wl *= allow;
      if (!this.loco.walk_back) { wf += wb; wb = 0; }
      if (!this.loco.shuffle_r) { wf += wr + wl; wr = wl = 0; }
      const F = this.ladderAt(s, own);
      for (const [n, w] of Object.entries(F.w)) T[n] += m * wf * w;
      if (wb) T.walk_back += m * wb;
      if (wr) T.shuffle_r += m * wr;
      if (wl) T.shuffle_l += m * wl;
      stride = wf * F.stride + wb * (this.loco.walk_back ? this.loco.walk_back.stride : F.stride) + (wr + wl) * (this.loco.shuffle_r ? this.loco.shuffle_r.stride : F.stride);
    }
    // faza kroku: przesunięcie / długość kroku (stopy stoją na ziemi), z minimalnym tempem przy ruszaniu
    if (m > 0) this.phase = (this.phase + Math.max(s / Math.max(0.3, stride), 0.5 * m) * adt) % 1;
    // płynne wagi (bez przeskoków), suma 1
    let sum = 0;
    for (const k in this.loco) { const l = this.loco[k]; l.w = ease(l.w, T[k], adt, 0.11); sum += l.w; }
    for (const k in this.loco) {
      const l = this.loco[k];
      const w = sum > 0 ? (l.w / sum) * locoK : 0;
      if (l.sync) l.act.time = this.phase * l.dur;
      l.act.setEffectiveWeight(w);
    }
    if (this.os) this.os.act.setEffectiveWeight(osW);
    if (this.osOld) this.osOld.act.setEffectiveWeight(oldW);
    this.mixer.update(adt);
    // przechył w zakręcie (siła odśrodkowa) i lekko do przodu przy przyspieszaniu
    const rollT = clamp(-Math.atan((s * this.yawRate) / 9.81) * 0.75, -0.22, 0.22) * locoK;
    const leanT = clamp(this.acc * 0.018, -0.07, 0.09) * locoK;
    this.roll = ease(this.roll, rollT, adt, 0.12); this.leanF = ease(this.leanF, leanT, adt, 0.2);
    this.root.position.set(x, 0, z);
    this.root.rotation.set(this.leanF, this.yaw, this.roll);
    // poziom szczegółów: według wielkości postaci na ekranie
    if (!this.forceLod0) this.setLod(v.lodFor(x, z, this.lodLevel));
    void camPos;
  }
}

// ---------------------------------------------------------------------------------------------
// widok meczu
// ---------------------------------------------------------------------------------------------
export class Match3D {
  constructor(canvas, sim, cb = {}) {
    this.is3d = true;
    this.cv = canvas; this.sim = sim; this.cb = cb;
    this.rate = 2; this.slowF = 1; this.slowUntil = 0;
    this.running = false; this.raf = 0; this.last = 0; this.frames = 0;
    this.mode = cb.mode === 'near' ? 'near' : 'tv';
    this.quality = cb.quality ?? 1;
    this.pxPerM = 600;
    this.ready = false; this.failed = null;
    this.kits = matchKits(sim.sides[0].nid, sim.sides[1].nid);
    if (!sim.teams[0].kit) { sim.teams[0].kit = this.kits[0]; sim.teams[1].kit = this.kits[1]; }
    this.fx = [];
    this.simDt = 0;
  }

  setRate(r) { this.rate = r; }
  get time() { return this.sim.t; }

  /** Wczytanie modeli i budowa sceny. onProgress(0..1). */
  async load(onProgress = () => {}) {
    try {
      const R = this.renderer = new THREE.WebGLRenderer({ canvas: this.cv, antialias: this.quality >= 1, powerPreference: 'high-performance' });
      R.outputColorSpace = THREE.SRGBColorSpace;
      R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.05;
      R.shadowMap.enabled = this.quality >= 2; R.shadowMap.type = THREE.PCFSoftShadowMap;
      this.scene = new THREE.Scene();
      this.camera = new THREE.PerspectiveCamera(72, 1, 0.08, 600);
      this.buildStadium();
      const loader = new GLTFLoader();
      const sim = this.sim;
      // warianty potrzebne w meczu
      const need = new Set();
      this.assign = new Map();
      sim.teams.forEach((T, ti) => {
        for (const a of T.players) {
          const vi = a.pid === sim.ctrlPid && ti === sim.userSide && this.cb.myVariant != null ? this.cb.myVariant : hashPid(`${ti}:${a.pid}`) % VARIANTS;
          this.assign.set(a, vi); need.add(vi);
        }
      });
      need.add(7); need.add(8);
      const list = [...need];
      let done = 0;
      const step = () => onProgress(++done / (list.length + 1));
      const animP = loader.loadAsync(MODELS + 'anims.glb').then((g) => { step(); return g; });
      this.templates = {};
      await Promise.all(list.map((vi) => loader.loadAsync(`${MODELS}players/p${vi}.glb`).then((g) => { this.templates[vi] = g; step(); })));
      const ag = await animP;
      this.clipMeta = ag.scene.userData.clips || {};
      this.hipsRest = ag.scene.userData.hipsRest || [0, 0.95, 0];
      this.baseClips = ag.animations;
      this.clipCache = {};
      this.buildKits();
      this.blobGeo = new THREE.PlaneGeometry(1.1, 1.1);
      this.blobMat = new THREE.MeshBasicMaterial({ map: blobTex(), transparent: true, depthWrite: false });
      this.views = [];
      this.ensureViews();
      this.buildOfficials();
      this.buildBall();
      this.buildMarker();
      this.radar = this.cb.radar || null;
      this.hookEvents();
      this.resize();
      if (typeof ResizeObserver !== 'undefined') { this.ro = new ResizeObserver(() => this.resize()); this.ro.observe(this.cv); }
      this.ready = true;
      onProgress(1);
      return true;
    } catch (e) {
      console.error(e);
      this.failed = e;
      return false;
    }
  }

  /** Widoki dla wszystkich zawodników (także wchodzących z ławki w trakcie meczu). */
  ensureViews() {
    const sim = this.sim;
    const have = new Set(this.views.map((v) => v.a));
    const loaded = Object.keys(this.templates).map(Number);
    sim.teams.forEach((T, ti) => {
      for (const a of T.players) {
        if (have.has(a)) continue;
        const mine = a.pid === sim.ctrlPid && ti === sim.userSide;
        let vi = this.assign.get(a);
        if (vi == null || !this.templates[vi]) vi = mine && this.cb.myVariant != null && this.templates[this.cb.myVariant] ? this.cb.myVariant : loaded[hashPid(`${ti}:${a.pid}`) % loaded.length];
        const pv = new PlayerView(this, a, ti, vi, mine ? (this.cb.myLook || {}) : {});
        if (mine) pv.mine = true;
        this.views.push(pv);
      }
    });
  }

  /** Strona trybuny z kamerą: drużyna gracza zawsze atakuje w prawo ekranu (jak w widoku 2D). */
  camSide() {
    const s = this.sim.userSide ?? 0;
    return this.sim.goalY(s) > 52 ? 1 : -1;
  }

  /** Poziom szczegółów według wysokości postaci na ekranie (piksele urządzenia), z histerezą. */
  lodFor(x, z, cur) {
    const c = this.camera.position;
    const r = Math.max(1, Math.hypot(c.x - x, c.y - 1, c.z - z));
    const px = (1.8 * this.pxPerM) / r;
    return cur === 0 ? (px < 105 ? 1 : 0) : (px > 125 ? 0 : 1);
  }

  /** Piłka zostaje przy stopie, aż noga dojdzie do niej w animacji kopnięcia, potem dogania tor lotu. */
  kickLag() { this.ballLag = { t: 0, hold: SYNC_LEAD }; }

  /** Znacznik sterowanego zawodnika: krąg na murawie, strzałka kierunku, trójkąt i nazwisko nad głową. */
  buildMarker() {
    const col = 0xffe14d;
    const g = new THREE.Group();
    const mat = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.9, depthWrite: false });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.52, 0.68, 48), mat);
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.016; ring.renderOrder = 2; g.add(ring);
    const sh = new THREE.Shape(); sh.moveTo(0, 1.05); sh.lineTo(-0.24, 0.76); sh.lineTo(0.24, 0.76); sh.closePath();
    const arrow = new THREE.Mesh(new THREE.ShapeGeometry(sh), mat); arrow.rotation.x = -Math.PI / 2; arrow.position.y = 0.017; arrow.renderOrder = 2;
    const arrowG = new THREE.Group(); arrowG.add(arrow); g.add(arrowG);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.38, 3), new THREE.MeshBasicMaterial({ color: col, depthTest: false }));
    cone.rotation.x = Math.PI; cone.renderOrder = 5; g.add(cone);
    const me = this.sim.teams[this.sim.userSide ?? 0].players.find((a) => a.pid === this.sim.ctrlPid);
    const nm = String((me && (me.ln || (me.p && me.p.ln))) || '').toUpperCase();
    let label = null;
    if (nm) {
      const tex = canvasTex(256, 64, (x, w, h) => {
        x.clearRect(0, 0, w, h);
        x.font = 'bold 40px Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
        x.lineWidth = 7; x.strokeStyle = 'rgba(0,0,0,0.75)'; x.strokeText(nm, w / 2, h / 2 + 2);
        x.fillStyle = '#ffe14d'; x.fillText(nm, w / 2, h / 2 + 2);
      });
      label = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true }));
      label.renderOrder = 6; g.add(label);
    }
    g.visible = false;
    this.scene.add(g);
    this.marker = { g, arrowG, cone, label };
  }

  updateMarker() {
    const M = this.marker, s = this.sim;
    if (!M) return;
    const me = s.ctrl && !['gone', 'off'].includes(s.ctrl.state) ? s.ctrl : null;
    M.g.visible = !!me;
    if (!me) return;
    const [x, z] = W3(me.x, me.y);
    M.g.position.set(x, 0, z);
    // wielkość trójkąta i napisu stała na ekranie
    const c = this.camera.position;
    const r = Math.max(1, Math.hypot(c.x - x, c.y - 2.4, c.z - z));
    const k = r / this.pxPerM; // metry na piksel urządzenia
    const ch = Math.max(0.38, 15 * k);
    M.cone.scale.setScalar(ch / 0.38);
    M.cone.position.y = 2.15 + ch * 0.6;
    if (M.label) { const lh = Math.max(0.3, 17 * k); M.label.scale.set(lh * 4, lh, 1); M.label.position.y = 2.15 + ch * 1.25 + lh * 0.55; }
    // strzałka: kierunek drążka albo biegu
    let dx = 0, dy = 0;
    const jx = s.input ? s.input.jx || 0 : 0, jy = s.input ? s.input.jy || 0 : 0;
    if (Math.hypot(jx, jy) > 0.2) { dx = jx; dy = jy; } else if (Math.hypot(me.vx, me.vy) > 0.6) { dx = me.vx; dy = me.vy; }
    M.arrowG.visible = dx !== 0 || dy !== 0;
    if (M.arrowG.visible) { const wx = dx, wz = -dy; M.arrowG.rotation.y = Math.atan2(-wx, -wz); }
  }

  clipsFor(vi) {
    if (this.clipCache[vi]) return this.clipCache[vi];
    // biodra dopasowane do wzrostu wariantu (animacje nagrane na modelu referencyjnym)
    const T = this.templates[vi];
    const hips = T.scene.getObjectByName('Hips');
    const rest = hips.position.clone();
    const k = rest.y / this.hipsRest[1];
    const out = {};
    for (const c of this.baseClips) {
      const cc = c.clone();
      for (const t of cc.tracks) if (t.name === 'Hips.position') {
        const vals = t.values;
        for (let i = 0; i < vals.length; i += 3) {
          vals[i] = rest.x + (vals[i] - this.hipsRest[0]) * k;
          vals[i + 1] *= k;
          vals[i + 2] = rest.z + (vals[i + 2] - this.hipsRest[2]) * k;
        }
      }
      out[c.name] = cc;
    }
    this.clipCache[vi] = out;
    return out;
  }

  buildKits() {
    const sim = this.sim;
    const tpl = this.templates[Object.keys(this.templates)[0]];
    const baseMat = {};
    tpl.scene.traverse((o) => { if (o.isMesh && !baseMat[o.material.name]) baseMat[o.material.name] = o.material; });
    const light = (c) => { const x = new THREE.Color(c); return 0.299 * x.r + 0.587 * x.g + 0.114 * x.b > 0.6; };
    this.teamMats = []; this.gkMats = [];
    for (const s of [0, 1]) {
      const k = sim.teams[s].kit || this.kits[s];
      const shorts = light(k.trim) || k.trim.toLowerCase() === '#111111' ? k.trim : '#ffffff';
      this.teamMats[s] = {
        kit_shirt: kitMaterial(baseMat.kit_shirt, k.shirt, k.trim, k.pat),
        kit_trim: kitMaterial(baseMat.kit_trim, k.trim, k.trim, ''),
        kit_shorts: kitMaterial(baseMat.kit_shorts, shorts, k.shirt, ''),
        kit_socks: kitMaterial(baseMat.kit_socks, k.shirt, k.trim, ''),
      };
      const g = k.gk || { shirt: '#16c784', trim: '#111111', num: '#111111' };
      this.gkMats[s] = {
        gk_shirt: kitMaterial(baseMat.gk_shirt, g.shirt, g.trim, ''),
        gk_trim: kitMaterial(baseMat.gk_trim, g.trim, g.trim, ''),
        gk_gloves: kitMaterial(baseMat.gk_gloves, '#f2f2f2', '#f2f2f2', ''),
        kit_shorts: kitMaterial(baseMat.kit_shorts, g.trim, g.shirt, ''),
        kit_socks: kitMaterial(baseMat.kit_socks, g.shirt, g.trim, ''),
      };
    }
    this.baseMat = baseMat;
    this._boots = {}; this._decals = {};
  }

  bootMat(h) {
    const cols = ['#111111', '#f4f4f4', '#d81e2a', '#1e5bd8', '#ff7a00', '#f2d000', '#1c1c3a', '#20c070'];
    const c = cols[h % cols.length];
    if (!this._boots[c]) { const m = this.baseMat.kit_boots.clone(); m.color = new THREE.Color(c); this._boots[c] = m; }
    return this._boots[c];
  }

  decalMat(which, side, a, gk) {
    const k = this.sim.teams[side].kit || this.kits[side];
    const num = a.num || (a.p && a.p.num) || ((hashPid(a.pid) % 30) + 1);
    const key = `${which}${side}${gk ? 'g' : ''}${a.pid}`;
    if (this._decals[key]) return this._decals[key];
    const base = this.baseMat[which === 'b' ? 'kit_decal_back' : 'kit_decal_front'];
    const m = base.clone();
    const col = gk ? (k.gk && k.gk.num) || '#111111' : k.num || k.trim;
    m.map = which === 'b' ? backDecal(a.ln || (a.p ? a.p.ln : ''), num, col) : frontDecal(num, col, [k.trim, k.shirt]);
    m.map.flipY = false;
    m.transparent = true; m.depthWrite = false; m.polygonOffset = true; m.polygonOffsetFactor = -2;
    this._decals[key] = m;
    return m;
  }

  // -------------------------------------------------------------------------------------------
  // stadion
  // -------------------------------------------------------------------------------------------
  buildStadium() {
    const S = this.scene;
    S.background = new THREE.Color(0x9cc3e8);
    S.fog = new THREE.Fog(0x9cc3e8, 120, 420);
    const sky = new THREE.Mesh(new THREE.SphereGeometry(500, 24, 12), new THREE.MeshBasicMaterial({ side: THREE.BackSide, vertexColors: true, fog: false }));
    {
      const g = sky.geometry, pos = g.attributes.position, col = [];
      for (let i = 0; i < pos.count; i++) { const y = pos.getY(i) / 500; const c = new THREE.Color().lerpColors(new THREE.Color(0xdfeaf5), new THREE.Color(0x4f86c6), clamp(y * 1.6, 0, 1)); col.push(c.r, c.g, c.b); }
      g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    }
    S.add(sky);
    S.add(new THREE.HemisphereLight(0xe8f2ff, 0x3d5c34, 1.35));
    const sun = this.sun = new THREE.DirectionalLight(0xfff4e0, 2.3);
    sun.position.set(-40, 80, 30);
    if (this.quality >= 2) {
      sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
      const c = sun.shadow.camera; c.left = -25; c.right = 25; c.top = 25; c.bottom = -25; c.near = 10; c.far = 200;
      sun.shadow.bias = -0.0004;
    }
    S.add(sun); S.add(sun.target);
    // murawa i boisko
    const outer = new THREE.Mesh(new THREE.PlaneGeometry(PW + 40, PL + 40), new THREE.MeshStandardMaterial({ color: 0x2c7a38, roughness: 0.95 }));
    outer.rotation.x = -Math.PI / 2; outer.position.y = -0.01; S.add(outer);
    // pasy koszenia: osobne pasy w dwóch odcieniach, z drobną fakturą trawy
    const gt = grassTex();
    const NS = 14, sl = (PL + 8) / NS;
    for (let i = 0; i < NS; i++) {
      const tex = gt.clone(); tex.needsUpdate = true; tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set((PW + 8) / 3, sl / 3);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(PW + 8, sl), new THREE.MeshStandardMaterial({ map: tex, color: i % 2 ? 0x3a9a48 : 0x45a654, roughness: 0.95 }));
      m.rotation.x = -Math.PI / 2; m.position.set(0, 0, -(PL + 8) / 2 + sl * (i + 0.5)); m.receiveShadow = true; S.add(m);
    }
    // linie (płaskie paski, ostre z każdej odległości)
    const lm = new THREE.MeshBasicMaterial({ color: 0xf4f4f0 });
    const LW = 0.12;
    const line = (x1, y1, x2, y2) => {
      const [ax, az] = W3(x1, y1), [bx, bz] = W3(x2, y2);
      const len = Math.hypot(bx - ax, bz - az);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(len + LW, LW), lm);
      m.rotation.x = -Math.PI / 2; m.rotation.z = -Math.atan2(bz - az, bx - ax);
      m.position.set((ax + bx) / 2, 0.006, (az + bz) / 2); S.add(m);
    };
    const ring = (x, y, r, a0 = 0, a1 = Math.PI * 2) => {
      const [cx, cz] = W3(x, y);
      const m = new THREE.Mesh(new THREE.RingGeometry(r - LW / 2, r + LW / 2, 64, 1, a0, a1 - a0), lm);
      m.rotation.x = -Math.PI / 2; m.position.set(cx, 0.006, cz); S.add(m);
    };
    line(0, 0, PW, 0); line(0, PL, PW, PL); line(0, 0, 0, PL); line(PW, 0, PW, PL); line(0, PL / 2, PW, PL / 2);
    ring(PW / 2, PL / 2, 9.15); ring(PW / 2, PL / 2, 0.2, 0, Math.PI * 2);
    for (const [y0, d] of [[0, 1], [PL, -1]]) {
      const bx = (PW - 40.32) / 2, sx = (PW - 18.32) / 2;
      line(bx, y0, bx, y0 + 16.5 * d); line(PW - bx, y0, PW - bx, y0 + 16.5 * d); line(bx, y0 + 16.5 * d, PW - bx, y0 + 16.5 * d);
      line(sx, y0, sx, y0 + 5.5 * d); line(PW - sx, y0, PW - sx, y0 + 5.5 * d); line(sx, y0 + 5.5 * d, PW - sx, y0 + 5.5 * d);
      ring(PW / 2, y0 + 11 * d, 0.2);
      // łuk pola karnego (część poza polem)
      const a = Math.acos(5.5 / 9.15);
      if (d === 1) ring(PW / 2, y0 + 11, 9.15, -Math.PI / 2 - (Math.PI / 2 - a) + Math.PI, -Math.PI / 2 + (Math.PI / 2 - a) + Math.PI);
      else ring(PW / 2, y0 - 11, 9.15, Math.PI / 2 - (Math.PI / 2 - a) + Math.PI, Math.PI / 2 + (Math.PI / 2 - a) + Math.PI);
    }
    for (const [x, y, a0] of [[0, 0, 0], [PW, 0, Math.PI / 2], [PW, PL, Math.PI], [0, PL, -Math.PI / 2]]) ring(x, y, 1, a0, a0 + Math.PI / 2);
    // bramki
    const postM = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 });
    const netM = new THREE.MeshBasicMaterial({ map: netTex(), transparent: true, side: THREE.DoubleSide, depthWrite: false });
    for (const [y0, d] of [[0, -1], [PL, 1]]) {
      const [, gz] = W3(PW / 2, y0);
      const G = new THREE.Group(); G.position.set(0, 0, gz); S.add(G);
      const post = (x) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.44, 12), postM); m.position.set(x, 1.22, 0); m.castShadow = true; G.add(m); };
      post(-3.66); post(3.66);
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 7.44, 12), postM); bar.rotation.z = Math.PI / 2; bar.position.set(0, 2.44, 0); G.add(bar);
      const depth = 2.0 * -d; // siatka za linią bramkową (na zewnątrz boiska)
      const back = new THREE.Mesh(new THREE.PlaneGeometry(7.32, 2.44), netM); back.position.set(0, 1.22, depth * -1); G.add(back);
      const top = new THREE.Mesh(new THREE.PlaneGeometry(7.32, 2), netM); top.rotation.x = Math.PI / 2; top.position.set(0, 2.44, depth * -0.5); G.add(top);
      for (const sx of [-3.66, 3.66]) { const sd = new THREE.Mesh(new THREE.PlaneGeometry(2, 2.44), netM); sd.rotation.y = Math.PI / 2; sd.position.set(sx, 1.22, depth * -0.5); G.add(sd); }
    }
    // bandy reklamowe
    const boardTex = canvasTex(1024, 64, (g, w, h) => {
      const items = [['#0b3d91', '#ffffff', 'SELEKCJONER'], ['#d81e2a', '#ffffff', 'KARIERA'], ['#111111', '#f2d000', 'FUTBOL'], ['#1f9d55', '#ffffff', 'LIGA']];
      items.forEach(([bg, fg, t], i) => { g.fillStyle = bg; g.fillRect((i * w) / 4, 0, w / 4, h); g.fillStyle = fg; g.font = 'bold 38px Arial'; g.textAlign = 'center'; g.fillText(t, (i + 0.5) * (w / 4), 46); });
    }, { repeat: [6, 1] });
    const boardM = new THREE.MeshStandardMaterial({ map: boardTex, roughness: 0.6, emissive: 0x222222 });
    const board = (len, x, z, ry) => { const m = new THREE.Mesh(new THREE.BoxGeometry(len, 0.9, 0.1), boardM); m.position.set(x, 0.45, z); m.rotation.y = ry; S.add(m); };
    board(PL + 6, -(PW / 2 + 5), 0, Math.PI / 2); board(PL + 6, PW / 2 + 5, 0, -Math.PI / 2);
    board(PW - 12, 0, -(PL / 2 + 4), 0); board(PW - 12, 0, PL / 2 + 4, Math.PI);
    // trybuny (schodkowe) z kibicami
    const kh = (this.sim.teams[0].kit || this.kits[0]).shirt, ka = (this.sim.teams[1].kit || this.kits[1]).shirt;
    const crowdM = new THREE.MeshStandardMaterial({ map: crowdTex([kh, kh, kh, ka]), roughness: 0.9 });
    const standM = new THREE.MeshStandardMaterial({ color: 0x3a4250, roughness: 0.9 });
    const stand = (len, cx, cz, ry) => {
      const G = new THREE.Group(); G.position.set(cx, 0, cz); G.rotation.y = ry; S.add(G);
      this.stands.push(G);
      const rows = 6;
      for (let i = 0; i < rows; i++) {
        const st = new THREE.Mesh(new THREE.BoxGeometry(len, 2.2, 4), standM); st.position.set(0, 1.1 + i * 2.2, -i * 4); G.add(st);
        const face = new THREE.Mesh(new THREE.PlaneGeometry(len, 2.2), crowdM); face.position.set(0, 1.1 + i * 2.2 + 1.1 + 0.01, -i * 4 + 2.01); face.rotation.x = -Math.PI / 2 * 0.62; G.add(face);
      }
      const roof = new THREE.Mesh(new THREE.BoxGeometry(len, 0.4, 18), new THREE.MeshStandardMaterial({ color: 0xd0d6de, roughness: 0.5 })); roof.position.set(0, rows * 2.2 + 9, -12); G.add(roof);
    };
    this.stands = [];
    // trybuny boczne: [0] po stronie -x, [1] po stronie +x (ta z kamerą jest ukrywana, kamera stoi na niej)
    stand(PL + 30, -(PW / 2 + 12), 0, Math.PI / 2); stand(PL + 30, PW / 2 + 12, 0, -Math.PI / 2);
    stand(PW + 30, 0, -(PL / 2 + 11), 0); stand(PW + 30, 0, PL / 2 + 11, Math.PI);
    // maszty oświetlenia
    const towerM = new THREE.MeshStandardMaterial({ color: 0x888e96 }), lampM = new THREE.MeshBasicMaterial({ color: 0xfffbe8 });
    for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const t = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.6, 40, 8), towerM); t.position.set(x * (PW / 2 + 22), 20, z * (PL / 2 + 20)); S.add(t);
      const l = new THREE.Mesh(new THREE.BoxGeometry(6, 3, 0.5), lampM); l.position.set(x * (PW / 2 + 22), 40, z * (PL / 2 + 20)); l.lookAt(0, 0, 0); S.add(l);
    }
  }

  buildBall() {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.11, 32, 20), new THREE.MeshStandardMaterial({ map: ballTex(), roughness: 0.45 }));
    m.castShadow = this.quality >= 2;
    this.scene.add(m);
    this.ballM = m;
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.5), this.blobMat);
    sh.rotation.x = -Math.PI / 2; sh.position.y = 0.011;
    this.scene.add(sh);
    this.ballShadow = sh;
  }

  /** Sędzia i sędziowie liniowi (modele w czarnych strojach). */
  buildOfficials() {
    const sim = this.sim;
    const black = { kit_shirt: '#141414', kit_trim: '#f2d000', kit_shorts: '#141414', kit_socks: '#141414' };
    const mats = Object.fromEntries(Object.entries(black).map(([k, c]) => [k, kitMaterial(this.baseMat[k], c, c, '')]));
    this.teamMats[2] = mats; this.gkMats[2] = mats;
    this.officials = [];
    const mk = (obj, vi, id) => {
      const fake = { pid: id, x: obj.x, y: obj.y, vx: 0, vy: 0, face: 0, state: 'play', kickT: 0, p: { ln: '', num: '' } };
      const pv = new PlayerView(this, fake, 2, vi, {});
      for (const o of [...pv.lod0, ...pv.lod1]) { const n = o.material.name; if (n.includes('decal')) o.visible = false; }
      pv.lodHidden = new Set([...pv.lod0, ...pv.lod1].filter((o) => o.material && String(o.material.name).includes('decal')));
      this.officials.push({ obj, fake, pv, px: obj.x, py: obj.y });
    };
    mk(sim.ref, 7, 'ref');
    for (const [i, l] of (sim.lines || []).entries()) mk(l, 8, `line${i}`);
  }

  hookEvents() {
    const sim = this.sim;
    const prev = sim.onEvent;
    const viewOf = (a) => this.views.find((v) => v.a === a);
    sim.onEvent = (t, d) => {
      try {
        if (t === 'pass' || t === 'cross') { const v = viewOf(d.a); if (v) { v.shot(t === 'cross' ? 'shot' : 'pass', { sync: true }); this.kickLag(); } }
        else if (t === 'shot') { const v = viewOf(d.a); if (v) { if (d.kind === 'header') v.shot('header', { time: 0.3 }); else { v.shot('shot', { sync: true }); this.kickLag(); } } }
        else if (t === 'clear') { const v = viewOf(d.a); if (v) { if (d.header) v.shot('header', { time: 0.3 }); else { v.shot('shot', { sync: true }); this.kickLag(); } } }
        else if (t === 'headPass') { const v = viewOf(d.a); if (v) v.shot('header', { time: 0.3 }); }
        else if (t === 'save' && d.how === 'catch') { const v = viewOf(d.G); if (v && d.G.state !== 'dive') v.shot('gk_catch_high', { time: 0.05 }); }
        else if (t === 'claim' || t === 'punch') { const v = viewOf(d.G); if (v) v.shot('gk_catch_high', { time: 0.05 }); }
        else if (t === 'tackle' && !d.slide) { const v = viewOf(d.d); if (v) v.shot('tackle', { time: 0.05 }); }
        else if (t === 'goal') { this.goalT = sim.t; this.goalSide = d.side; this.scorer = d.a; }
      } catch (e) { /* widok nie może zatrzymać meczu */ }
      if (prev) prev(t, d);
    };
  }

  /** Czy bramkarz powinien stać w postawie (piłka blisko jego bramki). */
  gkAlert(a) {
    const b = this.sim.ball;
    return Math.hypot(b.x - a.x, b.y - a.y) < 35;
  }

  celebrating(a) { return this.goalT != null && this.sim.t - this.goalT < 6 && a.side === this.goalSide; }

  // -------------------------------------------------------------------------------------------
  // pętla
  // -------------------------------------------------------------------------------------------
  play() {
    if (this.running) return;
    this.running = true; this.last = 0;
    this.raf = requestAnimationFrame((t) => this.frame(t));
  }
  pause() { this.running = false; if (this.raf) cancelAnimationFrame(this.raf); this.raf = 0; if (this.ready) this.draw(); }
  destroy() {
    this.pause();
    if (this.ro) this.ro.disconnect();
    if (this.renderer) { this.renderer.dispose(); this.renderer.forceContextLoss && this.renderer.forceContextLoss(); }
    this.cb = {};
  }
  attach(canvas) { if (canvas !== this.cv) { this.destroy(); throw new Error('Match3D: nowy canvas wymaga nowego widoku'); } }

  frame(ts) {
    if (!this.running) return;
    const dt = this.last ? Math.min(0.1, (ts - this.last) / 1000) : 0.016;
    this.last = ts;
    if (this.ready) {
      this.step(dt);
      this.draw(dt);
      this.frames++;
      this.measure(dt);
    }
    if (this.cb.frame) this.cb.frame();
    if (this.running) this.raf = requestAnimationFrame((t) => this.frame(t));
  }

  step(dt) {
    const s = this.sim;
    this.prevDead = s.dead ? s.dead.type : null;
    const t0 = s.t;
    if (!s.done && !s.waiting) {
      const slow = s.t < this.slowUntil ? this.slowF : 1;
      s.advance(dt * this.rate * slow);
    }
    this.simDt = Math.max(0, s.t - t0);
    while (s.fxq.length) {
      const e = s.fxq.shift();
      if (e.type === 'shot') { this.slowF = this.rate > 3.5 ? 0.7 : 0.55; this.slowUntil = s.t + 0.9; }
      else this.fx.push({ ...e, t: 0 });
    }
    for (const f of this.fx) f.t += dt;
    this.fx = this.fx.filter((f) => f.t < 3);
  }

  draw(dt = 0) {
    const s = this.sim, cam = this.camera;
    // kamera przed modelami (odległość do LOD)
    const camPos = cam.position;
    if (this.frames % 30 === 0) this.ensureViews();
    for (const v of this.views) v.update(dt, camPos);
    for (const o of this.officials) {
      const ob = o.obj, f = o.fake;
      const vx = (ob.x - o.px) / Math.max(1e-3, this.simDt), vy = (ob.y - o.py) / Math.max(1e-3, this.simDt);
      if (this.simDt > 0) { f.vx = lerp(f.vx, vx, 0.2); f.vy = lerp(f.vy, vy, 0.2); }
      f.x = ob.x; f.y = ob.y;
      const b = s.ball;
      f.face = Math.hypot(f.vx, f.vy) > 1.5 ? Math.atan2(f.vy, f.vx) : Math.atan2(b.y - f.y, b.x - f.x);
      o.px = ob.x; o.py = ob.y;
      o.pv.update(dt, camPos);
    }
    this.updateBall(dt);
    this.updateCamera(dt);
    this.updateMarker();
    if (this.sun && this.quality >= 2 && this.tv) {
      const x = this.tv.x, z = this.tv.z;
      this.sun.position.set(x - 40, 80, z + 30); this.sun.target.position.set(x, 0, z);
    }
    this.renderer.render(this.scene, cam);
    if (this.radar && (this.frames % 3 === 0)) this.drawRadar();
  }

  updateBall(dt) {
    const b = this.sim.ball;
    // opóźnienie toru tuż po kopnięciu (piłka przy stopie do chwili kontaktu w animacji)
    let lag = 0;
    if (this.ballLag) {
      const L = this.ballLag;
      L.t += this.simDt;
      lag = L.t < L.hold ? L.t : L.hold * Math.max(0, 1 - (L.t - L.hold) / 0.3);
      if (L.t > L.hold + 0.3 || b.owner) { this.ballLag = null; lag = 0; }
    }
    const [x, z] = W3(b.x - (b.vx || 0) * lag, b.y - (b.vy || 0) * lag);
    const bz = Math.max(0, (b.z || 0) - (b.vz || 0) * lag);
    const m = this.ballM;
    const px = m.position.x, pz = m.position.z;
    m.position.set(x, 0.11 + bz, z);
    const dx = x - px, dz = z - pz, d = Math.hypot(dx, dz);
    if (d > 1e-4 && d < 5) {
      const axis = new THREE.Vector3(dz, 0, -dx).normalize();
      m.rotateOnWorldAxis(axis, d / 0.11);
    }
    this.ballShadow.position.set(x + bz * 0.3, 0.011, z - bz * 0.2);
    const s = 1 / (1 + bz * 0.25);
    this.ballShadow.scale.setScalar(s);
    void dt;
  }

  // -------------------------------------------------------------------------------------------
  // kamera telewizyjna: wysoko na trybunie bocznej, jedzie wzdłuż boiska za akcją i dobiera zbliżenie
  // -------------------------------------------------------------------------------------------
  /** Drążek (prawo, góra na ekranie) → kierunek na boisku względem kamery. */
  stickToWorld(ux, uy) {
    const d = new THREE.Vector3();
    this.camera.getWorldDirection(d);
    d.y = 0;
    if (d.lengthSq() < 1e-6) d.set(this.camSide() > 0 ? -1 : 1, 0, 0);
    d.normalize();
    const rx = -d.z, rz = d.x; // prawo ekranu na murawie
    const wx = rx * ux + d.x * uy, wz = rz * ux + d.z * uy;
    // świat 3D → boisko: x = wx, y = -wz
    return { x: wx, y: -wz };
  }

  updateCamera(dt) {
    const s = this.sim, cam = this.camera;
    if (this.debugCam) {
      // kamera testowa: śledzi zawodnika najbliżej piłki (sprawdzanie animacji)
      const b = s.ball;
      let best = null, bd = 1e9;
      for (const v of this.views) { const d = Math.hypot(v.a.x - b.x, v.a.y - b.y); if (v.a.state !== 'gone' && d < bd) { bd = d; best = v; } }
      if (best) {
        const p = best.root.position, dc = this.debugCam;
        cam.position.set(p.x + Math.sin(dc.a) * dc.d, dc.h, p.z + Math.cos(dc.a) * dc.d);
        cam.fov = dc.fov || 40; cam.updateProjectionMatrix();
        cam.lookAt(p.x, dc.ty ?? 1.0, p.z);
        this.pxPerM = this.renderer.domElement.height / (2 * Math.tan((cam.fov * Math.PI) / 360));
        return;
      }
    }
    const near = this.mode === 'near';
    const b = s.ball;
    const me = s.ctrl && !['gone', 'off'].includes(s.ctrl.state) ? s.ctrl : null;
    let [tx, tz] = W3(b.x + (b.vx || 0) * 0.3, b.y + (b.vy || 0) * 0.3);
    let W = near ? 24 : 36; // szerokość kadru w metrach
    const side = this.camSide();
    const H = near ? 19 : 26, back = near ? 14 : 30;
    const goal = this.goalT != null && s.t - this.goalT < 4.5 && this.scorer && this.scorer.state !== 'gone';
    if (me && !goal) {
      // środek bliżej piłki niż sterowanego zawodnika; obaj w kadrze dzięki zbliżeniu dobieranemu niżej
      const [mx, mz] = W3(me.x, me.y);
      tx = lerp(tx, mx, 0.4); tz = lerp(tz, mz, 0.4);
    }
    // po golu: zbliżenie na strzelca
    if (goal) { [tx, tz] = W3(this.scorer.x, this.scorer.y); W = near ? 15 : 20; }
    if (cam.aspect < 1) W *= 0.65; // ekran pionowy: węższy kadr, większe postacie
    if (!this.tv) this.tv = { x: tx, z: tz, w: W, zoom: 1 };
    // kadrowanie: piłka i sterowany zawodnik (z głową i znacznikiem) mieszczą się na ekranie z marginesem
    let need = 0;
    if (!goal && this.ready) {
      const pts = [[b.x, 0.2 + Math.max(0, b.z || 0), b.y]];
      if (me) pts.push([me.x, 0, me.y], [me.x, 2.6, me.y]);
      const v = this._pv || (this._pv = new THREE.Vector3());
      for (const [px, py, pz] of pts) {
        const [wx, wz] = W3(px, pz);
        v.set(wx, py, wz).project(cam);
        need = Math.max(need, Math.abs(v.x) / 0.84, Math.abs(v.y) / 0.74);
      }
    }
    const zT = need > 0 ? clamp(this.tv.zoom * need, 1, near ? 2.6 : 2.1) : 1;
    this.tv.zoom = ease(this.tv.zoom, zT, dt, zT > this.tv.zoom ? 0.35 : 1.2);
    this.tv.x = ease(this.tv.x, tx, dt, 0.55);
    this.tv.z = ease(this.tv.z, tz, dt, 0.32);
    this.tv.w = ease(this.tv.w, W * this.tv.zoom, dt, 0.25);
    // trybuna z kamerą niewidoczna (kamera stoi na niej); przeciwna i za bramkami widoczne
    if (this.stands) { this.stands[0].visible = side > 0; this.stands[1].visible = side < 0; }
    // trybuna: stała wysokość i odległość od linii bocznej, ruch wzdłuż boiska (pod kątem przy polach karnych)
    const cx = side * (PW / 2 + back), cz = this.tv.z * 0.86;
    cam.position.set(cx, H, cz);
    cam.lookAt(this.tv.x, 0, this.tv.z);
    const r = Math.hypot(this.tv.x - cx, H, this.tv.z - cz);
    const hf = 2 * Math.atan(this.tv.w / 2 / r);
    cam.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(hf / 2) / cam.aspect));
    cam.updateProjectionMatrix();
    this.pxPerM = this.renderer.domElement.height / (2 * Math.tan((cam.fov * Math.PI) / 360));
  }

  drawRadar() {
    const c = this.radar, g = c.getContext('2d');
    const w = c.width, h = c.height, s = this.sim;
    g.clearRect(0, 0, w, h);
    g.fillStyle = 'rgba(16,60,28,0.72)'; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 1;
    // boisko w poziomie: oś y boiska wzdłuż szerokości radaru, drużyna gracza atakuje w prawo
    const flip = s.goalY(s.userSide ?? 0) > 52 ? 1 : -1;
    const X = (y) => (flip > 0 ? y / PL : 1 - y / PL) * (w - 8) + 4, Y = (x) => (x / PW) * (h - 8) + 4;
    g.strokeRect(4, 4, w - 8, h - 8);
    g.beginPath(); g.moveTo(w / 2, 4); g.lineTo(w / 2, h - 4); g.stroke();
    g.strokeRect(X(flip > 0 ? 0 : PL) - (flip > 0 ? 0 : (16.5 / PL) * (w - 8)), Y(13.84), (16.5 / PL) * (w - 8), (40.32 / PW) * (h - 8));
    g.strokeRect(X(flip > 0 ? PL : 0) - (flip > 0 ? (16.5 / PL) * (w - 8) : 0), Y(13.84), (16.5 / PL) * (w - 8), (40.32 / PW) * (h - 8));
    for (const [ti, T] of s.teams.entries()) {
      const k = T.kit || this.kits[ti];
      for (const a of T.players) {
        if (a.state === 'gone' || a.state === 'off') continue;
        const mine = a === s.ctrl;
        g.fillStyle = mine ? '#ffe14d' : k.shirt; g.strokeStyle = 'rgba(0,0,0,0.6)';
        g.beginPath(); g.arc(X(a.y), Y(a.x), mine ? 4.2 : 3, 0, 7); g.fill(); g.stroke();
      }
    }
    const b = s.ball;
    g.fillStyle = '#fff'; g.beginPath(); g.arc(X(b.y), Y(b.x), 2.6, 0, 7); g.fill();
  }

  measure(dt) {
    this.fpsT = (this.fpsT || 0) + dt; this.fpsN = (this.fpsN || 0) + 1;
    if (this.fpsT < 2) return;
    this.fps = this.fpsN / this.fpsT; this.fpsT = 0; this.fpsN = 0;
    // słabsze urządzenie: mniejsza rozdzielczość renderowania
    if (this.fps < 26 && (this.dprStep || 0) < 2) { this.dprStep = (this.dprStep || 0) + 1; this.resize(); }
  }

  resize() {
    if (!this.renderer || !this.cv) return;
    const r = this.cv.getBoundingClientRect();
    const w = Math.max(120, r.width), h = Math.max(120, r.height);
    const base = Math.min(window.devicePixelRatio || 1, this.quality >= 2 ? 2 : 1.5);
    this.renderer.setPixelRatio(base * [1, 0.75, 0.55][this.dprStep || 0]);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
  }

  debugState() {
    const s = this.sim;
    return { frames: this.frames, fps: Math.round(this.fps || 0), mode: this.mode, clock: s.minLabel(), ready: this.ready, calls: this.renderer ? this.renderer.info.render.calls : 0, tris: this.renderer ? this.renderer.info.render.triangles : 0 };
  }
}

/** Model własnego zawodnika według kreatora: karnacja → wariant, włosy → odcień albo łysy. */
export function myLookFor(look = {}) {
  const skin = look.skin ?? 2;
  const byskin = [9, 1, 0, 5, 8, 3, 2, 2];
  const HAIR = ['#21160F', '#3B2618', '#5E3B22', '#8A5A30', '#B9874D', '#DDB66A', '#151515', '#7E2F1A'];
  const hc = HAIR[look.hairColor ?? 0];
  // odcień włosów: rozjaśnienie do jasnych kolorów działa przez mnożenie z jasną bazą
  const tint = new THREE.Color(hc).multiplyScalar(2.2);
  return { variant: byskin[clamp(skin, 0, 7)], look: { bald: look.hair === 3, hairTint: '#' + tint.getHexString() } };
}
