// Filmowa scenka końca rozdziału 3: Ryuki ugryziony przy furtce, horda go przygniata, reszta ucieka.
// Szerokie ujęcia: postacie wektorowe na szkielecie z film2.js, wygląd przepisany z gry (kolory strojów z arkuszy
// i portretów, fryzury, okulary, czapki). Zbliżenia: oryginalne portrety HD (Blazer i Rudy: obrazy wycięte z tła
// narzędziem tools/face_cut.py; Ryuki i Asher: wektorowe portrety z gry renderowane w wysokiej rozdzielczości).
import {
  VW, VH, INK, TAU, clamp, lerp, ease, easeOut, easeIn, seg, rng, hash, stroke, fillInk, ell, glow, capsule, person, gait,
  LIMB, cached, rain, vignette, cam, caption, mix, Film,
} from './film2.js';
import { renderPortrait } from '../art/portraits.js';

// ---------------------------------------------------------------------------------------------
// wygląd bohaterów (kolory z arkuszy postaci i portretów)
// ---------------------------------------------------------------------------------------------
const RY = { hair: '#4d3528', hairD: '#33231a', hairL: '#7a5a46', grey: '#b8b0a6', skin: '#efc39c', skinD: '#cf9872', polo: '#8e2e3a', poloD: '#681f29', poloL: '#b04654', frame: '#25252b', khaki: '#cdb98e', shoe: '#4a3020' };
const BZ = { hair: '#efcd5e', hairD: '#c3922f', hairDD: '#9a6f22', hairL: '#fff3b0', skin: '#f6cba4', skinD: '#df9f7a', shirt: '#f4f2ea', stain: '#cf7d2c', pants: '#4a4a52', shoe: '#33333a' };
const RD = { hair: '#5a3622', beard: '#3a2418', skin: '#eab48c', skinD: '#c98e68', cap: '#2a2422', capL: '#3e3632', jacket: '#1e1a1a', tee: '#0e0c0c', pants: '#cfc4ae', shoe: '#2a2220', wire: '#b0a080' };
const AS = { hat: '#2f6a5a', hatD: '#1e4a3e', hatL: '#4a8a76', hatS: '#e8c34a', hair: '#7a5a36', hairD: '#553c22', skin: '#efbf9c', skinD: '#d39672', nose: '#e0675a', beard: '#6a4c2c', beardD: '#4a3420', track: '#2c3c78', trackD: '#1c285a', stripe: '#f2f2ea', flannel: '#b8402e', flannelD: '#7a2a1e', shoe: '#f0f0e8' };

// ---------------------------------------------------------------------------------------------
// twarz z profilu (wspólna podstawa); układ lokalny: przód = +x, góra = -y
// ---------------------------------------------------------------------------------------------
function eyeP(c, r, P, x = r * 0.5, y = -r * 0.12) {
  const e = P.eye || 'open';
  if (e === 'closed') { c.beginPath(); c.arc(x, y - r * 0.04, r * 0.15, 0.15 * Math.PI, 0.85 * Math.PI); stroke(c, 3.5); return; }
  if (e === 'pain') { c.beginPath(); c.moveTo(x - r * 0.16, y - r * 0.1); c.lineTo(x + r * 0.08, y); c.lineTo(x - r * 0.16, y + r * 0.08); stroke(c, 4); return; }
  if (e === 'zombie') {
    ell(c, x, y, r * 0.19, r * 0.16); fillInk(c, '#1a1a10', 3);
    ell(c, x + r * 0.03, y, r * 0.12, r * 0.1); c.fillStyle = '#e8ff7a'; c.fill();
    glow(c, x, y, r * 0.8, 'rgba(210,255,90,0.9)', 0.75);
    return;
  }
  const w = e === 'wide' ? 0.2 : e === 'half' ? 0.15 : 0.15;
  ell(c, x, y, r * w, r * w * (e === 'half' ? 0.55 : 1.05)); fillInk(c, '#f4f0e4', 3);
  ell(c, x + r * 0.05, y + (e === 'half' ? r * 0.02 : 0), r * (e === 'wide' ? 0.055 : 0.075), r * (e === 'wide' ? 0.055 : 0.075)); c.fillStyle = INK; c.fill();
  if (e === 'half') { c.beginPath(); c.moveTo(x - r * 0.17, y - r * 0.05); c.lineTo(x + r * 0.16, y - r * 0.07); stroke(c, 4); }
}
function mouthP(c, r, P, x = r * 0.68, y = r * 0.48) {
  const m = P.mouth || 'closed';
  if (m === 'scream') { ell(c, x, y + r * 0.04, r * 0.2, r * 0.3); fillInk(c, '#3a0c10', 3.5); c.beginPath(); c.moveTo(x - r * 0.14, y - r * 0.18); c.lineTo(x + r * 0.14, y - r * 0.18); stroke(c, 4, '#f0ead8'); ell(c, x, y + r * 0.2, r * 0.1, r * 0.06); c.fillStyle = '#c0505a'; c.fill(); }
  else if (m === 'grit') { c.beginPath(); c.rect(x - r * 0.18, y - r * 0.07, r * 0.3, r * 0.14); fillInk(c, '#f0ead8', 3); c.beginPath(); c.moveTo(x - r * 0.18, y); c.lineTo(x + r * 0.12, y); stroke(c, 1.5, 'rgba(0,0,0,0.5)'); }
  else if (m === 'open') { ell(c, x, y, r * 0.12, r * 0.12); fillInk(c, '#3a0c10', 3); }
  else if (m === 'mumble') { ell(c, x, y, r * 0.11, r * 0.04 + Math.abs(Math.sin((P.t || 0) * 9)) * r * 0.07); fillInk(c, '#3a0c10', 3); }
  else if (m === 'snarl') { c.beginPath(); c.moveTo(x - r * 0.25, y - r * 0.08); c.lineTo(x + r * 0.22, y - r * 0.14); c.lineTo(x + r * 0.18, y + r * 0.14); c.lineTo(x - r * 0.22, y + r * 0.14); c.closePath(); fillInk(c, '#2a0a0a', 3.5); for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(x - r * 0.2 + i * r * 0.1, y - r * 0.09); c.lineTo(x - r * 0.16 + i * r * 0.1, y + r * 0.01); c.lineTo(x - r * 0.12 + i * r * 0.1, y - r * 0.1); fillInk(c, '#d8d0a8', 1.5); } }
  else { c.beginPath(); c.moveTo(x - r * 0.15, y); c.lineTo(x + r * 0.12, y - r * 0.02); stroke(c, 3.5); }
}
/** Czaszka, szczęka, ucho i nos z profilu. o: { jaw (szerokość żuchwy), nose: kolor, noseBig } */
function skull(c, r, st, o = {}) {
  const jaw = o.jaw ?? 1;
  ell(c, 0, 0, r, r * 1.02); fillInk(c, st.skin, 5);
  // żuchwa i broda
  c.beginPath(); c.moveTo(-r * 0.3, r * 0.5); c.quadraticCurveTo(r * 0.1, r * (0.95 + 0.1 * jaw), r * 0.72, r * (0.82 + 0.06 * jaw)); c.quadraticCurveTo(r * 0.92, r * 0.72, r * 0.9, r * 0.45); c.lineTo(r * 0.5, r * 0.2); c.closePath(); fillInk(c, st.skin, 5);
  ell(c, r * 0.2, r * 0.3, r * 0.62, r * 0.42); c.fillStyle = st.skin; c.fill(); // łączenie bez szwu
  // ucho
  ell(c, -r * 0.12, r * 0.06, r * 0.17, r * 0.24); fillInk(c, st.skin, 3.5);
  c.beginPath(); c.arc(-r * 0.1, r * 0.06, r * 0.08, -1.2, 1.4); stroke(c, 2, 'rgba(120,60,40,0.6)');
  // nos
  const nb = o.noseBig ? 1.35 : 1;
  c.beginPath(); c.moveTo(r * 0.84, -r * 0.22); c.quadraticCurveTo(r * (0.98 + 0.2 * nb), r * 0.02, r * (1.0 + 0.16 * nb), r * 0.16); c.quadraticCurveTo(r * 0.96, r * 0.26, r * 0.84, r * 0.22); fillInk(c, o.nose || st.skin, 4);
  // cień policzka
  ell(c, r * 0.3, r * 0.3, r * 0.22, r * 0.14); c.fillStyle = 'rgba(160,80,60,0.18)'; c.fill();
}
function headWrap(fn) {
  return (c, x, y, r, ang, L, P, st) => { c.save(); c.translate(x, y); c.scale(L, 1); c.rotate(ang); fn(c, r, P, st); c.restore(); };
}

/** Ryuki: krótkie, zaczesane na bok ciemnobrązowe włosy z siwymi skroniami, prostokątne okulary, gęsty wąs. */
const ryukiHead = headWrap((c, r, P, st) => {
  skull(c, r, st, { jaw: 1.2 });
  eyeP(c, r, P);
  c.beginPath(); c.moveTo(r * 0.3, -r * (P.eye === 'wide' ? 0.42 : 0.33)); c.lineTo(r * 0.72, -r * 0.3); stroke(c, 6, RY.hairD);
  mouthP(c, r, P, r * 0.66, r * 0.52);
  // wąs
  c.beginPath(); c.moveTo(r * 0.45, r * 0.34); c.quadraticCurveTo(r * 0.7, r * 0.22, r * 0.95, r * 0.3); c.quadraticCurveTo(r * 0.92, r * 0.44, r * 0.78, r * 0.42); c.quadraticCurveTo(r * 0.6, r * 0.46, r * 0.45, r * 0.34); fillInk(c, RY.hair, 3);
  // włosy: czapka włosów, przedziałek, siwe skronie
  c.beginPath(); c.moveTo(-r * 1.02, r * 0.25); c.quadraticCurveTo(-r * 1.12, -r * 0.9, -r * 0.1, -r * 1.1); c.quadraticCurveTo(r * 0.7, -r * 1.12, r * 0.92, -r * 0.55); c.quadraticCurveTo(r * 0.5, -r * 0.72, r * 0.12, -r * 0.62); c.quadraticCurveTo(-r * 0.35, -r * 0.5, -r * 0.42, -r * 0.1); c.quadraticCurveTo(-r * 0.6, r * 0.1, -r * 0.7, r * 0.3); c.closePath(); fillInk(c, RY.hair, 4.5);
  for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(-r * 0.7 + i * r * 0.3, -r * 0.95 + i * r * 0.05); c.quadraticCurveTo(-r * 0.3 + i * r * 0.3, -r * 0.88, r * 0.1 + i * r * 0.18, -r * 0.7); stroke(c, 2, RY.hairD); }
  c.beginPath(); c.moveTo(-r * 0.5, -r * 0.98); c.quadraticCurveTo(r * 0.1, -r * 1.1, r * 0.6, -r * 0.85); stroke(c, 3, RY.hairL);
  c.beginPath(); c.moveTo(-r * 0.4, -r * 0.2); c.quadraticCurveTo(-r * 0.52, r * 0.05, -r * 0.62, r * 0.25); stroke(c, 5, RY.grey);
  // okulary: prostokątna soczewka i zausznik
  c.save(); c.translate(r * 0.55, -r * 0.13); if (P.glassesAskew) c.rotate(0.35);
  c.beginPath(); c.roundRect(-r * 0.26, -r * 0.17, r * 0.44, r * 0.3, r * 0.06); c.fillStyle = 'rgba(225,242,255,0.22)'; c.fill(); stroke(c, 3, RY.frame);
  c.beginPath(); c.moveTo(-r * 0.2, -r * 0.1); c.lineTo(-r * 0.08, -r * 0.1); stroke(c, 2, 'rgba(255,255,255,0.75)');
  if (P.cracked) { c.beginPath(); c.moveTo(-r * 0.05, -r * 0.17); c.lineTo(r * 0.02, -r * 0.02); c.lineTo(-r * 0.12, r * 0.05); c.moveTo(r * 0.02, -r * 0.02); c.lineTo(r * 0.16, r * 0.08); stroke(c, 1.6, '#ffffff'); }
  c.beginPath(); c.moveTo(-r * 0.26, -r * 0.08); c.lineTo(-r * 0.66, -r * 0.02); stroke(c, 2.5, RY.frame);
  c.restore();
  if (P.blood) { c.save(); ell(c, 0, 0, r, r * 1.02); c.clip(); for (let i = 0; i < 4; i++) { ell(c, -r * 0.6 + hash(i) * r * 0.5, r * (0.2 + hash(i + 3) * 0.6), r * 0.18, r * 0.1, 0.4); c.fillStyle = 'rgba(140,10,18,0.8)'; c.fill(); } c.restore(); }
});

/** Blazer: długie, zmierzwione blond włosy do ramion, zarost, pucołowata twarz. */
const blazerHead = headWrap((c, r, P, st) => {
  // włosy z tyłu: opadająca grzywa z postrzępionymi końcami
  c.beginPath();
  c.moveTo(r * 0.5, -r * 0.95);
  c.quadraticCurveTo(-r * 0.4, -r * 1.45, -r * 1.2, -r * 0.4);
  c.lineTo(-r * 1.35, r * 0.4); c.lineTo(-r * 1.2, r * 0.55); c.lineTo(-r * 1.3, r * 1.05); c.lineTo(-r * 1.05, r * 0.95); c.lineTo(-r * 1.1, r * 1.45); c.lineTo(-r * 0.8, r * 1.15); c.lineTo(-r * 0.7, r * 1.55); c.lineTo(-r * 0.5, r * 1.1); c.lineTo(-r * 0.3, r * 1.35); c.lineTo(-r * 0.25, r * 0.6);
  c.closePath(); fillInk(c, BZ.hairD, 4.5);
  for (let i = 0; i < 7; i++) { c.beginPath(); c.moveTo(-r * 0.4 - i * r * 0.1, -r * 0.8 + i * r * 0.1); c.quadraticCurveTo(-r * 1.1 + i * r * 0.05, r * 0.2, -r * 0.9 + i * r * 0.08, r * 1.2); stroke(c, 2.5, BZ.hairDD); }
  skull(c, r, st, { jaw: 1.6 });
  // podbródek (drugi)
  c.beginPath(); c.moveTo(r * 0.0, r * 0.9); c.quadraticCurveTo(r * 0.45, r * 1.12, r * 0.75, r * 0.86); stroke(c, 3, 'rgba(160,90,60,0.6)');
  // zarost
  { const R = rng(5); c.fillStyle = 'rgba(170,120,70,0.75)'; for (let i = 0; i < 60; i++) { const a = R() * 1.6 - 0.2, d = r * (0.6 + R() * 0.35); c.fillRect(Math.cos(a) * d * 0.9 + r * 0.05, Math.sin(a) * d * 0.9 + r * 0.25, 2.2, 2.2); } }
  eyeP(c, r, P);
  c.beginPath(); c.moveTo(r * 0.32, -r * (P.eye === 'wide' ? 0.42 : 0.32)); c.lineTo(r * 0.7, -r * 0.3); stroke(c, 5, BZ.hairDD);
  mouthP(c, r, P);
  // wierzch: rozczochrane kosmyki i grzywka opadająca na czoło
  c.beginPath();
  c.moveTo(-r * 0.95, -r * 0.2); c.quadraticCurveTo(-r * 0.9, -r * 1.2, r * 0.1, -r * 1.12);
  c.lineTo(r * 0.05, -r * 1.5); c.lineTo(r * 0.3, -r * 1.12); c.lineTo(r * 0.55, -r * 1.35); c.lineTo(r * 0.62, -r * 1.0);
  c.quadraticCurveTo(r * 1.05, -r * 0.85, r * 0.95, -r * 0.35); c.lineTo(r * 0.78, -r * 0.55); c.lineTo(r * 0.72, -r * 0.12); c.lineTo(r * 0.55, -r * 0.5); c.lineTo(r * 0.38, -r * 0.2); c.lineTo(r * 0.25, -r * 0.6);
  c.quadraticCurveTo(-r * 0.2, -r * 0.7, -r * 0.45, -r * 0.1); c.lineTo(-r * 0.7, r * 0.45); c.closePath();
  fillInk(c, BZ.hair, 4.5);
  for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(-r * 0.6 + i * r * 0.25, -r * 1.0); c.quadraticCurveTo(-r * 0.4 + i * r * 0.27, -r * 0.7, -r * 0.5 + i * r * 0.26, -r * 0.35); stroke(c, 2, BZ.hairDD); }
  c.beginPath(); c.moveTo(-r * 0.5, -r * 0.95); c.quadraticCurveTo(0, -r * 1.12, r * 0.5, -r * 0.95); stroke(c, 3, BZ.hairL);
  if (P.tear) { c.beginPath(); c.moveTo(r * 0.52, -r * 0.02); c.quadraticCurveTo(r * 0.55, r * 0.3, r * 0.48, r * 0.5 * P.tear); stroke(c, 4, 'rgba(160,210,255,0.85)'); }
});

/** Rudy: ciemny kaszkiet z daszkiem, okrągłe druciane okulary, krótka ciemna broda. */
const rudyHead = headWrap((c, r, P, st) => {
  // krótkie brązowe włosy na karku spod kaszkietu
  c.beginPath(); c.moveTo(-r * 0.6, -r * 0.4); c.lineTo(-r * 1.08, -r * 0.2); c.lineTo(-r * 1.0, r * 0.3); c.lineTo(-r * 0.78, r * 0.2); c.lineTo(-r * 0.7, r * 0.45); c.lineTo(-r * 0.4, r * 0.1); c.closePath(); fillInk(c, RD.hair, 4);
  skull(c, r, st, { jaw: 1.25 });
  // broda wzdłuż żuchwy i wąs
  c.beginPath(); c.moveTo(-r * 0.05, r * 0.2); c.quadraticCurveTo(-r * 0.1, r * 0.75, r * 0.15, r * 0.98); c.quadraticCurveTo(r * 0.55, r * 1.1, r * 0.85, r * 0.85); c.lineTo(r * 0.9, r * 0.6); c.quadraticCurveTo(r * 0.6, r * 0.75, r * 0.35, r * 0.6); c.quadraticCurveTo(r * 0.15, r * 0.45, r * 0.12, r * 0.2); c.closePath(); fillInk(c, RD.beard, 3.5);
  c.beginPath(); c.moveTo(r * 0.5, r * 0.36); c.quadraticCurveTo(r * 0.72, r * 0.26, r * 0.92, r * 0.34); c.quadraticCurveTo(r * 0.75, r * 0.42, r * 0.5, r * 0.36); fillInk(c, RD.beard, 2.5);
  eyeP(c, r, P);
  c.beginPath(); c.moveTo(r * 0.3, -r * (P.eye === 'wide' ? 0.42 : 0.32)); c.lineTo(r * 0.7, -r * 0.3); stroke(c, 5, RD.beard);
  mouthP(c, r, P, r * 0.7, r * 0.52);
  // okrągłe druciane okulary
  ell(c, r * 0.52, -r * 0.12, r * 0.22, r * 0.22); c.fillStyle = 'rgba(220,235,245,0.25)'; c.fill(); stroke(c, 3, RD.wire);
  c.beginPath(); c.moveTo(r * 0.3, -r * 0.14); c.lineTo(-r * 0.1, -r * 0.08); stroke(c, 2.5, RD.wire);
  // kaszkiet: puszysta główka z klinami, guzik, daszek do przodu
  c.beginPath(); c.moveTo(-r * 1.08, -r * 0.15); c.quadraticCurveTo(-r * 1.25, -r * 1.05, -r * 0.1, -r * 1.2); c.quadraticCurveTo(r * 1.0, -r * 1.2, r * 1.0, -r * 0.5); c.quadraticCurveTo(r * 0.2, -r * 0.35, -r * 1.08, -r * 0.15); fillInk(c, RD.cap, 5);
  for (const k of [-0.6, -0.15, 0.3]) { c.beginPath(); c.moveTo(r * k, -r * 1.15); c.quadraticCurveTo(r * (k + 0.1), -r * 0.7, r * (k + 0.25), -r * 0.4); stroke(c, 2.5, 'rgba(0,0,0,0.45)'); }
  c.beginPath(); c.moveTo(-r * 0.7, -r * 1.0); c.quadraticCurveTo(-r * 0.1, -r * 1.15, r * 0.5, -r * 0.95); stroke(c, 3, RD.capL);
  ell(c, -r * 0.1, -r * 1.2, r * 0.08, r * 0.05); fillInk(c, RD.cap, 2.5);
  c.beginPath(); c.moveTo(r * 0.55, -r * 0.5); c.quadraticCurveTo(r * 1.1, -r * 0.55, r * 1.35, -r * 0.35); c.quadraticCurveTo(r * 1.0, -r * 0.3, r * 0.55, -r * 0.36); c.closePath(); fillInk(c, '#1a1614', 4);
});

/** Asher: zielona czapka z pomponem i żółtym paskiem, rozczochrane włosy, gęsta broda, czerwony nos. */
const asherHead = headWrap((c, r, P, st) => {
  // kępki włosów spod czapki
  c.beginPath(); c.moveTo(-r * 0.55, -r * 0.3); c.lineTo(-r * 1.25, -r * 0.1); c.lineTo(-r * 1.0, r * 0.05); c.lineTo(-r * 1.3, r * 0.3); c.lineTo(-r * 0.95, r * 0.3); c.lineTo(-r * 1.1, r * 0.6); c.lineTo(-r * 0.6, r * 0.35); c.closePath(); fillInk(c, AS.hair, 4);
  skull(c, r, st, { jaw: 1.3, nose: AS.nose, noseBig: true });
  ell(c, r * 0.5, r * 0.22, r * 0.2, r * 0.12); c.fillStyle = 'rgba(225,90,80,0.45)'; c.fill(); // rumieniec
  // broda od ucha po nos
  c.beginPath(); c.moveTo(-r * 0.1, r * 0.25); c.quadraticCurveTo(-r * 0.2, r * 0.9, r * 0.2, r * 1.15); c.quadraticCurveTo(r * 0.65, r * 1.25, r * 0.92, r * 0.88); c.lineTo(r * 0.95, r * 0.4); c.quadraticCurveTo(r * 0.7, r * 0.55, r * 0.45, r * 0.45); c.quadraticCurveTo(r * 0.2, r * 0.38, r * 0.15, r * 0.2); c.closePath(); fillInk(c, AS.beard, 3.5);
  { const R = rng(9); for (let i = 0; i < 26; i++) { const x = -r * 0.05 + R() * r * 0.9, y = r * 0.5 + R() * r * 0.55; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (R() - 0.5) * 4, y + 7); stroke(c, 1.6, R() < 0.5 ? AS.beardD : '#8a6a42'); } }
  eyeP(c, r, P, r * 0.48, -r * 0.08);
  c.beginPath(); c.moveTo(r * 0.3, -r * (P.eye === 'wide' ? 0.36 : 0.27)); c.lineTo(r * 0.68, -r * 0.25); stroke(c, 5, AS.hairD);
  mouthP(c, r, P, r * 0.7, r * 0.6);
  // czapka: kopuła z prążkami, wywinięty brzeg, żółty pasek, pompon
  c.beginPath(); c.moveTo(-r * 1.08, -r * 0.2); c.quadraticCurveTo(-r * 1.1, -r * 1.25, -r * 0.1, -r * 1.35); c.quadraticCurveTo(r * 0.9, -r * 1.3, r * 0.95, -r * 0.45); c.closePath(); fillInk(c, AS.hat, 5);
  c.save(); c.clip(); for (let i = -6; i <= 6; i++) { c.beginPath(); c.moveTo(i * r * 0.16, -r * 1.4); c.lineTo(i * r * 0.18, -r * 0.2); stroke(c, 1.6, AS.hatD); } c.fillStyle = AS.hatS; c.fillRect(-r * 1.2, -r * 0.88, r * 2.4, r * 0.1); c.restore();
  c.beginPath(); c.moveTo(-r * 1.1, -r * 0.1); c.lineTo(-r * 1.08, -r * 0.42); c.quadraticCurveTo(r * 0.0, -r * 0.62, r * 0.98, -r * 0.62); c.lineTo(r * 1.0, -r * 0.35); c.quadraticCurveTo(r * 0.0, -r * 0.35, -r * 1.1, -r * 0.1); fillInk(c, AS.hatD, 4);
  ell(c, -r * 0.35, -r * 1.42, r * 0.22, r * 0.2); fillInk(c, AS.hatS, 4);
});

/** Zombie: szarozielona skóra, zmierzwione włosy, świecące oko, warczenie. */
const zombieHead = headWrap((c, r, P, st) => {
  skull(c, r, st, { jaw: 1.1, nose: '#7a8a70' });
  c.save(); ell(c, 0, 0, r, r * 1.02); c.clip();
  ell(c, r * 0.45, -r * 0.12, r * 0.3, r * 0.26); c.fillStyle = 'rgba(30,40,20,0.45)'; c.fill(); // zapadnięty oczodół
  for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(-r * 0.5 + i * r * 0.3, r * 0.3); c.quadraticCurveTo(-r * 0.3 + i * r * 0.3, -r * 0.2, -r * 0.4 + i * r * 0.32, -r * 0.6); stroke(c, 1.8, 'rgba(50,80,40,0.6)'); }
  ell(c, r * 0.15, r * 0.55, r * 0.2, r * 0.12, 0.3); c.fillStyle = '#6a0c10'; c.fill();
  c.restore();
  eyeP(c, r, { eye: P.eye || 'zombie' });
  mouthP(c, r, { mouth: P.mouth || 'snarl' }, r * 0.66, r * 0.55);
  // włosy: zmierzwione kępki (lub łysina)
  if (st.hair) { c.beginPath(); c.moveTo(-r * 1.0, r * 0.1); c.lineTo(-r * 1.15, -r * 0.6); c.lineTo(-r * 0.7, -r * 0.8); c.lineTo(-r * 0.75, -r * 1.15); c.lineTo(-r * 0.2, -r * 1.0); c.lineTo(r * 0.0, -r * 1.25); c.lineTo(r * 0.3, -r * 0.95); c.lineTo(r * 0.75, -r * 0.85); c.lineTo(r * 0.55, -r * 0.6); c.quadraticCurveTo(-r * 0.3, -r * 0.6, -r * 0.55, r * 0.2); c.closePath(); fillInk(c, st.hair, 4); }
});

// stroje (kolory jak w grze)
const DRESS = {
  ryuki: { plain: true, coat: RY.polo, coat2: RY.poloD, collar: RY.poloL, pants: RY.khaki, boots: RY.shoe, skin: RY.skin, sleeve: 'short', belly: 0.4, headFn: ryukiHead,
    decor: (c, pt, s) => { c.beginPath(); c.moveTo(...pt(0.98, 18)); c.lineTo(...pt(0.75, 24)); stroke(c, 3, RY.poloD); for (const k of [0.92, 0.82]) { const b = pt(k, 22); ell(c, b[0], b[1], 2.6 * s, 2.6 * s); c.fillStyle = '#efe6d8'; c.fill(); } } },
  blazer: { plain: true, coat: BZ.shirt, collar: '#dcd6c6', pants: BZ.pants, boots: BZ.shoe, skin: BZ.skin, sleeve: 'short', belly: 2.2, girth: 1.45, limbW: 1.3, headFn: blazerHead,
    decor: (c, pt, s) => { for (const [k, f, w] of [[0.55, 28, 9], [0.35, 34, 7], [0.7, 18, 6], [0.25, 20, 5]]) { const b = pt(k, f); ell(c, b[0], b[1], w * s, w * 0.7 * s, k); c.fillStyle = 'rgba(207,125,44,0.6)'; c.fill(); } } },
  rudy: { plain: true, coat: RD.jacket, collar: RD.tee, pants: RD.pants, boots: RD.shoe, skin: RD.skin, belly: 0.8, headFn: rudyHead,
    decor: (c, pt, s) => { c.beginPath(); c.moveTo(...pt(1.0, 14)); c.lineTo(...pt(0.55, 30)); c.lineTo(...pt(0.95, 26)); c.closePath(); c.fillStyle = RD.tee; c.fill(); c.beginPath(); c.moveTo(...pt(1.0, 8)); c.lineTo(...pt(0.62, 22)); stroke(c, 3, '#3a3434'); ell(c, ...pt(0.42, 31), 3 * s, 3 * s); c.fillStyle = '#4a4444'; c.fill(); } },
  asher: { plain: true, coat: AS.track, collar: AS.trackD, pants: AS.track, boots: AS.shoe, skin: AS.skin, stripe: AS.stripe, belly: 1.1, girth: 1.12, limbW: 1.05, headFn: asherHead,
    decor: (c, pt, s) => { c.beginPath(); c.moveTo(...pt(1.02, 10)); c.lineTo(...pt(0.1, 22)); c.lineTo(...pt(0.1, 33)); c.lineTo(...pt(1.0, 26)); c.closePath(); fillInk(c, AS.flannel, 3); c.save(); c.clip(); for (let k = 0; k < 1; k += 0.12) { c.beginPath(); c.moveTo(...pt(k, 10)); c.lineTo(...pt(k, 40)); stroke(c, 2.5, AS.flannelD); } c.restore(); c.beginPath(); c.moveTo(...pt(1.0, 9)); c.lineTo(...pt(0.08, 21)); stroke(c, 2.5, '#c8c8c8'); for (const f of [-20, -24, -28]) { c.beginPath(); c.moveTo(...pt(0.95, f)); c.lineTo(...pt(0.1, f + 2)); stroke(c, 2.5, AS.stripe); } } },
};
const ZDRESS = [
  { coat: '#4a4a3a', pants: '#2e2e34', hair: '#2a2420' },
  { coat: '#6a3a3a', pants: '#3a3a44', hair: '#8a7a5a' },
  { coat: '#3a4a5a', pants: '#2a2a2a', hair: null },
  { coat: '#7a7060', pants: '#4a4036', hair: '#4a3020' },
  { coat: '#2e3a2a', pants: '#3a3030', hair: '#6a6a6a' },
].map((z, i) => ({ plain: true, coat: z.coat, collar: z.coat, pants: z.pants, boots: '#1e1a18', skin: ['#8fa486', '#9aa890', '#87987e', '#a0ab92', '#8a9c86'][i], hair: z.hair, belly: i === 3 ? 1.8 : 0.6, headFn: zombieHead, sleeve: i % 2 ? 'short' : null,
  decor: (c, pt, s) => { for (let k = 0; k < 3; k++) { const b = pt(0.2 + k * 0.28, hash(i + k) * 40 - 20); ell(c, b[0], b[1], 7 * s, 10 * s, k); c.fillStyle = 'rgba(110,8,14,0.75)'; c.fill(); } c.beginPath(); c.moveTo(...pt(0.1, 26)); c.lineTo(...pt(0.0, 18)); c.lineTo(...pt(0.08, 10)); c.lineTo(...pt(-0.02, 2)); stroke(c, 3, 'rgba(0,0,0,0.5)'); } }));

// ---------------------------------------------------------------------------------------------
// pozy i postać na ziemi
// ---------------------------------------------------------------------------------------------
const IDLE = { torso: 3, head: 0, armF: [12, 18], armB: [-8, 16], legF: [5, 4], legB: [-5, 4], eye: 'open', mouth: 'closed' };
const PANT = { torso: 18, head: -6, armF: [20, 12], armB: [8, 10], legF: [10, 14], legB: [-6, 10], eye: 'half', mouth: 'open' };
const WIND = { torso: -12, head: 6, armF: [160, 60], armB: [140, 50], legF: [22, 18], legB: [-18, 8], eye: 'wide', mouth: 'grit' };
const SWING = { torso: 22, head: 6, armF: [70, 6], armB: [60, 10], legF: [28, 24], legB: [-26, 6], eye: 'wide', mouth: 'grit' };
const GRABBED = { torso: -18, head: -24, armF: [120, 30], armB: [40, 40], legF: [16, 10], legB: [-12, 8], eye: 'wide', mouth: 'scream' };
const KNEEL = { torso: 12, head: 14, armF: [150, 40], armB: [30, 60], legF: [82, 82], legB: [0, 92], eye: 'pain', mouth: 'grit' };
const BITE = { torso: 34, head: 40, armF: [70, 20], armB: [60, 30], legF: [26, 18], legB: [-16, 10], eye: 'zombie', mouth: 'snarl' };
const LUNGE = { torso: 40, head: 26, armF: [80, 10], armB: [74, 12], legF: [40, 30], legB: [-34, 10], eye: 'zombie', mouth: 'snarl' };
const LIE = { torso: -88, head: -8, armF: [70, 30], armB: [100, 10], legF: [92, 14], legB: [96, 20], eye: 'half', mouth: 'mumble' };
const RUNP = (t) => gait(t, 'run');
const hipY = (ground, s) => ground - (LIMB.th + LIMB.sh) * s * 0.97;
function body(c, who, x, ground, s, look, pose, extra = {}) {
  const st = typeof who === 'string' ? DRESS[who] : who;
  return person(c, { ...pose, ...extra, x, y: hipY(ground, s) + (pose.bob || 0) * s + (extra.dy || 0), s, look, st });
}
/** Kij w dłoni: od dłoni wzdłuż przedramienia (z przesunięciem kąta). */
function stick(c, ret, len, rot, col, w = 9, s = 1) {
  const [e, h] = [ret.armF[1], ret.armF[2]];
  const a = Math.atan2(h[1] - e[1], h[0] - e[0]) + rot;
  const x0 = h[0] - Math.cos(a) * 16 * s, y0 = h[1] - Math.sin(a) * 16 * s;
  c.lineCap = 'round';
  c.beginPath(); c.moveTo(x0, y0); c.lineTo(h[0] + Math.cos(a) * len * s, h[1] + Math.sin(a) * len * s); stroke(c, (w + 7) * s); stroke(c, w * s, col);
  ell(c, h[0], h[1], 11 * s, 10 * s); fillInk(c, '#efc39c', 3.5);
}

// ---------------------------------------------------------------------------------------------
// tła: podwórko Ryukiego nocą
// ---------------------------------------------------------------------------------------------
const GROUND = 720;
function yardBg() {
  return cached('yard3', VW * 2.2, VH, (c, w) => {
    const sky = c.createLinearGradient(0, 0, 0, 640); sky.addColorStop(0, '#04060f'); sky.addColorStop(1, '#1a2444');
    c.fillStyle = sky; c.fillRect(0, 0, w, VH);
    const R = rng(31);
    for (let i = 0; i < 160; i++) { c.fillStyle = `rgba(255,255,255,${0.2 + R() * 0.5})`; c.fillRect(R() * w, R() * 380, 2, 2); }
    ell(c, 1880, 170, 64, 64); c.fillStyle = '#e4e0cc'; c.fill(); glow(c, 1880, 170, 300, 'rgba(190,200,255,0.4)');
    for (let i = 0; i < 6; i++) { ell(c, R() * w, 140 + R() * 160, 260 + R() * 200, 26 + R() * 20); c.fillStyle = 'rgba(20,24,44,0.85)'; c.fill(); }
    // domy po drugiej stronie ulicy
    let x = -20;
    while (x < w) { const bw = 180 + R() * 160, bh = 140 + R() * 120, y = 470 - bh; c.fillStyle = '#0c0e1a'; c.fillRect(x, y, bw, 480 - y); c.beginPath(); c.moveTo(x - 10, y); c.lineTo(x + bw / 2, y - 60); c.lineTo(x + bw + 10, y); c.fill(); for (let wy = y + 24; wy < 450; wy += 46) for (let wx = x + 22; wx < x + bw - 30; wx += 54) if (R() < 0.18) { c.fillStyle = 'rgba(255,190,110,0.75)'; c.fillRect(wx, wy, 22, 26); } x += bw + 30; }
    // latarnia uliczna
    c.fillStyle = '#05060c'; c.fillRect(330, 250, 10, 230); c.fillRect(300, 246, 60, 8);
    // płot z desek (z luką na furtkę x 560–760)
    const fence = (x0, x1) => {
      for (let px = x0; px < x1; px += 34) { const top = 420 + hash(px) * 10; c.beginPath(); c.moveTo(px + 2, 640); c.lineTo(px + 2, top + 10); c.lineTo(px + 16, top); c.lineTo(px + 30, top + 10); c.lineTo(px + 30, 640); c.closePath(); fillInk(c, mixC(px), 4); c.beginPath(); c.moveTo(px + 9, top + 20); c.lineTo(px + 9, 630); stroke(c, 2, 'rgba(0,0,0,0.3)'); }
      c.fillStyle = '#3a2618'; c.fillRect(x0, 470, x1 - x0, 14); c.fillRect(x0, 590, x1 - x0, 14);
    };
    fence(0, 560); fence(760, w);
    // dom Ryukiego (prawa strona)
    c.fillStyle = '#5c5e6c'; c.fillRect(1560, 300, 760, 350); c.strokeStyle = INK; c.lineWidth = 6; c.strokeRect(1560, 300, 760, 350);
    c.beginPath(); c.moveTo(1530, 310); c.lineTo(1940, 150); c.lineTo(2350, 310); c.closePath(); fillInk(c, '#22242e', 6);
    for (const wx of [1640, 2120]) { c.fillStyle = '#2a3446'; c.fillRect(wx, 380, 110, 110); c.strokeRect(wx, 380, 110, 110); c.fillStyle = 'rgba(255,200,120,0.85)'; c.fillRect(wx + 8, 388, 94, 94); c.fillStyle = '#2a3446'; c.fillRect(wx + 52, 388, 6, 94); c.fillRect(wx + 8, 432, 94, 6); glow(c, wx + 55, 435, 220, 'rgba(255,180,90,0.55)'); }
    c.fillStyle = '#3a2618'; c.fillRect(1890, 450, 100, 200); c.strokeRect(1890, 450, 100, 200);
    // szklarnia
    c.fillStyle = 'rgba(160,200,220,0.16)'; c.fillRect(1180, 470, 260, 180); c.strokeStyle = 'rgba(200,230,240,0.5)'; c.lineWidth = 4; c.strokeRect(1180, 470, 260, 180); for (let gx = 1180; gx < 1440; gx += 52) { c.beginPath(); c.moveTo(gx, 470); c.lineTo(gx, 650); c.stroke(); } c.beginPath(); c.moveTo(1170, 470); c.lineTo(1310, 420); c.lineTo(1450, 470); c.stroke();
    // trawnik
    const gr = c.createLinearGradient(0, 630, 0, VH); gr.addColorStop(0, '#1a3a24'); gr.addColorStop(1, '#08140c');
    c.fillStyle = gr; c.fillRect(0, 630, w, VH - 630);
    for (let i = 0; i < 700; i++) { const gx = R() * w, gy = 640 + R() * 260; c.strokeStyle = `rgba(${40 + R() * 40 | 0},${90 + R() * 60 | 0},${50 + R() * 30 | 0},0.7)`; c.lineWidth = 2; c.beginPath(); c.moveTo(gx, gy); c.lineTo(gx + (R() - 0.5) * 6, gy - 10 - R() * 10); c.stroke(); }
    // grządka pomidorów
    c.fillStyle = '#4a3020'; c.fillRect(960, 650, 200, 40); c.strokeStyle = INK; c.lineWidth = 4; c.strokeRect(960, 650, 200, 40);
    for (let i = 0; i < 5; i++) { const px = 980 + i * 40; c.beginPath(); c.moveTo(px, 650); c.lineTo(px, 590); stroke(c, 4, '#2c5a22'); ell(c, px - 10, 610, 14, 8, -0.5); c.fillStyle = '#3e7a2a'; c.fill(); ell(c, px + 8, 600, 10, 10); fillInk(c, '#c8281e', 3); ell(c, px - 6, 628, 8, 8); fillInk(c, '#c8281e', 3); }
  });
}
function mixC(px) { const v = 0.8 + hash(px * 0.37) * 0.35; return `rgb(${90 * v | 0},${62 * v | 0},${40 * v | 0})`; }
/** Furtka (zawiasy po lewej): open 0..1, kawałki drzazg przy wyważeniu. */
function gate(c, x, open, t = 0) {
  c.save(); c.translate(x, 0);
  const k = Math.cos(open * 1.35);
  c.scale(Math.max(0.08, k), 1);
  for (let i = 0; i < 6; i++) { const px = i * 33; c.beginPath(); c.moveTo(px + 2, 640); c.lineTo(px + 2, 432); c.lineTo(px + 16, 418); c.lineTo(px + 30, 432); c.lineTo(px + 30, 640); c.closePath(); fillInk(c, i % 2 ? '#5e3a22' : '#6a4228', 4); c.beginPath(); c.moveTo(px + 10, 445); c.lineTo(px + 10, 630); stroke(c, 2, 'rgba(0,0,0,0.3)'); }
  // poprzeczki i zastrzał (Z), zawiasy i skobel
  for (const y of [462, 584]) { c.beginPath(); c.rect(-4, y, 206, 22); fillInk(c, '#4a2c18', 4); }
  c.beginPath(); c.moveTo(4, 584); c.lineTo(22, 584); c.lineTo(196, 484); c.lineTo(178, 484); c.closePath(); fillInk(c, '#4a2c18', 4);
  for (const y of [468, 590]) { c.beginPath(); c.rect(-10, y + 2, 46, 14); fillInk(c, '#2a2a30', 3); ell(c, 2, y + 9, 3, 3); c.fillStyle = '#8a8a90'; c.fill(); }
  c.beginPath(); c.rect(176, 520, 30, 22); fillInk(c, '#2a2a30', 3);
  c.restore();
}

/** Mgła przy ziemi i nocne światło księżyca. */
function nightFx(c, t, a = 1) {
  c.save();
  for (let i = 0; i < 6; i++) { const x = ((i * 330 + t * (18 + i * 5)) % (VW + 700)) - 350; ell(c, x, 700 + (i % 3) * 40, 460, 60); c.fillStyle = `rgba(140,160,200,${0.07 * a})`; c.fill(); }
  c.globalCompositeOperation = 'multiply'; c.fillStyle = 'rgba(90,110,170,0.35)'; c.fillRect(0, 0, VW, VH);
  c.restore();
}
function blood(c, x, y, k, n = 22, seed = 1, spread = 260) {
  for (let i = 0; i < n; i++) { const a = -Math.PI * (0.05 + hash(i + seed) * 0.9), v = spread * (0.3 + hash(i + seed + 9)); ell(c, x + Math.cos(a) * v * k, y + Math.sin(a) * v * k + 500 * k * k, 6 + hash(i) * 8, 6 + hash(i) * 8); c.fillStyle = '#8a0a12'; c.fill(); }
}
function subs(c) { void c; }

// ---------------------------------------------------------------------------------------------
// zbliżenia: portrety
// ---------------------------------------------------------------------------------------------
const FACES = {};
function face(name) {
  if (FACES[name]) return FACES[name];
  if (name.startsWith('ryuki') || name.startsWith('asher')) return (FACES[name] = renderPortrait(name, 1024));
  return null;
}
function loadCut(names) {
  return Promise.all(names.map((n) => new Promise((res) => { const im = new Image(); im.onload = () => { FACES[n] = im; res(); }; im.onerror = () => res(); im.src = `img/cut/${n}.png`; })));
}
/** Zbliżenie: portret na tle sceny, z oświetleniem i ruchem kamery. */
function closeUp(c, name, t, o = {}) {
  const im = face(name);
  const bg = o.bg || ['#0a0c18', '#202a44'];
  const g = c.createLinearGradient(0, 0, 0, VH); g.addColorStop(0, bg[0]); g.addColorStop(1, bg[1]); c.fillStyle = g; c.fillRect(0, 0, VW, VH);
  if (o.back) o.back(c, t);
  if (!im) return;
  const z = (o.z0 ?? 1) + t * (o.zs ?? 0.03);
  const size = 860 * z;
  const x = VW / 2 + (o.dx || 0) - size / 2 + Math.sin(t * 1.3) * 4, y = (o.y ?? 120) - (z - 1) * 260 + (o.dy || 0);
  c.save();
  c.drawImage(im, x, y, size, size);
  // światło: chłodne z góry, ciepła poświata od domu z boku
  c.globalCompositeOperation = 'source-atop';
  c.restore();
  c.save(); c.globalCompositeOperation = 'multiply'; c.fillStyle = o.tint || 'rgba(120,140,200,0.55)'; c.fillRect(0, 0, VW, VH); c.restore();
  if (o.warm !== false) glow(c, VW * 0.85, VH * 0.45, 700, 'rgba(255,170,90,0.3)');
  if (o.front) o.front(c, t, x, y, size);
}

// ---------------------------------------------------------------------------------------------
// ujęcia
// ---------------------------------------------------------------------------------------------
function shots() {
  return [
    // 1. Cisza po dziesiątej fali
    {
      dur: 6, music: null, amb: { wind: 0.5, drone: 0.25 },
      subs: [[0.6, 2.8, 'Asher', 'Mordo… to już? To była dziesiąta?'], [3.0, 5.7, 'Blazer', 'PRZEŻYLIŚMY! Ryuki, twój płot to legenda!']],
      draw(c, t) {
        c.save(); cam(c, 1250 - t * 12, 470, 1.0 + t * 0.012);
        c.drawImage(yardBg(), 0, 0); gate(c, 560, 0);
        // pokonane zombie na trawie
        for (const [x, i] of [[760, 0], [1500, 2], [620, 4]]) body(c, ZDRESS[i], x, GROUND + 70, 0.5, 1, { torso: -88, head: -10, armF: [84, 6], armB: [94, 4], legF: [88, 6], legB: [92, 10], eye: 'closed', mouth: 'open' });
        const br = Math.sin(t * 3) * 1.5;
        let r = body(c, 'ryuki', 930, GROUND, 0.62, 1, mix(PANT, IDLE, seg(t, 3, 5)), { dy: br }); stick(c, r, 120, 0.2, '#c89a5a', 10, 0.62);
        r = body(c, 'rudy', 1130, GROUND + 10, 0.62, -1, PANT, { dy: -br }); stick(c, r, 110, 0.1, '#d8c8a0', 8, 0.62);
        r = body(c, 'asher', 1320, GROUND + 6, 0.62, -1, { ...PANT, mouth: t > 0.6 && t < 2.8 ? 'mumble' : 'open', t }, { dy: br }); stick(c, r, 120, 0.3, '#e0d040', 7, 0.62);
        r = body(c, 'blazer', 1530, GROUND + 14, 0.66, -1, t > 3 ? { ...IDLE, armF: [150, 30], armB: [150, 30], mouth: 'scream', eye: 'wide' } : PANT, { dy: -br - (t > 3 && t < 3.6 ? Math.sin(seg(t, 3, 3.6) * Math.PI) * 40 : 0) }); stick(c, r, 130, -0.4, '#c8a060', 9, 0.66);
        c.restore();
        nightFx(c, t); vignette(c, 0.8);
      },
    },
    // 2. Ryuki z deskami idzie do furtki
    {
      dur: 5.2, cues: [[0.4, 'step'], [1.0, 'step'], [1.6, 'step'], [2.2, 'step'], [2.8, 'step']],
      subs: [[0.5, 4.8, 'Ryuki', 'Zabiję furtkę deskami, zanim przyjdzie następna fala. Zostańcie tu.']],
      draw(c, t) {
        const x = lerp(1080, 760, easeOut(seg(t, 0, 4.2)));
        c.save(); cam(c, x - 60, 460, 1.35);
        c.drawImage(yardBg(), 0, 0); gate(c, 560, 0);
        const g = t < 4.2 ? gait(t, 'walk') : IDLE;
        const r = body(c, 'ryuki', x, GROUND, 0.75, -1, { ...g, mouth: t > 0.5 && t < 4.8 ? 'mumble' : 'closed', t });
        // deski pod pachą
        c.save(); c.translate(r.sh[0] + 10, r.sh[1] + 40); c.rotate(-0.12); for (let i = 0; i < 3; i++) { c.beginPath(); c.rect(-130, i * 14, 260, 12); fillInk(c, '#a07848', 3); } c.restore();
        c.restore();
        nightFx(c, t); vignette(c, 0.8);
      },
    },
    // 3. Za sztachetami: oczy w ciemności
    {
      dur: 4.6, cues: [[0.3, 'heart'], [1.1, 'heart'], [1.8, 'heart'], [2.4, 'groan'], [2.9, 'heart'], [3.3, 'heart'], [3.6, 'roar']],
      draw(c, t) {
        c.fillStyle = '#04050a'; c.fillRect(0, 0, VW, VH);
        c.save(); cam(c, 800, 450, 1 + t * 0.05);
        // ulica za furtką
        const sk = c.createLinearGradient(0, 0, 0, VH); sk.addColorStop(0, '#080a14'); sk.addColorStop(1, '#141822'); c.fillStyle = sk; c.fillRect(-200, -200, 2000, 1300);
        const lampOn = t < 1.6 ? (hash(Math.floor(t * 14)) < 0.2 ? 0 : 1) : 0;
        if (lampOn) glow(c, 300, 180, 500, 'rgba(255,200,120,0.6)');
        const n = Math.floor(easeIn(seg(t, 0.8, 4.2)) * 40);
        for (let i = 0; i < n; i++) {
          const ex = 80 + hash(i) * 1440, ey = 300 + hash(i + 50) * 360, sc = 0.5 + hash(i + 9) * 0.8;
          c.save(); c.globalAlpha = 0.35; ell(c, ex + 10 * sc, ey + 120 * sc, 60 * sc, 160 * sc); c.fillStyle = '#0c1010'; c.fill(); c.restore();
          for (const d of [0, 22 * sc]) { ell(c, ex + d, ey, 6 * sc, 4 * sc); c.fillStyle = '#e8ff7a'; c.fill(); glow(c, ex + d, ey, 30 * sc, 'rgba(210,255,90,0.9)', 0.7); }
        }
        // sztachety na pierwszym planie
        for (let i = -1; i < 9; i++) { const px = i * 200 + 40; c.fillStyle = '#1c130c'; c.fillRect(px, -200, 150, 1300); c.strokeStyle = INK; c.lineWidth = 6; c.strokeRect(px, -200, 150, 1300); c.fillStyle = 'rgba(255,255,255,0.04)'; c.fillRect(px + 20, -200, 10, 1300); }
        c.restore();
        vignette(c, 0.9);
      },
    },
    // 4. Zbliżenie: Ryuki
    {
      dur: 3.6, cues: [[0.2, 'heart'], [0.9, 'heart'], [1.5, 'heart']],
      subs: [[0.8, 3.4, 'Ryuki', '…O nie. Nie, nie, nie. Jest ich za dużo…']],
      draw(c, t) {
        closeUp(c, 'ryuki_scared', t, { z0: 1.05, zs: 0.06, y: 140, back: (cc) => { for (let i = 0; i < 9; i++) { cc.fillStyle = 'rgba(0,0,0,0.25)'; cc.fillRect(i * 200 - 40, 0, 120, VH); } } });
        // cienie sztachet przesuwające się po twarzy
        c.save(); c.globalAlpha = 0.35; for (let i = 0; i < 6; i++) { c.fillStyle = '#000'; c.fillRect(i * 320 - 200 + t * 30, 0, 90, VH); } c.restore();
        vignette(c, 0.85);
      },
    },
    // 5. Furtka pęka; Ryuki odbija pierwszego
    {
      dur: 4.4, cues: [[0.5, 'crash'], [0.7, 'roar'], [1.8, 'whoosh'], [2.05, 'bonk'], [2.15, 'squish']], shake: [0.5, 1.2, 14],
      subs: [[2.3, 4.2, 'Ryuki', 'WYNOCHA Z MOJEGO TRAWNIKA!']],
      draw(c, t) {
        c.save(); cam(c, 780, 470, 1.25 + Math.sin(seg(t, 2, 2.3) * Math.PI) * 0.04);
        c.drawImage(yardBg(), 0, 0);
        const op = easeOut(seg(t, 0.5, 0.8));
        gate(c, 560, op);
        // drzazgi
        const sp = seg(t, 0.5, 1.4);
        if (sp > 0 && sp < 1) for (let i = 0; i < 14; i++) { c.save(); c.translate(640 + hash(i) * 120 + sp * (200 + hash(i + 3) * 300), 500 + hash(i + 5) * 120 - sp * 200 + sp * sp * 500); c.rotate(sp * 10 * hash(i)); c.fillStyle = '#8a6040'; c.fillRect(-14, -3, 28, 6); c.restore(); }
        // zombie wbiegają przez furtkę
        for (let i = 0; i < 4; i++) {
          const z0 = 0.6 + i * 0.35, k = seg(t, z0, z0 + 2.2);
          if (k <= 0) continue;
          let x = lerp(560, 820 - i * 60, k);
          if (i === 0 && t > 2.05) { const kb = easeOut(seg(t, 2.05, 2.6)); body(c, ZDRESS[0], 790 - kb * 160, GROUND + 4, 0.72, 1, { ...LUNGE, torso: lerp(40, -60, kb), head: lerp(26, -50, kb) }, { dy: -Math.sin(kb * Math.PI) * 60 }); continue; }
          if (i === 0) x = Math.min(x, 790);
          body(c, ZDRESS[i], x, GROUND + 4 + i * 6, 0.72, 1, { ...gait(t + i, 'zombie'), eye: 'zombie', mouth: 'snarl' });
        }
        // Ryuki: zamach i uderzenie
        const w = seg(t, 1.2, 1.8), h = seg(t, 1.8, 2.1);
        const pose = t < 1.2 ? { ...IDLE, eye: 'wide', mouth: 'open' } : t < 1.8 ? mix(IDLE, WIND, ease(w)) : mix(WIND, SWING, easeOut(h));
        const r = body(c, 'ryuki', 960, GROUND, 0.75, -1, pose);
        stick(c, r, 150, t < 1.8 ? 0.3 : 0.1, '#c89a5a', 11, 0.75);
        if (t > 1.95 && t < 2.3) { c.save(); c.globalAlpha = 1 - seg(t, 1.95, 2.3); c.beginPath(); c.arc(r.sh[0], r.sh[1], 170, -2.6, -0.6); stroke(c, 10, '#fff'); c.restore(); blood(c, 800, 470, seg(t, 2.05, 2.8), 14, 3, 200); }
        if (t > 2.05 && t < 2.3) { c.save(); c.font = 'bold 90px Impact, sans-serif'; c.fillStyle = '#ffe8c0'; c.lineWidth = 10; c.strokeStyle = INK; c.strokeText('BUM!', 720, 360); c.fillText('BUM!', 720, 360); c.restore(); }
        c.restore();
        nightFx(c, t); vignette(c, 0.75);
      },
    },
    // 6. Zwolnione tempo: atak od tyłu
    {
      dur: 3.6, cues: [[0.1, 'heart'], [1.0, 'heart'], [1.9, 'heart'], [2.8, 'heart']], amb: { wind: 0.2, drone: 0.8 },
      draw(c, t) {
        c.save(); c.filter = 'saturate(0.45)';
        cam(c, 940, 400, 1.9 + t * 0.06, -0.03);
        c.drawImage(yardBg(), 0, 0); gate(c, 560, 1);
        const k = ease(seg(t, 0, 3.4));
        const r = body(c, 'ryuki', 960, GROUND, 0.75, -1, mix(SWING, { ...IDLE, torso: 8, eye: 'open', mouth: 'open' }, seg(t, 0, 1.2)));
        stick(c, r, 150, 0.1, '#c89a5a', 11, 0.75);
        // zombie wychyla się zza krawędzi płotu po prawej, łapy wyciągnięte
        body(c, ZDRESS[3], lerp(1220, 1040, k), GROUND + 4, 0.78, -1, mix(LUNGE, BITE, seg(t, 2.6, 3.4)));
        c.restore();
        // smugi ruchu
        c.save(); c.globalAlpha = 0.25; for (let i = 0; i < 14; i++) { c.fillStyle = '#fff'; c.fillRect(hash(i) * VW, hash(i + 4) * VH, 260 + hash(i + 7) * 300, 2); } c.restore();
        c.save(); c.globalCompositeOperation = 'multiply'; c.fillStyle = 'rgba(70,90,150,0.5)'; c.fillRect(0, 0, VW, VH); c.restore();
        vignette(c, 0.95);
        caption(c, 'Ryuki nie zauważył drugiego.', seg(t, 0.6, 1.0) * (1 - seg(t, 2.6, 3.0)), 220, 36);
      },
    },
    // 7. Klatka uderzenia: ugryzienie
    {
      dur: 1.3, cues: [[0, 'bite'], [0.1, 'scream']], shake: [0, 1.3, 30],
      draw(c, t) {
        const inv = t < 0.45;
        c.fillStyle = inv ? '#f4efe2' : '#9a0a14'; c.fillRect(0, 0, VW, VH);
        // promienie
        c.save(); c.translate(VW / 2, VH / 2); for (let i = 0; i < 40; i++) { c.rotate(TAU / 40); c.beginPath(); c.moveTo(80, 0); c.lineTo(1200, -14 - hash(i) * 20); c.lineTo(1200, 14 + hash(i) * 20); c.closePath(); c.fillStyle = inv ? 'rgba(0,0,0,0.12)' : 'rgba(0,0,0,0.25)'; c.fill(); } c.restore();
        c.save(); cam(c, 900, 360, 2.6);
        const sil = inv ? '#0a0406' : '#1a0204';
        person(c, { ...GRABBED, x: 940, y: hipY(GROUND, 0.75), s: 0.75, look: -1, st: { sil } });
        person(c, { ...BITE, x: 1010, y: hipY(GROUND + 4, 0.78), s: 0.78, look: -1, st: { sil } });
        c.restore();
        const k = easeOut(seg(t, 0, 0.7));
        blood(c, VW * 0.5, VH * 0.35, k, 36, 7, 700);
        c.save(); c.font = 'bold 210px Impact, sans-serif'; c.textAlign = 'center'; c.lineWidth = 16; c.strokeStyle = INK; c.translate(VW * 0.7, VH * 0.75); c.rotate(-0.1); c.scale(1 + k * 0.15, 1 + k * 0.15); c.strokeText('CHRUP!', 0, 0); c.fillStyle = inv ? '#c8101c' : '#ffe8c0'; c.fillText('CHRUP!', 0, 0); c.restore();
      },
    },
    // 8. Krzyk Ryukiego w zbliżeniu
    {
      dur: 3.2, shake: [0, 3.2, 14], cues: [[0.1, 'scream']],
      subs: [[0.2, 3.0, 'Ryuki', 'AAAAAAAAA!!! UGRYZŁ MNIE! W KARK!']],
      draw(c, t) {
        closeUp(c, 'ryuki_furious', t, { z0: 1.12, zs: -0.04, y: 130, tint: 'rgba(200,110,120,0.6)', bg: ['#1a0406', '#3a0a10'],
          front: (cc, tt, x, y, size) => {
            // szara dłoń zombie na ramieniu i głowa zombie przy karku
            cc.save(); cc.translate(x + size * 0.86, y + size * 0.86);
            for (let i = 0; i < 4; i++) { capsule(cc, [i * 30, 0], [i * 26 - 30, -80 - i * 6], 16, 12, '#8fa486'); }
            ell(cc, 20, 30, 70, 50); fillInk(cc, '#8fa486', 5);
            cc.restore();
            cc.save(); cc.translate(x + size * 0.16, y + size * 0.62); cc.scale(-1, 1); zombieHead(cc, 0, 0, 120, 0.5, 1, { eye: 'zombie', mouth: 'snarl' }, ZDRESS[3]); cc.restore();
            // krew spływająca z karku
            for (let i = 0; i < 8; i++) { const k = (tt * 0.8 + hash(i)) % 1; ell(cc, x + size * (0.22 + hash(i + 3) * 0.12), y + size * 0.66 + k * 300, 10, 16); cc.fillStyle = '#9a0c14'; cc.fill(); }
          } });
        c.fillStyle = 'rgba(180,0,10,0.18)'; c.fillRect(0, 0, VW, VH);
        vignette(c, 0.9);
      },
    },
    // 9. Reakcje: Blazer, Rudy, Asher (panele komiksowe)
    {
      dur: 3.4, cues: [[0.1, 'sting'], [0.6, 'whoosh'], [1.1, 'whoosh']],
      subs: [[0.3, 3.2, 'Blazer', 'RYUKI!!!']],
      draw(c, t) {
        c.fillStyle = '#050508'; c.fillRect(0, 0, VW, VH);
        const panels = [['blazer_face_shock', 0, 0], ['rudy_face_scared', 0.5, 1], ['asher_shock', 1.0, 2]];
        for (const [name, t0, i] of panels) {
          const k = easeOut(seg(t, t0, t0 + 0.35));
          if (k <= 0) continue;
          const x0 = i * 533 - 40, off = (1 - k) * (i % 2 ? -VH : VH);
          c.save();
          c.beginPath(); c.moveTo(x0 + 60, off); c.lineTo(x0 + 600, off); c.lineTo(x0 + 540, VH + off); c.lineTo(x0, VH + off); c.closePath();
          c.save(); c.clip();
          const g = c.createLinearGradient(0, 0, 0, VH); g.addColorStop(0, ['#1a2a4a', '#2a1a1a', '#2a1a3a'][i]); g.addColorStop(1, '#05060c'); c.fillStyle = g; c.fillRect(x0 - 50, -10 + off, 700, VH + 20);
          for (let j = 0; j < 24; j++) { c.save(); c.translate(x0 + 300, VH / 2 + off); c.rotate(j * TAU / 24); c.fillStyle = 'rgba(255,255,255,0.06)'; c.fillRect(0, -6, 700, 12); c.restore(); }
          const im = face(name);
          if (im) { const sz = 700 + t * 30; c.drawImage(im, x0 + 300 - sz / 2, 150 + off - t * 10, sz, sz); }
          c.save(); c.globalCompositeOperation = 'multiply'; c.fillStyle = 'rgba(140,150,200,0.45)'; c.fillRect(x0 - 50, off, 700, VH); c.restore();
          c.restore();
          stroke(c, 12, '#f4efe2'); stroke(c, 5, INK);
          c.restore();
        }
        vignette(c, 0.6);
      },
    },
    // 10. Horda przygniata Ryukiego
    {
      dur: 5.6, cues: [[0.3, 'groan'], [0.9, 'chomp'], [1.4, 'bite'], [2.0, 'chomp'], [2.6, 'bite'], [3.1, 'chomp'], [3.8, 'thud'], [4.4, 'groan']], amb: { drone: 1, wind: 0.3 },
      subs: [[0.8, 4.4, 'Ryuki', 'UCIEKAJCIE! Przez dziurę we wschodnim płocie! JUŻ!']],
      draw(c, t) {
        c.save(); cam(c, 860, 430, 1.3 - t * 0.02);
        c.drawImage(yardBg(), 0, 0); gate(c, 560, 1);
        const down = ease(seg(t, 2.6, 3.8));
        const rp = mix(GRABBED, KNEEL, ease(seg(t, 0.4, 1.6)));
        const r = body(c, 'ryuki', 900, GROUND, 0.75, -1, { ...rp, torso: lerp(rp.torso, 70, down), head: lerp(rp.head, 30, down), mouth: t > 0.8 && t < 4.4 ? 'scream' : 'grit', blood: true, cracked: t > 2 }, { dy: down * 60 });
        if (t < 3.6) stick(c, r, 150, -0.2 + Math.sin(t * 7) * 0.3, '#c89a5a', 11, 0.75);
        else { c.save(); c.translate(1010, GROUND + 30); c.rotate(0.15); c.beginPath(); c.moveTo(-70, 0); c.lineTo(70, 0); stroke(c, 18); stroke(c, 11, '#c89a5a'); c.restore(); }
        // zombie zbiegają się i rzucają
        const spots = [[700, 1], [760, 1], [1120, -1], [1060, -1], [640, 1], [1180, -1], [820, 1]];
        for (const [i, [sx, lk]] of spots.entries()) {
          const t0 = 0.1 + i * 0.35, k = easeOut(seg(t, t0, t0 + 1.4));
          if (k <= 0) continue;
          const tx = 900 + (sx < 900 ? -70 - (i % 3) * 30 : 70 + (i % 3) * 30);
          const x = lerp(sx + (sx < 900 ? -400 : 400), tx, k);
          const bite = k >= 1 ? Math.sin(t * 9 + i) * 0.5 + 0.5 : 0;
          body(c, ZDRESS[i % 5], x, GROUND + 6 + (i % 3) * 8, 0.74, lk, k < 1 ? { ...gait(t + i, 'run'), eye: 'zombie', mouth: 'snarl' } : mix(LUNGE, BITE, bite));
        }
        blood(c, 900, 430, seg(t, 1.4, 3.2), 26, 11, 240);
        c.restore();
        // sylwetki na tle księżyca, czerwone tchnienie
        c.fillStyle = `rgba(120,0,10,${0.18 * seg(t, 1, 3)})`; c.fillRect(0, 0, VW, VH);
        nightFx(c, t); vignette(c, 0.9);
      },
    },
    // 11. Rudy powstrzymuje Blazera
    {
      dur: 5, cues: [[0.2, 'step'], [0.45, 'step'], [1.9, 'whoosh']],
      subs: [[0.2, 1.9, 'Blazer', 'PUŚĆ MNIE! IDĘ PO NIEGO!'], [2.0, 4.8, 'Rudy', 'Blazer, NIE! Już mu nie pomożesz! Jest ich za dużo!']],
      draw(c, t) {
        c.save(); cam(c, 1300, 470, 1.4);
        c.drawImage(yardBg(), 0, 0);
        const pull = ease(seg(t, 1.8, 3.2));
        const bx = lerp(1260, 1180, easeOut(seg(t, 0, 1.8))) + pull * 70;
        const bp = t < 1.8 ? { ...gait(t, 'run'), eye: 'wide', mouth: 'scream' } : mix({ ...LUNGE, eye: 'wide', mouth: 'scream', armF: [120, 20], armB: [100, 20] }, { ...PANT, torso: 30, head: -20, eye: 'wide', mouth: 'open' }, seg(t, 3.2, 4.6));
        const r1 = body(c, 'blazer', bx, GROUND + 10, 0.78, -1, bp);
        void r1;
        const rx = lerp(1460, bx + 105, easeOut(seg(t, 0.6, 1.8)));
        const rp = t < 1.8 ? { ...gait(t + 0.3, 'run'), eye: 'wide', mouth: 'open' } : { ...IDLE, torso: -22, head: 10, armF: [72, 30], armB: [58, 40], legF: [-26, 6], legB: [30, 22], eye: 'wide', mouth: t > 2 ? 'scream' : 'open' };
        body(c, 'rudy', rx, GROUND + 14, 0.74, -1, rp);
        c.restore();
        nightFx(c, t); vignette(c, 0.8);
      },
    },
    // 12. Ostatnie słowa
    {
      dur: 7.4, cues: [[0.2, 'heart'], [1.6, 'heart'], [3.4, 'heart'], [5.6, 'heart']], amb: { drone: 0.5 }, music: 'koniec',
      subs: [[0.4, 3.4, 'Ryuki', 'Blazer… podlewaj… moje pomidory… Rano i wieczorem…'], [3.6, 7.0, 'Ryuki', 'A końcówkę… zatrzymaj. Należy… do… ciebie.']],
      draw(c, t) {
        c.fillStyle = '#05070c'; c.fillRect(0, 0, VW, VH);
        c.save(); cam(c, 600, 520, 2.4 + t * 0.03);
        // trawa z bliska
        const R = rng(4);
        c.fillStyle = '#0c1a10'; c.fillRect(-200, 560, 2000, 600);
        person(c, { ...LIE, x: 760, y: 600 - 24 * 0.9, s: 0.9, look: 1, st: DRESS.ryuki, eye: t > 6.6 ? 'closed' : 'half', mouth: (t > 0.4 && t < 3.4) || (t > 3.6 && t < 6.6) ? 'mumble' : 'closed', t, blood: true, cracked: true, glassesAskew: true, armF: [lerp(140, 95, seg(t, 6.2, 7.2)), lerp(10, 40, seg(t, 6.2, 7.2))] });
        for (let i = 0; i < 80; i++) { const gx = 300 + R() * 900, gy = 600 + R() * 80; c.beginPath(); c.moveTo(gx, gy); c.lineTo(gx + (R() - 0.5) * 8, gy - 20 - R() * 18); stroke(c, 3, '#1e3e22'); }
        // nogi zombie w tle (rozmyte)
        c.save(); c.filter = 'blur(5px)'; for (const x of [400, 1000, 1120]) { c.fillStyle = '#0a0c0a'; c.fillRect(x, 200, 50, 400); c.fillRect(x + 70, 220, 50, 380); } c.restore();
        c.restore();
        c.save(); c.globalCompositeOperation = 'multiply'; c.fillStyle = 'rgba(90,100,150,0.55)'; c.fillRect(0, 0, VW, VH); c.restore();
        glow(c, VW * 0.4, VH * 0.55, 420, 'rgba(180,200,255,0.25)');
        vignette(c, 0.95);
        if (t > 6.8) { c.fillStyle = `rgba(0,0,0,${seg(t, 6.8, 7.4)})`; c.fillRect(0, 0, VW, VH); }
      },
    },
    // 13. Pęknięte okulary i pomidor w trawie
    {
      dur: 3.6, cues: [[0.6, 'pop'], [2.4, 'flatline']],
      draw(c, t) {
        c.fillStyle = '#060a08'; c.fillRect(0, 0, VW, VH);
        c.save(); cam(c, 800, 450, 1.1 + t * 0.03);
        const R = rng(8);
        for (let i = 0; i < 400; i++) { const gx = R() * 1700 - 50, gy = 520 + R() * 400; c.beginPath(); c.moveTo(gx, gy); c.quadraticCurveTo(gx + (R() - 0.5) * 30, gy - 60, gx + (R() - 0.5) * 50, gy - 120 - R() * 80); stroke(c, 5, `rgb(${20 + R() * 20 | 0},${50 + R() * 40 | 0},${28 + R() * 20 | 0})`); }
        // okulary: prostokątne, ciemne oprawki, pęknięte szkło
        const fall = easeOut(seg(t, 0, 0.6));
        c.save(); c.translate(700, lerp(200, 600, fall)); c.rotate(lerp(-1, 0.15, fall));
        for (const dx of [-120, 60]) { c.beginPath(); c.roundRect(dx, -50, 150, 100, 18); c.fillStyle = 'rgba(200,230,245,0.25)'; c.fill(); stroke(c, 14, RY.frame); }
        c.beginPath(); c.moveTo(30, -20); c.quadraticCurveTo(45, -34, 60, -20); stroke(c, 12, RY.frame);
        c.beginPath(); c.moveTo(-40, -50); c.lineTo(-20, -5); c.lineTo(-70, 30); c.moveTo(-20, -5); c.lineTo(20, 40); c.moveTo(-20, -5); c.lineTo(-110, -20); stroke(c, 3, '#ffffff');
        c.beginPath(); c.moveTo(-120, -30); c.lineTo(-260, -60); stroke(c, 10, RY.frame);
        c.restore();
        // pomidor wtacza się i zatrzymuje
        const roll = easeOut(seg(t, 0.8, 2.4));
        c.save(); c.translate(lerp(1700, 1080, roll), 600); c.rotate(-roll * 6);
        ell(c, 0, 0, 90, 80); fillInk(c, '#c8281e', 6); ell(c, -30, -30, 22, 12, -0.5); c.fillStyle = 'rgba(255,230,210,0.6)'; c.fill();
        for (let i = 0; i < 5; i++) { c.save(); c.rotate(i * TAU / 5); c.beginPath(); c.moveTo(0, -76); c.quadraticCurveTo(20, -90, 34, -76); c.quadraticCurveTo(16, -70, 0, -76); fillInk(c, '#3e8a2a', 3); c.restore(); }
        c.restore();
        // dłoń Ryukiego wysuwa się z kadru
        const hand = easeIn(seg(t, 1.6, 3.2));
        c.save(); c.translate(lerp(350, 120, hand), 640); capsule(c, [-300, 40], [0, 0], 34, 26, RY.skin); ell(c, 20, -4, 40, 30, 0.2); fillInk(c, RY.skin, 5); c.restore();
        c.restore();
        c.save(); c.globalCompositeOperation = 'multiply'; c.fillStyle = 'rgba(100,110,160,0.5)'; c.fillRect(0, 0, VW, VH); c.restore();
        vignette(c, 0.95);
      },
    },
    // 14. Łza Blazera
    {
      dur: 3.6, cues: [[0.3, 'heart']],
      subs: [[1.2, 3.4, 'Blazer', '…Ryuki.']],
      draw(c, t) {
        closeUp(c, 'blazer_face_sad', t, { z0: 1.1, zs: 0.05, y: 110,
          front: (cc, tt, x, y, size) => {
            const k = easeIn(seg(tt, 0.6, 3.2));
            for (const sx of [0.36, 0.62]) { cc.beginPath(); cc.moveTo(x + size * sx, y + size * 0.42); cc.quadraticCurveTo(x + size * (sx + 0.01), y + size * (0.42 + 0.12 * k), x + size * (sx - 0.01), y + size * (0.42 + 0.22 * k)); stroke(cc, 10, 'rgba(160,210,255,0.85)'); ell(cc, x + size * (sx - 0.01), y + size * (0.42 + 0.22 * k), 9, 12); cc.fillStyle = 'rgba(190,230,255,0.9)'; cc.fill(); }
          } });
        rain(c, t, 120, 0.08, 0.18, 1500);
        vignette(c, 0.85);
      },
    },
    // 15. Ucieczka przez dziurę w płocie
    {
      dur: 5.4, music: 'poscig', cues: [[0.3, 'roar'], [2.6, 'crash']],
      subs: [[0.2, 2.2, 'Asher', 'MORDO, BIEGIEM!'], [2.6, 5.0, 'Rudy', 'Nie oglądaj się, Blazer! NIE OGLĄDAJ SIĘ!']],
      draw(c, t) {
        const cx = 1500 + t * 240;
        c.save(); cam(c, cx, 470, 1.15);
        c.drawImage(yardBg(), 0, 0);
        // dziura w płocie: wyrwane deski
        c.fillStyle = '#081008'; c.fillRect(3180, 430, 120, 210); c.save(); c.translate(3160, 640); c.rotate(-0.4); c.fillStyle = mixC(3); c.fillRect(0, -200, 30, 200); c.restore();
        const run = (who, x0, gy, s, ph) => { const x = x0 + t * 330; const r = body(c, who, x, gy, s, 1, { ...gait(t + ph, 'run'), eye: 'wide', mouth: 'open' }); return r; };
        run('asher', 1640, GROUND + 6, 0.7, 0.2);
        run('rudy', 1470, GROUND + 14, 0.7, 0.5);
        const rb = run('blazer', 1360, GROUND + 18, 0.74, 0);
        void rb;
        for (let i = 0; i < 5; i++) { const x = 1000 + i * 70 + t * (300 + i * 8); body(c, ZDRESS[i], x - 200, GROUND + 4 + (i % 2) * 10, 0.7, 1, { ...gait(t + i * 0.3, 'run'), eye: 'zombie', mouth: 'snarl' }); }
        c.restore();
        nightFx(c, t); vignette(c, 0.8);
        // ślady ruchu
        c.save(); c.globalAlpha = 0.18; for (let i = 0; i < 10; i++) { c.fillStyle = '#fff'; c.fillRect(((hash(i) * VW - t * 1400) % VW + VW) % VW, hash(i + 3) * VH, 220, 2); } c.restore();
      },
    },
    // 16. Odjazd kamery: podwórko i horda, światło w oknie gaśnie
    {
      dur: 7, music: 'koniec', amb: { wind: 0.6, drone: 0.4 },
      draw(c, t) {
        const z = lerp(1.0, 0.62, ease(seg(t, 0, 6)));
        c.save(); cam(c, 1100, lerp(470, 430, seg(t, 0, 6)), z);
        c.drawImage(yardBg(), 0, 0); gate(c, 560, 1);
        // horda w miejscu, gdzie padł Ryuki
        for (let i = 0; i < 12; i++) { const x = 820 + (hash(i) - 0.5) * 300, ph = t * 2 + i; body(c, ZDRESS[i % 5], x, GROUND + (hash(i + 2) - 0.5) * 30, 0.62, hash(i + 5) < 0.5 ? 1 : -1, mix(LUNGE, BITE, Math.sin(ph) * 0.5 + 0.5)); }
        // okno w domu gaśnie
        const off = seg(t, 3.5, 3.7);
        if (off > 0) { c.fillStyle = `rgba(10,14,24,${off * 0.9})`; c.fillRect(1648, 388, 94, 94); c.fillRect(2128, 388, 94, 94); }
        c.restore();
        nightFx(c, t); vignette(c, 0.9);
        caption(c, 'Ryuki został po drugiej stronie płotu.', seg(t, 4, 4.6) * (1 - seg(t, 6.4, 7)), VH / 2, 46);
      },
    },
  ];
}
void subs;

/** Filmowa scenka: Ryuki ugryziony, horda, ucieczka (koniec rozdziału 3). */
export async function playRyukiDeath(g) {
  await loadCut(['blazer_face_shock', 'blazer_face_sad', 'rudy_face_scared']);
  return g.playFilm(new Film(g, shots()));
}
export { shots as ryukiShots };
export const preloadRyukiFilm = () => loadCut(['blazer_face_shock', 'blazer_face_sad', 'rudy_face_scared']);
