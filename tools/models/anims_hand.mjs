// Animacje ręczne (ruchy, których nie ma w nagraniach CMU): wślizg, postawa i parady bramkarza, chwyt piłki,
// wyrzut z autu, wypad przy odbiorze, zachwianie. Pozy opisane kierunkami kości w układzie ciała (x lewo, y góra,
// z przód), obrót i przesunięcie bioder; między pozami płynna interpolacja z łagodzeniem.
import * as A from './anim.mjs';

const FPS = 30;
const D = (x, y, z) => A.norm([x, y, z]);
const deg = (d) => (d * Math.PI) / 180;
const norm4 = (q) => { const l = Math.hypot(...q); return q.map((x) => x / l); };

/** Obrót najkrótszy z kierunku a do b. */
function arc(a, b) {
  const v = A.cross(a, b), c = A.dot(a, b);
  if (c < -0.9999) { const ax = Math.abs(a[0]) < 0.9 ? A.norm(A.cross(a, [1, 0, 0])) : A.norm(A.cross(a, [0, 1, 0])); return A.matFromQuat([ax[0], ax[1], ax[2], 0]); }
  const s = Math.sqrt((1 + c) * 2);
  return A.matFromQuat(norm4([v[0] / s, v[1] / s, v[2] / s, s / 2]));
}

/** Lustrzane odbicie pozy (lewa ↔ prawa). */
export function mirror(p) {
  const sw = (n) => n.replace(/^Left/, '#').replace(/^Right/, 'Left').replace(/^#/, 'Right').replace(/^LHip/, '#').replace(/^RHip/, 'LHip').replace(/^#/, 'RHip').replace(/^LThumb/, '#').replace(/^RThumb/, 'LThumb').replace(/^#/, 'RThumb');
  const dirs = {};
  for (const [k, v] of Object.entries(p.dirs || {})) dirs[sw(k)] = [-v[0], v[1], v[2]];
  const r = p.rot || [0, 0, 0];
  return { ...p, dirs, hips: p.hips ? [-p.hips[0], p.hips[1], p.hips[2]] : undefined, rot: [r[0], -r[1], -r[2]] };
}

/** Lokalne obroty kości dla pozy. */
function solvePose(target, pose) {
  const W = {}, local = {};
  const r = pose.rot || [0, 0, 0];
  // obrót całego ciała: pochylenie (x), skręt (y), przechył (z)
  const Rb = A.mul(A.ry(deg(r[1])), A.mul(A.rx(deg(r[0])), A.rz(deg(r[2]))));
  for (const name of target.order) {
    const tb = target.bones[name];
    const rest = A.norm([tb.tail[0] - tb.head[0], tb.tail[1] - tb.head[1], tb.tail[2] - tb.head[2]]);
    const want = pose.dirs && pose.dirs[name];
    if (!tb.parent) W[name] = want ? A.mul(Rb, arc(rest, want)) : Rb;
    else if (want) W[name] = arc(rest, A.mv(Rb, want));
    else W[name] = W[tb.parent];
    // skręt kości wokół własnej osi zgodny z rodzicem (bez wykręcania): korekta najkrótszym łukiem od kierunku rodzica
    if (want && tb.parent) {
      const fromParent = A.mv(W[tb.parent], rest);
      W[name] = A.mul(arc(fromParent, A.mv(Rb, want)), W[tb.parent]);
    }
    local[name] = A.quatFromMat(tb.parent ? A.mul(A.tr(W[tb.parent]), W[name]) : W[name]);
  }
  return local;
}

const ease = (t) => t * t * (3 - 2 * t);

/** Klip z listy klatek kluczowych [{ t, pose }]. */
function clip(name, keys, { loop = false, event = null } = {}) {
  return {
    name,
    build(target) {
      const hipsRest = target.bones.Hips.head;
      const solved = keys.map((k) => ({ t: k.t, local: solvePose(target, k.pose), hips: [hipsRest[0] + (k.pose.hips?.[0] || 0), hipsRest[1] + (k.pose.hips?.[1] || 0), hipsRest[2] + (k.pose.hips?.[2] || 0)] }));
      const T = keys[keys.length - 1].t;
      const frames = [];
      const n = Math.round(T * FPS) + (loop ? 0 : 1);
      for (let i = 0; i < n; i++) {
        const t = i / FPS;
        let j = 0;
        while (j < solved.length - 2 && solved[j + 1].t <= t) j++;
        const a = solved[j], b = solved[j + 1];
        const w = ease(Math.max(0, Math.min(1, (t - a.t) / (b.t - a.t || 1))));
        const local = {};
        for (const k of target.order) local[k] = A.slerp(a.local[k], b.local[k], w);
        frames.push({ t, local, hips: a.hips.map((x, k) => x + (b.hips[k] - x) * w) });
      }
      const meta = { duration: +(loop ? T : frames[frames.length - 1].t).toFixed(4), loop, src: 'ręczna' };
      if (event != null) meta.event = event;
      return { name, frames, meta };
    },
  };
}

// ---------------------------------------------------------------------------------------------
// pozy
// ---------------------------------------------------------------------------------------------
// swobodna postawa: ręce opuszczone wzdłuż ciała, lekko ugięte w łokciach (nie poza spoczynkowa modelu)
const STAND = {
  dirs: {
    LeftArm: D(0.16, -0.98, 0.02), LeftForeArm: D(0.08, -0.93, 0.32), LeftHand: D(0.04, -0.9, 0.42),
    RightArm: D(-0.16, -0.98, 0.02), RightForeArm: D(-0.08, -0.93, 0.32), RightHand: D(-0.04, -0.9, 0.42),
  },
};
const RUNNING = {
  rot: [10, 0, 0],
  dirs: {
    LeftUpLeg: D(0.05, -0.92, 0.35), LeftLeg: D(0.03, -0.75, -0.6), RightUpLeg: D(-0.05, -0.95, -0.25), RightLeg: D(-0.03, -0.9, -0.35),
    LeftArm: D(0.25, -0.85, -0.4), LeftForeArm: D(0.15, -0.1, 0.95), RightArm: D(-0.25, -0.75, 0.55), RightForeArm: D(-0.15, 0.35, 0.9),
  },
};

// wślizg: prowadząca prawa noga wyprostowana przy ziemi, lewa podwinięta, tułów odchylony, lewa ręka podpiera
const SLIDE = {
  hips: [0, -0.62, 0],
  dirs: {
    LowerBack: D(0, 0.75, -0.66), Spine: D(0, 0.8, -0.6), Spine1: D(0, 0.85, -0.5), Neck: D(0, 0.95, 0.2), Head: D(0, 0.95, 0.3),
    RightUpLeg: D(-0.08, -0.25, 1), RightLeg: D(-0.06, -0.2, 1), RightFoot: D(0, 0.45, 0.9), RightToeBase: D(0, 0.6, 0.8),
    LeftUpLeg: D(0.22, -0.4, 0.88), LeftLeg: D(0.15, -0.35, -0.92), LeftFoot: D(0.1, -0.2, 0.95),
    LeftArm: D(0.55, -0.75, -0.35), LeftForeArm: D(0.4, -0.9, -0.15), LeftHand: D(0.3, -0.9, 0.2),
    RightArm: D(-0.75, 0.15, 0.25), RightForeArm: D(-0.6, 0.55, 0.45),
  },
};

// bramkarz: niska postawa, ręce z przodu
const GK_READY = {
  hips: [0, -0.14, 0],
  dirs: {
    LowerBack: D(0, 0.9, 0.42), Spine: D(0, 0.92, 0.38), Spine1: D(0, 0.95, 0.3), Neck: D(0, 0.95, -0.1), Head: D(0, 0.98, -0.15),
    LeftUpLeg: D(0.28, -0.82, 0.5), LeftLeg: D(0.12, -0.95, -0.3), LeftFoot: D(0.1, -0.3, 0.95),
    RightUpLeg: D(-0.28, -0.82, 0.5), RightLeg: D(-0.12, -0.95, -0.3), RightFoot: D(-0.1, -0.3, 0.95),
    LeftArm: D(0.36, -0.8, 0.42), LeftForeArm: D(0.16, 0.02, 0.99), LeftHand: D(0.08, 0.35, 0.93),
    RightArm: D(-0.36, -0.8, 0.42), RightForeArm: D(-0.16, 0.02, 0.99), RightHand: D(-0.08, 0.35, 0.93),
  },
};
// lekkie sprężynowanie i przenoszenie ciężaru z nogi na nogę
const GK_READY2 = { ...GK_READY, hips: [0, -0.175, 0.01] };
const GK_READY_L = { ...GK_READY, hips: [0.025, -0.155, 0], rot: [0, 0, 2.5] };
const GK_READY_R = { ...GK_READY, hips: [-0.025, -0.155, 0], rot: [0, 0, -2.5] };

// parada w lewo (dla zawodnika): odbicie, lot bokiem z wyprostowanymi rękami, lądowanie na boku
const DIVE_PUSH = {
  hips: [0.12, -0.24, 0], rot: [5, 0, -10],
  dirs: {
    ...GK_READY.dirs,
    LeftUpLeg: D(0.45, -0.75, 0.45), LeftLeg: D(0.3, -0.95, -0.1), RightUpLeg: D(-0.15, -0.9, 0.3), RightLeg: D(-0.25, -0.95, -0.2),
    LeftArm: D(0.75, 0.0, 0.6), LeftForeArm: D(0.6, 0.3, 0.75), RightArm: D(0.2, -0.3, 0.9), RightForeArm: D(0.4, 0.1, 0.9),
  },
};
const DIVE_AIR = {
  hips: [0.35, -0.2, 0.05], rot: [0, 0, -78],
  dirs: {
    LowerBack: D(0, 1, 0.05), Spine: D(0, 1, 0.08), Spine1: D(0, 1, 0.1), Neck: D(0.1, 1, 0.1), Head: D(0.15, 1, 0.15),
    LeftArm: D(0.25, 0.97, 0.15), LeftForeArm: D(0.15, 1, 0.12), LeftHand: D(0.1, 1, 0.15),
    RightArm: D(-0.2, 0.97, 0.15), RightForeArm: D(-0.12, 1, 0.12), RightHand: D(-0.1, 1, 0.15),
    LeftUpLeg: D(0.12, -1, 0.05), LeftLeg: D(0.08, -1, -0.05), RightUpLeg: D(-0.15, -1, 0.15), RightLeg: D(-0.12, -0.9, -0.4),
  },
};
const DIVE_LAND = {
  hips: [0.45, -0.78, 0.05], rot: [0, 0, -86],
  dirs: {
    ...DIVE_AIR.dirs,
    LeftArm: D(0.15, 0.97, 0.25), LeftForeArm: D(-0.1, 0.9, 0.45), RightArm: D(-0.3, 0.9, 0.3), RightForeArm: D(0.05, 0.8, 0.6),
    RightUpLeg: D(-0.1, -0.95, 0.35), RightLeg: D(-0.08, -0.85, -0.5),
  },
};

// chwyt piłki przy klatce
const GK_HOLD = {
  dirs: {
    LeftArm: D(0.3, -0.75, 0.6), LeftForeArm: D(-0.75, 0.35, 0.55), LeftHand: D(-0.8, 0.3, 0.5),
    RightArm: D(-0.3, -0.75, 0.6), RightForeArm: D(0.75, 0.35, 0.55), RightHand: D(0.8, 0.3, 0.5),
    Spine1: D(0, 0.98, 0.12),
  },
};
// chwyt górnej piłki (ręce wysoko)
const GK_CATCH_HIGH = {
  hips: [0, 0.05, 0],
  dirs: {
    LeftArm: D(0.2, 0.8, 0.55), LeftForeArm: D(-0.1, 0.75, 0.65), RightArm: D(-0.2, 0.8, 0.55), RightForeArm: D(0.1, 0.75, 0.65),
    LowerBack: D(0, 1, -0.05), Head: D(0, 0.95, 0.2),
  },
};

// wyrzut z autu: piłka za głową, przerzut oburącz
const THROW_BACK = {
  rot: [-8, 0, 0],
  dirs: {
    LowerBack: D(0, 0.97, -0.25), Spine: D(0, 0.95, -0.3), Spine1: D(0, 0.95, -0.3), Head: D(0, 0.98, 0.1),
    LeftArm: D(0.25, 0.85, -0.45), LeftForeArm: D(-0.15, 0.2, -0.97), RightArm: D(-0.25, 0.85, -0.45), RightForeArm: D(0.15, 0.2, -0.97),
    LeftUpLeg: D(0.08, -0.98, 0.1), RightUpLeg: D(-0.08, -0.96, -0.25), RightLeg: D(-0.05, -0.97, -0.2),
  },
};
const THROW_FWD = {
  rot: [12, 0, 0],
  dirs: {
    LowerBack: D(0, 0.92, 0.4), Spine: D(0, 0.9, 0.45), Spine1: D(0, 0.9, 0.42),
    LeftArm: D(0.22, 0.55, 0.8), LeftForeArm: D(0.05, 0.45, 0.9), RightArm: D(-0.22, 0.55, 0.8), RightForeArm: D(-0.05, 0.45, 0.9),
    LeftUpLeg: D(0.08, -0.98, 0.1), RightUpLeg: D(-0.08, -0.96, -0.25), RightLeg: D(-0.05, -0.97, -0.2),
  },
};
const THROW_END = {
  dirs: {
    LeftArm: D(0.25, -0.35, 0.9), LeftForeArm: D(0.12, -0.5, 0.85), RightArm: D(-0.25, -0.35, 0.9), RightForeArm: D(-0.12, -0.5, 0.85),
    LowerBack: D(0, 0.94, 0.3), Spine: D(0, 0.95, 0.3),
  },
};

// wypad przy odbiorze: prawa noga wysunięta do piłki
const LUNGE = {
  hips: [0, -0.2, 0.05], rot: [18, 0, 0],
  dirs: {
    RightUpLeg: D(-0.25, -0.55, 0.8), RightLeg: D(-0.2, -0.75, 0.62), RightFoot: D(-0.6, -0.3, 0.7),
    LeftUpLeg: D(0.1, -0.85, -0.5), LeftLeg: D(0.05, -0.8, -0.6),
    LeftArm: D(0.65, -0.45, -0.6), LeftForeArm: D(0.4, -0.2, 0.9), RightArm: D(-0.6, -0.55, 0.55), RightForeArm: D(-0.3, 0.1, 0.95),
  },
};

// zachwianie po minięciu przez rywala
const STUMBLE = {
  hips: [0, -0.1, -0.04], rot: [-7, 9, 5],
  dirs: {
    LeftArm: D(0.88, -0.38, -0.28), LeftForeArm: D(0.75, -0.05, 0.6), RightArm: D(-0.85, -0.3, 0.38), RightForeArm: D(-0.6, 0.05, 0.78),
    LeftUpLeg: D(0.2, -0.9, 0.35), LeftLeg: D(0.1, -0.85, -0.5), RightUpLeg: D(-0.15, -0.95, -0.25),
  },
};

export const HAND = [
  clip('slide', [{ t: 0, pose: RUNNING }, { t: 0.18, pose: SLIDE }, { t: 0.7, pose: { ...SLIDE, hips: [0, -0.64, 0] } }, { t: 0.95, pose: { ...SLIDE, hips: [0, -0.6, 0] } }], { event: 0.2 }),
  clip('gk_ready', [{ t: 0, pose: GK_READY }, { t: 0.3, pose: GK_READY_L }, { t: 0.6, pose: GK_READY2 }, { t: 0.9, pose: GK_READY_R }, { t: 1.2, pose: GK_READY }], { loop: true }),
  clip('gk_dive_left', [{ t: 0, pose: GK_READY }, { t: 0.14, pose: DIVE_PUSH }, { t: 0.42, pose: DIVE_AIR }, { t: 0.78, pose: DIVE_LAND }, { t: 1.2, pose: DIVE_LAND }], { event: 0.42 }),
  clip('gk_dive_right', [{ t: 0, pose: GK_READY }, { t: 0.14, pose: mirror(DIVE_PUSH) }, { t: 0.42, pose: mirror(DIVE_AIR) }, { t: 0.78, pose: mirror(DIVE_LAND) }, { t: 1.2, pose: mirror(DIVE_LAND) }], { event: 0.42 }),
  clip('gk_hold', [{ t: 0, pose: GK_HOLD }, { t: 1, pose: GK_HOLD }], { loop: true }),
  clip('gk_catch_high', [{ t: 0, pose: GK_READY }, { t: 0.2, pose: GK_CATCH_HIGH }, { t: 0.45, pose: GK_CATCH_HIGH }, { t: 0.8, pose: GK_HOLD }], { event: 0.2 }),
  clip('throw_in', [{ t: 0, pose: STAND }, { t: 0.35, pose: THROW_BACK }, { t: 0.62, pose: THROW_FWD }, { t: 0.85, pose: THROW_END }, { t: 1.25, pose: STAND }], { event: 0.62 }),
  clip('tackle', [{ t: 0, pose: RUNNING }, { t: 0.16, pose: LUNGE }, { t: 0.4, pose: LUNGE }, { t: 0.7, pose: STAND }], { event: 0.16 }),
  clip('stumble', [{ t: 0, pose: STAND }, { t: 0.15, pose: STUMBLE }, { t: 0.35, pose: { ...STUMBLE, rot: [6, -5, -3] } }, { t: 0.6, pose: STAND }]),
];
