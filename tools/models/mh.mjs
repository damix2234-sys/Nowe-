// Wczytywanie danych MakeHuman (CC0): siatka bazowa, kształty (targets), szkielet i wagi skóry z MPFB,
// dopasowanie akcesoriów (.mhclo: oczy, brwi, rzęsy, włosy). Współrzędne MakeHuman: oś Y w górę, przód +Z,
// jednostka decymetr. Eksport w metrach.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

export const MH = process.env.MH_DIR || path.resolve(process.env.HOME || '/root', 'mh');
export const SYS = (...p) => path.join(MH, 'sys', ...p);
export const DATA = (...p) => path.join(MH, 'data', ...p);

// ---------------------------------------------------------------------------------------------
// OBJ
// ---------------------------------------------------------------------------------------------
export function loadObj(file) {
  const v = [], vt = [], faces = [];
  let g = '', mat = '';
  for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
    const p = line.trim().split(/\s+/);
    if (p[0] === 'v') v.push(+p[1], +p[2], +p[3]);
    else if (p[0] === 'vt') vt.push(+p[1], +p[2]);
    else if (p[0] === 'g') g = p.slice(1).join(' ');
    else if (p[0] === 'usemtl') mat = p.slice(1).join(' ');
    else if (p[0] === 'f') {
      const fv = [], ft = [];
      for (const q of p.slice(1)) { const [a, b] = q.split('/'); fv.push(+a - 1); ft.push(b ? +b - 1 : -1); }
      faces.push({ v: fv, t: ft, g, mat });
    }
  }
  return { v: Float64Array.from(v), vt: Float64Array.from(vt), faces };
}

// ---------------------------------------------------------------------------------------------
// kształty (targets)
// ---------------------------------------------------------------------------------------------
const tcache = new Map();
export function loadTarget(rel) {
  if (tcache.has(rel)) return tcache.get(rel);
  let f = DATA('targets', rel);
  if (!fs.existsSync(f) && fs.existsSync(f + '.gz')) f += '.gz';
  if (!fs.existsSync(f)) throw new Error('brak kształtu ' + rel);
  const txt = f.endsWith('.gz') ? zlib.gunzipSync(fs.readFileSync(f)).toString('utf8') : fs.readFileSync(f, 'utf8');
  const idx = [], d = [];
  for (const line of txt.split('\n')) {
    if (!line || line[0] === '#') continue;
    const p = line.trim().split(/\s+/);
    if (p.length < 4) continue;
    idx.push(+p[0]); d.push(+p[1], +p[2], +p[3]);
  }
  const t = { idx: Int32Array.from(idx), d: Float64Array.from(d) };
  tcache.set(rel, t);
  return t;
}

export function applyTargets(v, list) {
  const out = Float64Array.from(v);
  for (const [rel, w] of list) {
    if (!w) continue;
    const t = loadTarget(rel);
    for (let i = 0; i < t.idx.length; i++) {
      const k = t.idx[i] * 3;
      out[k] += t.d[i * 3] * w; out[k + 1] += t.d[i * 3 + 1] * w; out[k + 2] += t.d[i * 3 + 2] * w;
    }
  }
  return out;
}

/** Interpolacja suwaka MakeHuman na dwa sąsiednie kształty: [[nazwa, waga], ...]. */
function split3(x, low, mid, high) {
  if (x < 0.5) { const t = x / 0.5; return [[low, 1 - t], [mid, t]]; }
  const t = (x - 0.5) / 0.5;
  return [[mid, 1 - t], [high, t]];
}

/**
 * Kształty makro dla dorosłego mężczyzny (25 lat). opts: muscle, weight, height, prop (0..1, 0.5 neutralnie),
 * race: { african, asian, caucasian } (suma 1).
 */
export function macroTargets({ muscle = 0.5, weight = 0.5, height = 0.5, prop = 0.5, race = { caucasian: 1 } }) {
  const out = [];
  const mus = split3(muscle, 'minmuscle', 'averagemuscle', 'maxmuscle');
  const wgt = split3(weight, 'minweight', 'averageweight', 'maxweight');
  for (const [m, mw] of mus) for (const [w, ww] of wgt) {
    if (mw * ww <= 0) continue;
    out.push([`macrodetails/universal-male-young-${m}-${w}.target`, mw * ww]);
    if (height !== 0.5) out.push([`macrodetails/height/male-young-${m}-${w}-${height > 0.5 ? 'maxheight' : 'minheight'}.target`, mw * ww * Math.abs(height - 0.5) * 2]);
    if (prop !== 0.5) out.push([`macrodetails/proportions/male-young-${m}-${w}-${prop > 0.5 ? 'idealproportions' : 'uncommonproportions'}.target`, mw * ww * Math.abs(prop - 0.5) * 2]);
  }
  for (const [r, s] of Object.entries(race)) if (s > 0) out.push([`macrodetails/${r}-male-young.target`, s]);
  return out;
}

// ---------------------------------------------------------------------------------------------
// baza: siatka, grupy, szkielet, wagi
// ---------------------------------------------------------------------------------------------
let BASE = null;
export function base() {
  if (BASE) return BASE;
  const obj = loadObj(DATA('3dobjs', 'base.obj'));
  const groups = {};
  obj.faces.forEach((f, i) => { (groups[f.g] = groups[f.g] || []).push(i); });
  const rig = JSON.parse(fs.readFileSync(DATA('rigs', 'standard', 'rig.cmu_mb.json'), 'utf8'));
  const wj = JSON.parse(fs.readFileSync(DATA('rigs', 'standard', 'weights.cmu_mb.json'), 'utf8'));
  const nv = obj.v.length / 3;
  // wagi per wierzchołek: [[kość, waga], ...]
  const vw = Array.from({ length: nv }, () => []);
  for (const [bone, list] of Object.entries(wj.weights)) for (const [vi, w] of list) if (w > 0) vw[vi].push([bone, w]);
  BASE = { obj, groups, rig, vw, nv };
  return BASE;
}

/** Wierzchołki należące do ścian grupy. */
export function groupVerts(name) {
  const B = base();
  const s = new Set();
  for (const fi of B.groups[name] || []) for (const vi of B.obj.faces[fi].v) s.add(vi);
  return [...s];
}

function centroid(v, ids) {
  let x = 0, y = 0, z = 0;
  for (const i of ids) { x += v[i * 3]; y += v[i * 3 + 1]; z += v[i * 3 + 2]; }
  return [x / ids.length, y / ids.length, z / ids.length];
}

/** Pozycje głów i ogonów kości dla danej (zmorfowanej) siatki. */
export function skeleton(v) {
  const B = base();
  const pos = (spec) => {
    if (spec.strategy === 'CUBE') return centroid(v, groupVerts(spec.cube_name));
    if (spec.strategy === 'MEAN') return centroid(v, spec.vertex_indices);
    if (spec.strategy === 'VERTEX') return centroid(v, [spec.vertex_index]);
    throw new Error('strategia ' + spec.strategy);
  };
  const bones = {};
  for (const [name, b] of Object.entries(B.rig)) bones[name] = { name, parent: b.parent || null, head: pos(b.head), tail: pos(b.tail), roll: b.roll || 0 };
  // kolejność: rodzic przed dzieckiem
  const order = [];
  const seen = new Set();
  const visit = (n) => { if (seen.has(n)) return; const p = bones[n].parent; if (p) visit(p); seen.add(n); order.push(n); };
  Object.keys(bones).forEach(visit);
  return { bones, order };
}

// ---------------------------------------------------------------------------------------------
// akcesoria .mhclo
// ---------------------------------------------------------------------------------------------
export function loadMhclo(file) {
  const dir = path.dirname(file);
  const lines = fs.readFileSync(file, 'utf8').split('\n');
  const P = { dir, refs: [], scale: {}, del: [], props: {} };
  let mode = null;
  for (const raw of lines) {
    const line = raw.trim();
    if (!line || line[0] === '#') { continue; }
    const p = line.split(/\s+/);
    if (mode === 'verts' && /^-?\d/.test(p[0]) && (p.length === 1 || p.length === 9)) {
      if (p.length === 1) P.refs.push({ v: [+p[0], +p[0], +p[0]], w: [1, 0, 0], d: [0, 0, 0] });
      else P.refs.push({ v: [+p[0], +p[1], +p[2]], w: [+p[3], +p[4], +p[5]], d: [+p[6], +p[7], +p[8]] });
      continue;
    }
    if (mode === 'delete_verts' && /^\d/.test(p[0])) {
      for (const q of p) { if (q.includes('-')) { const [a, b] = q.split('-').map(Number); for (let i = a; i <= b; i++) P.del.push(i); } else P.del.push(+q); }
      continue;
    }
    // klucze między danymi (np. material po verts) nie kończą sekcji wierzchołków
    if (p[0] === 'verts') mode = 'verts';
    else if (p[0] === 'delete_verts') mode = 'delete_verts';
    else if (p[0] === 'x_scale' || p[0] === 'y_scale' || p[0] === 'z_scale') P.scale[p[0][0]] = [+p[1], +p[2], +p[3]];
    else P.props[p[0]] = p.slice(1).join(' ');
  }
  P.obj = loadObj(path.join(dir, P.props.obj_file));
  if (P.obj.v.length / 3 !== P.refs.length) throw new Error(`mhclo ${file}: ${P.obj.v.length / 3} wierzchołków, ${P.refs.length} odniesień`);
  if (P.props.material) P.mat = loadMhmat(path.join(dir, P.props.material));
  return P;
}

export function loadMhmat(file) {
  const m = { dir: path.dirname(file) };
  for (const raw of fs.readFileSync(file, 'utf8').split('\n')) {
    const line = raw.trim();
    if (!line || line[0] === '#') continue;
    const i = line.indexOf(' ');
    if (i < 0) continue;
    m[line.slice(0, i)] = line.slice(i + 1).trim();
  }
  for (const k of ['diffuseTexture', 'normalmapTexture', 'transparencymapTexture', 'specularmapTexture']) {
    if (m[k]) { const f = path.join(m.dir, path.basename(m[k])); m[k] = fs.existsSync(f) ? f : null; }
  }
  return m;
}

/** Położenie wierzchołków akcesorium na danym ciele. */
export function fitProxy(P, v) {
  const sc = { x: 1, y: 1, z: 1 };
  for (const [ax, k] of [['x', 0], ['y', 1], ['z', 2]]) {
    const s = P.scale[ax];
    if (s) sc[ax] = Math.abs(v[s[0] * 3 + k] - v[s[1] * 3 + k]) / s[2];
  }
  const out = new Float64Array(P.refs.length * 3);
  P.refs.forEach((r, i) => {
    for (let k = 0; k < 3; k++) {
      out[i * 3 + k] = r.w[0] * v[r.v[0] * 3 + k] + r.w[1] * v[r.v[1] * 3 + k] + r.w[2] * v[r.v[2] * 3 + k];
    }
    out[i * 3] += r.d[0] * sc.x; out[i * 3 + 1] += r.d[1] * sc.y; out[i * 3 + 2] += r.d[2] * sc.z;
  });
  return out;
}

/** Wagi skóry akcesorium z wag ciała (kombinacja trzech wierzchołków odniesienia). */
export function proxyWeights(P) {
  const B = base();
  return P.refs.map((r) => {
    const acc = new Map();
    for (let k = 0; k < 3; k++) {
      if (!r.w[k]) continue;
      for (const [b, w] of B.vw[r.v[k]]) acc.set(b, (acc.get(b) || 0) + w * r.w[k]);
    }
    return [...acc.entries()];
  });
}

/** Najwyżej 4 wpływy, znormalizowane. */
export function top4(list) {
  const s = list.filter(([, w]) => w > 1e-4).sort((a, b) => b[1] - a[1]).slice(0, 4);
  const t = s.reduce((a, [, w]) => a + w, 0) || 1;
  return s.map(([b, w]) => [b, w / t]);
}
