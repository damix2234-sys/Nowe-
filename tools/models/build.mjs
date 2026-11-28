// Budowa modeli 3D piłkarzy do trybu zawodnika: realistyczne ciała MakeHuman (CC0) z twarzą, oczami, brwiami,
// rzęsami i włosami, strój piłkarski wycięty z siatki ciała (koszulka, spodenki, getry, buty, numer na plecach),
// strój bramkarza z długimi rękawami i rękawicami, szkielet zgodny z nagraniami ruchu CMU.
// Uruchomienie: MH_DIR=<katalog danych MakeHuman> node build.mjs  → www/models/players/*.glb
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { Document, NodeIO } from '@gltf-transform/core';
import * as M from './mh.mjs';
import { clip, polyNormals, smooth, adjacency, drape, hullWrap } from './clip.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const OUT = path.join(ROOT, 'www', 'models', 'players');
const TMP = process.env.TMP_DIR || path.join(process.env.MH_DIR || '.', '..', 'tex');
fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(TMP, { recursive: true });
const S = 0.1; // decymetry → metry

// ---------------------------------------------------------------------------------------------
// warianty wyglądu (ciało, rasa, skóra, oczy, brwi, włosy)
// ---------------------------------------------------------------------------------------------
const HAIR_PACK = (n) => path.join(M.MH, 'hair1', 'hair', n, `${n}.mhclo`);
export const VARIANTS = [
  { id: 'p0', race: { caucasian: 1 }, skin: 'sys:young_caucasian_male', eyes: 'brown', brows: 'eyebrow001', lashes: 'eyelashes02', hair: 'sys:short02', muscle: 0.72, weight: 0.42, height: 0.55, prop: 0.8 },
  { id: 'p1', race: { caucasian: 1 }, skin: 'sys:young_caucasian_male2', eyes: 'blue', brows: 'eyebrow006', lashes: 'eyelashes02', hair: 'sys:short04', hairTint: [1.25, 1.12, 0.9], muscle: 0.68, weight: 0.38, height: 0.58, prop: 0.75 },
  { id: 'p2', race: { african: 1 }, skin: 'sys:young_african_male', eyes: 'brown', brows: 'eyebrow009', lashes: 'eyelashes01', hair: 'sys:short03', hairTint: [0.35, 0.3, 0.28], muscle: 0.8, weight: 0.4, height: 0.57, prop: 0.8 },
  { id: 'p3', race: { african: 0.85, caucasian: 0.15 }, skin: 'mindfront_skin_male_african_middleage', eyes: 'brown', brows: 'eyebrow010', lashes: 'eyelashes01', hair: 'sys:afro01', muscle: 0.75, weight: 0.45, height: 0.55, prop: 0.7 },
  { id: 'p4', race: { asian: 1 }, skin: 'sys:young_asian_male', eyes: 'brown', brows: 'eyebrow003', lashes: 'eyelashes03', hair: 'sys:short02', hairTint: [0.3, 0.28, 0.27], muscle: 0.65, weight: 0.36, height: 0.6, prop: 0.75 },
  { id: 'p5', race: { caucasian: 0.6, african: 0.4 }, skin: 'toigo_light_skin_male_bronze', eyes: 'brownlight', brows: 'eyebrow002', lashes: 'eyelashes02', hair: 'sys:short01', muscle: 0.7, weight: 0.42, height: 0.52, prop: 0.8 },
  { id: 'p6', race: { caucasian: 1 }, skin: 'toigo_light_skin_male_ginger', eyes: 'green', brows: 'eyebrow005', lashes: 'eyelashes02', hair: 'sys:short04', hairTint: [1.15, 0.72, 0.45], muscle: 0.66, weight: 0.4, height: 0.56, prop: 0.75 },
  { id: 'p7', race: { caucasian: 1 }, skin: 'sys:middleage_caucasian_male', eyes: 'grey', brows: 'eyebrow007', lashes: 'eyelashes02', hair: 'sys:short03', muscle: 0.7, weight: 0.5, height: 0.54, prop: 0.7 },
  { id: 'p8', race: { asian: 0.5, caucasian: 0.5 }, skin: 'sys:middleage_asian_male', eyes: 'brown', brows: 'eyebrow004', lashes: 'eyelashes03', hair: 'sys:short01', hairTint: [0.45, 0.4, 0.36], muscle: 0.62, weight: 0.4, height: 0.53, prop: 0.75 },
  { id: 'p9', race: { caucasian: 1 }, skin: 'toigo_light_skin_male_freckles', eyes: 'lightblue', brows: 'eyebrow008', lashes: 'eyelashes02', hair: 'sys:short02', hairTint: [1.3, 1.18, 0.95], muscle: 0.7, weight: 0.38, height: 0.58, prop: 0.8 },
];

function skinFile(s) {
  if (s.startsWith('sys:')) { const n = s.slice(4); const m = M.loadMhmat(M.SYS('skins', n, `${n}.mhmat`)); return m.diffuseTexture; }
  const m = M.loadMhmat(path.join(M.MH, 'skins2', 'skins', s, `${s}.mhmat`));
  return m.diffuseTexture;
}
function hairFile(h) { return h.startsWith('sys:') ? M.SYS('hair', h.slice(4), `${h.slice(4)}.mhclo`) : HAIR_PACK(h); }

// drobne różnice twarzy (symetryczne kształty, małe wagi)
function faceTargets(seed) {
  let s = seed * 9301 + 49297;
  const rnd = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
  const pick = (dir, re) => fs.readdirSync(M.DATA('targets', dir)).filter((f) => re.test(f) && !/(^|-)[lr]-/.test(f));
  const out = [];
  for (const dir of ['nose', 'chin', 'mouth', 'head', 'cheek', 'forehead']) {
    const files = pick(dir, /\.target(\.gz)?$/);
    for (let k = 0; k < 2; k++) {
      const f = files[Math.floor(rnd() * files.length)];
      if (f) out.push([`${dir}/${f.replace(/\.gz$/, '')}`, 0.15 + rnd() * 0.3]);
    }
  }
  return out;
}


// ---------------------------------------------------------------------------------------------
// geometria pomocnicza
// ---------------------------------------------------------------------------------------------
function vertNormals(pos, faces, nv) {
  const n = new Float64Array(nv * 3);
  for (const f of faces) {
    const vs = f.v;
    for (let i = 1; i + 1 < vs.length; i++) {
      const a = vs[0] * 3, b = vs[i] * 3, c = vs[i + 1] * 3;
      const ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2];
      const wx = pos[c] - pos[a], wy = pos[c + 1] - pos[a + 1], wz = pos[c + 2] - pos[a + 2];
      const nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx;
      for (const k of [vs[0], vs[i], vs[i + 1]]) { n[k * 3] += nx; n[k * 3 + 1] += ny; n[k * 3 + 2] += nz; }
    }
  }
  for (let i = 0; i < nv; i++) {
    const l = Math.hypot(n[i * 3], n[i * 3 + 1], n[i * 3 + 2]) || 1;
    n[i * 3] /= l; n[i * 3 + 1] /= l; n[i * 3 + 2] /= l;
  }
  return n;
}

function boneT(p, bone) {
  const [hx, hy, hz] = bone.head, [tx, ty, tz] = bone.tail;
  const dx = tx - hx, dy = ty - hy, dz = tz - hz;
  const l2 = dx * dx + dy * dy + dz * dz || 1;
  return ((p[0] - hx) * dx + (p[1] - hy) * dy + (p[2] - hz) * dz) / l2;
}
const wsum = (w, names) => { let s = 0; for (const n of names) s += w.get(n) || 0; return s; };
const clamp01 = (x) => Math.max(0, Math.min(1, x));

// ---------------------------------------------------------------------------------------------
// eksport glTF
// ---------------------------------------------------------------------------------------------
function texImage(doc, src, size, fmt, tint) {
  const key = `${path.basename(path.dirname(src))}_${path.basename(src)}_${size}_${tint ? tint.join('_') : ''}`.replace(/[^\w.-]/g, '_');
  const out = path.join(TMP, key + (fmt === 'jpg' ? '.jpg' : '.png'));
  if (!fs.existsSync(out)) execFileSync('python3', [path.join(path.dirname(new URL(import.meta.url).pathname), 'img.py'), src, out, String(size), fmt, ...(tint ? [tint.join(',')] : [])]);
  return doc.createTexture(key).setImage(fs.readFileSync(out)).setMimeType(fmt === 'jpg' ? 'image/jpeg' : 'image/png');
}

/**
 * Prymityw z wielokątów. pos(id), nrm(id) → wektory w decymetrach / jednostkowe; wgt(id) → [[kość, waga]];
 * UV z rogów wielokąta (konwencja OBJ, v w górę) albo z funkcji uvFn(id).
 */
function polyPrimitive(doc, buf, polys, { pos, nrm, wgt, jointIndex, uvFn = null }) {
  const map = new Map();
  const P = [], N = [], T = [], J = [], W = [], I = [];
  const vid = (id, uv) => {
    const u = uvFn ? uvFn(id) : [uv[0], 1 - uv[1]];
    const key = `${id}@${u[0].toFixed(5)},${u[1].toFixed(5)}`;
    if (map.has(key)) return map.get(key);
    const k = P.length / 3;
    const p = pos(id), n = nrm(id);
    P.push(p[0] * S, p[1] * S, p[2] * S);
    N.push(n[0], n[1], n[2]);
    T.push(u[0], u[1]);
    const w4 = M.top4(wgt(id));
    for (let i = 0; i < 4; i++) { J.push(w4[i] ? jointIndex[w4[i][0]] : 0); W.push(w4[i] ? w4[i][1] : 0); }
    map.set(key, k);
    return k;
  };
  for (const Pg of polys) {
    const ids = Pg.ids.map((id, i) => vid(id, Pg.uvs[i]));
    for (let i = 1; i + 1 < ids.length; i++) I.push(ids[0], ids[i], ids[i + 1]);
  }
  const acc = (type, arr, ctor) => doc.createAccessor().setType(type).setArray(new ctor(arr)).setBuffer(buf);
  const prim = doc.createPrimitive()
    .setAttribute('POSITION', acc('VEC3', P, Float32Array))
    .setAttribute('NORMAL', acc('VEC3', N, Float32Array))
    .setAttribute('TEXCOORD_0', acc('VEC2', T, Float32Array))
    .setAttribute('JOINTS_0', acc('VEC4', J, Uint8Array))
    .setAttribute('WEIGHTS_0', acc('VEC4', W, Float32Array))
    .setIndices(acc('SCALAR', I, P.length / 3 > 65535 ? Uint32Array : Uint16Array));
  return { prim, tris: I.length / 3 };
}

function material(doc, name, { tex = null, color = [1, 1, 1, 1], rough = 0.8, alpha = 'OPAQUE', cutoff = 0.5, double = false, normal = null } = {}) {
  const m = doc.createMaterial(name).setBaseColorFactor(color).setRoughnessFactor(rough).setMetallicFactor(0).setAlphaMode(alpha).setDoubleSided(double);
  if (alpha === 'MASK') m.setAlphaCutoff(cutoff);
  if (tex) m.setBaseColorTexture(tex);
  if (normal) m.setNormalTexture(normal);
  return m;
}

/** Wielokąty z ścian OBJ (z UV). */
const objPolys = (faces, vt) => faces.map((f) => ({ ids: f.v.slice(), uvs: f.t.map((t) => (t >= 0 ? [vt[t * 2], vt[t * 2 + 1]] : [0, 0])) }));

// ---------------------------------------------------------------------------------------------
// strój: linie cięcia
// ---------------------------------------------------------------------------------------------
const TORSO = ['Hips', 'LowerBack', 'Spine', 'Spine1', 'Neck', 'Neck1', 'LeftShoulder', 'RightShoulder', 'LeftArm', 'RightArm'];
const HANDS = ['LeftHand', 'RightHand', 'LeftFingerBase', 'RightFingerBase', 'LeftHandFinger1', 'RightHandFinger1', 'LThumb', 'RThumb'];

function cuts(sk, q = {}) {
  const b = sk.bones;
  const side = (p) => (p[0] >= 0 ? 'Left' : 'Right');
  const neck = b.Neck.head, hipsY = b.Hips.head[1];
  const shY = b.LeftArm.head[1];
  // kołnierz: pochylona płaszczyzna przez podstawę szyi (z przodu niżej, z tyłu wyżej)
  const cn = [0, 1, 0.55], cl = Math.hypot(...cn);
  const collar = (v) => ((v.p[1] - (neck[1] + 0.05)) * cn[1] + (v.p[2] - neck[2]) * cn[2]) / cl;
  // cięcie kończyny: płaszczyzna prostopadła do kości w ułamku t jej długości; daleko od osi kości (tułów) ujemne
  const limbCut = (v, bone, t0) => {
    const bn = b[side(v.p) + bone];
    const d = [bn.tail[0] - bn.head[0], bn.tail[1] - bn.head[1], bn.tail[2] - bn.head[2]];
    const L = Math.hypot(...d);
    const u = d.map((x) => x / L);
    const rel = [v.p[0] - bn.head[0], v.p[1] - bn.head[1], v.p[2] - bn.head[2]];
    const along = rel[0] * u[0] + rel[1] * u[1] + rel[2] * u[2];
    const radial = Math.hypot(rel[0] - u[0] * along, rel[1] - u[1] * along, rel[2] - u[2] * along);
    return (along / L - t0) - 1.2 * Math.max(0, radial - 0.75);
  };
  const armT = (v) => limbCut(v, 'Arm', 0) ;
  const foreT = (v) => limbCut(v, 'ForeArm', 0);
  const legT = (v) => boneT(v.p, b[side(v.p) + 'UpLeg']);
  const shinT = (v) => boneT(v.p, b[side(v.p) + 'Leg']);
  const hemY = hipsY + 0.2, waistY = hipsY + (q.waist ?? 0.85);
  // każda strefa: lista [funkcja, wcięcie dla usunięcia ciała pod spodem]; strefa = max(funkcje) <= 0
  return {
    shirt: [[collar, 0.18], [(v) => armT(v) - 0.44, 0.05], [(v) => hemY - v.p[1], 0.18], [(v) => 0.5 - wsum(v.w, TORSO), 0.15]],
    gkshirt: [[collar, 0.18], [(v) => foreT(v) - 0.92, 0.04], [(v) => hemY - v.p[1], 0.18], [(v) => 0.5 - wsum(v.w, [...TORSO, 'LeftForeArm', 'RightForeArm']), 0.15]],
    gloves: [[(v) => 0.9 - foreT(v), 0.04], [(v) => 0.5 - wsum(v.w, ['LeftForeArm', 'RightForeArm', ...HANDS]), 0.15]],
    shorts: [[(v) => v.p[1] - waistY, 0.18], [(v) => legT(v) - 0.56, 0.04], [(v) => 0.5 - wsum(v.w, ['Hips', 'LowerBack', 'LHipJoint', 'RHipJoint', 'LeftUpLeg', 'RightUpLeg']), 0.15]],
    socks: [[(v) => 0.12 - shinT(v), 0.03], [(v) => shinT(v) - 0.93, 0.03], [(v) => 0.5 - wsum(v.w, ['LeftLeg', 'RightLeg', 'LeftFoot', 'RightFoot']), 0.15]],
    boots: [[(v) => 0.86 - shinT(v), 0.03], [(v) => 0.5 - wsum(v.w, ['LeftLeg', 'RightLeg', 'LeftFoot', 'RightFoot', 'LeftToeBase', 'RightToeBase']), 0.15]],
    trim: [[(v) => collar(v) + 0.2, 0], [(v) => armT(v) - 0.44 + 0.07, 0]],
    gktrim: [[(v) => collar(v) + 0.2, 0], [(v) => foreT(v) - 0.92 + 0.05, 0]],
    shY, hemY, waistY, armT, legT,
  };
}

const maxF = (fs, inset = false) => (v) => { let m = -Infinity; for (const [f, d] of fs) m = Math.max(m, f(v) + (inset ? d : 0)); return m; };

/** Wielokąty strefy: przecięcie wszystkich warunków (każdy osobno, by krawędzie były równe). */
function region(V, polys, fs, tag) {
  let out = polys;
  fs.forEach(([f], i) => { out = clip(V, out, f, `${tag}${i}`, 'neg'); });
  return out;
}
/** Usunięcie ciała pod strefą (z wcięciem od krawędzi). */
function removeUnder(V, polys, fs, tag) {
  // poza strefą wciętą = przynajmniej jeden warunek z wcięciem dodatni; liczymy na jednej funkcji max
  return clip(V, polys, maxF(fs, true), `${tag}x`, 'pos');
}
function keepUnder(V, polys, fs, tag) { return clip(V, polys, maxF(fs, true), `${tag}x`, 'neg'); }

// ---------------------------------------------------------------------------------------------
// strój na dowolnej siatce ciała (pełnej albo uproszczonej do oddalonych zawodników)
// V: id → { p, n, w, orig }, base: wielokąty ciała; q.iters: mnożnik wygładzania, q.boot: rozdzielczość butów
// ---------------------------------------------------------------------------------------------
function outfit(V, base, sk, q = { iters: 1, boot: [30, 28] }) {
  const b = sk.bones;
  const it = (n) => Math.max(0, Math.round(n * q.iters));
  const C = cuts(sk, q);

  const shirtP = region(V, base, C.shirt, 'sh');
  const gkP = region(V, base, C.gkshirt, 'gk');
  const glovesP = region(V, base, C.gloves, 'gl');
  const shortsP = region(V, base, C.shorts, 'so');
  const socksP = region(V, base, C.socks, 'sk');
  const bootsP = region(V, base, C.boots, 'bt');
  // ciało: bez części całkowicie zakrytych strojem; przedramiona i dłonie osobno (zakrywa je strój bramkarza)
  let bodyOut = base;
  for (const [fs, t] of [[C.shirt, 'sh'], [C.shorts, 'so'], [C.socks, 'sk'], [C.boots, 'bt']]) bodyOut = removeUnder(V, bodyOut, fs, t);
  const gkCover = [[(vv) => Math.min(maxF(C.gkshirt, true)(vv), maxF(C.gloves, true)(vv)), 0]];
  const bodyMain = clip(V, bodyOut, gkCover[0][0], 'gkc', 'pos');
  const forearms = clip(V, bodyOut, gkCover[0][0], 'gkc', 'neg');

  // wykończenia: kołnierz i mankiety
  const trimF = maxF(C.trim), gkTrimF = maxF(C.gktrim);
  const shirtTrim = clip(V, shirtP, trimF, 'tr', 'pos'), shirtMain = clip(V, shirtP, trimF, 'tr', 'neg');
  const gkTrim = clip(V, gkP, gkTrimF, 'gtr', 'pos'), gkMain = clip(V, gkP, gkTrimF, 'gtr', 'neg');

  // warstwy stroju: wygładzenie (bez anatomii) i odsunięcie od skóry
  const P0 = (id) => V.get(id).p, N0 = (id) => V.get(id).n, W0 = (id) => [...V.get(id).w.entries()];
  const shell = (polys, offset, iters, dr = null) => {
    // tkanina: wypełnienie wklęsłości ciała (bez anatomii pod materiałem) i wygładzenie bez kurczenia
    let base0 = P0;
    if (dr && dr.wrap) { const wm = hullWrap(polys, P0, dr.wrap); base0 = (id) => wm.get(id) || P0(id); }
    const sm = dr ? drape(polys, base0, N0, { fill: it(dr.fill), taubin: it(dr.taubin ?? 10), mask: dr.mask }) : iters ? smooth(polys, P0, iters, 0.45) : null;
    if (dr && process.env.DEBUG_DRAPE) { let mx = 0, sum = 0, c = 0, outN = 0; for (const [id, q] of sm) { const p0 = P0(id), n0 = N0(id); const d = [q[0] - p0[0], q[1] - p0[1], q[2] - p0[2]]; const l = Math.hypot(...d); mx = Math.max(mx, l); sum += l; c++; if (d[0] * n0[0] + d[1] * n0[1] + d[2] * n0[2] > 0) outN++; } console.log('drape', polys.length, 'max', mx.toFixed(3), 'avg', (sum / c).toFixed(4), 'na zewnątrz', outN, '/', c); }
    const { bnd } = adjacency(polys);
    const pos = new Map();
    for (const Pg of polys) for (const id of Pg.ids) {
      if (pos.has(id)) continue;
      const p = sm ? sm.get(id) : P0(id), n = N0(id);
      const off = (typeof offset === 'function' ? offset(V.get(id)) : offset) * (bnd.has(id) ? 0.75 : 1);
      pos.set(id, [p[0] + n[0] * off, p[1] + n[1] * off, p[2] + n[2] * off]);
    }
    const nrm = polyNormals(polys, (id) => pos.get(id));
    // wierzchołki powstałe przy późniejszych cięciach (wykończenia, nakładki): interpolacja z końców krawędzi
    const get = (m, id) => {
      if (m.has(id)) return m.get(id);
      const src = V.get(id).src;
      if (!src) return null;
      const a = get(m, src[0]), c = get(m, src[1]);
      if (!a || !c) return null;
      const t = src[2], r = [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t, a[2] + (c[2] - a[2]) * t];
      m.set(id, r);
      return r;
    };
    return { pos: { get: (id) => get(pos, id), has: (id) => !!get(pos, id) }, nrm: { get: (id) => get(nrm, id), has: (id) => !!get(nrm, id) } };
  };
  // buty: osobny gładki model (podeszwa, pięta, cholewka przy kostce, zaokrąglony nosek) z przekrojów stopy;
  // wagi skóry z najbliższych wierzchołków stopy, UV wzdłuż buta (wzór malowany w grze)
  const proceduralBoots = () => {
    const polys = [];
    const footVerts = [...V.keys()].filter((id) => V.get(id).orig && wsum(V.get(id).w, ['LeftFoot', 'RightFoot', 'LeftToeBase', 'RightToeBase', 'LeftLeg', 'RightLeg']) > 0.5 && V.get(id).p[1] < b.LeftLeg.head[1] * 0.75);
    for (const sideName of ['Left', 'Right']) {
      const foot = b[sideName + 'Foot'], toe = b[sideName + 'ToeBase'];
      const mine = footVerts.filter((id) => (V.get(id).p[0] >= 0) === (sideName === 'Left'));
      const o = [foot.head[0], 0, foot.head[2]];
      let f = [toe.tail[0] - foot.head[0], 0, toe.tail[2] - foot.head[2]];
      const fl = Math.hypot(f[0], f[2]); f = [f[0] / fl, 0, f[2] / fl];
      const l = [f[2], 0, -f[0]];
      const loc = (p) => { const d = [p[0] - o[0], p[1], p[2] - o[2]]; return [d[0] * f[0] + d[2] * f[2], d[0] * l[0] + d[2] * l[2], p[1]]; };
      const world = (a, sl, h) => [o[0] + f[0] * a + l[0] * sl, h, o[2] + f[2] * a + l[2] * sl];
      const ankleH = foot.head[1];
      const footL = mine.map((id) => loc(V.get(id).p)).filter((x) => x[2] < ankleH * 1.1);
      const aMin = Math.min(...footL.map((x) => x[0])) - 0.06, aMax = Math.max(...footL.map((x) => x[0])) + 0.1;
      const NB = 20, bins = Array.from({ length: NB }, () => ({ lo: Infinity, hi: -Infinity, top: 0 }));
      footL.forEach((x) => {
        const k = Math.min(NB - 1, Math.max(0, Math.floor(((x[0] - aMin) / (aMax - aMin)) * NB)));
        bins[k].lo = Math.min(bins[k].lo, x[1]); bins[k].hi = Math.max(bins[k].hi, x[1]); bins[k].top = Math.max(bins[k].top, x[2]);
      });
      for (let k = 0; k < NB; k++) if (!isFinite(bins[k].lo)) bins[k] = { ...bins[k > 0 ? k - 1 : k + 1] };
      for (let k = NB - 2; k >= 0; k--) if (!isFinite(bins[k].lo)) bins[k] = { ...bins[k + 1] };
      const sm = (arr, r = 2) => arr.map((_, k) => { let s2 = 0, n = 0; for (let j = k - r; j <= k + r; j++) if (j >= 0 && j < arr.length) { s2 += arr[j]; n++; } return s2 / n; });
      const C = sm(bins.map((x) => (x.lo + x.hi) / 2)), Wd = sm(bins.map((x) => (x.hi - x.lo) / 2)), T = sm(bins.map((x) => x.top));
      const at = (arr, a) => { const t = Math.max(0, Math.min(NB - 1, ((a - aMin) / (aMax - aMin)) * NB - 0.5)); const k = Math.floor(t), r = t - k; return arr[k] * (1 - r) + arr[Math.min(NB - 1, k + 1)] * r; };
      // wysokość cholewki przy kostce (zachodzi na getry), niżej ku noskowi
      const collarH = ankleH + 0.32;
      const [NA, NT] = q.boot;
      const rows = [];
      for (let i = 0; i <= NA; i++) {
        const q = i / NA, a = aMin + (aMax - aMin) * q;
        let w = at(Wd, a) + 0.11, c = at(C, a), t = at(T, a) + 0.09;
        const heelQ = Math.max(0, 1 - q / 0.16), tipQ = Math.max(0, (q - 0.8) / 0.2);
        // cholewka: wyżej w tylnej części buta (pięta, kostka)
        const shaft = Math.max(0, 1 - Math.abs(a - 0.15) / 1.6);
        t = Math.max(t, 0.25 + (collarH - 0.25) * Math.min(1, shaft * 1.35));
        // zaokrąglenie pięty i noska (domknięcie)
        const round = (x) => Math.sqrt(Math.max(0, 1 - x * x));
        const kHeel = 0.25 + 0.75 * round(heelQ), kTip = 0.08 + 0.92 * round(tipQ);
        w *= Math.min(kHeel, kTip);
        t = 0.06 + (t - 0.06) * (0.35 + 0.65 * Math.min(round(heelQ), round(tipQ)));
        const ring = [];
        for (let j = 0; j < NT; j++) {
          const th = (j / NT) * Math.PI * 2;
          const cs = Math.cos(th), sn = Math.sin(th), e = 2 / 2.8;
          const sx = Math.sign(cs) * Math.abs(cs) ** e, sy = Math.sign(sn) * Math.abs(sn) ** e;
          const h = Math.max(0, t / 2 + (t / 2) * sy * (sy < 0 ? 1.15 : 1));
          ring.push({ p: world(a, c + w * sx, h), u: q, v: j / NT });
        }
        rows.push(ring);
      }
      // węzły i wagi (z najbliższego wierzchołka stopy)
      const ids = rows.map((ring, i) => ring.map((pt, j) => {
        const id = `boot${sideName}_${i}_${j}`;
        let best = null, bd = Infinity;
        for (const vid of mine) { const q = V.get(vid).p; const d = (q[0] - pt.p[0]) ** 2 + (q[1] - pt.p[1]) ** 2 + (q[2] - pt.p[2]) ** 2; if (d < bd) { bd = d; best = vid; } }
        V.set(id, { p: pt.p, n: [0, 1, 0], w: new Map(V.get(best).w) });
        return id;
      }));
      const capH = `boot${sideName}_heel`, capT = `boot${sideName}_tip`;
      const cen = (ring) => ring.reduce((acc, pt) => [acc[0] + pt.p[0] / ring.length, acc[1] + pt.p[1] / ring.length, acc[2] + pt.p[2] / ring.length], [0, 0, 0]);
      V.set(capH, { p: cen(rows[0]), n: [0, 0, -1], w: new Map(V.get(ids[0][0]).w) });
      V.set(capT, { p: cen(rows[NA]), n: [0, 0, 1], w: new Map(V.get(ids[NA][0]).w) });
      for (let i = 0; i < NA; i++) for (let j = 0; j < NT; j++) {
        const j2 = (j + 1) % NT;
        polys.push({ ids: [ids[i][j], ids[i + 1][j], ids[i + 1][j2], ids[i][j2]], uvs: [[i / NA, j / NT], [(i + 1) / NA, j / NT], [(i + 1) / NA, (j + 1) / NT], [i / NA, (j + 1) / NT]] });
      }
      for (let j = 0; j < NT; j++) {
        const j2 = (j + 1) % NT;
        polys.push({ ids: [capH, ids[0][j], ids[0][j2]], uvs: [[0, 0.5], [0, j / NT], [0, (j + 1) / NT]] });
        polys.push({ ids: [capT, ids[NA][j2], ids[NA][j]], uvs: [[1, 0.5], [1, (j + 1) / NT], [1, j / NT]] });
      }
    }
    // kierunek ścian na zewnątrz: sprawdzenie i ewentualne odwrócenie
    const nrm = polyNormals(polys, P0);
    const t0 = polys[Math.floor(polys.length / 4)];
    const c0 = t0.ids.map(P0).reduce((a2, p) => [a2[0] + p[0] / 4, a2[1] + p[1] / 4, a2[2] + p[2] / 4], [0, 0, 0]);
    const lmid = V.get('bootLeft_heel').p;
    const nn = nrm.get(t0.ids[0]);
    void c0; void lmid; void nn;
    return polys;
  };
  const shortsOff = (vv) => 0.11 + 0.24 * clamp01(C.legT(vv) / 0.56) ** 1.4;
  // koszulka: wypełnienie na tułowiu (nie pod pachami, gdzie pracują ramiona); spodenki: także krocze
  const armW = (id) => wsum(V.get(id).w, ['LeftArm', 'RightArm', 'LeftForeArm', 'RightForeArm']);
  const shirtMask = (id) => clamp01(1 - armW(id) * 2.5);
  // wysokość klatki piersiowej (najbardziej wysunięty punkt tułowia) i krocza (najniższy punkt przy osi ciała)
  let chestY = b.Spine1.head[1], chestZ = -Infinity;
  for (const Pg of shirtP) for (const id of Pg.ids) { const v = V.get(id); if (v && shirtMask(id) > 0.9 && v.p[1] > b.Hips.head[1] + 2 && v.p[2] > chestZ) { chestZ = v.p[2]; chestY = v.p[1]; } }
  let crotchY = Infinity;
  for (const Pg of shortsP) for (const id of Pg.ids) { const v = V.get(id); if (v && Math.abs(v.p[0]) < 0.25 && v.p[1] < crotchY) crotchY = v.p[1]; }
  const wrapShirt = { mask: shirtMask, dy: 0.15, drop: { from: chestY, front: 0.18, back: 0.3 } };
  const shirtS = shell(shirtP, 0.16, it(10), { fill: 25, taubin: 12, mask: shirtMask, wrap: wrapShirt });
  const gkS = shell(gkP, 0.17, it(10), { fill: 25, taubin: 12, mask: shirtMask, wrap: wrapShirt });
  // spodenki: materiał nad kroczem (zanika kilka centymetrów niżej, nogawki osobno)
  const shortsMask = (id) => clamp01((V.get(id).p[1] - (crotchY - 0.55)) / 0.55);
  void shortsMask;
  const shortsS = shell(shortsP, shortsOff, it(8));
  const socksS = shell(socksP, 0.05, it(2));
  const glovesS = shell(glovesP, 0.07, it(3));

  // numer i nazwisko na plecach, herb i numer z przodu: nakładki przycięte do prostokąta, mapowanie płaskie
  const zc = b.Spine1.head[2];
  const yTop = b.Neck.head[1] - 0.95, yBot = b.LowerBack.tail[1] - 0.1;
  const DW = 3.2, DH = yTop - yBot;
  const decal = (front, srcPolys, S0, tag) => {
    let p = srcPolys;
    p = clip(V, p, (vv) => vv.p[0] - DW / 2, `${tag}a`, 'neg');
    p = clip(V, p, (vv) => -DW / 2 - vv.p[0], `${tag}b`, 'neg');
    p = clip(V, p, (vv) => vv.p[1] - yTop, `${tag}c`, 'neg');
    p = clip(V, p, (vv) => yBot - vv.p[1], `${tag}d`, 'neg');
    p = clip(V, p, (vv) => (front ? zc - vv.p[2] : vv.p[2] - zc), `${tag}e`, 'neg');
    const lift = 0.02;
    const pos = (id) => { const q = S0.pos.get(id) || P0(id), n = S0.nrm.get(id) || N0(id); return [q[0] + n[0] * lift, q[1] + n[1] * lift, q[2] + n[2] * lift]; };
    const uvFn = (id) => { const q = P0(id); return [front ? (q[0] + DW / 2) / DW : (-q[0] + DW / 2) / DW, (yTop - q[1]) / DH]; };
    return { polys: p, pos, nrm: (id) => S0.nrm.get(id) || N0(id), uvFn };
  };
  const back = decal(false, shirtP, shirtS, 'db'), front = decal(true, shirtP, shirtS, 'df');
  const gkBack = decal(false, gkP, gkS, 'gdb');


  // buty: kierunek ścian na zewnątrz
  let bp = proceduralBoots();
  let bootN = polyNormals(bp, P0);
  {
    const NA2 = Math.floor(q.boot[0] / 2), NT4 = Math.floor(q.boot[1] / 4);
    const probe = `bootLeft_${NA2}_0`, axis = V.get(`bootLeft_${NA2}_${NT4 * 2}`).p;
    const pp = V.get(probe).p, nv = bootN.get(probe);
    const outward = (pp[0] - axis[0]) * nv[0] + (pp[1] - axis[1]) * nv[1] + (pp[2] - axis[2]) * nv[2];
    if (outward < 0) { bp = bp.map((Pg) => ({ ids: Pg.ids.slice().reverse(), uvs: Pg.uvs.slice().reverse() })); bootN = polyNormals(bp, P0); }
  }
  return { P0, N0, W0, bodyMain, forearms, shirtMain, shirtTrim, shirtS, gkMain, gkTrim, gkS, shortsP, shortsS, socksP, socksS, glovesP, glovesS, back, front, gkBack, boots: bp, bootN };
}

// ---------------------------------------------------------------------------------------------
// budowa jednego zawodnika
// ---------------------------------------------------------------------------------------------
export function buildPlayer(R, idx) {
  const B = M.base();
  const v = M.applyTargets(B.obj.v, [...M.macroTargets(R), ...faceTargets(idx + 7)]);
  const bodyFaces = B.groups.body.map((fi) => B.obj.faces[fi]);
  // stopy na ziemi (y = 0), z podeszwą butów
  let miny = Infinity;
  for (const f of bodyFaces) for (const vi of f.v) miny = Math.min(miny, v[vi * 3 + 1]);
  const SOLE = 0.12;
  for (let i = 0; i < B.nv; i++) v[i * 3 + 1] -= miny - SOLE;
  const sk = M.skeleton(v);
  const normals = vertNormals(v, bodyFaces, B.nv);
  const b = sk.bones;

  // tablica wierzchołków do cięcia: pełna siatka (LOD0)
  const V = new Map();
  for (const f of bodyFaces) for (const vi of f.v) if (!V.has(vi)) V.set(vi, { p: [v[vi * 3], v[vi * 3 + 1], v[vi * 3 + 2]], n: [normals[vi * 3], normals[vi * 3 + 1], normals[vi * 3 + 2]], w: new Map(B.vw[vi]), orig: true });
  const O = outfit(V, objPolys(bodyFaces, B.obj.vt), sk, { iters: 1, boot: [30, 28] });
  // uproszczona siatka (LOD1, ok. 3 tys. trójkątów ciała) dla zawodników daleko od kamery
  const LP = M.loadMhclo(M.SYS('proxymeshes', 'male1591', 'male1591.proxy'));
  const lpPos = M.fitProxy(LP, v);
  const lpN = vertNormals(lpPos, LP.obj.faces, lpPos.length / 3);
  const lpW = M.proxyWeights(LP);
  const V1 = new Map();
  for (let i = 0; i < lpPos.length / 3; i++) V1.set(`L${i}`, { p: [lpPos[i * 3], lpPos[i * 3 + 1], lpPos[i * 3 + 2]], n: [lpN[i * 3], lpN[i * 3 + 1], lpN[i * 3 + 2]], w: new Map(lpW[i]), orig: true });
  const base1 = LP.obj.faces.map((f) => ({ ids: f.v.map((x) => `L${x}`), uvs: f.t.map((t) => [LP.obj.vt[t * 2], LP.obj.vt[t * 2 + 1]]) }));
  const O1 = outfit(V1, base1, sk, { iters: 0.4, boot: [12, 12], waist: 0.32 });
  const { bodyMain } = O;

  // --- glTF
  const doc = new Document();
  const buf = doc.createBuffer();
  const scene = doc.createScene(R.id);
  const root = doc.createNode(R.id);
  scene.addChild(root);
  const jointIndex = {}, nodes = {};
  sk.order.forEach((n, i) => {
    const bn = sk.bones[n];
    const ph = bn.parent ? sk.bones[bn.parent].head : [0, 0, 0];
    const node = doc.createNode(n).setTranslation([(bn.head[0] - ph[0]) * S, (bn.head[1] - ph[1]) * S, (bn.head[2] - ph[2]) * S]);
    nodes[n] = node; jointIndex[n] = i;
    if (bn.parent) nodes[bn.parent].addChild(node); else root.addChild(node);
  });
  const ibm = new Float32Array(sk.order.length * 16);
  sk.order.forEach((n, i) => { const h = sk.bones[n].head; ibm.set([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -h[0] * S, -h[1] * S, -h[2] * S, 1], i * 16); });
  const skin = doc.createSkin('skin').setSkeleton(nodes[sk.order[0]]).setInverseBindMatrices(doc.createAccessor().setType('MAT4').setArray(ibm).setBuffer(buf));
  sk.order.forEach((n) => skin.addJoint(nodes[n]));

  const stats = {};
  const addMesh = (name, parts) => {
    const mesh = doc.createMesh(name);
    let tris = 0;
    for (const p of parts) {
      if (!p.polys.length) continue;
      const r = polyPrimitive(doc, buf, p.polys, { jointIndex, pos: p.pos || O.P0, nrm: p.nrm || O.N0, wgt: p.wgt || O.W0, uvFn: p.uvFn || null });
      r.prim.setMaterial(p.mat); mesh.addPrimitive(r.prim); tris += r.tris;
    }
    root.addChild(doc.createNode(name).setMesh(mesh).setSkin(skin));
    stats[name] = tris;
  };
  const S_ = (s) => ({ pos: (id) => s.pos.get(id), nrm: (id) => s.nrm.get(id) });

  // linia włosów domalowana w teksturze skóry (miękko, w kolorze włosów): bez prześwitów skóry spod fryzury
  const hairP = M.loadMhclo(hairFile(R.hair));
  const skinTex = (() => {
    const ref = new Set();
    for (const r of hairP.refs) for (let k = 0; k < 3; k++) if (r.w[k] > 0.2) ref.add(r.v[k]);
    let sc = bodyMain.filter((Pg) => Pg.ids.every((id) => typeof id === 'number' && ref.has(id)));
    const { bnd } = adjacency(sc);
    const inner = sc.filter((Pg) => Pg.ids.every((id) => !bnd.has(id)));
    const job = path.join(TMP, `scalp_${R.id}.json`);
    fs.writeFileSync(job, JSON.stringify({ polys: inner.map((Pg) => Pg.uvs), tint: R.hairTint || [1, 1, 1] }));
    const out = path.join(TMP, `skin_${R.id}.jpg`);
    execFileSync('python3', [path.join(path.dirname(new URL(import.meta.url).pathname), 'scalp.py'), skinFile(R.skin), hairP.mat.diffuseTexture, job, out, '1024']);
    return doc.createTexture(`skin_${R.id}`).setImage(fs.readFileSync(out)).setMimeType('image/jpeg');
  })();
  const mSkin = material(doc, 'skin', { tex: skinTex, rough: 0.58 });
  const mats = {
    shirt: material(doc, 'kit_shirt', { rough: 0.78 }), trim: material(doc, 'kit_trim', { rough: 0.7 }),
    back: material(doc, 'kit_decal_back', { alpha: 'BLEND', rough: 0.7 }), front: material(doc, 'kit_decal_front', { alpha: 'BLEND', rough: 0.7 }),
    shorts: material(doc, 'kit_shorts', { rough: 0.75 }), socks: material(doc, 'kit_socks', { rough: 0.85 }), boots: material(doc, 'kit_boots', { rough: 0.45 }),
    gk: material(doc, 'gk_shirt', { rough: 0.78 }), gkTrim: material(doc, 'gk_trim', { rough: 0.7 }), gkBack: material(doc, 'gk_decal_back', { alpha: 'BLEND', rough: 0.7 }),
    gloves: material(doc, 'gk_gloves', { rough: 0.55 }),
  };
  for (const [X, sfx] of [[O, ''], [O1, '_lod1']]) {
    const S_ = (sh) => ({ pos: (id) => sh.pos.get(id), nrm: (id) => sh.nrm.get(id) });
    const base = { pos: X.P0, nrm: X.N0, wgt: X.W0 };
    addMesh('body' + sfx, [{ ...base, polys: X.bodyMain, mat: mSkin }]);
    addMesh('body_forearms' + sfx, [{ ...base, polys: X.forearms, mat: mSkin }]);
    addMesh('kit_shirt' + sfx, [{ ...base, polys: X.shirtMain, mat: mats.shirt, ...S_(X.shirtS) }, { ...base, polys: X.shirtTrim, mat: mats.trim, ...S_(X.shirtS) }]);
    addMesh('kit_decal_back' + sfx, [{ ...base, polys: X.back.polys, pos: X.back.pos, nrm: X.back.nrm, uvFn: X.back.uvFn, mat: mats.back }]);
    if (!sfx) addMesh('kit_decal_front', [{ ...base, polys: X.front.polys, pos: X.front.pos, nrm: X.front.nrm, uvFn: X.front.uvFn, mat: mats.front }]);
    addMesh('kit_shorts' + sfx, [{ ...base, polys: X.shortsP, mat: mats.shorts, ...S_(X.shortsS) }]);
    addMesh('kit_socks' + sfx, [{ ...base, polys: X.socksP, mat: mats.socks, ...S_(X.socksS) }]);
    addMesh('kit_boots' + sfx, [{ ...base, polys: X.boots, nrm: (id) => X.bootN.get(id), mat: mats.boots }]);
    addMesh('gk_shirt' + sfx, [{ ...base, polys: X.gkMain, mat: mats.gk, ...S_(X.gkS) }, { ...base, polys: X.gkTrim, mat: mats.gkTrim, ...S_(X.gkS) }]);
    addMesh('gk_decal_back' + sfx, [{ ...base, polys: X.gkBack.polys, pos: X.gkBack.pos, nrm: X.gkBack.nrm, uvFn: X.gkBack.uvFn, mat: mats.gkBack }]);
    addMesh('gk_gloves' + sfx, [{ ...base, polys: X.glovesP, mat: mats.gloves, ...S_(X.glovesS) }]);
  }

  // --- akcesoria: oczy, brwi, rzęsy, włosy
  const proxy = (name, P, mat) => {
    const pos = M.fitProxy(P, v);
    const nv = pos.length / 3;
    const n = vertNormals(pos, P.obj.faces, nv);
    const w = M.proxyWeights(P);
    addMesh(name, [{
      polys: objPolys(P.obj.faces, P.obj.vt), mat,
      pos: (id) => [pos[id * 3], pos[id * 3 + 1], pos[id * 3 + 2]], nrm: (id) => [n[id * 3], n[id * 3 + 1], n[id * 3 + 2]], wgt: (id) => w[id],
    }]);
  };
  const em = M.loadMhmat(M.SYS('eyes', 'materials', `${R.eyes}.mhmat`));
  proxy('eyes', M.loadMhclo(M.SYS('eyes', 'high-poly', 'high-poly.mhclo')), material(doc, 'eyes', { tex: texImage(doc, em.diffuseTexture, 512, 'png'), alpha: 'MASK', cutoff: 0.5, rough: 0.12 }));
  const brows = M.loadMhclo(M.SYS('eyebrows', R.brows, `${R.brows}.mhclo`));
  proxy('eyebrows', brows, material(doc, 'eyebrows', { tex: texImage(doc, brows.mat.diffuseTexture, 256, 'png'), alpha: 'MASK', cutoff: 0.35, double: true, rough: 0.9 }));
  const lashes = M.loadMhclo(M.SYS('eyelashes', R.lashes, `${R.lashes}.mhclo`));
  proxy('eyelashes', lashes, material(doc, 'eyelashes', { tex: texImage(doc, lashes.mat.diffuseTexture, 256, 'png'), alpha: 'MASK', cutoff: 0.4, double: true, rough: 0.9 }));
  proxy('hair', hairP, material(doc, 'hair', {
    tex: texImage(doc, hairP.mat.diffuseTexture, 1024, 'png', R.hairTint),
    normal: hairP.mat.normalmapTexture ? texImage(doc, hairP.mat.normalmapTexture, 512, 'png') : null,
    alpha: 'MASK', cutoff: 0.3, double: true, rough: 0.6,
  }));
  const meta = {
    id: R.id,
    height: +(Math.max(...[...V.values()].map((x) => x.p[1])) * S).toFixed(3),
    eyes: [0, +((b.Head.head[1] + 0.75) * S).toFixed(3), +((b.Head.head[2] + 0.95) * S).toFixed(3)],
    hips: b.Hips.head.map((x) => +(x * S).toFixed(4)),
    skeleton: Object.fromEntries(sk.order.map((n) => [n, { parent: sk.bones[n].parent, head: sk.bones[n].head.map((x) => +(x * S).toFixed(5)), tail: sk.bones[n].tail.map((x) => +(x * S).toFixed(5)) }])),
    tris: stats,
  };
  root.setExtras(meta);
  return { doc, meta };
}

// ---------------------------------------------------------------------------------------------
export async function main(only = null) {
  const io = new NodeIO();
  const metas = [];
  for (let i = 0; i < VARIANTS.length; i++) {
    const R = VARIANTS[i];
    if (only && !only.includes(R.id)) continue;
    const t0 = Date.now();
    const { doc, meta } = buildPlayer(R, i);
    const file = path.join(OUT, `${R.id}.glb`);
    await io.write(file, doc);
    metas.push(meta);
    const tri = Object.values(meta.tris).reduce((a, x) => a + x, 0);
    console.log(`${R.id}: ${(fs.statSync(file).size / 1e6).toFixed(2)} MB, ${tri} trójkątów, wzrost ${meta.height} m, ${Date.now() - t0} ms`);
  }
  if (!only) fs.writeFileSync(path.join(OUT, 'players.json'), JSON.stringify(metas, null, 1));
}

if (process.argv[1] && process.argv[1].endsWith('build.mjs')) main(process.argv[2] ? process.argv[2].split(',') : null);
