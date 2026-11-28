// Budowa animacji piłkarzy: prawdziwe nagrania ruchu CMU przeniesione na szkielet modeli + animacje dopracowane
// ręcznie (wślizg, parady bramkarza, wyrzut z autu), wszystkie w miejscu (ruch postaci prowadzi silnik meczu).
// Uruchomienie: CMU_DIR=<katalog z plikami .asf/.amc> node anims_build.mjs  → www/models/anims.glb
import fs from 'node:fs';
import path from 'node:path';
import { Document, NodeIO } from '@gltf-transform/core';
import * as A from './anim.mjs';
import { HAND } from './anims_hand.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const CMU = process.env.CMU_DIR;
const FPS = 30, SRC = 120;
const players = JSON.parse(fs.readFileSync(path.join(ROOT, 'www/models/players/players.json'), 'utf8'));
const ref = players[0];
const target = { bones: ref.skeleton, order: Object.keys(ref.skeleton) };

// ---------------------------------------------------------------------------------------------
// klipy z nagrań: [nazwa, nagranie, początek, koniec (klatki 120 Hz), opcje]
//  loop: szukanie cyklu [min, max] klatek w zakresie; speed: tempo odtwarzania; ground: najniższy staw nad ziemią
//  event: klatka zdarzenia (uderzenie piłki) zapisywana w metadanych
// ---------------------------------------------------------------------------------------------
const CLIPS = [
  ['idle', '77_02', 60, 920, { loop: [300, 560], plant: true }],
  // chód, trucht, bieg, sprint: cykle od wysuniętej lewej stopy (do płynnego mieszania w grze)
  ['walk', '35_01', 0, 358, { loop: [110, 160], plant: true, phase: true, dir: 'fwd' }],
  ['jog', '35_22', 0, 167, { loop: [60, 100], phase: true, dir: 'fwd' }],
  ['run', '127_08', 20, 139, { loop: [45, 90], phase: true, dir: 'fwd' }],
  ['sprint', '141_03', 95, 230, { loop: [68, 96], phase: true, dir: 'fwd' }],
  ['dribble', '16_35', 0, 162, { loop: [60, 110], speed: 0.9, phase: true, dir: 'fwd' }],
  // ruch tyłem i bokiem (krycie, ustawianie się twarzą do akcji)
  ['walk_back', '141_31', 75, 280, { loop: [110, 170], plant: true, phase: true, facing: 'pelvis', dir: 'back' }],
  ['shuffle_r', '102_27', 40, 171, { loop: [40, 90], plant: true, phase: true, facing: 'pelvis', dir: 'right', mirror: 'shuffle_l' }],
  ['shot', '10_05', 268, 372, { event: 303, plant: true }],
  ['pass', '10_03', 100, 196, { event: 136, plant: true }],
  ['header', '13_39', 110, 245, { event: 178 }],
  ['fall', '90_16', 412, 520, { ground: 0.09 }],
  ['getup', '111_06', 520, 1330, { speed: 2.3, ground: 0.09 }],
  ['celebrate', '79_69', 120, 500, { plant: true }],
];

const asfCache = {};
const asfOf = (clip) => { const subj = clip.split('_')[0]; return (asfCache[subj] = asfCache[subj] || A.parseASF(path.join(CMU, `${subj}.asf`))); };

/** Opis pozy do szukania cyklu: stawy względem miednicy, w układzie kierunku biegu. */
function poseDesc(asf, fr) {
  const { P } = A.fk(asf, fr);
  const r = P.root;
  const out = [];
  for (const k of ['lfoot', 'rfoot', 'ltibia', 'rtibia', 'lwrist', 'rwrist', 'head', 'lradius', 'rradius']) {
    out.push(P[k][0] - r[0], P[k][1] - r[1], P[k][2] - r[2]);
  }
  return out;
}

function findLoop(asf, frames, a, b, [pmin, pmax]) {
  const desc = [];
  for (let i = a; i < b; i++) desc[i] = poseDesc(asf, frames[i]);
  let best = { c: Infinity };
  for (let s = a + Math.ceil(pmax * 0.2); s + pmin < b; s += 2) {
    for (let p = pmin; p <= pmax && s + p < b; p++) {
      const d0 = desc[s], d1 = desc[s + p];
      let c = 0;
      for (let k = 0; k < d0.length; k++) c += (d0[k] - d1[k]) ** 2;
      if (c < best.c) best = { c, s, p };
    }
  }
  return best;
}

function yawFor(asf, frames, a, b, loop, keyFrame, facing) {
  if (loop && facing !== 'pelvis') {
    const p0 = A.fk(asf, frames[a]).P.root, p1 = A.fk(asf, frames[b - 1]).P.root;
    const dx = p1[0] - p0[0], dz = p1[2] - p0[2];
    if (Math.hypot(dx, dz) > 0.5) return A.ry(-Math.atan2(dx, dz));
  }
  const { P } = A.fk(asf, frames[keyFrame ?? a]);
  const across = A.norm([P.lhipjoint[0] - P.rhipjoint[0], 0, P.lhipjoint[2] - P.rhipjoint[2]]);
  const fwd = A.cross(across, [0, 1, 0]);
  return A.ry(-Math.atan2(fwd[0], fwd[2]));
}

function mocapClip([name, subj, a, b, o]) {
  const asf = asfOf(subj);
  const frames = A.parseAMC(path.join(CMU, `${subj}.amc`));
  const Q = A.alignment(asf, target);
  let s = a, len = b - a;
  if (o.loop) { const L = findLoop(asf, frames, a, b, o.loop); s = L.s; len = L.p; console.log(`  ${name}: cykl od ${s}, ${len} klatek (${(len / SRC).toFixed(2)} s)`); }
  const yaw = yawFor(asf, frames, s, s + len, !!o.loop, o.event ?? (o.facing === 'pelvis' ? s + Math.floor(len / 2) : undefined), o.facing);
  const speed = o.speed || 1;
  const dur = len / SRC / speed;
  const n = Math.max(2, Math.round(dur * FPS) + (o.loop ? 0 : 1));
  const at = (f) => {
    const i = Math.floor(f), t = f - i;
    const A0 = A.retargetFrame(asf, target, Q, frames[Math.max(0, Math.min(frames.length - 1, i))], yaw);
    const A1 = A.retargetFrame(asf, target, Q, frames[Math.max(0, Math.min(frames.length - 1, i + 1))], yaw);
    const local = {};
    for (const k of target.order) local[k] = A.slerp(A0.local[k], A1.local[k], t);
    const root = A0.root.map((x, j) => x + (A1.root[j] - x) * t);
    return { local, root };
  };
  const out = [];
  for (let k = 0; k < n; k++) {
    const tt = (k / FPS) * speed * SRC;
    const f = s + tt;
    let fr = at(f);
    // płynne domknięcie pętli: końcówka przechodzi w pozę początkową
    if (o.loop) {
      const B = len * 0.18;
      if (tt > len - B) {
        const w = (tt - (len - B)) / B;
        const g = at(f - len);
        const local = {};
        for (const kk of target.order) local[kk] = A.slerp(fr.local[kk], g.local[kk], w);
        fr = { local, root: fr.root.map((x, j) => x + (g.root[j] + (j === 1 ? 0 : 0) - x) * w * (j === 1 ? 1 : 0)) };
      }
    }
    out.push({ t: k / FPS, ...fr });
  }
  // biodra: ruch w miejscu (bez przesuwania w poziomie poza kołysaniem), wysokość dopasowana do ziemi
  const scale = (() => {
    const sb = asf.bones;
    const srcLeg = (sb.lfemur.len + sb.ltibia.len) * asf.toM;
    const tb = target.bones;
    const d = (x, y) => Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]);
    const tgtLeg = d(tb.LeftUpLeg.head, tb.LeftLeg.head) + d(tb.LeftLeg.head, tb.LeftFoot.head);
    return tgtLeg / srcLeg;
  })();
  const r0 = out[0].root, r1 = out[out.length - 1].root;
  const T = out[out.length - 1].t || 1;
  const hipsRest = target.bones.Hips.head;
  for (const fr of out) {
    const w = fr.t / T;
    const hx = (fr.root[0] - (r0[0] + (r1[0] - r0[0]) * w)) * scale;
    const hz = (fr.root[2] - (r0[2] + (r1[2] - r0[2]) * w)) * scale;
    fr.hips = [hipsRest[0] + hx * 0.6, fr.root[1] * scale, hipsRest[2] + hz * 0.6];
  }
  // ustawienie na ziemi: najniższy staw w całym klipie na wysokości podeszwy
  let minY = Infinity;
  for (const fr of out) {
    const P = A.targetFK(target, fr.local, fr.hips);
    for (const [k, p] of Object.entries(P)) if (k.includes('Toe') || k.includes('Foot') || o.ground) minY = Math.min(minY, p[1]);
  }
  const want = o.ground ?? 0.045;
  if (o.plant) {
    // ruchy bez fazy lotu: najniższa stopa w każdej klatce na ziemi (wygładzone w czasie)
    const off = out.map((fr) => {
      const P = A.targetFK(target, fr.local, fr.hips);
      let m = Infinity;
      for (const [k, p] of Object.entries(P)) if (k.includes('Toe') || k.includes('Foot')) m = Math.min(m, p[1]);
      return want - m;
    });
    const sm = off.map((_, i) => { let s2 = 0, n = 0; for (let j = i - 2; j <= i + 2; j++) { const jj = o.loop ? (j + off.length) % off.length : Math.max(0, Math.min(off.length - 1, j)); s2 += off[jj]; n++; } return s2 / n; });
    out.forEach((fr, i) => { fr.hips[1] += sm[i]; });
  } else for (const fr of out) fr.hips[1] += want - minY;
  // początek cyklu: lewa stopa najbardziej z przodu (wspólna faza dla mieszania chodu, truchtu i biegu)
  if (o.phase) {
    let best = -Infinity, k0 = 0;
    out.forEach((fr, i) => { const P = A.targetFK(target, fr.local, fr.hips); const d = P.LeftFoot[2] - P.Hips[2]; if (d > best) { best = d; k0 = i; } });
    const rot = out.slice(k0).concat(out.slice(0, k0));
    rot.forEach((fr, i) => { fr.t = i / FPS; });
    out.length = 0; out.push(...rot);
  }
  const meta = { duration: +(out[out.length - 1].t + (o.loop ? 1 / FPS : 0)).toFixed(4), loop: !!o.loop, src: subj };
  if (o.dir) meta.dir = o.dir;
  // naturalna prędkość biegu klipu (m/s) do dopasowania tempa animacji do ruchu zawodnika
  if (o.loop) meta.speed = +((Math.hypot(r1[0] - r0[0], r1[2] - r0[2]) / (T || 1)) * scale).toFixed(3);
  if (o.event != null) meta.event = +(((o.event - s) / SRC) / speed).toFixed(3);
  return { name, frames: out, meta };
}

/** Lustrzane odbicie klipu (lewa ↔ prawa): np. krok boczny w prawo → w lewo. */
function mirrorClip(c, name) {
  const sw = (n) => n.replace(/^Left/, '#').replace(/^Right/, 'Left').replace(/^#/, 'Right').replace(/^LHip/, '#').replace(/^RHip/, 'LHip').replace(/^#/, 'RHip').replace(/^LThumb/, '#').replace(/^RThumb/, 'LThumb').replace(/^#/, 'RThumb');
  const frames = c.frames.map((f) => {
    const local = {};
    for (const [k, q] of Object.entries(f.local)) local[sw(k)] = [q[0], -q[1], -q[2], q[3]];
    return { t: f.t, local, hips: [-f.hips[0], f.hips[1], f.hips[2]] };
  });
  const meta = { ...c.meta, src: c.meta.src + ' (lustro)' };
  if (meta.dir === 'right') meta.dir = 'left'; else if (meta.dir === 'left') meta.dir = 'right';
  return { name, frames, meta };
}

// ---------------------------------------------------------------------------------------------
// zapis glTF: szkielet referencyjny + animacje (obroty wszystkich kości, położenie bioder)
// ---------------------------------------------------------------------------------------------
async function main() {
  const doc = new Document();
  const buf = doc.createBuffer();
  const scene = doc.createScene('anims');
  const nodes = {};
  for (const n of target.order) {
    const b = target.bones[n];
    const ph = b.parent ? target.bones[b.parent].head : [0, 0, 0];
    nodes[n] = doc.createNode(n).setTranslation([b.head[0] - ph[0], b.head[1] - ph[1], b.head[2] - ph[2]]);
    if (b.parent) nodes[b.parent].addChild(nodes[n]); else scene.addChild(nodes[n]);
  }
  const clips = [];
  for (const c of CLIPS) {
    console.log('nagranie', c[0], c[1]);
    const clip = mocapClip(c);
    clips.push(clip);
    if (c[4].mirror) clips.push(mirrorClip(clip, c[4].mirror));
  }
  for (const h of HAND) { console.log('ręcznie', h.name); clips.push(h.build(target)); }
  const metas = {};
  for (const c of clips) {
    const anim = doc.createAnimation(c.name);
    const times = doc.createAccessor().setType('SCALAR').setArray(new Float32Array(c.frames.map((f) => f.t))).setBuffer(buf);
    for (const n of target.order) {
      const out = new Float32Array(c.frames.length * 4);
      let prev = null;
      c.frames.forEach((f, i) => {
        let q = f.local[n];
        if (prev && q[0] * prev[0] + q[1] * prev[1] + q[2] * prev[2] + q[3] * prev[3] < 0) q = q.map((x) => -x);
        out.set(q, i * 4); prev = q;
      });
      const smp = doc.createAnimationSampler().setInput(times).setOutput(doc.createAccessor().setType('VEC4').setArray(out).setBuffer(buf)).setInterpolation('LINEAR');
      anim.addSampler(smp).addChannel(doc.createAnimationChannel().setTargetNode(nodes[n]).setTargetPath('rotation').setSampler(smp));
    }
    const hp = new Float32Array(c.frames.length * 3);
    c.frames.forEach((f, i) => hp.set(f.hips, i * 3));
    const smp = doc.createAnimationSampler().setInput(times).setOutput(doc.createAccessor().setType('VEC3').setArray(hp).setBuffer(buf)).setInterpolation('LINEAR');
    anim.addSampler(smp).addChannel(doc.createAnimationChannel().setTargetNode(nodes.Hips).setTargetPath('translation').setSampler(smp));
    metas[c.name] = c.meta;
  }
  scene.setExtras({ clips: metas, hipsRest: target.bones.Hips.head });
  const file = path.join(ROOT, 'www/models/anims.glb');
  await new NodeIO().write(file, doc);
  fs.writeFileSync(path.join(ROOT, 'www/models/anims.json'), JSON.stringify({ clips: metas, hipsRest: target.bones.Hips.head }, null, 1));
  console.log('anims.glb', (fs.statSync(file).size / 1e6).toFixed(2), 'MB', Object.keys(metas).join(', '));
}

main();
