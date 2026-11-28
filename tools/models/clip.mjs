// Cięcie siatki gładkimi liniami (izolinie funkcji skalarnych): strój ma równe krawędzie kołnierza, rękawów,
// pasa, nogawek i getrów, a ciało pod spodem jest wycinane tą samą linią (bez szczelin).
// Wielokąt: { ids: [id wierzchołka], uvs: [[u, v]] }. Wierzchołki w tablicy V: id → { p, n, w: Map(kość → waga) }.

export class Mesh {
  constructor() { this.V = new Map(); this.polys = []; }
}

const lerp3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

function lerpW(a, b, t) {
  const m = new Map();
  for (const [k, w] of a) m.set(k, (m.get(k) || 0) + w * (1 - t));
  for (const [k, w] of b) m.set(k, (m.get(k) || 0) + w * t);
  return m;
}

/**
 * Przycina wielokąty do części, w której fn(wierzchołek) <= 0 (keep='neg') albo > 0 (keep='pos').
 * fid: identyfikator funkcji (do wspólnych wierzchołków na krawędziach sąsiednich ścian).
 */
export function clip(V, polys, fn, fid, keep = 'neg') {
  const val = new Map();
  const f = (id) => { if (!val.has(id)) val.set(id, fn(V.get(id))); return val.get(id); };
  const inside = (s) => (keep === 'neg' ? s <= 0 : s > 0);
  const out = [];
  for (const P of polys) {
    const n = P.ids.length;
    const s = P.ids.map(f);
    const ins = s.map(inside);
    if (ins.every(Boolean)) { out.push(P); continue; }
    if (!ins.some(Boolean)) continue;
    const ids = [], uvs = [];
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      if (ins[i]) { ids.push(P.ids[i]); uvs.push(P.uvs[i]); }
      if (ins[i] !== ins[j]) {
        const a = P.ids[i], b = P.ids[j];
        const t = s[i] / (s[i] - s[j]);
        const [lo, hi, tt] = String(a) < String(b) ? [a, b, t] : [b, a, 1 - t];
        const key = `${fid}|${lo}|${hi}`;
        if (!V.has(key)) {
          const A = V.get(lo), B = V.get(hi);
          V.set(key, { p: lerp3(A.p, B.p, tt), n: norm(lerp3(A.n, B.n, tt)), w: lerpW(A.w, B.w, tt), src: [lo, hi, tt] });
        }
        ids.push(key);
        const ua = P.uvs[i], ub = P.uvs[j];
        uvs.push([ua[0] + (ub[0] - ua[0]) * t, ua[1] + (ub[1] - ua[1]) * t]);
      }
    }
    if (ids.length >= 3) out.push({ ids, uvs });
  }
  return out;
}

export function norm(v) { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }

/** Normalne wierzchołków z geometrii wielokątów (dla dowolnych pozycji pos: id → [x,y,z]). */
export function polyNormals(polys, pos) {
  const n = new Map();
  for (const P of polys) {
    const ids = P.ids;
    for (let i = 1; i + 1 < ids.length; i++) {
      const a = pos(ids[0]), b = pos(ids[i]), c = pos(ids[i + 1]);
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
      const wx = c[0] - a[0], wy = c[1] - a[1], wz = c[2] - a[2];
      const cr = [uy * wz - uz * wy, uz * wx - ux * wz, ux * wy - uy * wx];
      for (const k of [ids[0], ids[i], ids[i + 1]]) {
        const o = n.get(k) || [0, 0, 0];
        o[0] += cr[0]; o[1] += cr[1]; o[2] += cr[2];
        n.set(k, o);
      }
    }
  }
  for (const [k, v] of n) n.set(k, norm(v));
  return n;
}

export function adjacency(polys) {
  const nb = new Map();
  const edges = new Map();
  for (const P of polys) {
    const ids = P.ids;
    for (let i = 0; i < ids.length; i++) {
      const a = ids[i], b = ids[(i + 1) % ids.length];
      if (!nb.has(a)) nb.set(a, new Set());
      if (!nb.has(b)) nb.set(b, new Set());
      nb.get(a).add(b); nb.get(b).add(a);
      const k = String(a) < String(b) ? `${a}#${b}` : `${b}#${a}`;
      edges.set(k, (edges.get(k) || 0) + 1);
    }
  }
  const bnd = new Set();
  for (const [k, c] of edges) if (c === 1) { const [a, b] = k.split('#'); bnd.add(a); bnd.add(b); }
  // identyfikatory liczbowe zapisane jako tekst w kluczach krawędzi: przywrócenie typu
  const fix = new Set();
  for (const id of bnd) fix.add(/^\d+$/.test(id) ? Number(id) : id);
  return { nb, bnd: fix };
}

/** Wygładzanie Laplace'a z unieruchomionym brzegiem (strój bez anatomicznych szczegółów ciała). */
export function smooth(polys, pos, iters, lam = 0.4) {
  const { nb, bnd } = adjacency(polys);
  let p = new Map();
  for (const id of nb.keys()) p.set(id, pos(id).slice());
  for (let it = 0; it < iters; it++) {
    const q = new Map();
    for (const [id, ns] of nb) {
      const cur = p.get(id);
      if (bnd.has(id)) { q.set(id, cur); continue; }
      let x = 0, y = 0, z = 0;
      for (const u of ns) { const o = p.get(u); x += o[0]; y += o[1]; z += o[2]; }
      const k = ns.size;
      q.set(id, [cur[0] + lam * (x / k - cur[0]), cur[1] + lam * (y / k - cur[1]), cur[2] + lam * (z / k - cur[2])]);
    }
    p = q;
  }
  return p;
}

/**
 * Układanie tkaniny na ciele: najpierw wypełnianie wklęsłości (wierzchołek przesuwa się ku średniej sąsiadów
 * tylko na zewnątrz ciała: znika zagłębienie pod mięśniami piersiowymi, mostek, krocze), potem wygładzanie
 * Taubina (bez kurczenia się powierzchni). Brzeg nieruchomy. mask(id) 0..1 ogranicza wypełnianie.
 */
export function drape(polys, pos, nrm, { fill = 60, taubin = 10, mask = () => 1, lam = 0.5 } = {}) {
  const { nb, bnd } = adjacency(polys);
  let p = new Map();
  for (const id of nb.keys()) p.set(id, pos(id).slice());
  const avg = (ns) => { let x = 0, y = 0, z = 0; for (const u of ns) { const o = p.get(u); x += o[0]; y += o[1]; z += o[2]; } const k = ns.size; return [x / k, y / k, z / k]; };
  for (let it = 0; it < fill; it++) {
    const q = new Map();
    for (const [id, ns] of nb) {
      const cur = p.get(id);
      const m = bnd.has(id) ? 0 : mask(id);
      if (m <= 0) { q.set(id, cur); continue; }
      const a = avg(ns), d = [a[0] - cur[0], a[1] - cur[1], a[2] - cur[2]];
      const n = nrm(id);
      if (d[0] * n[0] + d[1] * n[1] + d[2] * n[2] <= 0) { q.set(id, cur); continue; }
      q.set(id, [cur[0] + lam * m * d[0], cur[1] + lam * m * d[1], cur[2] + lam * m * d[2]]);
    }
    p = q;
  }
  for (let it = 0; it < taubin; it++) {
    for (const f of [0.5, -0.53]) {
      const q = new Map();
      for (const [id, ns] of nb) {
        const cur = p.get(id);
        if (bnd.has(id)) { q.set(id, cur); continue; }
        const a = avg(ns);
        q.set(id, [cur[0] + f * (a[0] - cur[0]), cur[1] + f * (a[1] - cur[1]), cur[2] + f * (a[2] - cur[2])]);
      }
      p = q;
    }
  }
  return p;
}

// otoczka wypukła 2D (Andrew), punkty [x, z]
function hull2(pts) {
  const p = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (p.length < 3) return p;
  const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [], up = [];
  for (const q of p) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
  for (let i = p.length - 1; i >= 0; i--) { const q = p[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); }
  up.pop(); lo.pop();
  return lo.concat(up);
}
// odległość od środka c do brzegu otoczki w kierunku kąta th
function hullRadius(H, c, th) {
  const ux = Math.cos(th), uz = Math.sin(th);
  let best = 0;
  for (let i = 0; i < H.length; i++) {
    const a = H[i], b = H[(i + 1) % H.length];
    const ex = b[0] - a[0], ez = b[1] - a[1];
    const den = ux * ez - uz * ex;
    if (Math.abs(den) < 1e-12) continue;
    const ax = a[0] - c[0], az = a[1] - c[1];
    const t = (ax * ez - az * ex) / den, s = (ax * uz - az * ux) / den;
    if (t > 0 && s >= -1e-6 && s <= 1 + 1e-6) best = Math.max(best, t);
  }
  return best;
}

/**
 * Owijanie materiału po otoczce wypukłej przekrojów poziomych (koszulka bez zarysu piersi i brzucha, spodenki
 * przechodzące nad kroczem). Dla każdego plastra wysokości: otoczka wypukła wierzchołków z maską > 0,5;
 * wierzchołek odsuwany na zewnątrz do otoczki (z wagą maski). drop: { from (y), front, back } ogranicza, jak szybko
 * przód (tył) materiału może się cofać w dół od klatki (tkanina zwisa z klatki piersiowej, a nie przylega do brzucha).
 */
export function hullWrap(polys, pos, { mask, dy = 0.15, nTh = 72, drop = null, frontDir = Math.PI / 2 } = {}) {
  const ids = new Set();
  for (const P of polys) for (const id of P.ids) ids.add(id);
  const all = [...ids].map((id) => ({ id, p: pos(id), m: mask(id) }));
  const core = all.filter((v) => v.m > 0.5);
  if (core.length < 10) return new Map(all.map((v) => [v.id, v.p.slice()]));
  const y0 = Math.min(...core.map((v) => v.p[1])) - dy, y1 = Math.max(...core.map((v) => v.p[1])) + dy;
  const NK = Math.max(2, Math.ceil((y1 - y0) / dy));
  const slices = Array.from({ length: NK }, () => []);
  for (const v of core) slices[Math.min(NK - 1, Math.floor((v.p[1] - y0) / dy))].push([v.p[0], v.p[2]]);
  // otoczki i środki plastrów (z sąsiednimi plastrami dla ciągłości)
  const H = [], C = [];
  for (let k = 0; k < NK; k++) {
    const pts = [];
    for (let j = k - 1; j <= k + 1; j++) if (slices[j]) pts.push(...slices[j]);
    if (pts.length < 3) { H.push(null); C.push(null); continue; }
    const h = hull2(pts);
    H.push(h);
    C.push(h.reduce((a, q) => [a[0] + q[0] / h.length, a[1] + q[1] / h.length], [0, 0]));
  }
  for (let k = 0; k < NK; k++) if (!H[k]) { const j = H.findIndex((x) => x); H[k] = H[j]; C[k] = C[j]; }
  // wygładzony środek
  const Cs = C.map((_, k) => { let x = 0, z = 0, n = 0; for (let j = k - 2; j <= k + 2; j++) if (C[j]) { x += C[j][0]; z += C[j][1]; n++; } return [x / n, z / n]; });
  // promień otoczki na siatce (plaster × kąt)
  const R = [];
  for (let k = 0; k < NK; k++) { const row = []; for (let j = 0; j < nTh; j++) row.push(hullRadius(H[k], Cs[k], (j / nTh) * 2 * Math.PI)); R.push(row); }
  // zwis tkaniny z klatki: z góry w dół promień maleje najwyżej o drop.front (z przodu) / drop.back (z tyłu) na jednostkę
  if (drop) {
    const kFrom = Math.max(0, Math.min(NK - 1, Math.floor((drop.from - y0) / dy)));
    for (let j = 0; j < nTh; j++) {
      const th = (j / nTh) * 2 * Math.PI;
      const df = Math.abs(Math.atan2(Math.sin(th - frontDir), Math.cos(th - frontDir)));
      const fw = Math.max(0, 1 - df / (Math.PI * 0.42)), bw = Math.max(0, (df - Math.PI * 0.58) / (Math.PI * 0.42));
      if (fw <= 0 && bw <= 0) continue;
      const slope = fw > 0 ? drop.front : drop.back, w = Math.max(fw, bw);
      for (let k = kFrom - 1; k >= 0; k--) {
        const tgt = R[k + 1][j] - slope * dy;
        if (tgt > R[k][j]) R[k][j] += w * (tgt - R[k][j]);
      }
    }
  }
  const at = (y, th) => {
    const fk = Math.max(0, Math.min(NK - 1.001, (y - y0) / dy - 0.5));
    const k = Math.floor(fk), tk = fk - k;
    let fj = ((th / (2 * Math.PI)) * nTh) % nTh; if (fj < 0) fj += nTh;
    const j = Math.floor(fj), tj = fj - j, j2 = (j + 1) % nTh;
    const r0 = R[k][j] * (1 - tj) + R[k][j2] * tj, r1 = R[k + 1][j] * (1 - tj) + R[k + 1][j2] * tj;
    const c0 = Cs[k], c1 = Cs[k + 1];
    return { r: r0 * (1 - tk) + r1 * tk, c: [c0[0] * (1 - tk) + c1[0] * tk, c0[1] * (1 - tk) + c1[1] * tk] };
  };
  const out = new Map();
  for (const v of all) {
    if (v.m <= 0) { out.set(v.id, v.p.slice()); continue; }
    const fk = Math.max(0, Math.min(NK - 1.001, (v.p[1] - y0) / dy - 0.5)), k = Math.floor(fk), tk = fk - k;
    const c = [Cs[k][0] * (1 - tk) + Cs[k + 1][0] * tk, Cs[k][1] * (1 - tk) + Cs[k + 1][1] * tk];
    const dx = v.p[0] - c[0], dz = v.p[2] - c[1];
    const r = Math.hypot(dx, dz), th = Math.atan2(dz, dx);
    const { r: rh } = at(v.p[1], th);
    const nr = r + v.m * Math.max(0, rh - r);
    const k2 = r > 1e-6 ? nr / r : 1;
    out.set(v.id, [c[0] + dx * k2, v.p[1], c[1] + dz * k2]);
  }
  return out;
}
