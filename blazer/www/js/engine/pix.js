// Rysowanie grafiki pikselowej na małych płótnach: prostokąty, elipsy bez wygładzania, kontury, cieniowanie.

export function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.imageSmoothingEnabled = false;
  return { c, g };
}

export function rect(g, x, y, w, h, col) {
  if (w <= 0 || h <= 0) return;
  g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}
export function px(g, x, y, col) { g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y), 1, 1); }

/** Pełna elipsa rysowana wierszami (ostre krawędzie pikseli). */
export function ellipse(g, cx, cy, rx, ry, col) {
  g.fillStyle = col;
  const y0 = Math.ceil(cy - ry - 0.5), y1 = Math.floor(cy + ry - 0.5);
  for (let y = y0; y <= y1; y++) {
    const dy = (y + 0.5 - cy) / ry;
    if (Math.abs(dy) > 1) continue;
    const hw = rx * Math.sqrt(1 - dy * dy);
    const x0 = Math.round(cx - hw), x1 = Math.round(cx + hw);
    if (x1 > x0) g.fillRect(x0, y, x1 - x0, 1);
  }
}

/** Linia pikselowa (Bresenham). */
export function line(g, x0, y0, x1, y1, col) {
  g.fillStyle = col;
  x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
  const dx = Math.abs(x1 - x0), sx = x0 < x1 ? 1 : -1, dy = -Math.abs(y1 - y0), sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  for (;;) {
    g.fillRect(x0, y0, 1, 1);
    if (x0 === x1 && y0 === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) { err += dy; x0 += sx; }
    if (e2 <= dx) { err += dx; y0 += sy; }
  }
}

/** Kontur 1 px wokół nieprzezroczystych pikseli (na zewnątrz sylwetki). */
export function outline(c, col = '#1d1416', box = null) {
  const g = c.getContext('2d', { willReadFrequently: true });
  const [bx, by, bw, bh] = box || [0, 0, c.width, c.height];
  const img = g.getImageData(bx, by, bw, bh), d = img.data;
  const solid = new Uint8Array(bw * bh);
  for (let i = 0; i < bw * bh; i++) solid[i] = d[i * 4 + 3] > 40 ? 1 : 0;
  const r = parseInt(col.slice(1, 3), 16), gg = parseInt(col.slice(3, 5), 16), b = parseInt(col.slice(5, 7), 16);
  for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) {
    const i = y * bw + x;
    if (solid[i]) continue;
    const n = (x > 0 && solid[i - 1]) || (x < bw - 1 && solid[i + 1]) || (y > 0 && solid[i - bw]) || (y < bh - 1 && solid[i + bw]);
    if (n) { d[i * 4] = r; d[i * 4 + 1] = gg; d[i * 4 + 2] = b; d[i * 4 + 3] = 255; }
  }
  g.putImageData(img, bx, by);
}

/** Rozjaśnienie / przyciemnienie koloru #rrggbb (k > 0 jaśniej, k < 0 ciemniej). */
export function shade(col, k) {
  const n = parseInt(col.slice(1), 16);
  let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  if (k >= 0) { r += (255 - r) * k; g += (255 - g) * k; b += (255 - b) * k; }
  else { r *= 1 + k; g *= 1 + k; b *= 1 + k; }
  const h = (v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0');
  return `#${h(r)}${h(g)}${h(b)}`;
}

/** Mieszanie dwóch kolorów. */
export function mix(a, b, t) {
  const p = (c) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
  const A = p(a), B = p(b);
  const h = (v) => Math.round(v).toString(16).padStart(2, '0');
  return `#${h(A[0] + (B[0] - A[0]) * t)}${h(A[1] + (B[1] - A[1]) * t)}${h(A[2] + (B[2] - A[2]) * t)}`;
}

/** Wypełnienie prostokąta z ditheringiem dwóch kolorów (wzór szachownicy z gęstością). */
export function dither(g, x, y, w, h, a, b, density = 0.5, seed = 0) {
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const v = (((x + i) * 7 + (y + j) * 13 + seed * 31) % 17) / 17;
    const checker = ((x + i + y + j) & 1) ? 0.25 : 0.75;
    px(g, x + i, y + j, (v * 0.5 + checker * 0.5) < density ? b : a);
  }
}

/** Mapa pikseli z tekstu: każdy znak to kolor z palety (kropka = przezroczysty). */
export function stamp(g, x, y, rows, pal) {
  rows.forEach((row, j) => {
    for (let i = 0; i < row.length; i++) {
      const ch = row[i];
      if (ch === '.' || ch === ' ') continue;
      const col = pal[ch];
      if (col) px(g, x + i, y + j, col);
    }
  });
}

/** Odbicie lustrzane fragmentu płótna w poziomie (np. widok w prawo z widoku w lewo). */
export function flipH(src, sx, sy, w, h, dst, dx, dy) {
  const g = dst.getContext('2d');
  g.save();
  g.translate(dx + w, dy);
  g.scale(-1, 1);
  g.drawImage(src, sx, sy, w, h, 0, 0, w, h);
  g.restore();
}
