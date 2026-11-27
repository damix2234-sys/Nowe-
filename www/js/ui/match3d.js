// Widok meczu 3D (tryb zawodnika): realistyczne modele piłkarzy (MakeHuman CC0) z animacjami z nagrań ruchu (CMU)
// i ręcznymi, stadion, piłka, kamera z oczu sterowanego zawodnika albo kamera telewizyjna, minimapa.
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
class PlayerView {
  constructor(view, agent, side, variant, opts) {
    this.v = view; this.a = agent; this.side = side; this.variant = variant;
    const T = view.templates[variant];
    this.root = skClone(T.scene);
    this.root.name = `p${side}_${agent.pid}`;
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
    this.cur = null; this.oneShot = null; this.yaw = yawOf(agent.face || 0); this.lastState = agent.state;
    this.head = this.root.getObjectByName('Head');
    this.neck1 = this.root.getObjectByName('Neck1');
    this.hips = this.root.getObjectByName('Hips');
    this.play(isGk ? 'gk_ready' : 'idle', 0);
    this.prevKickT = 0; this.lastShot = -9;
  }

  /** Widok z oczu: własna postać bez głowy i szyi (trójkąty usunięte, nie ściśnięte), z powrotem w kamerze TV. */
  setFirstPerson(on) {
    if (this.fpOn === on) return;
    this.fpOn = on;
    if (!this.fpGeo) {
      this.fpGeo = new Map();
      for (const o of this.lod0) {
        if (!o.isSkinnedMesh || !o.geometry.index) continue;
        const bones = o.skeleton.bones;
        const hide = new Set(bones.map((b, i) => (['Head', 'Neck1', 'Neck', 'Spine1', 'LeftShoulder', 'RightShoulder'].includes(b.name) ? i : -1)).filter((i) => i >= 0));
        const si = o.geometry.attributes.skinIndex, sw = o.geometry.attributes.skinWeight, idx = o.geometry.index.array;
        const headW = (v) => { let w = 0; for (let k = 0; k < 4; k++) if (hide.has(si.getComponent(v, k))) w += sw.getComponent(v, k); return w; };
        const keep = [];
        for (let i = 0; i < idx.length; i += 3) if (headW(idx[i]) < 0.25 && headW(idx[i + 1]) < 0.25 && headW(idx[i + 2]) < 0.25) keep.push(idx[i], idx[i + 1], idx[i + 2]);
        if (keep.length === idx.length) continue;
        const g = o.geometry.clone();
        g.setIndex(keep);
        this.fpGeo.set(o, { full: o.geometry, fp: g });
      }
    }
    for (const [o, gg] of this.fpGeo) o.geometry = on ? gg.fp : gg.full;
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

  play(name, fade = 0.22, { time = 0, scale = 1, once = false } = {}) {
    const act = this.actions[name];
    if (!act) return;
    if (once) {
      act.reset(); act.time = time; act.timeScale = scale; act.enabled = true; act.setEffectiveWeight(1);
      act.fadeIn(fade).play();
      if (this.cur && this.cur !== act) this.cur.fadeOut(fade);
      if (this.oneShot && this.oneShot.act !== act) this.oneShot.act.fadeOut(fade);
      this.oneShot = { name, act, until: (act.getClip().duration - time) / Math.max(0.1, scale) };
      return;
    }
    if (this.cur === act) return;
    act.reset(); act.time = time; act.enabled = true; act.setEffectiveTimeScale(scale); act.setEffectiveWeight(1);
    if (this.cur) act.crossFadeFrom(this.cur, fade, false); else act.fadeIn(fade);
    act.play();
    this.cur = act; this.curName = name;
  }

  /** Ruch jednorazowy (strzał, podanie, parada…); time: start od tej chwili klipu (zgranie z kopnięciem). */
  shot(name, opts = {}) {
    const meta = this.v.clipMeta[name] || {};
    let time = opts.time ?? 0;
    if (opts.sync && meta.event != null) time = Math.max(0, meta.event - 0.1);
    this.play(name, opts.fade ?? 0.12, { time, scale: opts.scale ?? 1, once: true });
    this.lastShot = this.v.sim.t;
  }

  update(dt, camPos) {
    const a = this.a, v = this.v, sim = v.sim;
    if (a.state === 'gone') { this.root.visible = false; return; }
    this.root.visible = true;
    const [x, z] = W3(a.x, a.y);
    this.root.position.set(x, 0, z);
    // stan zawodnika → ruch
    const st = a.state;
    if (st !== this.lastState) {
      if (st === 'slide') this.shot('slide', { time: 0.1 });
      else if (st === 'dive') {
        const right = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
        const dir = new THREE.Vector3(a.diveDir || 1, 0, 0);
        this.shot(right.dot(dir) > 0 ? 'gk_dive_left' : 'gk_dive_right', { time: 0.06, scale: 1.15 });
      } else if (st === 'down') this.shot('fall', { time: 0.05, scale: 1.1 });
      else if (st === 'stumble') this.shot('stumble');
      else if (st === 'jump') this.shot('header', { time: 0.28 });
      else if (st === 'play' && this.lastState === 'down') this.shot('getup', { time: 0.4, scale: 2.4, fade: 0.3 });
      this.lastState = st;
    }
    // kopnięcie bez zdarzenia (stałe fragmenty): wykryte po starcie licznika kopnięcia
    if (a.kickT > this.prevKickT + 0.1 && sim.t - this.lastShot > 0.25) {
      const b = sim.ball, sp = Math.hypot(b.vx, b.vy, b.vz);
      if (v.prevDead === 'throw') this.shot('throw_in', { sync: true });
      else this.shot(sp > 22 ? 'shot' : 'pass', { sync: true });
    }
    this.prevKickT = a.kickT;
    // obrót ciała: kierunek z silnika, wygładzony
    let want = yawOf(a.face || 0);
    // własna postać w widoku z oczu: stojąc lub idąc obraca się tam, gdzie patrzy gracz (tylko wygląd)
    if (this.mine && v.mode === 'fp' && Math.hypot(a.vx, a.vy) < 1.8) want = v.yaw + Math.PI;
    this.yaw += wrapA(want - this.yaw) * Math.min(1, dt * 10);
    this.root.rotation.y = this.yaw;
    // ruchy jednorazowe trwają do końca
    if (this.oneShot) {
      this.oneShot.until -= v.simDt;
      const hold = (this.oneShot.name === 'fall' && st === 'down') || (this.oneShot.name.startsWith('gk_dive') && st === 'dive') || (this.oneShot.name === 'slide' && st === 'slide');
      if (this.oneShot.until > 0 || hold) { this.mixer.update(v.simDt); return; }
      this.oneShot = null; this.cur = null;
    }
    // chód, trucht, bieg, prowadzenie piłki, postawa bramkarza
    const sp = Math.hypot(a.vx, a.vy);
    const own = sim.ball.owner === a;
    let name, clipSpeed = 1;
    if (a.frozenT > 0) name = 'idle';
    else if (this.isGk && own && a.holdT > 0) name = 'gk_hold';
    else if (sp < 0.45) name = this.isGk && v.gkAlert(a) ? 'gk_ready' : (v.celebrating(a) ? 'celebrate' : 'idle');
    else if (own && sp < 6.2 && sp > 1.2) name = 'dribble';
    else if (sp < 2.3) name = 'walk';
    else if (sp < 5.0) name = 'jog';
    else name = 'run';
    const meta = v.clipMeta[name] || {};
    if (meta.speed > 0.2) clipSpeed = meta.speed;
    // cofanie się (twarzą do akcji): odtwarzanie wstecz
    const fx = Math.cos(a.face || 0), fy = Math.sin(a.face || 0);
    const back = sp > 0.6 && (a.vx * fx + a.vy * fy) < -0.35 * sp;
    const scale = meta.speed > 0.2 ? clamp(sp / clipSpeed, 0.65, 1.8) * (back ? -1 : 1) : 1;
    if (this.curName !== name || !this.cur) this.play(name, 0.25, { scale });
    else this.cur.setEffectiveTimeScale(scale);
    this.mixer.update(v.simDt);
    // poziom szczegółów
    const d = camPos ? Math.hypot(camPos.x - x, camPos.z - z) : 30;
    const lod = this.lodLevel === 0 ? (d > LOD_FAR + 3 ? 1 : 0) : (d < LOD_FAR ? 0 : 1);
    if (!this.forceLod0) this.setLod(lod);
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
    this.mode = cb.mode || 'fp';
    this.quality = cb.quality ?? 1;
    this.yaw = 0; this.pitch = -0.2; this.lookT = -99;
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
      this.radar = this.cb.radar || null;
      this.hookEvents();
      this.resize();
      if (typeof ResizeObserver !== 'undefined') { this.ro = new ResizeObserver(() => this.resize()); this.ro.observe(this.cv); }
      this.yaw = this.attackYaw();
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
        if (mine) { pv.mine = true; pv.forceLod0 = true; }
        this.views.push(pv);
      }
    });
  }

  /** Kąt kamery patrzącej w stronę bramki rywala. */
  attackYaw() {
    const s = this.sim.userSide ?? 0;
    const gy = this.sim.goalY(s); // y bramki rywala na boisku
    return gy > 52 ? Math.PI : 0; // kamera three patrzy w -z dla yaw=0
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
      const rows = 6;
      for (let i = 0; i < rows; i++) {
        const st = new THREE.Mesh(new THREE.BoxGeometry(len, 2.2, 4), standM); st.position.set(0, 1.1 + i * 2.2, -i * 4); G.add(st);
        const face = new THREE.Mesh(new THREE.PlaneGeometry(len, 2.2), crowdM); face.position.set(0, 1.1 + i * 2.2 + 1.1 + 0.01, -i * 4 + 2.01); face.rotation.x = -Math.PI / 2 * 0.62; G.add(face);
      }
      const roof = new THREE.Mesh(new THREE.BoxGeometry(len, 0.4, 18), new THREE.MeshStandardMaterial({ color: 0xd0d6de, roughness: 0.5 })); roof.position.set(0, rows * 2.2 + 9, -12); G.add(roof);
    };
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
        if (t === 'pass' || t === 'cross') { const v = viewOf(d.a); if (v) v.shot(t === 'cross' ? 'shot' : 'pass', { sync: true }); }
        else if (t === 'shot') { const v = viewOf(d.a); if (v) v.shot(d.kind === 'header' ? 'header' : 'shot', { sync: true, time: d.kind === 'header' ? 0.3 : undefined }); }
        else if (t === 'clear') { const v = viewOf(d.a); if (v) v.shot(d.header ? 'header' : 'shot', { sync: true }); }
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
    if (this.sun && this.quality >= 2) {
      const t = this.mode === 'fp' && s.ctrl ? s.ctrl : s.ball;
      const [x, z] = W3(t.x, t.y);
      this.sun.position.set(x - 40, 80, z + 30); this.sun.target.position.set(x, 0, z);
    }
    this.renderer.render(this.scene, cam);
    if (this.radar && (this.frames % 3 === 0)) this.drawRadar();
  }

  updateBall(dt) {
    const b = this.sim.ball;
    const [x, z] = W3(b.x, b.y);
    const m = this.ballM;
    const px = m.position.x, pz = m.position.z;
    m.position.set(x, 0.11 + Math.max(0, b.z || 0), z);
    const dx = x - px, dz = z - pz, d = Math.hypot(dx, dz);
    if (d > 1e-4 && d < 5) {
      const axis = new THREE.Vector3(dz, 0, -dx).normalize();
      m.rotateOnWorldAxis(axis, d / 0.11);
    }
    this.ballShadow.position.set(x + (b.z || 0) * 0.3, 0.011, z - (b.z || 0) * 0.2);
    const s = 1 / (1 + (b.z || 0) * 0.25);
    this.ballShadow.scale.setScalar(s);
    void dt;
  }

  // -------------------------------------------------------------------------------------------
  // kamera: z oczu sterowanego zawodnika albo telewizyjna
  // -------------------------------------------------------------------------------------------
  look(dx, dy) {
    this.yaw -= dx * 0.0055;
    this.pitch = clamp(this.pitch - dy * 0.004, -0.92, 0.35);
    this.lookT = this.sim.t;
  }

  /** Obrót kamery w stronę piłki (podwójne dotknięcie). */
  faceBall() { this.turnTo = 'ball'; }

  /** Drążek (prawo, góra na ekranie) → kierunek na boisku względem kamery. */
  stickToWorld(ux, uy) {
    // kierunek „do przodu” kamery w świecie 3D: (-sin yaw, -cos yaw) w (x, z)
    const fx = -Math.sin(this.yaw), fz = -Math.cos(this.yaw);
    const rx = Math.cos(this.yaw), rz = -Math.sin(this.yaw);
    const wx = rx * ux + fx * uy, wz = rz * ux + fz * uy;
    // świat 3D → boisko: x = wx, y = -wz
    return { x: wx, y: -wz };
  }

  updateCamera(dt) {
    const s = this.sim, cam = this.camera;
    const me = s.ctrl && s.ctrl.state !== 'gone' ? s.ctrl : null;
    const meView = me && this.views.find((v) => v.a === me);
    const fp = this.mode === 'fp' && meView;
    if (this.turnTo === 'ball' && me) {
      const [bx, bz] = W3(s.ball.x, s.ball.y), [mx, mz] = W3(me.x, me.y);
      const want = Math.atan2(-(bx - mx), -(bz - mz));
      const d = wrapA(want - this.yaw);
      this.yaw += d * Math.min(1, dt * 7);
      if (Math.abs(d) < 0.03) this.turnTo = null;
    }
    if (this.debugCam) {
      // kamera testowa: śledzi zawodnika najbliżej piłki (sprawdzanie animacji)
      const b = s.ball;
      let best = null, bd = 1e9;
      for (const v of this.views) { const d = Math.hypot(v.a.x - b.x, v.a.y - b.y); if (v.a.state !== 'gone' && d < bd) { bd = d; best = v; } }
      if (best) {
        const p = best.root.position, dc = this.debugCam;
        cam.position.set(p.x + Math.sin(dc.a) * dc.d, dc.h, p.z + Math.cos(dc.a) * dc.d);
        cam.fov = 40; cam.updateProjectionMatrix();
        cam.lookAt(p.x, 1.0, p.z);
        if (meView) meView.setFirstPerson(false);
        return;
      }
    }
    if (fp) {
      // pozycja oczu z głowy modelu (po animacji), wygładzona, bez kiwania kamerą
      meView.root.updateMatrixWorld(true);
      const head = meView.head;
      // oczy: przesunięcie od stawu głowy w jej układzie (bez skali, głowa własnej postaci jest ukryta)
      const hp0 = new THREE.Vector3(), hq = new THREE.Quaternion();
      head.getWorldPosition(hp0); head.getWorldQuaternion(hq);
      const eye = new THREE.Vector3(0, 0.1, 0.12).applyQuaternion(hq).add(hp0);
      const hp = new THREE.Vector3(); meView.hips.getWorldPosition(hp);
      const target = new THREE.Vector3(lerp(hp.x, eye.x, 0.5), eye.y, lerp(hp.z, eye.z, 0.5));
      if (!this.camInit) { cam.position.copy(target); this.camInit = true; }
      cam.position.lerp(target, 1 - Math.exp(-dt * 18));
      cam.rotation.order = 'YXZ';
      cam.rotation.set(this.pitch, this.yaw, 0);
      cam.fov = 74; cam.updateProjectionMatrix();
      // własne ciało: bez głowy (kamera w jej miejscu), ukryte przy patrzeniu za siebie
      meView.setFirstPerson(true);
      const bodyYaw = meView.yaw + Math.PI; // model patrzy w +z, kamera w -z
      const diff = Math.abs(wrapA(this.yaw - bodyYaw));
      meView.root.visible = diff < 1.75;
      for (const o of meView.faceParts) o.visible = false;
      if (meView.hair) meView.hair.visible = false;
    } else {
      if (meView) { meView.setFirstPerson(false); meView.root.visible = true; if (meView.hair && !(this.cb.myLook || {}).bald) meView.hair.visible = true; for (const o of meView.faceParts) o.visible = true; }
      // kamera telewizyjna z trybuny bocznej, za piłką
      const b = s.ball;
      const [bx, bz] = W3(b.x, b.y);
      const target = new THREE.Vector3(clamp(bx, -30, 30) - 46, 24, bz * 0.85 + 0);
      if (!this.tvInit) { cam.position.copy(target); this.tvInit = true; this.tvLook = new THREE.Vector3(bx, 0, bz); }
      cam.position.lerp(target, 1 - Math.exp(-dt * 2.5));
      this.tvLook.lerp(new THREE.Vector3(bx, 0.5, bz), 1 - Math.exp(-dt * 4));
      cam.fov = 32; cam.updateProjectionMatrix();
      cam.lookAt(this.tvLook);
    }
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
    // kierunek patrzenia
    if (s.ctrl && this.mode === 'fp') {
      const d = this.stickToWorld(0, 1);
      const cx = X(s.ctrl.y), cy = Y(s.ctrl.x);
      const ex = X(s.ctrl.y + d.y * 12) - cx, ey = Y(s.ctrl.x + d.x * 12) - cy;
      g.strokeStyle = 'rgba(255,225,77,0.9)'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + ex, cy + ey); g.stroke();
    }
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
    return { frames: this.frames, fps: Math.round(this.fps || 0), mode: this.mode, yaw: +this.yaw.toFixed(2), clock: s.minLabel(), ready: this.ready, calls: this.renderer ? this.renderer.info.render.calls : 0, tris: this.renderer ? this.renderer.info.render.triangles : 0 };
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
