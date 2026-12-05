// Fabuła rozdziału 1 „Sprawa końcówki od konewki”: scenki, rozmowy, skradanie się po ogrodzie Ryukiego
// (pole widzenia), kradzież końcówki, pościg (wyszukiwanie drogi), przegrana z ponowieniem i zakończenie.
import { DIR, DX, DY } from '../engine/util.js';
import { T } from '../engine/world.js';
import { firstStep, visionCone } from '../engine/path.js';

const player = (g) => g.world.player;
const ryuki = (g) => g.actor('ryuki');

/** Trasa (u/d/l/r) najkrótszą drogą do celu, z omijaniem przeszkód mapy. */
function routeTo(g, a, tx, ty) {
  const m = g.world.map;
  const steps = [];
  let x = a.x, y = a.y;
  for (let k = 0; k < 80 && (x !== tx || y !== ty); k++) {
    const d = firstStep(m.w, m.h, x, y, tx, ty, (xx, yy) => m.isSolid(xx, yy, a));
    if (d < 0) break;
    steps.push('dlru'[d]);
    x += DX[d]; y += DY[d];
  }
  return steps.join(' ');
}
async function walkTo(g, a, tx, ty, face) {
  const r = routeTo(g, a, tx, ty);
  if (r) await g.move(a, r);
  if (face) a.dir = DIR[face];
}

// =============================================================================================
// początek gry
// =============================================================================================
export async function start(g) {
  const p = player(g);
  g.fade.a = 1; g.fade.target = 1;
  await g.transfer('dom', 2, 6, 'down', { fade: false });
  g.fade.a = 1; g.fade.target = 1;
  await g.wait(30);
  await g.note('Sobota. Godzina 11:47. Gdzieś na ulicy Lipowej…');
  await g.fadeIn(50);
  await g.balloon(p, 'dots');
  await g.say('Blazer', 'blazer', 'Mhhh… Już rano? Po co ktoś wymyślił rano…');
  p.dir = DIR.left; await g.wait(18); p.dir = DIR.right; await g.wait(18); p.dir = DIR.up; await g.wait(10);
  g.sound.sfx('alert');
  await g.balloon(p, 'alert');
  await g.say('Blazer', 'blazer_shock', 'ZBYSZEK?!');
  await g.move(p, 'r u u U');
  await g.say('Blazer', 'blazer_scared', 'Zbyszku, ty usychasz! Kto ci to zrobił?!');
  await g.note('Zbyszek. Sadzonka pomidora. Jedyna istota, która od trzech miesięcy nie narzeka na Blazera.');
  await g.say('Blazer', 'blazer_sad', 'No tak… To ja ci to zrobiłem. Zapomniałem cię podlewać. Trzeci tydzień z rzędu.');
  p.dir = DIR.down; await g.wait(15);
  await g.say('Blazer', 'blazer', 'Ale moja konewka nie ma końcówki. Leje się z niej jak z wiadra. Wypłukałbym cię z doniczki.');
  await g.balloon(p, 'idea');
  await g.say('Blazer', 'blazer_sly', 'Ryuki z domu naprzeciwko ma piękną, mosiężną końcówkę na swojej zielonej konewce. Ciągle się nią chwali.');
  await g.say('Blazer', 'blazer_sly', 'Pożyczę ją. Na zawsze. Nawet nie zauważy.');
  g.flag('intro', true);
  g.objective('Zdobądź końcówkę od konewki Ryukiego (dom po drugiej stronie ulicy).');
  g.toast(g.input.touchUsed ? 'Krzyżak: ruch · A: akcja · B (przytrzymaj): bieg · ☰: menu' : 'Strzałki: ruch · Z/Spacja: akcja · Shift: bieg · Esc: menu', 260);
  g.saveGame(true);
}

// =============================================================================================
// dom
// =============================================================================================
export async function lookPlant(g, ev) {
  const st = g.flag('plantStage') || 0;
  if (st === 0) {
    await g.note('Zbyszek, sadzonka pomidora. Wygląda, jakby się poddał.');
    if (g.hasItem('koncowka')) await g.say('Blazer', 'blazer_happy', 'Spokojnie, Zbyszku. Mam końcówkę!');
    else await g.say('Blazer', 'blazer_sad', 'Wytrzymaj, Zbyszku. Wujek Blazer zaraz wróci z końcówką.');
  } else await g.note('Zbyszek kwitnie. Dosłownie. Ma już trzy pomidory i własne zdanie.');
  void ev;
}

export async function takeOwnCan(g, ev) {
  await g.note('Blaszana konewka Blazera. Końcówkę zgubił w zeszłym roku. Albo wyrzucił. Albo zjadł pies sąsiadów.');
  g.gainItem('konewka');
  ev.visible = false; ev.trigger = null;
}

export async function leaveHouse(g) {
  if (!g.flag('intro')) return;
  await g.transfer('ulica', 5, 6, 'down', { sfx: 'door' });
}

// =============================================================================================
// ulica
// =============================================================================================
export async function enterStreet(g) {
  if (g.flag('seenStreet')) return;
  g.flag('seenStreet', true);
  await g.cutscene(async () => {
    const p = player(g);
    p.dir = DIR.down;
    await g.say('Blazer', 'blazer', 'Ulica Lipowa. Po drugiej stronie: posiadłość Ryukiego.');
    await g.say('Blazer', 'blazer_sly', 'Wysoki płot, japoński ogród, karpie za tysiące złotych… i ani jednego krasnala. Smutne życie.');
  });
}

export async function enterHouse(g) {
  if (g.flag('chase')) return escape(g);
  await g.transfer('dom', 6, 9, 'up', { sfx: 'door' });
}

export async function gate(g, ev) {
  if (!ev.solid) return;
  await g.note('Furtka zamknięta na kłódkę. Tabliczka: „TEREN PRYWATNY. ZŁODZIEI ŚCIGAM OSOBIŚCIE. — Ryuki”');
  await g.say('Blazer', 'blazer', 'Brzmi jak żart. …Prawda?');
  if (!g.flag('plankHint')) { g.flag('plankHint', true); await g.say('Blazer', 'blazer_sly', 'Może z boku, od strony zaułka, jest jakaś dziura w płocie…'); }
}

export async function cat(g, ev) {
  g.sound.sfx('meow');
  const n = (g.flag('catTalk') || 0) + 1; g.flag('catTalk', n);
  await g.balloon(ev, 'heart');
  if (n === 1) { await g.note('Mruczek, kot nie wiadomo czyj. Mówi „miau”.'); await g.say('Blazer', 'blazer_sad', 'Nie mam dla ciebie jedzenia, mały. Sam nie mam.'); }
  else if (n === 2) await g.note('Mruczek ociera się o nogę Blazera i zostawia na niej pół kilo sierści.');
  else await g.note('Mruczek patrzy na płot Ryukiego. Potem na Blazera. Potem znowu na płot. Coś wie.');
}

export function catAI(a, dt, g) {
  if (a.moving || g.busy && g.scene === 'map') return;
  a.data.t = (a.data.t || 60 + Math.random() * 90) - 1;
  if (a.data.t > 0) return;
  a.data.t = 70 + Math.random() * 140;
  const d = Math.floor(Math.random() * 4);
  const nx = a.x + DX[d], ny = a.y + DY[d];
  if (!g.world.map.inRegion('zaulek', nx, ny)) { a.dir = d; return; }
  g.world.tryMove(a, d);
}

export function koiAI(a, dt, g) {
  if (a.moving) return;
  a.data.t = (a.data.t || Math.random() * 80) - 1;
  if (a.data.t > 0) return;
  a.data.t = 40 + Math.random() * 120;
  const d = Math.floor(Math.random() * 4);
  const nx = a.x + DX[d], ny = a.y + DY[d];
  if (!g.world.map.inRegion('staw', nx, ny) || g.world.actorAt(nx, ny, a)) return;
  a.startMove(d);
}

// =============================================================================================
// obluzowana deska w płocie
// =============================================================================================
async function squeeze(g, p, outward) {
  const d = outward ? 'l' : 'r';
  p.through = true; p.forced = true;
  const sp = p.speed; p.speed = 2.2;
  g.sound.sfx('squeeze');
  await g.move(p, `${d} ${d}`);
  p.speed = sp; p.through = false; p.forced = false;
}

export async function plank(g, ev) {
  const p = player(g);
  if (g.flag('chase')) return;
  const outside = p.x < ev.x;
  if (!g.flag('plank')) {
    if (!outside) return;
    await g.note('Jedna deska w płocie Ryukiego się rusza. Za nią widać ogród.');
    const c = await g.ask('Blazer', 'blazer_sly', 'Hmm… a gdyby tak się przecisnąć?', ['Przecisnąć się', 'Zostawić']);
    if (c !== 0) return;
    await g.say('Blazer', 'blazer', 'Wciągam brzuch… jeszcze… jeszcze troszeczkę…');
    g.shake(2, 40);
    g.flag('plank', true);
    await squeeze(g, p, false);
    await g.say('Blazer', 'blazer_happy', 'JEST! Jestem w środku. Teraz cichutko…');
    await g.say('Blazer', 'blazer', 'Ryuki chodzi po ogrodzie. Jeśli mnie zobaczy, wyrzuci mnie za płot. Mogę chować się za krzakami i bambusem.');
    g.objective('Zakradnij się do zielonej konewki przy stawie. Nie daj się zobaczyć Ryukiemu!');
    return;
  }
  await squeeze(g, p, !outside);
}

// =============================================================================================
// Ryuki: patrol, pole widzenia, pościg
// =============================================================================================
const PATROL = [
  { x: 30, y: 21, wait: 170, face: 'down' },
  { x: 35, y: 21, wait: 50, face: 'down' },
  { x: 37, y: 23, wait: 210, face: 'up' },
  { x: 37, y: 28, wait: 40, face: 'left' },
  { x: 30, y: 28, wait: 160, face: 'up' },
  { x: 27, y: 25, wait: 60, face: 'right' },
  { x: 31, y: 20, wait: 420, face: 'up', inside: true },
];

function ryukiBlocked(g, a) {
  const m = g.world.map;
  return (x, y) => m.isSolid(x, y, a);
}

function canSee(g, a) {
  const p = player(g), m = g.world.map;
  if (!p || !a.visible || !m.inRegion('ogrod', p.x, p.y)) return false;
  if (Math.abs(p.x - a.x) + Math.abs(p.y - a.y) <= 1) return true; // słyszy z bliska
  const cone = visionCone(a.x, a.y, a.dir, 5, (x, y) => !!m.opaque[m.idx(x, y)], (x, y) => m.inside(x, y));
  a.data.cone = cone;
  return cone.some(([x, y]) => x === p.x && y === p.y);
}

export function ryukiAI(a, dt, g) {
  const m = g.world.map;
  if (!a.data.overlay) {
    a.data.overlay = true;
    // stożek widzenia na ziemi (pomoc przy skradaniu)
    g.world.overlays.push((gg, cx, cy) => {
      if (a.data.mode !== 'patrol' || !a.visible || !g.flag('plank') || g.flag('chase')) return;
      const cone = visionCone(a.x, a.y, a.dir, 5, (x, y) => !!m.opaque[m.idx(x, y)], (x, y) => m.inside(x, y));
      const pulse = 0.22 + 0.06 * Math.sin(g.world.time * 4);
      gg.fillStyle = `rgba(255,214,80,${pulse})`;
      for (const [x, y] of cone) if (m.inRegion('ogrod', x, y)) gg.fillRect(x * T - cx + 1, y * T - cy + 1, T - 2, T - 2);
    });
  }
  if (a.data.mode === undefined) { a.data.mode = 'patrol'; a.data.wp = 0; a.data.wait = 0; }
  if (a.data.mode === 'chase') return chaseAI(a, dt, g);
  if (a.data.mode !== 'patrol' || g.scene !== 'map' && g.scene !== 'title') return;
  if (g.scene === 'map' && (g.busy || g.windows.length)) return;
  // wykrycie Blazera w ogrodzie
  if (g.scene === 'map' && !g.flag('chase') && canSee(g, a)) { a.data.mode = 'script'; g.cutscene(spotted); return; }
  if (a.moving) return;
  const wp = PATROL[a.data.wp];
  if (a.data.inside > 0) {
    if (--a.data.inside <= 0) {
      // wychodzi z domu
      if (g.world.actorAt(31, 20, a)) { a.data.inside = 30; return; }
      a.visible = true; a.solid = true; a.setPos(31, 20); a.dir = DIR.down;
      a.data.wp = (a.data.wp + 1) % PATROL.length; a.data.wait = 0;
    }
    return;
  }
  if (a.x === wp.x && a.y === wp.y) {
    if (!a.data.wait) { a.data.wait = wp.wait; a.dir = DIR[wp.face]; if (wp.inside) { a.visible = false; a.solid = false; a.data.inside = wp.wait; a.data.wait = 0; return; } }
    if (--a.data.wait <= 0) { a.data.wait = 0; a.data.wp = (a.data.wp + 1) % PATROL.length; }
    return;
  }
  const d = firstStep(m.w, m.h, a.x, a.y, wp.x, wp.y, ryukiBlocked(g, a));
  if (d < 0) { a.data.wp = (a.data.wp + 1) % PATROL.length; return; }
  if (!g.world.tryMove(a, d)) { a.dir = d; a.data.stuck = (a.data.stuck || 0) + 1; if (a.data.stuck > 120) { a.data.stuck = 0; a.data.wp = (a.data.wp + 1) % PATROL.length; } }
  else a.data.stuck = 0;
}

async function spotted(g) {
  const a = ryuki(g), p = player(g);
  g.sound.sfx('alert');
  g.faceTo(a, p);
  await g.balloon(a, 'alert');
  g.faceTo(p, a);
  const n = (g.flag('spotted') || 0) + 1; g.flag('spotted', n);
  if (n === 1) {
    await g.say('Ryuki', 'ryuki_sus', '…Blazer? Co ty robisz w moim ogrodzie?');
    await g.say('Blazer', 'blazer_scared', 'Ja? Eee… szukam kota! Mruczek mi uciekł!');
    await g.say('Ryuki', 'ryuki_angry', 'Mruczek śpi w zaułku na kubłach. WYNOCHA! I nie depcz mi żwiru!');
  } else if (n === 2) {
    await g.say('Ryuki', 'ryuki_angry', 'ZNOWU TY?! Wynoś się, zanim zadzwonię na policję!');
    await g.say('Blazer', 'blazer_sad', 'Już idę, już idę…');
  } else {
    const lines = ['Blazer. Wynocha. Natychmiast.', 'Ile razy mam cię wyrzucać? Wynocha!', 'Mój żwir! Znowu mi zdeptałeś falki! WON!'];
    await g.say('Ryuki', 'ryuki_angry', lines[n % lines.length]);
  }
  await g.fadeOut(24);
  p.setPos(19, 24); p.dir = DIR.left;
  a.setPos(30, 21); a.dir = DIR.down; a.data.wp = 0; a.data.wait = 0; a.data.inside = 0; a.visible = true; a.solid = true;
  g.world.updateCamera(g.viewW, g.viewH, true);
  await g.fadeIn(24);
  if (n === 1) await g.say('Blazer', 'blazer_sad', 'Auć. Wyrzucił mnie za płot. Muszę uważać na jego wzrok i chować się za krzakami.');
  a.data.mode = 'patrol';
}

export async function talkRyuki(g, ev) {
  if (g.flag('chase')) return;
  ev.data.mode = 'script';
  await spotted(g);
}

// ---------------------------------------------------------------------------------------------
// kradzież i pościg
// ---------------------------------------------------------------------------------------------
export async function ryukiCan(g, ev) {
  if (g.flag('stolen')) { await g.note('Konewka bez końcówki. Smutny widok. Trochę jak Blazer bez czipsów.'); return; }
  await g.note('Zielona konewka Ryukiego. Na końcu dzióbka lśni mosiężna końcówka.');
  const c = await g.ask('Blazer', 'blazer_sly', 'Oto ona… Piękna.', ['Odkręcić końcówkę', 'Jeszcze nie']);
  if (c !== 0) return;
  const r = ryuki(g);
  if (r && r.data.mode === 'patrol' && canSee(g, r)) { r.data.mode = 'script'; await spotted(g); return; }
  g.sound.sfx('cursor'); await g.wait(12); g.sound.sfx('cursor'); await g.wait(12);
  await g.say('Blazer', 'blazer', 'Kręcę… kręcę… *skrzyyyp*…');
  ev.img = g.art.obj('can_empty');
  g.flag('stolen', true);
  g.gainItem('koncowka');
  await g.wait(40);
  await g.say('Blazer', 'blazer_happy', 'MAM CIĘ, maleńka!');
  await startChase(g, true);
}

async function startChase(g, first) {
  const r = ryuki(g), p = player(g);
  r.data.mode = 'script';
  g.sound.music(null);
  if (!r.visible) { r.visible = true; r.solid = true; r.setPos(31, 20); r.dir = DIR.down; g.sound.sfx('door'); await g.wait(20); }
  r.route = null;
  if (first) {
    await g.wait(20);
    g.faceTo(r, p);
    g.sound.sfx('alert');
    await g.balloon(r, 'alert');
    g.faceTo(p, r);
    await g.balloon(p, 'sweat');
    await g.say('Ryuki', 'ryuki_sus', '…Blazer.');
    await g.say('Ryuki', 'ryuki', 'Odłóż. Moją. Końcówkę.');
    await g.say('Blazer', 'blazer_scared', 'Jaką końcówkę? Nie widzę tu żadnej końcówki…');
    g.shake(3, 25);
    await g.say('Ryuki', 'ryuki_furious', 'TY TŁUSTY ZŁODZIEJU!!! ODDAWAJ!!!');
    await g.say('Blazer', 'blazer_shock', 'UCIEKAAAAĆ!!!');
    g.chasePoint = { px: p.x, py: p.y, pdir: p.dir, rx: r.x, ry: r.y, rdir: r.dir };
  } else {
    g.faceTo(r, p); g.faceTo(p, r);
    await g.say('Ryuki', 'ryuki_angry', 'Nie uciekniesz mi, Blazer!');
  }
  g.flag('chase', true);
  g.objective('Uciekaj do swojego domu! Ryuki cię goni!');
  g.toast(g.input.touchUsed ? 'Przytrzymaj B, żeby biec! Deska w płocie to twoja droga ucieczki.' : 'Przytrzymaj Shift, żeby biec! Deska w płocie to twoja droga ucieczki.', 220);
  g.sound.music('poscig');
  g.vignette = { r: 170, a: 0.5 };
  r.speed = g.data.speed.ryukiChase;
  r.data.mode = 'chase'; r.data.delay = 45; r.data.shout = 90;
}

const SHOUTS = ['STÓJ!', 'ODDAWAJ!', 'BLAZEEER!', 'ZŁODZIEJ!', 'MOJA KOŃCÓWKA!'];

function chaseAI(a, dt, g) {
  if (g.scene !== 'map' || !g.flag('chase')) return;
  const p = player(g), W = g.world, m = W.map;
  // złapany: dotknięcie (odległość w pikselach)
  // złapany: Ryuki na wyciągnięcie ręki (sąsiedni kafelek)
  if (!g.busy && Math.hypot(a.rx - p.rx, a.ry - p.ry) < 16.6) { a.data.mode = 'script'; g.cutscene(caught); return; }
  if (--a.data.shout <= 0) { a.data.shout = 150 + Math.random() * 90; g.label(a, SHOUTS[Math.floor(Math.random() * SHOUTS.length)], 1.3, '#ff6b6b'); }
  if (a.moving) return;
  if (a.data.delay > 0) { a.data.delay--; if (a.data.delay % 20 === 0) g.faceTo(a, p); return; }
  const d = firstStep(m.w, m.h, a.x, a.y, p.x, p.y, (x, y) => m.isSolid(x, y, a));
  if (d < 0) return;
  const nx = a.x + DX[d], ny = a.y + DY[d];
  // furtka: Ryuki ma klucz
  const gateA = W.actors.find((e) => e.id === 'furtka' && e.x === nx && e.y === ny);
  if (gateA && gateA.solid) { gateA.solid = false; gateA.imgFrame = 1; gateA.trigger = null; g.sound.sfx('door'); }
  if (nx === p.x && ny === p.y) { a.dir = d; return; }
  if (!W.tryMove(a, d)) a.dir = d;
}

async function caught(g) {
  const a = ryuki(g), p = player(g);
  g.flag('chase', false);
  g.sound.music(null);
  g.sound.sfx('caught');
  g.shake(6, 30); g.flash('rgba(255,40,40,0.7)', 24);
  g.faceTo(a, p); g.faceTo(p, a);
  await g.say('Ryuki', 'ryuki_furious', 'MAM CIĘ, BLAZER!!!');
  g.sound.sfx('splash');
  await g.fadeOut(30, '#2a0000');
  g.vignette = null;
  g.loseItem('koncowka');
  g.fade.a = 0; g.fade.target = 0;
  g.gameOver('Ryuki odebrał końcówkę i oblał Blazera wodą ze swojej konewki.');
}

/** Ponowienie po przegranej: od chwili kradzieży. */
export async function retry(g) {
  const cp = g.chasePoint || { px: 34, py: 23, pdir: DIR.right, rx: 31, ry: 20, rdir: DIR.down };
  g.mapCache = {};
  g.gainItem('koncowka', true);
  g.flag('chase', false); g.flag('plank', true);
  const p = player(g);
  p.setPos(cp.px, cp.py); p.dir = cp.pdir; p.route = null; p.through = false; p.forced = false;
  g.loadMap('ulica');
  const r = ryuki(g);
  r.setPos(cp.rx, cp.ry); r.dir = cp.rdir; r.data.mode = 'script'; r.visible = true; r.solid = true;
  g.world.updateCamera(g.viewW, g.viewH, true);
  g.fade.a = 1;
  await g.fadeIn(20);
  await g.cutscene(() => startChase(g, false));
}

// ---------------------------------------------------------------------------------------------
// ucieczka i zakończenie rozdziału
// ---------------------------------------------------------------------------------------------
async function escape(g) {
  const r = ryuki(g);
  if (r) r.data.mode = 'script';
  g.flag('chase', false); g.flag('ending', true);
  g.vignette = null;
  g.sound.music(null);
  await g.transfer('dom', 6, 9, 'up', { sfx: 'door' });
  const p = player(g);
  g.sound.sfx('slam'); g.shake(5, 20);
  await g.say('Blazer', 'blazer_scared', '*dysz* *dysz* Zamknięte! Na klucz! I na łańcuch!');
  await g.wait(50);
  g.sound.sfx('bang'); g.shake(4, 30);
  await g.say('Ryuki (za drzwiami)', null, 'BLAZER!!! OTWIERAJ!!! WIEM, ŻE TAM JESTEŚ!!!');
  p.dir = DIR.down;
  await g.say('Blazer', 'blazer_sly', 'Nie ma mnie w domu! Proszę zostawić wiadomość po sygnale! …Piiiip!');
  g.sound.sfx('bang'); g.shake(4, 30);
  await g.wait(60);
  await g.say('Ryuki (za drzwiami)', null, '…');
  await g.say('Ryuki (za drzwiami)', null, 'Wrócę tu, Blazer. Zapamiętaj to. Każda fala w moim żwirze będzie o tym pamiętać.');
  await g.wait(70);
  await g.balloon(p, 'sweat');
  await g.say('Blazer', 'blazer', 'Uff… Poszedł.');
  await walkTo(g, p, 3, 4, 'up');
  await g.say('Blazer', 'blazer_happy', 'Zbyszku! Mam dla ciebie prezent!');
  await g.note('Blazer wkręca mosiężną końcówkę w swoją starą, blaszaną konewkę. Pasuje idealnie.');
  g.loseItem('koncowka');
  const plant = g.actor('zbyszek');
  g.sound.sfx('splash');
  await g.wait(60);
  plant.imgFrame = 1; g.flag('plantStage', 1);
  g.sound.sfx('item');
  await g.balloon(plant, 'heart');
  await g.say('Blazer', 'blazer_happy', 'Pij, Zbyszku, pij! Delikatnie, jak deszczyk w maju.');
  await g.wait(40);
  g.sound.sfx('pop'); g.shake(2, 20);
  plant.imgFrame = 2; g.flag('plantStage', 2);
  await g.jump(plant, 4, 16);
  g.sound.sfx('alert');
  await g.balloon(p, 'alert');
  await g.say('Blazer', 'blazer_shock', 'O… o rany. Zbyszku, chyba trochę przesadziłeś.');
  await g.say('Blazer', 'blazer_sly', 'Dobra. Jutro oddam Ryukiemu końcówkę. …Może. Pojutrze.');
  await g.fadeOut(90);
  g.saveGame(true);
  g.credits([
    { text: 'KONIEC ROZDZIAŁU 1', size: 1.5, col: '#ffe8a3', gap: 2.4 },
    { text: 'Sprawa końcówki od konewki', size: 1, col: '#c9d3f2', gap: 3 },
    { logo: true, size: 1.3 },
    { text: 'Blazer powróci…', size: 1.1, gap: 3 },
    { text: 'Postacie', size: 0.8, col: '#9fb0dd' },
    { text: 'Blazer – miłośnik pomidorów i kanap', size: 0.9, bold: false },
    { text: 'Ryuki – sąsiad, strażnik żwiru', size: 0.9, bold: false },
    { text: 'Zbyszek – pomidor', size: 0.9, bold: false },
    { text: 'Mruczek – kot nie wiadomo czyj', size: 0.9, bold: false, gap: 3 },
    { text: 'Dziękujemy za grę!', size: 1.1, col: '#ffe8a3' },
  ]);
}
