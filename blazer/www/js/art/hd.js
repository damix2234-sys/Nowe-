// Grafika HD: arkusze postaci i portrety z plików PNG (np. wygenerowane i przycięte przez tools/hd_import.py).
// Arkusz: 3 kolumny (krok, stoi, krok) x 4 rzędy (dół, lewo, prawo, góra), K pikseli obrazu na piksel świata.
// Pozy do scenek budowane są z klatek arkusza (obrót, przycięcie, dorysowane rekwizyty), więc trzymają styl.

export const K = 6;
export const FW = 24, FH = 36;

const faces = (who, moods) => ({ face: `img/${who}_face.png`, ...Object.fromEntries(moods.map((m) => ['face_' + m, `img/${who}_face_${m}.png`])) });
const FILES = {
  blazer: { walk: 'img/blazer_walk.png', ...faces('blazer', ['happy', 'shock', 'scared', 'sly', 'sad', 'hungry', 'eat', 'sleep']) },
  rudy: { walk: 'img/rudy_walk.png', ...faces('rudy', ['happy', 'shock', 'hurt', 'angry', 'scared', 'sad', 'serious']) },
  rudy_hd: { walk: 'img/rudy_hd_walk.png' },
};
const IMG = {};

function loadImage(src) {
  return new Promise((res) => {
    const im = new Image();
    im.onload = () => res(im);
    im.onerror = () => { console.warn('brak grafiki', src); res(null); };
    im.src = src;
  });
}

/** Wczytuje wszystkie pliki HD (wywołać przed startem gry). */
export async function loadHD() {
  const jobs = [];
  for (const [who, f] of Object.entries(FILES)) {
    IMG[who] = {};
    for (const [k, src] of Object.entries(f)) jobs.push(loadImage(src).then((im) => { IMG[who][k] = im; }));
  }
  await Promise.all(jobs);
}

export function hasHDSheet(name) { return !!(IMG[name] && IMG[name].walk); }
/** Portret HD: 'blazer' albo 'blazer_happy' itd.; brak miny = portret podstawowy. */
export function hdFace(name) {
  const i = name.indexOf('_'), who = i < 0 ? name : name.slice(0, i), mood = i < 0 ? '' : name.slice(i + 1);
  const I = IMG[who];
  if (!I) return null;
  return (mood && I['face_' + mood]) || I.face || null;
}

function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = false;
  return { c, g };
}

/** Pojedyncza klatka arkusza jako płótno HD (FW*K x FH*K). */
function frame(sheetImg, dir, col) {
  const { c, g } = canvas(FW * K, FH * K);
  g.drawImage(sheetImg, col * FW * K, dir * FH * K, FW * K, FH * K, 0, 0, FW * K, FH * K);
  return c;
}

/** Obrót o 90° (ccw = głowa w lewo). */
function rotate(src, cw) {
  const { c, g } = canvas(src.height, src.width);
  g.translate(c.width / 2, c.height / 2);
  g.rotate(cw ? Math.PI / 2 : -Math.PI / 2);
  g.drawImage(src, -src.width / 2, -src.height / 2);
  return c;
}

function flip(src) {
  const { c, g } = canvas(src.width, src.height);
  g.translate(src.width, 0); g.scale(-1, 1); g.drawImage(src, 0, 0);
  return c;
}

/** Rysuje „piksel świata” (blok K x K) – rekwizyty dorysowane w tej samej grubości piksela. */
function px(g, x, y, col, w = 1, h = 1) { g.fillStyle = col; g.fillRect(x * K, y * K, w * K, h * K); }

/** Zamyka oczy postaci: białka w rejonie twarzy zamienia na skórę z ciemną kreską powieki. */
function closeEyes(c, y0f = 0.25, y1f = 0.55) {
  const g = c.getContext('2d');
  const W = c.width, H = c.height, y0 = Math.floor(H * y0f), y1 = Math.floor(H * y1f);
  const im = g.getImageData(0, y0, W, y1 - y0), d = im.data;
  // kolor skóry: najczęstszy jasny, ciepły odcień w tym pasie
  let sr = 0, sg = 0, sb = 0, n = 0;
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i], gg = d[i + 1], b = d[i + 2];
    if (d[i + 3] > 200 && r > 190 && r - b > 45 && r - b < 110 && gg > 130 && gg < 200) { sr += r; sg += gg; sb += b; n++; }
  }
  if (!n) return c;
  sr = Math.round(sr / n); sg = Math.round(sg / n); sb = Math.round(sb / n);
  const eye = new Uint8Array(W * (y1 - y0));
  for (let i = 0, p = 0; i < d.length; i += 4, p++) {
    const r = d[i], gg = d[i + 1], b = d[i + 2];
    const mx = Math.max(r, gg, b), mn = Math.min(r, gg, b);
    if (d[i + 3] > 200 && mn > 175 && mx - mn < 40) eye[p] = 1;
  }
  // rozszerz maskę o źrenice (ciemne piksele otoczone białkiem w poziomie)
  const mark = new Uint8Array(eye);
  for (let y = 0; y < y1 - y0; y++) for (let x = 0; x < W; x++) {
    const p = y * W + x;
    if (eye[p]) continue;
    let l = 0, r = 0;
    for (let k = 1; k < 14; k++) { if (x - k >= 0 && eye[p - k]) l = 1; if (x + k < W && eye[p + k]) r = 1; }
    if (l && r) mark[p] = 1;
  }
  let minY = 1e9, maxY = -1;
  for (let p = 0; p < mark.length; p++) if (mark[p]) { const y = Math.floor(p / W); minY = Math.min(minY, y); maxY = Math.max(maxY, y); }
  if (maxY < 0) return c;
  const lid = Math.round((minY + maxY) / 2 + 1);
  for (let p = 0; p < mark.length; p++) if (mark[p]) {
    const y = Math.floor(p / W), i = p * 4;
    const dark = Math.abs(y - lid) < 3;
    d[i] = dark ? 60 : sr; d[i + 1] = dark ? 36 : sg; d[i + 2] = dark ? 28 : sb;
  }
  g.putImageData(im, 0, y0);
  return c;
}

const HOTDOG = (g, x, y) => {
  px(g, x, y, '#c98a3e', 5, 2); px(g, x, y, '#e0a858', 5, 1);
  px(g, x - 1, y, '#9a4a2a'); px(g, x + 5, y, '#9a4a2a'); px(g, x, y + 1, '#b8582e', 5, 1);
  px(g, x + 1, y, '#e8c020'); px(g, x + 3, y, '#e8c020');
};

function ropes(c, rows) {
  const g = c.getContext('2d');
  const im = g.getImageData(0, 0, c.width, c.height), d = im.data;
  for (const ry of rows) for (let x = 0; x < FW; x++) {
    // blok K x K: sznur tylko tam, gdzie jest postać
    const cx = x * K + K / 2, cy = ry * K + K / 2;
    if (d[(cy * c.width + cx) * 4 + 3] < 100) continue;
    px(g, x, ry, (x + ry) % 3 ? '#b89a5a' : '#8a6a3a');
    g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(x * K, ry * K + K - 1, K, 1);
  }
  return c;
}

function crop(src, h) {
  const { c, g } = canvas(src.width, src.height);
  g.drawImage(src, 0, 0, src.width, h, 0, 0, src.width, h);
  return c;
}

/** Zdejmuje kaszkiet z klatki (ciemne piksele u góry głowy): zwraca obraz kaszkietu,
 *  a w klatce w jego miejscu zostają potargane brązowe włosy. */
function takeCap(c) {
  const g = c.getContext('2d');
  const W = c.width, H = Math.floor(c.height * 0.3);
  const im = g.getImageData(0, 0, W, H), d = im.data;
  // kolor włosów: najczęstszy brązowy odcień w pasie pod daszkiem
  let hr = 0, hg = 0, hb = 0, n = 0;
  const below = g.getImageData(0, H, W, Math.floor(c.height * 0.1)).data;
  for (let i = 0; i < below.length; i += 4) {
    const r = below[i], gg = below[i + 1], b = below[i + 2];
    if (below[i + 3] > 200 && r > 70 && r < 150 && r - b > 25 && gg < r) { hr += r; hg += gg; hb += b; n++; }
  }
  if (n) { hr /= n; hg /= n; hb /= n; } else { hr = 92; hg = 56; hb = 36; }
  const capC = canvas(W, H), cd = capC.g.createImageData(W, H);
  let minX = W, maxX = 0, minY = H, maxY = 0;
  // granica kaszkietu: najniższy wiersz, w którym dominują ciemne piksele
  for (let y = 0; y < H; y++) {
    let dark = 0, solid = 0;
    for (let x = 0; x < W; x++) { const i = (y * W + x) * 4; if (d[i + 3] > 128) { solid++; const l = d[i] + d[i + 1] + d[i + 2]; if (l < 210) dark++; } }
    if (solid && dark / solid > 0.7) maxY = Math.max(maxY, y);
  }
  for (let y = 0; y <= maxY; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 4;
    if (d[i + 3] < 30) continue;
    for (let k = 0; k < 4; k++) cd.data[i + k] = d[i + k];
    minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y);
    // na klatce: włosy w miejscu kaszkietu, tylko w środkowej części (bez daszka), reszta przezroczysta
    const t = (x - W / 2) / (W * 0.19), u2 = (y - maxY) / (maxY * 0.55 + 1);
    if (t * t + u2 * u2 < 1) {
      const sh = ((x * 7 + y * 13) % 5) / 10 + 0.75;
      d[i] = hr * sh; d[i + 1] = hg * sh; d[i + 2] = hb * sh; d[i + 3] = 255;
    } else d[i + 3] = 0;
  }
  g.putImageData(im, 0, 0);
  capC.g.putImageData(cd, 0, 0);
  const w = maxX - minX + 1, h = maxY - minY + 1;
  const out = canvas(w, h);
  out.g.drawImage(capC.c, minX, minY, w, h, 0, 0, w, h);
  return { c: out.c, w, h, ox: 8 - w / K / 2, oy: 12 - h / K, k: K };
}

/** Arkusz HD postaci z pozami (te same nazwy póz co w wersji pikselowej). */
export function buildHDSheet(name) {
  const img = IMG[name].walk;
  const P = {};
  const pose = (c, ox, oy) => ({ c, ox, oy, k: K });
  if (name === 'blazer') {
    const front = () => frame(img, 0, 1), back = () => frame(img, 3, 1), side = (d) => frame(img, d, 1);
    // śpi w łóżku: głowa i ramiona, reszta pod kołdrą
    {
      const { c, g } = canvas(FW * K, (FH + 4) * K);
      g.drawImage(closeEyes(front()), 0, 0);
      g.clearRect(0, 19 * K, c.width, c.height);
      const q = '#4d7a9a', Q = '#3d6a8a', Ql = '#6a96b6';
      px(g, 1, 18, '#efeee6', 22, 1); px(g, 1, 19, '#d9d5c8', 22, 1);
      px(g, 1, 20, q, 22, FH + 4 - 20); px(g, 1, 20, Q, 1, FH + 4 - 20); px(g, 22, 20, Q, 1, FH + 4 - 20);
      for (let y = 22; y < 36; y++) for (let x = 5; x < 19; x++) { const dx = (x - 12) / 7, dy = (y - 29) / 6; if (dx * dx + dy * dy < 1) px(g, x, y, dx * dx + dy * dy < 0.35 && dx < 0 ? Ql : q); }
      for (let y = 24; y < FH + 4; y += 5) px(g, 6, y, Q);
      P.sleep = pose(c, 4, -1);
    }
    // je hot-doga (przód)
    { const c = front(); HOTDOG(c.getContext('2d'), 10, 19); P.eat0 = pose(c, -4, -20); }
    { const c = front(); HOTDOG(c.getContext('2d'), 10, 20); P.eat1 = pose(c, -4, -20); }
    // w locie (rzut ciałem)
    P.diveL = pose(rotate(side(1), false), -10, -8);
    P.diveR = pose(rotate(side(2), true), -10, -8);
    // nokaut: leży na plecach z zamkniętymi oczami
    P.ko = pose(rotate(closeEyes(front()), false), -10, -6);
    // siedzi na trawie
    P.sitL = pose(side(1), -4, -18);
    P.sitR = pose(side(2), -4, -18);
    // przywiązany do krzesła
    P.tied = pose(ropes(crop(back(), 31 * K), [22, 23, 26, 27]), -4, -22);
    P.tiedF = pose(ropes(crop(front(), 31 * K), [22, 23, 26, 27]), -4, -22);
    {
      const t = ropes(crop(back(), 31 * K), [22, 23, 26, 27]);
      const { c, g } = canvas(t.width, t.height);
      g.drawImage(t, 0, 0, t.width, 19 * K, -2 * K, 0, t.width, 19 * K);
      g.drawImage(t, 0, 19 * K, t.width, t.height - 19 * K, 0, 19 * K, t.width, t.height - 19 * K);
      P.tiedS = pose(c, -4, -22);
    }
  }
  if (name === 'rudy' || name === 'rudy_hd') {
    const base = IMG.rudy.walk;
    // powalony na plecy, bez kaszkietu (kaszkiet spada osobno)
    const f = frame(base, 0, 1);
    const cap = takeCap(f);
    P.down = pose(rotate(f, true), -10, -4);
    P.cap = cap;
  }
  for (const pn of Object.keys(P)) if (pn.endsWith('L') && !P[pn.slice(0, -1) + 'R']) { const p = P[pn]; P[pn.slice(0, -1) + 'R'] = { ...p, c: flip(p.c) }; }
  return { c: img, fw: FW * K, fh: FH * K, k: K, dw: FW, dh: FH, poses: P };
}
