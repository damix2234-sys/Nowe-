// Fabuła rozdziału 3 „Martwa Lipowa”: Rudy dowiaduje się z telewizji o zombie, potyka się o Ashera
// śpiącego na wycieraczce, Ryuki uwalnia Blazera z piwnicy, ekipa chroni się na podwórku Ryukiego
// i odpiera 10 fal zombie (gracz steruje Blazerem, reszta walczy sama), a na koniec Ryuki zostaje
// ugryziony, a reszta ucieka dziurą w płocie.
import { DIR, DX, DY } from '../engine/util.js';
import { T, Actor } from '../engine/world.js';
import { Painter } from '../art/paint2.js';
import { firstStep } from '../engine/path.js';

const player = (g) => g.world.player;
const NIGHT = 'rgba(14,20,62,0.5)';

async function card(g, title, sub) {
  g.fade.a = 1; g.fade.target = 1;
  g.card = { title, sub, t: 0 };
  await g.wait(170);
  g.card = null;
}
const look = (x, y, lines) => new Actor({
  x, y, trigger: 'action', solid: false, visible: false,
  run: async (g) => { for (const l of lines) { if (Array.isArray(l)) await g.say(l[0], l[1], l[2]); else await g.note(l); } },
});

// =============================================================================================
// mapa: mieszkanie Rudego i korytarz klatki schodowej
// =============================================================================================
export const MAPS3 = {
  rudy_dom: {
    name: 'Mieszkanie Rudego',
    music: null,
    build() {
      const P = new Painter('rudy_dom', 12, 13, 'parquet');
      P.fill('concrete', 0, 10, 12, 3);
      P.backWall(0, 0, 12, { paper: '#8a9aa8' });
      P.sideWall(0, 3, 7); P.sideWall(11, 3, 7);
      P.bottomWall(1, 9, 10, [6]);
      P.obj(9, (lo) => { lo.fillStyle = '#24180f'; lo.fillRect(6 * 16, 9 * 16, 16, 16); lo.fillStyle = '#5a3a22'; lo.fillRect(6 * 16 + 1, 9 * 16, 14, 3); });
      P.doormat(6, 10, '#6a4a3a');
      P.wallItem('window', 2, 1); P.wallItem('window', 9, 1);
      P.wallItem('poster', 6, 1, '#3a5a8a'); P.wallItem('clock', 4, 1);
      P.furniture('rug', 4, 5);
      P.furniture('tv', 4, 3);
      P.furniture('sofa', 4, 7);
      P.furniture('bed', 1, 3);
      P.furniture('desk', 7, 3);
      P.furniture('shelf', 9, 3);
      P.furniture('fridge', 10, 3);
      P.furniture('table', 8, 6);
      P.furniture('chair', 9, 6);
      // klatka schodowa: schody w dół na końcu korytarza, drzwi sąsiadów
      P.obj(10, (lo) => {
        for (let i = 0; i < 5; i++) { lo.fillStyle = i % 2 ? '#7a7670' : '#8c8882'; lo.fillRect(10 * 16, 10 * 16 + i * 6, 32, 6); }
        lo.fillStyle = '#4a4640'; lo.fillRect(10 * 16, 10 * 16, 2, 30);
        lo.fillStyle = '#3a2a1e'; lo.fillRect(1 * 16, 10 * 16 - 2, 16, 4);
      });
      P.m.block(10, 10, 2, 2);
      return P.finish();
    },
    events() {
      return [
        look(4, 3, ['Telewizor. Kanał informacyjny. Czerwony pasek na dole ekranu.']),
        look(1, 3, ['Łóżko zaścielone pod linijkę. Marynarka na wieszaku obok — ta zapasowa, bez musztardy.']),
        look(7, 3, ['Biurko. Grzebień, wosk do wąsów, zdjęcie z Asherem i Blazerem z wakacji.']),
        look(10, 3, ['Lodówka. Pusta. Ostatni hot-dog został zjedzony przez Blazera.']),
      ];
    },
  },
};

// =============================================================================================
// start rozdziału i wczytywanie
// =============================================================================================
export async function onLoad3(g) {
  const f = g.state.flags;
  if (f.chapter2Done && !f.ch3) { await g.startChapter(3); return true; }
  if (f.ch3 && f.siege && !f.chapter3Done) { await startSiegeFromCheckpoint(g, f.siegeWave || 1); return true; }
  return false;
}

export async function chapter3(g) {
  g.unlock(3);
  g.state.chapter = 3;
  g.flag('ch3', true); g.flag('noSave', true); g.flag('seenStreet', true);
  g.state.hero = 'rudy';
  g.makePlayer();
  await card(g, 'ROZDZIAŁ 3', 'Martwa Lipowa');
  await rudyFlat(g);
}

// =============================================================================================
// mieszkanie Rudego: wiadomości w telewizji
// =============================================================================================
async function rudyFlat(g) {
  const p = player(g);
  await g.transfer('rudy_dom', 5, 5, 'up', { fade: false });
  g.tint = 'rgba(30,40,80,0.18)';
  g.world.updateCamera(g.viewW, g.viewH, true);
  g.fade.a = 1; await g.fadeIn(40);
  g.sound.sfx('alert');
  await g.say('Telewizor', null, 'Przerywamy program. Wiadomość z ostatniej chwili.');
  await g.say('Telewizor', null, 'Na osiedlu Lipowa doszło do serii pogryzień. Świadkowie mówią o ludziach, którzy… chodzą, mimo że nie żyją.');
  await g.say('Telewizor', null, 'Na nagraniu z monitoringu mężczyzna w czerwonej czapce gryzie listonosza. Listonosz po kilku minutach wstaje… i gryzie emeryta.');
  await g.say('Rudy', 'rudy_shock', 'Czerwona czapka… To ten menel spod monopolowego!');
  await g.say('Telewizor', null, 'Służby apelują: nie wychodźcie z domów. Nie zbliżajcie się do zarażonych. Powtarzam: NIE ZBLIŻAJCIE SIĘ DO ZARAŻONYCH.');
  g.sound.sfx('siren');
  await g.say('Telewizor', null, '…mówią na to… zombie. Prawdziwe zombie. Na Lipowej. Szzzz…');
  g.sound.sfx('buzz'); g.shake(2, 10);
  await g.balloon(p, 'alert');
  await g.say('Rudy', 'rudy_scared', 'Zombie. Na Lipowej. Na MOJEJ Lipowej.');
  await g.say('Rudy', 'rudy_serious', 'Asher… Asher śpi gdzieś na dworze! Na ławce, w krzakach, w kontenerze… Muszę go znaleźć!');
  // wybiega z mieszkania
  p.speed = 6;
  await g.move(p, 'd d d r d');
  g.sound.sfx('door');
  // potyka się o Ashera na wycieraczce
  const as = new Actor({ id: 'asher', x: 6, y: 10, dir: DIR.down, sheet: g.art.sheet('asher'), solid: false });
  as.pose = 'bench'; as.shadow = false;
  g.world.actors.push(as);
  p.through = true;
  g.sound.sfx('whoosh');
  g.jump(p, 8, 16);
  await g.move(p, 'd');
  p.through = false;
  g.sound.sfx('thud'); g.shake(6, 20);
  p.pose = 'down';
  await g.move(p, 'd');
  await g.wait(20);
  await g.say('Asher', 'asher_sleep', 'Mmmmordo… nie depcz… ja tu mieszkam. Od dzisiaj.');
  p.pose = null; p.dir = DIR.up;
  g.jump(p, 3, 10);
  await g.say('Rudy', 'rudy_angry', 'ASHER! Co ty robisz pod moimi drzwiami?!');
  as.pose = 'sit';
  await g.say('Asher', 'asher', 'Na ławce zrobiło się niebezpiecznie, mordo. Przyszedł do mnie taki jeden. Szary na twarzy. Śmierdział gorzej niż ja.');
  await g.say('Asher', 'asher_serious', 'Chwiał się, mruczał, wyciągał do mnie łapy… Myślałem, że to któryś z tych nieprzyzwoitych zalotników. Zboczeniec jakiś.');
  await g.say('Asher', 'asher_happy', 'No to mu wywaliłem po mordzie. Z główki. Padł jak worek kartofli.');
  await g.say('Rudy', 'rudy_scared', 'Asher… czy on cię ugryzł?');
  await g.say('Asher', 'asher', 'Nie, mordo. Ale chyba się obraził. Wstał po chwili i poszedł dalej, jakby nigdy nic.');
  await g.say('Rudy', 'rudy_serious', 'Słuchaj mnie. W telewizji mówią, że to zombie. Prawdziwe. Gryzą ludzi, a pogryzieni wstają i gryzą dalej.');
  as.pose = null; as.dir = DIR.up;
  await g.say('Asher', 'asher_shock', 'Zombie?! Mordo… to ja dałem z główki ZOMBIE?');
  await g.say('Asher', 'asher_happy', 'Wpiszę to do CV.');
  await g.say('Rudy', 'rudy_serious', 'Musimy się gdzieś schować. Gdzieś, gdzie jest wysoki płot, zamknięta furtka i ktoś, kto ma obsesję na punkcie porządku…');
  await g.say('Asher', 'asher_shock', '…');
  await g.say('Rudy', 'rudy_serious', 'Ryuki.');
  await g.say('Asher', 'asher', 'Ryuki.');
  await g.fadeOut(50);
  g.tint = null;
  await cellar(g);
}

// =============================================================================================
// piwnica: Ryuki uwalnia Blazera
// =============================================================================================
async function cellar(g) {
  g.state.hero = 'blazer';
  const p = g.makePlayer();
  await g.transfer('piwnica', 6, 5, 'up', { fade: false });
  p.pose = 'tied'; p.shadow = false;
  g.light = { x: 6 * T + 8, y: 4 * T + 6, r: 6, dark: 0.72, warm: 0.16, flicker: true };
  g.world.updateCamera(g.viewW, g.viewH, true);
  g.sound.music('kucyki');
  await g.fadeIn(40);
  await g.say('Telewizor', null, '♪ Przyjaźń to magia, przyjaźń to czaaar! ♪');
  await g.say('Blazer', 'blazer_sad', 'Sezon czwarty. Odcinek dziewiętnasty. Znam już wszystkie piosenki. Wszystkie.');
  g.sound.music(null);
  g.sound.sfx('growl'); g.shake(2, 20);
  await g.wait(30);
  await g.balloon(p, 'question');
  await g.say('Blazer', 'blazer_scared', 'Co to było? Za oknem coś… warczy.');
  g.sound.sfx('door');
  const r = new Actor({ id: 'ryuki', x: 1, y: 4, dir: DIR.right, sheet: g.art.sheet('ryuki'), speed: 3.4, through: true });
  r.pose = 'bat';
  g.world.actors.push(r);
  await g.move(r, 'r r r r');
  r.through = false; r.dir = DIR.right;
  await g.say('Ryuki', 'ryuki_scared', 'Blazer. Mamy problem.');
  await g.say('Blazer', 'blazer_sad', 'Jeśli to kolejny sezon kucyków, to wolę umrzeć.');
  await g.say('Ryuki', 'ryuki_scared', 'Możesz nie mieć wyboru. Na ulicy chodzą umarli. Gryzą ludzi. Widziałem przez okno, jak pani Halinka z warzywniaka gryzła pana Zdzisia.');
  await g.say('Blazer', 'blazer_shock', 'Umarli? Ryuki, ty też oglądasz za dużo bajek.');
  g.sound.sfx('growl'); g.shake(3, 18);
  await g.note('Coś uderza w okienko piwnicy. Szare palce przesuwają się po szybie.');
  await g.say('Blazer', 'blazer_scared', '…Dobra. Wierzę ci. Wierzę ci! Rozwiąż mnie!');
  r.pose = null;
  await g.say('Ryuki', 'ryuki_sus', 'Rozwiązuję cię. Nie dlatego, że ci wybaczyłem.');
  await g.say('Ryuki', 'ryuki_calm', 'Dlatego, że w razie czego potrzebuję kogoś, kto biega wolniej ode mnie.');
  g.sound.sfx('rustle');
  await g.note('Ryuki przecina sznur sekatorem.');
  p.pose = null; p.shadow = true; p.dir = DIR.down;
  g.jump(p, 4, 12);
  await g.say('Blazer', 'blazer_happy', 'Wolny! Ryuki… dzięki. Jesteś… prawdziwym przyjacielem.');
  await g.say('Ryuki', 'ryuki_sus', 'Nie przesadzaj. To kucyki przez ciebie przemawiają.');
  await g.say('Ryuki', 'ryuki_calm', 'Musimy zdobyć broń i zabezpieczyć moją posesję. Płot wytrzyma dużo, ale nie wszystko.');
  await g.say('Ryuki', 'ryuki_calm', 'W szopie w rogu ogrodu mam kije. Bejsbolowy, trzonek od grabi, kij od szczotki i hokejowy. Przynieś wszystkie.');
  await g.say('Blazer', 'blazer_sly', 'A strzelby nie masz?');
  await g.say('Ryuki', 'ryuki_angry', 'Jestem ogrodnikiem, nie szeryfem.');
  await g.fadeOut(40);
  g.light = null;
  await yard(g);
}

// =============================================================================================
// podwórko Ryukiego: kije z szopy, przybywają Rudy i Asher
// =============================================================================================
async function yard(g) {
  g.flag('yard', true);
  const p = player(g);
  await g.transfer('ulica', 31, 20, 'down', { fade: false });
  g.tint = NIGHT;
  const r = new Actor({ id: 'ryuki', x: 30, y: 20, dir: DIR.down, sheet: g.art.sheet('ryuki'), speed: 3.4 });
  g.world.actors.push(r);
  g.world.updateCamera(g.viewW, g.viewH, true);
  g.sound.music('zaraza');
  g.sound.amb('drone', 0.4);
  await g.fadeIn(40);
  await g.say('Ryuki', 'ryuki_calm', 'Szopa jest w prawym górnym rogu ogrodu. Ja sprawdzę furtkę.');
  r.through = true;
  g.move(r, 'l l l l l l l u u u', { wait: false });
  g.objective('Przynieś kije z szopy Ryukiego (prawy górny róg ogrodu).');
  p.dir = DIR.right;
}

/** Szopa: kije dla całej ekipy. */
export async function shedCh3(g) {
  if (g.hasItem('kije')) { await g.note('Szopa. Pusto. Został tylko sekator i worek nawozu.'); return; }
  if (!g.flag('yard')) return;
  g.sound.sfx('door');
  await g.note('W szopie, na ścianie z narzędziami, każde ma swój obrys. Brakuje tylko sekatora.');
  g.gainItem('kije');
  await g.note('Blazer zdejmuje cztery kije: bejsbolowy, hokejowy, trzonek od grabi i kij od szczotki.');
  await g.say('Blazer', 'blazer_sly', 'Kij od szczotki. W życiu nie trzymałem szczotki. Pora to zmienić.');
  await meeting(g);
}

async function meeting(g) {
  const p = player(g);
  const r = g.actor('ryuki');
  r.route = null; r.through = true; r.setPos(23, 16); r.dir = DIR.up; r.through = false;
  // krzyki zza furtki
  g.label(p, '?', 1.2);
  g.sound.sfx('alert');
  await g.say('???', null, 'PANIE RYUKI! OTWIERAJ PAN! PROSZĘ!');
  await g.fadeOut(20);
  p.setPos(24, 17); p.dir = DIR.up;
  const ru = new Actor({ id: 'rudy', x: 23, y: 13, dir: DIR.down, sheet: g.art.sheet('rudy'), speed: 4 });
  const as = new Actor({ id: 'asher', x: 22, y: 13, dir: DIR.down, sheet: g.art.sheet('asher_nb'), speed: 4 });
  g.world.actors.push(ru, as);
  g.world.camTarget = { rx: 23 * T, ry: 15 * T };
  g.world.updateCamera(g.viewW, g.viewH, true);
  await g.fadeIn(20);
  ru.dir = DIR.down; as.dir = DIR.down;
  await g.say('Rudy', 'rudy_scared', 'Panie Ryuki, to my! Rudy i Asher! Żywi! Na razie!');
  await g.say('Ryuki', 'ryuki_sus', 'Ugryzieni?');
  await g.say('Rudy', 'rudy_serious', 'Nie!');
  await g.say('Asher', 'asher_happy', 'Ja ugryzłem kanapkę. Czy to się liczy?');
  ru.dir = DIR.down;
  await g.say('Rudy', 'rudy_shock', 'Chwila… BLAZER?! Ty żyjesz? I jesteś tu? Z NIM?');
  await g.say('Blazer', 'blazer_sad', 'To długa historia. Była piwnica. Były kucyki. Nie chcę o tym mówić.');
  await g.say('Rudy', 'rudy_angry', 'Nadal jesteś mi winien hot-doga.');
  await g.say('Blazer', 'blazer_sly', 'Dopiszę do rachunku. Jak przeżyjemy.');
  await g.say('Asher', 'asher_happy', 'Mordo! Blazer! Tęskniłem! Masz coś do picia?');
  g.sound.sfx('growl');
  await g.note('Z końca ulicy dobiega przeciągłe, wielogłosowe charczenie.');
  await g.say('Ryuki', 'ryuki_angry', 'Do środka. SZYBKO.');
  g.sound.sfx('lock');
  const gate = g.actor('furtka');
  gate.imgFrame = 1; gate.solid = false; g.flag('gateOpen', true);
  ru.through = true; as.through = true;
  await Promise.all([g.move(ru, 'd d d d'), g.move(as, 'd d d r r d')]);
  ru.through = false; as.through = false;
  gate.imgFrame = 0; gate.solid = true; g.flag('gateOpen', false);
  g.sound.sfx('slam');
  ru.dir = DIR.up; as.dir = DIR.left; r.dir = DIR.down;
  await g.say('Ryuki', 'ryuki_calm', 'Słuchajcie. To jest moja posesja i będziemy jej bronić. Trzy słabe punkty.');
  await g.say('Ryuki', 'ryuki_calm', 'Furtka od ulicy: moja. Przerwa w płocie od zaułka, po zachodniej stronie: Rudy.');
  await g.say('Ryuki', 'ryuki_angry', 'Wschodni płot ma dziurę. Nowakowie mieli ją naprawić pół roku temu. Asher, ty tam.');
  await g.say('Asher', 'asher_serious', 'Dziura w płocie. Rozumiem. Ja całe życie jestem dziurą w płocie.');
  await g.say('Blazer', 'blazer', 'A ja?');
  await g.say('Ryuki', 'ryuki_sus', 'Ty biegasz tam, gdzie jest najgorzej. Jesteś największy. Będziesz tarczą.');
  await g.say('Blazer', 'blazer_shock', 'Hej!');
  g.sound.sfx('item');
  await g.note('Blazer rozdaje kije. Ryuki: bejsbolowy. Rudy: hokejowy. Asher: kij od szczotki. Blazer: trzonek od grabi.');
  await g.say('Asher', 'asher', 'Mordo, a jak zombie to kobieta? Też z główki?');
  await g.say('Rudy', 'rudy_angry', 'ASHER.');
  await g.say('Asher', 'asher_happy', 'Dobra, dobra. Kijem.');
  await g.say('Rudy', 'rudy_serious', 'Zbieramy się, jeszcze zanim zdążymy się bać. Na pozycje!');
  g.world.camTarget = null;
  g.loseItem && g.loseItem('kije');
  await startSiege(g, 1, true);
}

// =============================================================================================
// OBLĘŻENIE: 10 fal zombie
// =============================================================================================
const WAVES = 10;
const ENTRIES = {
  N: { out: [[23, 12], [22, 13], [24, 13], [21, 12], [25, 12]], gap: [23, 15], name: 'od ulicy' },
  W: { out: [[17, 24], [16, 23], [16, 25], [18, 22], [18, 26]], gap: [20, 24], name: 'od zaułka' },
  E: { out: [[42, 23], [43, 22], [43, 24], [42, 21], [42, 25]], gap: [40, 23], name: 'od wschodu' },
  W2: { out: [[17, 19], [16, 18], [18, 20]], gap: [20, 19], name: 'nowa dziura od zaułka' },
};
const HEROES = {
  ryuki: { name: 'Ryuki', sheet: 'ryuki', post: [23, 17], hp: 12, dmg: 2, cd: 0.8, leash: 5, miss: 0.05 },
  rudy: { name: 'Rudy', sheet: 'rudy', post: [21, 24], hp: 9, dmg: 1, cd: 0.55, leash: 5, miss: 0.08 },
  asher: { name: 'Asher', sheet: 'asher_nb', post: [39, 23], hp: 9, dmg: 1, cd: 0.65, leash: 5, miss: 0.2 },
};
const ZTYPES = {
  walker: { sheets: ['zombie_a', 'zombie_b', 'zombie_c'], hp: 3, speed: 1.35, dmg: 1, cd: 1.2 },
  runner: { sheets: ['zombie_c', 'zombie_a'], hp: 2, speed: 2.7, dmg: 1, cd: 1.0 },
  fat: { sheets: ['zombie_d'], hp: 7, speed: 0.95, dmg: 2, cd: 1.5 },
  boss: { sheets: ['zombie_menel'], hp: 16, speed: 1.5, dmg: 2, cd: 1.1 },
};

function waveList(n) {
  const sides = n >= 6 ? ['N', 'W', 'E', 'W2'] : ['N', 'W', 'E'];
  const out = [];
  const walkers = 3 + n * 2, runners = n >= 3 ? Math.floor((n - 1) / 2) : 0, fats = n >= 5 ? Math.floor((n - 3) / 2) : 0;
  for (let i = 0; i < walkers; i++) out.push('walker');
  for (let i = 0; i < runners; i++) out.splice(Math.floor(Math.random() * out.length), 0, 'runner');
  for (let i = 0; i < fats; i++) out.splice(Math.floor(out.length * (0.4 + Math.random() * 0.6)), 0, 'fat');
  if (n === WAVES) out.push('boss');
  return out.map((type, i) => ({ type, side: n === 1 ? 'N' : sides[(i + n) % sides.length] }));
}

/** Odtworzenie podwórka i drużyny (start oblężenia albo powtórka fali). */
function setupYard(g, wave) {
  const p = player(g);
  const map = g.world.map;
  // dziury w płocie
  map.free(40, 23); map.free(20, 24);
  if (wave >= 6) map.free(20, 19);
  map.special.delete(map.idx(20, 24));
  // usuń stare postacie walki
  g.world.actors = g.world.actors.filter((a) => !a.data.siege && !['ryuki', 'rudy', 'asher'].includes(a.id));
  const gate = g.actor('furtka');
  if (gate) { gate.imgFrame = 1; gate.solid = false; }
  const heroes = [];
  for (const [id, H] of Object.entries(HEROES)) {
    const a = new Actor({ id, x: H.post[0], y: H.post[1], dir: DIR.down, sheet: g.art.sheet(H.sheet), speed: 3.6 });
    Object.assign(a.data, { siege: true, hero: true, def: H, hp: H.hp, maxHp: H.hp, cd: 0, down: false, update: null });
    a.update = heroAI;
    heroes.push(a);
    g.world.actors.push(a);
  }
  p.setPos(30, 21); p.dir = DIR.up; p.pose = null; p.opacity = 1;
  return heroes;
}

async function startSiege(g, wave, first = false) {
  g.flag('siege', true);
  g.flag('siegeWave', wave);
  setupYard(g, wave);
  g.saveGame(true);
  g.tint = NIGHT;
  g.hearts = { n: 8, max: 8 };
  const S = g.siege = { wave, phase: 'break', t: first ? 2.5 : 1.5, queue: [], spawnT: 0, kills: 0, total: 0, bits: [], bloods: [], msg: null };
  g.world.actors.push(new Actor({ id: 'oblezenie', x: 0, y: 0, visible: false, solid: false, update: (a, dt, gg) => siegeTick(gg, dt) }));
  g.world.overlays.push((gg, cx, cy) => drawGround(g, gg, cx, cy));
  g.world.overlaysTop.push((gg, cx, cy) => drawTop(g, gg, cx, cy));
  g.hudExtra = (G, W, H, u) => drawSiegeHud(g, G, W, H, u);
  g.onAttack = () => playerAttack(g);
  g.sound.music('zaraza');
  g.sound.amb('drone', 0.5);
  if (first) g.toast('A: uderz kijem (Blazer). Przeżyj 10 fal zombie!', 260);
  g.objective(`Przetrwaj 10 fal zombie. Fala ${wave}/${WAVES}.`);
  S.announce = true;
}

/** Wczytanie zapisu w trakcie oblężenia: od razu na podwórko, od zapisanej fali. */
async function startSiegeFromCheckpoint(g, wave) {
  g.state.hero = 'blazer';
  const p = g.makePlayer();
  g.gainItem('kije', true);
  g.flag('yard', true); g.flag('ch3', true); g.flag('seenStreet', true); g.flag('noSave', true);
  g.state.chapter = 3;
  await g.transfer('ulica', 30, 21, 'up', { fade: false });
  p.dir = DIR.up;
  await startSiege(g, wave);
  g.world.updateCamera(g.viewW, g.viewH, true);
  g.fade.a = 1; await g.fadeIn(30);
  g.toast(`Wznowiono od fali ${wave}.`, 160);
}

/** Powtórka fali po przegranej. */
export async function retrySiege(g) {
  const wave = g.flag('siegeWave') || 1;
  g.mapCache = {};
  g.world.overlays = []; g.world.overlaysTop = [];
  g.siege = null;
  await startSiegeFromCheckpoint(g, wave);
}

function heroes(g) { return g.world.actors.filter((a) => a.data.hero && !a.data.down); }
function zombies(g) { return g.world.actors.filter((a) => a.data.zombie && !a.data.dead); }
const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

function siegeTick(g, dt) {
  const S = g.siege;
  if (!S || S.over) return;
  const p = player(g);
  // efekty
  for (const a of g.world.actors) { if (a.hurt > 0) a.hurt -= dt; if (a.data.swing > 0) a.data.swing -= dt; }
  for (const b of S.bits) { b.t += dt; b.x += b.vx * dt; b.y += b.vy * dt; b.vy += 160 * dt; }
  S.bits = S.bits.filter((b) => b.t < b.life);
  for (const b of S.bloods) b.t += dt;
  if (S.bloods.length > 60) S.bloods.shift();
  if (p.data.cd > 0) p.data.cd -= dt;
  if (p.data.iframe > 0) p.data.iframe -= dt;
  if (g.busy || g.windows.length) return;
  // znikanie pokonanych
  for (const z of g.world.actors.filter((a) => a.data.dead)) { z.opacity -= dt * 2; if (z.opacity <= 0) z.data.remove = true; }
  g.world.actors = g.world.actors.filter((a) => !a.data.remove);
  if (S.phase === 'break') {
    S.t -= dt;
    if (S.announce && S.t < 1.2) {
      S.announce = false;
      g.sound.sfx('sting');
      S.msg = { text: S.wave === WAVES ? 'OSTATNIA FALA' : `FALA ${S.wave}`, sub: S.wave >= 6 && S.wave === 6 ? 'Zombie wyłamały nową dziurę od zaułka!' : S.wave === WAVES ? 'Coś w czerwonej czapce idzie od ulicy…' : '', t: 0 };
      if (S.wave === 6) { g.world.map.free(20, 19); g.shake(5, 20); g.sound.sfx('crash'); }
    }
    if (S.t <= 0) {
      S.phase = 'fight';
      S.queue = waveList(S.wave);
      S.total = S.queue.length;
      S.spawnT = 0.3;
    }
  } else if (S.phase === 'fight') {
    S.spawnT -= dt;
    if (S.queue.length && S.spawnT <= 0) {
      const next = S.queue[0];
      if (spawn(g, next)) { S.queue.shift(); S.spawnT = Math.max(0.55, 1.6 - S.wave * 0.1) * (0.7 + Math.random() * 0.6); }
      else S.spawnT = 0.3;
    }
    if (!S.queue.length && !zombies(g).length) waveCleared(g);
  }
  if (S.msg) { S.msg.t += dt; if (S.msg.t > 3.2) S.msg = null; }
}

function spawn(g, { type, side }) {
  const E = ENTRIES[side], Z = ZTYPES[type];
  const spot = E.out.find(([x, y]) => g.world.canEnter({ through: false }, x, y) && !g.world.actorAt(x, y));
  if (!spot) return false;
  const sheet = Z.sheets[Math.floor(Math.random() * Z.sheets.length)];
  const S = g.siege;
  const bonus = S.wave >= 8 ? 2 : S.wave >= 5 ? 1 : 0;
  const z = new Actor({ x: spot[0], y: spot[1], dir: DIR.down, sheet: g.art.sheet(sheet), speed: Z.speed * (1 + S.wave * 0.035) * (0.9 + Math.random() * 0.2) });
  Object.assign(z.data, { siege: true, zombie: true, type, hp: Z.hp + (type === 'boss' ? 0 : bonus), maxHp: Z.hp + (type === 'boss' ? 0 : bonus), cd: 0.5 + Math.random(), dmg: Z.dmg, cdMax: Z.cd, stun: 0 });
  z.update = zombieAI;
  if (type === 'boss') { z.label = { text: 'PACJENT ZERO', t: 0, dur: 4, col: '#ff6b6b' }; g.sound.sfx('roar'); }
  else if (Math.random() < 0.35) g.sound.sfx('groan');
  g.world.actors.push(z);
  return true;
}

// ---------------------------------------------------------------------------------------------
// sztuczna inteligencja
// ---------------------------------------------------------------------------------------------
function blockedFor(g, self, target) {
  const occ = new Set();
  for (const a of g.world.actors) {
    if (a === self || a === target || !a.solid || a.through || !a.visible || a.data.dead) continue;
    occ.add(a.y * 1000 + a.x);
    if (a.moving) occ.add(a.fromY * 1000 + a.fromX);
  }
  const m = g.world.map;
  return (x, y) => m.isSolid(x, y, self) || occ.has(y * 1000 + x);
}
function stepToward(g, a, tx, ty) {
  const m = g.world.map;
  let d = firstStep(m.w, m.h, a.x, a.y, tx, ty, blockedFor(g, a, null), 2400);
  if (d < 0) {
    // bez drogi (np. korek przy dziurze): krok zachłanny
    const dx = Math.sign(tx - a.x), dy = Math.sign(ty - a.y);
    const opts = Math.abs(tx - a.x) > Math.abs(ty - a.y) ? [dx ? (dx > 0 ? DIR.right : DIR.left) : -1, dy ? (dy > 0 ? DIR.down : DIR.up) : -1] : [dy ? (dy > 0 ? DIR.down : DIR.up) : -1, dx ? (dx > 0 ? DIR.right : DIR.left) : -1];
    d = opts.find((o) => o >= 0 && g.world.canEnter(a, a.x + DX[o], a.y + DY[o])) ?? -1;
  }
  if (d >= 0 && g.world.canEnter(a, a.x + DX[d], a.y + DY[d])) { a.startMove(d); return true; }
  return false;
}
function faceDir(a, b) {
  const dx = b.x - a.x, dy = b.y - a.y;
  if (Math.abs(dx) >= Math.abs(dy) && dx) return dx > 0 ? DIR.right : DIR.left;
  return dy > 0 ? DIR.down : DIR.up;
}

function zombieAI(z, dt, g) {
  const S = g.siege;
  if (!S || S.over || z.data.dead || g.busy || g.windows.length) return;
  z.data.cd -= dt; z.data.stun -= dt;
  z.bob = Math.round(Math.sin(g.frame / 9 + z.uid) * 0.6);
  if (z.moving || z.data.stun > 0) return;
  // cel: najbliższy żywy bohater (gracz też)
  const p = player(g);
  const targets = [p, ...heroes(g)].filter((h) => h && h.visible && !h.data.down);
  let best = null, bd = 1e9;
  for (const h of targets) { const d = dist(z, h) + (h === p ? -1 : 0); if (d < bd) { bd = d; best = h; } }
  if (!best) return;
  if (dist(z, best) === 1 && !best.moving) {
    z.dir = faceDir(z, best);
    if (z.data.cd <= 0) { z.data.cd = z.data.cdMax; zombieHit(g, z, best); }
    return;
  }
  // co kilka kroków przelicz drogę; między krokami dostosuj prędkość
  stepToward(g, z, best.x, best.y);
}

function zombieHit(g, z, h) {
  const S = g.siege, p = player(g);
  g.jump(z, 3, 8);
  g.sound.sfx('bite');
  blood(g, h.rx + 8, h.ry - 4, 6);
  h.hurt = 0.25;
  if (h === p) {
    if (S.god || p.data.iframe > 0) return;
    p.data.iframe = 0.7;
    g.hearts.n = Math.max(0, g.hearts.n - z.data.dmg);
    g.shake(5, 14); g.flash('rgba(255,30,30,0.4)', 10);
    g.label(p, ['AŁA!', 'ZEJDŹ ZE MNIE!', 'NIE GRYŹ!', 'MOJE SADŁO!'][Math.floor(Math.random() * 4)], 1, '#ff8080');
    if (g.hearts.n <= 0) blazerDown(g);
    return;
  }
  h.data.hp -= z.data.dmg;
  if (h.data.hp <= 0) {
    h.data.down = true; h.solid = false; h.opacity = 0.5;
    g.label(h, 'POWALONY!', 2, '#ff8080');
    g.sound.sfx('thud');
    if (h.id === 'rudy') h.pose = 'down';
  }
}

function heroAI(a, dt, g) {
  const S = g.siege;
  if (!S || S.over || g.busy || g.windows.length) return;
  const D = a.data, H = D.def;
  if (D.cd > 0) D.cd -= dt;
  if (D.down || a.moving) return;
  if (a.pose && a.pose.startsWith('hit') && D.cd < H.cd - 0.25) a.pose = null;
  // najbliższy zombie w zasięgu posterunku
  let best = null, bd = 1e9;
  for (const z of zombies(g)) {
    const dp = Math.abs(z.x - H.post[0]) + Math.abs(z.y - H.post[1]);
    if (dp > H.leash + 2) continue;
    const d = dist(a, z);
    if (d < bd) { bd = d; best = z; }
  }
  if (best && bd === 1) {
    a.dir = faceDir(a, best);
    if (D.cd <= 0) { D.cd = H.cd * (0.85 + Math.random() * 0.3); heroHit(g, a, best, H.dmg, Math.random() < H.miss); }
    return;
  }
  if (best) {
    const dp = Math.abs(a.x - H.post[0]) + Math.abs(a.y - H.post[1]);
    if (dp < H.leash) { if (stepToward(g, a, best.x, best.y)) return; }
  }
  if (a.x !== H.post[0] || a.y !== H.post[1]) stepToward(g, a, H.post[0], H.post[1]);
  else if (!best) a.dir = DIR.down;
}

function heroHit(g, a, z, dmg, miss) {
  a.data.swing = 0.22;
  if (a.id === 'ryuki') a.pose = a.dir === DIR.left ? 'hitL' : a.dir === DIR.right ? 'hitR' : null;
  g.sound.sfx('whoosh');
  if (miss) { g.label(a, a.id === 'asher' ? 'HIK! PUDŁO' : 'PUDŁO', 0.8, '#ffffff'); return; }
  damageZombie(g, z, dmg, a);
}

function playerAttack(g) {
  const S = g.siege, p = player(g);
  if (!S || S.over || p.data.cd > 0) return;
  p.data.cd = 0.36;
  // cel: zombie przed Blazerem albo dowolny przylegający (obraca się do niego)
  const fx = p.x + DX[p.dir], fy = p.y + DY[p.dir];
  let z = zombies(g).find((a) => a.x === fx && a.y === fy);
  if (!z) { z = zombies(g).find((a) => dist(a, p) === 1); if (z) p.dir = faceDir(p, z); }
  p.data.swing = 0.2;
  g.sound.sfx('whoosh');
  if (z) damageZombie(g, z, 2, p);
}

function damageZombie(g, z, dmg, from) {
  const S = g.siege;
  z.data.hp -= dmg;
  z.hurt = 0.18;
  g.sound.sfx('bonk');
  blood(g, z.rx + 8, z.ry - 6, 5);
  // odrzut o pole, jeśli jest miejsce
  const d = faceDir(from, z);
  if (!z.moving && z.data.type !== 'boss' && z.data.type !== 'fat' && g.world.canEnter(z, z.x + DX[d], z.y + DY[d])) {
    const sp = z.speed; z.speed = 7; z.startMove(d); z.dir = (d + 0) % 4; z.data.restore = sp;
    setTimeout(() => { if (z.data.restore) { z.speed = z.data.restore; z.data.restore = 0; } }, 180);
  }
  z.dir = faceDir(z, from);
  z.data.stun = 0.35;
  if (z.data.hp <= 0) {
    z.data.dead = true; z.solid = false; z.label = null;
    S.kills++;
    g.sound.sfx('squish');
    blood(g, z.rx + 8, z.ry, 10);
    S.bloods.push({ x: z.x * T + 8, y: z.y * T + 13, r: 3 + Math.random() * 3, t: 0 });
    if (z.data.type === 'boss') { g.shake(8, 30); g.flash('rgba(255,255,255,0.6)', 10); }
  }
}

function blood(g, x, y, n) {
  const S = g.siege;
  if (!S) return;
  for (let i = 0; i < n; i++) S.bits.push({ x, y, vx: (Math.random() - 0.5) * 80, vy: -40 - Math.random() * 60, t: 0, life: 0.5 + Math.random() * 0.3 });
}

function waveCleared(g) {
  const S = g.siege;
  if (S.wave >= WAVES) { S.over = true; g.cutscene(() => ending(g)); return; }
  S.wave++;
  g.flag('siegeWave', S.wave);
  S.phase = 'break'; S.t = 5; S.announce = true;
  g.hearts.n = Math.min(g.hearts.max, g.hearts.n + 3);
  for (const h of g.world.actors.filter((a) => a.data.hero)) {
    if (h.data.down) { h.data.down = false; h.solid = true; h.opacity = 1; h.pose = null; g.label(h, 'WSTAJĘ!', 1.2, '#a8ffb0'); }
    h.data.hp = h.data.maxHp;
  }
  g.sound.sfx('save');
  g.toast(`Fala ${S.wave - 1} odparta! Następna za chwilę…`, 200);
  g.objective(`Przetrwaj 10 fal zombie. Fala ${S.wave}/${WAVES}.`);
  const lines = {
    2: ['Asher', 'asher_happy', 'Mordo! Kij od szczotki to jednak broń!'],
    3: ['Rudy', 'rudy_serious', 'Biegacze! Uważajcie na tych szybkich!'],
    4: ['Ryuki', 'ryuki_angry', 'Nie deptać grządek! Nawet w trakcie apokalipsy!'],
    5: ['Blazer', 'blazer_scared', 'Ten gruby jest grubszy ode mnie! To niesprawiedliwe!'],
    6: ['Ryuki', 'ryuki_furious', 'Wyłamali mi płot od zaułka! MÓJ PŁOT!'],
    7: ['Asher', 'asher_drunk', 'Mordo… ja już nie wiem, czy to zombie, czy ja się chwieję.'],
    8: ['Rudy', 'rudy_hurt', 'Marynarka… znowu… cała we krwi… Zero szacunku dla tweedu.'],
    9: ['Blazer', 'blazer', 'Ryuki, jak przeżyjemy, oddam ci końcówkę. Słowo.'],
    10: ['Ryuki', 'ryuki_scared', 'Ostatnia fala. Słyszycie? Coś ciężkiego idzie od ulicy…'],
  };
  const l = lines[S.wave];
  if (l) g.cutscene(async () => { await g.wait(40); await g.say(l[0], l[1], l[2]); });
}

async function blazerDown(g) {
  const S = g.siege;
  S.over = true;
  g.cutscene(async () => {
    const p = player(g);
    g.sound.music(null);
    g.sound.sfx('scream');
    p.pose = 'ko';
    await g.wait(50);
    await g.fadeOut(40, '#2a0000');
    g.hearts = null; g.hudExtra = null; g.onAttack = null; g.siege = null;
    g.sound.amb(null);
    g.fade.a = 0; g.fade.target = 0;
    g.gameOver(`Zombie dopadły Blazera na fali ${S.wave}. Ryuki do końca krzyczał, żeby nie deptać grządek.`, 'ZJEDZONY!');
  });
}

// ---------------------------------------------------------------------------------------------
// rysowanie oblężenia
// ---------------------------------------------------------------------------------------------
function drawGround(g, gg, cx, cy) {
  const S = g.siege;
  // wyłamane dziury w płocie
  const holes = [[40, 23]];
  if (g.world.map && !g.world.map.isSolid(20, 19) && (S ? S.wave >= 6 : false)) holes.push([20, 19]);
  for (const [x, y] of holes) {
    const X = x * T - cx, Y = y * T - cy;
    gg.fillStyle = '#3a5a2a'; gg.fillRect(X, Y - 8, T, T + 8);
    gg.fillStyle = '#6a5038'; gg.fillRect(X + 1, Y + 6, 3, 9); gg.fillRect(X + 12, Y + 2, 3, 13);
    gg.fillStyle = '#4a3828'; gg.fillRect(X + 4, Y + 12, 8, 2);
  }
  if (!S) return;
  for (const b of S.bloods) { gg.fillStyle = 'rgba(110,10,16,0.75)'; gg.beginPath(); gg.ellipse(b.x - cx, b.y - cy, b.r, b.r * 0.55, 0, 0, 7); gg.fill(); }
}
function drawTop(g, gg, cx, cy) {
  const S = g.siege;
  // kije w zamachu
  for (const a of g.world.actors) {
    if (!(a.data.swing > 0) || a.data.dead) continue;
    if (a.id === 'ryuki' && a.pose) continue;
    const k = 1 - a.data.swing / 0.22;
    const base = a.dir === DIR.up ? -Math.PI / 2 : a.dir === DIR.down ? Math.PI / 2 : a.dir === DIR.left ? Math.PI : 0;
    const ang = base - 1.2 + k * 2.4;
    const hx = a.rx - cx + 8 + DX[a.dir] * 3, hy = a.ry - cy + T - (a.sheet ? (a.sheet.dh || 32) * 0.5 : 14);
    const ex = hx + Math.cos(ang) * 15, ey = hy + Math.sin(ang) * 15;
    gg.lineCap = 'round';
    gg.strokeStyle = '#1a1008'; gg.lineWidth = 3.4; gg.beginPath(); gg.moveTo(hx, hy); gg.lineTo(ex, ey); gg.stroke();
    gg.strokeStyle = a.isPlayer ? '#c8a060' : a.id === 'rudy' ? '#d8c8a0' : a.id === 'asher' ? '#e0d040' : '#c89a5a'; gg.lineWidth = 1.8; gg.beginPath(); gg.moveTo(hx, hy); gg.lineTo(ex, ey); gg.stroke();
    // smuga ruchu
    gg.strokeStyle = 'rgba(255,255,255,0.35)'; gg.lineWidth = 1; gg.beginPath(); gg.arc(hx, hy, 15, base - 1.2, ang); gg.stroke();
  }
  if (!S) return;
  // paski zdrowia
  for (const a of g.world.actors) {
    const D = a.data;
    if (!(D.hero || (D.zombie && !D.dead && D.hp < D.maxHp))) continue;
    const w = 14, X = Math.round(a.rx - cx + 1), Y = Math.round(a.ry - cy + T - (a.sheet.dh || 32) - 4);
    gg.fillStyle = 'rgba(0,0,0,0.6)'; gg.fillRect(X, Y, w + 2, 3);
    const f = Math.max(0, D.hp / D.maxHp);
    gg.fillStyle = D.hero ? (D.down ? '#666' : '#5ad06a') : '#e04040'; gg.fillRect(X + 1, Y + 1, Math.round(w * (D.down ? 1 : f)), 1);
  }
  for (const b of S.bits) { gg.fillStyle = `rgba(150,10,20,${1 - b.t / b.life})`; gg.fillRect(Math.round(b.x - cx), Math.round(b.y - cy), 1.5, 1.5); }
}
function drawSiegeHud(g, G, W, H, u) {
  const S = g.siege;
  if (!S) return;
  const size = Math.round(Math.min(H * 0.045, 18 * u));
  G.font = `bold ${size}px sans-serif`; G.textAlign = 'center';
  const alive = zombies(g).length + S.queue.length;
  const txt = S.phase === 'break' ? `FALA ${S.wave}/${WAVES} — przygotuj się` : `FALA ${S.wave}/${WAVES}   •   zombie: ${alive}`;
  G.lineWidth = 4; G.strokeStyle = '#000'; G.strokeText(txt, W / 2, H - 16 * u); G.fillStyle = '#ffe8a3'; G.fillText(txt, W / 2, H - 16 * u);
  // drużyna
  G.textAlign = 'left'; G.font = `bold ${Math.round(size * 0.72)}px sans-serif`;
  let y = H * 0.2;
  for (const a of g.world.actors.filter((x) => x.data.hero)) {
    const D = a.data;
    const t = `${D.def.name} ${D.down ? '(powalony)' : '♥'.repeat(Math.ceil(D.hp / 3))}`;
    G.strokeText(t, 12 * u, y); G.fillStyle = D.down ? '#aaa' : '#a8ffb0'; G.fillText(t, 12 * u, y);
    y += size * 0.95;
  }
  if (S.msg) {
    const a = Math.min(1, S.msg.t / 0.3, (3.2 - S.msg.t) / 0.5);
    G.globalAlpha = Math.max(0, a); G.textAlign = 'center';
    const big = Math.round(Math.min(H * 0.12, W * 0.08));
    G.font = `bold ${big}px Impact, sans-serif`; G.lineWidth = 8; G.strokeText(S.msg.text, W / 2, H * 0.42); G.fillStyle = '#d0202a'; G.fillText(S.msg.text, W / 2, H * 0.42);
    if (S.msg.sub) { G.font = `bold ${Math.round(big * 0.32)}px sans-serif`; G.lineWidth = 4; G.strokeText(S.msg.sub, W / 2, H * 0.42 + big * 0.6); G.fillStyle = '#fff'; G.fillText(S.msg.sub, W / 2, H * 0.42 + big * 0.6); }
    G.globalAlpha = 1;
  }
  G.textAlign = 'left';
}

// =============================================================================================
// FINAŁ: Ryuki ugryziony, reszta ucieka
// =============================================================================================
function focusOn(g, a) {
  const cam = g.world.cam;
  g.camFocus = { x: Math.max(0, Math.min(1, (a.rx + 8 - cam.x) / g.viewW)), y: Math.max(0, Math.min(1, (a.ry - 6 - cam.y) / g.viewH)) };
}
async function ending(g) {
  const p = player(g);
  const S = g.siege;
  g.hudExtra = null; g.onAttack = null; g.hearts = null;
  g.flag('siege', false);
  g.world.actors = g.world.actors.filter((a) => !a.data.zombie);
  S.bits = []; 
  const r = g.actor('ryuki'), ru = g.actor('rudy'), as = g.actor('asher');
  for (const h of [r, ru, as]) { h.update = null; h.data.down = false; h.opacity = 1; h.pose = null; h.solid = true; h.route = null; }
  g.sound.music(null);
  g.sound.amb('drone', 0.2);
  await g.wait(40);
  // zbiórka
  ru.through = as.through = r.through = true;
  ru.setPos(29, 21); as.setPos(31, 21); r.setPos(30, 20); p.setPos(30, 22);
  ru.through = as.through = r.through = false;
  ru.dir = DIR.right; as.dir = DIR.left; r.dir = DIR.down; p.dir = DIR.up;
  g.world.camTarget = { rx: 30 * T, ry: 20 * T };
  await g.say('Asher', 'asher_shock', 'Mordo… to już? To była dziesiąta?');
  await g.say('Rudy', 'rudy_happy', 'Chyba… chyba przeżyliśmy.');
  await g.say('Blazer', 'blazer_happy', 'PRZEŻYLIŚMY! Ryuki, twój płot to legenda!');
  await g.say('Ryuki', 'ryuki_calm', 'Trzeba zabić furtkę deskami, zanim przyjdzie następna fala. Zostańcie tu.');
  // Ryuki idzie do furtki
  r.through = true; r.speed = 3;
  g.world.camTarget = r;
  await g.move(r, 'l l l l l l l u u u');
  r.through = false; r.dir = DIR.up;
  await g.wait(30);
  // horda
  g.sound.amb('drone', 1);
  g.sound.sfx('groan');
  g.cinebars = 0; g.tween(g, 'cinebars', 1, 40);
  const horde = [];
  const spots = [[23, 13], [22, 13], [24, 13], [21, 12], [25, 12], [23, 12], [22, 11], [24, 11], [20, 13], [26, 13]];
  for (const [i, [x, y]] of spots.entries()) {
    const z = new Actor({ x, y, dir: DIR.down, sheet: g.art.sheet(['zombie_a', 'zombie_b', 'zombie_c', 'zombie_d'][i % 4]), speed: 2.6 });
    z.data.siege = true; z.opacity = 0;
    horde.push(z); g.world.actors.push(z);
    g.tween(z, 'opacity', 1, 30);
  }
  await g.wait(30);
  await g.balloon(r, 'alert');
  g.sound.sfx('roar');
  await g.say('Ryuki', 'ryuki_scared', 'O nie. Nie, nie, nie. Jest ich za dużo…');
  // pierwszy wpada przez furtkę: Ryuki odbija
  const z0 = horde[0];
  await g.move(z0, 'd');
  r.pose = 'bat'; g.sound.sfx('whoosh'); r.data.swing = 0.22;
  g.sound.sfx('bonk'); g.shake(4, 12); z0.hurt = 0.3;
  z0.through = true; await g.move(z0, 'u'); z0.through = false;
  await g.say('Ryuki', 'ryuki_furious', 'WYNOCHA Z MOJEGO TRAWNIKA!');
  // zwolnione tempo: drugi łapie go od tyłu przez płot
  g.timeScale = 0.35;
  focusOn(g, r);
  g.tween(g, 'camZoom', 2.2, 50);
  g.sound.sfx('heart');
  const z1 = horde[1], z2 = horde[2];
  z1.through = z2.through = true;
  g.move(z1, 'd r', { wait: false });
  await g.move(z2, 'd l');
  z1.through = z2.through = false;
  r.pose = 'grab';
  g.sound.sfx('bite'); g.sound.sfx('scream');
  g.flash('rgba(200,0,10,0.75)', 16); g.shake(9, 30);
  if (!S.bits) S.bits = [];
  g.siege = S; S.over = true;
  for (let i = 0; i < 3; i++) blood(g, r.rx + 8, r.ry - 8, 12);
  await g.wait(30);
  g.timeScale = 1;
  await g.say('Ryuki', 'ryuki_scared', 'AAAAAAAA!!! UGRYZŁ MNIE! W KARK!');
  // reszta hordy rzuca się na Ryukiego
  const ring = [[22, 16], [24, 16], [23, 17], [22, 17], [24, 17]];
  for (let i = 3; i < 8; i++) { const z = horde[i]; const [x, y] = ring[i - 3]; z.through = true; z.setPos(x, y - 3); g.tween(z, 'ry', y * T, 20).then(() => { z.setPos(x, y); }); }
  await g.wait(24);
  for (let i = 0; i < 6; i++) { g.sound.sfx(i % 2 ? 'chomp' : 'bite'); blood(g, r.rx + 8, r.ry - 6, 8); g.shake(4, 10); for (const z of horde.slice(1, 8)) g.jump(z, 3, 8); await g.wait(10); }
  g.camZoom = 1.4; focusOn(g, r);
  await g.say('Ryuki', 'ryuki_scared', 'UCIEKAJCIE! Przez dziurę we wschodnim płocie! JUŻ!');
  g.world.camTarget = p;
  g.camZoom = 1; g.camFocus = null;
  p.dir = DIR.up;
  await g.say('Blazer', 'blazer_shock', 'RYUKI!!! Trzymaj się, idę po ciebie!');
  ru.through = true; await g.move(ru, 'd'); ru.through = false; ru.dir = DIR.left;
  await g.say('Rudy', 'rudy_scared', 'Blazer, NIE! Już mu nie pomożesz! Jest ich za dużo!');
  await g.say('Blazer', 'blazer_sad', 'Ale on… on mnie rozwiązał… puszczał mi kucyki… on był…');
  focusOn(g, r); g.camZoom = 1.8;
  await g.say('Ryuki', 'ryuki_scared', 'Blazer… podlewaj… moje pomidory… Rano i wieczorem… Nie… za dużo…');
  await g.say('Ryuki', 'ryuki_calm', 'A końcówkę… zatrzymaj. Należy… do… ciebie.');
  g.camZoom = 1; g.camFocus = null;
  r.opacity = 0.4;
  g.sound.sfx('roar');
  await g.say('Asher', 'asher_shock', 'MORDO, BIEGIEM!');
  // ucieczka przez dziurę we wschodnim płocie
  g.sound.music('poscig');
  for (const h of [p, ru, as]) { h.through = true; h.speed = 5.5; }
  g.world.camTarget = p;
  await Promise.all([
    g.move(p, 'r r r r r r r r d r r r'),
    g.move(ru, 'r r r r r r r r r r d d r r r r'),
    g.move(as, 'r r r r r r r r d d r r r r'),
  ]);
  await g.fadeOut(60);
  g.sound.music(null); g.sound.amb(null);
  g.cinebars = 0; g.tint = null; g.siege = null; g.world.overlays = []; g.world.overlaysTop = [];
  g.flag('chapter3Done', true); g.flag('noSave', false);
  g.saveGame(true);
  g.credits([
    { text: 'KONIEC ROZDZIAŁU 3', size: 1.5, col: '#ffe8a3', gap: 2.4 },
    { text: 'Martwa Lipowa', size: 1, col: '#c9d3f2', gap: 3 },
    { logo: true, size: 1.3 },
    { text: 'Ryuki został po drugiej stronie płotu.', size: 1.1 },
    { text: 'Jego pomidory czekają na podlewanie.', size: 0.9, bold: false, gap: 3 },
    { text: 'Postacie', size: 0.8, col: '#9fb0dd' },
    { text: 'Blazer – wolny, gruby, z trzonkiem od grabi', size: 0.9, bold: false },
    { text: 'Rudy – wciąż czeka na swojego hot-doga', size: 0.9, bold: false },
    { text: 'Asher – dał z główki zombie (i jest z tego dumny)', size: 0.9, bold: false },
    { text: 'Ryuki – ogrodnik, który bronił płotu do końca', size: 0.9, bold: false },
    { text: 'Pacjent zero – menel w czerwonej czapce', size: 0.9, bold: false, gap: 3 },
    { text: 'Dziękujemy za grę!', size: 1.1, col: '#ffe8a3' },
  ]);
}

// =============================================================================================
// zdarzenia ulicy w rozdziale 3
// =============================================================================================
export function ulicaCh3(g, map) {
  const A = g.art;
  map.special.delete(map.idx(20, 24));
  const open = !!g.flag('gateOpen') || !!g.flag('siege');
  const gate = new Actor({ id: 'furtka', x: 23, y: 15, img: A.obj('gate'), solid: !open });
  gate.imgFrame = open ? 1 : 0;
  const list = [
    gate,
    new Actor({ id: 'szopa', x: 38, y: 18, trigger: 'touch', visible: false, solid: false, run: shedCh3 }),
    new Actor({ id: 'drzwiRyukiego', x: 31, y: 19, trigger: 'touch', visible: false, solid: false, run: async (gg) => { await gg.note('Drzwi do domu Ryukiego. Nie ma czasu na zwiedzanie.'); const p = player(gg); if (p.y === 19) await gg.move(p, 'd'); } }),
  ];
  for (const [x, y] of [[30, 24], [32, 25], [31, 26]]) list.push(new Actor({ x, y, img: A.obj('koi'), through: true, solid: false, priority: 'below', speed: 0.8, update: g.story.koiAI }));
  return list;
}
