// Przenoszenie nagrań ruchu na szkielet piłkarza (MakeHuman cmu_mb), wspólne dla plików CMU (ASF/AMC) i BVH.
//
// Metoda jak w silnikach gier: oba szkielety sprowadzane są do wspólnej pozy odniesienia (pozy T nagrania).
// Dla każdej kości modelu liczony jest obrót T_b, który przenosi ją z pozy spoczynkowej modelu do pozy T,
// hierarchicznie i najkrótszym łukiem (łokieć prostuje się w osi zgięcia, bez skręcania przedramienia).
// Klatka: obrót świata kości modelu W_b = D_s · T_b, gdzie D_s to obrót świata kości nagrania względem jej
// pozy T. Kierunki kości zgadzają się dokładnie z nagraniem, a skręt (oś zgięcia łokcia i kolana, ułożenie
// dłoni) wynika z budowy ciała, a nie z przypadkowej osi odniesienia.
//
// Dodatkowo: dłonie rozluźnione (podążają za przedramieniem, palce lekko zgięte, bez szumu z nagrania),
// minimalny rozstaw stóp (bez krzyżowania nóg) przez IK dwóch kości z zachowaniem kierunku kolana.
import fs from 'node:fs';
import * as A from './anim.mjs';

const { mul, tr, mv, norm, cross, dot } = A;
const I3 = A.I3;
const deg = (d) => (d * Math.PI) / 180;
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const scl = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const len = (a) => Math.hypot(a[0], a[1], a[2]);

/** Najkrótszy obrót z kierunku a do b (macierz). */
export function arc(a, b) {
  a = norm(a); b = norm(b);
  const v = cross(a, b), c = dot(a, b);
  if (c > 0.999999) return I3();
  if (c < -0.9999) {
    const ax = norm(Math.abs(a[0]) < 0.9 ? cross(a, [1, 0, 0]) : cross(a, [0, 1, 0]));
    return A.matFromQuat([ax[0], ax[1], ax[2], 0]);
  }
  const s = Math.sqrt((1 + c) * 2);
  const q = [v[0] / s, v[1] / s, v[2] / s, s / 2];
  const l = Math.hypot(...q);
  return A.matFromQuat(q.map((x) => x / l));
}
/** Obrót wokół osi (jednostkowej) o kąt. */
export function axisAngle(ax, ang) {
  const s = Math.sin(ang / 2);
  return A.matFromQuat([ax[0] * s, ax[1] * s, ax[2] * s, Math.cos(ang / 2)]);
}

// ---------------------------------------------------------------------------------------------
// źródła nagrań: wspólny interfejs
//   bones: { nazwa: { parent, dir (kierunek kości w pozie T, świat) } }
//   frame(i) → { D: {kość: obrót świata względem pozy T}, root: położenie miednicy (m), J: stawy (m) }
//   fps, n, legLen (m, biodro–kostka), hipL/hipR/footL/footR (nazwy kości do miednicy i stóp)
// ---------------------------------------------------------------------------------------------

/** Nagranie CMU (ASF/AMC). */
export function cmuSource(asf, frames, fps = 120) {
  const bones = {};
  for (const [n, b] of Object.entries(asf.bones)) bones[n] = { parent: b.parent || null, dir: n === 'root' ? [0, 0, 0] : norm(b.dir) };
  const sb = asf.bones;
  return {
    kind: 'cmu', bones, fps, n: frames.length,
    legLen: (sb.lfemur.len + sb.ltibia.len) * asf.toM,
    frame(i) {
      const { D, P } = A.fk(asf, frames[Math.max(0, Math.min(frames.length - 1, i))]);
      // stawy: początek kości = koniec rodzica
      const J = {
        hipL: P.lhipjoint, hipR: P.rhipjoint, kneeL: P.lfemur, kneeR: P.rfemur, ankleL: P.ltibia, ankleR: P.rtibia,
        toeL: P.lfoot, toeR: P.rfoot, head: P.head, root: P.root,
        elbowL: P.lhumerus, elbowR: P.rhumerus, wristL: P.lradius, wristR: P.rradius,
      };
      return { D, root: P.root, J };
    },
  };
}

/** Plik BVH (pozycja zerowa = poza T); scale: jednostki pliku → metry. */
export function bvhSource(file, { scale = 0.01 } = {}) {
  const txt = fs.readFileSync(file, 'utf8');
  const [hier, motion] = txt.split(/\bMOTION\b/);
  const tok = hier.split(/\s+/).filter(Boolean);
  const joints = [];
  const stack = [];
  let i = 0, cur = null;
  while (i < tok.length) {
    const t = tok[i];
    if (t === 'ROOT' || t === 'JOINT') { cur = { name: tok[i + 1], parent: stack.length ? stack[stack.length - 1].name : null, offset: [0, 0, 0], channels: [], children: [], end: null }; joints.push(cur); i += 2; continue; }
    if (t === 'End') { const p = stack[stack.length - 1]; let j = i + 2; while (tok[j] !== 'OFFSET') j++; p.end = [+tok[j + 1], +tok[j + 2], +tok[j + 3]]; while (tok[j] !== '}') j++; i = j + 1; continue; }
    if (t === '{') { stack.push(cur); i++; continue; }
    if (t === '}') { stack.pop(); cur = stack[stack.length - 1]; i++; continue; }
    if (t === 'OFFSET') { cur.offset = [+tok[i + 1], +tok[i + 2], +tok[i + 3]]; i += 4; continue; }
    if (t === 'CHANNELS') { const n = +tok[i + 1]; cur.channels = tok.slice(i + 2, i + 2 + n); i += 2 + n; continue; }
    i++;
  }
  const byName = Object.fromEntries(joints.map((j) => [j.name, j]));
  for (const j of joints) if (j.parent) byName[j.parent].children.push(j.name);
  const lines = motion.trim().split('\n');
  const nFrames = +/Frames:\s*(\d+)/.exec(motion)[1];
  const ft = +/Frame Time:\s*([\d.eE+-]+)/.exec(motion)[1];
  const dataStart = lines.findIndex((l) => /Frame Time/.test(l)) + 1;
  const rows = lines.slice(dataStart, dataStart + nFrames).map((l) => l.trim().split(/\s+/).map(Number));
  // kierunek kości stawu: do jedynego dziecka, przy wielu dzieciach do dziecka-kontynuacji (kręgosłup), albo End Site
  const PRIMARY = { Hips: null };
  const bones = {};
  for (const j of joints) {
    let d = null;
    if (j.children.length === 1) d = byName[j.children[0]].offset;
    else if (j.children.length > 1) {
      const pick = j.children.find((c) => /Neck|Chest|Spine/i.test(c)) || j.children[0];
      d = PRIMARY[j.name] === null ? null : byName[pick].offset;
    } else if (j.end) d = j.end;
    bones[j.name] = { parent: j.parent, dir: d && len(d) > 1e-6 ? norm(d) : [0, 0, 0], offset: j.offset };
  }
  const R = { X: A.rx, Y: A.ry, Z: A.rz };
  const find = (re) => joints.find((j) => re.test(j.name))?.name;
  const names = {
    hipL: find(/^Left(Hip|UpLeg|Thigh)$/), hipR: find(/^Right(Hip|UpLeg|Thigh)$/),
    kneeL: find(/^Left(Knee|Leg|Shin)$/), kneeR: find(/^Right(Knee|Leg|Shin)$/),
    ankleL: find(/^Left(Ankle|Foot)$/), ankleR: find(/^Right(Ankle|Foot)$/),
    toeL: find(/^Left(Toe|ToeBase)/), toeR: find(/^Right(Toe|ToeBase)/), head: find(/^Head$/),
    elbowL: find(/^Left(Elbow|ForeArm)$/), elbowR: find(/^Right(Elbow|ForeArm)$/),
    wristL: find(/^Left(Wrist|Hand)$/), wristR: find(/^Right(Wrist|Hand)$/),
  };
  const off = (n) => len(byName[n].offset) * scale;
  const legLen = off(names.kneeL) + off(names.ankleL);
  return {
    kind: 'bvh', bones, fps: Math.round(1 / ft), n: rows.length, legLen, joints: byName,
    frame(fi) {
      const row = rows[Math.max(0, Math.min(rows.length - 1, fi))];
      let k = 0;
      const D = {}, P = {};
      for (const j of joints) {
        let pos = null, M = I3();
        for (const c of j.channels) {
          const v = row[k++];
          if (c.endsWith('position')) { pos = pos || [0, 0, 0]; pos['XYZ'.indexOf(c[0])] = v * scale; }
          else M = mul(M, R[c[0]](deg(v)));
        }
        const pD = j.parent ? D[j.parent] : I3();
        D[j.name] = mul(pD, M);
        if (!j.parent) P[j.name] = pos || scl(j.offset, scale);
        else P[j.name] = add(P[j.parent], mv(pD, scl(j.offset, scale)));
      }
      const J = {};
      for (const [k2, n] of Object.entries(names)) if (n) J[k2] = P[n];
      return { D, root: P[joints[0].name], J, P };
    },
  };
}

// ---------------------------------------------------------------------------------------------
// mapy kości: model ← nagranie
// ---------------------------------------------------------------------------------------------
export const MAP_CMU = {
  Hips: 'root', LHipJoint: 'lhipjoint', LeftUpLeg: 'lfemur', LeftLeg: 'ltibia', LeftFoot: 'lfoot', LeftToeBase: 'ltoes',
  RHipJoint: 'rhipjoint', RightUpLeg: 'rfemur', RightLeg: 'rtibia', RightFoot: 'rfoot', RightToeBase: 'rtoes',
  LowerBack: 'lowerback', Spine: 'upperback', Spine1: 'thorax', Neck: 'lowerneck', Neck1: 'upperneck', Head: 'head',
  LeftShoulder: 'lclavicle', LeftArm: 'lhumerus', LeftForeArm: 'lradius',
  RightShoulder: 'rclavicle', RightArm: 'rhumerus', RightForeArm: 'rradius',
};
// 100STYLE (Hips, Chest..Chest4, Neck, Head, Collar, Shoulder, Elbow, Wrist, Hip, Knee, Ankle, Toe)
export const MAP_100STYLE = {
  Hips: 'Hips', LowerBack: 'Chest', Spine: 'Chest3', Spine1: 'Chest4', Neck: 'Neck', Neck1: 'Neck', Head: 'Head',
  LeftShoulder: 'LeftCollar', LeftArm: 'LeftShoulder', LeftForeArm: 'LeftElbow',
  RightShoulder: 'RightCollar', RightArm: 'RightShoulder', RightForeArm: 'RightElbow',
  LeftUpLeg: 'LeftHip', LeftLeg: 'LeftKnee', LeftFoot: 'LeftAnkle', LeftToeBase: 'LeftToe',
  RightUpLeg: 'RightHip', RightLeg: 'RightKnee', RightFoot: 'RightAnkle', RightToeBase: 'RightToe',
};
// Bandai Namco Research Motion Dataset (Hips, Spine, Chest, Neck, Head, Shoulder_L, UpperArm_L, LowerArm_L, Hand_L,
// UpperLeg_L, LowerLeg_L, Foot_L, Toes_L)
export const MAP_BANDAI = {
  Hips: 'Hips', LowerBack: 'Spine', Spine: 'Chest', Spine1: 'Chest', Neck: 'Neck', Neck1: 'Neck', Head: 'Head',
  LeftShoulder: 'Shoulder_L', LeftArm: 'UpperArm_L', LeftForeArm: 'LowerArm_L',
  RightShoulder: 'Shoulder_R', RightArm: 'UpperArm_R', RightForeArm: 'LowerArm_R',
  LeftUpLeg: 'UpperLeg_L', LeftLeg: 'LowerLeg_L', LeftFoot: 'Foot_L', LeftToeBase: 'Toes_L',
  RightUpLeg: 'UpperLeg_R', RightLeg: 'LowerLeg_R', RightFoot: 'Foot_R', RightToeBase: 'Toes_R',
};

// ---------------------------------------------------------------------------------------------
// przygotowanie: obroty modelu do pozy T nagrania
// ---------------------------------------------------------------------------------------------
const DELTA = new Set(['Hips', 'LowerBack', 'Spine', 'Spine1', 'Neck', 'Neck1', 'Head', 'LHipJoint', 'RHipJoint', 'LeftShoulder', 'RightShoulder']);
// obojczyki: tylko część ruchu z nagrania (poza T aktora ma uniesione barki)
const DAMP = { LeftShoulder: 0.6, RightShoulder: 0.6 };
const HAND_BONES = ['LeftHand', 'RightHand', 'LeftFingerBase', 'RightFingerBase', 'LeftHandFinger1', 'RightHandFinger1', 'LThumb', 'RThumb'];

export function makeRig(target, src, map) {
  const T = {};
  const restDir = (n) => { const b = target.bones[n]; return norm(sub(b.tail, b.head)); };
  for (const n of target.order) {
    const tb = target.bones[n];
    const Tp = tb.parent ? T[tb.parent] : I3();
    const s = map[n] && src.bones[map[n]];
    // kręgosłup, szyja, głowa, obojczyki i stawy biodrowe: przenoszona jest zmiana postawy, a nie kierunek kości
    // (szkielety różnią się budową tych kości: np. staw biodrowy CMU idzie 45° w dół, a modelu poziomo)
    if (!s || len(s.dir) < 0.5 || HAND_BONES.includes(n) || DELTA.has(n)) { T[n] = Tp; continue; }
    const d1 = mv(Tp, restDir(n));
    T[n] = mul(arc(d1, s.dir), Tp);
  }
  // skala: długość nogi modelu / nagrania (biodra i przesunięcia)
  const d = (a, b) => len(sub(a, b));
  const tb = target.bones;
  const tLeg = d(tb.LeftUpLeg.head, tb.LeftLeg.head) + d(tb.LeftLeg.head, tb.LeftFoot.head);
  return { T, map, scale: tLeg / src.legLen, target };
}

// rozluźnione dłonie: palce lekko zgięte (w stawach śródręcza i palców), kciuk przywiedziony
function relaxedHands(target) {
  const tb = target.bones;
  const out = {};
  for (const s of ['Left', 'Right']) {
    const S = s[0];
    const hand = tb[`${s}Hand`], base = tb[`${s}FingerBase`], fing = tb[`${s}HandFinger1`], th = tb[`${S}Thumb`];
    if (!hand || !base || !fing || !th) continue;
    const fd = norm(sub(base.tail, base.head));
    // grzbiet dłoni: od kciuka w stronę małego palca wypada poprzecznie; oś zgięcia palców w poprzek dłoni
    const thumbSide = norm(sub(th.head, base.head));
    const across = norm(sub(thumbSide, scl(fd, dot(thumbSide, fd))));
    // zgięcie palców w stronę wnętrza dłoni: wnętrze = fd × across (dla lewej), odwrotnie dla prawej
    const palm = norm(s === 'Left' ? cross(fd, across) : cross(across, fd));
    const axis = norm(cross(fd, palm));
    // zgięcie rozłożone na stawy (śródręcze mocniej, końce palców słabiej): luźno zwinięta dłoń, nie szpon
    out[`${s}FingerBase`] = axisAngle(axis, deg(40));
    out[`${s}HandFinger1`] = axisAngle(axis, deg(20));
    // kciuk przylega do palca wskazującego (przywiedzenie w stronę palców)
    const td = norm(sub(th.tail, th.head));
    out[`${S}Thumb`] = axisAngle(norm(cross(td, fd)), deg(30));
  }
  return out;
}

/**
 * Klatka: obroty świata kości modelu (względem spoczynku) i położenie miednicy.
 * yaw: obrót całego nagrania wokół pionu (kierunek biegu → +Z).
 */
export function retargetW(rig, src, fr, yaw = I3()) {
  const { target, T, map } = rig;
  const W = {};
  for (const n of target.order) {
    const tb = target.bones[n];
    const s = map[n];
    if (HAND_BONES.includes(n)) { W[n] = W[tb.parent]; continue; }
    if (s && fr.D[s]) W[n] = mul(mul(yaw, fr.D[s]), T[n]);
    else W[n] = tb.parent ? mul(W[tb.parent], mul(tr(T[tb.parent]), T[n])) : mul(yaw, T[n]);
    if (DAMP[n] && tb.parent) {
      const L = A.quatFromMat(mul(tr(W[tb.parent]), W[n]));
      W[n] = mul(W[tb.parent], A.matFromQuat(A.slerp([0, 0, 0, 1], L, DAMP[n])));
    }
  }
  return W;
}

/** Lokalne obroty (kwaterniony) z obrotów świata; dłonie z rozluźnieniem palców. */
export function localsFromW(target, W, relax = null) {
  const local = {};
  for (const n of target.order) {
    const tb = target.bones[n];
    let L = tb.parent ? mul(tr(W[tb.parent]), W[n]) : W[n];
    if (relax && relax[n]) L = mul(relax[n], L);
    local[n] = A.quatFromMat(L);
  }
  return local;
}

export function relaxFor(target) { return relaxedHands(target); }

/** Pozycje stawów modelu z obrotów świata i położenia miednicy. */
export function jointsFromW(target, W, hips) {
  const pos = {};
  for (const n of target.order) {
    const tb = target.bones[n];
    if (!tb.parent) { pos[n] = hips; continue; }
    const ph = target.bones[tb.parent].head;
    pos[n] = add(pos[tb.parent], mv(W[tb.parent], sub(tb.head, ph)));
  }
  for (const n of ['LeftToeBase', 'RightToeBase', 'Head', 'LeftFoot', 'RightFoot']) {
    const tb = target.bones[n];
    pos[`${n}_end`] = add(pos[n], mv(W[n], sub(tb.tail, tb.head)));
  }
  return pos;
}

/**
 * IK dwóch kości (udo, podudzie): kostka do celu, kolano w płaszczyźnie wyznaczonej przez dotychczasowe kolano.
 * Zmienia W uda i podudzia; stopa zachowuje obrót świata.
 */
export function legIK(target, W, hips, side, ankleTarget) {
  twoBoneIK(target, W, hips, `${side}UpLeg`, `${side}Leg`, `${side}Foot`, ankleTarget);
}

/** Ręka: nadgarstek do celu, łokieć w płaszczyźnie dotychczasowego zgięcia; dłoń i palce podążają za przedramieniem. */
export function armIK(target, W, hips, side, wristTarget) {
  twoBoneIK(target, W, hips, `${side}Arm`, `${side}ForeArm`, `${side}Hand`, wristTarget);
  const S = side[0];
  for (const n of [`${side}Hand`, `${side}FingerBase`, `${side}HandFinger1`, `${S}Thumb`]) if (W[n]) W[n] = W[`${side}ForeArm`];
}

export function twoBoneIK(target, W, hips, up, lo, ft, ankleTarget) {
  const pos = jointsFromW(target, W, hips);
  const H = pos[up], K = pos[lo], Aa = pos[ft];
  const l1 = len(sub(K, H)), l2 = len(sub(Aa, K));
  const toT = sub(ankleTarget, H);
  let dT = len(toT);
  dT = Math.min(dT, (l1 + l2) * 0.9995);
  const dir = norm(toT);
  // biegun: obecne kolano rzutowane na płaszczyznę prostopadłą do kierunku biodro–cel
  let pole = sub(K, H);
  pole = norm(sub(pole, scl(dir, dot(pole, dir))));
  const cosA = (l1 * l1 + dT * dT - l2 * l2) / (2 * l1 * dT);
  const a = Math.acos(Math.max(-1, Math.min(1, cosA)));
  const K2 = add(H, add(scl(dir, Math.cos(a) * l1), scl(pole, Math.sin(a) * l1)));
  const A2 = add(H, scl(dir, dT));
  const Wft = W[ft];
  const r1 = arc(sub(K, H), sub(K2, H));
  W[up] = mul(r1, W[up]);
  const kneeToAnkle = mv(r1, sub(Aa, K));
  const r2 = arc(kneeToAnkle, sub(A2, K2));
  W[lo] = mul(r2, mul(r1, W[lo]));
  W[ft] = Wft;
}
