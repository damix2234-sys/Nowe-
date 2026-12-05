// Postacie (arkusze 3 klatki × 4 kierunki, klatka 24×32), portrety do rozmów (48×48), dymki, czcionka pikselowa, logo.
import { makeCanvas, rect, px, ellipse, outline, shade, flipH } from '../engine/pix.js';

const FW = 24, FH = 32;
const OUT = '#20151a';

// ---------------------------------------------------------------------------------------------
// palety
// ---------------------------------------------------------------------------------------------
const PAL = {
  blazer: {
    skin: '#f2c8a2', skinD: '#d9a27c', skinL: '#ffe0c4', stub: '#c99877',
    hair: '#f2d064', hairD: '#c9a03a', hairL: '#fff1a8',
    shirt: '#f4f3ee', shirtD: '#c9c8c0', stain: '#c9782a', stain2: '#a84a2a',
    shorts: '#727a88', shortsD: '#575d69', flip: '#3b6fd1', eye: '#2a1a14', mouth: '#9a4f3c',
  },
  ryuki: {
    skin: '#ecc59d', skinD: '#cf9e74', skinL: '#ffdcbc',
    hair: '#23202b', hairD: '#141219', hairL: '#4a4658',
    robe: '#33467a', robeD: '#243359', robeL: '#4d64a3', under: '#efeee6',
    pants: '#2b3a63', pantsD: '#1f2a49', boots: '#2e2e33', bootsL: '#4a4a52',
    glass: '#cbeaff', frame: '#1b1b20', eye: '#1a1414', mouth: '#7c4334',
  },
};

export { buildSheet, hotdogImage } from './sprites.js';

// ---------------------------------------------------------------------------------------------
// portrety 48×48 z minami
// ---------------------------------------------------------------------------------------------
function blazerFace(g, mood) {
  const P = PAL.blazer;
  // tło: włosy za głową
  ellipse(g, 24, 22, 19, 18, P.hair);
  rect(g, 5, 22, 10, 24, P.hair); rect(g, 33, 22, 10, 24, P.hair);
  for (let i = 0; i < 10; i++) { rect(g, 5 + i, 44 + (i % 3), 1, 3, P.hair); rect(g, 33 + i, 44 + ((i + 1) % 3), 1, 3, P.hair); }
  // ramiona i podkoszulek
  ellipse(g, 24, 50, 22, 9, P.skin);
  rect(g, 14, 42, 20, 8, P.shirt); ellipse(g, 24, 46, 11, 5, P.shirt);
  rect(g, 14, 38, 3, 6, P.shirt); rect(g, 31, 38, 3, 6, P.shirt);
  ellipse(g, 20, 45, 2.4, 1.6, P.stain);
  // szyja i twarz (pucołowata, podwójny podbródek)
  rect(g, 18, 33, 12, 7, P.skinD);
  ellipse(g, 24, 25, 12.5, 13, P.skin);
  ellipse(g, 24, 36, 8.5, 3.2, P.skinD); ellipse(g, 24, 35, 8, 2.6, P.skin);
  ellipse(g, 13, 26, 2, 3.4, P.skinD); ellipse(g, 35, 26, 2, 3.4, P.skinD);
  // zarost
  for (const [x, y] of [[17, 31], [19, 33], [22, 34], [25, 34], [28, 33], [30, 31], [16, 29], [32, 29], [20, 35], [27, 35], [23, 36]]) px(g, x, y, P.stub);
  // grzywka: tłuste pasma
  ellipse(g, 24, 14, 13, 7, P.hair);
  for (const [x, w, d] of [[11, 4, 9], [15, 3, 7], [19, 3, 5], [26, 3, 6], [29, 4, 8], [33, 4, 10]]) rect(g, x, 13, w, d, P.hair);
  for (const x of [14, 18, 28, 32]) rect(g, x, 13, 1, 6, P.hairD);
  rect(g, 17, 9, 8, 1, P.hairL); rect(g, 27, 10, 4, 1, P.hairL);
  // nos
  rect(g, 23, 25, 2, 4, P.skinD); px(g, 22, 28, P.skinD); px(g, 25, 28, P.skinD);
  const eyeL = 18, eyeR = 30, ey = 23;
  const brow = (dx, dy, tilt) => { for (let i = 0; i < 5; i++) px(g, dx - 2 + i, dy + Math.round((i - 2) * tilt), P.hairD); };
  if (mood === 'happy') {
    for (const ex of [eyeL, eyeR]) { px(g, ex - 2, ey + 1, P.eye); px(g, ex - 1, ey, P.eye); px(g, ex, ey, P.eye); px(g, ex + 1, ey + 1, P.eye); }
    brow(eyeL, ey - 4, -0.2); brow(eyeR, ey - 4, 0.2);
    rect(g, 19, 30, 10, 2, P.mouth); rect(g, 20, 32, 8, 1, P.mouth); rect(g, 20, 30, 8, 1, '#ffffff');
  } else if (mood === 'shock' || mood === 'scared') {
    for (const ex of [eyeL, eyeR]) { rect(g, ex - 2, ey - 1, 4, 4, '#ffffff'); rect(g, ex - 1, ey, 2, 2, P.eye); }
    brow(eyeL, ey - 5, 0.3); brow(eyeR, ey - 5, -0.3);
    ellipse(g, 24, 32, 2.6, 2.6, P.mouth); ellipse(g, 24, 32.5, 1.4, 1.4, '#4a2018');
    if (mood === 'scared') { ellipse(g, 37, 16, 1.6, 2.4, '#8fd0ff'); px(g, 37, 13, '#8fd0ff'); px(g, 36, 16, '#ffffff'); }
  } else if (mood === 'sly') {
    rect(g, eyeL - 2, ey + 1, 4, 1, P.eye); rect(g, eyeR - 2, ey, 4, 2, P.eye);
    brow(eyeL, ey - 3, 0); brow(eyeR, ey - 5, -0.4);
    for (let i = 0; i < 8; i++) px(g, 20 + i, 31 - (i > 4 ? i - 4 : 0), P.mouth);
  } else if (mood === 'sad') {
    rect(g, eyeL - 2, ey + 1, 4, 1, P.eye); rect(g, eyeR - 2, ey + 1, 4, 1, P.eye);
    brow(eyeL, ey - 3, 0.4); brow(eyeR, ey - 3, -0.4);
    for (let i = 0; i < 8; i++) px(g, 20 + i, 31 + (i === 0 || i === 7 ? 1 : 0), P.mouth);
  } else {
    // zwyczajnie: zaspane, przymknięte oczy
    rect(g, eyeL - 2, ey, 4, 2, P.eye); rect(g, eyeR - 2, ey, 4, 2, P.eye);
    rect(g, eyeL - 2, ey - 1, 4, 1, P.skinD); rect(g, eyeR - 2, ey - 1, 4, 1, P.skinD);
    brow(eyeL, ey - 3, 0); brow(eyeR, ey - 3, 0);
    rect(g, 20, 31, 8, 1, P.mouth);
  }
}

function ryukiFace(g, mood) {
  const P = PAL.ryuki;
  // ramiona: strój samue
  ellipse(g, 24, 50, 21, 9, P.robe);
  for (let i = 0; i < 9; i++) { px(g, 18 + i, 40 + i, P.robeL); px(g, 30 - i, 40 + i, P.robeD); }
  rect(g, 21, 40, 6, 6, P.under);
  rect(g, 20, 33, 8, 8, P.skinD);
  // twarz
  ellipse(g, 24, 24, 11, 13, P.skin);
  ellipse(g, 13.5, 25, 1.8, 3, P.skinD); ellipse(g, 34.5, 25, 1.8, 3, P.skinD);
  // włosy: gładko zaczesane, kok na czubku
  ellipse(g, 24, 13, 12.5, 7, P.hair);
  rect(g, 12, 13, 3, 9, P.hair); rect(g, 33, 13, 3, 9, P.hair);
  ellipse(g, 24, 4, 4.5, 3.5, P.hair); rect(g, 22, 7, 4, 2, '#c23b3b');
  for (const x of [17, 21, 27, 31]) rect(g, x, 9, 1, 6, P.hairL);
  // nos, wąsik
  rect(g, 23, 24, 2, 5, P.skinD);
  rect(g, 20, 31, 3, 1, P.hair); rect(g, 25, 31, 3, 1, P.hair);
  const angry = mood === 'angry' || mood === 'furious';
  if (mood === 'furious') { ellipse(g, 24, 27, 9, 7, '#f0a080'); ellipse(g, 24, 25, 8, 4, P.skin); }
  // okulary okrągłe
  for (const ex of [18, 30]) {
    ellipse(g, ex, 23, 4.2, 3.8, P.frame); ellipse(g, ex, 23, 3.2, 2.8, mood === 'furious' ? '#ffffff' : P.glass);
    if (mood !== 'furious') { if (angry) { rect(g, ex - 2, 23, 4, 1, P.eye); } else { rect(g, ex - 1, 22, 2, 2, P.eye); } px(g, ex - 2, 21, '#ffffff'); }
  }
  rect(g, 22, 22, 4, 1, P.frame);
  // brwi
  if (angry) { for (let i = 0; i < 5; i++) { px(g, 14 + i, 16 + Math.round(i * 0.6), P.hairD); px(g, 34 - i, 16 + Math.round(i * 0.6), P.hairD); } }
  else if (mood === 'sus') { rect(g, 15, 18, 5, 1, P.hairD); for (let i = 0; i < 5; i++) px(g, 28 + i, 16 + (i < 2 ? 1 : 0), P.hairD); }
  else { rect(g, 15, 17, 6, 1, P.hairD); rect(g, 27, 17, 6, 1, P.hairD); }
  // usta
  if (mood === 'furious') { ellipse(g, 24, 34, 4.2, 2.6, '#4a1a14'); rect(g, 21, 32, 6, 1, '#ffffff'); rect(g, 21, 35, 6, 1, '#ffffff'); }
  else if (mood === 'angry') { rect(g, 20, 33, 8, 2, '#ffffff'); rect(g, 20, 33, 8, 1, P.mouth); for (const x of [22, 24, 26]) px(g, x, 34, P.mouth); }
  else if (mood === 'calm') { for (let i = 0; i < 6; i++) px(g, 21 + i, 33 + (i === 0 || i === 5 ? -1 : 0), P.mouth); }
  else rect(g, 21, 33, 6, 1, P.mouth);
  if (angry) { // pulsująca żyłka
    const V = '#d6283a';
    px(g, 35, 10, V); px(g, 37, 10, V); px(g, 36, 11, V); px(g, 35, 12, V); px(g, 37, 12, V);
  }
}

const FACES = {
  blazer: (g) => blazerFace(g, 'normal'), blazer_happy: (g) => blazerFace(g, 'happy'), blazer_shock: (g) => blazerFace(g, 'shock'),
  blazer_scared: (g) => blazerFace(g, 'scared'), blazer_sly: (g) => blazerFace(g, 'sly'), blazer_sad: (g) => blazerFace(g, 'sad'),
  ryuki: (g) => ryukiFace(g, 'normal'), ryuki_calm: (g) => ryukiFace(g, 'calm'), ryuki_sus: (g) => ryukiFace(g, 'sus'),
  ryuki_angry: (g) => ryukiFace(g, 'angry'), ryuki_furious: (g) => ryukiFace(g, 'furious'),
};

export function buildFace(name, { withBg = true } = {}) {
  const f = FACES[name];
  if (!f) return null;
  const { c, g } = makeCanvas(48, 48);
  if (!withBg) { f(g); outline(c, OUT); return c; }
  // tło portretu
  const bg = name.startsWith('ryuki') ? ['#3b2a4a', '#5a3d6a'] : ['#2a3b5a', '#3d5a7a'];
  rect(g, 0, 0, 48, 48, bg[0]);
  for (let y = 0; y < 48; y += 2) rect(g, 0, y, 48, 1, bg[1]);
  const { c: c2, g: g2 } = makeCanvas(48, 48);
  f(g2);
  outline(c2, OUT);
  g.drawImage(c2, 0, 0);
  return c;
}

// ---------------------------------------------------------------------------------------------
// czcionka pikselowa 5×7 (wielkie litery, cyfry, polskie znaki z akcentem)
// ---------------------------------------------------------------------------------------------
const GLYPHS = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'], B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  C: ['01110', '10001', '10000', '10000', '10000', '10001', '01110'], D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'], F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  G: ['01110', '10001', '10000', '10111', '10001', '10001', '01111'], H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  I: ['01110', '00100', '00100', '00100', '00100', '00100', '01110'], J: ['00111', '00010', '00010', '00010', '10010', '10010', '01100'],
  K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'], L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'], N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'], P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  Q: ['01110', '10001', '10001', '10001', '10101', '10010', '01101'], R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'], T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'], V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  W: ['10001', '10001', '10001', '10101', '10101', '10101', '01010'], X: ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
  Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'], Z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
  0: ['01110', '10011', '10101', '10101', '11001', '10001', '01110'], 1: ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  2: ['01110', '10001', '00001', '00010', '00100', '01000', '11111'], 3: ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
  '!': ['00100', '00100', '00100', '00100', '00100', '00000', '00100'], '?': ['01110', '10001', '00001', '00010', '00100', '00000', '00100'],
  '.': ['00000', '00000', '00000', '00000', '00000', '00000', '00100'], ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000'],
  '-': ['00000', '00000', '00000', '01110', '00000', '00000', '00000'],
};
const ACCENT = { Ó: 'O', Ś: 'S', Ć: 'C', Ń: 'N', Ź: 'Z' };
const TAIL = { Ą: 'A', Ę: 'E' };

/** Tekst pikselowy na płótnie świata (napisy nad głowami). */
export function pixelText(g, text, x, y, col = '#ffffff', out = '#1d1416', scale = 1) {
  const chars = [...text.toUpperCase()];
  const w = chars.length * 6 * scale - scale;
  let cx = Math.round(x - w / 2);
  const draw = (gx, gy, c) => { g.fillStyle = c; g.fillRect(gx, gy, scale, scale); };
  for (const ch0 of chars) {
    let ch = ch0, acc = false, tail = false, dot = false;
    if (ACCENT[ch]) { acc = true; ch = ACCENT[ch]; }
    if (TAIL[ch]) { tail = true; ch = TAIL[ch]; }
    if (ch === 'Ż') { dot = true; ch = 'Z'; }
    if (ch === 'Ł') ch = 'L';
    const gl = GLYPHS[ch] || GLYPHS['?'];
    // obrys
    for (let j = -1; j <= 7; j++) for (let i = -1; i <= 5; i++) {
      let on = false;
      for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) { const r = gl[j + b]; if (r && r[i + a] === '1') on = true; }
      if (on) draw(cx + i * scale, y + j * scale, out);
    }
    for (let j = 0; j < 7; j++) for (let i = 0; i < 5; i++) if (gl[j][i] === '1') draw(cx + i * scale, y + j * scale, col);
    if (acc) { draw(cx + 2 * scale, y - 2 * scale, col); draw(cx + 3 * scale, y - 3 * scale, col); }
    if (dot) draw(cx + 2 * scale, y - 2 * scale, col);
    if (tail) { draw(cx + 3 * scale, y + 7 * scale, col); draw(cx + 4 * scale, y + 8 * scale, col); }
    if (ch0 === 'Ł') { draw(cx + 1 * scale, y + 3 * scale, col); draw(cx + 2 * scale, y + 2 * scale, col); }
    cx += 6 * scale;
  }
}

// ---------------------------------------------------------------------------------------------
// dymki nad głowami (styl RPG Makera)
// ---------------------------------------------------------------------------------------------
export function drawBalloon(g, b, x, y) {
  const k = Math.min(1, b.t / 0.12);
  const s = 0.6 + 0.4 * k;
  const w = Math.round(14 * s), h = Math.round(12 * s);
  const bx = x - Math.floor(w / 2), by = y - h - 2;
  g.fillStyle = '#1d1416'; g.fillRect(bx - 1, by, w + 2, h); g.fillRect(bx, by - 1, w, h + 2);
  g.fillStyle = '#ffffff'; g.fillRect(bx, by, w, h);
  g.fillStyle = '#1d1416'; g.fillRect(x - 1, by + h + 1, 3, 1); g.fillRect(x, by + h + 2, 1, 1);
  g.fillStyle = '#ffffff'; g.fillRect(x - 1, by + h, 2, 1);
  if (k < 1) return;
  const cx = x, cy = by + Math.floor(h / 2);
  const P = (c, pts) => { g.fillStyle = c; for (const [i, j] of pts) g.fillRect(cx + i, cy + j, 1, 1); };
  const blink = Math.floor(b.t * 8) % 2;
  switch (b.type) {
    case 'alert': P('#e02424', [[0, -4], [0, -3], [0, -2], [0, -1], [0, 0], [0, 2], [1, -4], [1, -3], [1, -2], [1, -1], [1, 0], [1, 2]]); break;
    case 'question': P('#2a6fd6', [[-1, -4], [0, -5], [1, -5], [2, -4], [2, -3], [1, -2], [0, -1], [0, 0], [0, 2]]); break;
    case 'dots': { const n = 1 + Math.floor(b.t * 4) % 3; for (let i = 0; i < n; i++) P('#1d1416', [[-3 + i * 3, 1]]); break; }
    case 'anger': P(blink ? '#e02424' : '#ff5a5a', [[-3, -3], [-2, -2], [-1, -3], [2, -3], [3, -2], [2, -1], [-3, 2], [-2, 1], [-1, 2], [2, 2], [3, 1], [2, 0]]); break;
    case 'heart': P('#e8457c', [[-3, -2], [-2, -3], [-1, -2], [0, -1], [1, -2], [2, -3], [3, -2], [-3, -1], [-2, -2], [-2, -1], [-1, -1], [1, -1], [2, -2], [2, -1], [3, -1], [-2, 0], [-1, 0], [0, 0], [1, 0], [2, 0], [-1, 1], [0, 1], [1, 1], [0, 2]]); break;
    case 'sweat': P('#3d8fe0', [[2, -4], [1, -3], [2, -3], [1, -2], [2, -2], [3, -2], [1, -1], [2, -1], [3, -1], [2, 0]]); P('#1d1416', [[-3, 0], [-2, 0], [-1, 0]]); break;
    case 'idea': P('#f2c500', [[0, -4], [-1, -3], [0, -3], [1, -3], [-1, -2], [0, -2], [1, -2], [0, -1]]); P('#8a8a8a', [[-1, 0], [0, 0], [1, 0], [0, 1]]); break;
    case 'music': P('#2a6fd6', [[1, -4], [2, -4], [1, -3], [1, -2], [1, -1], [0, 0], [1, 0], [-1, 0], [0, 1]]); break;
    default: break;
  }
}

export function drawLabel(g, l, x, y) {
  const k = Math.min(1, l.t / 0.1);
  if (k < 1) return;
  pixelText(g, l.text, x, y - 8 - Math.round(Math.sin(l.t * 10) * 1), l.col || '#ffffff');
}

/** Logo gry: duże litery pikselowe z cieniem i złotym gradientem. */
export function drawLogo(G, cx, cy, size, t = 0) {
  const text = 'BLAZER';
  const sc = Math.max(2, Math.round(size / 9));
  const w = text.length * 6 * sc - sc;
  const x0 = Math.round(cx - w / 2), y0 = Math.round(cy - 3.5 * sc);
  G.save();
  for (let i = 0; i < text.length; i++) {
    const gl = GLYPHS[text[i]];
    const bounce = Math.round(Math.sin(t / 20 + i * 0.7) * sc * 0.4);
    const ox = x0 + i * 6 * sc, oy = y0 + bounce;
    // cień i obrys
    for (let j = 0; j < 7; j++) for (let k2 = 0; k2 < 5; k2++) if (gl[j][k2] === '1') {
      G.fillStyle = '#1a0f0a'; G.fillRect(ox + k2 * sc - sc * 0.5, oy + j * sc + sc * 0.9, sc * 2, sc * 2);
    }
    for (let j = 0; j < 7; j++) for (let k2 = 0; k2 < 5; k2++) if (gl[j][k2] === '1') {
      const v = j / 6;
      G.fillStyle = v < 0.3 ? '#fff4b0' : v < 0.6 ? '#f2c94c' : '#d18a1f';
      G.fillRect(ox + k2 * sc, oy + j * sc, sc, sc);
    }
  }
  G.restore();
}
