// Malowanie map: podłoże z przejściami (trawa, chwasty, ziemia, żwir, woda, asfalt, chodnik, podłogi)
// i obiekty (domy, płoty, drzewa, krzaki, ogród, rupiecie, ulica, meble). Dolna warstwa pod postaciami,
// górna nad nimi (korony drzew, szczyty płotów), siatka kolizji i zasłaniania widoku.
import { GameMap, T } from '../engine/world.js';
import { rect, px, ellipse, line, shade, mix, makeCanvas } from '../engine/pix.js';
import { hash2 } from '../engine/util.js';
import { hotdogImage } from './sprites.js';
import { ch2Object } from './monster.js';

export const C = {
  grass: '#5c9c3e', grassD: '#477f2f', grassDD: '#3a6a27', grassL: '#76b54f', grassLL: '#94cc66',
  weed: '#55883a', weedD: '#3f6a2b', weedL: '#7fae4a', weedY: '#d9c64a',
  dirt: '#b48a58', dirtD: '#946f40', dirtL: '#c9a271',
  gravel: '#d9d3c4', gravelD: '#bbb3a0', gravelL: '#ebe6da',
  water: '#3b7fbf', waterD: '#2c66a0', waterL: '#68aee6', waterLL: '#c6ebff',
  rock: '#8e8b84', rockD: '#6c6962', rockL: '#b3b0a8',
  road: '#4b4d56', roadD: '#3e4048', roadL: '#5c5e68', line: '#e9e6da',
  walk: '#c5c1b7', walkD: '#a6a297', walkL: '#d8d5cc', curb: '#bdbab2',
  wood: '#b27b47', woodD: '#8d5d32', woodL: '#c99360',
  deck: '#c69c66', deckD: '#a27a48',
  out: '#1d1416',
};

const H = (x, y, s) => hash2(x, y, s);

// ---------------------------------------------------------------------------------------------
// podłoże
// ---------------------------------------------------------------------------------------------
const GRASSY = new Set(['grass', 'weeds', 'moss', 'lawn']);

function paintGrass(g, X, Y, tx, ty, kind) {
  const base = kind === 'weeds' ? C.weed : kind === 'moss' ? '#6a9a44' : C.grass;
  // lekkie łaty jaśniejszej i ciemniejszej trawy (zmienność na dużą skalę)
  const n = H(Math.floor(tx / 3), Math.floor(ty / 3), 7);
  rect(g, X, Y, 16, 16, n < 0.33 ? shade(base, -0.04) : n > 0.7 ? shade(base, 0.04) : base);
  const cnt = kind === 'weeds' ? 22 : 12;
  for (let i = 0; i < cnt; i++) {
    const x = X + Math.floor(H(tx * 31 + i, ty * 17, 1) * 15), y = Y + 1 + Math.floor(H(tx * 13, ty * 29 + i, 2) * 15);
    const k = H(tx + i * 7, ty - i * 3, 3);
    if (kind === 'weeds') {
      // wysokie, zaniedbane źdźbła i mlecze
      const c = k < 0.5 ? C.weedD : C.weedL;
      rect(g, x, y - 2, 1, 3, c); if (k < 0.3) px(g, x + 1, y - 3, c);
      if (k > 0.94) { px(g, x, y - 3, C.weedY); px(g, x + 1, y - 3, C.weedY); px(g, x, y - 4, C.weedY); }
    } else if (k < 0.5) { px(g, x, y, C.grassD); px(g, x + 1, y - 1, C.grassD); px(g, x + 2, y, C.grassD); }
    else if (k < 0.85) { px(g, x, y, C.grassL); px(g, x, y - 1, C.grassL); }
    else if (k < 0.9 && kind === 'grass') { px(g, x, y, '#ffffff'); px(g, x, y + 1, '#f2e26b'); }
  }
}

/** Równo przycięty trawnik w pasy (ślady kosiarki). */
function paintLawn(g, X, Y, tx, ty) {
  const light = ((tx >> 1) % 2) === 0;
  const base = light ? '#6fb04a' : '#5f9e3e';
  rect(g, X, Y, 16, 16, base);
  for (let i = 0; i < 18; i++) {
    const x = X + Math.floor(H(tx * 29 + i, ty * 7, 301) * 16), y = Y + Math.floor(H(tx * 5, ty * 31 + i, 302) * 16);
    px(g, x, y, light ? '#80c05a' : '#548e36');
    if (i % 3 === 0) px(g, x, y - 1, light ? '#8fcc66' : '#4c8432');
  }
  if (H(tx, ty, 303) < 0.08) { const x = X + 4 + Math.floor(H(ty, tx, 304) * 8), y = Y + 4 + Math.floor(H(tx + 1, ty, 305) * 8); px(g, x, y, '#ffffff'); px(g, x + 1, y, '#ffffff'); px(g, x, y + 1, '#f2d13a'); }
}

/** Kostka brukowa (taras, ścieżki). */
function paintPaver(g, X, Y, tx, ty) {
  rect(g, X, Y, 16, 16, '#8f8a82');
  for (let r = 0; r < 4; r++) for (let c = -1; c < 3; c++) {
    const bx = X + c * 6 + (r % 2) * 3, by = Y + r * 4;
    const k = H(tx * 8 + c, ty * 4 + r, 311);
    const col = k < 0.33 ? '#c4bdb0' : k < 0.66 ? '#b8b1a3' : '#cfc8bb';
    const x0 = Math.max(X, bx), x1 = Math.min(X + 16, bx + 5);
    if (x1 > x0) { rect(g, x0, by, x1 - x0, 3, col); rect(g, x0, by, x1 - x0, 1, shade(col, 0.1)); }
  }
}

function paintDirt(g, X, Y, tx, ty) {
  rect(g, X, Y, 16, 16, C.dirt);
  for (let i = 0; i < 9; i++) {
    const x = X + Math.floor(H(tx * 7 + i, ty, 11) * 16), y = Y + Math.floor(H(tx, ty * 7 + i, 12) * 16);
    px(g, x, y, H(tx + i, ty, 13) < 0.5 ? C.dirtD : C.dirtL);
  }
  if (H(tx, ty, 14) < 0.3) { const x = X + 4 + Math.floor(H(tx, ty, 15) * 8), y = Y + 4 + Math.floor(H(ty, tx, 16) * 8); rect(g, x, y, 2, 1, C.rockL); px(g, x, y + 1, C.rockD); }
}

function paintGravel(g, X, Y, tx, ty) {
  rect(g, X, Y, 16, 16, C.gravel);
  // grabione fale (ogród zen)
  for (let row = 1; row < 16; row += 3) {
    for (let i = 0; i < 16; i++) {
      const wx = tx * 16 + i;
      const off = Math.round(Math.sin(wx / 4.2 + ty * 1.7) * 0.8);
      px(g, X + i, Y + row + off, C.gravelD);
    }
  }
  for (let i = 0; i < 6; i++) px(g, X + Math.floor(H(tx * 5 + i, ty, 21) * 16), Y + Math.floor(H(tx, ty * 5 + i, 22) * 16), C.gravelL);
}

function paintWaterBase(g, X, Y, tx, ty) {
  rect(g, X, Y, 16, 16, C.water);
  for (let i = 0; i < 4; i++) {
    const x = X + Math.floor(H(tx * 3 + i, ty, 31) * 12), y = Y + Math.floor(H(tx, ty * 3 + i, 32) * 15);
    rect(g, x, y, 3 + Math.floor(H(i, tx, 33) * 3), 1, C.waterD);
  }
}

function paintRoad(g, X, Y, tx, ty) {
  rect(g, X, Y, 16, 16, C.road);
  for (let i = 0; i < 14; i++) {
    const x = X + Math.floor(H(tx * 9 + i, ty, 41) * 16), y = Y + Math.floor(H(tx, ty * 9 + i, 42) * 16);
    px(g, x, y, H(i, tx + ty, 43) < 0.5 ? C.roadD : C.roadL);
  }
  if (H(tx, ty, 44) < 0.12) { const x = X + 2 + Math.floor(H(tx, ty, 45) * 10); line(g, x, Y + 3, x + 4, Y + 9, C.roadD); line(g, x + 4, Y + 9, x + 3, Y + 13, C.roadD); }
}

function paintWalk(g, X, Y, tx, ty) {
  rect(g, X, Y, 16, 16, C.walk);
  rect(g, X, Y, 16, 1, C.walkD); rect(g, X, Y, 1, 16, C.walkD);
  rect(g, X + 1, Y + 1, 15, 1, C.walkL); rect(g, X + 1, Y + 1, 1, 15, C.walkL);
  for (let i = 0; i < 6; i++) px(g, X + 2 + Math.floor(H(tx * 3 + i, ty, 51) * 13), Y + 2 + Math.floor(H(tx, ty * 3 + i, 52) * 13), H(i, ty, 53) < 0.5 ? C.walkD : C.walkL);
  if (H(tx, ty, 54) < 0.15) { const x = X + 4 + Math.floor(H(ty, tx, 55) * 8); line(g, x, Y + 3, x + 3, Y + 7, C.walkD); line(g, x + 3, Y + 7, x + 2, Y + 11, C.walkD); }
}

function paintFloor(g, X, Y, tx, ty) {
  // deski poziome po 4 px, przesunięte łączenia
  for (let r = 0; r < 4; r++) {
    const col = [C.wood, shade(C.wood, -0.05), shade(C.wood, 0.04), shade(C.wood, -0.02)][(r + ty * 4) % 4];
    rect(g, X, Y + r * 4, 16, 4, col);
    rect(g, X, Y + r * 4 + 3, 16, 1, C.woodD);
    const jx = ((ty * 4 + r) * 7 + tx * 16) % 16;
    if (H(tx, ty * 4 + r, 61) < 0.7) rect(g, X + jx, Y + r * 4, 1, 3, C.woodD);
    if (H(tx * 3, ty * 4 + r, 62) < 0.4) rect(g, X + ((jx + 5) % 14), Y + r * 4 + 1, 3, 1, C.woodL);
  }
}

function paintKitchen(g, X, Y, tx, ty) {
  for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) {
    rect(g, X + i * 8, Y + j * 8, 8, 8, (i + j + tx + ty) % 2 ? '#e7dcc2' : '#c48b5c');
    rect(g, X + i * 8, Y + j * 8, 8, 1, 'rgba(0,0,0,0.12)'); rect(g, X + i * 8, Y + j * 8, 1, 8, 'rgba(0,0,0,0.12)');
  }
  if (H(tx, ty, 71) < 0.25) rect(g, X + 3 + Math.floor(H(tx, ty, 72) * 8), Y + 4 + Math.floor(H(ty, tx, 73) * 8), 2, 1, '#8a6a3a');
}

function paintDeck(g, X, Y, tx, ty) {
  for (let r = 0; r < 4; r++) {
    rect(g, X + r * 4, Y, 4, 16, r % 2 ? C.deck : shade(C.deck, 0.05));
    rect(g, X + r * 4 + 3, Y, 1, 16, C.deckD);
  }
  void tx; void ty;
}

function paintStone(g, X, Y, tx, ty) {
  rect(g, X, Y, 16, 16, '#9c9890');
  rect(g, X + 1, Y + 1, 14, 14, H(tx, ty, 81) < 0.5 ? '#b5b1a8' : '#aca89f');
  rect(g, X + 1, Y + 14, 14, 1, '#8a867e'); rect(g, X + 14, Y + 1, 1, 14, '#8a867e');
  rect(g, X + 1, Y + 1, 13, 1, '#c8c4bb');
}

export const BASE = { lawn: paintLawn, paver: paintPaver, grass: paintGrass, weeds: paintGrass, moss: paintGrass, dirt: paintDirt, gravel: paintGravel, water: paintWaterBase, road: paintRoad, walk: paintWalk, floor: paintFloor, kitchen: paintKitchen, deck: paintDeck, stone: paintStone };

// ---------------------------------------------------------------------------------------------
// budowniczy mapy
// ---------------------------------------------------------------------------------------------
export class Painter {
  constructor(id, w, h, base = 'grass') {
    this.m = new GameMap(id, w, h);
    this.ter = Array.from({ length: h }, () => new Array(w).fill(base));
    this.objs = [];
    this.shadows = [];
    this.lo = this.m.lower.g; this.up = this.m.upper.g;
  }
  fill(type, x, y, w = 1, h = 1) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (this.m.inside(x + i, y + j)) this.ter[y + j][x + i] = type;
    if (type === 'water') this.m.block(x, y, w, h, false);
  }
  at(x, y) { return this.m.inside(x, y) ? this.ter[y][x] : null; }
  /** Obiekt: rysowanie po podłożu, w kolejności rzędów (z — dodatkowa kolejność w rzędzie). */
  obj(row, draw, z = 0) { this.objs.push({ row, z, draw, i: this.objs.length }); }
  /** Cień rzucany na ziemię (rysowany przed wszystkimi obiektami). */
  shadow(draw) { this.shadows.push(draw); }

  finish() {
    const m = this.m, g = this.lo;
    for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
      const t = this.ter[y][x];
      (BASE[t] || paintGrass)(g, x * T, y * T, x, y, t);
    }
    for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) this.edges(x, y);
    for (const d of this.shadows) d(g);
    this.objs.sort((a, b) => a.row - b.row || a.z - b.z || a.i - b.i);
    for (const o of this.objs) o.draw(this.lo, this.up);
    return m;
  }

  /** Przejścia między rodzajami podłoża (trawa nachodzi na ścieżkę, brzeg stawu, krawężnik). */
  edges(x, y) {
    const t = this.ter[y][x], g = this.lo, X = x * T, Y = y * T;
    const nb = (dx, dy) => this.at(x + dx, y + dy);
    if (t === 'dirt' || t === 'gravel' || t === 'stone' || t === 'paver') {
      const sides = [[0, -1], [1, 0], [0, 1], [-1, 0]];
      for (const [dx, dy] of sides) {
        const n = nb(dx, dy);
        if (!n || !GRASSY.has(n)) continue;
        const col = n === 'weeds' ? C.weed : n === 'lawn' ? '#66a644' : C.grass, colD = n === 'weeds' ? C.weedD : C.grassD;
        for (let i = 0; i < 16; i++) {
          const d = 1 + Math.floor(H(x * 16 + i, y * 16 + dx * 3 + dy * 5, 90) * 2.6);
          if (dy === -1) { rect(g, X + i, Y, 1, d, col); px(g, X + i, Y + d, colD); }
          if (dy === 1) { rect(g, X + i, Y + 16 - d, 1, d, col); px(g, X + i, Y + 15 - d, t === 'gravel' ? C.gravelD : C.dirtD); }
          if (dx === -1) { rect(g, X, Y + i, d, 1, col); px(g, X + d, Y + i, colD); }
          if (dx === 1) { rect(g, X + 16 - d, Y + i, d, 1, col); px(g, X + 15 - d, Y + i, colD); }
        }
      }
      // wewnętrzne narożniki
      for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
        const n = nb(dx, dy);
        if (n && GRASSY.has(n) && !GRASSY.has(nb(dx, 0) || '') && !GRASSY.has(nb(0, dy) || '')) {
          rect(g, X + (dx < 0 ? 0 : 13), Y + (dy < 0 ? 0 : 13), 3, 3, C.grass);
          px(g, X + (dx < 0 ? 3 : 12), Y + (dy < 0 ? 0 : 15), C.grassD);
        }
      }
    }
    if (t === 'water') {
      // kamienny brzeg stawu
      for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) {
        const n = nb(dx, dy);
        if (n === 'water') continue;
        for (let i = 0; i < 16; i += 4) {
          const jitter = Math.floor(H(x * 16 + i, y * 16 + dx + dy * 2, 95) * 2);
          const cx = dx === -1 ? X + 2 + jitter : dx === 1 ? X + 13 - jitter : X + i + 2;
          const cy = dy === -1 ? Y + 2 + jitter : dy === 1 ? Y + 13 - jitter : Y + i + 2;
          ellipse(g, cx + 0.5, cy + 0.5, 3, 2.6, C.rockD);
          ellipse(g, cx + 0.5, cy, 2.6, 2.2, H(i, x + y, 96) < 0.5 ? C.rock : C.rockL);
        }
        if (dy === -1) rect(g, X, Y + 5, 16, 1, C.waterD);
      }
    }
    if (t === 'road') {
      for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
        const n = nb(dx, dy);
        if (n !== 'walk' && !GRASSY.has(n || '')) continue;
        if (dy === -1) { rect(g, X, Y, 16, 2, C.curb); rect(g, X, Y + 2, 16, 1, C.roadD); }
        if (dy === 1) { rect(g, X, Y + 14, 16, 2, C.curb); rect(g, X, Y + 13, 16, 1, shade(C.road, 0.1)); }
        if (dx === -1) { rect(g, X, Y, 2, 16, C.curb); rect(g, X + 2, Y, 1, 16, C.roadD); }
        if (dx === 1) { rect(g, X + 14, Y, 2, 16, C.curb); rect(g, X + 13, Y, 1, 16, C.roadD); }
      }
    }
    if (t === 'walk') {
      for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
        const n = nb(dx, dy);
        if (!GRASSY.has(n || '')) continue;
        if (dy === -1) rect(g, X, Y, 16, 1, C.walkD);
        if (dy === 1) rect(g, X, Y + 15, 16, 1, '#8f8b81');
        if (dx === -1) rect(g, X, Y, 1, 16, C.walkD);
        if (dx === 1) rect(g, X + 15, Y, 1, 16, '#8f8b81');
      }
    }
  }

  // -------------------------------------------------------------------------------------------
  // woda (animacja połysku)
  // -------------------------------------------------------------------------------------------
  waterAnim() {
    const m = this.m;
    const tiles = [];
    for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) if (this.ter[y][x] === 'water') tiles.push([x, y]);
    if (!tiles.length) return;
    let x0 = Infinity, y0 = Infinity, x1 = -1, y1 = -1;
    for (const [x, y] of tiles) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    m.anims.push({
      x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1,
      draw: (g, fr, sx, sy, time) => {
        for (const [x, y] of tiles) {
          const X = sx + (x - x0) * T, Y = sy + (y - y0) * T;
          for (let i = 0; i < 3; i++) {
            const ph = H(x * 7 + i, y * 5, 97) * 6.28;
            const k = Math.sin(time * 2.2 + ph);
            if (k < 0.2) continue;
            const px0 = X + 3 + Math.floor(H(x + i, y, 98) * 9), py0 = Y + 4 + Math.floor(H(x, y + i, 99) * 8);
            g.fillStyle = k > 0.8 ? C.waterLL : C.waterL;
            g.fillRect(px0 + Math.round(Math.sin(time + ph) * 1.5), py0, k > 0.8 ? 3 : 2, 1);
          }
        }
      },
    });
  }

  // -------------------------------------------------------------------------------------------
  // domy
  // -------------------------------------------------------------------------------------------
  /** Dom: dach (roofH rzędów) i ściana frontowa (wallH rzędów); drzwi i okna w kolumnach (względnych). */
  house(x, y, w, roofH, wallH, o = {}) {
    const m = this.m;
    m.block(x, y, w, roofH + wallH);
    const st = o.style || 'blazer';
    const S = {
      blazer: { roof: '#a2472f', roofD: '#7a3220', roofL: '#c25e40', wall: '#d6c38d', wallD: '#b4a06c', wallL: '#e6d6a6', base: '#8f8a80', trim: '#7d6a4c', door: '#7a4a2a', siding: true },
      neighbor: { roof: '#4d6e8f', roofD: '#3a5571', roofL: '#6488ab', wall: '#ece6d6', wallD: '#cfc7b3', wallL: '#f7f3ea', base: '#9a958a', trim: '#8a8172', door: '#3f6a4a', siding: true },
      ryuki: { roof: '#4a4e58', roofD: '#363942', roofL: '#626877', wall: '#efe6d2', wallD: '#d8ccb2', wallL: '#fbf6ea', base: '#7c7a76', trim: '#ffffff', door: '#5b3d26', siding: false },
      shed: { roof: '#4b5a48', roofD: '#3a4638', roofL: '#5f705b', wall: '#5e8a5a', wallD: '#4a7046', wallL: '#74a06e', base: '#6a5a48', trim: '#e8e2d0', door: '#4a7046', siding: true },
    }[st];
    // cień rzucany przez dom (światło z lewej góry)
    this.shadow((g) => {
      const X = x * T, Y = (y + roofH + wallH) * T;
      g.fillStyle = 'rgba(20,30,10,0.22)';
      g.beginPath(); g.moveTo(X + 2, Y); g.lineTo(X + w * T + 2, Y); g.lineTo(X + w * T + 8, Y + 6); g.lineTo(X + 8, Y + 6); g.fill();
      g.fillRect(X + w * T, y * T + 6, 6, (roofH + wallH) * T - 6);
    });
    this.obj(y + roofH + wallH - 1, (g) => {
      const X = x * T, Y = y * T, W = w * T, RH = roofH * T, WH = wallH * T, WY = Y + RH;
      // ściana: tynk albo siding, cokół, narożniki
      rect(g, X, WY, W, WH, S.wall);
      if (S.siding) {
        for (let yy = WY + 2; yy < WY + WH - 4; yy += 4) { rect(g, X, yy, W, 1, S.wallD); rect(g, X, yy + 1, W, 1, S.wallL); }
      } else {
        for (let i = 0; i < W * WH / 9; i++) px(g, X + Math.floor(H(i, x, 201) * W), WY + Math.floor(H(y, i, 202) * WH), H(i, y, 203) < 0.5 ? S.wallD : S.wallL);
        rect(g, X, WY, 3, WH, S.wallL); // jasny narożnik
      }
      rect(g, X, WY, W, 2, shade(S.wall, -0.25)); // cień pod okapem
      rect(g, X, WY + 2, W, 1, shade(S.wall, -0.12));
      rect(g, X, WY + WH - 4, W, 4, S.base); rect(g, X, WY + WH - 4, W, 1, shade(S.base, 0.2)); rect(g, X, WY + WH - 1, W, 1, shade(S.base, -0.3));
      rect(g, X + W - 2, WY, 2, WH, S.wallD);
      if (st === 'blazer') {
        // zacieki, odpadający tynk, krzywa rynna
        for (let i = 0; i < 6; i++) { const sx = X + 4 + Math.floor(H(x + i, y, 101) * (W - 10)); rect(g, sx, WY + 3, 1, 6 + Math.floor(H(i, x, 102) * 10), shade(S.wall, -0.18)); }
        rect(g, X + W - 20, WY + 8, 6, 4, '#a89a7a'); px(g, X + W - 19, WY + 9, '#8f8064');
      }
      // rynny pionowe w narożnikach
      for (const gx of [X + 1, X + W - 3]) { rect(g, gx, WY, 2, WH - 2, '#9aa0a8'); rect(g, gx, WY, 1, WH - 2, '#c4cad0'); rect(g, gx - 1, WY + WH - 3, 4, 2, '#8a9098'); }
      // okna
      for (const wx of o.windows || []) this.window(g, X + wx * T, WY + 4, st, S);
      // drzwi z daszkiem, lampką i numerem
      if (o.door != null) {
        const dx = X + o.door * T;
        rect(g, dx + 1, WY + 3, 14, WH - 4, shade(S.wall, -0.3));
        rect(g, dx + 2, WY + 4, 12, WH - 5, S.trim);
        rect(g, dx + 3, WY + 5, 10, WH - 7, S.door);
        rect(g, dx + 3, WY + 5, 1, WH - 7, shade(S.door, 0.18));
        if (st === 'ryuki') { rect(g, dx + 5, WY + 7, 6, 8, '#9cc4da'); rect(g, dx + 5, WY + 7, 6, 2, '#c8e2ee'); rect(g, dx + 7, WY + 7, 1, 8, S.door); }
        else { rect(g, dx + 4, WY + 7, 8, 7, shade(S.door, 0.12)); rect(g, dx + 4, WY + 16, 8, 8, shade(S.door, 0.12)); rect(g, dx + 4, WY + 13, 8, 1, shade(S.door, -0.2)); }
        rect(g, dx + 11, WY + 17, 2, 1, '#e8c34a'); px(g, dx + 11, WY + 18, '#a8862a');
        if (st !== 'shed') {
          // daszek nad drzwiami
          rect(g, dx - 1, WY + 1, 18, 3, S.roofD); rect(g, dx - 1, WY + 1, 18, 1, S.roofL);
          // lampka i numer domu
          rect(g, dx + 16, WY + 8, 3, 4, '#2e2e33'); rect(g, dx + 16, WY + 9, 3, 2, '#ffe9a0');
          rect(g, dx - 4, WY + 8, 4, 3, '#2a4a7a'); px(g, dx - 3, WY + 9, '#ffffff'); px(g, dx - 2, WY + 9, '#ffffff');
        }
      }
      // dach: dwie połacie (tylna ciemniejsza), rzędy dachówek, kalenica, okap z rynną
      const ridge = Math.max(4, Math.floor(RH * 0.32));
      rect(g, X - 3, Y - 1, W + 6, RH + 1, S.roof);
      rect(g, X - 3, Y - 1, W + 6, ridge, S.roofD);
      for (let yy = 0; yy < ridge; yy += 3) rect(g, X - 3, Y - 1 + yy, W + 6, 1, shade(S.roofD, -0.15));
      for (let yy = ridge + 2, r = 0; yy < RH - 3; yy += 4, r++) {
        rect(g, X - 3, Y + yy + 3, W + 6, 1, S.roofD);
        for (let xx = X - 3 + (r % 2) * 4; xx < X + W + 3; xx += 8) { rect(g, xx, Y + yy, 1, 3, S.roofD); rect(g, xx + 1, Y + yy, 3, 1, S.roofL); }
      }
      // gradient światła na połaci (od góry jaśniej)
      g.fillStyle = 'rgba(255,255,255,0.08)'; g.fillRect(X - 3, Y + ridge, W + 6, Math.floor((RH - ridge) / 2));
      rect(g, X - 3, Y + ridge - 1, W + 6, 3, shade(S.roof, -0.35)); rect(g, X - 3, Y + ridge - 1, W + 6, 1, S.roofL);
      for (let xx = X - 3; xx < X + W + 3; xx += 4) px(g, xx, Y + ridge, shade(S.roofL, 0.15));
      rect(g, X - 3, Y + RH - 3, W + 6, 2, shade(S.roofD, -0.25));
      rect(g, X - 3, Y + RH - 1, W + 6, 1, '#9aa0a8'); // rynna
      rect(g, X - 4, Y - 1, 1, RH, shade(S.roofD, -0.4)); rect(g, X + W + 3, Y - 1, 1, RH, shade(S.roofD, -0.4));
      if (st === 'blazer') {
        rect(g, X + W - 26, Y + ridge + 6, 8, 5, S.roofD); rect(g, X + 12, Y + ridge + 10, 6, 3, '#6a6a6a'); // łata i brakujące dachówki
        line(g, X + 30, Y + ridge + 2, X + 40, Y + ridge + 12, '#5a6a3a'); // mech
      }
      if (st === 'ryuki') {
        // okno dachowe i antena satelitarna
        const fx = X + Math.floor(W * 0.3);
        rect(g, fx, Y + ridge + 3, 14, 9, '#2e3038'); rect(g, fx + 1, Y + ridge + 4, 12, 7, '#6f98b8'); rect(g, fx + 1, Y + ridge + 4, 12, 2, '#9cc0da'); rect(g, fx + 7, Y + ridge + 4, 1, 7, '#2e3038');
        ellipse(g, X + W - 22, Y + 5, 4, 4, '#dcdcdc'); ellipse(g, X + W - 22, Y + 5, 2.5, 2.5, '#b8b8b8'); rect(g, X + W - 22, Y + 8, 1, 4, '#888');
      }
      if (o.chimney != null) {
        const cx = X + o.chimney * T + 3;
        rect(g, cx, Y - 8, 10, 15, '#8e4a3a'); rect(g, cx - 1, Y - 9, 12, 3, '#6e3a2e'); rect(g, cx + 2, Y - 9, 6, 1, '#2a1a14');
        for (let yy = Y - 5; yy < Y + 7; yy += 3) { rect(g, cx, yy, 10, 1, '#6e3a2e'); px(g, cx + ((yy / 3) % 2 ? 4 : 7), yy + 1, '#6e3a2e'); }
        rect(g, cx, Y - 6, 2, 13, '#a85a48');
      }
    });
  }

  window(g, X, Y, st, S) {
    // rama, szyba z odbiciem nieba, parapet, firanki
    rect(g, X, Y - 1, 16, 15, shade(S.wall, -0.3));
    rect(g, X + 1, Y, 14, 13, st === 'blazer' ? '#e4dfcc' : '#fbfbf8');
    const gl = g.createLinearGradient(0, Y + 1, 0, Y + 12); gl.addColorStop(0, '#9fc8e4'); gl.addColorStop(1, '#4f7898');
    g.fillStyle = gl; g.fillRect(X + 2, Y + 1, 12, 11);
    line(g, X + 3, Y + 9, X + 8, Y + 2, 'rgba(255,255,255,0.55)'); line(g, X + 5, Y + 10, X + 10, Y + 3, 'rgba(255,255,255,0.3)');
    rect(g, X + 7, Y + 1, 2, 11, st === 'blazer' ? '#e4dfcc' : '#fbfbf8');
    rect(g, X - 1, Y + 13, 18, 2, '#d8d6cf'); rect(g, X - 1, Y + 15, 18, 1, 'rgba(0,0,0,0.25)');
    if (st === 'blazer') {
      // brudna firanka i taśma na pękniętej szybie
      rect(g, X + 2, Y + 1, 4, 11, '#d8cfae'); rect(g, X + 3, Y + 1, 1, 11, '#bfb491');
      line(g, X + 9, Y + 2, X + 13, Y + 9, '#e8e3c8'); line(g, X + 10, Y + 6, X + 13, Y + 5, '#e8e3c8');
    } else if (st === 'neighbor') {
      rect(g, X + 2, Y + 1, 3, 11, '#f4eee2'); rect(g, X + 11, Y + 1, 3, 11, '#f4eee2');
      rect(g, X - 1, Y + 15, 18, 3, '#8a5a32'); for (let i = 0; i < 6; i++) px(g, X + 1 + i * 3, Y + 15, ['#e8457c', '#f2d13a', '#ffffff'][i % 3]);
    } else if (st === 'ryuki') {
      // kaseta rolety i równiutko upięte zasłony
      rect(g, X, Y - 3, 16, 3, '#dedad2'); rect(g, X, Y - 1, 16, 1, '#b8b4ac');
      rect(g, X + 2, Y + 1, 2, 11, '#e9e2d0'); rect(g, X + 12, Y + 1, 2, 11, '#e9e2d0');
    }
  }

  // -------------------------------------------------------------------------------------------
  // płoty
  // -------------------------------------------------------------------------------------------
  /** Płot w linii poziomej (y stały) albo pionowej (x stały). kind: picket | tall | broken. skip: kafelki bez płotu. */
  fence(kind, x0, y0, x1, y1, skip = []) {
    const m = this.m;
    const horiz = y0 === y1;
    const tiles = [];
    if (horiz) for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) tiles.push([x, y0]);
    else for (let y = Math.min(y0, y1); y <= Math.max(y0, y1); y++) tiles.push([x0, y]);
    const keep = tiles.filter(([x, y]) => !skip.some(([a, b]) => a === x && b === y));
    for (const [x, y] of keep) m.block(x, y, 1, 1, kind === 'tall');
    const col = kind === 'tall' ? { b: '#5d4029', d: '#3f2b1b', l: '#7a5636', cap: '#2f2016' } : kind === 'broken' ? { b: '#9a8566', d: '#6e5c44', l: '#b7a27f', cap: '#5f4f3a' } : { b: '#e9e4d6', d: '#b9b2a0', l: '#ffffff', cap: '#a29b88' };
    for (const [x, y] of keep) {
      this.obj(y, (lo, up) => {
        const X = x * T, Y = y * T;
        if (horiz) {
          if (kind === 'tall') {
            // wysoki płot z desek: dół na warstwie dolnej, góra (rząd wyżej) nad postaciami
            for (const [g2, yy, hh] of [[lo, Y, 16], [up, Y - 12, 12]]) {
              rect(g2, X, yy, 16, hh, col.b);
              for (let i = 0; i < 16; i += 4) { rect(g2, X + i, yy, 1, hh, col.d); rect(g2, X + i + 1, yy, 1, hh, col.l); }
            }
            rect(up, X, Y - 13, 16, 2, col.cap); rect(lo, X, Y + 13, 16, 3, col.d);
            rect(lo, X, Y + 4, 16, 1, col.d);
          } else {
            rect(lo, X, Y + 6, 16, 2, col.d); rect(lo, X, Y + 11, 16, 2, col.d);
            for (let i = 1; i < 16; i += 4) {
              if (kind === 'broken' && H(x * 4 + i, y, 111) < 0.3) continue;
              const tilt = kind === 'broken' && H(x + i, y, 112) < 0.25 ? 1 : 0;
              rect(lo, X + i + tilt, Y + 2, 3, 13, col.b); rect(lo, X + i + tilt, Y + 2, 1, 13, col.l); rect(lo, X + i + 2 + tilt, Y + 3, 1, 12, col.d);
              px(lo, X + i + 1 + tilt, Y + 1, col.b);
            }
            rect(lo, X, Y + 15, 16, 1, 'rgba(0,0,0,0.2)');
          }
        } else {
          // linia pionowa: płot widziany z góry
          const w = kind === 'tall' ? 8 : 5, ox = X + Math.floor((16 - w) / 2);
          rect(lo, ox, Y, w, 16, col.b);
          for (let i = 0; i < 16; i += 4) rect(lo, ox, Y + i, w, 1, col.d);
          rect(lo, ox, Y, 1, 16, col.l); rect(lo, ox + w - 1, Y, 1, 16, col.d);
          if (kind === 'tall') { rect(up, ox, Y - 12, w, 12, col.b); rect(up, ox, Y - 12, w, 2, col.cap); for (let i = 0; i < 12; i += 4) rect(up, ox, Y - 12 + i, w, 1, col.d); }
        }
      }, 1);
    }
  }

  // -------------------------------------------------------------------------------------------
  // roślinność
  // -------------------------------------------------------------------------------------------
  tree(x, y, kind = 'oak') {
    const m = this.m;
    m.block(x, y, 1, 1);
    const P = kind === 'maple' ? { d: '#8a2a22', m: '#c2432f', l: '#e8704a', ll: '#f5a070', r: 15 } : kind === 'apple' ? { d: '#2f6426', m: '#46883a', l: '#62a84c', ll: '#86c466', r: 15, fruit: '#d8322a' } : kind === 'pine' ? { d: '#234a2c', m: '#2f6238', l: '#46804b', ll: '#5f9a5f', r: 18 } : { d: '#2f5f26', m: '#3f7d30', l: '#58a03f', ll: '#7cc05a', r: 22 };
    this.obj(y, (lo, up) => {
      const cx = x * T + 8, base = y * T + 14;
      // cień korony na ziemi
      lo.fillStyle = 'rgba(0,0,0,0.22)'; lo.beginPath(); lo.ellipse(cx + 2, base, P.r * 0.8, P.r * 0.35, 0, 0, 7); lo.fill();
      // pień
      rect(lo, cx - 3, base - 14, 6, 15, '#6b4426'); rect(lo, cx - 3, base - 14, 2, 15, '#835532'); rect(lo, cx + 2, base - 14, 1, 15, '#4f311b');
      rect(lo, cx - 5, base - 1, 3, 2, '#6b4426'); rect(lo, cx + 3, base - 1, 3, 2, '#6b4426');
      // korona na warstwie górnej (postacie przechodzą „pod drzewem”)
      const cy = base - 14 - P.r * 0.7;
      if (kind === 'pine') {
        // świerk: stożek z warstw gałęzi
        const top = base - 46;
        for (let yy = 0; yy < 40; yy++) {
          const Y = top + yy, tier = yy % 10;
          const half = Math.round(2 + yy * 0.32 + tier * 0.55);
          rect(up, cx - half - 1, Y, half * 2 + 3, 1, C.out);
          rect(up, cx - half, Y, half * 2 + 1, 1, P.m);
          rect(up, cx - half, Y, Math.max(1, Math.round(half * 0.7)), 1, P.l);
          if (tier > 7) rect(up, cx - half, Y, half * 2 + 1, 1, P.d);
          if (tier === 3) px(up, cx - half + 1, Y, P.ll);
        }
        return;
      }
      ellipse(up, cx, cy + 1, P.r + 1, P.r * 0.85 + 1, C.out);
      ellipse(up, cx, cy, P.r, P.r * 0.85, P.d);
      for (let i = 0; i < 14; i++) {
        const a = H(x * 13 + i, y, 121) * 6.28, d = H(x, y * 13 + i, 122) * P.r * 0.6;
        const bx = cx + Math.cos(a) * d, by = cy + Math.sin(a) * d * 0.8;
        ellipse(up, bx, by, P.r * 0.38, P.r * 0.32, P.m);
        ellipse(up, bx - 1.5, by - 1.5, P.r * 0.22, P.r * 0.18, P.l);
      }
      for (let i = 0; i < 10; i++) px(up, cx - P.r * 0.5 + H(i, x, 123) * P.r, cy - P.r * 0.6 + H(y, i, 124) * P.r * 0.6, P.ll);
      if (P.fruit) for (let i = 0; i < 9; i++) { const fx = cx - P.r * 0.7 + H(i, x + 5, 125) * P.r * 1.4, fy = cy - P.r * 0.5 + H(y + 5, i, 126) * P.r * 1.1; rect(up, Math.round(fx), Math.round(fy), 2, 2, P.fruit); px(up, Math.round(fx), Math.round(fy), '#ff8a7a'); }
    });
  }

  bush(x, y, o = {}) {
    this.m.block(x, y, 1, 1, o.opaque ?? true);
    const P = o.flowers ? { m: '#3f7d30', l: '#58a03f', f: o.flowers } : { m: '#3d7a2e', l: '#5a9c40', f: null };
    this.obj(y, (lo) => {
      const cx = x * T + 8, cy = y * T + 9;
      lo.fillStyle = 'rgba(0,0,0,0.2)'; lo.beginPath(); lo.ellipse(cx + 1, y * T + 14, 8, 3, 0, 0, 7); lo.fill();
      ellipse(lo, cx, cy + 1, 8.5, 7.2, C.out);
      ellipse(lo, cx, cy, 7.5, 6.5, '#2c5c22');
      ellipse(lo, cx - 2, cy - 1, 4.8, 4, P.m); ellipse(lo, cx + 3, cy, 4.2, 3.6, P.m);
      ellipse(lo, cx - 2.5, cy - 2.5, 2.6, 2, P.l); ellipse(lo, cx + 3, cy - 1.5, 2, 1.6, P.l);
      if (P.f) for (let i = 0; i < 6; i++) px(lo, cx - 5 + H(x + i, y, 131) * 10, cy - 4 + H(y + i, x, 132) * 8, P.f);
    });
  }

  flowers(x, y, w, h, cols = ['#e8457c', '#f2d13a', '#ffffff', '#8f6ae8']) {
    this.m.block(x, y, w, h, false);
    this.obj(y + h - 1, (lo) => {
      const X = x * T, Y = y * T;
      rect(lo, X, Y, w * T, h * T, '#7a5532');
      rect(lo, X, Y, w * T, 2, '#5a3d22'); rect(lo, X, Y + h * T - 2, w * T, 2, '#9a7046');
      for (let j = 0; j < h * 4; j++) for (let i = 0; i < w * 4; i++) {
        const fx = X + i * 4 + 1 + Math.floor(H(i, j, 141) * 2), fy = Y + j * 4 + 2;
        rect(lo, fx, fy + 1, 1, 2, '#3f7d30');
        px(lo, fx, fy, cols[Math.floor(H(i + x, j + y, 142) * cols.length)]);
        px(lo, fx + 1, fy + 1, '#4f9a3a');
      }
    });
  }

  // -------------------------------------------------------------------------------------------
  // ogród Ryukiego (zwyczajny, wypielęgnowany)
  // -------------------------------------------------------------------------------------------
  /** Lampka ogrodowa (solarna) na słupku. */
  gardenLamp(x, y) {
    this.m.block(x, y, 1, 1, false);
    this.obj(y, (lo, up) => {
      const X = x * T, Y = y * T;
      lo.fillStyle = 'rgba(0,0,0,0.2)'; lo.beginPath(); lo.ellipse(X + 9, Y + 14, 5, 2, 0, 0, 7); lo.fill();
      rect(lo, X + 7, Y + 2, 2, 13, '#2e3036'); rect(lo, X + 7, Y + 2, 1, 13, '#4a4e58');
      rect(up, X + 5, Y - 4, 6, 6, '#2e3036'); rect(up, X + 6, Y - 3, 4, 4, '#f6eec0'); rect(up, X + 6, Y - 3, 1, 4, '#ffffff');
      rect(up, X + 4, Y - 6, 8, 2, '#3a3d45'); rect(up, X + 5, Y - 7, 6, 1, '#6a8aa8');
    });
  }

  /** Tuja: wysoki, gęsty, stożkowy krzew (zasłania widok). */
  thuja(x, y) {
    this.m.block(x, y, 1, 1, true);
    this.obj(y, (lo, up) => {
      const cx = x * T + 8, base = y * T + 15;
      lo.fillStyle = 'rgba(0,0,0,0.25)'; lo.beginPath(); lo.ellipse(cx + 3, base - 1, 8, 3, 0, 0, 7); lo.fill();
      rect(lo, cx - 1, base - 3, 3, 3, '#5a3a22');
      const draw = (g, clipTop, clipBot) => {
        for (let yy = 0; yy < 30; yy++) {
          const Y = base - 3 - yy; if (Y < clipTop || Y >= clipBot) continue;
          const half = Math.max(1, Math.round(7 * (1 - yy / 31) + (yy % 4 === 0 ? 0.6 : 0)));
          rect(g, cx - half - 1, Y, half * 2 + 3, 1, C.out);
          rect(g, cx - half, Y, half * 2 + 1, 1, '#2f6a30');
          rect(g, cx - half, Y, Math.max(1, half - 1), 1, '#3f8a3c');
          if (yy % 3 === 1) px(g, cx - half + 1, Y, '#5aa84e');
          rect(g, cx + half - 1, Y, 2, 1, '#245624');
        }
      };
      draw(lo, y * T, base + 1); draw(up, base - 40, y * T);
      px(up, cx, base - 34, C.out);
    });
  }

  /** Podwyższona grządka z warzywami: 'tomato' (wielkie pomidory) albo 'cabbage'. */
  raisedBed(x, y, w, kind = 'tomato') {
    this.m.block(x, y, w, 1, false);
    this.obj(y, (lo, up) => {
      const X = x * T, Y = y * T, W = w * T;
      lo.fillStyle = 'rgba(0,0,0,0.2)'; lo.fillRect(X + 2, Y + 13, W, 3);
      rect(lo, X, Y + 4, W, 11, C.out); rect(lo, X + 1, Y + 5, W - 2, 9, '#8a5a32'); rect(lo, X + 1, Y + 5, W - 2, 1, '#a8743f');
      for (let i = 4; i < W; i += 8) rect(lo, X + i, Y + 6, 1, 8, '#6b4426');
      rect(lo, X + 2, Y + 4, W - 4, 3, '#4a3020');
      if (kind === 'cabbage') {
        for (let i = 0; i < w * 2; i++) { const cx = X + 4 + i * 8, cy = Y + 5; ellipse(lo, cx, cy, 3.6, 3, C.out); ellipse(lo, cx, cy, 3, 2.5, '#8cc46a'); ellipse(lo, cx - 1, cy - 1, 1.6, 1.2, '#b8e090'); }
      } else {
        for (let i = 0; i < w * 2; i++) {
          const cx = X + 4 + i * 8;
          rect(lo, cx, Y - 8, 1, 13, '#c8a870'); // tyczka
          for (let k = 0; k < 4; k++) ellipse(lo, cx + (k % 2 ? 2 : -2), Y - 6 + k * 3, 2.6, 1.6, k % 2 ? '#3f8a3c' : '#4f9a42');
          for (const [ox, oy] of [[-2, -2], [2, 1], [-1, 3]]) { ellipse(lo, cx + ox, Y + oy, 1.8, 1.8, C.out); ellipse(lo, cx + ox, Y + oy, 1.3, 1.3, '#e0402a'); px(lo, cx + ox - 1, Y + oy - 1, '#ff9a8a'); }
        }
      }
      void up;
    });
  }

  /** Szklarnia 2×2 (szkło przejrzyste: nie zasłania widoku). */
  greenhouse(x, y) {
    this.m.block(x, y, 2, 2, false);
    this.obj(y + 1, (lo, up) => {
      const X = x * T, Y = y * T;
      lo.fillStyle = 'rgba(0,0,0,0.18)'; lo.fillRect(X + 3, Y + 29, 32, 4);
      rect(lo, X, Y + 6, 32, 26, '#e8eef0');
      rect(lo, X + 1, Y + 7, 30, 24, 'rgba(160,210,220,0.55)');
      for (let i = 0; i < 4; i++) { ellipse(lo, X + 5 + i * 7, Y + 24, 3, 3, '#3f8a3c'); px(lo, X + 5 + i * 7, Y + 23, '#e0402a'); }
      for (let i = 0; i <= 32; i += 8) rect(lo, X + Math.min(i, 31), Y + 6, 1, 26, '#f6f8f8');
      rect(lo, X, Y + 18, 32, 1, '#f6f8f8');
      line(lo, X + 3, Y + 16, X + 9, Y + 9, 'rgba(255,255,255,0.7)');
      rect(up, X - 1, Y - 2, 34, 9, '#d8e4e8'); rect(up, X, Y - 1, 32, 7, 'rgba(170,215,225,0.85)');
      for (let i = 0; i <= 32; i += 8) rect(up, X + Math.min(i, 31), Y - 1, 1, 7, '#f6f8f8');
      rect(up, X - 1, Y + 2, 34, 1, '#f6f8f8');
    });
  }

  /** Grill węglowy na tarasie. */
  grill(x, y) {
    this.m.block(x, y, 1, 1, false);
    this.obj(y, (lo) => {
      const X = x * T, Y = y * T;
      lo.fillStyle = 'rgba(0,0,0,0.2)'; lo.beginPath(); lo.ellipse(X + 9, Y + 14, 6, 2, 0, 0, 7); lo.fill();
      line(lo, X + 4, Y + 14, X + 6, Y + 7, '#2e2e33'); line(lo, X + 12, Y + 14, X + 10, Y + 7, '#2e2e33'); line(lo, X + 8, Y + 14, X + 8, Y + 7, '#2e2e33');
      ellipse(lo, X + 8, Y + 4, 6, 4.4, C.out); ellipse(lo, X + 8, Y + 4, 5, 3.6, '#2a2a30'); ellipse(lo, X + 6, Y + 3, 2, 1.2, '#5a5a66');
      rect(lo, X + 7, Y - 1, 2, 1, '#9a9aa0');
    });
  }

  /** Stolik ogrodowy z krzesłami i parasolem (2 kafelki). */
  gardenTable(x, y) {
    this.m.block(x, y, 2, 1, false);
    this.obj(y, (lo, up) => {
      const X = x * T, Y = y * T;
      lo.fillStyle = 'rgba(0,0,0,0.18)'; lo.beginPath(); lo.ellipse(X + 18, Y + 14, 15, 3, 0, 0, 7); lo.fill();
      for (const cx of [X + 4, X + 28]) { rect(lo, cx - 3, Y + 2, 7, 12, C.out); rect(lo, cx - 2, Y + 3, 5, 5, '#f0eee6'); rect(lo, cx - 2, Y + 8, 5, 5, '#d8d4c8'); }
      ellipse(lo, X + 16, Y + 8, 9, 5, C.out); ellipse(lo, X + 16, Y + 8, 8, 4.2, '#f4f2ec'); ellipse(lo, X + 14, Y + 7, 3, 1.6, '#ffffff');
      rect(lo, X + 15, Y + 9, 2, 6, '#b8b4ac');
      rect(lo, X + 19, Y + 5, 3, 3, '#e05a2a'); // dzbanek z kompotem
      rect(up, X + 15, Y - 14, 2, 14, '#e8e4dc');
      for (let i = 0; i < 8; i++) { ellipse(up, X + 16, Y - 16, 14 - i * 0.3, 5, i % 2 ? '#2f6aa8' : '#3a7ec0'); }
      for (let a = 0; a < 8; a++) { const ex = X + 16 + Math.cos(a * 0.785) * 13, ey = Y - 16 + Math.sin(a * 0.785) * 4.6; line(up, X + 16, Y - 16, Math.round(ex), Math.round(ey), a % 2 ? '#f4f2ec' : '#2a5a90'); }
      ellipse(up, X + 16, Y - 17, 2, 1, '#f4f2ec');
    });
  }

  /** Poidełko dla ptaków. */
  birdbath(x, y) {
    this.m.block(x, y, 1, 1, false);
    this.obj(y, (lo) => {
      const X = x * T, Y = y * T;
      lo.fillStyle = 'rgba(0,0,0,0.2)'; lo.beginPath(); lo.ellipse(X + 9, Y + 14, 6, 2, 0, 0, 7); lo.fill();
      rect(lo, X + 6, Y + 6, 4, 9, C.out); rect(lo, X + 7, Y + 6, 2, 8, '#c8c2b6'); rect(lo, X + 4, Y + 13, 8, 2, '#b0aa9e');
      ellipse(lo, X + 8, Y + 4, 7, 3.4, C.out); ellipse(lo, X + 8, Y + 4, 6, 2.6, '#d8d2c6'); ellipse(lo, X + 8, Y + 4, 4.4, 1.6, '#6aa6d6'); px(lo, X + 6, Y + 3, '#ffffff');
    });
  }

  stoneDeco(x, y, big = false) {
    this.m.block(x, y, 1, 1, false);
    this.obj(y, (lo) => {
      const X = x * T + 8, Y = y * T + 10;
      lo.fillStyle = 'rgba(0,0,0,0.2)'; lo.beginPath(); lo.ellipse(X + 2, Y + 3, big ? 7 : 5, 2.4, 0, 0, 7); lo.fill();
      ellipse(lo, X, Y + 1, big ? 7.5 : 5.5, big ? 5 : 3.8, C.out);
      ellipse(lo, X, Y, big ? 7 : 5, big ? 4.5 : 3.4, C.rock);
      ellipse(lo, X - 1.5, Y - 1.5, big ? 3.5 : 2.5, big ? 2 : 1.4, C.rockL);
      px(lo, X + 2, Y + 1, C.rockD); px(lo, X - 2, Y + 2, '#6a8a4a');
    });
  }

  /** Kamienne płyty na trawie (przechodnie). */
  stepStone(x, y) {
    this.obj(y, (lo) => {
      const X = x * T + 8 + Math.round((H(x, y, 151) - 0.5) * 3), Y = y * T + 8 + Math.round((H(y, x, 152) - 0.5) * 3);
      ellipse(lo, X, Y + 1, 6, 4.6, '#7d7a73');
      ellipse(lo, X, Y, 5.6, 4.2, '#a8a59d');
      ellipse(lo, X - 1, Y - 1, 3, 2, '#bebbb3');
    }, -1);
  }

  // -------------------------------------------------------------------------------------------
  // podwórko Blazera: rupiecie
  // -------------------------------------------------------------------------------------------
  junk(kind, x, y) {
    const opaque = kind === 'couch' || kind === 'washer';
    this.m.block(x, y, kind === 'couch' ? 2 : 1, 1, opaque);
    this.obj(y, (lo, up) => {
      const X = x * T, Y = y * T;
      lo.fillStyle = 'rgba(0,0,0,0.2)'; lo.beginPath(); lo.ellipse(X + (kind === 'couch' ? 16 : 8), Y + 14, kind === 'couch' ? 15 : 7, 2.6, 0, 0, 7); lo.fill();
      if (kind === 'washer') {
        rect(lo, X + 1, Y - 3, 14, 17, C.out); rect(lo, X + 2, Y - 2, 12, 15, '#e9e9e3'); rect(lo, X + 2, Y - 2, 12, 3, '#c9c9c2');
        ellipse(lo, X + 8, Y + 6, 4.5, 4.5, '#8a8f96'); ellipse(lo, X + 8, Y + 6, 3.4, 3.4, '#5b6a7a'); px(lo, X + 6, Y + 4, '#c6d6e6');
        rect(lo, X + 3, Y + 10, 4, 2, '#b07a3a'); rect(lo, X + 11, Y - 1, 2, 1, '#d23b3b');
      } else if (kind === 'tires') {
        for (let i = 0; i < 3; i++) { const yy = Y + 10 - i * 4; ellipse(lo, X + 8, yy, 7, 3.2, C.out); ellipse(lo, X + 8, yy, 6, 2.6, '#2b2b2e'); ellipse(lo, X + 8, yy, 2.5, 1, '#5c5c60'); }
      } else if (kind === 'couch') {
        rect(lo, X, Y - 4, 32, 18, C.out); rect(lo, X + 1, Y - 3, 30, 16, '#7a5a3f');
        rect(lo, X + 1, Y - 3, 30, 6, '#8f6c4c'); rect(lo, X + 1, Y + 3, 4, 10, '#6a4c33'); rect(lo, X + 27, Y + 3, 4, 10, '#6a4c33');
        rect(lo, X + 6, Y + 4, 10, 8, '#9a7656'); rect(lo, X + 16, Y + 4, 10, 8, '#9a7656');
        rect(lo, X + 19, Y + 6, 4, 3, '#e8d9b0'); line(lo, X + 8, Y - 1, X + 12, Y + 2, '#5a3d28');
      } else if (kind === 'crates') {
        for (const [ox, oy, c] of [[1, 3, '#d6a72a'], [1, -4, '#c23b3b']]) {
          rect(lo, X + ox, Y + oy, 14, 9, C.out); rect(lo, X + ox + 1, Y + oy + 1, 12, 7, c);
          for (let i = 0; i < 3; i++) rect(lo, X + ox + 2 + i * 4, Y + oy + 2, 2, 2, '#4a3a1a');
        }
      } else if (kind === 'gnome') {
        // krasnal ogrodowy bez nosa
        ellipse(lo, X + 8, Y + 11, 4.5, 3.5, C.out); ellipse(lo, X + 8, Y + 11, 3.6, 2.8, '#3b6fd1');
        ellipse(lo, X + 8, Y + 6, 3.6, 3.2, C.out); ellipse(lo, X + 8, Y + 6, 2.8, 2.5, '#f2c8a2');
        rect(lo, X + 6, Y + 7, 4, 3, '#f4f4f0');
        for (let i = 0; i < 5; i++) rect(lo, X + 8 - (4 - i) / 2, Y + 1 + i - 3, 5 - i, 1, '#d23b3b');
        px(lo, X + 7, Y + 5, '#1d1416'); px(lo, X + 9, Y + 5, '#1d1416');
      } else if (kind === 'bins') {
        for (const [ox, c, cl] of [[0, '#3f7a4a', '#2f5f39'], [8, '#5a5f6a', '#454a53']]) {
          rect(lo, X + ox, Y - 2, 8, 16, C.out); rect(lo, X + ox + 1, Y - 1, 6, 14, c); rect(lo, X + ox, Y - 3, 8, 3, cl);
          rect(lo, X + ox + 2, Y + 2, 1, 9, cl);
        }
      } else if (kind === 'bike') {
        ellipse(lo, X + 3, Y + 10, 3.5, 3.5, C.out); ellipse(lo, X + 3, Y + 10, 2.5, 2.5, '#5c9c3e');
        ellipse(lo, X + 13, Y + 10, 3.5, 3.5, C.out); ellipse(lo, X + 13, Y + 10, 2.5, 2.5, '#5c9c3e');
        line(lo, X + 3, Y + 10, X + 8, Y + 5, '#a83232'); line(lo, X + 8, Y + 5, X + 13, Y + 10, '#a83232'); line(lo, X + 8, Y + 5, X + 6, Y + 10, '#a83232');
        rect(lo, X + 6, Y + 3, 4, 1, '#2b2b2e'); rect(lo, X + 12, Y + 3, 3, 1, '#9a9a9a');
      } else if (kind === 'mailbox') {
        rect(lo, X + 7, Y + 6, 2, 9, '#5a4a3a');
        rect(lo, X + 3, Y - 1, 10, 8, C.out); rect(lo, X + 4, Y, 8, 6, '#c23b3b'); rect(lo, X + 4, Y, 8, 2, '#e05a5a');
        rect(lo, X + 5, Y + 3, 6, 2, '#f4f0e0'); px(lo, X + 12, Y + 2, '#f2d13a');
      } else if (kind === 'hose') {
        ellipse(lo, X + 8, Y + 9, 6, 5, C.out); ellipse(lo, X + 8, Y + 9, 5, 4, '#3f8a3f'); ellipse(lo, X + 8, Y + 9, 2.5, 2, '#2c6a2c');
        rect(lo, X + 3, Y + 12, 10, 3, '#7a5a3a');
      } else if (kind === 'rake') {
        line(lo, X + 3, Y + 14, X + 12, Y - 4, '#a8743f'); rect(lo, X + 9, Y - 6, 7, 2, '#7a7a80');
        for (let i = 0; i < 4; i++) rect(lo, X + 9 + i * 2, Y - 4, 1, 2, '#7a7a80');
      }
      void up;
    });
  }

  // -------------------------------------------------------------------------------------------
  // ulica
  // -------------------------------------------------------------------------------------------
  laneDashes(y, x0, x1) {
    this.obj(y, (lo) => { for (let x = x0 * T; x < (x1 + 1) * T; x += 16) rect(lo, x + 2, y * T + 7, 9, 2, C.line); }, -2);
  }
  crosswalk(x, y, w, h) {
    this.obj(y, (lo) => { for (let i = 0; i < w * T; i += 6) rect(lo, x * T + i + 1, y * T + 1, 4, h * T - 2, '#e6e3d8'); }, -2);
  }
  car(x, y, color = '#c23b3b') {
    this.m.block(x, y, 2, 1);
    this.obj(y, (lo, up) => {
      const X = x * T, Y = y * T;
      const D = shade(color, -0.3), L = shade(color, 0.25);
      lo.fillStyle = 'rgba(0,0,0,0.3)'; lo.beginPath(); lo.ellipse(X + 16, Y + 14, 16, 4, 0, 0, 7); lo.fill();
      rect(lo, X, Y - 2, 32, 16, C.out);
      rect(lo, X + 1, Y - 1, 30, 14, color); rect(lo, X + 1, Y + 9, 30, 4, D); rect(lo, X + 1, Y - 1, 30, 2, L);
      rect(lo, X + 8, Y - 1, 16, 7, '#3c5a76'); rect(lo, X + 9, Y, 6, 5, '#6a8aa8'); rect(lo, X + 16, Y, 7, 5, '#5a7a98');
      rect(lo, X + 1, Y + 3, 3, 3, '#f4e4a0'); rect(lo, X + 28, Y + 3, 3, 3, '#e05a5a');
      for (const wx of [4, 22]) { rect(lo, X + wx, Y + 12, 6, 3, '#1a1a1e'); rect(lo, X + wx + 2, Y + 13, 2, 1, '#6a6a70'); }
      void up;
    });
  }
  lamp(x, y) {
    this.m.block(x, y, 1, 1, false);
    this.obj(y, (lo, up) => {
      const X = x * T, Y = y * T;
      lo.fillStyle = 'rgba(0,0,0,0.2)'; lo.beginPath(); lo.ellipse(X + 8, Y + 14, 5, 2, 0, 0, 7); lo.fill();
      rect(lo, X + 6, Y + 10, 4, 5, '#3a3d45'); rect(lo, X + 7, Y, 2, 12, '#4a4e58');
      rect(up, X + 7, Y - 20, 2, 21, '#4a4e58'); rect(up, X + 7, Y - 22, 8, 2, '#4a4e58'); rect(up, X + 11, Y - 20, 5, 3, '#f4e7b0'); rect(up, X + 11, Y - 21, 5, 1, '#3a3d45');
    });
  }
  hydrant(x, y) {
    this.m.block(x, y, 1, 1, false);
    this.obj(y, (lo) => {
      const X = x * T, Y = y * T;
      lo.fillStyle = 'rgba(0,0,0,0.22)'; lo.beginPath(); lo.ellipse(X + 9, Y + 14, 5, 2, 0, 0, 7); lo.fill();
      rect(lo, X + 5, Y + 2, 6, 13, C.out); rect(lo, X + 6, Y + 3, 4, 11, '#d23a2e'); rect(lo, X + 6, Y + 3, 1, 11, '#f06a5a');
      rect(lo, X + 3, Y + 6, 10, 3, C.out); rect(lo, X + 4, Y + 7, 8, 1, '#b82a20');
      ellipse(lo, X + 8, Y + 2, 3, 2, C.out); ellipse(lo, X + 8, Y + 2, 2, 1.2, '#e8e8e8');
    });
  }
  /** Tabliczka z nazwą ulicy. */
  streetSign(x, y, text = 'ul. Lipowa') {
    this.m.block(x, y, 1, 1, false);
    this.obj(y, (lo, up) => {
      const X = x * T, Y = y * T;
      rect(lo, X + 7, Y, 2, 15, '#6a707a'); rect(lo, X + 7, Y, 1, 15, '#9aa0a8');
      rect(up, X - 4, Y - 12, 24, 9, '#1d1416'); rect(up, X - 3, Y - 11, 22, 7, '#2a5aa0'); rect(up, X - 3, Y - 11, 22, 1, '#4a7ac0');
      for (let i = 0; i < 16; i++) if (H(i, 7, 401) < 0.75) px(up, X - 1 + i, Y - 8, '#ffffff');
      rect(up, X + 7, Y - 3, 2, 3, '#6a707a');
      void text;
    });
  }
  bench(x, y) {
    this.m.block(x, y, 2, 1, false);
    this.obj(y, (lo) => {
      const X = x * T, Y = y * T;
      lo.fillStyle = 'rgba(0,0,0,0.2)'; lo.fillRect(X + 2, Y + 13, 30, 3);
      rect(lo, X + 1, Y + 1, 30, 13, C.out);
      for (let i = 0; i < 3; i++) { rect(lo, X + 2, Y + 2 + i * 3, 28, 2, '#a8743f'); rect(lo, X + 2, Y + 2 + i * 3, 28, 1, '#c99360'); }
      rect(lo, X + 2, Y + 11, 28, 2, '#8a5a32');
      for (const lx of [3, 27]) rect(lo, X + lx, Y + 10, 2, 5, '#2e3036');
    });
  }
  drain(x, y, top = true) {
    this.obj(y, (lo) => { const X = x * T + 4, Y = y * T + (top ? 3 : 9); rect(lo, X, Y, 8, 4, '#2a2b30'); for (let i = 1; i < 8; i += 2) rect(lo, X + i, Y + 1, 1, 2, '#55575e'); }, -1);
  }
  manhole(x, y) {
    this.obj(y, (lo) => { ellipse(lo, x * T + 8, y * T + 8, 5.5, 4.5, '#2f3036'); ellipse(lo, x * T + 8, y * T + 8, 4.5, 3.6, '#5a5c63'); for (let i = -2; i <= 2; i += 2) rect(lo, x * T + 5, y * T + 8 + i, 7, 1, '#3e4048'); }, -1);
  }
  puddle(x, y) {
    this.obj(y, (lo) => { ellipse(lo, x * T + 8, y * T + 9, 7, 3.5, '#5d7b98'); ellipse(lo, x * T + 6, y * T + 8, 3, 1.2, '#8fb0cc'); }, -1);
  }
  doormat(x, y, col = '#8a5a3a') {
    this.obj(y, (lo) => { rect(lo, x * T + 2, y * T + 2, 12, 8, shade(col, -0.3)); rect(lo, x * T + 3, y * T + 3, 10, 6, col); for (let i = 4; i < 13; i += 2) rect(lo, x * T + i, y * T + 3, 1, 6, shade(col, -0.15)); }, -1);
  }

  // -------------------------------------------------------------------------------------------
  // wnętrza
  // -------------------------------------------------------------------------------------------
  /** Ściana pokoju: rząd y = szczyt ściany (ciemny), y+1..y+2 = lico ściany z tapetą. */
  backWall(x, y, w, o = {}) {
    this.m.block(x, y, w, 3);
    const paper = o.paper || '#cbb88c', paperD = shade(paper, -0.12), stripe = shade(paper, -0.06);
    this.obj(y + 2, (lo) => {
      const X = x * T, Y = y * T, W = w * T;
      rect(lo, X, Y, W, T, '#3b2f28'); rect(lo, X, Y + T - 3, W, 3, '#5a4638');
      rect(lo, X, Y + T, W, 2 * T, paper);
      for (let i = 0; i < W; i += 6) rect(lo, X + i, Y + T, 2, 2 * T, stripe);
      rect(lo, X, Y + 3 * T - 4, W, 4, '#7a5a3f'); rect(lo, X, Y + 3 * T - 4, W, 1, '#9a7656');
      // zacieki i plamy
      for (let i = 0; i < w; i++) if (H(x + i, y, 161) < 0.3) { const sx = X + i * T + 3 + Math.floor(H(i, y, 162) * 9); rect(lo, sx, Y + T + 2, 2, 6 + Math.floor(H(i, x, 163) * 8), paperD); }
    });
  }
  sideWall(x, y, h) {
    this.m.block(x, y, 1, h);
    this.obj(y + h - 1, (lo) => { rect(lo, x * T, y * T, T, h * T, '#3b2f28'); rect(lo, x * T + (x === 0 ? 12 : 0), y * T, 4, h * T, '#5a4638'); });
  }
  bottomWall(x, y, w, skip = []) {
    for (let i = 0; i < w; i++) {
      if (skip.includes(x + i)) continue;
      this.m.block(x + i, y, 1, 1);
      this.obj(y, (lo) => { rect(lo, (x + i) * T, y * T, T, T, '#3b2f28'); rect(lo, (x + i) * T, y * T, T, 4, '#5a4638'); });
    }
  }
  /** Okno w dolnej ścianie pokoju (od strony ulicy), widziane z góry: parapet i szyba. */
  frontWindow(x, y) {
    this.obj(y, (lo) => {
      const X = x * T, Y = y * T;
      rect(lo, X + 1, Y + 3, 14, 10, '#e9e4d6');
      const gl = lo.createLinearGradient(0, Y + 4, 0, Y + 12); gl.addColorStop(0, '#b8dcf2'); gl.addColorStop(1, '#78a8c8');
      lo.fillStyle = gl; lo.fillRect(X + 2, Y + 5, 12, 7);
      rect(lo, X + 7, Y + 5, 2, 7, '#e9e4d6');
      rect(lo, X, Y + 1, 16, 3, '#d8d0bc'); rect(lo, X, Y + 1, 16, 1, '#f4efe2'); // parapet
      rect(lo, X + 11, Y - 1, 3, 3, '#b8623a'); ellipse(lo, X + 12.5, Y - 2, 2.5, 1.8, '#4f9a3a'); // kaktus w doniczce
      rect(lo, X + 1, Y + 5, 2, 7, '#d8cfae'); rect(lo, X + 13, Y + 5, 2, 7, '#d8cfae');
    }, 2);
  }
  /** Przedmiot na ścianie (okno, plakat) — bez kolizji (ściana już blokuje). */
  wallItem(kind, x, y, col = '#c23b3b') {
    this.obj(y + 1, (lo) => {
      const X = x * T, Y = y * T;
      if (kind === 'window') {
        rect(lo, X + 1, Y + 2, 14, 14, '#e9e4d6'); rect(lo, X + 2, Y + 3, 12, 12, '#8ec5e8'); rect(lo, X + 2, Y + 3, 12, 4, '#b5dcf2');
        rect(lo, X + 7, Y + 3, 1, 12, '#e9e4d6'); rect(lo, X + 2, Y + 9, 12, 1, '#e9e4d6');
        rect(lo, X, Y + 16, 16, 2, '#d8d2c2');
      } else if (kind === 'poster') {
        rect(lo, X + 2, Y + 1, 12, 16, '#1d1416'); rect(lo, X + 3, Y + 2, 10, 14, col);
        ellipse(lo, X + 8, Y + 7, 3, 3, '#f2d13a'); rect(lo, X + 4, Y + 12, 8, 2, '#ffffff');
      } else if (kind === 'clock') {
        ellipse(lo, X + 8, Y + 8, 5, 5, '#1d1416'); ellipse(lo, X + 8, Y + 8, 4, 4, '#f4f0e0'); line(lo, X + 8, Y + 8, X + 8, Y + 5, '#1d1416'); line(lo, X + 8, Y + 8, X + 10, Y + 9, '#1d1416');
      }
    });
  }
  furniture(kind, x, y) {
    const sizes = { bed: [2, 3], tv: [2, 1], desk: [2, 1], wardrobe: [1, 1], fridge: [1, 1], counter: [2, 1], table: [2, 1], sofa: [3, 1], pizza: [1, 1], laundry: [1, 1], trash: [1, 1], chair: [1, 1], shelf: [1, 1], rug: [3, 2] };
    const [w, h] = sizes[kind] || [1, 1];
    if (kind !== 'rug') this.m.block(x, y, w, h, false);
    this.obj(kind === 'rug' ? y - 1 : y + h - 1, (lo, up) => {
      const X = x * T, Y = y * T;
      const sh = (ww, hh) => { lo.fillStyle = 'rgba(0,0,0,0.18)'; lo.fillRect(X + 2, Y + hh * T - 3, ww * T - 2, 3); };
      switch (kind) {
        case 'rug':
          rect(lo, X + 2, Y + 2, w * T - 4, h * T - 4, '#7c2f33'); rect(lo, X + 4, Y + 4, w * T - 8, h * T - 8, '#9a3f42');
          for (let i = X + 6; i < X + w * T - 6; i += 4) rect(lo, i, Y + 6, 2, h * T - 12, '#b85a4c');
          rect(lo, X + 20, Y + 10, 6, 4, '#5a4a2a');
          break;
        case 'bed': {
          sh(2, 3);
          rect(lo, X + 1, Y, 30, 46, C.out); rect(lo, X + 2, Y + 1, 28, 44, '#7a5a3a');
          rect(lo, X + 3, Y + 2, 26, 10, '#efeee6'); rect(lo, X + 5, Y + 3, 10, 7, '#ffffff'); rect(lo, X + 17, Y + 4, 10, 6, '#d9d5c8');
          rect(lo, X + 3, Y + 12, 26, 31, '#4d7a9a');
          for (let i = 0; i < 5; i++) line(lo, X + 4 + i * 5, Y + 14, X + 7 + i * 5, Y + 40, '#3d6a8a');
          rect(lo, X + 16, Y + 20, 12, 8, '#6a96b6'); rect(lo, X + 4, Y + 33, 9, 7, '#c9c0a8');
          break;
        }
        case 'tv':
          sh(2, 1);
          rect(lo, X + 1, Y + 6, 30, 10, '#5a3d28'); rect(lo, X + 1, Y + 6, 30, 2, '#7a5a3f');
          rect(lo, X + 4, Y - 10, 24, 17, C.out); rect(lo, X + 5, Y - 9, 22, 14, '#2a2d38'); rect(lo, X + 6, Y - 8, 20, 12, '#3f7ab8');
          rect(lo, X + 7, Y - 7, 6, 3, '#8ec5e8'); rect(lo, X + 14, Y + 1, 4, 2, '#1d1416');
          rect(lo, X + 6, Y + 9, 8, 4, '#2a2a2e'); rect(lo, X + 18, Y + 10, 6, 3, '#e9e9e3');
          break;
        case 'desk':
          sh(2, 1);
          rect(lo, X + 1, Y + 2, 30, 13, C.out); rect(lo, X + 2, Y + 3, 28, 6, '#9a6a3f'); rect(lo, X + 2, Y + 9, 28, 5, '#7a5230');
          rect(lo, X + 6, Y - 8, 14, 11, C.out); rect(lo, X + 7, Y - 7, 12, 8, '#2f6a3f'); rect(lo, X + 8, Y - 6, 4, 2, '#7ad08a');
          rect(lo, X + 22, Y + 3, 6, 3, '#e9e9e3'); rect(lo, X + 3, Y + 4, 2, 3, '#c23b3b');
          break;
        case 'wardrobe':
          sh(1, 1);
          rect(lo, X + 1, Y - 12, 14, 27, C.out); rect(lo, X + 2, Y - 11, 12, 25, '#8a5a32'); rect(lo, X + 8, Y - 11, 1, 25, '#5e3c20');
          px(lo, X + 6, Y, '#e8c34a'); px(lo, X + 10, Y, '#e8c34a');
          rect(up, X + 1, Y - 13, 14, 3, '#6e4626');
          rect(lo, X + 3, Y + 12, 6, 3, '#d8d2c2');
          break;
        case 'fridge':
          sh(1, 1);
          rect(lo, X + 1, Y - 12, 14, 27, C.out); rect(lo, X + 2, Y - 11, 12, 25, '#e9e9e3'); rect(lo, X + 2, Y - 3, 12, 1, '#b9b9b2');
          rect(lo, X + 11, Y - 9, 1, 4, '#9a9a9a'); rect(lo, X + 11, Y, 1, 5, '#9a9a9a');
          rect(lo, X + 4, Y - 8, 3, 3, '#f2d13a'); rect(lo, X + 5, Y + 2, 4, 3, '#e8457c');
          break;
        case 'counter':
          sh(2, 1);
          rect(lo, X, Y - 2, 32, 17, C.out); rect(lo, X + 1, Y - 1, 30, 5, '#c9c4b6'); rect(lo, X + 1, Y + 4, 30, 10, '#8a6a4a');
          rect(lo, X + 4, Y - 1, 10, 4, '#9aa6b0'); rect(lo, X + 5, Y, 8, 2, '#6a7a88'); rect(lo, X + 8, Y - 4, 2, 3, '#9aa6b0');
          for (let i = 0; i < 3; i++) { ellipse(lo, X + 19 + i * 3, Y + 1 - i, 3, 1.5, '#f4f0e0'); }
          rect(lo, X + 6, Y + 7, 8, 1, '#5e4630'); rect(lo, X + 18, Y + 7, 8, 1, '#5e4630');
          break;
        case 'table':
          sh(2, 1);
          rect(lo, X + 1, Y, 30, 10, C.out); rect(lo, X + 2, Y + 1, 28, 7, '#a8743f'); rect(lo, X + 4, Y + 10, 2, 5, '#6b4426'); rect(lo, X + 26, Y + 10, 2, 5, '#6b4426');
          ellipse(lo, X + 9, Y + 4, 3.5, 2, '#f4f0e0'); rect(lo, X + 18, Y + 2, 4, 4, '#c23b3b'); rect(lo, X + 24, Y + 3, 3, 3, '#7a4a2a');
          break;
        case 'sofa':
          sh(3, 1);
          rect(lo, X, Y - 5, 48, 20, C.out); rect(lo, X + 1, Y - 4, 46, 7, '#5a6a8a'); rect(lo, X + 1, Y + 3, 46, 11, '#6a7a9a');
          rect(lo, X + 1, Y - 4, 5, 18, '#4a5a7a'); rect(lo, X + 42, Y - 4, 5, 18, '#4a5a7a');
          rect(lo, X + 8, Y + 5, 15, 7, '#7a8aaa'); rect(lo, X + 25, Y + 5, 15, 7, '#7a8aaa');
          rect(lo, X + 30, Y + 6, 6, 4, '#e9d9a8'); // czipsy
          break;
        case 'pizza':
          for (let i = 0; i < 4; i++) { rect(lo, X + 1, Y + 10 - i * 3, 14, 4, C.out); rect(lo, X + 2, Y + 10 - i * 3, 12, 3, i % 2 ? '#d9c08a' : '#c9ad74'); }
          rect(lo, X + 5, Y + 1, 6, 1, '#c23b3b');
          break;
        case 'laundry':
          ellipse(lo, X + 8, Y + 10, 7.5, 5, C.out);
          for (const [ox, oy, c] of [[-3, 1, '#6a8aaa'], [3, 0, '#d9d9d0'], [0, -2, '#c23b3b'], [-1, 2, '#4a4a52'], [4, 2, '#e8c34a']]) ellipse(lo, X + 8 + ox, Y + 10 + oy, 4, 2.6, c);
          break;
        case 'trash':
          ellipse(lo, X + 8, Y + 9, 6, 6, C.out); ellipse(lo, X + 8, Y + 9, 5, 5, '#2a2a2e'); ellipse(lo, X + 6, Y + 7, 2, 1.5, '#4a4a52');
          rect(lo, X + 7, Y + 2, 3, 2, '#2a2a2e');
          break;
        case 'chair':
          rect(lo, X + 3, Y - 4, 10, 18, C.out); rect(lo, X + 4, Y - 3, 8, 6, '#a8743f'); rect(lo, X + 4, Y + 4, 8, 5, '#c99360'); rect(lo, X + 4, Y + 9, 1, 5, '#6b4426'); rect(lo, X + 11, Y + 9, 1, 5, '#6b4426');
          break;
        case 'shelf':
          rect(lo, X + 1, Y - 10, 14, 25, C.out); rect(lo, X + 2, Y - 9, 12, 23, '#8a5a32');
          for (let i = 0; i < 3; i++) { rect(lo, X + 2, Y - 3 + i * 7, 12, 1, '#5e3c20'); for (let k = 0; k < 4; k++) rect(lo, X + 3 + k * 3, Y - 8 + i * 7, 2, 5, ['#c23b3b', '#3b6fd1', '#e8c34a', '#3f7a4a'][(k + i) % 4]); }
          break;
        default: break;
      }
    });
  }
}

// ---------------------------------------------------------------------------------------------
// obrazy obiektów-zdarzeń (brama, konewka, roślina, deska, ryby)
// ---------------------------------------------------------------------------------------------
export function objectImage(kind) {
  if (kind === 'hotdog') return hotdogImage();
  { const o = ch2Object(kind); if (o) return o; }
  if (kind === 'gate') {
    // furtka w wysokim płocie: klatka 0 zamknięta (z kłódką), 1 otwarta
    const { c, g } = makeCanvas(32, 28);
    for (const f of [0, 1]) {
      const X = f * 16;
      if (f === 0) {
        rect(g, X, 0, 16, 28, '#4a3220'); rect(g, X + 1, 1, 14, 26, '#7a5534');
        for (let i = 1; i < 16; i += 3) rect(g, X + i, 1, 1, 26, '#5d4029');
        rect(g, X + 1, 8, 14, 2, '#4a3220'); rect(g, X + 1, 19, 14, 2, '#4a3220');
        rect(g, X + 10, 13, 4, 4, '#c9a227'); rect(g, X + 11, 11, 2, 2, '#9a9aa0');
      } else {
        rect(g, X, 0, 3, 28, '#4a3220'); rect(g, X + 1, 1, 1, 26, '#7a5534');
      }
    }
    return { c, w: 16, h: 28, ox: 0, oy: -12 };
  }
  if (kind === 'plank') {
    // obluzowana deska w pionowym płocie (lekko przekrzywiona, szpara)
    const { c, g } = makeCanvas(16, 28);
    rect(g, 4, 0, 8, 28, '#3f2b1b'); rect(g, 5, 2, 6, 26, '#6e4c30'); rect(g, 5, 2, 1, 26, '#8a6240');
    rect(g, 9, 6, 2, 2, '#2a1c12'); px(g, 6, 20, '#b8b8c0'); px(g, 9, 4, '#b8b8c0');
    return { c, w: 16, h: 28, ox: 0, oy: -12 };
  }
  if (kind === 'can' || kind === 'can_empty' || kind === 'can_blazer') {
    // konewka: zielona Ryukiego z mosiężną końcówką, bez końcówki, albo blaszana Blazera
    const { c, g } = makeCanvas(16, 16);
    const body = kind === 'can_blazer' ? '#9aa3ad' : '#3f8a4a', bodyD = kind === 'can_blazer' ? '#6f7882' : '#2c6a36', bodyL = kind === 'can_blazer' ? '#c6ccd3' : '#5aaa62';
    ellipse(g, 7, 10, 5.5, 4.5, '#1d1416'); ellipse(g, 7, 10, 4.5, 3.6, body); rect(g, 3, 7, 3, 2, bodyL); rect(g, 3, 12, 8, 1, bodyD);
    rect(g, 4, 3, 6, 2, '#1d1416'); rect(g, 5, 4, 4, 1, bodyD); // uchwyt
    line(g, 11, 9, 14, 5, '#1d1416'); line(g, 11, 10, 14, 6, body);
    if (kind === 'can') { ellipse(g, 14.5, 4.5, 1.8, 1.8, '#7a5a1a'); ellipse(g, 14.5, 4.5, 1.2, 1.2, '#e8b84a'); px(g, 14, 4, '#fff1a8'); }
    return { c, w: 16, h: 16, ox: 0, oy: 0 };
  }
  if (kind === 'plant') {
    // Zbyszek (sadzonka pomidora): klatka 0 zwiędła, 1 zdrowa, 2 wielka
    const { c, g } = makeCanvas(48, 24);
    for (const f of [0, 1, 2]) {
      const X = f * 16;
      rect(g, X + 4, 16, 8, 7, '#1d1416'); rect(g, X + 5, 17, 6, 5, '#b8623a'); rect(g, X + 4, 15, 8, 2, '#d07a4a');
      rect(g, X + 5, 15, 6, 1, '#5a3d22');
      if (f === 0) {
        line(g, X + 8, 15, X + 9, 9, '#7a8a3a'); line(g, X + 9, 9, X + 12, 11, '#7a8a3a');
        ellipse(g, X + 12, 12, 2, 1, '#9a8a3a'); ellipse(g, X + 6, 12, 2, 1, '#8a7a3a'); px(g, X + 12, 13, '#7a6a2a');
      } else if (f === 1) {
        // po podlaniu: łodyżka trochę prostsza, jeden listek uniesiony, ziemia mokra; bez pomidorów
        rect(g, X + 5, 15, 6, 1, '#3a2614');
        line(g, X + 8, 15, X + 8, 9, '#6f9a3a'); line(g, X + 8, 9, X + 10, 7, '#6f9a3a');
        ellipse(g, X + 11, 7, 2.2, 1.1, '#7aa83e'); px(g, X + 12, 6, '#9ac65a');
        ellipse(g, X + 5.5, 12, 2, 1, '#8a8a3a'); px(g, X + 4, 13, '#7a6a2a');
        ellipse(g, X + 10.5, 11.5, 1.8, 0.9, '#7a9a3a');
        px(g, X + 6, 16, '#9fd0ff');
      } else {
        rect(g, X + 7, 0, 2, 16, '#3f7a35');
        for (const [ox, oy] of [[-5, 10], [4, 8], [-4, 4], [4, 2], [-2, 0]]) ellipse(g, X + 8 + ox, oy + 2, 4, 2, '#4f9a3a');
        for (const [ox, oy] of [[-4, 7], [4, 5], [-1, 10], [3, 12]]) { ellipse(g, X + 8 + ox, oy, 2.2, 2.2, '#e0402a'); px(g, X + 7 + ox, oy - 1, '#ff9a8a'); }
      }
    }
    return { c, w: 16, h: 24, ox: 0, oy: -8 };
  }
  if (kind === 'koi') {
    const { c, g } = makeCanvas(40, 10);
    for (let f = 0; f < 4; f++) {
      const X = f * 10, wig = [0, 1, 0, -1][f];
      ellipse(g, X + 5, 5, 3.4, 1.7, '#f2a020'); ellipse(g, X + 5, 4.5, 2, 0.8, '#ffd060');
      px(g, X + 1, 4 + wig, '#f2a020'); px(g, X + 1, 6 + wig, '#f2a020'); px(g, X + 0, 5 + wig, '#ffc040'); px(g, X + 0, 3 + wig, '#f2a020'); px(g, X + 0, 7 + wig, '#f2a020');
      px(g, X + 8, 5, '#1d1416');
    }
    return { c, w: 10, h: 10, ox: 3, oy: 3, frames: 4, fps: 5 };
  }
  if (kind === 'door') {
    const { c, g } = makeCanvas(16, 16);
    rect(g, 0, 0, 16, 16, 'rgba(0,0,0,0)');
    return { c, w: 16, h: 16, ox: 0, oy: 0 };
  }
  return null;
}

export { mix };
