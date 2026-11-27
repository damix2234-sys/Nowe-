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
