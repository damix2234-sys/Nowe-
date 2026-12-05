// Malowanie map rozdziału 2: nowe podłogi (beton piwnicy, parkiet, płytki, gruz) i wyposażenie
// (piwnica Ryukiego, jego zadbany dom, zdewastowany dom Blazera). Rozszerza klasę Painter.
import { Painter, BASE, C } from './paint.js';
import { T } from '../engine/world.js';
import { rect, px, ellipse, line, shade } from '../engine/pix.js';
import { hash2 } from '../engine/util.js';

const H = (x, y, s) => hash2(x, y, s);

// ---------------------------------------------------------------------------------------------
// podłogi
// ---------------------------------------------------------------------------------------------
BASE.concrete = (g, X, Y, tx, ty) => {
  rect(g, X, Y, 16, 16, '#8c8a84');
  for (let i = 0; i < 10; i++) px(g, X + Math.floor(H(tx * 7 + i, ty, 301) * 16), Y + Math.floor(H(tx, ty * 7 + i, 302) * 16), H(i, tx + ty, 303) < 0.5 ? '#7a7872' : '#9e9c96');
  if (tx % 3 === 0) rect(g, X, Y, 1, 16, '#76746e');
  if (ty % 3 === 0) rect(g, X, Y, 16, 1, '#76746e');
  if (H(tx, ty, 304) < 0.12) ellipse(g, X + 8, Y + 9, 5, 3, 'rgba(40,40,36,0.22)');
};
BASE.parquet = (g, X, Y, tx, ty) => {
  // jodełka z jasnego dębu
  for (let j = 0; j < 4; j++) for (let i = 0; i < 2; i++) {
    const v = (i + j + tx + ty) % 2;
    const x = X + i * 8, y = Y + j * 4;
    rect(g, x, y, 8, 4, v ? '#c89a62' : '#d6ab72');
    rect(g, x, y + 3, 8, 1, '#a87c48');
    rect(g, v ? x : x + 7, y, 1, 4, '#b08450');
    if (H(tx * 2 + i, ty * 4 + j, 311) < 0.3) rect(g, x + 2, y + 1, 3, 1, '#e2bc88');
  }
};
BASE.tiles = (g, X, Y, tx, ty) => {
  for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) {
    rect(g, X + i * 8, Y + j * 8, 8, 8, '#e8eaec');
    rect(g, X + i * 8, Y + j * 8, 8, 1, '#c4c8cc'); rect(g, X + i * 8, Y + j * 8, 1, 8, '#c4c8cc');
    px(g, X + i * 8 + 2, Y + j * 8 + 2, '#ffffff');
  }
  void tx; void ty;
};
BASE.ruin = (g, X, Y, tx, ty) => {
  // deski Blazera pod warstwą ziemi, liści i potłuczonego tynku
  BASE.floor(g, X, Y, tx, ty);
  for (let i = 0; i < 6; i++) {
    const r = H(tx * 9 + i, ty * 5, 321);
    const x = X + Math.floor(H(tx, ty * 9 + i, 322) * 15), y = Y + Math.floor(H(tx * 5 + i, ty, 323) * 15);
    if (r < 0.35) ellipse(g, x, y, 2.5, 1.5, '#6a4a2a');
    else if (r < 0.55) rect(g, x, y, 2, 1, '#d8d0bc');
    else if (r < 0.75) ellipse(g, x, y, 1.6, 1, '#4f8a32');
  }
  if (H(tx, ty, 324) < 0.3) { line(g, X + 2, Y + 4, X + 7, Y + 9, '#3a2614'); line(g, X + 7, Y + 9, X + 6, Y + 14, '#3a2614'); }
};

// ---------------------------------------------------------------------------------------------
// wyposażenie
// ---------------------------------------------------------------------------------------------
const O = C.out;
const SIZES = {
  stairs: [2, 2], jars: [1, 1], boiler: [1, 1], washer: [1, 1], workbench: [2, 1], mower: [1, 1], boxes: [1, 1], bchair: [1, 1],
  bookshelf: [1, 1], armchair: [1, 1], sofa2: [3, 1], coffeetable: [2, 1], monstera: [1, 1], tvunit: [2, 1], desk2: [2, 1],
  kcounter: [2, 1], kcabinet: [1, 1], fridge2: [1, 1], dtable: [2, 1], dchair: [1, 1], cup: [1, 1],
  debris: [1, 1], hole: [1, 1], fridgeDown: [2, 1], sofaRip: [3, 1], tvBroken: [2, 1], bedBroken: [2, 3], wardrobeDown: [1, 2],
};
const NOBLOCK = new Set(['rug2', 'vinesF', 'crack', 'leaves', 'boxesFlat', 'stain', 'fdrain', 'puddleIn', 'shards']);

Object.assign(Painter.prototype, {
  /** Element wyposażenia rozdziału 2 (rozmiar i kolizja z tabeli SIZES). */
  deco(kind, x, y, o = {}) {
    const [w, h] = SIZES[kind] || [1, 1];
    if (!NOBLOCK.has(kind) && !o.free) this.m.block(x, y, w, h, false);
    const flat = NOBLOCK.has(kind);
    this.obj(flat ? y - 1 : y + h - 1, (lo, up) => {
      const X = x * T, Y = y * T;
      const sh = (ww, hh = 1) => { lo.fillStyle = 'rgba(0,0,0,0.2)'; lo.fillRect(X + 2, Y + hh * T - 3, ww * T - 2, 3); };
      switch (kind) {
        // ------------------------------------------------------------------------ piwnica
        case 'stairs': {
          // drewniane schody w górę (do drzwi w ścianie), z poręczą
          rect(lo, X, Y - 4, 32, 36, O);
          for (let i = 0; i < 7; i++) { const yy = Y + 26 - i * 5; rect(lo, X + 1, yy, 30, 5, i % 2 ? '#9a6a3a' : '#a8784a'); rect(lo, X + 1, yy, 30, 1, '#c8986a'); rect(lo, X + 1, yy + 4, 30, 1, '#6a4422'); }
          rect(lo, X + 1, Y - 3, 30, 4, '#3a2a1e');
          rect(lo, X + 29, Y - 4, 2, 36, '#5a3a1e'); for (let i = 0; i < 6; i++) rect(lo, X + 28, Y + i * 6, 1, 4, '#4a2a14');
          break;
        }
        case 'jars': {
          sh(1);
          rect(lo, X + 1, Y - 12, 14, 27, O); rect(lo, X + 2, Y - 11, 12, 25, '#7a7c84');
          for (let i = 0; i < 4; i++) {
            const yy = Y - 10 + i * 6;
            rect(lo, X + 2, yy + 5, 12, 1, '#4a4c54');
            for (let k = 0; k < 3; k++) {
              const col = ['#c23b3b', '#5a9a3a', '#e8a83a', '#8a3a6a'][(i + k + x) % 4];
              rect(lo, X + 3 + k * 4, yy + 1, 3, 4, col); rect(lo, X + 3 + k * 4, yy, 3, 1, '#d8d0b0'); px(lo, X + 3 + k * 4, yy + 2, 'rgba(255,255,255,0.6)');
            }
          }
          break;
        }
        case 'boiler': {
          sh(1);
          rect(lo, X + 2, Y - 14, 12, 29, O); rect(lo, X + 3, Y - 13, 10, 27, '#e8e6e0'); rect(lo, X + 3, Y - 13, 10, 3, '#cfccc4');
          rect(lo, X + 5, Y - 6, 6, 4, '#2a2a30'); px(lo, X + 6, Y - 5, '#ff8a3a'); px(lo, X + 8, Y - 5, '#3aff6a');
          for (const xx of [5, 10]) rect(lo, X + xx, Y - 20, 2, 7, '#b87a3a');
          break;
        }
        case 'washer': {
          sh(1);
          rect(lo, X + 1, Y - 4, 14, 19, O); rect(lo, X + 2, Y - 3, 12, 17, '#ecece6'); rect(lo, X + 2, Y - 3, 12, 4, '#d8d8d0');
          ellipse(lo, X + 8, Y + 7, 4.5, 4.5, '#5a5c64'); ellipse(lo, X + 8, Y + 7, 3.4, 3.4, '#8ab8d8'); px(lo, X + 7, Y + 5, '#ffffff');
          px(lo, X + 11, Y - 2, '#3a6fd1');
          break;
        }
        case 'workbench': {
          sh(2);
          rect(lo, X + 1, Y - 2, 30, 17, O); rect(lo, X + 2, Y - 1, 28, 5, '#b8884a'); rect(lo, X + 2, Y + 4, 28, 10, '#7a5a3a');
          rect(lo, X + 4, Y + 6, 10, 6, '#6a4a2a'); rect(lo, X + 18, Y + 6, 10, 6, '#6a4a2a');
          rect(lo, X + 3, Y - 5, 6, 4, '#4a4c54'); rect(lo, X + 4, Y - 6, 4, 1, '#6a6c74'); // imadło
          line(lo, X + 14, Y, X + 20, Y + 2, '#c8c8d0'); rect(lo, X + 13, Y, 2, 2, '#c03a3a'); // śrubokręt
          rect(lo, X + 23, Y - 1, 5, 3, '#e8c34a');
          break;
        }
        case 'mower': {
          sh(1);
          rect(lo, X + 2, Y + 2, 12, 10, O); rect(lo, X + 3, Y + 3, 10, 8, '#c03a2a'); rect(lo, X + 3, Y + 3, 10, 2, '#e05a3a');
          for (const [xx, yy] of [[2, 10], [12, 10], [2, 3], [12, 3]]) rect(lo, X + xx, Y + yy, 2, 3, '#1a1a1e');
          line(lo, X + 8, Y + 2, X + 8, Y - 8, '#4a4c54'); rect(lo, X + 4, Y - 9, 9, 2, '#2a2a30');
          break;
        }
        case 'boxes': {
          sh(1);
          rect(lo, X + 1, Y + 1, 14, 14, O); rect(lo, X + 2, Y + 2, 12, 12, '#c8a06a'); rect(lo, X + 2, Y + 7, 12, 1, '#a8804a');
          rect(lo, X + 3, Y - 7, 10, 9, O); rect(lo, X + 4, Y - 6, 8, 7, '#d8b07a'); rect(lo, X + 4, Y - 3, 8, 1, '#a8804a');
          rect(lo, X + 5, Y + 9, 6, 2, '#3a2a1e'); rect(lo, X + 5, Y - 5, 5, 1, '#3a2a1e');
          break;
        }
        case 'bchair': {
          // drewniane krzesło (oparcie z tyłu, siedzisko)
          rect(lo, X + 2, Y + 1, 12, 14, O); rect(lo, X + 3, Y + 2, 10, 8, '#9a6a3a'); rect(lo, X + 3, Y + 2, 10, 2, '#b8884a');
          for (const xx of [3, 11]) rect(lo, X + xx, Y + 10, 2, 5, '#6a4422');
          break;
        }
        // ------------------------------------------------------------------------ dom Ryukiego
        case 'bookshelf': {
          sh(1);
          rect(lo, X + 1, Y - 13, 14, 28, O); rect(lo, X + 2, Y - 12, 12, 26, '#e8e2d4');
          for (let i = 0; i < 4; i++) {
            const yy = Y - 11 + i * 6; rect(lo, X + 2, yy + 5, 12, 1, '#b8b0a0');
            let xx = X + 3;
            for (let k = 0; k < 5 && xx < X + 13; k++) { const bw = 1 + Math.floor(H(x * 5 + k, i, 331) * 2); rect(lo, xx, yy + 1 + (k % 2), bw, 4 - (k % 2), ['#3a5a8a', '#8a3a3a', '#3a7a4a', '#c89a3a', '#5a4a6a'][(k + i) % 5]); xx += bw + 1; }
          }
          break;
        }
        case 'armchair': {
          sh(1);
          rect(lo, X + 1, Y - 3, 14, 18, O); rect(lo, X + 2, Y - 2, 12, 6, '#6a7a5a'); rect(lo, X + 2, Y + 4, 12, 9, '#7a8a6a');
          rect(lo, X + 2, Y - 2, 2, 15, '#5a6a4a'); rect(lo, X + 12, Y - 2, 2, 15, '#5a6a4a'); rect(lo, X + 5, Y + 5, 6, 5, '#8a9a7a');
          break;
        }
        case 'sofa2': {
          sh(3);
          rect(lo, X, Y - 5, 48, 20, O); rect(lo, X + 1, Y - 4, 46, 7, '#8a8e96'); rect(lo, X + 1, Y + 3, 46, 11, '#9a9ea6');
          rect(lo, X + 1, Y - 4, 4, 18, '#7a7e86'); rect(lo, X + 43, Y - 4, 4, 18, '#7a7e86');
          for (const xx of [6, 20, 34]) rect(lo, X + xx, Y + 5, 13, 7, '#aaaeb6');
          rect(lo, X + 8, Y - 3, 7, 6, '#c8a050'); rect(lo, X + 34, Y - 3, 7, 6, '#5a7a9a'); // poduszki
          break;
        }
        case 'coffeetable': {
          sh(2);
          rect(lo, X + 3, Y + 2, 26, 10, O); rect(lo, X + 4, Y + 3, 24, 7, '#a8d0e0'); rect(lo, X + 4, Y + 3, 24, 1, '#d8f0f8');
          rect(lo, X + 6, Y + 10, 2, 4, '#3a3a40'); rect(lo, X + 24, Y + 10, 2, 4, '#3a3a40');
          rect(lo, X + 8, Y + 4, 8, 5, '#e8e0c8'); rect(lo, X + 9, Y + 5, 6, 1, '#6a8a4a'); // gazeta ogrodnicza
          ellipse(lo, X + 22, Y + 6, 2.5, 2, '#ffffff'); ellipse(lo, X + 22, Y + 6, 1.5, 1.2, '#7a4a2a');
          break;
        }
        case 'monstera': {
          rect(lo, X + 4, Y + 8, 8, 7, O); rect(lo, X + 5, Y + 9, 6, 5, '#e8e2d4');
          for (const [ox, oy, r] of [[-4, 2, 4], [4, 0, 4], [0, -5, 4.5], [-3, -9, 3], [4, -8, 3.4]]) { ellipse(lo, X + 8 + ox, Y + 6 + oy, r + 0.6, r * 0.75 + 0.6, '#1e4a16'); ellipse(lo, X + 8 + ox, Y + 6 + oy, r, r * 0.75, '#3e8a2a'); px(lo, X + 8 + ox, Y + 6 + oy, '#1e4a16'); }
          break;
        }
        case 'tvunit': {
          sh(2);
          rect(lo, X + 1, Y + 5, 30, 10, O); rect(lo, X + 2, Y + 6, 28, 8, '#e8e2d4'); rect(lo, X + 15, Y + 6, 1, 8, '#b8b0a0');
          rect(lo, X + 3, Y - 10, 26, 16, O); rect(lo, X + 4, Y - 9, 24, 13, '#1e2028'); rect(lo, X + 5, Y - 8, 8, 2, '#3a3e4a');
          rect(lo, X + 14, Y + 4, 4, 2, '#3a3a40');
          break;
        }
        case 'desk2': {
          sh(2);
          rect(lo, X + 1, Y + 1, 30, 14, O); rect(lo, X + 2, Y + 2, 28, 6, '#c8a070'); rect(lo, X + 2, Y + 8, 28, 6, '#a88050');
          rect(lo, X + 24, Y - 8, 2, 10, '#3a3a40'); ellipse(lo, X + 23, Y - 8, 4, 2, '#e8c34a'); // lampka
          rect(lo, X + 4, Y + 3, 7, 4, '#ffffff'); rect(lo, X + 5, Y + 4, 5, 1, '#8a8a8a');
          rect(lo, X + 13, Y + 3, 2, 4, '#3a6fd1'); rect(lo, X + 16, Y + 3, 2, 4, '#c03a3a');
          break;
        }
        case 'kcounter': {
          sh(2);
          rect(lo, X, Y - 2, 32, 17, O); rect(lo, X + 1, Y - 1, 30, 5, '#d8dadc'); rect(lo, X + 1, Y + 4, 30, 10, '#f4f4f2');
          rect(lo, X + 15, Y + 4, 1, 10, '#c8c8c8'); for (const xx of [7, 23]) rect(lo, X + xx, Y + 8, 3, 1, '#9a9a9a');
          rect(lo, X + 4, Y - 1, 9, 4, '#a8b0b8'); rect(lo, X + 5, Y, 7, 2, '#7a8a98'); rect(lo, X + 8, Y - 4, 2, 3, '#c8d0d8');
          rect(lo, X + 19, Y - 3, 3, 4, '#d8d0b8'); rect(lo, X + 23, Y - 2, 5, 3, '#3a3a40'); // pojemnik i deska
          break;
        }
        case 'kcabinet': {
          sh(1);
          rect(lo, X + 1, Y - 12, 14, 27, O); rect(lo, X + 2, Y - 11, 12, 25, '#f4f4f2'); rect(lo, X + 8, Y - 11, 1, 25, '#c8c8c8');
          rect(lo, X + 6, Y - 2, 1, 4, '#9a9a9a'); rect(lo, X + 10, Y - 2, 1, 4, '#9a9a9a');
          break;
        }
        case 'fridge2': {
          sh(1);
          rect(lo, X + 1, Y - 13, 14, 28, O); rect(lo, X + 2, Y - 12, 12, 26, '#b8bcc4'); rect(lo, X + 2, Y - 12, 3, 26, '#d0d4dc');
          rect(lo, X + 2, Y - 3, 12, 1, '#8a8e96'); rect(lo, X + 12, Y - 10, 1, 5, '#6a6e76'); rect(lo, X + 12, Y, 1, 6, '#6a6e76');
          rect(lo, X + 6, Y - 9, 4, 3, '#ffffff'); px(lo, X + 7, Y - 8, '#3a6fd1');
          break;
        }
        case 'dtable': {
          sh(2);
          rect(lo, X + 1, Y, 30, 11, O); rect(lo, X + 2, Y + 1, 28, 8, '#f4f0e4'); for (let i = 3; i < 30; i += 4) rect(lo, X + i, Y + 1, 2, 8, '#e4dcc8');
          rect(lo, X + 4, Y + 11, 2, 4, '#6b4426'); rect(lo, X + 26, Y + 11, 2, 4, '#6b4426');
          ellipse(lo, X + 16, Y + 4, 3, 2, '#e8e8f0'); ellipse(lo, X + 16, Y + 3, 2, 1.5, '#d63a26'); px(lo, X + 17, Y + 2, '#3e8a2a'); // miska z pomidorami
          break;
        }
        case 'dchair': {
          rect(lo, X + 3, Y - 3, 10, 17, O); rect(lo, X + 4, Y - 2, 8, 5, '#a87a48'); rect(lo, X + 4, Y + 3, 8, 6, '#c8985a'); rect(lo, X + 4, Y + 9, 1, 5, '#6b4426'); rect(lo, X + 11, Y + 9, 1, 5, '#6b4426');
          break;
        }
        case 'rug2': {
          rect(lo, X + 2, Y + 2, 44, 28, '#3a5a7a'); rect(lo, X + 4, Y + 4, 40, 24, '#4a6a8a');
          rect(lo, X + 8, Y + 8, 32, 16, '#e8e0c8'); rect(lo, X + 10, Y + 10, 28, 12, '#4a6a8a');
          for (let i = X + 2; i < X + 46; i += 3) { px(lo, i, Y + 1, '#e8e0c8'); px(lo, i, Y + 30, '#e8e0c8'); }
          break;
        }
        // ------------------------------------------------------------------------ ruina
        case 'debris': {
          sh(1);
          for (const [ox, oy, w, h, c] of [[2, 6, 12, 8, '#d8d0bc'], [1, 9, 7, 5, '#b8ac94'], [8, 3, 6, 6, '#8a6a4a'], [4, 1, 5, 4, '#c8bca4']]) { rect(lo, X + ox - 1, Y + oy - 1, w + 2, h + 2, O); rect(lo, X + ox, Y + oy, w, h, c); }
          line(lo, X + 1, Y + 2, X + 14, Y + 12, '#6a4a2a'); line(lo, X + 2, Y + 2, X + 15, Y + 12, '#8a6a4a');
          ellipse(lo, X + 6, Y + 12, 2, 1.4, '#4f8a32');
          break;
        }
        case 'hole': {
          ellipse(lo, X + 8, Y + 8, 7.5, 6.5, '#3a2614'); ellipse(lo, X + 8, Y + 9, 6, 5, '#120a06');
          for (const [a, b] of [[1, 3], [14, 4], [3, 14], [13, 13]]) line(lo, X + 8, Y + 8, X + a, Y + b, '#6a4a2a');
          line(lo, X + 3, Y + 6, X + 11, Y + 12, '#4f8a32'); line(lo, X + 4, Y + 6, X + 12, Y + 12, '#2e6a1e');
          break;
        }
        case 'fridgeDown': {
          sh(2);
          rect(lo, X + 1, Y + 1, 30, 14, O); rect(lo, X + 2, Y + 2, 28, 12, '#e9e9e3'); rect(lo, X + 12, Y + 2, 1, 12, '#b9b9b2');
          rect(lo, X + 4, Y + 3, 4, 3, '#f2d13a'); line(lo, X + 16, Y + 4, X + 24, Y + 11, '#8a8a84');
          ellipse(lo, X + 26, Y + 14, 4, 1.5, '#c8a03a'); // wylany keczup… albo coś gorszego
          ellipse(lo, X + 22, Y + 15, 2.4, 1, '#b8322a');
          break;
        }
        case 'sofaRip': {
          sh(3);
          rect(lo, X, Y - 5, 48, 20, O); rect(lo, X + 1, Y - 4, 46, 7, '#5a6a8a'); rect(lo, X + 1, Y + 3, 46, 11, '#6a7a9a');
          for (const [a, b] of [[8, 4], [22, 6], [36, 2]]) { rect(lo, X + a, Y + b, 6, 5, '#e8e0c8'); px(lo, X + a + 2, Y + b + 1, '#ffffff'); }
          line(lo, X + 3, Y - 3, X + 16, Y + 12, '#2e6a1e'); line(lo, X + 30, Y - 4, X + 44, Y + 10, '#2e6a1e'); line(lo, X + 31, Y - 4, X + 45, Y + 10, '#4f9a3a');
          rect(lo, X + 40, Y + 6, 3, 5, '#a8a8a8'); // sprężyna
          break;
        }
        case 'tvBroken': {
          sh(2);
          rect(lo, X + 1, Y + 6, 30, 10, '#5a3d28'); rect(lo, X + 1, Y + 6, 30, 2, '#7a5a3f');
          rect(lo, X + 4, Y - 8, 24, 15, O); rect(lo, X + 5, Y - 7, 22, 12, '#2a2d38');
          for (const [a, b] of [[16, -1], [8, -6], [26, -5], [12, 4], [22, 3]]) line(lo, X + 16, Y - 1, X + a, Y + b, '#c8d8e8');
          rect(lo, X + 6, Y + 9, 8, 4, '#2a2a2e');
          break;
        }
        case 'bedBroken': {
          sh(2, 3);
          rect(lo, X + 1, Y, 30, 46, O); rect(lo, X + 2, Y + 1, 28, 44, '#7a5a3a');
          rect(lo, X + 3, Y + 2, 26, 10, '#d8d4c4'); rect(lo, X + 3, Y + 12, 26, 31, '#4d7a9a');
          line(lo, X + 2, Y + 24, X + 30, Y + 20, '#3a2614'); line(lo, X + 2, Y + 25, X + 30, Y + 21, '#120a06'); // złamana rama
          for (let i = 0; i < 6; i++) ellipse(lo, X + 6 + i * 4, Y + 30 + (i % 2) * 6, 3, 1.4, '#3e8a2a');
          rect(lo, X + 6, Y + 4, 8, 4, '#f4f0e0'); px(lo, X + 9, Y + 6, '#c03a3a');
          break;
        }
        case 'wardrobeDown': {
          sh(1, 2);
          rect(lo, X + 1, Y + 1, 14, 30, O); rect(lo, X + 2, Y + 2, 12, 28, '#8a5a32'); rect(lo, X + 2, Y + 15, 12, 1, '#5e3c20');
          line(lo, X + 3, Y + 4, X + 12, Y + 26, '#5e3c20');
          break;
        }
        case 'vinesF': {
          // gruba łodyga pełznąca po podłodze (dł. w kafelkach: o.len, kierunek o.dir 'h'|'v')
          const len = o.len || 3, hz = o.dir !== 'v';
          for (let i = 0; i < len * 16; i++) {
            const a = hz ? X + i : X + 8 + Math.sin(i / 4) * 3, b = hz ? Y + 8 + Math.sin(i / 4) * 3 : Y + i;
            ellipse(lo, a, b, 2.4, 2.4, '#1e4a16'); ellipse(lo, a, b - 0.6, 1.4, 1.4, '#3e8a2a');
            if (i % 9 === 4) { ellipse(lo, a + 3, b - 3, 3, 1.6, '#4f9a3a'); px(lo, a + 4, b - 3, '#2e6a1e'); }
          }
          break;
        }
        case 'crack': {
          let cx = X + 2, cy = Y + 3;
          for (let i = 0; i < 6; i++) { const nx = cx + 2 + Math.floor(H(x, i, 341) * 3), ny = cy + 1 + Math.floor(H(i, y, 342) * 3); line(lo, cx, cy, nx, ny, '#2a1a0e'); cx = nx; cy = ny; }
          break;
        }
        case 'leaves': {
          for (let i = 0; i < 7; i++) ellipse(lo, X + 2 + Math.floor(H(x, y * 7 + i, 351) * 12), Y + 2 + Math.floor(H(x * 7 + i, y, 352) * 12), 2, 1.1, H(i, x, 353) < 0.5 ? '#4f9a3a' : '#7a9a3a');
          break;
        }
        case 'boxesFlat': {
          for (const [ox, oy, c] of [[1, 3, '#d9c08a'], [6, 7, '#c9ad74'], [3, 10, '#d9c08a']]) { rect(lo, X + ox - 1, Y + oy - 1, 10, 6, O); rect(lo, X + ox, Y + oy, 8, 4, c); }
          rect(lo, X + 3, Y + 4, 4, 1, '#c23b3b');
          break;
        }
        case 'puddleIn': {
          ellipse(lo, X + 8, Y + 9, 7, 3.6, '#4a6a5a'); ellipse(lo, X + 6, Y + 8, 3, 1.2, '#8ab09a');
          break;
        }
        case 'shards': {
          for (let i = 0; i < 6; i++) { const a = X + 2 + Math.floor(H(x, i, 361) * 12), b = Y + 4 + Math.floor(H(i, y, 362) * 10); px(lo, a, b, '#c8e0f0'); px(lo, a + 1, b, '#ffffff'); }
          break;
        }
        case 'stain': ellipse(lo, X + 8, Y + 9, 6, 3, 'rgba(30,30,26,0.35)'); break;
        case 'fdrain': { ellipse(lo, X + 8, Y + 8, 3.5, 3.5, '#4a4a46'); for (let i = -2; i <= 2; i += 2) rect(lo, X + 6, Y + 8 + i, 5, 1, '#2a2a28'); break; }
        default: break;
      }
      void up;
    });
  },

  /** Przedmiot na tylnej ścianie (rząd y = rząd szczytu ściany + 1). */
  wallDeco(kind, x, y, o = {}) {
    this.obj(y + 1, (lo, up) => {
      const X = x * T, Y = y * T;
      switch (kind) {
        case 'pegboard': {
          rect(lo, X + 1, Y + 1, 30, 18, O); rect(lo, X + 2, Y + 2, 28, 16, '#c8a878');
          for (let j = 4; j < 18; j += 3) for (let i = 4; i < 30; i += 3) px(lo, X + i, Y + j, '#8a6a48');
          line(lo, X + 5, Y + 4, X + 5, Y + 14, '#6a4a2a'); rect(lo, X + 3, Y + 4, 5, 3, '#8a8c94'); // młotek
          line(lo, X + 11, Y + 4, X + 14, Y + 15, '#c8c8d0'); rect(lo, X + 10, Y + 3, 3, 3, '#e8c34a'); // klucz
          rect(lo, X + 18, Y + 4, 2, 11, '#6a4a2a'); for (let i = 0; i < 4; i++) rect(lo, X + 16 + i * 2, Y + 14, 1, 4, '#8a8c94'); // grabki
          ellipse(lo, X + 25, Y + 9, 3, 4, '#3a6a3a'); // zwinięty wąż
          break;
        }
        case 'pipes': {
          rect(lo, X, Y + 4, (o.w || 4) * T, 2, '#8a8c94'); rect(lo, X, Y + 8, (o.w || 4) * T, 2, '#b87a3a');
          for (let i = 0; i < (o.w || 4); i++) { rect(lo, X + i * T + 6, Y + 3, 2, 4, '#6a6c74'); }
          break;
        }
        case 'smallwin': {
          // piwniczne okienko pod sufitem, przez które wpada wieczorne światło
          rect(lo, X + 2, Y + 1, 12, 7, O); rect(lo, X + 3, Y + 2, 10, 5, '#6a8aa8'); rect(lo, X + 3, Y + 2, 10, 2, '#9ab8d0'); rect(lo, X + 7, Y + 2, 1, 5, O);
          break;
        }
        case 'frame': {
          rect(lo, X + 3, Y + 1, 10, 12, '#c8a050'); rect(lo, X + 4, Y + 2, 8, 10, '#f8f4e8');
          rect(lo, X + 5, Y + 4, 6, 1, '#8a8a8a'); rect(lo, X + 5, Y + 6, 5, 1, '#8a8a8a'); ellipse(lo, X + 8, Y + 9.5, 1.6, 1.6, '#d63a26');
          break;
        }
        case 'photo': {
          rect(lo, X + 2, Y + 2, 12, 9, '#2a2a30'); rect(lo, X + 3, Y + 3, 10, 7, '#8ac0e0'); rect(lo, X + 3, Y + 7, 10, 3, '#5a9a3a');
          ellipse(lo, X + 8, Y + 6, 1.4, 2, '#4a3426'); rect(lo, X + 7, Y + 7, 3, 2, '#8e2e3a');
          break;
        }
        case 'cellar': {
          // drzwi do piwnicy w tylnej ścianie (stalowe, z kłódką)
          rect(lo, X + 1, Y - 2, 14, 20, O); rect(lo, X + 2, Y - 1, 12, 19, '#6a6e76'); rect(lo, X + 2, Y - 1, 12, 2, '#8a8e96');
          for (const yy of [3, 9, 15]) rect(lo, X + 2, Y + yy, 12, 1, '#4a4e56');
          rect(lo, X + 10, Y + 7, 3, 3, '#c8a227'); rect(lo, X + 10, Y + 5, 3, 2, '#9a9aa0');
          rect(lo, X + 3, Y + 1, 7, 3, '#f4f0e0'); rect(lo, X + 4, Y + 2, 5, 1, '#c03a3a');
          break;
        }
        case 'vinesW': {
          // pnącza oplatające ścianę
          const w = (o.w || 3) * T;
          for (let i = 0; i < w; i++) { const yy = Y + 10 + Math.sin(i / 5 + x) * 6; ellipse(lo, X + i, yy, 1.6, 1.6, '#1e4a16'); px(lo, X + i, yy - 1, '#3e8a2a'); if (i % 11 === 3) ellipse(lo, X + i + 2, yy - 4, 3, 1.6, '#4f9a3a'); }
          for (let i = 6; i < w; i += 17) line(lo, X + i, Y + 4, X + i - 3, Y + 18, '#2e6a1e');
          break;
        }
        case 'bulb': {
          // goła żarówka na kablu (górna warstwa – wisi nad postaciami)
          line(up, X + 8, Y - 16, X + 8, Y + 3, '#2a2a2e');
          ellipse(up, X + 8, Y + 6, 3, 3.6, '#fff6c0'); rect(up, X + 7, Y + 2, 3, 2, '#8a8c94'); px(up, X + 7, Y + 5, '#ffffff');
          break;
        }
        default: break;
      }
    });
  },
});

export { Painter };
void shade;
