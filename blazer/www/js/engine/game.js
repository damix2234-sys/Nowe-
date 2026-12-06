// Rdzeń gry: pętla, skalowanie ekranu, sceny (tytuł, mapa, przegrana, napisy), interpreter scenek
// (async/await), przejścia między mapami, zapis, ustawienia, efekty ekranu (zaciemnienie, błysk, wstrząs).
import { Input } from './input.js';
import { Sound } from './audio.js';
import { World, Actor, T } from './world.js';
import { DIR, DIRS, DX, DY } from './util.js';
import { MessageBox, ChoiceBox, PauseMenu, drawWindow, textOut, roundRect } from './ui.js';

const SAVE_KEY = 'blazer.save.v1', SET_KEY = 'blazer.settings.v1', UNLOCK_KEY = 'blazer.unlock.v1';

export class Game {
  constructor(canvas, { art, data, maps, story }) {
    this.cv = canvas;
    this.G = canvas.getContext('2d');
    this.art = art; this.data = data; this.maps = maps; this.story = story;
    this.input = new Input();
    this.sound = new Sound();
    this.world = new World(this);
    this.windows = [];
    this.waiters = [];
    this.busy = 0;
    this.scene = 'boot';
    this.fade = { a: 1, target: 0, speed: 0.05, color: '#000' };
    this.flashFx = null; this.shakeFx = null;
    this.toasts = [];
    this.goalShow = null;
    this.mapCache = {};
    this.state = this.newState();
    this.settings = { music: 0.55, sfx: 0.7, textSpeedIdx: 1, alwaysRun: false, textSound: true };
    try { Object.assign(this.settings, JSON.parse(localStorage.getItem(SET_KEY) || '{}')); } catch (e) { /* brak zapisu */ }
    this.applySettings();
    this.frame = 0;
    this.resize();
    window.addEventListener('resize', () => this.resize());
    const unlock = () => this.sound.unlock();
    window.addEventListener('pointerdown', unlock); window.addEventListener('keydown', unlock);
  }

  newState() { return { map: null, x: 0, y: 0, dir: DIR.down, flags: {}, items: [], objective: '', playTime: 0, hero: 'blazer', chapter: 1 }; }

  applySettings() {
    const s = this.settings;
    s.textSpeed = [0.5, 1, 2, 999][s.textSpeedIdx];
    this.sound.setVolume('music', s.music); this.sound.setVolume('sfx', s.sfx);
    try { localStorage.setItem(SET_KEY, JSON.stringify({ music: s.music, sfx: s.sfx, textSpeedIdx: s.textSpeedIdx, alwaysRun: s.alwaysRun, textSound: s.textSound })); } catch (e) { /* brak miejsca */ }
  }

  resize() {
    const dpr = this.dpr = Math.min(window.devicePixelRatio || 1, 3);
    const W = this.W = Math.round(window.innerWidth * dpr), H = this.H = Math.round(window.innerHeight * dpr);
    this.cv.width = W; this.cv.height = H;
    // skala pikseli świata: ok. 12–14 kafelków w pionie, zawsze całkowita (ostre piksele)
    this.S = Math.max(2, Math.floor(H / 196));
    this.viewW = Math.ceil(W / this.S); this.viewH = Math.ceil(H / this.S);
    this.u = Math.max(1, Math.min(H / 360, W / 560));
    if (!this.wc) { this.wc = document.createElement('canvas'); this.wg = this.wc.getContext('2d'); }
    // świat rysowany w pełnej rozdzielczości ekranu (skala S): kafelki zostają ostre, a postacie HD
    // zachowują wszystkie szczegóły
    this.wc.width = this.viewW * this.S; this.wc.height = this.viewH * this.S;
    this.wg.setTransform(this.S, 0, 0, this.S, 0, 0);
    this.wg.imageSmoothingEnabled = false;
    document.getElementById('rotate').classList.toggle('on', window.innerHeight > window.innerWidth);
    if (this.world.map) this.world.updateCamera(this.viewW, this.viewH, true);
  }

  // ---------------------------------------------------------------------------------------------
  // pętla
  // ---------------------------------------------------------------------------------------------
  start() {
    let last = performance.now(), acc = 0;
    const loop = (now) => {
      acc += Math.min(0.25, (now - last) / 1000); last = now;
      let n = 0;
      while (acc >= 1 / 60 && n < 5) { this.update(1 / 60); acc -= 1 / 60; n++; }
      this.render();
      requestAnimationFrame(loop);
    };
    this.toTitle(true);
    requestAnimationFrame(loop);
  }

  update(dt) {
    this.frame++;
    const inp = this.input;
    // okna (wiadomość, wybór, menu) przejmują sterowanie
    const top = this.windows[this.windows.length - 1];
    if (top) { top.update(inp); if (top.done) this.windows.pop(); }
    if (this.scene === 'title') this.titleUpdate(inp, top);
    else if (this.scene === 'map') this.mapUpdate(dt * (this.timeScale ?? 1), inp, top);
    else if (this.scene === 'gameover') this.overUpdate(inp, top);
    else if (this.scene === 'credits') this.creditsUpdate(dt, inp);
    else if (this.scene === 'cinema' && this.film) this.film.update(dt, inp);
    // oczekujące scenki
    for (let i = this.waiters.length - 1; i >= 0; i--) {
      const w = this.waiters[i];
      if (w.check()) { this.waiters.splice(i, 1); w.resolve(); }
    }
    // efekty ekranu
    const f = this.fade;
    if (f.a !== f.target) { f.a += Math.sign(f.target - f.a) * f.speed; if (Math.abs(f.a - f.target) < f.speed) f.a = f.target; }
    if (this.flashFx && --this.flashFx.t <= 0) this.flashFx = null;
    if (this.shakeFx && --this.shakeFx.t <= 0) this.shakeFx = null;
    for (const t of this.toasts) t.t++;
    this.toasts = this.toasts.filter((t) => t.t < t.dur);
    if (this.goalShow) { this.goalShow.t++; if (this.goalShow.t > 260) this.goalShow = null; }
    // przyciski dotykowe: krzyżak tylko w czasie chodzenia
    const walking = this.scene === 'map' && !this.windows.length && !this.busy;
    const tc = document.getElementById('touch');
    tc.classList.toggle('talk', !walking);
    tc.classList.toggle('nomenu', this.scene !== 'map');
    inp.endFrame();
  }

  mapUpdate(dt, inp, top) {
    const W = this.world, p = W.player;
    // otwarte menu pauzy zatrzymuje cały świat (jak w RPG Makerze)
    if (top instanceof PauseMenu) return;
    this.state.playTime += dt;
    W.time += dt;
    // postacie: ruch, trasy, sztuczna inteligencja
    for (const a of W.actors) {
      if (a !== p) this.runRoute(a, dt);
      if (a.update && !this.frozen) a.update(a, dt, this);
      if (a === p) continue;
      a.step(dt);
    }
    // gracz
    if (p) {
      const free = !top && !this.busy && this.fade.a === 0;
      const run = this.settings.alwaysRun !== inp.isDown('run');
      if (!p.forced) p.speed = run ? this.data.speed.run : this.data.speed.walk;
      if (free && !p.moving) {
        if (inp.hit('menu') || inp.hit('cancel')) { this.sound.sfx('ok'); this.windows.push(new PauseMenu(this)); }
        else {
          const d = inp.dir;
          if (d) this.playerStep(DIR[d]);
          else if (inp.hit('ok') && !this.checkAction() && this.onAttack) this.onAttack();
        }
      }
      // atak w biegu (bez zatrzymywania się)
      if (free && p.moving && this.onAttack && inp.hit('ok')) this.onAttack();
      if (p.route) this.runRoute(p, dt);
      const was = p.moving;
      p.step(dt);
      if (was && !p.moving) {
        // zakończony krok: zdarzenia na kafelku, płynne przejście w następny krok
        if (!p.route && !this.busy && !this.checkTouch()) {
          const d = free && !this.windows.length ? inp.dir : null;
          if (d) { const c = p.carry || 0; if (this.playerStep(DIR[d])) { p.moveT = Math.min(0.5, c); } }
        }
      }
    }
    W.updateCamera(this.viewW, this.viewH);
  }

  playerStep(d) {
    const W = this.world, p = W.player;
    if (W.tryMove(p, d)) return true;
    p.dir = d;
    // zderzenie z postacią lub obiektem uruchamianym dotknięciem
    const tx = p.x + DX[d], ty = p.y + DY[d];
    const a = W.actors.find((e) => e !== p && e.x === tx && e.y === ty && e.trigger === 'touch' && this.condOk(e));
    if (a && !this.busy) this.runEvent(a);
    return false;
  }

  condOk(a) { return !a.cond || a.cond(this); }

  checkAction() {
    const W = this.world, p = W.player;
    const tx = p.x + DX[p.dir], ty = p.y + DY[p.dir];
    let ev = W.actors.find((e) => e !== p && e.trigger === 'action' && e.x === tx && e.y === ty && this.condOk(e));
    if (!ev) ev = W.actors.find((e) => e !== p && e.trigger === 'action' && e.priority === 'below' && e.x === p.x && e.y === p.y && this.condOk(e));
    // przez ladę/stół: dwa kafelki dalej
    if (!ev) { const a2 = W.actors.find((e) => e !== p && e.trigger === 'action' && e.data.far && e.x === tx + DX[p.dir] && e.y === ty + DY[p.dir] && this.condOk(e)); if (a2) ev = a2; }
    // towarzysz idący za graczem (np. Asher): wystarczy, że stoi obok albo na tym samym polu
    if (!ev) ev = W.actors.find((e) => e !== p && e.trigger === 'action' && e.data.talkNear && Math.abs(e.x - p.x) + Math.abs(e.y - p.y) <= 1 && this.condOk(e));
    if (ev) { this.runEvent(ev); return true; }
    return false;
  }

  checkTouch() {
    const W = this.world, p = W.player;
    const ev = W.actors.find((e) => e !== p && e.trigger === 'touch' && e.priority === 'below' && e.x === p.x && e.y === p.y && this.condOk(e));
    if (ev) { this.runEvent(ev); return true; }
    return false;
  }

  /** Uruchomienie zdarzenia (blokuje sterowanie do końca scenki). */
  async runEvent(ev) {
    if (!ev.run) return;
    this.busy++;
    const p = this.world.player;
    // postać zwraca się do gracza
    if (ev.sheet && ev.data.turnToPlayer !== false && p) this.faceTo(ev, p);
    try { await ev.run(this, ev); } catch (e) { console.error(e); }
    this.busy = Math.max(0, this.busy - 1);
  }

  async cutscene(fn) {
    this.busy++;
    try { await fn(this); } catch (e) { console.error(e); }
    this.busy = Math.max(0, this.busy - 1);
  }

  // ---------------------------------------------------------------------------------------------
  // polecenia scenek
  // ---------------------------------------------------------------------------------------------
  waitFor(check) { return new Promise((resolve) => this.waiters.push({ check, resolve })); }
  wait(frames) { let n = frames; return this.waitFor(() => --n <= 0); }

  /** Wiadomość: say('Blazer', 'blazer_happy', 'Tekst'). */
  say(name, face, text, opts = {}) {
    const box = new MessageBox(this, { name, face, text, pos: opts.pos });
    this.windows.push(box);
    return this.waitFor(() => box.done);
  }
  /** Komentarz narratora (bez imienia i portretu). */
  note(text) { return this.say('', null, text); }

  /** Pytanie z wyborem: zwraca numer opcji. */
  async ask(name, face, text, options, opts = {}) {
    const box = new MessageBox(this, { name, face, text });
    box.shown = 1e9;
    this.windows.push(box);
    const ch = new ChoiceBox(this, options, opts);
    this.windows.push(ch);
    await this.waitFor(() => ch.done);
    box.done = true;
    const i = this.windows.indexOf(box); if (i >= 0) this.windows.splice(i, 1);
    return ch.result;
  }

  /** Trasa postaci: 'u d l r' krok, 'U D L R' obrót, 'w30' czekanie, 'j' podskok, 's5' prędkość. */
  move(actor, route, { wait = true, skip = false } = {}) {
    const steps = route.trim().split(/\s+/);
    actor.route = { steps, i: 0, w: 0, skip, stuck: 0 };
    return wait ? this.waitFor(() => !actor.route && !actor.moving) : Promise.resolve();
  }

  runRoute(a, dt) {
    const R = a.route;
    if (!R || a.moving) return;
    if (R.w > 0) { R.w--; return; }
    if (R.i >= R.steps.length) { a.route = null; return; }
    const s = R.steps[R.i];
    const c = s[0];
    if ('udlr'.includes(c)) {
      const d = { u: DIR.up, d: DIR.down, l: DIR.left, r: DIR.right }[c];
      if (this.world.tryMove(a, d)) { R.i++; R.stuck = 0; }
      else if (R.skip || ++R.stuck > 90) { R.i++; R.stuck = 0; }
    } else if ('UDLR'.includes(c)) { a.dir = { U: DIR.up, D: DIR.down, L: DIR.left, R: DIR.right }[c]; R.i++; }
    else if (c === 'w') { R.w = +s.slice(1) || 1; R.i++; }
    else if (c === 's') { a.speed = +s.slice(1); R.i++; }
    else if (c === 'j') { a.jumpT = 0; R.i++; this.jump(a); }
    else R.i++;
    void dt;
  }

  jump(a, h = 6, frames = 18) {
    let k = 0;
    return this.waitFor(() => { k++; a.jump = Math.round(Math.sin((k / frames) * Math.PI) * h); if (k >= frames) { a.jump = 0; return true; } return false; });
  }

  faceTo(a, b) {
    const dx = b.x - a.x, dy = b.y - a.y;
    if (Math.abs(dx) > Math.abs(dy)) a.dir = dx > 0 ? DIR.right : DIR.left;
    else if (dy !== 0) a.dir = dy > 0 ? DIR.down : DIR.up;
  }

  /** Dymek nad postacią: 'alert' (!), 'question' (?), 'dots' (…), 'anger', 'heart', 'sweat', 'idea', 'music'. */
  balloon(a, type, wait = true) {
    return new Promise((resolve) => { a.balloon = { type, t: 0, dur: 1.0, done: wait ? resolve : null }; if (!wait) resolve(); });
  }
  label(a, text, dur = 1.4, col = '#ffffff') { a.label = { text, t: 0, dur, col }; }

  fadeOut(frames = 20, color = '#000') { this.fade.color = color; this.fade.target = 1; this.fade.speed = 1 / frames; return this.waitFor(() => this.fade.a >= 1); }
  fadeIn(frames = 20) { this.fade.target = 0; this.fade.speed = 1 / frames; return this.waitFor(() => this.fade.a <= 0); }
  /** Płynna zmiana liczby obj[key] do wartości to w ciągu frames klatek. */
  tween(obj, key, to, frames) { const from = obj[key]; let k = 0; return this.waitFor(() => { k++; obj[key] = from + (to - from) * Math.min(1, k / frames); return k >= frames; }); }
  flash(color = 'rgba(255,255,255,0.8)', frames = 12) { this.flashFx = { color, t: frames, max: frames }; }
  shake(power = 3, frames = 20) { this.shakeFx = { power, t: frames, max: frames }; }
  toast(text, dur = 150) { this.toasts.push({ text, t: 0, dur }); }
  objective(text) { this.state.objective = text; this.goalShow = { text, t: 0 }; }
  flag(name, v) { if (v === undefined) return this.state.flags[name]; this.state.flags[name] = v; return v; }
  hasItem(id) { return this.state.items.includes(id); }
  gainItem(id, silent = false) { if (!this.hasItem(id)) this.state.items.push(id); if (!silent) { this.sound.sfx('item'); this.toast(`Zdobyto: ${this.data.items[id].name}`); } }
  loseItem(id) { this.state.items = this.state.items.filter((x) => x !== id); }
  actor(id) { return this.world.actors.find((a) => a.id === id); }

  // ---------------------------------------------------------------------------------------------
  // mapy
  // ---------------------------------------------------------------------------------------------
  loadMap(id) {
    const def = this.maps[id];
    if (!this.mapCache[id]) this.mapCache[id] = def.build(this.art, this);
    const map = this.mapCache[id];
    map.name = def.name;
    const actors = def.events ? def.events(this, map) : [];
    this.world.setMap(map, actors);
    this.world.overlays = []; this.world.overlaysTop = [];
    this.world.time = 0;
    this.state.map = id;
    if (def.music !== undefined) this.sound.music(typeof def.music === 'function' ? def.music(this) : def.music);
    return def;
  }

  async transfer(id, x, y, dir, { fade = true, sfx = null } = {}) {
    if (sfx) this.sound.sfx(sfx);
    if (fade) await this.fadeOut(14);
    const p = this.world.player;
    p.setPos(x, y); if (dir !== undefined) p.dir = typeof dir === 'string' ? DIR[dir] : dir;
    p.route = null;
    const def = this.loadMap(id);
    this.world.updateCamera(this.viewW, this.viewH, true);
    this.state.x = x; this.state.y = y; this.state.dir = p.dir;
    if (this.canSave()) this.saveGame(true);
    if (fade) await this.fadeIn(14);
    if (def.onEnter) await def.onEnter(this);
  }

  makePlayer() {
    const p = new Actor({ id: 'player', isPlayer: true, sheet: this.art.sheet(this.state.hero || 'blazer'), speed: this.data.speed.walk });
    p.data.shadowW = 8;
    this.world.player = p;
    return p;
  }

  // ---------------------------------------------------------------------------------------------
  // zapis
  // ---------------------------------------------------------------------------------------------
  canSave() { return this.scene === 'map' && !this.flag('chase') && !this.flag('noSave'); }
  saveGame(silent = false) {
    const p = this.world.player;
    const s = { ...this.state, x: p.x, y: p.y, dir: p.dir, map: this.state.map, at: Date.now() };
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(s)); if (!silent) this.sound.sfx('save'); } catch (e) { /* brak miejsca */ }
  }
  hasSave() { try { return !!localStorage.getItem(SAVE_KEY); } catch (e) { return false; } }
  async loadGame() {
    let s;
    try { s = JSON.parse(localStorage.getItem(SAVE_KEY)); } catch (e) { s = null; }
    if (!s) return this.newGame();
    this.state = { ...this.newState(), ...s };
    this.mapCache = {};
    this.tint = this.state.flags.afternoon && !this.state.flags.chapter1Done ? 'rgba(255,150,70,0.13)' : null;
    this.fog = null; this.windowView = false; this.light = null; this.hearts = null; this.world.camTarget = null;
    this.scene = 'map';
    if (this.story.onLoad && await this.story.onLoad(this)) return;
    this.makePlayer();
    this.fade.a = 1;
    await this.transfer(s.map, s.x, s.y, s.dir, { fade: false });
    await this.fadeIn(20);
  }
  async newGame() {
    this.state = this.newState();
    this.tint = null; this.fog = null; this.windowView = false; this.light = null; this.hearts = null; this.world.camTarget = null;
    this.mapCache = {};
    this.scene = 'map';
    this.makePlayer();
    this.fade.a = 1; this.fade.target = 1;
    await this.cutscene(() => this.story.start(this));
  }
  /** Start wybranego rozdziału (z ekranu tytułowego albo po napisach). */
  async startChapter(n) {
    this.state = this.newState();
    this.tint = null; this.fog = null; this.windowView = false; this.light = null; this.hearts = null; this.vignette = null; this.world.camTarget = null;
    this.mapCache = {}; this.windows = []; this.busy = 0;
    this.scene = 'map';
    this.fade.a = 1; this.fade.target = 1;
    this.timeScale = 1; this.camZoom = 1; this.camFocus = null; this.cinebars = 0; this.hudExtra = null; this.onAttack = null; this.siege = null;
    if (n === 1) { this.makePlayer(); await this.cutscene(() => this.story.start(this)); return; }
    if (n === 3) { await this.cutscene(() => this.story.chapter3(this)); return; }
    await this.cutscene(() => this.story.chapter2(this));
  }
  unlock(n) { try { const u = JSON.parse(localStorage.getItem(UNLOCK_KEY) || '{}'); u['ch' + n] = true; localStorage.setItem(UNLOCK_KEY, JSON.stringify(u)); } catch (e) { /* brak miejsca */ } }
  unlocked(n) { try { return !!JSON.parse(localStorage.getItem(UNLOCK_KEY) || '{}')['ch' + n]; } catch (e) { return false; } }
  playTimeText() { const s = Math.floor(this.state.playTime); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; }

  // ---------------------------------------------------------------------------------------------
  // tytuł, przegrana, napisy
  // ---------------------------------------------------------------------------------------------
  toTitle(first = false) {
    this.scene = 'title';
    this.tint = null; this.fog = null; this.windowView = false; this.vignette = null; this.light = null; this.hearts = null; this.card = null; this.fightState = null;
    this.timeScale = 1; this.camZoom = 1; this.camFocus = null; this.cinebars = 0; this.hudExtra = null; this.onAttack = null; this.siege = null;
    this.world.camTarget = null;
    this.windows = []; this.waiters = []; this.busy = 0;
    this.state = this.newState();
    this.mapCache = {};
    this.world.player = null;
    this.loadMap(this.data.titleMap);
    this.world.actors = this.world.actors.filter((a) => !a.isPlayer);
    this.titleCam = { x: 0, t: 0 };
    const items = this.hasSave() ? ['Kontynuuj', 'Nowa gra'] : ['Nowa gra'];
    if (this.unlocked(2)) items.push('Rozdział 2');
    if (this.unlocked(3)) items.push('Rozdział 3');
    items.push('Opcje');
    this.title = { sel: 0, t: 0, items };
    this.sound.music('dom');
    this.fade.a = first ? 1 : this.fade.a; this.fade.target = 0; this.fade.speed = 0.03;
  }

  titleUpdate(inp, top) {
    const T0 = this.title;
    T0.t++;
    this.world.time += 1 / 60;
    for (const a of this.world.actors) { if (a.update) a.update(a, 1 / 60, this); a.step(1 / 60); }
    const m = this.world.map;
    const mw = m.w * T - this.viewW;
    this.world.cam.x = Math.max(0, (Math.sin(T0.t / 900) * 0.5 + 0.5) * mw);
    this.world.cam.y = Math.max(0, Math.min(m.h * T - this.viewH, 3 * T));
    if (top || T0.busy) return;
    const n = T0.items.length;
    if (inp.hit('up')) { T0.sel = (T0.sel + n - 1) % n; this.sound.sfx('cursor'); }
    if (inp.hit('down')) { T0.sel = (T0.sel + 1) % n; this.sound.sfx('cursor'); }
    let pick = inp.hit('ok') && T0.t > 20 ? T0.sel : -1;
    if (inp.hit('tap') && T0.rects) {
      const x = inp.tapX * this.dpr, y = inp.tapY * this.dpr;
      const i = T0.rects.findIndex((r) => x >= r[0] && x <= r[0] + r[2] && y >= r[1] && y <= r[1] + r[3]);
      if (i >= 0) { T0.sel = i; pick = i; }
    }
    if (pick < 0) return;
    const it = T0.items[pick];
    this.sound.sfx('ok');
    if (it === 'Opcje') { const m2 = new PauseMenu(this); m2.page = 'opts'; m2.back = function back() { this.game.sound.sfx('cancel'); this.done = true; }; this.windows.push(m2); return; }
    T0.busy = true;
    this.fadeOut(30).then(() => (it === 'Kontynuuj' ? this.loadGame() : it === 'Rozdział 2' ? this.startChapter(2) : it === 'Rozdział 3' ? this.startChapter(3) : this.newGame()));
  }

  async gameOver(reason, title = 'ZŁAPANY!') {
    this.scene = 'gameover';
    this.over = { t: 0, sel: 0, reason, title, items: ['Spróbuj jeszcze raz', 'Wróć do tytułu'] };
    this.sound.music('przegrana');
  }

  overUpdate(inp, top) {
    const O = this.over;
    O.t++;
    if (top || O.t < 50 || O.busy) return;
    const n = O.items.length;
    if (inp.hit('up')) { O.sel = (O.sel + n - 1) % n; this.sound.sfx('cursor'); }
    if (inp.hit('down')) { O.sel = (O.sel + 1) % n; this.sound.sfx('cursor'); }
    let pick = inp.hit('ok') ? O.sel : -1;
    if (inp.hit('tap') && O.rects) {
      const x = inp.tapX * this.dpr, y = inp.tapY * this.dpr;
      const i = O.rects.findIndex((r) => x >= r[0] && x <= r[0] + r[2] && y >= r[1] && y <= r[1] + r[3]);
      if (i >= 0) { O.sel = i; pick = i; }
    }
    if (pick < 0) return;
    this.sound.sfx('ok');
    O.busy = true;
    if (pick === 0) this.fadeOut(20).then(() => { this.scene = 'map'; this.busy = 0; this.windows = []; this.story.retry(this); });
    else this.fadeOut(20).then(() => this.toTitle());
  }

  /** Filmowa scenka na cały ekran (obiekt z update/draw); kończy się obietnicą. */
  playFilm(film) {
    return new Promise((res) => {
      const prev = this.scene;
      this.windows = [];
      this.film = film; this.scene = 'cinema';
      this.fade.a = 0; this.fade.target = 0;
      film.onEnd = () => { this.film = null; if (this.scene === 'cinema') this.scene = prev; this.fade.a = 1; this.fade.target = 1; res(); };
    });
  }

  credits(lines, after = null) {
    this.scene = 'credits';
    this.cred = { lines, y: 0, t: 0, after };
    this.sound.music('koniec');
    this.fade.a = 1; this.fade.target = 0; this.fade.speed = 0.02;
  }
  creditsUpdate(dt, inp) {
    const C = this.cred;
    C.t++;
    C.y += (inp.isDown('ok') || inp.isDown('run') ? 3 : 0.6) * this.u;
    if (C.done) return;
    if (C.y > C.end || (C.t > 120 && inp.hit('cancel'))) { C.done = true; this.fadeOut(60).then(() => (C.after ? C.after() : this.toTitle())); }
  }

  // ---------------------------------------------------------------------------------------------
  // rysowanie
  // ---------------------------------------------------------------------------------------------
  render() {
    const G = this.G, W = this.W, H = this.H, u = this.u;
    G.imageSmoothingEnabled = false;
    if (this.scene === 'credits') { this.drawCredits(G, W, H, u); this.drawFade(G, W, H); return; }
    if (this.scene === 'cinema' && this.film) { this.film.draw(G, W, H); return; }
    const sh = this.shakeFx ? { x: (Math.random() - 0.5) * 2 * this.shakeFx.power * (this.shakeFx.t / this.shakeFx.max), y: (Math.random() - 0.5) * 2 * this.shakeFx.power * (this.shakeFx.t / this.shakeFx.max) } : { x: 0, y: 0 };
    if (this.world.map) {
      this.world.render(this.wg, this.viewW, this.viewH, sh);
      const f = this.fog;
      if (f && f.blur > 0.05) G.filter = `blur(${(f.blur * this.S).toFixed(1)}px)`;
      const z = this.camZoom || 1;
      if (z !== 1) {
        // zbliżenie kamery: wycinek płótna świata wokół punktu ostrości (domyślnie środek)
        const fx = this.camFocus ? this.camFocus.x : 0.5, fy = this.camFocus ? this.camFocus.y : 0.5;
        const sw = this.wc.width / z, sh2 = this.wc.height / z;
        const sx = Math.max(0, Math.min(this.wc.width - sw, this.wc.width * fx - sw / 2)), sy = Math.max(0, Math.min(this.wc.height - sh2, this.wc.height * fy - sh2 / 2));
        G.imageSmoothingEnabled = true;
        G.drawImage(this.wc, sx, sy, sw, sh2, 0, 0, this.viewW * this.S, this.viewH * this.S);
        G.imageSmoothingEnabled = false;
      } else G.drawImage(this.wc, 0, 0, this.viewW * this.S, this.viewH * this.S);
      if (f && f.ghost > 0) { G.globalAlpha = f.ghost; G.drawImage(this.wc, Math.sin(this.frame / 14) * 5 * this.S, Math.cos(this.frame / 19) * 2 * this.S, this.viewW * this.S, this.viewH * this.S); G.globalAlpha = 1; }
      G.filter = 'none';
    } else { G.fillStyle = '#000'; G.fillRect(0, 0, W, H); }
    if (this.tint) { G.fillStyle = this.tint; G.fillRect(0, 0, W, H); }
    if (this.light && this.world.map) this.drawLight(G, W, H, this.light);
    if (this.vignette) this.drawVignette(G, W, H, this.vignette);
    if (this.fog) this.drawFog(G, W, H, this.fog);
    if (this.windowView) this.drawWindowView(G, W, H);
    if (this.cinebars) { const b = H * 0.12 * this.cinebars; G.fillStyle = '#000'; G.fillRect(0, 0, W, b); G.fillRect(0, H - b, W, b); }
    if (this.scene === 'title') this.drawTitle(G, W, H, u);
    if (this.scene === 'map') this.drawHud(G, W, H, u);
    if (this.flashFx) { G.globalAlpha = this.flashFx.t / this.flashFx.max; G.fillStyle = this.flashFx.color; G.fillRect(0, 0, W, H); G.globalAlpha = 1; }
    if (this.scene === 'gameover') this.drawOver(G, W, H, u);
    for (const w of this.windows) w.draw(G, W, H, u);
    this.drawToasts(G, W, H, u);
    this.drawFade(G, W, H);
    if (this.card) {
      const c = this.card; c.t++;
      const a = Math.max(0, Math.min(1, c.t / 30, (170 - c.t) / 30));
      G.globalAlpha = a;
      const big = Math.round(Math.min(H * 0.12, W * 0.08));
      textOut(G, c.title, W / 2, H * 0.46, big, '#ffe8a3', 'center');
      if (c.sub) textOut(G, `„${c.sub}”`, W / 2, H * 0.46 + big * 0.9, Math.round(big * 0.45), '#c9d3f2', 'center', 'normal');
      G.globalAlpha = 1;
    }
  }

  drawFade(G, W, H) {
    if (this.fade.a <= 0) return;
    G.globalAlpha = Math.min(1, this.fade.a); G.fillStyle = this.fade.color; G.fillRect(0, 0, W, H); G.globalAlpha = 1;
  }

  /** Ciemne pomieszczenie z jednym źródłem światła (żarówka): punkt w świecie, promień w kafelkach. */
  drawLight(G, W, H, L) {
    const S = this.S, cam = this.world.cam;
    const x = (L.x - cam.x) * S, y = (L.y - cam.y) * S, r = L.r * 16 * S;
    const fl = L.flicker ? 1 + Math.sin(this.frame / 3) * 0.02 + (Math.random() < 0.02 ? -0.08 : 0) : 1;
    const gr = G.createRadialGradient(x, y, r * 0.15, x, y, r * fl);
    gr.addColorStop(0, `rgba(255,220,140,${L.warm ?? 0.12})`);
    gr.addColorStop(0.55, `rgba(10,8,20,${(L.dark ?? 0.6) * 0.45})`);
    gr.addColorStop(1, `rgba(5,4,12,${L.dark ?? 0.6})`);
    G.fillStyle = gr; G.fillRect(0, 0, W, H);
  }

  drawVignette(G, W, H, v) {
    const pulse = 0.5 + 0.5 * Math.sin(this.frame / 9);
    const gr = G.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.75);
    gr.addColorStop(0, 'rgba(0,0,0,0)');
    gr.addColorStop(1, `rgba(${v.r || 140},0,0,${(v.a || 0.45) * (0.75 + 0.25 * pulse)})`);
    G.fillStyle = gr; G.fillRect(0, 0, W, H);
  }

  /** Zamglona ciemność (po ciosie): szara mgła i zaciskająca się ciemna obwódka. */
  drawFog(G, W, H, f) {
    G.fillStyle = `rgba(150,150,165,${f.haze})`; G.fillRect(0, 0, W, H);
    const R = Math.hypot(W, H) / 2, inner = Math.max(0, (1 - f.dark) * R * 0.75), outer = inner + R * 0.45 * (1 - f.dark * 0.6) + 1;
    const gr = G.createRadialGradient(W / 2, H / 2, inner, W / 2, H / 2, outer);
    gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, `rgba(0,0,0,${Math.min(1, 0.6 + f.dark)})`);
    G.fillStyle = gr; G.fillRect(0, 0, W, H);
    if (f.dark >= 0.999) { G.fillStyle = '#000'; G.fillRect(0, 0, W, H); }
  }

  /** Widok przez okno: rama, szczebel, firanki, odbicie w szybie. */
  drawWindowView(G, W, H) {
    const b = Math.round(Math.min(W, H) * 0.06);
    G.fillStyle = 'rgba(150,200,230,0.08)'; G.fillRect(0, 0, W, H);
    const gl = G.createLinearGradient(0, 0, W, H);
    gl.addColorStop(0.2, 'rgba(255,255,255,0)'); gl.addColorStop(0.3, 'rgba(255,255,255,0.12)'); gl.addColorStop(0.36, 'rgba(255,255,255,0)');
    G.fillStyle = gl; G.fillRect(0, 0, W, H);
    // firanki
    for (const side of [0, 1]) {
      const cw = W * 0.16, x0 = side ? W - cw : 0;
      const cg = G.createLinearGradient(x0, 0, x0 + cw, 0);
      cg.addColorStop(side ? 1 : 0, 'rgba(225,215,180,0.95)'); cg.addColorStop(side ? 0 : 1, 'rgba(225,215,180,0.35)');
      G.fillStyle = cg; G.fillRect(x0, 0, cw, H);
      G.fillStyle = 'rgba(160,140,100,0.35)';
      for (let i = 0; i < 6; i++) G.fillRect(x0 + (i + 0.5) * cw / 6, 0, Math.max(2, cw / 40), H);
    }
    // rama okna i szczebel
    G.fillStyle = '#e9e4d6';
    G.fillRect(0, 0, W, b); G.fillRect(0, H - b * 1.6, W, b * 1.6); G.fillRect(0, 0, b, H); G.fillRect(W - b, 0, b, H);
    G.fillRect(W / 2 - b / 2, 0, b, H); G.fillRect(0, H * 0.42, W, b * 0.7);
    G.fillStyle = 'rgba(0,0,0,0.25)';
    G.fillRect(b, b, W - 2 * b, b * 0.2); G.fillRect(b, b, b * 0.2, H - 2.6 * b);
    G.fillStyle = '#c9c0a8'; G.fillRect(0, H - b * 1.6, W, b * 0.3);
  }

  drawHud(G, W, H, u) {
    // nowy cel: pasek u góry ekranu
    if (this.goalShow) {
      const t = this.goalShow.t, a = Math.min(1, t / 15, (260 - t) / 30);
      G.globalAlpha = Math.max(0, a);
      const size = Math.round(Math.min(H * 0.045, 19 * u));
      G.font = `bold ${size}px sans-serif`;
      const txt = `Cel: ${this.goalShow.text}`;
      const w = Math.min(W - 160 * u, G.measureText(txt).width + 30 * u), h = size * 1.9;
      const x = 14 * u, y = 12 * u;
      drawWindow(G, x, y, w, h, u, 0.8);
      textOut(G, txt, x + 15 * u, y + h * 0.66, size, '#ffe8a3');
      G.globalAlpha = 1;
    }
    if (this.hearts) {
      const r = Math.round(Math.min(H * 0.03, 12 * u));
      for (let i = 0; i < this.hearts.max; i++) {
        const x = 24 * u + i * r * 2.6, y = (this.goalShow ? 64 : 22) * u + r;
        const full = i < this.hearts.n;
        G.fillStyle = '#1d1416';
        G.beginPath(); G.arc(x - r * 0.5, y - r * 0.2, r * 0.68, 0, 7); G.arc(x + r * 0.5, y - r * 0.2, r * 0.68, 0, 7); G.moveTo(x - r * 1.15, y); G.lineTo(x, y + r * 1.2); G.lineTo(x + r * 1.15, y); G.fill();
        G.fillStyle = full ? '#e83a4a' : '#4a3a40';
        G.beginPath(); G.arc(x - r * 0.5, y - r * 0.2, r * 0.5, 0, 7); G.arc(x + r * 0.5, y - r * 0.2, r * 0.5, 0, 7); G.moveTo(x - r * 0.95, y - 0.1 * r); G.lineTo(x, y + r * 0.95); G.lineTo(x + r * 0.95, y - 0.1 * r); G.fill();
        if (full) { G.fillStyle = '#ffb0b8'; G.fillRect(x - r * 0.7, y - r * 0.5, r * 0.3, r * 0.3); }
      }
    }
    if (this.hudExtra) this.hudExtra(G, W, H, u);
    if (this.hudText) {
      const size = Math.round(Math.min(H * 0.05, 21 * u));
      textOut(G, this.hudText, W / 2, 34 * u, size, this.hudColor || '#ff6b6b', 'center');
    }
  }

  drawToasts(G, W, H, u) {
    let y = H * 0.2;
    for (const t of this.toasts) {
      const a = Math.min(1, t.t / 10, (t.dur - t.t) / 20);
      G.globalAlpha = Math.max(0, a);
      const size = Math.round(Math.min(H * 0.048, 20 * u));
      G.font = `bold ${size}px sans-serif`;
      const w = G.measureText(t.text).width + 40 * u, h = size * 2;
      drawWindow(G, (W - w) / 2, y, w, h, u, 0.9);
      textOut(G, t.text, W / 2, y + h * 0.66, size, '#ffffff', 'center');
      G.globalAlpha = 1;
      y += h + 8 * u;
    }
  }

  drawTitle(G, W, H, u) {
    const T0 = this.title;
    const gr = G.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, 'rgba(10,8,30,0.55)'); gr.addColorStop(0.5, 'rgba(10,8,30,0.15)'); gr.addColorStop(1, 'rgba(10,8,30,0.7)');
    G.fillStyle = gr; G.fillRect(0, 0, W, H);
    this.art.drawLogo(G, W / 2, H * 0.3, Math.min(H * 0.17, W * 0.12), T0.t);
    const size = Math.round(Math.min(H * 0.055, 24 * u));
    textOut(G, 'Sprawa końcówki od konewki', W / 2, H * 0.3 + Math.min(H * 0.17, W * 0.12) * 0.75, size, '#ffe8a3', 'center');
    const ih = size * 1.9, w = 260 * u, x = (W - w) / 2, y0 = H * 0.56;
    drawWindow(G, x, y0 - 10 * u, w, ih * T0.items.length + 20 * u, u, 0.82);
    T0.rects = [];
    T0.items.forEach((it, i) => {
      const y = y0 + i * ih;
      T0.rects.push([x, y, w, ih]);
      if (i === T0.sel) { G.fillStyle = 'rgba(255,255,255,0.16)'; roundRect(G, x + 10 * u, y + 2 * u, w - 20 * u, ih - 4 * u, 4 * u); G.fill(); }
      textOut(G, it, W / 2, y + ih * 0.66, size, i === T0.sel ? '#ffffff' : '#c9d3f2', 'center');
    });
    textOut(G, this.unlocked(3) ? 'Rozdziały 1–3' : this.unlocked(2) ? 'Rozdziały 1–2' : 'Rozdział 1', W - 16 * u, H - 14 * u, Math.round(size * 0.7), '#9fb0dd', 'right', 'normal');
  }

  drawOver(G, W, H, u) {
    const O = this.over;
    const a = Math.min(1, O.t / 40);
    G.fillStyle = `rgba(40,0,0,${0.75 * a})`; G.fillRect(0, 0, W, H);
    const big = Math.round(Math.min(H * 0.16, W * 0.1));
    textOut(G, O.title || 'ZŁAPANY!', W / 2, H * 0.36, big, '#ff4d4d', 'center', 'bold', '#200000');
    const size = Math.round(Math.min(H * 0.05, 21 * u));
    if (O.reason) textOut(G, O.reason, W / 2, H * 0.36 + big * 0.55, size, '#ffd6d6', 'center', 'normal');
    if (O.t < 50) return;
    const ih = size * 1.9, w = 320 * u, x = (W - w) / 2, y0 = H * 0.58;
    drawWindow(G, x, y0 - 10 * u, w, ih * O.items.length + 20 * u, u, 0.85);
    O.rects = [];
    O.items.forEach((it, i) => {
      const y = y0 + i * ih;
      O.rects.push([x, y, w, ih]);
      if (i === O.sel) { G.fillStyle = 'rgba(255,255,255,0.16)'; roundRect(G, x + 10 * u, y + 2 * u, w - 20 * u, ih - 4 * u, 4 * u); G.fill(); }
      textOut(G, it, W / 2, y + ih * 0.66, size, i === O.sel ? '#ffffff' : '#e0c9c9', 'center');
    });
  }

  drawCredits(G, W, H, u) {
    const C = this.cred;
    G.fillStyle = '#05040a'; G.fillRect(0, 0, W, H);
    let y = H + 20 * u - C.y;
    for (const l of C.lines) {
      const size = Math.round((l.size || 1) * Math.min(H * 0.05, 22 * u));
      if (l.logo) { this.art.drawLogo(G, W / 2, y + size * 1.4, size * 2.2, C.t); y += size * 4.4; continue; }
      if (y > -50 && y < H + 50) textOut(G, l.text || '', W / 2, y, size, l.col || '#e6ecff', 'center', l.bold === false ? 'normal' : 'bold');
      y += size * (l.gap || 1.7);
    }
    C.end = C.end || (H + 20 * u + (y - (H + 20 * u - C.y)) + H * 0.2);
  }
}

export { T, DIRS };
