// Grafika rozdziału 2: zmutowany Zbyszek (wielki pomidor-potwór, klatki animacji), telewizor
// z kreskówką o kucykach, przedmioty (klucze, opryskiwacz, sól, spirytus, dziennik, korzenie).
import { makeCanvas, rect, px, ellipse, line, outline } from '../engine/pix.js';

// ---------------------------------------------------------------------------------------------
// narzędzia pikselowe
// ---------------------------------------------------------------------------------------------
/** Gruba linia: stemplowanie kółek wzdłuż odcinka. */
function thick(g, x0, y0, x1, y1, r, col) {
  const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0)));
  for (let i = 0; i <= n; i++) { const t = i / n; ellipse(g, x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, r, r, col); }
}
/** Krzywa kwadratowa grubości r. */
function vine(g, pts, r, col) {
  const [a, b, c] = pts;
  const n = 40;
  let px0 = a[0], py0 = a[1];
  for (let i = 1; i <= n; i++) {
    const t = i / n, u = 1 - t;
    const x = u * u * a[0] + 2 * u * t * b[0] + t * t * c[0], y = u * u * a[1] + 2 * u * t * b[1] + t * t * c[1];
    thick(g, px0, py0, x, y, r, col); px0 = x; py0 = y;
  }
}
function poly(g, pts, col) {
  g.fillStyle = col; g.beginPath(); g.moveTo(pts[0][0], pts[0][1]);
  for (const p of pts.slice(1)) g.lineTo(p[0], p[1]);
  g.closePath(); g.fill();
}
/** Usuwa półprzezroczyste piksele (ostre krawędzie po rysowaniu ścieżek). */
function harden(c) {
  const g = c.getContext('2d', { willReadFrequently: true });
  const im = g.getImageData(0, 0, c.width, c.height), d = im.data;
  for (let i = 3; i < d.length; i += 4) d[i] = d[i] > 110 ? 255 : 0;
  g.putImageData(im, 0, 0);
}

// ---------------------------------------------------------------------------------------------
// ZBYSZEK-POTWÓR: 80×96 na klatkę
//  0, 1 – oddech; 2 – ryk (ręce w górze); 3 – przeżuwa (nogi Ryukiego w paszczy);
//  4 – osłabiony (brązowieje); 5 – zwiędły (skurczony, leży na doniczce)
// ---------------------------------------------------------------------------------------------
export const MW = 80, MH = 96;
function monsterFrame(f) {
  const { c, g } = makeCanvas(MW, MH);
  const hurt = f === 4, dead = f === 5, roar = f === 2, chomp = f === 3;
  const b = f === 1 ? 1 : 0; // oddech: ramiona i głowa o piksel niżej
  const P = hurt
    ? { st: '#6a7a2a', stD: '#4a561a', stL: '#8a9a40', vein: '#3a3a10', tom: '#a8582a', tomD: '#74381a', tomL: '#d08850', leaf: '#7a7a2a' }
    : { st: '#3f8a2a', stD: '#24601a', stL: '#6abf3a', vein: '#1a4a12', tom: '#d63a26', tomD: '#9a1e14', tomL: '#ff7a5a', leaf: '#3e8a2a' };
  // korzenie rozpełzające się po podłodze
  for (const [x, y] of [[4, 94], [76, 93], [16, 95], [64, 95], [30, 95], [50, 95]]) vine(g, [[40, 88], [(40 + x) / 2, 90], [x, y]], 1.4, dead ? '#5a4a22' : '#4a5a22');
  // rozbita doniczka
  poly(g, [[25, 76], [55, 76], [52, 94], [28, 94]], '#b8623a');
  poly(g, [[44, 76], [55, 76], [52, 94], [45, 94]], '#8a4222');
  rect(g, 24, 75, 33, 3, '#d07a4a'); rect(g, 33, 75, 6, 3, '#00000000');
  g.clearRect(33, 75, 7, 4); g.clearRect(48, 82, 5, 6);
  line(g, 30, 78, 34, 86, '#6a3018'); line(g, 34, 86, 31, 92, '#6a3018'); line(g, 47, 79, 44, 88, '#6a3018');
  rect(g, 26, 76, 27, 2, '#4a3018'); // ziemia
  if (dead) {
    // zwiędły: skurczona łodyga opadła na doniczkę, mały pomarszczony owoc
    vine(g, [[40, 76], [36, 64], [22, 70]], 3, '#6a6a2a');
    vine(g, [[40, 76], [48, 66], [58, 72]], 2.4, '#7a6a2a');
    for (const [x, y] of [[20, 72], [26, 68], [56, 73], [50, 68], [44, 72]]) ellipse(g, x, y, 4, 2, '#8a7a2a');
    ellipse(g, 34, 70, 7, 6, '#8a4a22'); ellipse(g, 32, 68, 3, 2, '#a8683a');
    line(g, 29, 69, 31, 71, '#3a1a0a'); line(g, 31, 69, 29, 71, '#3a1a0a'); line(g, 36, 69, 38, 71, '#3a1a0a'); line(g, 38, 69, 36, 71, '#3a1a0a');
    rect(g, 31, 73, 5, 1, '#3a1a0a');
    harden(c); outline(c, '#141008');
    return c;
  }
  // skręcony pień
  for (let y = 56; y <= 78; y++) {
    const cx = 40 + Math.sin(y / 3.5) * 2, hw = 7 + (78 - y) / 9;
    rect(g, cx - hw, y, hw * 2, 1, P.st);
    rect(g, cx + hw * 0.3, y, hw * 0.7, 1, P.stD);
    if ((y + Math.floor(cx)) % 5 === 0) rect(g, cx - hw + 2, y, hw, 1, P.vein);
  }
  // tułów: szerokie barki, mięśnie piersi, brzuch
  poly(g, [[14, 36 + b], [66, 36 + b], [56, 50 + b], [50, 60], [30, 60], [24, 50 + b]], P.st);
  ellipse(g, 30, 46 + b, 11, 8, P.st); ellipse(g, 50, 46 + b, 11, 8, P.st);
  ellipse(g, 52, 47 + b, 8, 6, P.stD); ellipse(g, 27, 43 + b, 6, 4, P.stL);
  line(g, 40, 40 + b, 40, 58, P.vein);
  for (let i = 0; i < 3; i++) { ellipse(g, 36, 52 + i * 3 + b, 3, 1.4, P.stL); ellipse(g, 44, 52 + i * 3 + b, 3, 1.4, P.st); }
  for (const p of [[[20, 40], [24, 46], [22, 52]], [[58, 42], [56, 48]], [[34, 38], [30, 42]]]) { for (let i = 0; i < p.length - 1; i++) line(g, p[i][0], p[i][1] + b, p[i + 1][0], p[i + 1][1] + b, P.vein); }
  // ręce-pnącza z pięściami z liści
  const arm = (s) => {
    const sx = 40 + s * 25;
    if (roar) {
      vine(g, [[sx, 38], [sx + s * 10, 30], [sx + s * 9, 16]], 4.5, P.st);
      vine(g, [[sx + s * 9, 16], [sx + s * 8, 8], [sx + s * 4, 4]], 3.5, P.stD);
      ellipse(g, 40 + s * 30, 6, 7, 6, P.leaf); ellipse(g, 40 + s * 31, 5, 4, 3, P.stL);
    } else {
      vine(g, [[sx, 38 + b], [sx + s * 11, 46 + b], [sx + s * 12, 58]], 5, P.st);
      vine(g, [[sx + s * 12, 58], [sx + s * 12, 64], [sx + s * 10, 70]], 4, P.stD);
      ellipse(g, 40 + s * 34, 70, 7, 6, P.leaf); ellipse(g, 40 + s * 33, 68, 4, 3, P.stL);
      for (const [dx, dy] of [[-4, 4], [3, 5], [0, 7]]) ellipse(g, 40 + s * 34 + dx, 70 + dy, 2, 1.4, P.stD);
    }
    // kolce
    for (const k of [0, 1, 2]) { const ty = roar ? 30 - k * 8 : 44 + k * 8 + b; px(g, sx + s * (13 + (k % 2)), ty, '#d8e0a0'); px(g, sx + s * (14 + (k % 2)), ty - 1, '#d8e0a0'); }
  };
  arm(-1); arm(1);
  // małe pomidory na barkach
  for (const x of [18, 62]) { ellipse(g, x, 35 + b, 3.5, 3.5, P.tom); px(g, x - 1, 33 + b, P.tomL); }
  // głowa: wielki pomidor
  const hy = 24 + b;
  ellipse(g, 40, hy, 19, 16, P.tom);
  ellipse(g, 45, hy + 4, 15, 12, P.tomD); ellipse(g, 38, hy - 1, 15, 12, P.tom);
  ellipse(g, 32, hy - 7, 6, 4, P.tomL); ellipse(g, 30, hy - 8, 2.5, 1.5, '#ffd0c0');
  for (const x of [30, 50]) line(g, x, hy - 14, x + (x - 40) * 0.2, hy + 12, P.tomD);
  // pęknięcia
  line(g, 24, hy + 2, 27, hy + 5); line(g, 27, hy + 5, 25, hy + 8, P.tomD);
  line(g, 54, hy - 8, 51, hy - 5, '#6a0a0a');
  // korona z liści
  for (const [x, y] of [[26, hy - 18], [32, hy - 22], [40, hy - 23], [48, hy - 22], [54, hy - 18]]) thick(g, 40, hy - 14, x, y, 1.6, P.leaf);
  rect(g, 39, hy - 22, 3, 7, '#2e6a1e');
  // oczy: świecące szparki, ciężkie brwi
  for (const s of [-1, 1]) {
    const ex = 40 + s * 8, ey = hy - 3;
    if (hurt) { rect(g, ex - 3, ey, 7, 2, '#1a0a04'); px(g, ex, ey, '#a8a050'); continue; }
    poly(g, [[ex - 4 * s, ey - 2], [ex + 4 * s, ey + 1], [ex + 3 * s, ey + 3], [ex - 4 * s, ey + 2]], '#1a0a04');
    rect(g, ex - 1, ey, 2, 2, '#ffe84a'); px(g, ex, ey + 1, '#1a0a04');
    thick(g, ex - 5 * s, ey - 5, ex + 3 * s, ey - 2, 1, '#3a0a04');
  }
  // paszcza
  const my = hy + 6;
  if (roar) {
    ellipse(g, 40, my + 4, 12, 7, '#2a0606'); ellipse(g, 40, my + 8, 8, 3, '#8a1a2a');
    for (let i = 0; i < 7; i++) { const x = 30 + i * 3.3; poly(g, [[x - 1.4, my - 2], [x + 1.4, my - 2], [x, my + 2]], '#f0e6b8'); poly(g, [[x - 1.2, my + 10], [x + 1.2, my + 10], [x, my + 6]], '#e6d8a0'); }
  } else if (chomp) {
    // policzki wypchane, a z paszczy wystają nogi Ryukiego (beżowe spodnie, brązowe buty)
    ellipse(g, 26, my + 1, 5, 4, P.tom); ellipse(g, 54, my + 1, 5, 4, P.tom);
    rect(g, 30, my + 1, 20, 2, '#2a0606');
    for (let i = 0; i < 6; i++) poly(g, [[31 + i * 3.4, my + 1], [33 + i * 3.4, my + 1], [32 + i * 3.4, my + 3]], '#f0e6b8');
    thick(g, 50, my + 2, 60, my - 6, 1.6, '#cdb98e'); thick(g, 52, my + 3, 63, my - 2, 1.6, '#b8a478');
    rect(g, 59, my - 9, 4, 3, '#4a3020'); rect(g, 62, my - 5, 4, 3, '#4a3020');
  } else {
    rect(g, 28, my, 24, 4, '#2a0606');
    for (let i = 0; i < 7; i++) { const x = 29 + i * 3.4; poly(g, [[x - 1.4, my], [x + 1.4, my], [x, my + 3]], hurt ? '#c0b080' : '#f0e6b8'); }
    if (!hurt) { px(g, 33, my + 5, '#c8e8a0'); px(g, 33, my + 6, '#c8e8a0'); px(g, 47, my + 5, '#c8e8a0'); }
  }
  harden(c); outline(c, '#14200c');
  return c;
}

let MONSTER = null;
/** Obraz potwora: pasek klatek (imgFrame wybiera klatkę). Kafelek zaczepienia: środek podstawy. */
export function monsterImage() {
  if (MONSTER) return MONSTER;
  const n = 6, { c, g } = makeCanvas(MW * n, MH);
  for (let f = 0; f < n; f++) g.drawImage(monsterFrame(f), f * MW, 0);
  MONSTER = { c, w: MW, h: MH, ox: 8 - MW / 2, oy: 16 - MH + 2 };
  return MONSTER;
}

// ---------------------------------------------------------------------------------------------
// telewizor z kreskówką o kucykach (4 klatki): pastelowe niebo, tęcza, podskakujący kucyk
// ---------------------------------------------------------------------------------------------
function ponyScreen(g, X, Y, f) {
  const sky = ['#f6c8ec', '#d8c8f6', '#c8e4f6', '#f6dcc8'][f];
  rect(g, X, Y, 24, 15, sky);
  // tęcza
  ['#ff6a8a', '#ffb04a', '#fff06a', '#7ae08a', '#6ab0ff', '#b08aff'].forEach((col, i) => { for (let a = 0; a <= 24; a++) { const t = a / 24 * Math.PI; px(g, X + 12 + Math.cos(t) * (11 - i), Y + 13 - Math.sin(t) * (9 - i), col); } });
  rect(g, X, Y + 12, 24, 3, '#9ae07a');
  // kucyk: różowe ciało, fioletowa grzywa, wielkie oko
  const hop = [0, 1, 2, 1][f], kx = X + 6 + f, ky = Y + 7 - hop;
  ellipse(g, kx + 4, ky + 2, 4, 2.4, '#ffaad8');
  rect(g, kx + 1, ky + 3, 1, 3, '#ffaad8'); rect(g, kx + 6, ky + 3, 1, 3, '#ffaad8');
  ellipse(g, kx + 8, ky - 1, 2.6, 2.2, '#ffaad8');
  rect(g, kx + 6, ky - 3, 2, 4, '#a85ae8'); px(g, kx + 1, ky + 1, '#a85ae8'); px(g, kx, ky + 2, '#a85ae8');
  px(g, kx + 9, ky - 1, '#2a2a6a'); px(g, kx + 9, ky - 2, '#ffffff');
  // serduszka i iskierki
  for (const [hx, hy] of [[X + 19, Y + 3 + (f % 2)], [X + 3, Y + 2 + ((f + 1) % 2)]]) { px(g, hx, hy, '#ff4a8a'); px(g, hx + 2, hy, '#ff4a8a'); rect(g, hx, hy + 1, 3, 1, '#ff4a8a'); px(g, hx + 1, hy + 2, '#ff4a8a'); }
  if (f % 2) { px(g, X + 15, Y + 2, '#ffffff'); px(g, X + 16, Y + 6, '#ffffff'); }
}
function tvPony() {
  const n = 4, W = 32, Hh = 32, { c, g } = makeCanvas(W * n, Hh);
  for (let f = 0; f < n; f++) {
    const X = f * W;
    // szafka RTV
    rect(g, X + 1, 22, 30, 10, '#1d1416'); rect(g, X + 2, 23, 28, 8, '#6a4a32'); rect(g, X + 2, 23, 28, 2, '#8a6a48');
    rect(g, X + 4, 26, 10, 4, '#3a2a1e'); rect(g, X + 18, 26, 10, 4, '#3a2a1e'); px(g, X + 13, 28, '#c8a050'); px(g, X + 18, 28, '#c8a050');
    // telewizor kineskopowy
    rect(g, X + 2, 2, 28, 21, '#1d1416'); rect(g, X + 3, 3, 26, 19, '#3a3a42'); rect(g, X + 3, 3, 26, 2, '#55555e');
    ponyScreen(g, X + 4, 5, f);
    rect(g, X + 4, 5, 24, 1, 'rgba(255,255,255,0.25)');
    rect(g, X + 26, 19, 2, 2, '#c03a3a');
    line(g, X + 12, 2, X + 9, -2, '#1d1416'); line(g, X + 20, 2, X + 23, -2, '#1d1416');
  }
  return { c, w: W, h: Hh, ox: -8, oy: -16, frames: n, fps: 3 };
}

// ---------------------------------------------------------------------------------------------
// przedmioty leżące na mapie (16×16)
// ---------------------------------------------------------------------------------------------
function item(draw, out = '#1d1416') {
  const { c, g } = makeCanvas(16, 16);
  draw(g);
  outline(c, out);
  return { c, w: 16, h: 16, ox: 0, oy: 0 };
}
const ITEMS = {
  keys: () => item((g) => { ellipse(g, 6, 8, 3, 3, '#c8c8d0'); ellipse(g, 6, 8, 1.6, 1.6, '#00000000'); g.clearRect(5, 7, 3, 3); rect(g, 8, 8, 5, 1, '#d8b040'); rect(g, 11, 9, 1, 2, '#d8b040'); rect(g, 9, 9, 1, 1, '#d8b040'); rect(g, 7, 10, 1, 4, '#b8b8c0'); rect(g, 8, 13, 1, 1, '#b8b8c0'); rect(g, 3, 10, 3, 2, '#3a6fd1'); }),
  glasses: () => item((g) => { rect(g, 3, 8, 4, 3, '#26262c'); rect(g, 9, 8, 4, 3, '#26262c'); px(g, 4, 9, '#cde6f2'); px(g, 5, 9, '#cde6f2'); px(g, 10, 9, '#cde6f2'); px(g, 11, 9, '#cde6f2'); rect(g, 7, 8, 2, 1, '#26262c'); line(g, 6, 9, 11, 10, '#ffffff'); }),
  sprayer: () => item((g) => { ellipse(g, 7, 9, 4.5, 5.5, '#e8e8e0'); ellipse(g, 6, 8, 2, 3, '#ffffff'); rect(g, 3, 9, 9, 2, '#3f8a4a'); rect(g, 6, 2, 2, 3, '#3a3a42'); rect(g, 5, 2, 4, 1, '#c03a3a'); line(g, 11, 7, 14, 4, '#2a2a2e'); px(g, 14, 3, '#d8b040'); }),
  salt: () => item((g) => { rect(g, 3, 4, 10, 11, '#e8e2d0'); rect(g, 3, 4, 10, 2, '#c8c0a8'); rect(g, 4, 8, 8, 4, '#3a6fd1'); rect(g, 5, 9, 6, 1, '#ffffff'); rect(g, 5, 11, 4, 1, '#ffffff'); }),
  spirit: () => item((g) => { rect(g, 6, 2, 3, 3, '#e8e8e8'); rect(g, 5, 5, 5, 10, '#d8eef6'); rect(g, 5, 8, 5, 4, '#e8e0c0'); rect(g, 6, 9, 3, 1, '#c03a3a'); px(g, 6, 6, '#ffffff'); }),
  notebook: () => item((g) => { rect(g, 3, 3, 10, 12, '#3f7a4a'); rect(g, 4, 4, 8, 10, '#4f9a5a'); rect(g, 3, 3, 2, 12, '#2a5a32'); rect(g, 6, 6, 5, 1, '#d8e8c0'); rect(g, 6, 8, 4, 1, '#d8e8c0'); ellipse(g, 9, 11, 1.6, 1.6, '#d63a26'); }),
  nozzle: () => item((g) => { ellipse(g, 8, 9, 3.4, 3.4, '#7a5a1a'); ellipse(g, 8, 9, 2.4, 2.4, '#e8b84a'); px(g, 7, 8, '#fff1a8'); rect(g, 4, 9, 2, 2, '#c89a3a'); for (const [x, y] of [[7, 9], [9, 9], [8, 10]]) px(g, x, y, '#7a5a1a'); }),
  tomato: () => item((g) => { ellipse(g, 8, 10, 4.5, 4, '#d63a26'); ellipse(g, 9, 11, 3, 2.4, '#9a1e14'); ellipse(g, 7, 9, 3, 2.4, '#d63a26'); px(g, 6, 8, '#ffb8a0'); rect(g, 7, 5, 3, 2, '#3e8a2a'); px(g, 6, 6, '#3e8a2a'); px(g, 10, 6, '#3e8a2a'); px(g, 7, 10, '#1a0a04'); px(g, 10, 10, '#1a0a04'); rect(g, 7, 12, 4, 1, '#2a0606'); px(g, 8, 12, '#f0e6b8'); }),
  bottle_empty: () => item((g) => { rect(g, 7, 3, 2, 3, '#5a3412'); rect(g, 6, 6, 4, 8, '#6a3c14'); rect(g, 6, 9, 4, 3, '#e8d8a0'); }),
};

/** Korzeń-węzeł na podłodze (3 klatki pulsu) i wypalony korzeń. */
function rootBulb(dead) {
  const n = dead ? 1 : 3, { c, g } = makeCanvas(16 * n, 16);
  for (let f = 0; f < n; f++) {
    const X = f * 16, r = dead ? 4 : 4.5 + (f === 1 ? 0.8 : 0);
    for (const [x, y] of [[0, 4], [16, 6], [3, 15], [14, 15]]) line(g, X + 8, 10, X + x, y, dead ? '#3a2a14' : '#3e6a22');
    ellipse(g, X + 8, 10, r + 1, r, dead ? '#4a3a1a' : '#5aa83a');
    ellipse(g, X + 7, 9, r * 0.5, r * 0.4, dead ? '#5a4a2a' : '#9ae06a');
    if (!dead) { px(g, X + 8, 10, '#ffe84a'); if (f === 1) { px(g, X + 7, 10, '#ffe84a'); px(g, X + 9, 10, '#ffe84a'); } }
  }
  outline(c, '#14200c');
  return { c, w: 16, h: 16, ox: 0, oy: 0, frames: n, fps: 4 };
}

export function ch2Object(kind) {
  if (kind === 'monster') return monsterImage();
  if (kind === 'tv_pony') return tvPony();
  if (kind === 'root') return rootBulb(false);
  if (kind === 'root_dead') return rootBulb(true);
  if (ITEMS[kind]) return ITEMS[kind]();
  return null;
}

/** Pnącze uderzające z ziemi: rysowane na płótnie świata od korzenia do celu (z falowaniem). */
export function drawVine(g, x0, y0, x1, y1, t, hurt = false) {
  const mx = (x0 + x1) / 2 + Math.sin(t * 9) * 6, my = (y0 + y1) / 2 - 10 + Math.cos(t * 7) * 4;
  const seg = 18;
  const pts = [];
  for (let i = 0; i <= seg; i++) { const k = i / seg, u = 1 - k; pts.push([u * u * x0 + 2 * u * k * mx + k * k * x1, u * u * y0 + 2 * u * k * my + k * k * y1]); }
  const col = hurt ? ['#2a2a10', '#6a6a2a', '#8a8a40'] : ['#14300c', '#3e8a2a', '#6abf3a'];
  for (const [w, c] of [[5, col[0]], [3, col[1]], [1, col[2]]]) {
    g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (const p of pts) g.lineTo(p[0], p[1]); g.stroke();
  }
  // liście i kolce wzdłuż pnącza
  for (let i = 3; i < seg; i += 4) { const [x, y] = pts[i]; g.fillStyle = col[1]; g.beginPath(); g.ellipse(x + 3, y - 2, 3, 1.5, 0.6, 0, 7); g.fill(); }
}
