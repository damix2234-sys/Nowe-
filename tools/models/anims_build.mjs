// Budowa animacji piłkarzy: prawdziwe nagrania ruchu przeniesione na szkielet modeli (retarget.mjs) + animacje
// dopracowane ręcznie (wślizg, parady bramkarza, wyrzut z autu), wszystkie w miejscu (ruch postaci prowadzi silnik).
//
// Źródła (wszystkie do użytku z podaniem autorów, szczegóły w README.md):
//   cmu:NN_MM   CMU Graphics Lab Motion Capture Database (mocap.cs.cmu.edu), ASF/AMC 120 Hz
//   s100:NAZWA  100STYLE (Mason, Starke, Komura; CC BY 4.0), BVH 60 Hz
//
// Uruchomienie: CMU_DIR=<.asf/.amc> S100_DIR=<.bvh> node anims_build.mjs  → www/models/anims.glb
import fs from 'node:fs';
import path from 'node:path';
import { Document, NodeIO } from '@gltf-transform/core';
import * as A from './anim.mjs';
import * as RT from './retarget.mjs';
import { HAND } from './anims_hand.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const CMU = process.env.CMU_DIR;
const S100 = process.env.S100_DIR;
const FPS = 60;
const players = JSON.parse(fs.readFileSync(path.join(ROOT, 'www/models/players/players.json'), 'utf8'));
const ref = players[0];
const target = { bones: ref.skeleton, order: Object.keys(ref.skeleton) };
const RELAX = RT.relaxFor(target);

// ---------------------------------------------------------------------------------------------
// klipy z nagrań: [nazwa, źródło, początek, koniec (klatki źródła), opcje]
//  loop: szukanie cyklu [min, max] klatek w zakresie; speed: tempo odtwarzania; ground: najniższy staw nad ziemią
//  plant: stopa podporowa na ziemi w każdej klatce; phase: cykl od wysuniętej lewej stopy; width: minimalny
//  odstęp kostki od osi ciała (m, bez krzyżowania nóg); event: klatka uderzenia piłki; facing: 'pelvis' (kierunek
//  ciała z miednicy, dla ruchu tyłem i bokiem); dir: kierunek ruchu względem ciała; mirror: nazwa klipu lustrzanego
// ---------------------------------------------------------------------------------------------
const CLIPS = JSON.parse(fs.readFileSync(process.env.CLIPS || path.join(path.dirname(new URL(import.meta.url).pathname), 'clips.json'), 'utf8')).clips;

// ---------------------------------------------------------------------------------------------
// źródła
// ---------------------------------------------------------------------------------------------
const SRC = {};
const asfCache = {};
function getSource(spec) {
  if (SRC[spec]) return SRC[spec];
  const [kind, id] = spec.includes(':') ? spec.split(':') : ['cmu', spec];
  let src, map;
  if (kind === 'cmu') {
    const subj = id.split('_')[0];
    const asf = (asfCache[subj] = asfCache[subj] || A.parseASF(path.join(CMU, `${subj}.asf`)));
    src = RT.cmuSource(asf, A.parseAMC(path.join(CMU, `${id}.amc`)), 120);
    map = RT.MAP_CMU;
  } else if (kind === 's100') {
    src = RT.bvhSource(path.join(S100, `${id}.bvh`), { scale: 0.01 });
    map = RT.MAP_100STYLE;
  } else throw new Error(`nieznane źródło ${spec}`);
  return (SRC[spec] = { src, rig: RT.makeRig(target, src, map) });
}

/** Opis pozy do szukania cyklu: stawy względem miednicy, w układzie kierunku miednicy. */
function poseDesc(fr) {
  const J = fr.J, r = J.root || fr.root;
  const across = A.norm([J.hipL[0] - J.hipR[0], 0, J.hipL[2] - J.hipR[2]]);
  const fwd = A.cross(across, [0, 1, 0]);
  const out = [];
  for (const k of ['ankleL', 'ankleR', 'kneeL', 'kneeR', 'toeL', 'toeR', 'head', 'wristL', 'wristR', 'elbowL', 'elbowR']) {
    const p = J[k];
    if (!p) continue;
    const d = [p[0] - r[0], p[1] - r[1], p[2] - r[2]];
    out.push(A.dot(d, across), d[1], A.dot(d, fwd));
  }
  return out;
}

function findLoop(src, a, b, [pmin, pmax]) {
  const desc = [];
  for (let i = a; i < b; i++) desc[i] = poseDesc(src.frame(i));
  let best = { c: Infinity };
  for (let s = a; s < b - pmin; s++) {
    for (let p = pmin; p <= pmax && s + p < b; p++) {
      const d0 = desc[s], d1 = desc[s + p];
      let c = 0;
      for (let k = 0; k < d0.length; k++) c += (d0[k] - d1[k]) ** 2;
      // krótki cykl preferowany przy podobnym dopasowaniu (jeden krok lewy + prawy)
      c *= 1 + (p - pmin) / (pmax - pmin + 1) * 0.15;
      if (c < best.c) best = { c, s, p };
    }
  }
  return best;
}

function yawFor(src, a, b, loop, keyFrame, facing) {
  if (loop && facing !== 'pelvis') {
    const p0 = src.frame(a).root, p1 = src.frame(b - 1).root;
    const dx = p1[0] - p0[0], dz = p1[2] - p0[2];
    if (Math.hypot(dx, dz) > 0.4) return A.ry(-Math.atan2(dx, dz));
  }
  // kierunek miednicy uśredniony w zakresie (przy ruchu bokiem i tyłem)
  let sx = 0, sz = 0;
  const from = keyFrame != null ? keyFrame : a, to = keyFrame != null ? keyFrame + 1 : b;
  const step = Math.max(1, Math.floor((to - from) / 24));
  for (let i = from; i < to; i += step) {
    const J = src.frame(i).J;
    const across = A.norm([J.hipL[0] - J.hipR[0], 0, J.hipL[2] - J.hipR[2]]);
    const fwd = A.cross(across, [0, 1, 0]);
    sx += fwd[0]; sz += fwd[2];
  }
  return A.ry(-Math.atan2(sx, sz));
}

const qOf = (m) => A.quatFromMat(m);
function slerpW(W0, W1, t) {
  if (t <= 1e-6) return W0;
  const W = {};
  for (const n of target.order) W[n] = A.matFromQuat(A.slerp(qOf(W0[n]), qOf(W1[n]), t));
  return W;
}
const softMax = (d, w, k = 0.012) => w + k * Math.log1p(Math.exp((d - w) / k));

function mocapClip([name, spec, a, b, o]) {
  const { src, rig } = getSource(spec);
  const SF = src.fps;
  let s = a, len = b - a;
  if (o.loop) {
    const L = findLoop(src, a, b, o.loop);
    s = L.s; len = L.p;
    console.log(`  ${name}: cykl od ${s}, ${len} klatek (${(len / SF).toFixed(2)} s)`);
  }
  const yaw = yawFor(src, s, s + len, !!o.loop, o.event ?? (o.facing === 'pelvis' ? undefined : undefined), o.facing);
  const speed = o.speed || 1;
  const dur = len / SF / speed;
  const n = Math.max(2, Math.round(dur * FPS) + (o.loop ? 0 : 1));
  const at = (f) => {
    const i = Math.floor(f), t = f - i;
    const fr0 = src.frame(i), fr1 = src.frame(i + 1);
    const W = slerpW(RT.retargetW(rig, src, fr0, yaw), RT.retargetW(rig, src, fr1, yaw), t);
    const r0 = A.mv(yaw, fr0.root), r1 = A.mv(yaw, fr1.root);
    return { W, root: r0.map((x, j) => x + (r1[j] - x) * t) };
  };
  const out = [];
  for (let k = 0; k < n; k++) {
    const tt = (k / FPS) * speed * SF;
    let fr = at(s + tt);
    // płynne domknięcie pętli: końcówka przechodzi w pozę początkową
    if (o.loop) {
      const B = len * 0.2;
      if (tt > len - B) {
        const w = (tt - (len - B)) / B;
        const ww = w * w * (3 - 2 * w);
        const g = at(s + tt - len);
        fr = { W: slerpW(fr.W, g.W, ww), root: [fr.root[0], fr.root[1] + (g.root[1] - fr.root[1]) * ww, fr.root[2]] };
      }
    }
    out.push({ t: k / FPS, ...fr });
  }
  // biodra: ruch w miejscu (bez przesuwania w poziomie poza kołysaniem), skala do długości nogi modelu
  const scale = rig.scale;
  const r0 = out[0].root, r1 = out[out.length - 1].root;
  const T = out[out.length - 1].t || 1;
  const hipsRest = target.bones.Hips.head;
  // dla pętli trend liczony z pełnego cyklu (koniec = początek następnego)
  const endRoot = o.loop ? at(s + len).root : r1;
  const Tend = o.loop ? len / SF / speed : T;
  for (const fr of out) {
    const w = fr.t / Tend;
    const hx = (fr.root[0] - (r0[0] + (endRoot[0] - r0[0]) * w)) * scale;
    const hz = (fr.root[2] - (r0[2] + (endRoot[2] - r0[2]) * w)) * scale;
    fr.hips = [hipsRest[0] + hx * (o.sway ?? 0.6), fr.root[1] * scale, hipsRest[2] + hz * (o.sway ?? 0.6)];
  }
  // rozstaw stóp: kostki nie przechodzą za oś ciała (bez krzyżowania nóg w biegu)
  if (o.width) {
    for (const fr of out) {
      for (let pass = 0; pass < 2; pass++) {
        const P = RT.jointsFromW(target, fr.W, fr.hips);
        const mid = (P.LeftUpLeg[0] + P.RightUpLeg[0]) / 2;
        const dl = P.LeftFoot[0] - mid, dr = mid - P.RightFoot[0];
        const nl = softMax(dl, o.width), nr = softMax(dr, o.width);
        if (nl - dl > 0.002) RT.legIK(target, fr.W, fr.hips, 'Left', [mid + nl, P.LeftFoot[1], P.LeftFoot[2]]);
        if (nr - dr > 0.002) RT.legIK(target, fr.W, fr.hips, 'Right', [mid - nr, P.RightFoot[1], P.RightFoot[2]]);
      }
    }
  }
  // ręce: dłonie nie schodzą się przed brzuchem (praca rąk przód–tył jak u piłkarzy)
  if (o.armWidth) {
    for (const fr of out) {
      const P = RT.jointsFromW(target, fr.W, fr.hips);
      const mid = P.Spine1[0];
      const dl = P.LeftHand[0] - mid, dr = mid - P.RightHand[0];
      const nl = softMax(dl, o.armWidth, 0.02), nr = softMax(dr, o.armWidth, 0.02);
      if (nl - dl > 0.003) RT.armIK(target, fr.W, fr.hips, 'Left', [mid + nl, P.LeftHand[1], P.LeftHand[2]]);
      if (nr - dr > 0.003) RT.armIK(target, fr.W, fr.hips, 'Right', [mid - nr, P.RightHand[1], P.RightHand[2]]);
    }
  }
  // ustawienie na ziemi: najniższy punkt stopy w całym klipie (albo w każdej klatce) na wysokości podeszwy
  const footMin = (fr) => {
    const P = RT.jointsFromW(target, fr.W, fr.hips);
    let m = Infinity;
    for (const k of ['LeftFoot', 'RightFoot', 'LeftToeBase', 'RightToeBase', 'LeftToeBase_end', 'RightToeBase_end']) m = Math.min(m, P[k][1]);
    if (o.ground) for (const p of Object.values(P)) m = Math.min(m, p[1]);
    return m;
  };
  const want = o.ground ?? 0.045;
  if (o.plant) {
    const off = out.map((fr) => want - footMin(fr));
    const sm = off.map((_, i) => { let s2 = 0, c = 0; for (let j = i - 4; j <= i + 4; j++) { const jj = o.loop ? (j + off.length) % off.length : Math.max(0, Math.min(off.length - 1, j)); s2 += off[jj]; c++; } return s2 / c; });
    out.forEach((fr, i) => { fr.hips[1] += sm[i]; });
  } else {
    let m = Infinity;
    for (const fr of out) m = Math.min(m, footMin(fr));
    for (const fr of out) fr.hips[1] += want - m;
  }
  // początek cyklu: lewa stopa najbardziej z przodu (wspólna faza dla mieszania chodu, truchtu i biegu)
  if (o.phase) {
    let best = -Infinity, k0 = 0;
    out.forEach((fr, i) => { const P = RT.jointsFromW(target, fr.W, fr.hips); const d = P.LeftFoot[2] - P.Hips[2]; if (d > best) { best = d; k0 = i; } });
    const rot = out.slice(k0).concat(out.slice(0, k0));
    rot.forEach((fr, i) => { fr.t = i / FPS; });
    out.length = 0; out.push(...rot);
  }
  const frames = out.map((fr) => ({ t: fr.t, local: RT.localsFromW(target, fr.W, RELAX), hips: fr.hips }));
  const meta = { duration: +(out[out.length - 1].t + (o.loop ? 1 / FPS : 0)).toFixed(4), loop: !!o.loop, src: spec };
  if (o.dir) meta.dir = o.dir;
  // naturalna prędkość ruchu klipu (m/s) do dopasowania tempa animacji do ruchu zawodnika
  if (o.loop) meta.speed = +((Math.hypot(endRoot[0] - r0[0], endRoot[2] - r0[2]) / (Tend || 1)) * scale).toFixed(3);
  if (o.event != null) meta.event = +(((o.event - s) / SF) / speed).toFixed(3);
  return { name, frames, meta };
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

/** Ręczne klipy: rozluźnione dłonie jak w nagraniach (palce lekko zgięte). */
function relaxHand(c) {
  for (const f of c.frames) {
    for (const [n, R] of Object.entries(RELAX)) {
      const L = A.matFromQuat(f.local[n]);
      f.local[n] = A.quatFromMat(A.mul(R, L));
    }
  }
  return c;
}

// ---------------------------------------------------------------------------------------------
// zapis glTF: szkielet referencyjny + animacje (obroty wszystkich kości, położenie bioder)
// ---------------------------------------------------------------------------------------------
async function main() {
  const only = process.env.ONLY ? new Set(process.env.ONLY.split(',')) : null;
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
    if (only && !only.has(c[0])) continue;
    console.log('nagranie', c[0], c[1]);
    const clip = mocapClip(c);
    clips.push(clip);
    if (c[4].mirror) clips.push(mirrorClip(clip, c[4].mirror));
  }
  const have = new Set(clips.map((c) => c.name));
  for (const h of HAND) { if ((only && !only.has(h.name)) || have.has(h.name)) continue; console.log('ręcznie', h.name); clips.push(relaxHand(h.build(target))); }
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
  const file = process.env.OUT || path.join(ROOT, 'www/models/anims.glb');
  await new NodeIO().write(file, doc);
  if (!process.env.OUT) fs.writeFileSync(path.join(ROOT, 'www/models/anims.json'), JSON.stringify({ clips: metas, hipsRest: target.bones.Hips.head }, null, 1));
  console.log(path.basename(file), (fs.statSync(file).size / 1e6).toFixed(2), 'MB', Object.keys(metas).join(', '));
}

main();
