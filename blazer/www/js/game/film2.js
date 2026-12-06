// Filmowa scenka końca rozdziału 2: pomidorek, menel w zaułku, przemiana i epidemia (wstęp do rozdziału 3).
// Wszystko rysowane wektorowo na płótnie 1600x900 (kadr kinowy 2.39:1), postacie animowane szkieletem.

const VW = 1600, VH = 900, BAR = 115;
const INK = '#120a0e';
const TAU = Math.PI * 2;
const D = Math.PI / 180;

// ---------------------------------------------------------------------------------------------
// narzędzia
// ---------------------------------------------------------------------------------------------
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
const easeOut = (t) => 1 - Math.pow(1 - clamp(t), 3);
const easeIn = (t) => Math.pow(clamp(t), 3);
/** Postęp t w przedziale [a,b] jako 0..1. */
const seg = (t, a, b) => clamp((t - a) / (b - a));
function rng(seed) { let s = (seed * 2654435761) >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

function stroke(c, w, col = INK) { c.lineWidth = w; c.strokeStyle = col; c.stroke(); }
function fillInk(c, fill, w = 5) { c.fillStyle = fill; c.fill(); if (w) stroke(c, w); }
function ell(c, x, y, rx, ry, rot = 0) { c.beginPath(); c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot, 0, TAU); }
/** Gruba linia z obrysem (kończyny w stylu kreskówki). */
function limb(c, pts, w, col) {
  c.lineCap = 'round'; c.lineJoin = 'round';
  c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
  stroke(c, w + 9); stroke(c, w, col);
}
function glow(c, x, y, r, col, a = 1) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)');
  c.save(); c.globalAlpha = a; c.globalCompositeOperation = 'lighter'; c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); c.restore();
}

// ---------------------------------------------------------------------------------------------
// postać ze szkieletem
// ---------------------------------------------------------------------------------------------
const MENEL = { coat: '#5a4632', coat2: '#43341f', pants: '#3e3a44', skin: '#e2a888', beard: '#9b948c', hat: '#7a2630', boots: '#2a2220', nose: '#c95a50' };
const ZOMBIE = { ...MENEL, skin: '#8fa486', nose: '#7d6a62', zombie: true };
const LIMB = { torso: 118, neck: 26, ua: 64, fa: 58, th: 80, sh: 76 };

/** Kończyna stożkowa: dwa okręgi (staw) połączone stycznymi, z obrysem. */
function capsule(c, a, b, r1, r2, fill, ink = true) {
  const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1;
  const ang = Math.atan2(dy, dx), k = Math.asin(clamp((r1 - r2) / d, -1, 1));
  c.beginPath();
  c.arc(a[0], a[1], r1, ang + Math.PI / 2 + k, ang + Math.PI * 1.5 - k);
  c.arc(b[0], b[1], r2, ang - Math.PI / 2 - k, ang + Math.PI / 2 + k);
  c.closePath();
  if (ink) fillInk(c, fill, 5); else { c.fillStyle = fill; c.fill(); }
}

/**
 * Postać ze szkieletem (widok z boku). Kąty w stopniach, 0 = pionowo w dół, + = do przodu (w stronę look).
 * P: { x, y (biodro), s (skala), look (1 w prawo / -1 w lewo), torso (0 pion, + pochylony do przodu, -90 leży na plecach),
 *      head (kąt głowy względem tułowia), armF/armB: [ramię, zgięcie łokcia 0..150], legF/legB: [udo, zgięcie kolana 0..150],
 *      eye, mouth, st (kolory; st.sil = jednolita sylwetka), hold(c, x, y) – przedmiot w przedniej dłoni }
 * Łokieć zgina się tylko do przodu, kolano tylko do tyłu – jak u człowieka.
 */
function person(c, P) {
  const s = P.s || 1, L = P.look || 1, st = P.st || MENEL, sil = st.sil;
  const gw = st.girth || 1, lw = st.limbW || 1;
  const ink = !sil;
  const col = (k) => sil || st[k];
  const ta = (P.torso || 0) * D;
  const u = [Math.sin(ta) * L, -Math.cos(ta)]; // od bioder do barków
  const fn = [-u[1] * L, u[0] * L]; // przód tułowia
  const H = [P.x, P.y];
  const sh = [H[0] + u[0] * LIMB.torso * s, H[1] + u[1] * LIMB.torso * s];
  const ha = ta + (P.head || 0) * D;
  const nk = [sh[0] + Math.sin(ha) * L * LIMB.neck * s, sh[1] - Math.cos(ha) * LIMB.neck * s];
  const hr = 34 * s;
  const hd = [nk[0] + Math.sin(ha) * L * hr * 0.9, nk[1] - Math.cos(ha) * hr * 0.9];
  const at = (o, deg, l) => [o[0] + Math.sin(deg * D) * L * l * s, o[1] + Math.cos(deg * D) * l * s];
  const leg = (v, o) => { const [th, bend] = v; const k = at(o, th, LIMB.th); return [o, k, at(k, th - Math.max(0, bend), LIMB.sh), th - Math.max(0, bend)]; };
  const arm = (v, o) => { const [ua, bend] = v; const e = at(o, ua, LIMB.ua); return [o, e, at(e, ua + Math.max(0, bend), LIMB.fa)]; };
  const hipB = [H[0] - fn[0] * 6 * s, H[1] - fn[1] * 6 * s], shB = [sh[0] - fn[0] * 8 * s, sh[1] - fn[1] * 8 * s];
  const legB = leg(P.legB || [0, 0], hipB), legF = leg(P.legF || [0, 0], H);
  const armB = arm(P.armB || [-6, 20], shB), armF = arm(P.armF || [8, 20], sh);
  const boot = (lg, k) => {
    // stopa prostopadle do goleni, palce do przodu
    const sa = lg[3] * D, d = [Math.sin(sa) * L, Math.cos(sa)], f = [d[1] * L, -d[0] * L];
    const p = lg[2];
    c.beginPath();
    c.moveTo(p[0] - f[0] * 10 * s - d[0] * 8 * s, p[1] - f[1] * 10 * s - d[1] * 8 * s);
    c.lineTo(p[0] + f[0] * 16 * s - d[0] * 8 * s, p[1] + f[1] * 16 * s - d[1] * 8 * s);
    c.quadraticCurveTo(p[0] + f[0] * 34 * s + d[0] * 2 * s, p[1] + f[1] * 34 * s + d[1] * 2 * s, p[0] + f[0] * 28 * s + d[0] * 12 * s, p[1] + f[1] * 28 * s + d[1] * 12 * s);
    c.lineTo(p[0] - f[0] * 12 * s + d[0] * 12 * s, p[1] - f[1] * 12 * s + d[1] * 12 * s);
    c.closePath();
    if (ink) fillInk(c, k, 4.5); else { c.fillStyle = k; c.fill(); }
  };
  const hand = (ar) => {
    const p = ar[2], e = ar[1], d = [p[0] - e[0], p[1] - e[1]], n = Math.hypot(d[0], d[1]) || 1;
    const q = [p[0] + d[0] / n * 8 * s, p[1] + d[1] / n * 8 * s];
    ell(c, q[0], q[1], 12 * s, 10.5 * s, Math.atan2(d[1], d[0]));
    if (ink) fillInk(c, st.skin, 4); else { c.fillStyle = sil; c.fill(); }
    // kciuk
    ell(c, q[0] + fn[0] * 8 * s, q[1] + fn[1] * 8 * s, 5 * s, 4 * s); if (ink) fillInk(c, st.skin, 3); else c.fill();
  };
  const limbSet = (ar, isArm, dark) => {
    c.save(); if (dark && ink) c.filter = 'brightness(0.7)';
    if (isArm) { const sl = st.sleeve === 'short'; capsule(c, ar[1], ar[2], 12 * s * lw, 10 * s * lw, sl ? col('skin') : col('coat'), ink); capsule(c, ar[0], ar[1], 15 * s * lw, 12 * s * lw, col('coat'), ink); if (!sl) { ell(c, ar[1][0], ar[1][1], 9.5 * s * lw, 9.5 * s * lw); c.fillStyle = col('coat'); c.fill(); } if (sl && ink) { const m = [lerp(ar[0][0], ar[1][0], 0.62), lerp(ar[0][1], ar[1][1], 0.62)]; capsule(c, ar[0], m, 17 * s, 15 * s, st.coat, true); } else if (st.stripe && ink) { c.save(); c.beginPath(); c.moveTo(...ar[0]); c.lineTo(...ar[1]); c.lineTo(...ar[2]); stroke(c, 3 * s, st.stripe); c.restore(); } hand(ar); }
    else { capsule(c, ar[1], ar[2], 14 * s * lw, 10 * s * lw, col('pants'), ink); capsule(c, ar[0], ar[1], 19 * s * lw, 14.5 * s * lw, col('pants'), ink); ell(c, ar[1][0], ar[1][1], 11.5 * s * lw, 11.5 * s * lw); c.fillStyle = col('pants'); c.fill(); boot(ar, col('boots')); }
    c.restore();
  };
  // tylne kończyny (w cieniu)
  limbSet(armB, true, true);
  limbSet(legB, false, true);
  // tułów: plecy proste, klatka, brzuch, biodra
  const pt = (t0, f) => [lerp(H[0], sh[0], t0) + fn[0] * f * s * gw, lerp(H[1], sh[1], t0) + fn[1] * f * s * gw];
  const belly = st.belly ?? 1;
  c.beginPath();
  const B0 = pt(-0.05, -26), B1 = pt(0.5, -27), B2 = pt(1.02, -20), T0 = pt(1.08, 4), F2 = pt(0.9, 26), F1 = pt(0.45, 30 + 10 * belly), F0 = pt(0.0, 26);
  c.moveTo(...B0); c.quadraticCurveTo(...B1, ...B2); c.quadraticCurveTo(...pt(1.12, -8), ...T0); c.quadraticCurveTo(...pt(1.06, 22), ...F2);
  c.quadraticCurveTo(...F1, ...F0); c.quadraticCurveTo(...pt(-0.12, 0), ...B0);
  if (ink) fillInk(c, st.coat, 5); else { c.fillStyle = sil; c.fill(); }
  if (ink && st.decor) st.decor(c, pt, s, u, fn);
  if (ink && !st.plain) {
    // poły płaszcza (do połowy uda), klapy, guziki
    c.beginPath(); const h0 = pt(0.15, 28), h1 = pt(0.1, -28);
    c.moveTo(...h0); c.lineTo(h0[0] - u[0] * 52 * s + fn[0] * 6 * s, h0[1] - u[1] * 52 * s + fn[1] * 6 * s); c.lineTo(h1[0] - u[0] * 50 * s, h1[1] - u[1] * 50 * s); c.lineTo(...h1); c.closePath(); fillInk(c, st.coat2, 4);
    c.beginPath(); c.moveTo(...pt(0.95, 18)); c.lineTo(...pt(0.62, 26)); c.lineTo(...pt(0.8, 8)); stroke(c, 3, 'rgba(0,0,0,0.45)');
    for (const t0 of [0.35, 0.58]) { const b0 = pt(t0, 30 + 8 * belly); ell(c, b0[0], b0[1], 4 * s, 4 * s); fillInk(c, '#c8a860', 2); }
    c.beginPath(); c.moveTo(...pt(0.2, -24)); c.quadraticCurveTo(...pt(0.5, -10), ...pt(0.85, -22)); stroke(c, 2.5, 'rgba(0,0,0,0.3)');
  }
  limbSet(legF, false, false);
  // szyja
  capsule(c, sh, nk, 13 * s, 12 * s, sil || st.skin, ink);
  // szalik / kołnierz
  if (ink && !st.plain) { ell(c, sh[0] + fn[0] * 2 * s, sh[1] + fn[1] * 2 * s, 22 * s, 13 * s, ta); fillInk(c, st.coat2, 4); }
  else if (ink && st.collar) { ell(c, sh[0] + fn[0] * 4 * s, sh[1] + fn[1] * 4 * s, 18 * s, 9 * s, ta); fillInk(c, st.collar, 3.5); }
  if (sil) { ell(c, hd[0], hd[1], hr * 0.95, hr); c.fillStyle = sil; c.fill(); if (P.eyes) { const ex = hd[0] + Math.sin(ha + Math.PI / 2) * L * hr * 0.5, ey = hd[1] - Math.cos(ha + Math.PI / 2) * hr * 0.5 - hr * 0.15; ell(c, ex, ey, 4.5 * s, 3.5 * s); c.fillStyle = P.eyes; c.fill(); glow(c, ex, ey, 26 * s, P.eyes, 0.7); } }
  else (st.headFn || head)(c, hd[0], hd[1], hr, ha, L, P, st);
  // przednia ręka
  if (P.hold) P.hold(c, armF[2][0], armF[2][1]);
  limbSet(armF, true, false);
  return { H, sh, hd, armF, armB };
}

/** Głowa: czapka, siwa broda, czerwony nos; rysowana w układzie lokalnym (przód = +x). */
function head(c, x, y, r, ang, L, P, st) {
  c.save();
  c.translate(x, y); c.scale(L, 1); c.rotate(ang);
  // włosy z tyłu
  c.beginPath(); c.moveTo(-r * 0.95, -r * 0.2); c.lineTo(-r * 1.2, r * 0.25); c.lineTo(-r * 0.9, r * 0.2); c.lineTo(-r * 1.1, r * 0.55); c.lineTo(-r * 0.6, r * 0.45); c.closePath(); fillInk(c, st.beard, 4);
  // twarz
  ell(c, 0, 0, r, r * 1.02); fillInk(c, st.skin, 5);
  if (st.zombie) { c.save(); ell(c, 0, 0, r, r); c.clip(); for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(-r * 0.6 + i * 9, r * 0.1); c.quadraticCurveTo(-r * 0.3 + i * 11, -r * 0.3, -r * 0.5 + i * 13, -r * 0.7); stroke(c, 2, 'rgba(60,90,50,0.7)'); } c.restore(); }
  // ucho
  ell(c, -r * 0.18, r * 0.05, r * 0.18, r * 0.24); fillInk(c, st.skin, 4);
  // oko
  const ex = r * 0.5, ey = -r * 0.16;
  if (P.eye === 'closed') { c.beginPath(); c.arc(ex, ey - r * 0.05, r * 0.16, 0.15 * Math.PI, 0.85 * Math.PI); stroke(c, 4); }
  else if (P.eye === 'zombie') {
    ell(c, ex, ey, r * 0.2, r * 0.17); fillInk(c, '#1a1a10', 3);
    ell(c, ex + r * 0.03, ey, r * 0.13, r * 0.11); c.fillStyle = '#e8ff7a'; c.fill();
    glow(c, ex, ey, r * 0.7, 'rgba(210,255,90,0.9)', 0.8);
  } else {
    const w = P.eye === 'wide' ? 0.22 : 0.16;
    ell(c, ex, ey, r * w, r * w * 1.05); fillInk(c, '#f4f0e4', 3.5);
    ell(c, ex + r * 0.05, ey, r * (P.eye === 'wide' ? 0.06 : 0.08), r * (P.eye === 'wide' ? 0.06 : 0.08)); c.fillStyle = INK; c.fill();
  }
  // brew
  c.beginPath(); c.moveTo(ex - r * 0.22, ey - r * (P.eye === 'wide' ? 0.4 : 0.27)); c.lineTo(ex + r * 0.2, ey - r * (P.eye === 'zombie' ? 0.2 : 0.3)); stroke(c, 6, '#5d5850');
  // broda
  c.beginPath();
  c.moveTo(-r * 0.15, r * 0.15);
  c.quadraticCurveTo(r * 0.3, r * 0.25, r * 1.0, r * 0.12);
  c.lineTo(r * 0.92, r * 0.55); c.lineTo(r * 0.75, r * 0.7); c.lineTo(r * 0.7, r * 0.95); c.lineTo(r * 0.45, r * 0.85); c.lineTo(r * 0.3, r * 1.15); c.lineTo(r * 0.1, r * 0.9); c.lineTo(-r * 0.15, r * 1.0); c.lineTo(-r * 0.3, r * 0.6);
  c.closePath(); fillInk(c, st.beard, 5);
  for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(r * (0.0 + i * 0.18), r * 0.35); c.lineTo(r * (0.05 + i * 0.17), r * 0.75); stroke(c, 2, 'rgba(60,55,50,0.6)'); }
  // usta
  if (P.mouth === 'scream') { ell(c, r * 0.62, r * 0.48, r * 0.24, r * 0.32); fillInk(c, '#3a0c10', 4); c.beginPath(); c.moveTo(r * 0.45, r * 0.25); c.lineTo(r * 0.8, r * 0.25); stroke(c, 5, '#f0ead8'); ell(c, r * 0.62, r * 0.66, r * 0.12, r * 0.08); c.fillStyle = '#c0505a'; c.fill(); }
  else if (P.mouth === 'snarl') { c.beginPath(); c.moveTo(r * 0.4, r * 0.4); c.lineTo(r * 0.9, r * 0.32); c.lineTo(r * 0.85, r * 0.6); c.lineTo(r * 0.45, r * 0.62); c.closePath(); fillInk(c, '#2a0a0a', 4); for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(r * (0.47 + i * 0.1), r * 0.41); c.lineTo(r * (0.51 + i * 0.1), r * 0.5); c.lineTo(r * (0.55 + i * 0.1), r * 0.4); fillInk(c, '#d8d0a8', 1.5); } }
  else if (P.mouth === 'mumble') { ell(c, r * 0.62, r * 0.42, r * 0.12, r * 0.06 + Math.abs(Math.sin(P.t * 9 || 0)) * r * 0.06); fillInk(c, '#3a0c10', 3); }
  else { c.beginPath(); c.moveTo(r * 0.48, r * 0.42); c.lineTo(r * 0.76, r * 0.4); stroke(c, 4); }
  // nos
  ell(c, r * 0.95, -r * 0.02, r * 0.22, r * 0.2); fillInk(c, st.nose, 4.5);
  ell(c, r * 0.99, -r * 0.08, r * 0.06, r * 0.05); c.fillStyle = 'rgba(255,255,255,0.5)'; c.fill();
  // czapka
  c.beginPath();
  c.moveTo(-r * 1.04, -r * 0.18); c.quadraticCurveTo(-r * 1.1, -r * 1.35, r * 0.1, -r * 1.3); c.quadraticCurveTo(r * 0.95, -r * 1.2, r * 0.98, -r * 0.6);
  c.closePath(); fillInk(c, st.hat, 5);
  c.beginPath(); c.moveTo(-r * 1.08, -r * 0.18); c.lineTo(r * 1.0, -r * 0.56); c.lineTo(r * 0.98, -r * 0.78); c.lineTo(-r * 1.06, -r * 0.46); c.closePath(); fillInk(c, '#5c1a22', 4.5);
  c.beginPath(); c.moveTo(-r * 0.3, -r * 1.0); c.lineTo(-r * 0.1, -r * 0.55); stroke(c, 2.5, 'rgba(0,0,0,0.35)');
  // rana na szyi (karku)
  if (P.wound) { ell(c, -r * 0.55, r * 1.2, r * 0.2, r * 0.12); fillInk(c, '#7a0c12', 2); }
  c.restore();
}

/**
 * Ludzik z tłumu na tym samym szkielecie co bohaterowie: kind 'run' (bieg), 'walk' (chód), 'zombie' (powłóczy nogą,
 * ręce wyciągnięte do przodu). Cykl kroku: udo kołysze się sinusoidą, kolano mocno zgięte w fazie przenoszenia, ramiona naprzemiennie.
 */
function gait(t, kind) {
  const run = kind === 'run', z = kind === 'zombie';
  const ph = t * (run ? 10 : z ? 3.4 : 5.5);
  const A = run ? 40 : z ? 16 : 24;
  const legv = (p) => {
    const th = A * Math.sin(p), swing = Math.max(0, Math.cos(p));
    const bend = run ? 18 + 85 * swing : z ? 4 + 22 * swing : 6 + 42 * swing;
    return [th + (run ? 8 : 0), bend];
  };
  const P = {
    torso: run ? 16 : z ? 22 + Math.sin(ph * 0.5) * 5 : 3,
    head: run ? -8 : z ? 32 + Math.sin(ph) * 6 : 0,
    legF: legv(ph), legB: legv(ph + Math.PI),
    armF: z ? [84 + Math.sin(ph) * 6, 8] : [-A * 0.9 * Math.sin(ph), run ? 85 : 22],
    armB: z ? [92 - Math.sin(ph) * 6, 14] : [A * 0.9 * Math.sin(ph), run ? 85 : 22],
    bob: run ? Math.abs(Math.sin(ph)) * 10 : z ? Math.abs(Math.sin(ph)) * 3 : Math.abs(Math.sin(ph)) * 4,
  };
  if (z) P.legB[1] = 2; // zombie ciągnie sztywną nogę
  return P;
}
function walker(c, x, y, s, t, kind, look, col, eyes) {
  const g = gait(t, kind);
  // biodro na wysokości nóg: stopa na ziemi w y
  const hipH = (LIMB.th + LIMB.sh) * s * 0.97;
  person(c, { ...g, x, y: y - hipH + g.bob * s, s, look, st: { sil: col, belly: 0.3 }, eyes });
}

// ---------------------------------------------------------------------------------------------
// pomidorek
// ---------------------------------------------------------------------------------------------
/** o: { rot, squash, eyes: 0..1 (otwarcie), grin: 0..1, jaw: 0..1 (paszcza), angry } */
function tomato(c, x, y, r, o = {}) {
  c.save();
  c.translate(x, y); c.rotate(o.rot || 0);
  const sq = o.squash || 0;
  c.scale(1 + sq * 0.25, 1 - sq * 0.25);
  // cień paszczy: górna i dolna połówka
  const jaw = o.jaw || 0;
  const body = (fill) => {
    c.beginPath();
    for (let i = 0; i <= 40; i++) { const a = (i / 40) * TAU; const k = 1 + Math.sin(a * 5) * 0.035; const px = Math.cos(a) * r * 1.08 * k, py = Math.sin(a) * r * 0.94 * k; i ? c.lineTo(px, py) : c.moveTo(px, py); }
    c.closePath(); fillInk(c, fill, Math.max(3, r * 0.07));
  };
  if (jaw > 0.02) {
    // paszcza otwarta: górna część uniesiona
    c.save(); c.translate(0, r * 0.25 * jaw);
    c.beginPath(); c.rect(-r * 1.3, 0, r * 2.6, r * 1.3); c.clip(); body('#c92a1e'); c.restore();
    c.save(); c.translate(0, -r * 0.55 * jaw); c.rotate(-0.25 * jaw);
    c.beginPath(); c.rect(-r * 1.3, -r * 1.3, r * 2.6, r * 1.32); c.clip(); body('#d8352a'); c.restore();
    // wnętrze i zęby
    ell(c, 0, -r * 0.12 * jaw, r * 0.95, r * 0.5 * jaw); fillInk(c, '#3c0608', 3);
    for (let i = -4; i <= 4; i++) {
      c.beginPath(); c.moveTo(i * r * 0.2 - r * 0.08, -r * 0.5 * jaw); c.lineTo(i * r * 0.2, -r * 0.5 * jaw + r * 0.28 * jaw); c.lineTo(i * r * 0.2 + r * 0.08, -r * 0.5 * jaw); fillInk(c, '#f4ecd0', 2);
      c.beginPath(); c.moveTo(i * r * 0.2 - r * 0.08, r * 0.22 * jaw); c.lineTo(i * r * 0.2, r * 0.22 * jaw - r * 0.24 * jaw); c.lineTo(i * r * 0.2 + r * 0.08, r * 0.22 * jaw); fillInk(c, '#f4ecd0', 2);
    }
  } else body('#d33024');
  const up = -r * 0.55 * jaw;
  // połysk
  ell(c, -r * 0.45, -r * 0.42 + up, r * 0.26, r * 0.14, -0.5); c.fillStyle = 'rgba(255,230,210,0.75)'; c.fill();
  ell(c, -r * 0.2, -r * 0.55 + up, r * 0.06, r * 0.05); c.fill();
  // szypułka
  c.save(); c.translate(0, -r * 0.88 + up);
  for (let i = 0; i < 5; i++) { c.save(); c.rotate(i * TAU / 5 + 0.3); c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(r * 0.2, -r * 0.1, r * 0.42, r * 0.02); c.quadraticCurveTo(r * 0.2, r * 0.08, 0, 0); fillInk(c, '#3e8a2a', 3); c.restore(); }
  c.beginPath(); c.moveTo(0, 0); c.lineTo(r * 0.05, -r * 0.28); stroke(c, r * 0.1, '#2c6a1e');
  c.restore();
  // oczy
  const e = o.eyes ?? 1;
  if (e > 0.05) {
    for (const sx of [-1, 1]) {
      const ex = sx * r * 0.32, ey = -r * 0.18 + up;
      ell(c, ex, ey, r * 0.17, r * 0.19 * e); fillInk(c, '#fff8e8', 3);
      ell(c, ex + r * 0.04, ey + r * 0.02, r * 0.07, r * 0.08 * e); c.fillStyle = INK; c.fill();
      ell(c, ex + r * 0.06, ey - r * 0.02, r * 0.025, r * 0.025 * e); c.fillStyle = '#fff'; c.fill();
      // złe brwi
      c.beginPath(); c.moveTo(ex - sx * r * 0.2, ey - r * 0.3); c.lineTo(ex + sx * r * 0.15, ey - r * 0.16); stroke(c, r * 0.08);
    }
  } else for (const sx of [-1, 1]) { c.beginPath(); c.moveTo(sx * r * 0.45, -r * 0.18); c.lineTo(sx * r * 0.2, -r * 0.18); stroke(c, r * 0.06); }
  // uśmiech z zębami
  const gr = o.grin || 0;
  if (gr > 0.05 && jaw <= 0.02) {
    c.beginPath(); c.moveTo(-r * 0.5, r * 0.15); c.quadraticCurveTo(0, r * (0.15 + 0.55 * gr), r * 0.5, r * 0.15); c.quadraticCurveTo(0, r * (0.15 + 0.2 * gr), -r * 0.5, r * 0.15); fillInk(c, '#3c0608', 3);
    for (let i = -3; i <= 3; i++) { const tx = i * r * 0.12; c.beginPath(); c.moveTo(tx - r * 0.05, r * (0.17 + 0.1 * gr)); c.lineTo(tx, r * (0.17 + 0.28 * gr)); c.lineTo(tx + r * 0.05, r * (0.17 + 0.1 * gr)); c.fillStyle = '#f4ecd0'; c.fill(); }
  }
  c.restore();
}

// ---------------------------------------------------------------------------------------------
// tła
// ---------------------------------------------------------------------------------------------
const CACHE = {};
function cached(key, w, h, draw) {
  if (CACHE[key]) return CACHE[key];
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  draw(cv.getContext('2d'), w, h);
  return (CACHE[key] = cv);
}

function bricks(c, x0, y0, w, h, seed, base = [70, 46, 48]) {
  const R = rng(seed);
  c.fillStyle = '#1e1416'; c.fillRect(x0, y0, w, h);
  const bh = 30, bw = 68;
  for (let row = 0; row * bh < h; row++) {
    const off = (row % 2) * bw / 2;
    for (let x = -bw; x < w + bw; x += bw) {
      const v = 0.75 + R() * 0.4;
      c.fillStyle = `rgb(${base[0] * v | 0},${base[1] * v | 0},${base[2] * v | 0})`;
      c.fillRect(x0 + x + off + 3, y0 + row * bh + 3, bw - 6, bh - 6);
      if (R() < 0.08) { c.fillStyle = 'rgba(0,0,0,0.25)'; c.fillRect(x0 + x + off + 8, y0 + row * bh + 8, bw - 20, 6); }
    }
  }
}

/** Zaułek z boku: ceglana ściana, drzwi, lampa, kontener, worki, kałuże. */
function alleyBg() {
  return cached('alley', VW, VH, (c) => {
    const sky = c.createLinearGradient(0, 0, 0, 260); sky.addColorStop(0, '#07070f'); sky.addColorStop(1, '#141428');
    c.fillStyle = sky; c.fillRect(0, 0, VW, VH);
    bricks(c, 0, 90, VW, 560, 7);
    // rynna, kable
    c.fillStyle = '#2a2a30'; c.fillRect(1380, 90, 22, 560); c.strokeStyle = INK; c.lineWidth = 4; c.strokeRect(1380, 90, 22, 560);
    c.beginPath(); c.moveTo(0, 140); c.quadraticCurveTo(600, 200, 1600, 130); stroke(c, 4, '#0a0a10');
    // drzwi zaplecza
    c.fillStyle = '#2e3c3a'; c.fillRect(260, 330, 170, 320); c.lineWidth = 6; c.strokeStyle = INK; c.strokeRect(260, 330, 170, 320);
    c.fillStyle = '#26322f'; c.fillRect(280, 350, 130, 120); c.fillRect(280, 490, 130, 140);
    ell(c, 395, 500, 8, 8); fillInk(c, '#a09060', 3);
    c.fillStyle = '#c8c0a0'; c.font = 'bold 22px sans-serif'; c.fillText('MONOPOLOWY 24h', 250, 315);
    // lampa nad drzwiami
    c.fillStyle = '#222'; c.fillRect(330, 250, 30, 14); ell(c, 345, 272, 34, 14); fillInk(c, '#3a3a40', 4);
    // graffiti
    c.save(); c.globalAlpha = 0.55; c.font = 'bold 74px sans-serif'; c.fillStyle = '#4a7aa0'; c.rotate(-0.06); c.fillText('ZENEK ♥', 560, 360); c.restore();
    // ziemia
    const gr = c.createLinearGradient(0, 640, 0, VH); gr.addColorStop(0, '#24222a'); gr.addColorStop(1, '#0e0d12');
    c.fillStyle = gr; c.fillRect(0, 640, VW, VH - 640);
    c.beginPath(); c.moveTo(0, 646); c.lineTo(VW, 646); stroke(c, 6);
    const R = rng(3);
    for (let i = 0; i < 70; i++) { c.fillStyle = `rgba(255,255,255,${0.03 + R() * 0.04})`; c.fillRect(R() * VW, 650 + R() * 250, 20 + R() * 60, 3); }
    // kałuże z odbiciem lampy
    for (const [x, y, w] of [[380, 720, 260], [1100, 790, 340], [760, 840, 180]]) { ell(c, x, y, w / 2, 18); c.fillStyle = '#1a2a3e'; c.fill(); ell(c, x - 20, y - 3, w / 3, 6); c.fillStyle = 'rgba(160,190,230,0.25)'; c.fill(); }
    // worki na śmieci
    for (const [x, y, s] of [[1460, 640, 1], [1530, 655, 0.8], [180, 650, 0.9]]) { ell(c, x, y, 60 * s, 48 * s); fillInk(c, '#1c1c22', 5); c.beginPath(); c.moveTo(x - 6 * s, y - 48 * s); c.lineTo(x, y - 66 * s); c.lineTo(x + 8 * s, y - 48 * s); fillInk(c, '#1c1c22', 4); ell(c, x - 20 * s, y - 15 * s, 18 * s, 8 * s, -0.5); c.fillStyle = 'rgba(255,255,255,0.12)'; c.fill(); }
  });
}
function dumpster(c, x, y, lid = 0) {
  c.save(); c.translate(x, y);
  c.beginPath(); c.moveTo(-200, 0); c.lineTo(-215, -230); c.lineTo(215, -230); c.lineTo(200, 0); c.closePath(); fillInk(c, '#2f5a3e', 7);
  for (let i = -150; i <= 150; i += 75) { c.beginPath(); c.moveTo(i, -20); c.lineTo(i * 1.04, -210); stroke(c, 4, 'rgba(0,0,0,0.35)'); }
  c.fillStyle = '#d8d0b0'; c.font = 'bold 30px sans-serif'; c.fillText('MPO', -40, -100);
  c.save(); c.translate(-220, -232); c.rotate(-lid);
  c.beginPath(); c.rect(0, -22, 445, 26); fillInk(c, '#23452f', 6); c.restore();
  ell(c, -150, 10, 22, 22); fillInk(c, '#151515', 5); ell(c, 150, 10, 22, 22); fillInk(c, '#151515', 5);
  c.restore();
}
function cardboard(c, x, y, w, rot = 0) {
  c.save(); c.translate(x, y); c.rotate(rot);
  c.beginPath(); c.moveTo(0, 0); c.lineTo(w, -8); c.lineTo(w - 10, -42); c.lineTo(8, -36); c.closePath(); fillInk(c, '#a47a4a', 5);
  c.beginPath(); c.moveTo(w * 0.45, -4); c.lineTo(w * 0.45, -38); stroke(c, 3, 'rgba(0,0,0,0.3)');
  c.fillStyle = 'rgba(60,40,20,0.7)'; c.font = 'bold 18px sans-serif'; c.fillText('↑ GÓRA', w * 0.55, -16);
  c.restore();
}
function bottle(c, x, y, rot = 0, s = 1) {
  c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s);
  c.beginPath(); c.moveTo(-14, 0); c.lineTo(-14, -60); c.quadraticCurveTo(-14, -78, -6, -84); c.lineTo(-6, -104); c.lineTo(6, -104); c.lineTo(6, -84); c.quadraticCurveTo(14, -78, 14, -60); c.lineTo(14, 0); c.closePath(); fillInk(c, 'rgba(70,120,70,0.9)', 4);
  c.fillStyle = '#e8dcb0'; c.fillRect(-12, -50, 24, 22); c.fillStyle = 'rgba(255,255,255,0.3)'; c.fillRect(-9, -95, 4, 80);
  c.restore();
}
function lampLight(c, x, y, on, r = 620) {
  if (on <= 0) return;
  c.save();
  c.globalCompositeOperation = 'lighter';
  const g = c.createRadialGradient(x, y, 10, x, y + 200, r);
  g.addColorStop(0, `rgba(255,200,120,${0.55 * on})`); g.addColorStop(0.4, `rgba(200,130,60,${0.2 * on})`); g.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = g; c.beginPath(); c.moveTo(x - 30, y); c.lineTo(x - r * 0.9, VH); c.lineTo(x + r * 0.9, VH); c.lineTo(x + 30, y); c.closePath(); c.fill();
  glow(c, x, y, 120, 'rgba(255,220,150,1)', on);
  c.restore();
}
function rain(c, t, n = 220, ang = 0.18, a = 0.35, speed = 1900) {
  c.save(); c.strokeStyle = `rgba(170,190,230,${a})`; c.lineWidth = 2; c.beginPath();
  for (let i = 0; i < n; i++) {
    const x0 = hash(i) * (VW + 400) - 200, sp = speed * (0.8 + hash(i + 99) * 0.5), len = 30 + hash(i + 7) * 40;
    const y = ((hash(i + 3) * VH + t * sp) % (VH + 100)) - 50, x = x0 + y * ang;
    c.moveTo(x, y); c.lineTo(x + len * ang, y + len);
  }
  c.stroke(); c.restore();
}
function grain(c, t) {
  c.save(); c.globalAlpha = 0.06;
  const k = Math.floor(t * 24);
  for (let i = 0; i < 260; i++) { c.fillStyle = hash(i + k * 13) > 0.5 ? '#fff' : '#000'; c.fillRect(hash(i * 3 + k) * VW, hash(i * 5 + k * 7) * VH, 2 + hash(i) * 3, 2); }
  c.restore();
}
function vignette(c, a = 0.75) {
  const g = c.createRadialGradient(VW / 2, VH / 2, VH * 0.35, VW / 2, VH / 2, VH * 0.95);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${a})`);
  c.fillStyle = g; c.fillRect(0, 0, VW, VH);
}
function skyline() {
  return cached('skyline', VW * 1.4, VH, (c, w) => {
    const sky = c.createLinearGradient(0, 0, 0, VH); sky.addColorStop(0, '#05040c'); sky.addColorStop(0.6, '#1c1838'); sky.addColorStop(1, '#3a2236');
    c.fillStyle = sky; c.fillRect(0, 0, w, VH);
    // księżyc za chmurami
    ell(c, w * 0.72, 190, 70, 70); c.fillStyle = '#d8d4c0'; c.fill(); glow(c, w * 0.72, 190, 260, 'rgba(200,200,255,0.35)');
    const R = rng(11);
    for (let i = 0; i < 9; i++) { ell(c, R() * w, 120 + R() * 200, 220 + R() * 200, 30 + R() * 30); c.fillStyle = 'rgba(30,26,50,0.85)'; c.fill(); }
    for (const [layer, col, hmin, hmax, win] of [[0, '#151228', 260, 520, 0.12], [1, '#0d0b1a', 160, 420, 0.22], [2, '#06050c', 80, 300, 0.3]]) {
      let x = -20;
      while (x < w) {
        const bw = 80 + R() * 150, bh = hmin + R() * (hmax - hmin), y = VH - bh - layer * 10;
        c.fillStyle = col; c.fillRect(x, y, bw, VH - y);
        if (R() < 0.3) { c.fillRect(x + bw * 0.4, y - 40, 6, 40); }
        for (let wy = y + 20; wy < VH - 20; wy += 26) for (let wx = x + 10; wx < x + bw - 14; wx += 22) if (R() < win) { c.fillStyle = R() < 0.8 ? 'rgba(255,210,120,0.8)' : 'rgba(150,200,255,0.7)'; c.fillRect(wx, wy, 10, 14); c.fillStyle = col; }
        x += bw + 4;
      }
    }
  });
}

// ---------------------------------------------------------------------------------------------
// kamera i napisy
// ---------------------------------------------------------------------------------------------
function cam(c, x, y, z = 1, rot = 0) { c.translate(VW / 2, VH / 2); c.scale(z, z); c.rotate(rot); c.translate(-x, -y); }
function caption(c, text, a, y = VH - BAR - 70, size = 40) {
  if (a <= 0) return;
  c.save(); c.globalAlpha = clamp(a); c.font = `italic 600 ${size}px Georgia, serif`; c.textAlign = 'center';
  c.fillStyle = '#000'; c.fillText(text, VW / 2 + 3, y + 3); c.fillStyle = '#f0e6c8'; c.fillText(text, VW / 2, y);
  c.restore();
}
function typed(text, t, cps = 22) { return text.slice(0, Math.floor(t * cps)); }

// ---------------------------------------------------------------------------------------------
// ujęcia
// ---------------------------------------------------------------------------------------------
/** Menel śpi na plecach pod kartonem (głowa w lewo). */
const SLEEP = { torso: -90, head: -4, armF: [88, 4], armB: [92, 2], legF: [90, 8], legB: [94, 14], eye: 'closed', mouth: 'closed' };
const SITGRAB = { torso: -12, head: 8, armF: [150, 105], armB: [40, 45], legF: [84, 6], legB: [88, 12], eye: 'wide', mouth: 'scream' };
const WINDUP = { torso: -28, head: 4, armF: [185, 70], armB: [30, 40], legF: [84, 6], legB: [88, 12], eye: 'wide', mouth: 'scream' };
const THROW = { torso: 20, head: 8, armF: [72, 4], armB: [-20, 50], legF: [82, 8], legB: [88, 14], eye: 'wide', mouth: 'scream' };
const NECK = { torso: -24, head: -6, armF: [150, 110], armB: [40, 40], legF: [80, 14], legB: [86, 20], eye: 'open', mouth: 'mumble' };
const DEAD = { torso: -86, head: -14, armF: [84, 6], armB: [94, 4], legF: [88, 6], legB: [92, 10], eye: 'closed', mouth: 'closed' };
const RISE1 = { torso: -30, head: -40, armF: [20, 20], armB: [40, 30], legF: [60, 120], legB: [75, 135], eye: 'zombie', mouth: 'snarl' };
const RISE2 = { torso: 12, head: 30, armF: [40, 20], armB: [20, 20], legF: [30, 55], legB: [-6, 18], eye: 'zombie', mouth: 'snarl' };
const STAND = { torso: 22, head: 30, armF: [86, 10], armB: [94, 14], legF: [12, 8], legB: [-8, 4], eye: 'zombie', mouth: 'snarl' };
function mix(A, B, t) {
  const o = { ...B };
  for (const k of Object.keys(A)) {
    if (typeof A[k] === 'number' && typeof B[k] === 'number') o[k] = lerp(A[k], B[k], t);
    else if (Array.isArray(A[k])) o[k] = A[k].map((v, i) => lerp(v, B[k][i], t));
    else o[k] = t < 0.5 ? A[k] : B[k];
  }
  return o;
}

function shots() {
  return [
    // 1. Miasto nocą, burza
    {
      dur: 7.5, music: 'zaraza', amb: { rain: 1, drone: 0.6 },
      cues: [[0.2, 'thunder'], [4.6, 'thunder']],
      draw(c, t) {
        const sk = skyline();
        c.save(); cam(c, 800 + t * 28, 470 - t * 6, 1.08 + t * 0.01);
        c.drawImage(sk, 0, 0); c.restore();
        rain(c, t, 260, 0.22, 0.3);
        const fl = Math.max(0, 1 - Math.abs(t - 4.65) * 6) + Math.max(0, 0.6 - Math.abs(t - 0.3) * 5);
        if (fl > 0) { c.fillStyle = `rgba(200,210,255,${fl * 0.35})`; c.fillRect(0, 0, VW, VH); }
        caption(c, typed('Tej samej nocy.', t - 1.2), seg(t, 1.2, 1.6) * (1 - seg(t, 6.4, 7.2)), VH / 2, 52);
        caption(c, typed('Zaułek za monopolowym przy Lipowej.', t - 2.6), seg(t, 2.6, 3) * (1 - seg(t, 6.4, 7.2)), VH / 2 + 64, 32);
      },
    },
    // 2. Zaułek: menel śpi
    {
      dur: 7, cues: [[0.8, 'snore'], [2.8, 'snore'], [4.8, 'snore']],
      subs: [[3.2, 6.6, 'Menel', '…Zenek… oddawaj… moje wino…']],
      draw(c, t) {
        c.save(); cam(c, 800 + t * 6, 470, 1.0 + t * 0.025);
        c.drawImage(alleyBg(), 0, 0);
        dumpster(c, 1110, 660);
        const breath = Math.sin(t * 2.6) * 2;
        cardboard(c, 640, 680, 250, -0.02);
        person(c, { ...SLEEP, x: 900, y: 650 + breath * 0.5, s: 0.9, look: 1, mouth: t > 3.2 && t < 6.6 ? 'mumble' : 'closed', t });
        cardboard(c, 770, 668, 230, 0.05);
        bottle(c, 560, 690, -1.5, 0.8);
        const fl = hash(Math.floor(t * 12)) < 0.12 ? 0.4 : 1;
        lampLight(c, 345, 280, fl);
        c.restore();
        rain(c, t, 220, 0.12, 0.28);
        if (t > 0.8 && t < 2) caption(c, 'Z z z…', seg(t, 0.8, 1.1) * (1 - seg(t, 1.7, 2)), 420, 34);
      },
    },
    // 3. Na poziomie bruku: pomidorek wtacza się przez kałużę
    {
      dur: 6.5, cues: [[1.25, 'splash'], [3.6, 'pop'], [4.4, 'hehe']],
      draw(c, t) {
        const g = c.createLinearGradient(0, 0, 0, VH); g.addColorStop(0, '#0c0b14'); g.addColorStop(0.55, '#1a1822'); g.addColorStop(1, '#2a2632');
        c.fillStyle = g; c.fillRect(0, 0, VW, VH);
        c.save(); cam(c, 800, 450, 1 + t * 0.02, -0.06);
        // kontener w tle, rozmyty
        c.save(); c.filter = 'blur(6px) brightness(0.6)'; dumpster(c, 1250, 560); c.restore();
        // mokry bruk
        for (let i = 0; i < 14; i++) { c.beginPath(); c.moveTo(-200, 600 + i * i * 4); c.lineTo(1900, 600 + i * i * 4); stroke(c, 2, 'rgba(0,0,0,0.5)'); }
        ell(c, 700, 690, 420, 60); c.fillStyle = '#18283c'; c.fill(); ell(c, 650, 680, 300, 20); c.fillStyle = 'rgba(255,190,120,0.18)'; c.fill();
        // pomidorek
        const roll = easeOut(seg(t, 0, 3.4));
        const x = lerp(-150, 820, roll), rot = roll * 9;
        const stopSq = Math.max(0, Math.sin(seg(t, 3.4, 3.8) * Math.PI)) * 0.35;
        const eyes = easeOut(seg(t, 3.7, 4.1));
        const grin = easeOut(seg(t, 4.3, 4.9));
        const R = 120;
        // odbicie w kałuży
        if (x > 300 && x < 1100) { c.save(); c.globalAlpha = 0.3; c.scale(1, -0.4); tomato(c, x, -(640 + R) / 0.4 - R * 0.2, R, { rot, eyes, grin }); c.restore(); }
        tomato(c, x, 640 - R * 0.92 + stopSq * 20, R, { rot: t < 3.4 ? rot : rot + (1 - ease(seg(t, 3.4, 4))) * 0, squash: stopSq, eyes, grin });
        // rozbryzg
        const sp = seg(t, 1.2, 2.2);
        if (sp > 0 && sp < 1) for (let i = 0; i < 18; i++) { const a = -Math.PI * (0.1 + hash(i) * 0.8), v = 300 + hash(i + 5) * 400; const px = 560 + Math.cos(a) * v * sp, py = 660 + Math.sin(a) * v * sp + 900 * sp * sp; ell(c, px, py, 8, 12); c.fillStyle = 'rgba(160,190,230,0.7)'; c.fill(); }
        c.restore();
        lampLight(c, 1500, -100, 0.5, 900);
        rain(c, t, 120, 0.1, 0.25, 1400);
        if (t > 4.4) caption(c, 'hehe…', seg(t, 4.4, 4.7) * (1 - seg(t, 6, 6.4)), 300, 44);
      },
    },
    // 4. Zbliżenie: śpiąca głowa i kark, pomidor rozwiera paszczę
    {
      dur: 5.5, cues: [[0.5, 'heart'], [1.5, 'heart'], [2.3, 'heart'], [3.0, 'heart'], [3.5, 'heart'], [3.9, 'heart'], [4.2, 'whoosh']],
      draw(c, t) {
        c.fillStyle = '#0d0b12'; c.fillRect(0, 0, VW, VH);
        c.save(); cam(c, 760 + t * 10, 420, 1 + t * 0.06);
        bricks(c, -200, -200, 2000, 700, 21, [50, 34, 36]);
        c.fillStyle = '#1c1a22'; c.fillRect(-200, 500, 2000, 600);
        person(c, { ...SLEEP, x: 1300, y: 600 + Math.sin(t * 2.6) * 3, s: 2.6, look: 1 });
        // cień pomidora wspina się na szyję
        const up = easeOut(seg(t, 0.8, 3.6));
        const jaw = easeOut(seg(t, 3.6, 4.4));
        const tx = lerp(400, 560, up), ty = lerp(700, 560, up);
        tomato(c, tx, ty, 110, { eyes: 1, grin: jaw > 0 ? 0 : 1, jaw, rot: -0.3 * jaw });
        c.restore();
        lampLight(c, 300, -60, 0.45, 800);
        vignette(c, 0.9);
      },
    },
    // 5. UGRYZIENIE
    {
      dur: 1.3, cues: [[0, 'bite'], [0.15, 'scream']], shake: [0, 1.3, 26],
      draw(c, t) {
        c.fillStyle = '#000'; c.fillRect(0, 0, VW, VH);
        const f = 1 - seg(t, 0, 0.35);
        c.fillStyle = `rgba(200,10,20,${0.9 * f + 0.2})`; c.fillRect(0, 0, VW, VH);
        c.save(); c.font = 'bold 230px Impact, sans-serif'; c.textAlign = 'center'; c.lineWidth = 16; c.strokeStyle = INK;
        const sc = 1 + easeOut(seg(t, 0, 0.3)) * 0.2;
        c.translate(VW / 2, VH / 2 + 80); c.scale(sc, sc); c.rotate(-0.08);
        c.strokeText('CHRUP!', 0, 0); c.fillStyle = '#ffe8c0'; c.fillText('CHRUP!', 0, 0); c.restore();
        // krople
        for (let i = 0; i < 26; i++) { const a = hash(i) * TAU, v = 200 + hash(i + 1) * 700, k = easeOut(seg(t, 0, 0.8)); ell(c, VW / 2 + Math.cos(a) * v * k, VH / 2 + Math.sin(a) * v * k + 300 * k * k, 14, 14); c.fillStyle = '#8a0a12'; c.fill(); }
      },
    },
    // 6. Krzyk w zbliżeniu
    {
      dur: 3.2, shake: [0, 3.2, 12],
      subs: [[0.2, 3.1, 'Menel', 'AAAAAAAAAAA!!!']],
      draw(c, t) {
        c.fillStyle = '#120a10'; c.fillRect(0, 0, VW, VH);
        c.save(); cam(c, 820, 330, 1.05 - t * 0.03, Math.sin(t * 20) * 0.01);
        bricks(c, -200, -400, 2000, 900, 31, [56, 38, 40]);
        person(c, { torso: -14, head: 10, armF: [160, 100], armB: [30, 40], legF: [84, 8], legB: [88, 12], eye: 'wide', mouth: 'scream', x: 700, y: 900, s: 3.2, look: 1 });
        // pomidor wgryziony w kark (z tyłu głowy)
        tomato(c, 380, 300, 120, { eyes: 1, jaw: 0.25, rot: 0.4 });
        for (let i = 0; i < 6; i++) { const k = (t * 1.6 + hash(i)) % 1; ell(c, 450 + hash(i + 2) * 60, 380 + k * 500, 9, 14); c.fillStyle = '#9a0c14'; c.fill(); }
        c.restore();
        c.fillStyle = 'rgba(180,0,10,0.15)'; c.fillRect(0, 0, VW, VH);
        vignette(c, 0.85);
      },
    },
    // 7. Menel wstaje, łapie pomidora i ciska nim o ścianę
    {
      dur: 6.4, slow: [2.15, 2.75, 0.25], cues: [[1.0, 'growl'], [2.1, 'whoosh'], [2.85, 'splat']],
      subs: [[0.3, 2.1, 'Menel', 'Spieprzaj, warzywo!!!']], shake: [2.85, 3.4, 14],
      draw(c, t) {
        c.save(); cam(c, 820, 460, 1.08);
        c.drawImage(alleyBg(), 0, 0);
        dumpster(c, 1110, 660);
        cardboard(c, 640, 680, 250, -0.02);
        // ruch: siedzi i łapie (0-1.2), zamach (1.2-2.1), rzut (2.1-2.4)
        const a1 = ease(seg(t, 0, 0.9));
        const a2 = ease(seg(t, 1.3, 2.1));
        const a3 = easeOut(seg(t, 2.1, 2.35));
        let P = mix(SLEEP, SITGRAB, a1);
        if (a2 > 0) P = mix(P, WINDUP, a2);
        if (a3 > 0) P = mix(P, THROW, a3);
        const holding = t < 2.18;
        const body = person(c, { ...P, x: 900, y: 650, s: 0.9, look: -1, hold: holding ? (cc, x, y) => tomato(cc, x, y - 10, 40, { eyes: 1, jaw: 0.4, rot: t * 3 }) : null });
        cardboard(c, 770, 668, 230, 0.05 + a1 * 0.4);
        bottle(c, 560, 690, -1.5, 0.8);
        // lot pomidora do ściany
        if (!holding) {
          const k = seg(t, 2.18, 2.85);
          const sx = body.armF[2][0], sy = body.armF[2][1];
          if (k < 1) { tomato(c, lerp(sx, 520, k), lerp(sy, 380, k) - Math.sin(k * Math.PI) * 60, 40, { eyes: 1, jaw: 0.5, rot: k * 20 }); for (let i = 1; i < 6; i++) { c.globalAlpha = 0.12; tomato(c, lerp(sx, 520, k - i * 0.04), lerp(sy, 380, k - i * 0.04), 40, { rot: 0 }); } c.globalAlpha = 1; }
          else splatter(c, 520, 380, t - 2.85);
        }
        lampLight(c, 345, 280, 1);
        c.restore();
        rain(c, t, 200, 0.12, 0.25);
        if (t > 2.15 && t < 2.75) { c.fillStyle = 'rgba(255,255,255,0.05)'; c.fillRect(0, 0, VW, VH); }
      },
    },
    // 8. Plama na ścianie, menel trzyma się za kark i znów kładzie
    {
      dur: 7.2, cues: [[3.0, 'gulp']],
      subs: [[0.6, 3.0, 'Menel', 'Cholerne… warzywa… Mówili mi: jedz więcej warzyw…'], [3.6, 6.8, 'Menel', 'Jutro… pójdę do lekarza. Albo… pojutrze.']],
      draw(c, t) {
        c.save(); cam(c, lerp(560, 860, ease(seg(t, 0, 2))), 450, lerp(1.6, 1.1, ease(seg(t, 0, 2))));
        c.drawImage(alleyBg(), 0, 0);
        splatter(c, 520, 380, 2 + t);
        dumpster(c, 1110, 660);
        cardboard(c, 640, 680, 250, -0.02);
        const lie = ease(seg(t, 3.6, 5.2));
        let P = mix(NECK, DEAD, lie);
        const drink = seg(t, 2.6, 3.4);
        person(c, { ...P, x: 900, y: 650, s: 0.9, look: -1, eye: lie > 0.6 ? 'closed' : 'open', mouth: t > 0.6 && t < 3 || (t > 3.6 && t < 6.8) ? 'mumble' : 'closed', t,
          armB: drink > 0 && drink < 1 ? [150, 60] : P.armB, hold: null });
        if (drink > 0 && drink < 1) bottle(c, 1010, 470, 2.4, 0.8); else bottle(c, 560, 690, -1.5, 0.8);
        cardboard(c, 770, 668, 230, 0.4 * (1 - lie) + 0.05);
        lampLight(c, 345, 280, 1);
        c.restore();
        rain(c, t, 200, 0.12, 0.25);
      },
    },
    // 9. Plansza: kilka minut później
    {
      dur: 3, cues: [[0.3, 'tick'], [0.8, 'tick'], [1.3, 'tick'], [1.8, 'tick'], [2.3, 'tick']],
      draw(c, t) { c.fillStyle = '#000'; c.fillRect(0, 0, VW, VH); caption(c, 'Kilka minut później…', seg(t, 0.2, 0.7) * (1 - seg(t, 2.4, 2.9)), VH / 2, 54); },
    },
    // 10. Kark: zielone żyły rozchodzą się od ugryzienia, serce staje
    {
      dur: 6.5, amb: { rain: 0.4, drone: 1 }, cues: [[0.3, 'heart'], [1.2, 'heart'], [2.3, 'heart'], [3.8, 'heart'], [5.0, 'flatline']],
      draw(c, t) {
        const skin = c.createLinearGradient(0, 0, VW, VH);
        const k = seg(t, 0.5, 5);
        skin.addColorStop(0, mixCol('#e2a888', '#94a888', k)); skin.addColorStop(1, mixCol('#b67c64', '#5e7458', k));
        c.fillStyle = skin; c.fillRect(0, 0, VW, VH);
        c.save(); cam(c, 800, 450, 1 + t * 0.03);
        // pory skóry i zarost
        for (let i = 0; i < 300; i++) { c.fillStyle = 'rgba(80,40,30,0.18)'; c.fillRect(hash(i) * VW, hash(i + 1) * VH, 3, 3); }
        // ślady zębów
        for (let i = -4; i <= 4; i++) { ell(c, 800 + i * 44, 400 - Math.abs(i) * 6, 12, 18); c.fillStyle = '#5a0810'; c.fill(); ell(c, 800 + i * 44, 520 + Math.abs(i) * 6, 12, 18); c.fill(); }
        ell(c, 800, 460, 230, 110); c.strokeStyle = 'rgba(120,20,30,0.4)'; c.lineWidth = 18; c.stroke();
        veins(c, 800, 460, seg(t, 0.6, 5.2));
        c.restore();
        vignette(c, 0.8);
        // EKG na dole
        c.save(); c.strokeStyle = 'rgba(120,255,140,0.9)'; c.lineWidth = 4; c.beginPath();
        for (let x = 0; x <= VW; x += 8) { const tt = t - (VW - x) / 900; const beat = tt < 5 ? Math.exp(-Math.pow(((tt % 1.1) - 0.3) * 30, 2)) * (1 - tt / 6) : 0; const y = VH - BAR - 60 - beat * 90; x ? c.lineTo(x, y) : c.moveTo(x, y); }
        c.stroke(); c.restore();
      },
    },
    // 11. Oko otwiera się
    {
      dur: 3.6, cues: [[1.6, 'sting']], shake: [1.6, 2.2, 8],
      draw(c, t) {
        c.fillStyle = '#5e7458'; c.fillRect(0, 0, VW, VH);
        const open = easeOut(seg(t, 1.55, 1.75));
        c.save(); cam(c, 800, 450, 1 + t * 0.04);
        // oczodół
        ell(c, 800, 450, 520, 260); c.fillStyle = '#3e4c3a'; c.fill();
        ell(c, 800, 450, 420, 200 * Math.max(0.03, open)); fillInk(c, '#d8d8a0', 8);
        if (open > 0.1) {
          c.save(); ell(c, 800, 450, 420, 200 * open); c.clip();
          for (let i = 0; i < 14; i++) { c.beginPath(); c.moveTo(400 + hash(i) * 100, 450 + (hash(i + 3) - 0.5) * 300); c.quadraticCurveTo(560, 400 + hash(i + 9) * 100, 650, 450 + (hash(i + 4) - 0.5) * 60); stroke(c, 3, 'rgba(160,20,20,0.7)'); }
          ell(c, 820, 450, 150, 150); fillInk(c, '#c8ff50', 6); ell(c, 820, 450, 60, 140); c.fillStyle = '#1a2200'; c.fill();
          glow(c, 820, 450, 500, 'rgba(200,255,80,0.8)', open);
          c.restore();
        }
        // powieki
        c.beginPath(); c.ellipse(800, 450, 430, 210 * Math.max(0.03, open), 0, Math.PI, TAU); stroke(c, 16);
        c.restore();
        vignette(c, 0.9);
      },
    },
    // 12. Wstaje jak zombie, lampa mruga
    {
      dur: 7, music: null, amb: { drone: 1, rain: 0.6 }, cues: [[0.4, 'groan'], [2.4, 'groan'], [4.6, 'groan'], [6.2, 'roar']], shake: [6.2, 7, 18],
      draw(c, t) {
        // lampa mruga: w ciemności przeskoki pozy
        const flick = (t < 1 || (t > 1.5 && t < 2.8) || (t > 3.4 && t < 4.4) || (t > 5 && t < 6)) && hash(Math.floor(t * 18)) > 0.12;
        const ph = t < 1.5 ? 0 : t < 3.4 ? 1 : t < 5 ? 2 : 3;
        c.save(); cam(c, 860, 450 + ph * -10, 1.05 + ph * 0.12);
        c.drawImage(alleyBg(), 0, 0);
        splatter(c, 520, 380, 10);
        dumpster(c, 1110, 660);
        cardboard(c, 640, 680, 250, -0.02);
        const poses = [DEAD, RISE1, RISE2, STAND];
        const P = mix(poses[ph], poses[Math.min(3, ph + 1)], ph < 3 ? ease(seg(t, [0, 1.5, 3.4, 5][ph], [1.5, 3.4, 5, 7][ph]) * 0.25) : 0);
        const jerk = Math.sin(t * 40) * (ph > 0 ? 2 : 0);
        person(c, { ...P, x: 900 + ph * 40 + jerk, y: 650, s: 0.9 + ph * 0.06, look: -1, st: ZOMBIE, wound: true });
        lampLight(c, 345, 280, flick ? 1 : 0);
        c.restore();
        if (!flick) { c.fillStyle = 'rgba(0,0,0,0.82)'; c.fillRect(0, 0, VW, VH); // tylko oczy
          const ex = 800 + (ph - 1.5) * 70, ey = 330 - ph * 30; glow(c, ex, ey, 60 + ph * 10, 'rgba(210,255,90,1)', 0.9); ell(c, ex, ey, 6 + ph, 4 + ph); c.fillStyle = '#eaff90'; c.fill(); }
        rain(c, t, 200, 0.12, 0.2);
        if (t > 6.2) { const k = easeIn(seg(t, 6.2, 7)); c.fillStyle = `rgba(0,0,0,${k})`; c.fillRect(0, 0, VW, VH); }
      },
    },
    // 13. Mapa: zaraza rozlewa się po mieście
    {
      dur: 7.5, music: 'zaraza', amb: { drone: 0.6, rain: 0 }, cues: [[0.5, 'siren'], [4, 'siren']],
      draw(c, t) {
        c.drawImage(cityMap(), 0, 0);
        const sp = t / 7.5;
        c.save(); c.globalCompositeOperation = 'lighter';
        const G = MAPG;
        for (const cell of G.cells) if (cell.d < sp * 1.25) { const a = clamp((sp * 1.25 - cell.d) * 6); c.fillStyle = `rgba(220,30,30,${0.35 * a})`; c.fillRect(cell.x, cell.y, G.cw - 2, G.ch - 2); }
        c.restore();
        // epicentrum
        const pul = 0.5 + 0.5 * Math.sin(t * 6);
        glow(c, G.sx, G.sy, 80 + pul * 30, 'rgba(255,60,40,1)', 0.9);
        c.fillStyle = '#ffe0c0'; c.font = 'bold 26px sans-serif'; c.fillText('ul. Lipowa', G.sx + 24, G.sy - 18);
        // zegar
        const mins = Math.floor(t / 7.5 * 210);
        const hh = String(1 + Math.floor((47 + mins) / 60)).padStart(2, '0'), mm = String((47 + mins) % 60).padStart(2, '0');
        c.save(); c.font = 'bold 64px monospace'; c.fillStyle = '#ff4a3a'; c.textAlign = 'right'; c.fillText(`${hh}:${mm}`, VW - 60, BAR + 80); c.restore();
        // pasek wiadomości
        c.fillStyle = '#b01018'; c.fillRect(0, VH - BAR - 70, VW, 56);
        c.fillStyle = '#fff'; c.font = 'bold 30px sans-serif'; c.fillText('PILNE', 24, VH - BAR - 32);
        c.save(); c.beginPath(); c.rect(140, VH - BAR - 70, VW - 140, 56); c.clip();
        c.font = '28px sans-serif'; c.fillText('Seria ataków na osiedlu Lipowa • Świadkowie: „On gryzł!” • Policja apeluje: nie wychodźcie z domów • Szpitale przepełnione • Zamknięto monopolowy (!)', VW - t * 260, VH - BAR - 32);
        c.restore();
        c.fillStyle = '#fff'; c.fillRect(VW - 92, BAR + 100, 20, 20); c.fillStyle = 'rgba(255,0,0,' + (Math.sin(t * 8) > 0 ? 1 : 0.2) + ')'; c.beginPath(); c.arc(VW - 82, BAR + 110, 8, 0, TAU); c.fill();
      },
    },
    // 14. Ulica w ogniu: zombie polują na ludzi
    {
      dur: 8, amb: { fire: 1, drone: 0.5 }, cues: [[0.2, 'screams'], [1.5, 'crash'], [3, 'screams'], [5.2, 'groan'], [5.6, 'scream']],
      draw(c, t) {
        c.drawImage(streetBg(), -t * 40, 0);
        // płonący samochód
        carFire(c, 1100 - t * 40, 650, t);
        // policyjne światła
        const pol = Math.floor(t * 6) % 2;
        c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = pol ? 'rgba(255,0,0,0.12)' : 'rgba(0,60,255,0.14)'; c.fillRect(0, 0, VW, VH); c.restore();
        // ludzie uciekają w lewo, zombie gonią
        const sil = '#08060a';
        for (let i = 0; i < 5; i++) { const x = 1700 - ((t * (330 + i * 30) + i * 300) % 2200); walker(c, x, 690 + (i % 2) * 20, 0.42 + (i % 3) * 0.05, t + i, 'run', -1, sil); }
        for (let i = 0; i < 7; i++) { const x = 1900 - ((t * (120 + i * 12) + i * 260) % 2300); walker(c, x, 700 + (i % 3) * 16, 0.44 + (i % 2) * 0.06, t * 0.9 + i * 1.3, 'zombie', -1, '#0a0c08', 'rgba(210,255,90,1)'); }
        // pierwszy plan: zombie dopada uciekającego
        const k = seg(t, 4.6, 5.8);
        walker(c, lerp(1300, 760, easeOut(seg(t, 3.5, 5.6))), 770, 0.95, t, 'run', -1, sil);
        walker(c, lerp(1750, 900, easeOut(seg(t, 3.2, 5.6))) - k * 40, 778, 1.02, t * 0.8, 'zombie', -1, '#06070a', 'rgba(210,255,90,1)');
        if (t > 5.6) { c.fillStyle = `rgba(120,0,10,${0.4 * (1 - seg(t, 5.6, 6.6))})`; c.fillRect(0, 0, VW, VH); }
        // dym
        for (let i = 0; i < 8; i++) { const y = 600 - ((t * 60 + i * 90) % 600); ell(c, 1100 - t * 40 + Math.sin(t + i) * 40, y, 90 + (600 - y) * 0.3, 60 + (600 - y) * 0.2); c.fillStyle = 'rgba(20,16,20,0.25)'; c.fill(); }
        rain(c, t, 80, 0.05, 0.15, 1200);
      },
    },
    // 15. Ławka w parku: Rudy i Asher, w mgle nadchodzą sylwetki
    {
      dur: 9.5, music: null, amb: { fire: 0, drone: 0.8, wind: 1 }, cues: [[3, 'groan'], [6.4, 'groan'], [8.4, 'sting']],
      subs: [[1.0, 3.6, 'Asher', 'Mordo… dobre to piwko. Najlepsze w życiu.'], [4.0, 6.6, 'Asher', 'Ej… czemu ten pan tak dziwnie chodzi?'], [6.9, 8.0, 'Rudy', '…Asher.'], [8.1, 9.4, 'Rudy', 'BIEGNIJ.']],
      draw(c, t) {
        c.drawImage(parkBg(), 0, 0);
        // nadchodzące zombie we mgle
        for (let i = 0; i < 6; i++) {
          const k = seg(t, 0.5 + i * 0.5, 9.5);
          const s = lerp(0.18, 0.5, k) * (0.9 + hash(i) * 0.2), x = 200 + i * 240 + Math.sin(i) * 60, y = lerp(640, 780, k);
          c.save(); c.globalAlpha = 0.35 + k * 0.6; walker(c, x, y, s, t * 0.8 + i, 'zombie', i % 2 ? 1 : -1, '#0a0c10', 'rgba(210,255,90,1)'); c.restore();
        }
        fog(c, t);
        // ławka i bohaterowie od tyłu
        bench(c, t);
        vignette(c, 0.8);
        if (t > 8.1) { c.fillStyle = `rgba(0,0,0,${easeIn(seg(t, 8.9, 9.5))})`; c.fillRect(0, 0, VW, VH); }
      },
    },
    // 16. Tytuł rozdziału 3
    {
      dur: 7.5, music: 'zaraza', amb: { drone: 0.4, wind: 0, rain: 0 }, cues: [[0.4, 'thunder']],
      draw(c, t) {
        c.fillStyle = '#000'; c.fillRect(0, 0, VW, VH);
        const a = seg(t, 0.4, 1.4) * (1 - seg(t, 6.6, 7.4));
        c.save(); c.globalAlpha = a; c.textAlign = 'center';
        c.font = 'bold 44px Georgia, serif'; c.fillStyle = '#c8bfa8'; c.fillText('ROZDZIAŁ 3', VW / 2, 360);
        c.font = 'bold 130px Impact, sans-serif'; c.lineWidth = 10; c.strokeStyle = '#2a0004'; c.strokeText('MARTWA LIPOWA', VW / 2, 500); c.fillStyle = '#b4121c'; c.fillText('MARTWA LIPOWA', VW / 2, 500);
        // kapiąca krew z liter
        for (let i = 0; i < 12; i++) { const x = VW / 2 - 480 + hash(i) * 960, l = easeOut(seg(t, 1 + hash(i + 1), 6)) * (40 + hash(i + 2) * 120); c.fillStyle = '#b4121c'; c.fillRect(x - 4, 505, 8, l); ell(c, x, 505 + l, 8, 10); c.fill(); }
        c.font = 'italic 32px Georgia, serif'; c.fillStyle = '#9a9080'; c.fillText('wkrótce', VW / 2, 640);
        c.restore();
      },
    },
  ];
}

// ---------------------------------------------------------------------------------------------
// dodatkowe elementy ujęć
// ---------------------------------------------------------------------------------------------
function mixCol(a, b, t) {
  const p = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const A = p(a), B = p(b);
  return `rgb(${A.map((v, i) => Math.round(lerp(v, B[i], t))).join(',')})`;
}
/** Plama soku pomidorowego na ścianie, spływająca w dół. */
function splatter(c, x, y, t) {
  const k = easeOut(clamp(t * 6));
  c.save(); c.translate(x, y);
  c.fillStyle = '#a3141c';
  ell(c, 0, 0, 70 * k, 60 * k); c.fill();
  for (let i = 0; i < 18; i++) {
    // smugi zwężające się od środka, zakończone kroplą
    const a = hash(i + 40) * TAU, d = (70 + hash(i + 41) * 120) * k, w = 10 + hash(i + 42) * 14;
    const ca = Math.cos(a), sa = Math.sin(a), nx = -sa, ny = ca;
    c.beginPath(); c.moveTo(nx * w, ny * w); c.quadraticCurveTo(ca * d * 0.5 + nx * w * 0.4, sa * d * 0.5 + ny * w * 0.4, ca * d, sa * d); c.quadraticCurveTo(ca * d * 0.5 - nx * w * 0.4, sa * d * 0.5 - ny * w * 0.4, -nx * w, -ny * w); c.fill();
    ell(c, ca * d, sa * d, w * 0.55, w * 0.55); c.fill();
    if (hash(i + 43) < 0.6) { ell(c, ca * d * 1.25, sa * d * 1.25, w * 0.3, w * 0.3); c.fill(); }
  }
  for (let i = 0; i < 7; i++) { const dx = -50 + hash(i + 60) * 100, l = clamp((t - 0.2) / 4) * (60 + hash(i + 61) * 200); c.fillRect(dx - 5, 10, 10, l); ell(c, dx, 10 + l, 8, 11); c.fill(); }
  // skórka i pestki
  ell(c, 10, -6, 30 * k, 18 * k, 0.4); c.fillStyle = '#c42a1e'; c.fill(); c.strokeStyle = INK; c.lineWidth = 3; c.stroke();
  for (let i = 0; i < 10; i++) { ell(c, -40 + hash(i + 80) * 80, -30 + hash(i + 81) * 60, 4, 6, hash(i)); c.fillStyle = '#f0e0a0'; c.fill(); }
  c.beginPath(); c.moveTo(-6, -40); for (let i = 0; i < 5; i++) { c.lineTo(-6 + Math.cos(i * 1.3) * 24, -40 + Math.sin(i * 1.3) * 12); c.lineTo(-6, -40); } c.fillStyle = '#3e8a2a'; c.fill();
  c.restore();
}
/** Rozgałęzione zielone żyły od rany (p: 0..1). */
const VEINS = (() => {
  const R = rng(77), out = [];
  const grow = (x, y, a, len, w, depth, t0) => {
    const pts = [[x, y]];
    let cx = x, cy = y, ang = a;
    for (let i = 0; i < 10; i++) { ang += (R() - 0.5) * 0.6; cx += Math.cos(ang) * len / 10; cy += Math.sin(ang) * len / 10; pts.push([cx, cy]); }
    out.push({ pts, w, t0, t1: t0 + 0.35 });
    if (depth > 0) for (let k = 0; k < 2; k++) { const j = 3 + Math.floor(R() * 6); grow(pts[j][0], pts[j][1], ang + (R() - 0.5) * 1.6, len * 0.6, w * 0.6, depth - 1, t0 + 0.1 + j * 0.02); }
  };
  for (let i = 0; i < 9; i++) grow(0, 0, (i / 9) * TAU, 360, 16, 3, R() * 0.15);
  return out;
})();
function veins(c, x, y, p) {
  c.save(); c.translate(x, y); c.lineCap = 'round';
  for (const v of VEINS) {
    const k = clamp((p * 1.2 - v.t0) / (v.t1 - v.t0));
    if (k <= 0) continue;
    const n = Math.max(2, Math.floor(v.pts.length * k));
    c.beginPath(); c.moveTo(...v.pts[0]); for (let i = 1; i < n; i++) c.lineTo(...v.pts[i]);
    c.strokeStyle = 'rgba(20,40,10,0.6)'; c.lineWidth = v.w + 6; c.stroke();
    c.strokeStyle = '#4c8a2a'; c.lineWidth = v.w; c.stroke();
    c.strokeStyle = 'rgba(190,255,120,0.5)'; c.lineWidth = v.w * 0.3; c.stroke();
  }
  c.restore();
}
/** Siatka mapy miasta i odległości komórek od epicentrum (z szumem: zaraza idzie nierówno). */
const MAPG = (() => {
  const cw = 40, ch = 34, cells = [];
  const sx = 640, sy = 470;
  for (let y = BAR; y < VH - BAR; y += ch) for (let x = 0; x < VW; x += cw) {
    const d = Math.hypot(x - sx, (y - sy) * 1.3) / 1100 + hash(x * 0.37 + y * 1.91) * 0.18 + (x > 1050 && x < 1110 ? 0.25 : 0);
    cells.push({ x, y, d });
  }
  return { cw, ch, cells, sx, sy };
})();
function cityMap() {
  return cached('map', VW, VH, (c) => {
    c.fillStyle = '#0c1424'; c.fillRect(0, 0, VW, VH);
    const R = rng(5);
    // kwartały
    for (let y = 60; y < VH; y += 120) for (let x = 0; x < VW; x += 150) { c.fillStyle = `rgba(40,60,90,${0.5 + R() * 0.3})`; c.fillRect(x + 12, y + 12, 126 + (R() < 0.2 ? 150 : 0), 96); }
    // rzeka
    c.beginPath(); c.moveTo(1080, 0); c.bezierCurveTo(1020, 300, 1160, 600, 1060, VH); c.lineWidth = 60; c.strokeStyle = '#123a5a'; c.stroke();
    // ulice główne
    c.strokeStyle = '#2a4a6a'; c.lineWidth = 10;
    for (const [x1, y1, x2, y2] of [[0, 470, VW, 430], [640, 0, 600, VH], [0, 250, VW, 300], [300, 0, 380, VH]]) { c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); }
    // park
    ell(c, 420, 640, 130, 70); c.fillStyle = '#16402a'; c.fill();
    c.fillStyle = '#7a9ac0'; c.font = '20px sans-serif'; c.fillText('Park', 400, 645); c.fillText('Wisłoka', 1100, 200);
    for (let x = 0; x < VW; x += 80) { c.fillStyle = 'rgba(255,255,255,0.03)'; c.fillRect(x, 0, 1, VH); }
  });
}
function streetBg() {
  return cached('street', VW * 1.4, VH, (c, w) => {
    const sky = c.createLinearGradient(0, 0, 0, 600); sky.addColorStop(0, '#120608'); sky.addColorStop(1, '#5a1a10');
    c.fillStyle = sky; c.fillRect(0, 0, w, VH);
    const R = rng(19);
    let x = 0;
    while (x < w) { const bw = 160 + R() * 200, bh = 300 + R() * 250; c.fillStyle = '#1a0e10'; c.fillRect(x, 640 - bh, bw, bh); for (let wy = 640 - bh + 30; wy < 600; wy += 50) for (let wx = x + 20; wx < x + bw - 30; wx += 46) { c.fillStyle = R() < 0.25 ? 'rgba(255,140,60,0.7)' : 'rgba(0,0,0,0.5)'; c.fillRect(wx, wy, 24, 30); } x += bw + 10; }
    c.fillStyle = '#241c20'; c.fillRect(0, 640, w, 60);
    c.fillStyle = '#141014'; c.fillRect(0, 700, w, VH - 700);
    for (let i = 0; i < w; i += 160) { c.fillStyle = '#5a5040'; c.fillRect(i, 790, 80, 8); }
    // przewrócony kosz, latarnie
    for (let i = 200; i < w; i += 520) { c.fillStyle = '#0a0808'; c.fillRect(i, 380, 10, 270); c.fillRect(i - 30, 380, 50, 10); }
  });
}
function carFire(c, x, y, t) {
  c.save(); c.translate(x, y);
  c.beginPath(); c.moveTo(-170, 0); c.lineTo(-160, -60); c.lineTo(-90, -70); c.lineTo(-50, -120); c.lineTo(70, -120); c.lineTo(120, -70); c.lineTo(180, -60); c.lineTo(185, 0); c.closePath(); fillInk(c, '#1a1414', 6);
  ell(c, -100, 0, 34, 34); fillInk(c, '#080808', 5); ell(c, 110, 0, 34, 34); fillInk(c, '#080808', 5);
  for (let i = 0; i < 18; i++) {
    const ph = (t * 1.8 + hash(i)) % 1, fx = -140 + hash(i + 3) * 300 + Math.sin(t * 5 + i) * 10, fy = -60 - ph * 220;
    const r = (1 - ph) * (40 + hash(i + 5) * 30);
    ell(c, fx, fy, r * 0.7, r); c.fillStyle = `rgba(255,${120 + (1 - ph) * 100 | 0},40,${0.7 * (1 - ph)})`; c.fill();
  }
  c.restore();
  glow(c, x, y - 120, 520, 'rgba(255,120,40,0.7)', 0.8 + Math.sin(t * 13) * 0.1);
}
function parkBg() {
  return cached('park', VW, VH, (c) => {
    const sky = c.createLinearGradient(0, 0, 0, 640); sky.addColorStop(0, '#060812'); sky.addColorStop(1, '#2a3248');
    c.fillStyle = sky; c.fillRect(0, 0, VW, VH);
    const R = rng(23);
    for (let i = 0; i < 9; i++) { const x = R() * VW, h = 260 + R() * 160; c.fillStyle = '#0e121c'; c.fillRect(x - 10, 640 - h * 0.4, 20, h * 0.4); ell(c, x, 640 - h * 0.55, 90 + R() * 50, h * 0.3); c.fill(); }
    // latarnia parkowa
    c.fillStyle = '#0a0a10'; c.fillRect(1290, 300, 12, 360); ell(c, 1296, 296, 26, 16); c.fill();
    glow(c, 1296, 300, 300, 'rgba(255,220,150,0.6)');
    c.fillStyle = '#121a14'; c.fillRect(0, 640, VW, VH - 640);
    for (let i = 0; i < 200; i++) { c.fillStyle = `rgba(30,50,30,${0.4 + R() * 0.4})`; c.fillRect(R() * VW, 640 + R() * 260, 3, 12 + R() * 10); }
  });
}
function fog(c, t) {
  c.save();
  for (let i = 0; i < 7; i++) { const x = ((i * 300 + t * (20 + i * 6)) % (VW + 600)) - 300; ell(c, x, 620 + (i % 3) * 30, 420, 70); c.fillStyle = 'rgba(150,160,180,0.09)'; c.fill(); }
  c.restore();
}
/** Postać siedząca tyłem do kamery: barki, łopatki, ramiona opuszczone do puszki, szyja, potylica, uszy. */
function seatedBack(c, x, y, o) {
  const s = o.s || 1, turn = o.turn || 0;
  c.save(); c.translate(x, y);
  // ramiona (od barków do łokci opartych na udach)
  for (const side of [-1, 1]) {
    capsule(c, [side * 92 * s, -170 * s], [side * 108 * s, -70 * s], 26 * s, 22 * s, o.jacket);
    capsule(c, [side * 108 * s, -70 * s], [side * 60 * s, -30 * s], 22 * s, 18 * s, o.jacket);
  }
  // plecy: trapez barki → talia
  c.beginPath();
  c.moveTo(-70 * s, 0); c.quadraticCurveTo(-82 * s, -90 * s, -100 * s, -160 * s); c.quadraticCurveTo(-96 * s, -196 * s, -46 * s, -206 * s);
  c.lineTo(46 * s, -206 * s); c.quadraticCurveTo(96 * s, -196 * s, 100 * s, -160 * s); c.quadraticCurveTo(82 * s, -90 * s, 70 * s, 0); c.closePath();
  fillInk(c, o.jacket, 6);
  // szew i łopatki
  c.beginPath(); c.moveTo(0, -200 * s); c.lineTo(0, -10 * s); stroke(c, 3, 'rgba(0,0,0,0.35)');
  for (const side of [-1, 1]) { c.beginPath(); c.arc(side * 44 * s, -140 * s, 34 * s, side > 0 ? Math.PI * 0.6 : -Math.PI * 0.6, side > 0 ? Math.PI * 1.1 : -Math.PI * 0.1, side < 0); stroke(c, 2.5, 'rgba(0,0,0,0.25)'); }
  // kołnierz i szyja
  capsule(c, [0, -200 * s], [turn * 8 * s, -236 * s], 24 * s, 22 * s, o.skin);
  c.beginPath(); c.moveTo(-48 * s, -204 * s); c.quadraticCurveTo(0, -228 * s, 48 * s, -204 * s); c.quadraticCurveTo(0, -196 * s, -48 * s, -204 * s); fillInk(c, o.collar || o.jacket, 4);
  // głowa z tyłu: włosy, uszy (przy odwróceniu widać policzek)
  const hx = turn * 10 * s, hy = -290 * s;
  for (const side of [-1, 1]) { ell(c, hx + side * 50 * s, hy + 6 * s, 10 * s, 16 * s); fillInk(c, o.skin, 3.5); }
  if (turn) { ell(c, hx + turn * 34 * s, hy + 18 * s, 18 * s, 22 * s); fillInk(c, o.skin, 3); }
  ell(c, hx, hy, 50 * s, 56 * s); fillInk(c, o.hair, 6);
  for (let i = -3; i <= 3; i++) { c.beginPath(); c.moveTo(hx + i * 12 * s, hy + 10 * s); c.quadraticCurveTo(hx + i * 14 * s, hy + 36 * s, hx + i * 10 * s, hy + 52 * s); stroke(c, 2.5, 'rgba(0,0,0,0.3)'); }
  o.hat(c, hx, hy, s);
  c.restore();
}
/** Ławka od tyłu: Rudy (kaszkiet, czarna marynarka) i Asher (zielona czapka z pomponem, granatowa kurtka) z puszkami piwa. */
function bench(c, t) {
  const turn = easeOut(seg(t, 4.2, 4.8)), r2 = easeOut(seg(t, 6.9, 7.3));
  c.save(); c.translate(820, 780);
  // nogi i siedzisko ławki
  for (const x of [-380, 380]) { c.fillStyle = '#1a120c'; c.fillRect(x - 10, -40, 20, 60); }
  c.fillStyle = '#3a2618'; c.fillRect(-440, -46, 880, 24); c.strokeStyle = INK; c.lineWidth = 6; c.strokeRect(-440, -46, 880, 24);
  seatedBack(c, -170, -40, { s: 0.9, turn: -turn, jacket: '#2c3c78', collar: '#1c285a', skin: '#efbf9c', hair: '#7a5a36',
    hat: (cc, x, y, s) => { cc.beginPath(); cc.moveTo(x - 54 * s, y - 4 * s); cc.quadraticCurveTo(x - 54 * s, y - 78 * s, x, y - 80 * s); cc.quadraticCurveTo(x + 54 * s, y - 78 * s, x + 54 * s, y - 4 * s); cc.closePath(); fillInk(cc, '#2f6a5a', 6); cc.fillStyle = '#1e4a3e'; cc.fillRect(x - 54 * s, y - 14 * s, 108 * s, 14 * s); for (let i = -4; i <= 4; i++) { cc.beginPath(); cc.moveTo(x + i * 11 * s, y - 70 * s); cc.lineTo(x + i * 12 * s, y - 16 * s); stroke(cc, 2, 'rgba(0,0,0,0.25)'); } ell(cc, x, y - 86 * s, 18 * s, 16 * s); fillInk(cc, '#e8c34a', 5); } });
  seatedBack(c, 170, -40, { s: 0.92, turn: r2, jacket: '#1e1a1a', collar: '#121010', skin: '#e9b48e', hair: '#6a4428',
    hat: (cc, x, y, s) => { cc.beginPath(); cc.moveTo(x - 60 * s, y - 2 * s); cc.quadraticCurveTo(x - 64 * s, y - 70 * s, x, y - 72 * s); cc.quadraticCurveTo(x + 66 * s, y - 70 * s, x + 62 * s, y - 2 * s); cc.quadraticCurveTo(x, y + 8 * s, x - 60 * s, y - 2 * s); fillInk(cc, '#2a2422', 6); for (const a of [-0.5, 0, 0.5]) { cc.beginPath(); cc.moveTo(x + a * 70 * s, y - 4 * s); cc.lineTo(x + a * 20 * s, y - 66 * s); stroke(cc, 2.5, 'rgba(0,0,0,0.4)'); } ell(cc, x, y - 68 * s, 8 * s, 6 * s); fillInk(cc, '#2a2422', 3); } });
  // puszki w dłoniach
  for (const x of [-120, 222]) { c.fillStyle = '#c8a028'; c.fillRect(x, -98, 30, 50); c.strokeStyle = INK; c.lineWidth = 4; c.strokeRect(x, -98, 30, 50); c.fillStyle = '#e8e0c0'; c.fillRect(x + 4, -84, 22, 10); }
  // oparcie (deski z przerwą: widać plecy nad nimi)
  for (const y of [-150, -112]) { c.fillStyle = '#2a1c14'; c.fillRect(-440, y, 880, 22); c.strokeStyle = INK; c.lineWidth = 5; c.strokeRect(-440, y, 880, 22); }
  c.restore();
}

// ---------------------------------------------------------------------------------------------
// odtwarzacz
// ---------------------------------------------------------------------------------------------
export class Film {
  constructor(g, list = shots()) {
    this.g = g; this.list = list; this.i = -1; this.t = 0; this.done = false; this.hold = 0; this.total = 0;
    this.next();
  }
  next() {
    this.i++;
    if (this.i >= this.list.length) { this.finish(); return; }
    const S = this.list[this.i];
    this.t = 0; this.fired = 0;
    const snd = this.g.sound;
    if ('music' in S) snd.music(S.music);
    if (S.amb) for (const [k, v] of Object.entries(S.amb)) snd.amb(k, v);
  }
  finish() {
    if (this.done) return;
    this.done = true;
    this.g.sound.amb(null);
    if (this.onEnd) this.onEnd();
  }
  update(dt, inp) {
    if (this.done) return;
    // przytrzymanie A pomija scenkę
    if (inp.isDown('ok') || inp.isDown('cancel')) { this.hold += dt; if (this.hold > 1.4) { this.finish(); return; } } else this.hold = Math.max(0, this.hold - dt * 2);
    const S = this.list[this.i];
    const sl = S.slow && this.t >= S.slow[0] && this.t < S.slow[1] ? S.slow[2] : 1;
    this.t += dt * sl; this.total += dt;
    const cues = (S.cues || []);
    while (this.fired < cues.length && cues[this.fired][0] <= this.t) { this.g.sound.sfx(cues[this.fired][1]); this.fired++; }
    if (this.t >= S.dur) this.next();
  }
  draw(G, W, H) {
    G.fillStyle = '#000'; G.fillRect(0, 0, W, H);
    if (this.done) return;
    const S = this.list[this.i];
    const k = Math.min(W / VW, H / VH);
    G.save();
    G.translate((W - VW * k) / 2, (H - VH * k) / 2); G.scale(k, k);
    G.beginPath(); G.rect(0, 0, VW, VH); G.clip();
    G.imageSmoothingEnabled = true;
    if (S.shake && this.t >= S.shake[0] && this.t < S.shake[1]) { const p = S.shake[2] * (1 - (this.t - S.shake[0]) / (S.shake[1] - S.shake[0])); G.translate((Math.random() - 0.5) * p * 2, (Math.random() - 0.5) * p * 2); }
    G.save(); S.draw(G, this.t); G.restore();
    grain(G, this.total);
    // przejścia: krótkie zaciemnienie na początku i końcu ujęcia
    const fin = 1 - seg(this.t, 0, 0.25), fout = seg(this.t, S.dur - 0.25, S.dur);
    const fa = Math.max(this.i === 0 ? 1 - seg(this.t, 0, 1.2) : fin * 0.8, fout * 0.8);
    if (fa > 0) { G.fillStyle = `rgba(0,0,0,${fa})`; G.fillRect(-50, -50, VW + 100, VH + 100); }
    // pasy kinowe
    G.fillStyle = '#000'; G.fillRect(-50, -50, VW + 100, BAR + 50); G.fillRect(-50, VH - BAR, VW + 100, BAR + 50);
    // napisy
    for (const [a, b, who, text] of S.subs || []) {
      if (this.t < a || this.t > b) continue;
      const al = seg(this.t, a, a + 0.15) * (1 - seg(this.t, b - 0.15, b));
      G.save(); G.globalAlpha = al; G.textAlign = 'center';
      G.font = '600 38px sans-serif';
      const line = `${who}: ${text}`;
      G.lineWidth = 8; G.strokeStyle = '#000'; G.strokeText(line, VW / 2, VH - BAR + 62);
      G.fillStyle = who === 'Menel' ? '#e8d8b0' : who === 'Rudy' ? '#ffcf8a' : who === 'Asher' ? '#a8e0c8' : '#fff'; G.fillText(line, VW / 2, VH - BAR + 62);
      G.restore();
    }
    if (this.hold > 0.05) { G.save(); G.globalAlpha = clamp(this.hold * 2); G.fillStyle = '#ccc'; G.font = '24px sans-serif'; G.textAlign = 'right'; G.fillText('Przytrzymaj A, aby pominąć', VW - 30, 60); G.fillRect(VW - 330, 74, 300 * clamp(this.hold / 1.4), 4); G.restore(); }
    G.restore();
  }
}

/** Odtwarza filmową scenkę końca rozdziału 2. */
export function playOutbreak(g) { return g.playFilm(new Film(g)); }

export { VW, VH, BAR, INK, TAU, D, clamp, lerp, ease, easeOut, easeIn, seg, rng, hash, stroke, fillInk, ell, limb, glow, capsule, person, gait, LIMB, cached, rain, grain, vignette, cam, caption, typed, mix, mixCol, fog };
