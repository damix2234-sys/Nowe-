// Świat gry: mapa kafelkowa (warstwy dolna i górna jako gotowe obrazy, siatka kolizji, regiony),
// postacie i obiekty (ruch po siatce, animacja chodu, dymki), kamera i rysowanie sceny.
import { DX, DY, DIR, clamp } from './util.js';
import { makeCanvas } from './pix.js';

export const T = 16; // rozmiar kafelka w pikselach świata

// ---------------------------------------------------------------------------------------------
// mapa
// ---------------------------------------------------------------------------------------------
export class GameMap {
  constructor(id, w, h) {
    this.id = id; this.w = w; this.h = h;
    this.solid = new Uint8Array(w * h);
    this.opaque = new Uint8Array(w * h); // zasłania widok (ściany, wysokie krzaki, płot)
    this.regions = {};
    this.special = new Map(); // kafelki przechodnie tylko dla wybranych (np. obluzowana deska dla Blazera)
    this.lower = makeCanvas(w * T, h * T);
    this.upper = makeCanvas(w * T, h * T);
    this.anims = []; // animowane fragmenty (woda): { x, y, w, h, draw(g, frame) }
    this.animCanvas = makeCanvas(w * T, h * T);
    this.name = '';
  }
  idx(x, y) { return y * this.w + x; }
  inside(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h; }
  block(x, y, w = 1, h = 1, opaque = true) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (this.inside(x + i, y + j)) { this.solid[this.idx(x + i, y + j)] = 1; if (opaque) this.opaque[this.idx(x + i, y + j)] = 1; }
  }
  free(x, y, w = 1, h = 1) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (this.inside(x + i, y + j)) { this.solid[this.idx(x + i, y + j)] = 0; this.opaque[this.idx(x + i, y + j)] = 0; }
  }
  region(name, x, y, w, h) {
    const s = this.regions[name] || (this.regions[name] = new Set());
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) s.add(this.idx(x + i, y + j));
  }
  inRegion(name, x, y) { const s = this.regions[name]; return !!s && s.has(this.idx(x, y)); }
  isSolid(x, y, actor = null) {
    if (!this.inside(x, y)) return true;
    const i = this.idx(x, y);
    const sp = this.special.get(i);
    if (sp && actor) return !sp(actor);
    return !!this.solid[i];
  }
}

// ---------------------------------------------------------------------------------------------
// postać / obiekt na mapie
// ---------------------------------------------------------------------------------------------
let NEXT_ID = 1;
export class Actor {
  constructor(o = {}) {
    this.uid = NEXT_ID++;
    this.id = o.id || `a${this.uid}`;
    this.x = o.x ?? 0; this.y = o.y ?? 0;
    this.rx = this.x * T; this.ry = this.y * T;
    this.dir = DIR[o.dir] ?? o.dir ?? DIR.down;
    this.sheet = o.sheet || null; // arkusz postaci: 3 klatki × 4 kierunki
    this.img = o.img || null; // obraz obiektu (brama, konewka…): { c, w, h, ox, oy }
    this.speed = o.speed ?? 3.6; // kafelki na sekundę
    this.through = !!o.through;
    this.solid = o.solid ?? true; // czy blokuje innych
    this.trigger = o.trigger || null; // 'action' | 'touch' | 'auto'
    this.run = o.run || null;
    this.update = o.update || null;
    this.cond = o.cond || null;
    this.visible = o.visible ?? true;
    this.walkAnim = o.walkAnim ?? true;
    this.stepAnim = !!o.stepAnim;
    this.shadow = o.shadow ?? !!o.sheet;
    this.moving = false; this.moveT = 0;
    this.pattern = 1; this.animT = 0;
    this.route = null;
    this.balloon = null;
    this.opacity = 1;
    this.jump = 0;
    this.bob = 0;
    this.priority = o.priority || 'same'; // 'below' = pod postaciami (np. kafelek drzwi), 'same' = na poziomie postaci
    this.data = o.data || {};
    this.isPlayer = !!o.isPlayer;
    this.label = null; // krótki napis nad głową (np. „STÓJ!”)
  }

  setPos(x, y) { this.x = x; this.y = y; this.rx = x * T; this.ry = y * T; this.moving = false; }

  /** Rozpoczęcie kroku (bez sprawdzania kolizji). */
  startMove(d) {
    this.dir = d;
    this.fromX = this.x; this.fromY = this.y;
    this.x += DX[d]; this.y += DY[d];
    this.moving = true; this.moveT = 0;
  }

  step(dt, speedMul = 1) {
    if (this.moving) {
      this.moveT += dt * this.speed * speedMul;
      if (this.moveT >= 1) {
        this.moving = false;
        this.rx = this.x * T; this.ry = this.y * T;
        this.carry = this.moveT - 1;
      } else {
        this.rx = (this.fromX + (this.x - this.fromX) * this.moveT) * T;
        this.ry = (this.fromY + (this.y - this.fromY) * this.moveT) * T;
      }
      this.animT += dt * this.speed * speedMul;
    } else if (this.stepAnim) this.animT += dt * 3;
    // chód: 1 → 0 → 1 → 2 (stopa lewa, stoi, stopa prawa)
    if (this.moving || this.stepAnim) {
      const seq = [1, 0, 1, 2];
      this.pattern = seq[Math.floor(this.animT * 2) % 4];
    } else if (this.walkAnim) {
      this.animT = Math.floor(this.animT * 2) % 2 ? this.animT : 0;
      this.pattern = 1;
    }
    if (this.balloon) { this.balloon.t += dt; if (this.balloon.t > this.balloon.dur) { const r = this.balloon.done; this.balloon = null; if (r) r(); } }
    if (this.label) { this.label.t += dt; if (this.label.t > this.label.dur) this.label = null; }
  }
}

// ---------------------------------------------------------------------------------------------
// scena mapy: kolizje postaci, kamera, rysowanie
// ---------------------------------------------------------------------------------------------
export class World {
  constructor(game) {
    this.game = game;
    this.map = null;
    this.actors = [];
    this.player = null;
    this.cam = { x: 0, y: 0 };
    this.frame = 0;
    this.time = 0;
    this.overlays = []; // dodatkowe rysowanie na podłożu (np. pole widzenia)
    this.overlaysTop = []; // rysowanie nad postaciami (kije w zamachu, paski zdrowia)
  }

  setMap(map, actors) {
    this.map = map;
    this.actors = actors;
    if (this.player && !actors.includes(this.player)) actors.push(this.player);
  }

  actorAt(x, y, except = null) {
    for (const a of this.actors) {
      if (a === except || !a.visible && !a.trigger) continue;
      if (a.x === x && a.y === y) return a;
      if (a.moving && a.fromX === x && a.fromY === y) return a;
    }
    return null;
  }

  /** Czy postać może wejść na kafelek (mapa + inne postacie blokujące). */
  canEnter(actor, x, y) {
    if (actor.through) return this.map.inside(x, y);
    if (this.map.isSolid(x, y, actor)) return false;
    for (const a of this.actors) {
      if (a === actor || a.through || !a.solid || a.priority === 'below') continue;
      if (!a.visible && !a.trigger) continue;
      if (a.x === x && a.y === y) return false;
      if (a.moving && a.fromX === x && a.fromY === y) return false;
    }
    return true;
  }

  tryMove(actor, d) {
    actor.dir = d;
    const nx = actor.x + DX[d], ny = actor.y + DY[d];
    if (!this.canEnter(actor, nx, ny)) return false;
    actor.startMove(d);
    return true;
  }

  updateCamera(viewW, viewH, snap = false) {
    const m = this.map, p = this.camTarget || this.player;
    if (!m || !p) return;
    let tx = p.rx + T / 2 - viewW / 2, ty = p.ry + T / 2 - viewH / 2 - 6;
    const mw = m.w * T, mh = m.h * T;
    tx = mw <= viewW ? (mw - viewW) / 2 : clamp(tx, 0, mw - viewW);
    ty = mh <= viewH ? (mh - viewH) / 2 : clamp(ty, 0, mh - viewH);
    if (snap) { this.cam.x = tx; this.cam.y = ty; return; }
    this.cam.x += (tx - this.cam.x) * 0.25;
    this.cam.y += (ty - this.cam.y) * 0.25;
    if (Math.abs(tx - this.cam.x) < 0.3) this.cam.x = tx;
    if (Math.abs(ty - this.cam.y) < 0.3) this.cam.y = ty;
  }

  /** Rysowanie sceny na płótnie świata (rozdzielczość pikseli gry). */
  render(g, viewW, viewH, shake = { x: 0, y: 0 }) {
    const m = this.map;
    if (!m) return;
    const cx = Math.round(this.cam.x + shake.x), cy = Math.round(this.cam.y + shake.y);
    g.fillStyle = '#000'; g.fillRect(0, 0, viewW, viewH);
    const sx = Math.max(0, cx), sy = Math.max(0, cy);
    const sw = Math.min(m.w * T - sx, viewW - Math.max(0, -cx)), sh = Math.min(m.h * T - sy, viewH - Math.max(0, -cy));
    if (sw > 0 && sh > 0) g.drawImage(m.lower.c, sx, sy, sw, sh, sx - cx, sy - cy, sw, sh);
    // animowane fragmenty mapy (woda)
    if (m.anims.length) {
      const fr = Math.floor(this.time * 3) % 4;
      for (const an of m.anims) {
        if (an.x * T > cx + viewW || an.y * T > cy + viewH || (an.x + an.w) * T < cx || (an.y + an.h) * T < cy) continue;
        an.draw(g, fr, an.x * T - cx, an.y * T - cy, this.time);
      }
    }
    for (const o of this.overlays) o(g, cx, cy, viewW, viewH);
    // cienie i postacie (sortowanie po wysokości na ekranie)
    const list = this.actors.filter((a) => a.visible && (a.sheet || a.img));
    list.sort((a, b) => (a.ry + (a.z || 0)) - (b.ry + (b.z || 0)) || a.uid - b.uid);
    const below = list.filter((a) => a.priority === 'below'), same = list.filter((a) => a.priority !== 'below');
    for (const a of below) this.drawActor(g, a, cx, cy);
    for (const a of same) if (a.shadow) {
      g.fillStyle = 'rgba(0,0,0,0.22)';
      const x = Math.round(a.rx - cx + T / 2), y = Math.round(a.ry - cy + T - 2);
      g.beginPath(); g.ellipse(x, y, a.data.shadowW || 7, 2.6, 0, 0, Math.PI * 2); g.fill();
    }
    for (const a of same) this.drawActor(g, a, cx, cy);
    if (sw > 0 && sh > 0) g.drawImage(m.upper.c, sx, sy, sw, sh, sx - cx, sy - cy, sw, sh);
    for (const o of this.overlaysTop || []) o(g, cx, cy, viewW, viewH);
    // dymki i napisy nad postaciami
    for (const a of list) {
      if (a.balloon) this.game.art.drawBalloon(g, a.balloon, Math.round(a.rx - cx + T / 2), Math.round(a.ry - cy - (a.sheet ? (a.sheet.dh || 32) - 14 : 4) - a.jump));
      if (a.label) this.game.art.drawLabel(g, a.label, Math.round(a.rx - cx + T / 2), Math.round(a.ry - cy - (a.sheet ? (a.sheet.dh || 32) - 12 : 6) - a.jump));
    }
  }

  drawActor(g, a, cx, cy) {
    const op = a.opacity;
    if (op <= 0) return;
    if (op < 1) g.globalAlpha = op;
    // trafienie: krótki czerwony błysk postaci
    if (a.hurt > 0) g.filter = 'brightness(1.6) sepia(1) saturate(6) hue-rotate(-40deg)';
    if (a.sheet && a.pose && a.sheet.poses && a.sheet.poses[a.pose]) {
      const P = a.sheet.poses[a.pose];
      if (P.k) {
        g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
        g.drawImage(P.c, Math.round(a.rx - cx + P.ox), Math.round(a.ry - cy + P.oy - a.jump), P.c.width / P.k, P.c.height / P.k);
        g.imageSmoothingEnabled = false;
      } else g.drawImage(P.c, Math.round(a.rx - cx + P.ox), Math.round(a.ry - cy + P.oy - a.jump));
    } else if (a.sheet) {
      const S = a.sheet, fw = S.fw, fh = S.fh, dw = S.dw || fw, dh = S.dh || fh;
      const col = a.pattern, row = a.dir;
      const x = Math.round(a.rx - cx + T / 2 - dw / 2), y = Math.round(a.ry - cy + T - dh - a.jump + (a.bob || 0));
      if (S.k) { g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; }
      g.drawImage(S.c, col * fw, row * fh, fw, fh, x, y, dw, dh);
      if (S.k) g.imageSmoothingEnabled = false;
    } else if (a.img) {
      const I = a.img;
      const fr = I.frames ? (Math.floor(this.time * (I.fps || 4)) % I.frames) : (a.imgFrame || 0);
      const x = Math.round(a.rx - cx + (I.ox || 0)), y = Math.round(a.ry - cy + (I.oy || 0) - a.jump);
      if (I.k) { g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(I.c, fr * I.w, 0, I.w, I.h, x, y, I.w / I.k, I.h / I.k); g.imageSmoothingEnabled = false; }
      else g.drawImage(I.c, fr * I.w, 0, I.w, I.h, x, y, I.w, I.h);
    }
    if (a.hurt > 0) g.filter = 'none';
    if (op < 1) g.globalAlpha = 1;
  }
}
