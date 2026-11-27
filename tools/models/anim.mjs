// Nagrania ruchu CMU (ASF/AMC, darmowe do każdego użytku) → animacje szkieletu piłkarza (MakeHuman cmu_mb).
// Przeniesienie ruchu: obrót świata każdej kości źródłowej względem pozy spoczynkowej, z wyrównaniem kierunku
// kości (źródło w pozie T, cel w pozie A) i osi skrętu.
import fs from 'node:fs';

// ---------------------------------------------------------------------------------------------
// macierze 3x3 (wierszowo), kwaterniony [x, y, z, w]
// ---------------------------------------------------------------------------------------------
export const I3 = () => [1, 0, 0, 0, 1, 0, 0, 0, 1];
export function mul(a, b) {
  const r = new Array(9);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) r[i * 3 + j] = a[i * 3] * b[j] + a[i * 3 + 1] * b[3 + j] + a[i * 3 + 2] * b[6 + j];
  return r;
}
export const tr = (a) => [a[0], a[3], a[6], a[1], a[4], a[7], a[2], a[5], a[8]];
export const mv = (m, v) => [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]];
const rad = (d) => (d * Math.PI) / 180;
export function rx(a) { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, c, -s, 0, s, c]; }
export function ry(a) { const c = Math.cos(a), s = Math.sin(a); return [c, 0, s, 0, 1, 0, -s, 0, c]; }
export function rz(a) { const c = Math.cos(a), s = Math.sin(a); return [c, -s, 0, s, c, 0, 0, 0, 1]; }
export const norm = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** Macierz z kolumn (oś kości, oś odniesienia, trzecia). */
export function frame(aim, ref) {
  const x = norm(aim);
  let r = ref;
  if (Math.abs(dot(x, norm(r))) > 0.92) r = Math.abs(x[1]) < 0.9 ? [0, 1, 0] : [0, 0, 1];
  const z = norm(cross(x, r));
  const y = cross(z, x);
  return [x[0], y[0], z[0], x[1], y[1], z[1], x[2], y[2], z[2]];
}

export function quatFromMat(m) {
  const [m00, m01, m02, m10, m11, m12, m20, m21, m22] = m;
  const t = m00 + m11 + m22;
  let x, y, z, w;
  if (t > 0) { const s = Math.sqrt(t + 1) * 2; w = 0.25 * s; x = (m21 - m12) / s; y = (m02 - m20) / s; z = (m10 - m01) / s; }
  else if (m00 > m11 && m00 > m22) { const s = Math.sqrt(1 + m00 - m11 - m22) * 2; w = (m21 - m12) / s; x = 0.25 * s; y = (m01 + m10) / s; z = (m02 + m20) / s; }
  else if (m11 > m22) { const s = Math.sqrt(1 + m11 - m00 - m22) * 2; w = (m02 - m20) / s; x = (m01 + m10) / s; y = 0.25 * s; z = (m12 + m21) / s; }
  else { const s = Math.sqrt(1 + m22 - m00 - m11) * 2; w = (m10 - m01) / s; x = (m02 + m20) / s; y = (m12 + m21) / s; z = 0.25 * s; }
  const l = Math.hypot(x, y, z, w);
  return [x / l, y / l, z / l, w / l];
}
export function matFromQuat([x, y, z, w]) {
  return [1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w),
    2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w),
    2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)];
}
export function slerp(a, b, t) {
  let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3];
  let bb = b;
  if (d < 0) { d = -d; bb = b.map((x) => -x); }
  if (d > 0.9995) { const r = a.map((x, i) => x + (bb[i] - x) * t); const l = Math.hypot(...r); return r.map((x) => x / l); }
  const th = Math.acos(d), s = Math.sin(th);
  const ka = Math.sin((1 - t) * th) / s, kb = Math.sin(t * th) / s;
  return a.map((x, i) => x * ka + bb[i] * kb);
}

// ---------------------------------------------------------------------------------------------
// ASF / AMC
// ---------------------------------------------------------------------------------------------
export function parseASF(file) {
  const txt = fs.readFileSync(file, 'utf8');
  const bones = { root: { name: 'root', dir: [0, 0, 0], len: 0, axis: [0, 0, 0], dof: ['tx', 'ty', 'tz', 'rx', 'ry', 'rz'], children: [] } };
  const lenScale = (() => { const m = /length\s+([\d.]+)/.exec(txt.slice(txt.indexOf(':units'))); return m ? +m[1] : 1; })();
  const bd = txt.slice(txt.indexOf(':bonedata'), txt.indexOf(':hierarchy'));
  for (const blk of bd.split(/\bbegin\b/).slice(1)) {
    const g = (k) => { const m = new RegExp(`\\b${k}\\s+([^\\n]+)`).exec(blk); return m ? m[1].trim() : null; };
    const name = g('name');
    const axis = g('axis').split(/\s+/);
    bones[name] = {
      name, dir: g('direction').split(/\s+/).map(Number), len: +g('length'),
      axis: axis.slice(0, 3).map(Number), axisOrder: axis[3] || 'XYZ',
      dof: g('dof') ? g('dof').split(/\s+/) : [], children: [],
    };
  }
  const hi = txt.slice(txt.indexOf(':hierarchy'));
  for (const line of hi.split('\n')) {
    const p = line.trim().split(/\s+/);
    if (p.length < 2 || p[0] === 'begin' || p[0] === ':hierarchy') continue;
    if (!bones[p[0]]) continue;
    for (const c of p.slice(1)) { bones[p[0]].children.push(c); bones[c].parent = p[0]; }
  }
  for (const b of Object.values(bones)) {
    const [ax, ay, az] = b.axis.map(rad);
    b.C = mul(rz(az), mul(ry(ay), rx(ax)));
    b.Ci = tr(b.C);
  }
  // jednostki: długości w pliku × (1 / length) cali → metry
  const toM = (1 / lenScale) * 0.0254;
  return { bones, toM };
}

export function parseAMC(file) {
  const frames = [];
  let cur = null;
  for (const raw of fs.readFileSync(file, 'utf8').split('\n')) {
    const line = raw.trim();
    if (!line || line[0] === '#' || line[0] === ':') continue;
    if (/^\d+$/.test(line)) { cur = {}; frames.push(cur); continue; }
    const p = line.split(/\s+/);
    if (cur) cur[p[0]] = p.slice(1).map(Number);
  }
  return frames;
}

/** Obroty świata (względem pozy spoczynkowej) i pozycje stawów dla klatki. */
export function fk(asf, fr) {
  const { bones, toM } = asf;
  const D = {}, P = {};
  const visit = (name, parentD, parentEnd) => {
    const b = bones[name];
    const vals = fr[name] || [];
    let M = I3();
    let t = [0, 0, 0];
    b.dof.forEach((d, i) => {
      const v = vals[i] || 0;
      if (d === 'tx') t[0] = v; else if (d === 'ty') t[1] = v; else if (d === 'tz') t[2] = v;
    });
    // obroty w kolejności z pliku (rx, ry, rz) → M = Rz * Ry * Rx
    const ang = { rx: 0, ry: 0, rz: 0 };
    b.dof.forEach((d, i) => { if (d[0] === 'r') ang[d] = rad(vals[i] || 0); });
    M = mul(rz(ang.rz), mul(ry(ang.ry), rx(ang.rx)));
    const L = mul(b.C, mul(M, b.Ci));
    const Dw = mul(parentD, L);
    D[name] = Dw;
    let end;
    if (name === 'root') end = t.map((x) => x * toM);
    else { const seg = mv(Dw, b.dir.map((x) => x * b.len * toM)); end = [parentEnd[0] + seg[0], parentEnd[1] + seg[1], parentEnd[2] + seg[2]]; }
    P[name] = end;
    for (const c of b.children) visit(c, Dw, end);
  };
  visit('root', I3(), [0, 0, 0]);
  return { D, P };
}

// ---------------------------------------------------------------------------------------------
// przeniesienie na szkielet docelowy
// ---------------------------------------------------------------------------------------------
export const MAP = {
  Hips: 'root', LHipJoint: 'lhipjoint', LeftUpLeg: 'lfemur', LeftLeg: 'ltibia', LeftFoot: 'lfoot', LeftToeBase: 'ltoes',
  RHipJoint: 'rhipjoint', RightUpLeg: 'rfemur', RightLeg: 'rtibia', RightFoot: 'rfoot', RightToeBase: 'rtoes',
  LowerBack: 'lowerback', Spine: 'upperback', Spine1: 'thorax', Neck: 'lowerneck', Neck1: 'upperneck', Head: 'head',
  LeftShoulder: 'lclavicle', LeftArm: 'lhumerus', LeftForeArm: 'lradius', LeftHand: 'lwrist', LeftFingerBase: 'lhand', LeftHandFinger1: 'lfingers', LThumb: 'lthumb',
  RightShoulder: 'rclavicle', RightArm: 'rhumerus', RightForeArm: 'rradius', RightHand: 'rwrist', RightFingerBase: 'rhand', RightHandFinger1: 'rfingers', RThumb: 'rthumb',
};

/** Oś odniesienia skrętu: przód, a dla kości skierowanych do przodu (stopy) góra. */
const refFor = (aim) => (Math.abs(norm(aim)[2]) > 0.7 ? [0, 1, 0] : [0, 0, 1]);

/**
 * Przygotowanie wyrównania: dla każdej kości docelowej macierz Q = F_źródło · F_celᵀ.
 * target: { bones: {name: {head, tail, parent}}, order } (metry).
 */
export function alignment(asf, target) {
  const Q = {};
  for (const name of target.order) {
    const tb = target.bones[name];
    const src = asf.bones[MAP[name]];
    const tAim = [tb.tail[0] - tb.head[0], tb.tail[1] - tb.head[1], tb.tail[2] - tb.head[2]];
    if (!src || name === 'Hips') { Q[name] = mul(frame([0, 1, 0], [0, 0, 1]), tr(frame(tAim, [0, 0, 1]))); continue; }
    const sAim = src.dir;
    Q[name] = mul(frame(sAim, refFor(sAim)), tr(frame(tAim, refFor(tAim))));
  }
  return Q;
}

/** Lokalne obroty kości docelowych (kwaterniony) dla klatki. */
export function retargetFrame(asf, target, Q, fr, yaw = I3()) {
  const { D, P } = fk(asf, fr);
  const W = {}, local = {};
  for (const name of target.order) {
    const src = MAP[name];
    const Ds = D[src] ? mul(yaw, D[src]) : null;
    const tb = target.bones[name];
    W[name] = Ds ? mul(Ds, Q[name]) : (tb.parent ? W[tb.parent] : I3());
    const Lm = tb.parent ? mul(tr(W[tb.parent]), W[name]) : W[name];
    local[name] = quatFromMat(Lm);
  }
  return { local, W, P, root: mv(yaw, P.root) };
}

/** Pozycje stawów celu (dla kontroli i ustawienia na ziemi) z lokalnych obrotów. */
export function targetFK(target, local, hipsPos) {
  const W = {}, pos = {};
  for (const name of target.order) {
    const tb = target.bones[name];
    const R = matFromQuat(local[name]);
    if (!tb.parent) { W[name] = R; pos[name] = hipsPos; continue; }
    W[name] = mul(W[tb.parent], R);
    const ph = target.bones[tb.parent].head;
    const off = [tb.head[0] - ph[0], tb.head[1] - ph[1], tb.head[2] - ph[2]];
    const o = mv(W[tb.parent], off);
    pos[name] = [pos[tb.parent][0] + o[0], pos[tb.parent][1] + o[1], pos[tb.parent][2] + o[2]];
  }
  // końce stóp (palce)
  for (const n of ['LeftToeBase', 'RightToeBase', 'Head']) {
    const tb = target.bones[n];
    const off = [tb.tail[0] - tb.head[0], tb.tail[1] - tb.head[1], tb.tail[2] - tb.head[2]];
    const o = mv(W[n], off);
    pos[n + '_end'] = [pos[n][0] + o[0], pos[n][1] + o[1], pos[n][2] + o[2]];
  }
  return pos;
}
