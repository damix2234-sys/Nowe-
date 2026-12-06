// Portrety do rozmów w wysokiej rozdzielczości (256×256), rysowane wektorowo: gładkie krzywe,
// cieniowanie komórkowe (cel shading), wyraźne kontury, odblaski. Układ współrzędnych 0–100.
// Postacie: Blazer, Ryuki, Rudy; każda z kilkoma minami.

const SIZE = 256;

// ---------------------------------------------------------------------------------------------
// narzędzia
// ---------------------------------------------------------------------------------------------
function curve(g, pts, closed = true) {
  const n = pts.length;
  g.beginPath();
  if (n < 3) { g.moveTo(...pts[0]); for (const p of pts.slice(1)) g.lineTo(...p); if (closed) g.closePath(); return; }
  const P = (i) => (closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))]);
  g.moveTo(...pts[0]);
  const last = closed ? n : n - 1;
  for (let i = 0; i < last; i++) {
    const p0 = P(i - 1), p1 = P(i), p2 = P(i + 1), p3 = P(i + 2);
    g.bezierCurveTo(p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6, p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6, p2[0], p2[1]);
  }
  if (closed) g.closePath();
}
const OL = '#2a1810';
function shape(g, pts, fill, { line = OL, lw = 1.1, closed = true } = {}) {
  curve(g, pts, closed);
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (line) { g.strokeStyle = line; g.lineWidth = lw; g.lineJoin = 'round'; g.lineCap = 'round'; g.stroke(); }
}
function stroke(g, pts, col = OL, lw = 1, closed = false) { curve(g, pts, closed); g.strokeStyle = col; g.lineWidth = lw; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke(); }
function ell(g, x, y, rx, ry, fill, line = OL, lw = 1, rot = 0) {
  g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (line) { g.strokeStyle = line; g.lineWidth = lw; g.stroke(); }
}
/** Cień wewnątrz kształtu: rysunek fn przycięty do ścieżki pts. */
function inside(g, pts, fn) { g.save(); curve(g, pts); g.clip(); fn(); g.restore(); }
function rng(seed) { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647); }

let NOBG = false;
function background(g, c1, c2, accent) {
  if (NOBG) return;
  const gr = g.createLinearGradient(0, 0, 0, 100);
  gr.addColorStop(0, c1); gr.addColorStop(1, c2);
  g.fillStyle = gr; g.fillRect(0, 0, 100, 100);
  g.globalAlpha = 0.12; g.fillStyle = accent;
  for (let i = -100; i < 100; i += 7) { g.beginPath(); g.moveTo(i, 100); g.lineTo(i + 100, 0); g.lineTo(i + 103, 0); g.lineTo(i + 3, 100); g.fill(); }
  g.globalAlpha = 1;
  const rg = g.createRadialGradient(50, 40, 10, 50, 50, 75);
  rg.addColorStop(0, 'rgba(255,255,255,0.18)'); rg.addColorStop(1, 'rgba(0,0,0,0.25)');
  g.fillStyle = rg; g.fillRect(0, 0, 100, 100);
}

// ---------------------------------------------------------------------------------------------
// oczy, brwi, usta (wspólne)
// ---------------------------------------------------------------------------------------------
/** Oko: e = { open (0–1), iris, look [dx,dy], shape: 'normal'|'happy'|'closed'|'wide'|'angry'|'spiral', lid }. */
function eye(g, x, y, side, e) {
  const w = e.w || 5.2, h = (e.h || 3.6);
  if (e.shape === 'happy') { stroke(g, [[x - w, y + 1], [x, y - 2.2], [x + w, y + 1]], OL, 1.5); return; }
  if (e.shape === 'closed') { stroke(g, [[x - w, y], [x, y + 1.6], [x + w, y]], OL, 1.4); return; }
  if (e.shape === 'x') { stroke(g, [[x - 3, y - 3], [x + 3, y + 3]], OL, 1.6); stroke(g, [[x + 3, y - 3], [x - 3, y + 3]], OL, 1.6); return; }
  if (e.shape === 'spiral') {
    g.beginPath(); for (let a = 0; a < 14; a += 0.3) { const r = a * 0.32; g.lineTo(x + Math.cos(a + side) * r, y + Math.sin(a + side) * r * 0.8); }
    g.strokeStyle = OL; g.lineWidth = 0.9; g.stroke(); return;
  }
  const open = e.open ?? 1;
  const hh = h * open * (e.shape === 'wide' ? 1.35 : 1);
  const tilt = e.shape === 'angry' ? -side * 1.6 : e.shape === 'sad' ? side * 1.2 : 0;
  // biało oka
  const top = [[x - w, y + 0.4 + tilt * 0.6], [x - w * 0.4, y - hh - tilt * 0.2], [x + w * 0.45, y - hh + tilt * 0.3], [x + w, y + 0.2 - tilt * 0.6]];
  const bot = [[x + w * 0.6, y + hh * 0.75], [x - w * 0.5, y + hh * 0.8]];
  const pts = [...top, ...bot];
  shape(g, pts, '#fbf8f2', { line: null });
  inside(g, pts, () => {
    const [lx, ly] = e.look || [0, 0];
    const r = Math.min(3.1, h * (e.shape === 'wide' ? 0.62 : 0.85));
    ell(g, x + lx, y + ly, r, r, e.iris, null);
    ell(g, x + lx, y + ly + r * 0.3, r * 0.75, r * 0.6, shadeC(e.iris, -0.25), null);
    ell(g, x + lx, y + ly, r * (e.shape === 'wide' ? 0.35 : 0.5), r * (e.shape === 'wide' ? 0.35 : 0.5), '#120a08', null);
    ell(g, x + lx - r * 0.35, y + ly - r * 0.4, r * 0.28, r * 0.28, '#ffffff', null);
    // cień powieki
    g.fillStyle = 'rgba(120,60,40,0.25)'; g.fillRect(x - w - 1, y - hh - 1, w * 2 + 2, hh * 0.55);
    if (e.lid) { g.fillStyle = e.lid; curve(g, [[x - w - 1, y - hh - 2], [x + w + 1, y - hh - 2], [x + w + 1, y - hh + e.lidH], [x - w - 1, y - hh + e.lidH + tilt * 0.5]]); g.fill(); }
  });
  // górna powieka i rzęsy
  stroke(g, top, OL, 1.5);
  stroke(g, bot.concat([top[0]]), 'rgba(42,24,16,0.55)', 0.7);
  if (e.lid) stroke(g, [[x - w, y - hh + e.lidH + tilt * 0.5], [x + w, y - hh + e.lidH]], OL, 1.1);
}
function shadeC(hex, k) {
  const n = parseInt(hex.slice(1), 16); let r = n >> 16, gg = (n >> 8) & 255, b = n & 255;
  const f = (v) => Math.max(0, Math.min(255, Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k)));
  return `rgb(${f(r)},${f(gg)},${f(b)})`;
}
function brow(g, x, y, side, { tilt = 0, col = OL, w = 6, lw = 2, arch = 1 }) {
  const t = tilt * side;
  stroke(g, [[x - w * side, y + 0.5 + t], [x, y - arch - 0.2], [x + w * side, y + 0.5 - t]], col, lw);
}
function mouth(g, x, y, type, { w = 6, lip = '#a8503e', inner = '#5a1e18' } = {}) {
  switch (type) {
    case 'smile': stroke(g, [[x - w, y - 1], [x, y + 1.8], [x + w, y - 1]], OL, 1.3); break;
    case 'grin': shape(g, [[x - w, y - 1.5], [x, y - 0.6], [x + w, y - 1.5], [x + w * 0.6, y + 3], [x, y + 4.2], [x - w * 0.6, y + 3]], inner, { lw: 1.2 });
      inside(g, [[x - w, y - 1.5], [x, y - 0.6], [x + w, y - 1.5], [x + w * 0.6, y + 3], [x, y + 4.2], [x - w * 0.6, y + 3]], () => { g.fillStyle = '#ffffff'; g.fillRect(x - w, y - 2, w * 2, 2.4); g.fillStyle = '#d0605a'; ell(g, x, y + 4, w * 0.5, 1.6, '#d0605a', null); }); break;
    case 'open': shape(g, [[x - w * 0.55, y - 1], [x, y - 1.8], [x + w * 0.55, y - 1], [x + w * 0.5, y + 3], [x, y + 4.6], [x - w * 0.5, y + 3]], inner, { lw: 1.2 });
      inside(g, [[x - w * 0.55, y - 1], [x, y - 1.8], [x + w * 0.55, y - 1], [x + w * 0.5, y + 3], [x, y + 4.6], [x - w * 0.5, y + 3]], () => ell(g, x, y + 4, w * 0.4, 1.8, '#d0605a', null)); break;
    case 'shout': shape(g, [[x - w, y - 2], [x, y - 3], [x + w, y - 2], [x + w * 0.8, y + 4], [x, y + 6.5], [x - w * 0.8, y + 4]], inner, { lw: 1.3 });
      inside(g, [[x - w, y - 2], [x, y - 3], [x + w, y - 2], [x + w * 0.8, y + 4], [x, y + 6.5], [x - w * 0.8, y + 4]], () => { g.fillStyle = '#ffffff'; g.fillRect(x - w, y - 3, w * 2, 2); g.fillRect(x - w, y + 4.6, w * 2, 2); }); break;
    case 'frown': stroke(g, [[x - w, y + 1.5], [x, y - 0.8], [x + w, y + 1.5]], OL, 1.3); break;
    case 'smirk': stroke(g, [[x - w, y + 0.3], [x + w * 0.2, y + 0.6], [x + w, y - 1.8]], OL, 1.3); break;
    case 'wavy': stroke(g, [[x - w, y], [x - w * 0.5, y - 1], [x, y], [x + w * 0.5, y - 1], [x + w, y]], OL, 1.2); break;
    case 'teeth': shape(g, [[x - w, y - 1.6], [x + w, y - 1.6], [x + w, y + 1.8], [x - w, y + 1.8]], '#ffffff', { lw: 1.2 });
      for (let i = -2; i <= 2; i++) stroke(g, [[x + i * w * 0.38, y - 1.6], [x + i * w * 0.38, y + 1.8]], 'rgba(42,24,16,0.6)', 0.5);
      stroke(g, [[x - w, y + 0.1], [x + w, y + 0.1]], 'rgba(42,24,16,0.6)', 0.5); break;
    case 'chew': shape(g, [[x - w * 0.7, y - 1], [x, y - 2], [x + w * 0.7, y - 1], [x + w * 0.6, y + 1.5], [x - w * 0.6, y + 1.5]], inner, { lw: 1.2 }); break;
    default: stroke(g, [[x - w, y], [x, y + 0.4], [x + w, y]], OL, 1.3);
  }
  void lip;
}
function sweat(g, x, y) { shape(g, [[x, y - 4], [x + 2.2, y + 1], [x, y + 2.6], [x - 2.2, y + 1]], '#9fd8ff', { line: '#3a6a9a', lw: 0.7 }); ell(g, x - 0.7, y + 0.6, 0.6, 0.9, '#ffffff', null); }
function vein(g, x, y) { const V = '#d6283a'; for (const r of [0, 1.57, 3.14, 4.71]) stroke(g, [[x + Math.cos(r) * 1, y + Math.sin(r) * 1], [x + Math.cos(r + 0.3) * 3.4, y + Math.sin(r + 0.3) * 3.4]], V, 1.2); }
function blush(g, x, y, a = 0.35) { g.fillStyle = `rgba(232,110,100,${a})`; g.beginPath(); g.ellipse(x, y, 4.5, 2.4, 0, 0, 7); g.fill(); }
function lines(g, x, y, n = 3) { for (let i = 0; i < n; i++) stroke(g, [[x + i * 1.6, y], [x + i * 1.6 - 1, y + 3]], 'rgba(60,30,90,0.6)', 0.6); }

// =============================================================================================
// BLAZER
// =============================================================================================
const BZ = {
  hair: '#efcd5e', hairD: '#c3922f', hairL: '#fff3b0', hairDD: '#9a6f22',
  skin: '#f6cba4', skinD: '#df9f7a', skinL: '#ffe2c8',
  shirt: '#f4f2ea', shirtD: '#cfc9b8', stain: '#cf7d2c', stain2: '#b5532e', stub: 'rgba(170,120,80,0.55)',
  iris: '#5b86c4',
};
const BZ_FACE = [[50, 20], [62, 22], [70, 30], [73, 42], [74, 54], [69, 63], [59, 70], [50, 72], [41, 70], [31, 63], [26, 54], [27, 42], [30, 30], [38, 22]];

function blazer(g, mood) {
  background(g, '#2c4468', '#122036', '#8fb4e8');
  // włosy z tyłu (długie, tłuste, do łokci)
  const back = [[50, 8], [68, 11], [81, 22], [86, 40], [87, 62], [90, 84], [93, 104], [7, 104], [10, 84], [13, 62], [14, 40], [19, 22], [32, 11]];
  shape(g, back, BZ.hair, { lw: 1.2 });
  inside(g, back, () => {
    g.fillStyle = BZ.hairD; g.fillRect(0, 60, 100, 50);
    for (let i = 0; i < 9; i++) stroke(g, [[16 + i * 2.2, 30 + i], [12 + i * 2.4, 70], [14 + i * 2.2, 100]], i % 2 ? BZ.hairDD : BZ.hairD, 0.7);
    for (let i = 0; i < 9; i++) stroke(g, [[84 - i * 2.2, 30 + i], [88 - i * 2.4, 70], [86 - i * 2.2, 100]], i % 2 ? BZ.hairDD : BZ.hairD, 0.7);
  });
  // tułów: rozciągnięty, poplamiony podkoszulek
  const body = [[4, 104], [6, 88], [14, 80], [30, 75], [50, 74], [70, 75], [86, 80], [94, 88], [96, 104]];
  shape(g, body, BZ.shirt, { lw: 1.2 });
  inside(g, body, () => {
    ell(g, 50, 104, 34, 16, BZ.shirtD, null);
    ell(g, 50, 101, 30, 13, BZ.shirt, null);
    stroke(g, [[24, 88], [28, 100]], BZ.shirtD, 1); stroke(g, [[74, 90], [70, 100]], BZ.shirtD, 1);
    // plamy: keczup i musztarda
    ell(g, 38, 90, 3.4, 2.4, BZ.stain, null, 1, 0.3); ell(g, 41, 92, 1.6, 1.2, BZ.stain, null);
    ell(g, 63, 86, 2.4, 1.8, BZ.stain2, null); ell(g, 60, 95, 1.2, 1, BZ.stain2, null);
    ell(g, 54, 98, 2.8, 1.6, '#d8b84a', null, 1, -0.4);
  });
  // szyja i podbródki
  shape(g, [[38, 62], [62, 62], [64, 77], [50, 80], [36, 77]], BZ.skinD, { lw: 1 });
  shape(g, [[30, 74], [40, 69], [50, 70], [60, 69], [70, 74], [58, 79], [50, 80], [42, 79]], BZ.skin, { lw: 1 });
  stroke(g, [[38, 78], [50, 80.5], [62, 78]], 'rgba(150,80,50,0.5)', 0.8);
  // uszy
  for (const s of [-1, 1]) { const x = 50 + s * 23.5; shape(g, [[x, 40], [x + s * 4, 42], [x + s * 4.4, 49], [x + s * 1, 52]], BZ.skin, { lw: 1 }); stroke(g, [[x + s * 1.2, 43], [x + s * 2.6, 46], [x + s * 1.2, 49]], BZ.skinD, 0.8); }
  // twarz: pucołowata, drugi podbródek
  shape(g, BZ_FACE, BZ.skin, { lw: 1.3 });
  inside(g, BZ_FACE, () => {
    // cieniowanie od lewej strony i pod grzywką
    ell(g, 26, 50, 9, 30, BZ.skinD, null);
    ell(g, 50, 30, 30, 7, BZ.skinD, null);
    ell(g, 64, 44, 6, 8, BZ.skinL, null);
    // drugi podbródek
    stroke(g, [[37, 64], [50, 67.5], [63, 64]], 'rgba(160,90,60,0.55)', 0.9);
    // zarost (kropki)
    const R = rng(7);
    g.fillStyle = BZ.stub;
    for (let i = 0; i < 260; i++) {
      const x = 31 + R() * 38, y = 52 + R() * 19;
      const dx = (x - 50) / 21, dy = (y - 50) / 20;
      if (dx * dx + dy * dy < 0.45 && y < 60 && Math.abs(x - 50) < 8) continue; // usta i nos bez zarostu
      if (dx * dx + dy * dy > 1.15) continue;
      g.fillRect(x, y, 0.55, 0.55);
    }
  });
  blush(g, 37, 52, 0.3); blush(g, 63, 52, 0.3);
  // nos: kartofelek
  shape(g, [[48, 44], [50.5, 43], [53.5, 49], [55, 53], [51, 55.2], [46.2, 53.4], [46.5, 49]], BZ.skin, { lw: 1.1 });
  ell(g, 53, 51, 1.6, 1.3, BZ.skinL, null); ell(g, 48, 54, 1, 0.7, BZ.skinD, null); ell(g, 52.6, 54, 1, 0.7, BZ.skinD, null);
  // oczy, brwi, usta zależnie od miny
  const M = {
    normal: { e: { open: 0.55, iris: BZ.iris, lid: BZ.skinD, lidH: 1.5 }, b: { tilt: 0 }, m: 'flat' },
    happy: { e: { shape: 'happy' }, b: { tilt: -0.5, arch: 1.6 }, m: 'grin' },
    shock: { e: { shape: 'wide', iris: BZ.iris, h: 4 }, b: { tilt: -1, arch: 2.2 }, m: 'shout', by: -2.5 },
    scared: { e: { shape: 'wide', iris: BZ.iris, h: 3.8, look: [0.6, 0.4] }, b: { tilt: -1.6, arch: 0.6 }, m: 'wavy', sweat: true, by: -1.5 },
    sly: { e: { open: 0.6, iris: BZ.iris, look: [1.6, 0], lid: BZ.skinD, lidH: 1.2 }, b: { tilt: 0.8 }, bR: { tilt: -0.6, arch: 2 }, m: 'smirk' },
    sad: { e: { open: 0.6, iris: BZ.iris, shape: 'sad', look: [0, 0.8] }, b: { tilt: -1.4, arch: 0.4 }, m: 'frown' },
    hungry: { e: { open: 0.5, iris: BZ.iris, shape: 'sad', look: [0, 1] }, b: { tilt: -1.2, arch: 0.6 }, m: 'wavy', drool: true },
    eat: { e: { shape: 'happy' }, b: { tilt: -0.6, arch: 1.4 }, m: 'chew', food: true },
    sleep: { e: { shape: 'closed' }, b: { tilt: 0 }, m: 'open', zz: true },
    ko: { e: { shape: 'x' }, b: { tilt: -1 }, m: 'wavy' },
  }[mood] || {};
  const by = 33 + (M.by || 0);
  eye(g, 40, 41, -1, { ...M.e, w: 5, h: 3.4 });
  eye(g, 60, 41, 1, { ...M.e, w: 5, h: 3.4, look: M.e.look });
  // worki pod oczami
  if (mood === 'normal' || mood === 'sad' || mood === 'hungry') { stroke(g, [[36, 46], [40, 47.4], [44, 46]], 'rgba(160,90,70,0.6)', 0.7); stroke(g, [[56, 46], [60, 47.4], [64, 46]], 'rgba(160,90,70,0.6)', 0.7); }
  brow(g, 40, by, -1, { ...M.b, col: BZ.hairDD, w: 5.5, lw: 2.2 });
  brow(g, 60, by, 1, { ...(M.bR || M.b), col: BZ.hairDD, w: 5.5, lw: 2.2 });
  mouth(g, 50, 60.5, M.m, { w: 5 });
  if (M.drool) { shape(g, [[54, 61], [55.5, 61], [55.5, 65], [54.7, 66.6], [54, 65]], '#bfe6ff', { line: '#6a9ac0', lw: 0.5 }); }
  if (M.food) {
    // hot-dog przy ustach
    shape(g, [[38, 64], [64, 59], [68, 62], [41, 68.5]], '#e2a65c', { lw: 1.1 });
    shape(g, [[36, 63], [66, 58], [68.5, 60], [38, 65.6]], '#b54b26', { lw: 1 });
    stroke(g, [[40, 63.4], [44, 62.2], [48, 62.8], [52, 61.4], [56, 61.8], [60, 60.4], [64, 60]], '#f2d43c', 1.1);
  }
  // grzywka: tłuste, posklejane pasma z przedziałkiem pośrodku
  const fringe = [[27, 44], [26, 30], [32, 17], [42, 11], [50, 10], [58, 11], [68, 17], [74, 30], [73, 44], [70, 34], [66, 26], [62, 31], [58, 23], [54, 30], [50, 21], [46, 30], [42, 23], [38, 31], [34, 26], [30, 34]];
  shape(g, fringe, BZ.hair, { lw: 1.2 });
  inside(g, fringe, () => {
    for (const x of [33, 39, 45, 55, 61, 67]) stroke(g, [[50 + (x - 50) * 0.3, 13], [x, 26]], BZ.hairD, 0.8);
    stroke(g, [[36, 16], [44, 12.5], [50, 12]], BZ.hairL, 1.6);
    stroke(g, [[57, 13], [63, 15]], BZ.hairL, 1.1);
  });
  // długie pasma z przodu, po bokach twarzy, aż na piersi
  for (const s of [-1, 1]) {
    const pts = [[50 + s * 18, 17], [50 + s * 24, 30], [50 + s * 26, 46], [50 + s * 27, 62], [50 + s * 30, 80], [50 + s * 33, 97], [50 + s * 41, 97], [50 + s * 38, 80], [50 + s * 35, 60], [50 + s * 33, 40], [50 + s * 28, 22]];
    shape(g, pts, BZ.hair, { lw: 1.2 });
    inside(g, pts, () => { stroke(g, [[50 + s * 27, 30], [50 + s * 30, 60], [50 + s * 34, 92]], BZ.hairD, 1); stroke(g, [[50 + s * 25, 34], [50 + s * 28, 54]], BZ.hairL, 0.9); });
  }
  if (M.sweat) sweat(g, 75, 30);
  if (M.zz) { g.fillStyle = '#e6ecff'; g.font = 'bold 9px sans-serif'; g.fillText('z', 76, 30); g.font = 'bold 12px sans-serif'; g.fillText('Z', 82, 20); }
}

// =============================================================================================
// RYUKI: sąsiad-pedant, ok. 45 lat
// =============================================================================================
const RY = {
  hair: '#4d3528', hairD: '#33231a', hairL: '#7a5a46', grey: '#b8b0a6',
  skin: '#efc39c', skinD: '#cf9872', skinL: '#ffdcbc',
  polo: '#8e2e3a', poloD: '#681f29', poloL: '#b04654', frame: '#25252b', lens: 'rgba(200,230,245,0.35)',
  iris: '#5a4030',
};
function ryuki(g, mood) {
  const red = mood === 'furious' || mood === 'evil';
  background(g, red ? '#5a1c22' : '#3e2a3e', red ? '#1e0608' : '#140c18', red ? '#ff8a6a' : '#c09ad0');
  // tułów: koszulka polo z kołnierzykiem
  const body = [[8, 104], [10, 90], [20, 82], [36, 77], [50, 76], [64, 77], [80, 82], [90, 90], [92, 104]];
  shape(g, body, RY.polo, { lw: 1.2 });
  inside(g, body, () => { ell(g, 20, 100, 16, 20, RY.poloD, null); stroke(g, [[30, 86], [32, 104]], RY.poloD, 0.9); });
  // szyja
  shape(g, [[41, 62], [59, 62], [60, 79], [40, 79]], RY.skinD, { lw: 1 });
  // kołnierzyk i plisa z guzikami
  shape(g, [[50, 82], [46, 96], [54, 96]], RY.poloD, { lw: 0.8 });
  ell(g, 50, 87, 0.9, 0.9, '#efe6d8', null); ell(g, 50, 92, 0.9, 0.9, '#efe6d8', null);
  shape(g, [[38, 75], [50, 82], [42, 88], [34, 80]], RY.poloL, { lw: 1 });
  shape(g, [[62, 75], [50, 82], [58, 88], [66, 80]], RY.polo, { lw: 1 });
  // uszy
  for (const s of [-1, 1]) { const x = 50 + s * 20.5; shape(g, [[x, 38], [x + s * 4, 40], [x + s * 4.2, 48], [x + s * 0.8, 51]], RY.skin, { lw: 1 }); }
  // twarz: pociągła, kanciasta szczęka
  const face = [[50, 15], [61, 17], [68, 25], [70, 38], [69, 50], [65, 60], [58, 67], [50, 69], [42, 67], [35, 60], [31, 50], [30, 38], [32, 25], [39, 17]];
  shape(g, face, RY.skin, { lw: 1.3 });
  inside(g, face, () => {
    ell(g, 30, 46, 7, 26, RY.skinD, null);
    ell(g, 50, 70, 22, 6, RY.skinD, null);
    ell(g, 63, 40, 5, 9, RY.skinL, null);
    // zmarszczki: bruzdy nosowo-wargowe, czoło
    stroke(g, [[43, 52], [41, 58], [42, 62]], 'rgba(150,80,50,0.55)', 0.8);
    stroke(g, [[57, 52], [59, 58], [58, 62]], 'rgba(150,80,50,0.55)', 0.8);
    if (mood !== 'calm') { stroke(g, [[42, 25.5], [50, 24.8], [58, 25.5]], 'rgba(150,80,50,0.4)', 0.6); }
  });
  if (red) { g.globalAlpha = 0.28; shape(g, face, '#e84a3a', { line: null }); g.globalAlpha = 1; }
  // nos
  stroke(g, [[50, 36], [48.6, 45], [47.4, 50], [50, 51.6], [53, 50.2]], OL, 1.1);
  ell(g, 51.5, 46, 1.2, 2.5, RY.skinL, null);
  // miny
  const M = {
    normal: { e: { open: 0.85, iris: RY.iris }, b: { tilt: 0.4 }, m: 'flat' },
    calm: { e: { shape: 'closed' }, b: { tilt: -0.4, arch: 1.4 }, m: 'smile' },
    sus: { e: { open: 0.5, iris: RY.iris, look: [1.4, 0] }, bL: { tilt: 1.4 }, b: { tilt: -0.8, arch: 2.2 }, m: 'smirk' },
    angry: { e: { open: 0.85, iris: RY.iris, shape: 'angry' }, b: { tilt: 2, arch: 0 }, m: 'teeth', vein: true },
    furious: { e: { shape: 'wide', iris: '#c0302a', h: 3.8 }, b: { tilt: 2.6, arch: -0.4 }, m: 'shout', vein: true },
    evil: { e: { open: 0.6, iris: RY.iris, shape: 'angry', look: [0, -0.3] }, b: { tilt: 2.2, arch: 0 }, m: 'grin', shadow: true },
    scared: { e: { shape: 'wide', iris: RY.iris, h: 3.6, look: [0, 0.4] }, b: { tilt: -1.6, arch: 2.6 }, m: 'open', sweat: true },
    slime: { e: { open: 0.45, iris: RY.iris, look: [0, 0.6] }, b: { tilt: -0.8, arch: 0.6 }, m: 'wavy', slime: true },
  }[mood] || {};
  eye(g, 41, 41, -1, { ...M.e, w: 4.6, h: 3.2 });
  eye(g, 59, 41, 1, { ...M.e, w: 4.6, h: 3.2 });
  brow(g, 41, 34, -1, { ...(M.bL || M.b), col: RY.hairD, w: 5.8, lw: 2.6 });
  brow(g, 59, 34, 1, { ...M.b, col: RY.hairD, w: 5.8, lw: 2.6 });
  // prostokątne okulary w ciemnej oprawce
  for (const x of [41, 59]) {
    g.lineWidth = 1.5; g.strokeStyle = RY.frame; g.fillStyle = RY.lens;
    g.beginPath(); g.roundRect(x - 7.2, 37, 14.4, 9.2, 2.2); g.fill(); g.stroke();
    stroke(g, [[x - 5, 38.6], [x - 2, 38.6]], 'rgba(255,255,255,0.8)', 0.8);
    stroke(g, [[x + 3.5, 44.6], [x + 5.4, 42.4]], 'rgba(255,255,255,0.5)', 0.6);
  }
  stroke(g, [[48, 40.5], [50, 39.6], [52, 40.5]], RY.frame, 1.3);
  stroke(g, [[33.8, 40], [30.5, 39.2]], RY.frame, 1.3); stroke(g, [[66.2, 40], [69.5, 39.2]], RY.frame, 1.3);
  if (M.shadow) { const gr = g.createLinearGradient(0, 30, 0, 48); gr.addColorStop(0, 'rgba(20,0,10,0.55)'); gr.addColorStop(1, 'rgba(20,0,10,0)'); g.fillStyle = gr; g.fillRect(30, 30, 40, 18); ell(g, 41, 41.5, 1.1, 1.1, '#ffffff', null); ell(g, 59, 41.5, 1.1, 1.1, '#ffffff', null); }
  // usta i gęsty wąs
  mouth(g, 50, 59.5, M.m, { w: 5.2 });
  const st = [[39.5, 56.5], [44, 52.6], [50, 53.4], [56, 52.6], [60.5, 56.5], [56, 56], [50, 55.6], [44, 56]];
  shape(g, st, RY.hair, { lw: 1 });
  inside(g, st, () => { for (let i = 0; i < 8; i++) stroke(g, [[42 + i * 2.2, 53.6], [41.6 + i * 2.3, 56.4]], RY.hairD, 0.5); });
  // włosy: krótkie, gładko zaczesane na bok, siwe skronie
  const hair = [[30, 40], [29, 27], [34, 17], [44, 11.5], [56, 11.5], [66, 16], [71, 26], [70.5, 40], [68, 30], [64, 23], [54, 21], [44, 20.4], [37, 23], [32.5, 30]];
  shape(g, hair, RY.hair, { lw: 1.2 });
  inside(g, hair, () => {
    for (let i = 0; i < 6; i++) stroke(g, [[38 + i * 4, 13.5], [46 + i * 4.4, 20]], RY.hairD, 0.6);
    stroke(g, [[41, 14.5], [52, 12.6], [62, 14.4]], RY.hairL, 1.4);
    for (const s of [-1, 1]) { stroke(g, [[50 + s * 19.6, 30], [50 + s * 20.2, 35], [50 + s * 20, 40]], RY.grey, 1.6); stroke(g, [[50 + s * 18.6, 31], [50 + s * 19, 36]], '#d8d2ca', 0.6); }
  });
  stroke(g, [[40, 13.4], [37, 22]], RY.hairD, 1); // przedziałek
  if (M.vein) vein(g, 64, 24);
  if (M.sweat) { sweat(g, 70, 30); sweat(g, 28, 36); }
  if (M.slime) {
    // zielony śluz z wnętrza rośliny: krople na włosach, okularach i twarzy
    g.globalAlpha = 0.85;
    for (const [x, y, l] of [[36, 12, 14], [45, 10, 9], [55, 11, 18], [64, 15, 11], [40, 44, 8], [61, 46, 10], [33, 56, 9], [67, 58, 7]]) {
      shape(g, [[x - 2.4, y], [x + 2.4, y], [x + 1.6, y + l * 0.7], [x, y + l], [x - 1.6, y + l * 0.7]], '#8ad04a', { line: '#3e7a20', lw: 0.6 });
      ell(g, x - 0.6, y + l * 0.45, 0.6, 1.4, '#e6ffc0', null);
    }
    g.globalAlpha = 1;
  }
  if (red && mood === 'furious') lines(g, 20, 20, 3);
}

// =============================================================================================
// RUDY: elegancki znajomy w kaszkiecie (wcale nie rudy)
// =============================================================================================
const RD = {
  hair: '#2e2420', hairD: '#1a1412', skin: '#f2c8a2', skinD: '#d49c76', skinL: '#ffe0c6',
  cap: '#7d6852', capD: '#5a4a3a', capL: '#a08a6c', jacket: '#7c5a3a', jacketD: '#58402a', jacketL: '#9e7a52',
  shirt: '#f6f4ee', tie: '#8a2630', tieD: '#5e1820', iris: '#3a7a52',
};
function rudy(g, mood) {
  background(g, '#3e5a3a', '#14200f', '#c8e0a0');
  // marynarka w jodełkę
  const body = [[6, 104], [9, 89], [20, 81], [36, 77], [50, 77], [64, 77], [80, 81], [91, 89], [94, 104]];
  shape(g, body, RD.jacket, { lw: 1.2 });
  inside(g, body, () => {
    for (let y = 78; y < 104; y += 2.2) for (let x = 4; x < 96; x += 3) stroke(g, [[x, y], [x + 1.4, y + 1.1]], (Math.floor(y) + Math.floor(x)) % 2 ? RD.jacketD : RD.jacketL, 0.35);
    ell(g, 16, 100, 14, 18, 'rgba(40,24,10,0.35)', null);
  });
  // koszula i krawat
  shape(g, [[38, 77], [50, 80], [62, 77], [56, 104], [44, 104]], RD.shirt, { lw: 1 });
  shape(g, [[47.6, 82], [52.4, 82], [53.6, 98], [50, 103], [46.4, 98]], RD.tie, { lw: 0.9 });
  shape(g, [[47.2, 80], [52.8, 80], [52, 83.4], [48, 83.4]], RD.tieD, { lw: 0.8 });
  // klapy marynarki
  shape(g, [[36, 77], [45, 96], [41, 104], [28, 104], [30, 84]], RD.jacketL, { lw: 1 });
  shape(g, [[64, 77], [55, 96], [59, 104], [72, 104], [70, 84]], RD.jacket, { lw: 1 });
  ell(g, 66, 93, 1.2, 1.2, '#c8a050', OL, 0.5);
  // szyja i kołnierzyk
  shape(g, [[42, 63], [58, 63], [59, 78], [41, 78]], RD.skinD, { lw: 1 });
  shape(g, [[40, 74], [50, 80], [46, 84], [38, 79]], RD.shirt, { lw: 0.9 });
  shape(g, [[60, 74], [50, 80], [54, 84], [62, 79]], RD.shirt, { lw: 0.9 });
  // uszy
  for (const s of [-1, 1]) { const x = 50 + s * 20.5; shape(g, [[x, 40], [x + s * 3.6, 42], [x + s * 3.8, 49], [x + s * 0.8, 52]], RD.skin, { lw: 1 }); }
  // twarz
  const face = [[50, 20], [61, 22], [68, 30], [70, 42], [68, 54], [63, 63], [56, 69], [50, 70], [44, 69], [37, 63], [32, 54], [30, 42], [32, 30], [39, 22]];
  shape(g, face, RD.skin, { lw: 1.3 });
  inside(g, face, () => { ell(g, 30, 48, 6, 24, RD.skinD, null); ell(g, 63, 42, 5, 9, RD.skinL, null); ell(g, 50, 33, 24, 4, 'rgba(90,50,30,0.35)', null); });
  // ciemne baczki spod kaszkietu
  for (const s of [-1, 1]) shape(g, [[50 + s * 19.5, 30], [50 + s * 20.6, 46], [50 + s * 18.8, 47], [50 + s * 17.6, 33]], RD.hair, { lw: 0.9 });
  // nos
  stroke(g, [[50.6, 40], [52.2, 48.6], [50.6, 51], [48.2, 50.2]], OL, 1);
  const M = {
    normal: { e: { open: 0.8, iris: RD.iris }, b: { tilt: -0.3, arch: 1.4 }, m: 'smile' },
    happy: { e: { shape: 'happy' }, b: { tilt: -0.4, arch: 1.8 }, m: 'grin' },
    shock: { e: { shape: 'wide', iris: RD.iris, h: 3.8 }, b: { tilt: -1.2, arch: 2.4 }, m: 'shout' },
    hurt: { e: { shape: 'spiral' }, b: { tilt: -1.4, arch: 0.4 }, m: 'wavy', sweat: true },
    angry: { e: { open: 0.8, iris: RD.iris, shape: 'angry' }, b: { tilt: 1.8, arch: 0 }, m: 'frown' },
    scared: { e: { shape: 'wide', iris: RD.iris, h: 3.8, look: [0, 0.5] }, b: { tilt: -1.8, arch: 2.6 }, m: 'teeth', sweat: true },
    sad: { e: { open: 0.65, iris: RD.iris, shape: 'sad', look: [0, 0.6] }, b: { tilt: -1.6, arch: 1.2 }, m: 'frown' },
    serious: { e: { open: 0.75, iris: RD.iris, look: [0.6, 0] }, b: { tilt: 0.8, arch: 0.6 }, m: 'flat' },
  }[mood] || {};
  eye(g, 41, 43, -1, { ...M.e, w: 4.6, h: 3.2 });
  eye(g, 59, 43, 1, { ...M.e, w: 4.6, h: 3.2 });
  brow(g, 41, 37, -1, { ...M.b, col: RD.hair, w: 5, lw: 1.8 });
  brow(g, 59, 37, 1, { ...M.b, col: RD.hair, w: 5, lw: 1.8 });
  // cienki, elegancki wąsik
  stroke(g, [[44, 54.6], [47.6, 53.6], [50, 54.2], [52.4, 53.6], [56, 54.6]], RD.hair, 1.3);
  mouth(g, 50, 58.5, M.m, { w: 4.6 });
  if (M.sweat) sweat(g, 70, 36);
  // kaszkiet (jodełka), daszek nad czołem
  const cap = [[28, 36], [27, 24], [34, 14], [46, 9.5], [58, 10], [69, 15], [74, 24], [73, 33], [66, 31], [50, 30.4], [34, 31.6]];
  shape(g, cap, RD.cap, { lw: 1.2 });
  inside(g, cap, () => {
    for (let y = 8; y < 36; y += 2.4) for (let x = 24; x < 78; x += 3.2) stroke(g, [[x, y], [x + 1.6, y + (Math.floor(x / 3.2) % 2 ? 1.2 : -1.2)]], Math.floor(y / 2.4) % 2 ? RD.capD : RD.capL, 0.45);
    ell(g, 40, 15, 12, 4, 'rgba(255,255,255,0.15)', null);
  });
  stroke(g, [[50, 10], [49, 30]], RD.capD, 0.8);
  ell(g, 50, 10.5, 1.4, 1, RD.capD, OL, 0.6);
  shape(g, [[30, 35.6], [40, 31.6], [52, 31], [64, 31.6], [72, 34.4], [64, 38], [50, 38.4], [36, 38.2]], RD.capD, { lw: 1.1 });
  if (mood === 'hurt') { for (const [x, y] of [[24, 18], [78, 14], [84, 30]]) { g.fillStyle = '#ffe066'; g.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 1.2 : 3; const a = i * Math.PI / 5; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } g.closePath(); g.fill(); g.strokeStyle = OL; g.lineWidth = 0.5; g.stroke(); } }
}


// =============================================================================================
// ASHER: wiecznie wstawiony przyjaciel Rudego. Czapka-krasnal, rozczochrane włosy, zarost,
// czerwony nos, ciężkie powieki, dres z trzema paskami i flanelowa koszula pod spodem.
// =============================================================================================
const AS = {
  hat: '#2f6a5a', hatD: '#1e4a3e', hatL: '#4a8a76', hatS: '#e8c34a',
  hair: '#7a5a36', hairD: '#553c22', hairL: '#a07a4a',
  skin: '#efbf9c', skinD: '#d39672', skinL: '#ffdcc2', nose: '#e0675a', cheek: 'rgba(225,90,80,0.38)',
  beard: '#6a4c2c', beardD: '#4a3420',
  track: '#2c3c78', trackD: '#1c285a', trackL: '#4a5ea0', stripe: '#f2f2ea',
  flannel: '#b8402e', flannelD: '#7a2a1e', iris: '#6a8a3a',
};
function asher(g, mood) {
  background(g, '#4a3460', '#1a1024', '#e0b0ff');
  // dres: kurtka ze stójką, trzy paski na ramionach
  const body = [[5, 104], [8, 88], [20, 80], [36, 76], [50, 76], [64, 76], [80, 80], [92, 88], [95, 104]];
  shape(g, body, AS.track, { lw: 1.2 });
  inside(g, body, () => {
    ell(g, 18, 98, 14, 18, AS.trackD, null); ell(g, 74, 86, 10, 6, AS.trackL, null);
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) stroke(g, [[50 + s * (26 + i * 3.2), 79], [50 + s * (36 + i * 3.4), 104]], AS.stripe, 1.3);
    // plamy po piwie
    ell(g, 64, 97, 3.4, 2.2, 'rgba(200,160,60,0.45)', null); ell(g, 30, 92, 2.2, 1.6, 'rgba(200,160,60,0.4)', null);
  });
  // flanelowa koszula w kratę pod rozpiętym dresem
  const sh = [[38, 76], [50, 80], [62, 76], [58, 104], [42, 104]];
  shape(g, sh, AS.flannel, { lw: 1 });
  inside(g, sh, () => { for (let x = 36; x < 64; x += 4) { g.fillStyle = AS.flannelD; g.fillRect(x, 74, 1.4, 32); } for (let y = 78; y < 104; y += 4) { g.fillStyle = 'rgba(40,10,10,0.4)'; g.fillRect(34, y, 32, 1.2); } });
  // zamek i stójka
  stroke(g, [[38.5, 76], [43, 104]], '#c8c8c8', 0.9); stroke(g, [[61.5, 76], [57, 104]], '#c8c8c8', 0.9);
  shape(g, [[35, 74], [41, 72], [44, 82], [38, 84]], AS.trackL, { lw: 0.9 });
  shape(g, [[65, 74], [59, 72], [56, 82], [62, 84]], AS.track, { lw: 0.9 });
  // szyja
  shape(g, [[42, 62], [58, 62], [59, 76], [41, 76]], AS.skinD, { lw: 1 });
  // uszy
  for (const s of [-1, 1]) { const x = 50 + s * 21; shape(g, [[x, 40], [x + s * 4, 42], [x + s * 4.2, 50], [x + s * 0.8, 53]], AS.skin, { lw: 1 }); ell(g, x + s * 2.2, 46, 1, 2.4, AS.skinD, null); }
  // twarz: okrągła, opuchnięta
  const face = [[50, 20], [62, 22], [69, 31], [71, 43], [69, 55], [63, 64], [56, 70], [50, 71], [44, 70], [37, 64], [31, 55], [29, 43], [31, 31], [38, 22]];
  shape(g, face, AS.skin, { lw: 1.3 });
  inside(g, face, () => {
    ell(g, 30, 48, 7, 24, AS.skinD, null); ell(g, 64, 40, 5, 9, AS.skinL, null);
    ell(g, 50, 30, 22, 4, 'rgba(90,50,30,0.3)', null);
    // worki pod oczami
    for (const x of [41, 59]) stroke(g, [[x - 4, 47.6], [x, 49], [x + 4, 47.6]], 'rgba(120,70,90,0.55)', 0.8);
  });
  // rumieńce i czerwony nos
  blush(g, 37, 51, 0.5); blush(g, 63, 51, 0.5);
  const nose = [[50, 41], [53.8, 47], [53.4, 51.6], [50, 53], [46.6, 51.6], [46.2, 47]];
  shape(g, nose, AS.nose, { lw: 1 });
  ell(g, 51.6, 46.6, 1.2, 1.6, '#ffb0a0', null);
  // zarost: broda z kępkami, wąsy
  const beard = [[31, 50], [35, 61], [43, 69], [50, 71.4], [57, 69], [65, 61], [69, 50], [66, 58], [60, 63], [56, 61.4], [50, 60.4], [44, 61.4], [40, 63], [34, 58]];
  g.globalAlpha = 0.92; shape(g, beard, AS.beard, { lw: 0.9 }); g.globalAlpha = 1;
  inside(g, beard, () => { const r = rng(7); for (let i = 0; i < 70; i++) { const x = 30 + r() * 40, y = 50 + r() * 22; stroke(g, [[x, y], [x + (r() - 0.5) * 1.6, y + 1.4]], r() < 0.5 ? AS.beardD : AS.hairL, 0.45); } });
  // kropki zarostu na policzkach
  { const r = rng(11); g.fillStyle = 'rgba(90,60,30,0.5)'; for (let i = 0; i < 40; i++) { const a = r() * Math.PI, rad = 15 + r() * 4; g.fillRect(50 + Math.cos(a) * rad, 50 + Math.sin(a) * rad * 0.55, 0.5, 0.5); } }
  const M = {
    normal: { e: { open: 0.75, iris: AS.iris, look: [0.4, 0.4], lid: AS.skinD, lidH: 3.2 }, b: { tilt: -0.6, arch: 1.6 }, m: 'smirk', hic: true },
    happy: { e: { shape: 'happy' }, b: { tilt: -0.6, arch: 2 }, m: 'grin', hic: true },
    shock: { e: { shape: 'wide', iris: AS.iris, h: 3.6 }, b: { tilt: -1.2, arch: 2.8 }, m: 'open' },
    sleep: { e: { shape: 'closed' }, b: { tilt: -0.4, arch: 0.8 }, m: 'open', zz: true },
    sad: { e: { open: 0.6, iris: AS.iris, shape: 'sad', look: [0, 0.7], lid: AS.skinD, lidH: 2.2 }, b: { tilt: -1.8, arch: 1.4 }, m: 'wavy', tear: true },
    serious: { e: { open: 0.95, iris: AS.iris }, b: { tilt: 1.2, arch: 0.4 }, m: 'flat' },
    drunk: { e: { shape: 'spiral' }, b: { tilt: -1, arch: 1.8 }, m: 'grin', hic: true },
  }[mood] || {};
  eye(g, 41, 43.5, -1, { ...M.e, w: 4.8, h: 3.3 });
  eye(g, 59, 43.5, 1, { ...M.e, w: 4.8, h: 3.3 });
  brow(g, 41, 36.6, -1, { ...M.b, col: AS.hairD, w: 5.4, lw: 2.2 });
  brow(g, 59, 36.6, 1, { ...M.b, col: AS.hairD, w: 5.4, lw: 2.2 });
  // wąsy nad ustami
  const ms = [[41.4, 58.6], [45, 55.4], [50, 56], [55, 55.4], [58.6, 58.6], [54, 57.8], [50, 58], [46, 57.8]];
  shape(g, ms, AS.beard, { lw: 0.9 });
  mouth(g, 50, 61.2, M.m, { w: 4.8 });
  if (M.tear) { sweat(g, 37, 50); }
  // rozczochrane włosy wystające spod czapki
  const tufts = [[28, 44], [24, 36], [27, 30], [23, 24], [30, 26], [33, 33], [67, 33], [70, 26], [77, 24], [73, 30], [76, 37], [72, 44], [69, 38], [31, 38]];
  shape(g, [[28, 44], [24, 36], [27, 30], [23, 24], [33, 30], [34, 40]], AS.hair, { lw: 1 });
  shape(g, [[72, 44], [76, 36], [73, 30], [77, 24], [67, 30], [66, 40]], AS.hair, { lw: 1 });
  void tufts;
  for (const [a, b] of [[[36, 31], [33, 39]], [[42, 31], [41, 37]], [[58, 31], [59, 37]], [[64, 31], [67, 38]]]) shape(g, [a, [a[0] + 3, a[1]], b], AS.hair, { lw: 0.9 });
  // czapka-krasnal z wywiniętym brzegiem i pomponem
  const hat = [[27, 34], [28, 20], [36, 9], [48, 4], [60, 5], [70, 11], [74, 22], [73, 34]];
  shape(g, hat, AS.hat, { lw: 1.2 });
  inside(g, hat, () => { for (let x = 24; x < 78; x += 3) stroke(g, [[x, 2], [x, 34]], AS.hatD, 0.6); ell(g, 40, 12, 10, 4, AS.hatL, null); g.fillStyle = AS.hatS; g.fillRect(20, 20, 60, 2.6); });
  shape(g, [[26, 36], [27, 29], [50, 27], [73, 29], [74, 36], [50, 34.6]], AS.hatD, { lw: 1.1 });
  inside(g, [[26, 36], [27, 29], [50, 27], [73, 29], [74, 36], [50, 34.6]], () => { for (let x = 24; x < 78; x += 2.4) stroke(g, [[x, 27], [x, 37]], AS.hat, 0.6); });
  ell(g, 60, 3, 5, 4, AS.hatS, OL, 1);
  if (M.hic) { g.fillStyle = '#ffffff'; g.font = 'bold 6px sans-serif'; g.strokeStyle = OL; g.lineWidth = 1.4; g.strokeText('hik!', 76, 56); g.fillText('hik!', 76, 56); for (const [x, y, r] of [[80, 46, 1.6], [84, 40, 2.2], [79, 34, 1.2]]) ell(g, x, y, r, r, 'rgba(230,240,255,0.7)', '#8aa0c0', 0.5); }
  if (M.zz) { g.font = 'bold 8px sans-serif'; g.fillStyle = '#cfe0ff'; g.strokeStyle = OL; g.lineWidth = 1.4; for (const [t, x, y] of [['Z', 76, 30], ['z', 84, 20], ['z', 90, 12]]) { g.strokeText(t, x, y); g.fillText(t, x, y); } }
}

// =============================================================================================
// ZBYSZEK: zmutowany pomidor. Ogromny, popękany owoc z paszczą, liściasta korona, pnącza-żyły.
// =============================================================================================
function zbyszek(g, mood) {
  background(g, '#1e3a18', '#060c04', '#9aff6a');
  const hurt = mood === 'hurt', roar = mood === 'roar';
  // pnącza w tle
  for (const [a, b, c2] of [[[0, 70], [20, 60], [8, 30]], [[100, 80], [82, 62], [96, 28]], [[10, 104], [26, 86], [14, 70]], [[92, 104], [74, 88], [88, 72]]]) { stroke(g, [a, b, c2], '#1e4a16', 5); stroke(g, [a, b, c2], '#3e8a2a', 2.4); }
  // owoc
  const fruit = [[50, 16], [66, 18], [80, 28], [88, 46], [86, 66], [76, 84], [60, 94], [40, 94], [24, 84], [14, 66], [12, 46], [20, 28], [34, 18]];
  shape(g, fruit, hurt ? '#a05a2a' : '#d63a26', { lw: 1.6 });
  inside(g, fruit, () => {
    ell(g, 70, 70, 26, 30, hurt ? '#6a3a1a' : '#9a1e14', null);
    ell(g, 34, 34, 14, 10, hurt ? '#c0804a' : '#ff6a4a', null);
    ell(g, 30, 30, 6, 4, hurt ? '#e0b080' : '#ffb8a0', null);
    // bruzdy owocu
    for (const x of [30, 50, 70]) stroke(g, [[x, 18], [x + (x - 50) * 0.3, 56], [x, 94]], hurt ? 'rgba(60,30,10,0.5)' : 'rgba(110,10,10,0.5)', 1.2);
    // pęknięcia i żyły
    for (const p of [[[20, 50], [26, 54], [24, 60], [30, 64]], [[78, 40], [72, 44], [76, 50]], [[60, 22], [58, 28], [63, 31]]]) stroke(g, p, '#5a0a0a', 0.8);
    for (const p of [[[14, 60], [24, 62], [30, 70], [28, 80]], [[86, 56], [78, 60], [74, 70]]]) stroke(g, p, '#3e8a2a', 1.4);
    if (hurt) { g.fillStyle = 'rgba(40,20,0,0.35)'; for (let i = 0; i < 16; i++) ell(g, 20 + (i * 37) % 60, 30 + (i * 23) % 55, 3, 2, 'rgba(60,30,10,0.35)', null); }
  });
  // oczy: świecące szparki
  for (const s of [-1, 1]) {
    const x = 50 + s * 15, y = 44;
    const eyeP = hurt ? [[x - 7, y - 1], [x + 7, y - 1], [x + 6, y + 2], [x - 6, y + 2]] : [[x - 8 * s, y - 4], [x + 7 * s, y + 1], [x + 5 * s, y + 5], [x - 7 * s, y + 2]];
    shape(g, eyeP, '#1a0a04', { lw: 1 });
    inside(g, eyeP, () => { ell(g, x, y + 1, 5, 3, hurt ? '#8a8a40' : '#ffe84a', null); ell(g, x, y + 1, 1.6, 2.6, '#1a0a04', null); });
    if (!hurt) { g.globalAlpha = 0.35; ell(g, x, y + 1, 10, 7, '#ffe84a', null); g.globalAlpha = 1; }
    stroke(g, [[x - 9 * s, y - 8], [x + 8 * s, y - 2]], '#3a0a04', 2.6);
  }
  // paszcza
  const open = roar ? 16 : hurt ? 4 : 9;
  const maw = [[24, 62], [36, 60], [50, 61], [64, 60], [76, 62], [70, 66 + open], [50, 70 + open], [30, 66 + open]];
  shape(g, maw, '#2a0606', { lw: 1.4 });
  inside(g, maw, () => {
    ell(g, 50, 70 + open, 18, 6, '#8a1a2a', null);
    // zęby: krzywe, żółtawe
    for (let i = 0; i < 9; i++) { const x = 27 + i * 5.8; shape(g, [[x - 2.4, 60], [x + 2.4, 60], [x + 0.2, 66 + (i % 2) * 2]], '#f0e6b8', { line: '#6a5a30', lw: 0.5 }); }
    for (let i = 0; i < 8; i++) { const x = 30 + i * 5.8; shape(g, [[x - 2.2, 72 + open], [x + 2.2, 72 + open], [x, 66 + open - (i % 2) * 2]], '#e6d8a0', { line: '#6a5a30', lw: 0.5 }); }
  });
  if (roar || mood === 'normal') for (const x of [34, 58, 66]) { stroke(g, [[x, 66 + open], [x + 0.6, 74 + open], [x, 80 + open]], 'rgba(200,230,150,0.8)', 1.2); }
  // korona z liści (szypułka)
  const crown = [[50, 18], [40, 4], [44, 16], [28, 8], [38, 20], [24, 22], [40, 24], [50, 22], [60, 24], [76, 22], [62, 20], [72, 8], [56, 16], [60, 4]];
  shape(g, crown, hurt ? '#6a6a2a' : '#3e8a2a', { lw: 1.2 });
  inside(g, crown, () => { stroke(g, [[34, 12], [44, 20]], '#1e4a16', 0.8); stroke(g, [[66, 12], [56, 20]], '#1e4a16', 0.8); });
  shape(g, [[47, 18], [53, 18], [52, 6], [48, 6]], '#2e6a1e', { lw: 1 });
  if (roar) { g.globalAlpha = 0.55; for (let i = 0; i < 6; i++) stroke(g, [[8 + i * 2, 60 + i * 4], [2 + i * 2, 62 + i * 4]], '#ffffff', 1); for (let i = 0; i < 6; i++) stroke(g, [[92 - i * 2, 60 + i * 4], [98 - i * 2, 62 + i * 4]], '#ffffff', 1); g.globalAlpha = 1; }
}

// =============================================================================================
const DRAW = { blazer, ryuki, rudy, asher, zbyszek };

/** Portret: nazwa 'blazer', 'blazer_happy', 'ryuki_angry', 'rudy_hurt'… */
export function buildPortrait(name) {
  const [who, mood = 'normal'] = name.split('_');
  const f = DRAW[who];
  if (!f) return null;
  const c = document.createElement('canvas');
  c.width = SIZE; c.height = SIZE;
  const g = c.getContext('2d');
  g.scale(SIZE / 100, SIZE / 100);
  g.save(); g.beginPath(); g.rect(0, 0, 100, 100); g.clip();
  f(g, mood);
  g.restore();
  // ramka portretu
  g.strokeStyle = 'rgba(0,0,0,0.6)'; g.lineWidth = 1.5; g.strokeRect(0.75, 0.75, 98.5, 98.5);
  return c;
}
export const PORTRAITS = [
  'blazer', 'blazer_happy', 'blazer_shock', 'blazer_scared', 'blazer_sly', 'blazer_sad', 'blazer_hungry', 'blazer_eat', 'blazer_sleep',
  'ryuki', 'ryuki_calm', 'ryuki_sus', 'ryuki_angry', 'ryuki_furious', 'ryuki_evil',
  'ryuki_scared', 'ryuki_slime',
  'rudy', 'rudy_happy', 'rudy_shock', 'rudy_hurt', 'rudy_angry', 'rudy_scared', 'rudy_sad', 'rudy_serious',
  'asher', 'asher_happy', 'asher_shock', 'asher_sleep', 'asher_sad', 'asher_serious', 'asher_drunk',
  'zbyszek', 'zbyszek_roar', 'zbyszek_hurt',
];

/** Portret w dowolnej rozdzielczości, bez tła i ramki (zbliżenia w filmowych scenkach). */
export function renderPortrait(name, size = 1024) {
  const [who, mood = 'normal'] = name.split('_');
  const f = DRAW[who];
  if (!f) return null;
  const c = document.createElement('canvas');
  c.width = size; c.height = size;
  const g = c.getContext('2d');
  g.scale(size / 100, size / 100);
  NOBG = true;
  try { f(g, mood); } finally { NOBG = false; }
  return c;
}
