// Wyszukiwanie drogi (BFS po siatce kafelków) i pole widzenia postaci.
import { DX, DY } from './util.js';

/** Pierwszy krok najkrótszej drogi z (sx, sy) do (tx, ty); blocked(x, y) mówi, czy kafelek jest zajęty. Zwraca kierunek albo -1. */
export function firstStep(w, h, sx, sy, tx, ty, blocked, maxNodes = 4000) {
  if (sx === tx && sy === ty) return -1;
  const N = w * h;
  const prev = new Int32Array(N).fill(-2);
  const q = new Int32Array(N);
  let qh = 0, qt = 0;
  const s = sy * w + sx, t = ty * w + tx;
  prev[s] = -1; q[qt++] = s;
  let found = false;
  while (qh < qt && qt < maxNodes) {
    const cur = q[qh++];
    if (cur === t) { found = true; break; }
    const cx = cur % w, cy = (cur - cx) / w;
    for (let d = 0; d < 4; d++) {
      const nx = cx + DX[d], ny = cy + DY[d];
      if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
      const ni = ny * w + nx;
      if (prev[ni] !== -2) continue;
      if (ni !== t && blocked(nx, ny)) continue;
      prev[ni] = cur; q[qt++] = ni;
    }
  }
  if (!found) return -1;
  let cur = t, last = t;
  while (prev[cur] !== -1) { last = cur; cur = prev[cur]; }
  const lx = last % w, ly = (last - lx) / w;
  for (let d = 0; d < 4; d++) if (sx + DX[d] === lx && sy + DY[d] === ly) return d;
  return -1;
}

/** Długość najkrótszej drogi (w krokach) albo Infinity. */
export function pathLength(w, h, sx, sy, tx, ty, blocked) {
  const N = w * h;
  const dist = new Int32Array(N).fill(-1);
  const q = new Int32Array(N);
  let qh = 0, qt = 0;
  dist[sy * w + sx] = 0; q[qt++] = sy * w + sx;
  while (qh < qt) {
    const cur = q[qh++];
    const cx = cur % w, cy = (cur - cx) / w;
    if (cx === tx && cy === ty) return dist[cur];
    for (let d = 0; d < 4; d++) {
      const nx = cx + DX[d], ny = cy + DY[d];
      if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
      const ni = ny * w + nx;
      if (dist[ni] !== -1 || ((nx !== tx || ny !== ty) && blocked(nx, ny))) continue;
      dist[ni] = dist[cur] + 1; q[qt++] = ni;
    }
  }
  return Infinity;
}

/** Linia wzroku między kafelkami (Bresenham); opaque(x, y) zasłania widok. */
export function lineOfSight(x0, y0, x1, y1, opaque) {
  let dx = Math.abs(x1 - x0), sx = x0 < x1 ? 1 : -1, dy = -Math.abs(y1 - y0), sy = y0 < y1 ? 1 : -1, err = dx + dy;
  let x = x0, y = y0;
  for (;;) {
    if (x === x1 && y === y1) return true;
    if (!(x === x0 && y === y0) && opaque(x, y)) return false;
    const e2 = 2 * err;
    if (e2 >= dy) { err += dy; x += sx; }
    if (e2 <= dx) { err += dx; y += sy; }
  }
}

/** Kafelki w stożku widzenia: przed postacią do `range` kafelków, poszerzający się co 2 kafelki. */
export function visionCone(x, y, dir, range, opaque, inside) {
  const out = [];
  const fx = DX[dir], fy = DY[dir];
  const px = -fy, py = fx; // kierunek poprzeczny
  for (let d = 1; d <= range; d++) {
    const half = Math.min(2, Math.floor((d + 1) / 2));
    for (let s = -half; s <= half; s++) {
      const tx = x + fx * d + px * s, ty = y + fy * d + py * s;
      if (!inside(tx, ty)) continue;
      if (opaque(tx, ty)) continue;
      if (lineOfSight(x, y, tx, ty, opaque)) out.push([tx, ty]);
    }
  }
  return out;
}
