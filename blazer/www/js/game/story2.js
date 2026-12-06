// Fabuła rozdziału 2 „Zbyszek urósł”: Blazer w piwnicy Ryukiego (tortura kucykami), Rudy wstaje
// z chodnika, Ryuki z Rudym wyważają drzwi Blazera, zmutowany Zbyszek pożera Ryukiego, Rudy budzi
// Ashera i razem szukają sposobu na roślinę: klucze, dziennik ogrodnika, składniki mikstury
// ANTY-WZROST, walka w zdewastowanym domu (pnącza, węzły korzeni), finał i napisy.
import { playOutbreak } from './film2.js';
import { DIR, DX, DY } from '../engine/util.js';
import { T, Actor } from '../engine/world.js';
import { drawVine } from '../art/monster.js';
import { catAI as catAI1, koiAI as koiAI1 } from './story.js';

export const catAI = catAI1;
export const koiAI = koiAI1;

const player = (g) => g.world.player;
const EVENING = 'rgba(255,110,60,0.16)';
const NIGHT_IN = 'rgba(30,70,30,0.22)';

async function walk(g, a, route, speed) { if (speed) a.speed = speed; await g.move(a, route); }
function setHero(g, name) {
  g.state.hero = name;
  const p = player(g);
  if (p) p.sheet = g.art.sheet(name);
}
function has(g, ...ids) { return ids.every((i) => g.hasItem(i)); }

// =============================================================================================
// start rozdziału i wczytywanie
// =============================================================================================
/** Wczytanie zapisu: koniec rozdziału 1 → start rozdziału 2. */
export async function onLoad(g) {
  const f = g.state.flags;
  if (f.chapter1Done && !f.ch2) { await g.startChapter(2); return true; }
  if (f.ch2) g.tint = EVENING;
  return false;
}

/** Karta tytułowa rozdziału na czarnym tle. */
async function card(g, title, sub) {
  g.fade.a = 1; g.fade.target = 1;
  g.card = { title, sub, t: 0 };
  await g.wait(170);
  g.card = null;
}

export async function chapter2(g) {
  g.unlock(2);
  g.state.chapter = 2; g.state.hero = 'blazer';
  g.flag('ch2', true); g.flag('noSave', true);
  g.makePlayer();
  const p = player(g);
  g.fade.a = 1; g.fade.target = 1;
  await card(g, 'ROZDZIAŁ 2', 'Zbyszek urósł');
  await g.transfer('piwnica', 6, 5, 'up', { fade: false });
  p.pose = 'tied'; p.shadow = false;
  const r = new Actor({ id: 'ryuki', x: 8, y: 6, dir: DIR.left, sheet: g.art.sheet('ryuki'), speed: 2.2 });
  g.world.actors.push(r);
  g.light = { x: 6 * T + 8, y: 4 * T + 6, r: 6, dark: 0.72, warm: 0.16, flicker: true };
  g.world.updateCamera(g.viewW, g.viewH, true);
  g.fog = { blur: 3, haze: 0.3, dark: 0.75, ghost: 0.35 };
  g.fade.a = 0; g.fade.target = 0;
  await g.wait(30);
  await g.say('Blazer', 'blazer_sleep', 'Mmmhh… moja głowa… Czuję się, jakby ktoś mi przywalił kijem bejsbolowym…');
  g.tween(g.fog, 'blur', 0, 120); g.tween(g.fog, 'haze', 0, 120); g.tween(g.fog, 'ghost', 0, 100);
  await g.tween(g.fog, 'dark', 0, 120);
  g.fog = null;
  g.sound.music('kucyki');
  await g.wait(20);
  await g.balloon(p, 'question');
  await g.say('Blazer', 'blazer_shock', 'Co… Gdzie ja jestem? Czemu nie mogę ruszyć rękami?!');
  g.sound.sfx('creak'); g.shake(2, 14);
  await g.note('Blazer siedzi przywiązany sznurem do krzesła. Przed nim stary telewizor. Na ekranie skaczą pastelowe kucyki.');
  await g.say('Telewizor', null, '♪ Przyjaźń to magia, przyjaźń to czaaar! ♪');
  await g.say('Blazer', 'blazer_scared', 'Kucyki? Tęcza? Serduszka?! Co to za piekło?!');
  await g.move(r, 'l');
  r.dir = DIR.left;
  await g.say('Ryuki', 'ryuki_calm', 'Obudziłeś się. Wspaniale. Witaj w mojej piwnicy, Blazer.');
  await g.say('Blazer', 'blazer_shock', 'RYUKI?! Wypuść mnie! To jest porwanie!');
  await g.say('Ryuki', 'ryuki_calm', 'To nie jest porwanie. To jest resocjalizacja.');
  await g.say('Ryuki', 'ryuki_sus', 'Mój terapeuta mówi, że te kucyki uczą przyjaźni, szacunku i dzielenia się.');
  await g.say('Ryuki', 'ryuki_angry', 'I tego, że NIE KRADNIE SIĘ CUDZYCH KOŃCÓWEK OD KONEWKI.');
  // Blazer próbuje odwrócić wzrok
  p.pose = 'tiedS';
  await g.say('Blazer', 'blazer_scared', 'Nie patrzę. Nie patrzę! Nic nie widzę, mam zamknięte oczy!');
  r.pose = 'bat'; g.sound.sfx('bonk'); g.shake(3, 12);
  await g.say('Ryuki', 'ryuki_furious', 'OCZY NA EKRAN!');
  p.pose = 'tied';
  await g.say('Blazer', 'blazer_sad', '…Dobrze.');
  r.pose = null;
  // upływ czasu
  await g.fadeOut(40);
  await g.note('Odcinek siódmy…');
  await g.note('Odcinek dwunasty…');
  await g.note('Odcinek dwudziesty czwarty. Sezon drugi.');
  await g.fadeIn(40);
  await g.say('Telewizor', null, '♪ …a jeśli kogoś skrzywdzisz, to przeproś go z całego seeerca! ♪');
  await g.say('Blazer', 'blazer_sad', 'Ja już nie mogę… Jeśli jeszcze raz usłyszę o magii przyjaźni, to się z kimś zaprzyjaźnię. Z kimkolwiek. Nawet z tobą.');
  await g.say('Ryuki', 'ryuki_sus', 'Za mało. Gdzie jest moja końcówka?');
  await g.say('Blazer', 'blazer_scared', 'W domu! Chyba przy Zbyszku… albo w kanapie… Nie pamiętam, dostałem kijem w głowę!');
  await g.say('Ryuki', 'ryuki_calm', 'Dobrze. W takim razie pójdę ją odzyskać sam.');
  await g.say('Ryuki', 'ryuki_calm', 'Moja konewka bez końcówki jest jak ty bez wstydu: niby jest, ale nic z niej nie wychodzi porządnie.');
  await walk(g, r, 'l l l l u u', 2.2);
  r.dir = DIR.right;
  await g.say('Ryuki', 'ryuki_evil', 'A ty oglądaj dalej. Jak wrócę…');
  await g.say('Ryuki', 'ryuki_evil', '…puszczę ci Boku no Pico.');
  g.sound.music(null);
  p.pose = 'tiedF';
  g.shake(4, 20);
  await g.say('Blazer', 'blazer_shock', 'NIE!!! Wszystko, tylko nie to! RYUKI! Wróć! RYUKIIIII!!!');
  r.through = true;
  await g.move(r, 'l u u');
  r.visible = false;
  g.sound.sfx('slam'); g.shake(4, 14);
  await g.wait(10);
  g.sound.sfx('lock');
  await g.wait(30);
  g.sound.music('kucyki');
  p.pose = 'tied';
  await g.say('Blazer', 'blazer_sad', '…');
  await g.say('Telewizor', null, '♪ Przyjaźń to magia! ♪');
  await g.say('Blazer', 'blazer_sad', 'Przyjaźń to magia… przyjaźń to magia… przyjaźń to…');
  await g.fadeOut(60);
  g.light = null;
  await streetScene(g);
}

// =============================================================================================
// ulica: Rudy się podnosi, Ryuki wyważa drzwi Blazera
// =============================================================================================
async function streetScene(g) {
  const p = player(g);
  p.pose = null; p.visible = false; p.shadow = true;
  g.sound.music(null);
  await g.transfer('ulica', 5, 7, 'down', { fade: false });
  g.tint = EVENING;
  const A = g.art;
  const rudy = new Actor({ id: 'rudy', x: 12, y: 10, dir: DIR.down, sheet: A.sheet('rudy'), speed: 2.6, solid: false });
  rudy.pose = 'down';
  const cap = new Actor({ id: 'kaszkiet', x: 13, y: 10, img: A.sheet('rudy').poses.cap, solid: false, shadow: false });
  const r = new Actor({ id: 'ryuki', x: 23, y: 14, dir: DIR.up, sheet: A.sheet('ryuki'), speed: 2.6, through: true });
  g.world.actors.push(rudy, cap, r);
  g.world.camTarget = { rx: 14 * T, ry: 10 * T };
  g.world.updateCamera(g.viewW, g.viewH, true);
  await g.note('Tymczasem na ulicy Lipowej. Zapada wieczór.');
  await g.fadeIn(40);
  g.sound.music('osiedle');
  g.world.camTarget = r;
  await g.move(r, 'u u u');
  await g.move(r, 'l l l l l l l l l');
  // Rudy się budzi
  g.world.camTarget = { rx: 12 * T, ry: 9 * T };
  g.label(rudy, 'Uhhh…', 1.6, '#ffffff');
  await g.wait(60);
  // wstaje bez kaszkietu (kaszkiet dalej leży obok)
  rudy.sheet = A.sheet('rudy_nocap'); rudy.pose = null; rudy.dir = DIR.down;
  g.jump(rudy, 3, 10);
  await g.wait(20);
  await g.balloon(rudy, 'dots');
  await g.say('Rudy', 'rudy_hurt', 'Uhh… która godzina? Czemu leżę na chodniku? Czemu pachnę musztardą?');
  rudy.dir = DIR.left; await g.wait(16); rudy.dir = DIR.right; await g.wait(16);
  g.sound.sfx('alert'); await g.balloon(rudy, 'alert');
  await g.say('Rudy', 'rudy_angry', 'BLAZER. Ten cep. Ten głupi, tłusty cep!');
  await g.say('Rudy', 'rudy_angry', 'Powalił mnie jak worek kartofli i zeżarł mi hot-doga. Z ręki! Czterdzieści minut w kolejce!');
  await g.move(rudy, 'r');
  // podnosi kaszkiet i zakłada go
  rudy.dir = DIR.down;
  g.jump(cap, 6, 12); await g.wait(6);
  g.world.actors.splice(g.world.actors.indexOf(cap), 1);
  rudy.sheet = A.sheet('rudy');
  g.sound.sfx('item');
  await g.say('Rudy', 'rudy_sad', 'Marynarka w musztardzie. Kaszkiet z kałuży. Zero szacunku dla tweedu. Cep, po prostu cep.');
  // Ryuki idzie do drzwi Blazera
  g.world.camTarget = r;
  await g.move(r, 'l l l l l l l l l');
  await g.move(r, 'u u u u u');
  r.dir = DIR.up;
  g.world.camTarget = { rx: 7 * T, ry: 6 * T };
  await g.wait(10);
  g.sound.sfx('bang'); g.shake(2, 14);
  await g.say('Ryuki', 'ryuki_sus', 'Zamknięte. Oczywiście. Na klucz i na łańcuch.');
  rudy.dir = DIR.left;
  await g.balloon(rudy, 'question');
  await g.say('Rudy', 'rudy_serious', 'A ten co tam robi pod drzwiami Blazera?');
  g.jump(r, 4, 10); g.sound.sfx('bang'); g.shake(3, 16);
  await g.wait(20);
  rudy.through = true;
  await g.move(rudy, 'l l l l l l u u u');
  rudy.dir = DIR.up; rudy.through = false;
  r.dir = DIR.down;
  await g.say('Rudy', 'rudy_serious', 'Ej, panie sąsiedzie! Co pan wyprawia? Włamuje się pan do Blazera?');
  await g.say('Ryuki', 'ryuki_sus', 'Odzyskuję swoją własność.');
  await g.say('Ryuki', 'ryuki_angry', 'Ten żul zajebał mi końcówkę od konewki. Z mojego własnego ogródka. W biały dzień.');
  await g.say('Rudy', 'rudy_angry', 'Ten sam żul dwie godziny temu zeżarł mi hot-doga. Prosto z ręki. Razem z moją godnością.');
  await g.say('Ryuki', 'ryuki_calm', 'W takim razie mamy wspólny interes, młody człowieku.');
  await g.say('Rudy', 'rudy_serious', 'Pomogę panu. Na trzy?');
  r.dir = DIR.up; rudy.dir = DIR.up;
  await g.move(rudy, 'l');
  rudy.dir = DIR.up;
  await g.move(rudy, 'u');
  for (let i = 1; i <= 3; i++) {
    g.label(r, `${i}…`, 0.7, '#ffe066');
    await g.wait(30);
  }
  for (let i = 0; i < 2; i++) { g.jump(r, 3, 10); g.jump(rudy, 3, 10); g.sound.sfx('bang'); g.shake(4, 16); await g.wait(26); }
  g.jump(r, 5, 12); g.jump(rudy, 5, 12);
  await g.wait(8);
  g.sound.sfx('slam'); g.shake(9, 30); g.flash('rgba(255,240,200,0.9)', 12);
  g.label(r, 'ŁUP!', 1.2, '#ffe066');
  await g.wait(40);
  await g.say('Ryuki', 'ryuki_evil', 'Ha! Drzwi z płyty pilśniowej. Typowe.');
  // wnętrze
  await enterRuin(g);
}

// =============================================================================================
// dom Blazera: dewastacja, Zbyszek, pożarcie Ryukiego
// =============================================================================================
export function ruinEvents(g) {
  const A = g.art;
  const list = [];
  const mon = new Actor({ id: 'zbyszek', x: 6, y: 4, img: A.obj('monster'), solid: true, shadow: false, trigger: 'action', run: monsterAction });
  mon.imgFrame = g.flag('chapter2Done') ? 5 : 0;
  mon.z = -8;
  list.push(mon);
  list.push(new Actor({ x: 6, y: 10, trigger: 'touch', priority: 'below', solid: false, visible: false, run: leaveRuin }));
  if (g.flag('fight') || g.flag('fightReady')) {
    list.push(new Actor({ id: 'korzen1', x: 2, y: 7, img: A.obj(g.flag('root1') ? 'root_dead' : 'root'), trigger: 'action', run: (gg, ev) => rootAction(gg, ev, 1) }));
    list.push(new Actor({ id: 'korzen2', x: 11, y: 5, img: A.obj(g.flag('root2') ? 'root_dead' : 'root'), trigger: 'action', run: (gg, ev) => rootAction(gg, ev, 2) }));
  }
  return list;
}

async function enterRuin(g) {
  const p = player(g);
  g.sound.music(null);
  await g.fadeOut(20);
  g.loadMap('dom_ruina');
  p.setPos(6, 8);
  const A = g.art;
  const r = new Actor({ id: 'ryuki', x: 6, y: 9, dir: DIR.up, sheet: A.sheet('ryuki'), speed: 2.2 });
  const rudy = new Actor({ id: 'rudy', x: 7, y: 9, dir: DIR.up, sheet: A.sheet('rudy'), speed: 2.2 });
  g.world.actors.push(r, rudy);
  const mon = g.actor('zbyszek');
  mon.opacity = 0.0;
  g.world.camTarget = { rx: 6.5 * T, ry: 6 * T };
  g.world.updateCamera(g.viewW, g.viewH, true);
  g.tint = 'rgba(10,20,10,0.55)';
  await g.fadeIn(30);
  await g.move(r, 'u'); await g.move(rudy, 'u');
  await g.say('Rudy', 'rudy_shock', 'Matko jedyna… Co tu się stało?');
  await g.say('Ryuki', 'ryuki_sus', 'Zawsze tak u niego jest?');
  await g.say('Rudy', 'rudy_serious', 'Zawsze jest syf. Ale dziury w podłodze? Pnącza na ścianach? Lodówka na boku?');
  r.dir = DIR.left; await g.wait(20); r.dir = DIR.right; await g.wait(20); r.dir = DIR.up;
  await g.note('Kanapa rozszarpana. Telewizor rozbity. Łóżko złamane na pół. Wszędzie liście, grudy ziemi i gruby, zielony śluz.');
  await g.say('Ryuki', 'ryuki_sus', 'To nie jest zwykły bałagan. Coś tu… urosło.');
  // pomruk z ciemności
  g.sound.sfx('growl'); g.shake(2, 40);
  await g.wait(40);
  mon.opacity = 0.35;
  await g.balloon(rudy, 'question');
  await g.say('Rudy', 'rudy_scared', 'Panie Ryuki… czy ten cień w kącie właśnie… oddychał?');
  g.sound.sfx('growl'); g.shake(3, 30);
  for (let i = 0; i < 20; i++) { mon.opacity = Math.min(1, mon.opacity + 0.035); mon.imgFrame = (i >> 2) % 2; await g.wait(3); }
  g.tint = NIGHT_IN;
  mon.opacity = 1;
  mon.imgFrame = 2;
  g.sound.sfx('roar'); g.shake(10, 50); g.flash('rgba(255,255,255,0.7)', 10);
  await g.say('???', 'zbyszek_roar', 'GRRRAAAAAAHHHHH!!!');
  mon.imgFrame = 0;
  g.sound.music('potwor');
  await g.say('Rudy', 'rudy_scared', 'C-c-co to jest?!');
  await g.say('Ryuki', 'ryuki_scared', 'To… to jest pomidor. To była sadzonka pomidora Blazera. Zbyszek.');
  await g.say('Ryuki', 'ryuki_scared', 'Podlał go… MOJĄ KOŃCÓWKĄ. W środku był dozownik z koncentratem TURBO-WZROST X. Cała butelka. Naraz.');
  await g.say('Rudy', 'rudy_scared', 'Panie Ryuki.');
  await g.say('Ryuki', 'ryuki_scared', 'Tak?');
  await g.say('Rudy', 'rudy_scared', 'Mamy przejebane.');
  await g.say('Ryuki', 'ryuki_scared', '…Tak. Mamy przejebane.');
  // pnącze chwyta Ryukiego
  const grab = { t: 0, from: [mon.rx + 8, mon.ry + 14], to: [r.rx + 8, r.ry + 10], on: true };
  g.world.overlays.push((gg, cx, cy) => { if (!grab.on) return; grab.t += 1 / 60; drawVine(gg, grab.from[0] - cx, grab.from[1] - cy, grab.to[0] - cx, grab.to[1] - cy, grab.t); });
  g.sound.sfx('whoosh');
  await g.wait(14);
  r.pose = 'grab'; g.sound.sfx('squish');
  await g.say('Ryuki', 'ryuki_scared', 'AAAAA! PUSZCZAJ! JESTEM CZŁONKIEM ZARZĄDU OGRODÓW DZIAŁKOWYCH!!!');
  r.through = true; r.speed = 3;
  g.jump(r, 10, 30);
  const sync = () => { grab.to = [r.rx + 8, r.ry + 10 - r.jump]; };
  const tick = setInterval(sync, 16);
  await g.move(r, 'u u');
  clearInterval(tick);
  mon.imgFrame = 2; g.sound.sfx('roar');
  await g.wait(16);
  r.visible = false; grab.on = false;
  mon.imgFrame = 3;
  for (let i = 0; i < 4; i++) { g.sound.sfx('chomp'); g.shake(3, 8); await g.wait(16); }
  await g.wait(20);
  g.sound.sfx('burp');
  g.label(mon, 'BEEEK', 1.4, '#9ae06a');
  mon.imgFrame = 0;
  await g.wait(40);
  // wypluwa okulary i klucze pod nogi Rudego
  g.sound.sfx('pop');
  const keys = new Actor({ id: 'klucze', x: 6, y: 5, img: A.obj('keys'), solid: false, through: true, shadow: false });
  const gl = new Actor({ id: 'okulary', x: 6, y: 5, img: A.obj('glasses'), solid: false, through: true, shadow: false });
  g.world.actors.push(keys, gl);
  keys.speed = 3; gl.speed = 3;
  g.jump(keys, 14, 30); g.jump(gl, 10, 26);
  g.move(gl, 'd r', { wait: false });
  await g.move(keys, 'd d');
  await g.say('???', 'zbyszek', 'Ptfu.');
  await g.say('Rudy', 'rudy_scared', 'Zjadł go. Zjadł go z butami. Wypluł tylko okulary i… klucze.');
  rudy.dir = DIR.left;
  await g.move(rudy, 'l');
  rudy.dir = DIR.up;
  g.world.actors.splice(g.world.actors.indexOf(keys), 1);
  g.world.actors.splice(g.world.actors.indexOf(gl), 1);
  g.gainItem('klucze');
  await g.wait(10);
  mon.imgFrame = 2; g.sound.sfx('roar'); g.shake(8, 40);
  await g.say('???', 'zbyszek_roar', 'GRRRAAAHHH!!!');
  mon.imgFrame = 0;
  await g.say('Rudy', 'rudy_scared', 'MAMOOOOO!!!');
  rudy.dir = DIR.down; rudy.through = true; rudy.speed = 7;
  await g.move(rudy, 'd d');
  rudy.visible = false;
  g.sound.sfx('door');
  await g.fadeOut(14);
  g.world.camTarget = null;
  await runToAsher(g);
}

// =============================================================================================
// Rudy ucieka i budzi Ashera
// =============================================================================================
async function runToAsher(g) {
  const p = player(g);
  setHero(g, 'rudy');
  g.tint = EVENING;
  g.sound.music(null);
  await g.transfer('ulica', 5, 6, 'down', { fade: false });
  p.visible = true; p.forced = true; p.speed = 7; p.through = true;
  g.world.updateCamera(g.viewW, g.viewH, true);
  await g.fadeIn(10);
  g.label(p, 'AAAAA!', 1.6, '#ffe066');
  await g.move(p, 'd d d d d d d d d d d d');
  p.dir = DIR.down; p.through = false; p.forced = false;
  const as = g.actor('asher');
  g.sound.sfx('snore');
  g.label(as, 'Z z z', 1.4, '#cfe0ff');
  await g.wait(40);
  await g.say('Rudy', 'rudy_scared', '*dysz* *dysz* …Asher? ASHER! To ty?! Wstawaj!');
  g.sound.sfx('snore');
  await g.say('Asher', 'asher_sleep', 'Chrrr… jeszcze pięć minut, mamo… jeszcze jedno piwko…');
  g.jump(as, 3, 10); g.shake(3, 12); g.sound.sfx('thud');
  await g.say('Rudy', 'rudy_angry', 'ASHER!!!');
  as.pose = 'sit';
  g.sound.sfx('alert');
  await g.balloon(as, 'alert');
  await g.say('Asher', 'asher_shock', 'Co?! Kto?! Gdzie?! Który dzień? Który rok?!');
  await g.say('Asher', 'asher', 'Aaa, Rudy. Siema, mordo. Czemu pachniesz musztardą?');
  await g.say('Rudy', 'rudy_scared', 'Roślina! Wielka roślina! W domu Blazera! Zjadła sąsiada!');
  await g.say('Asher', 'asher', 'Mordo… ja też czasem widzę wielkie rośliny. Po trzecim piwie zazwyczaj.');
  await g.say('Rudy', 'rudy_angry', 'To nie jest śmieszne! Pomidor Blazera ma trzy metry wzrostu, zęby jak rekin i zjadł Ryukiego! Razem z butami!');
  await g.say('Asher', 'asher_shock', 'Pomidor Blazera… Zbyszek? Blazer mi o nim gadał. Mówił, że to jego jedyny przyjaciel, który nie ocenia.');
  as.pose = null; as.dir = DIR.up;
  g.jump(as, 2, 8);
  await g.wait(16);
  await g.say('Asher', 'asher_serious', 'Dobra. Jak trzeba coś rozwalić, to jestem twój człowiek.');
  as.pose = 'drink'; g.sound.sfx('chomp');
  await g.wait(40);
  as.pose = null;
  await g.say('Rudy', 'rudy_angry', 'Asher!');
  await g.say('Asher', 'asher_happy', 'Na odwagę, mordo. Na odwagę.');
  await g.say('Rudy', 'rudy_serious', 'Musimy znaleźć sposób, żeby zniszczyć to coś, zanim zeżre całą ulicę.');
  await g.say('Rudy', 'rudy_serious', 'Ryuki gadał coś o koncentracie w końcówce. To jego świństwo. Jeśli gdzieś jest sposób, żeby to zatrzymać, to u niego w domu.');
  await g.say('Rudy', 'rudy_serious', 'A ja mam jego klucze.');
  await g.say('Asher', 'asher_happy', 'Włamanie do sąsiada? Mordo, nareszcie jakiś plan.');
  g.world.actors.splice(g.world.actors.indexOf(as), 1);
  g.flag('asher', true); g.flag('noSave', false); g.flag('ch2street', true);
  const f = makeAsher(g, 6, 18);
  g.world.actors.push(f);
  g.objective('Znajdź sposób na zniszczenie zmutowanego Zbyszka. Zacznij od domu Ryukiego (klucze otworzą furtkę).');
  g.toast('Rudy i Asher. Porozmawiaj z Asherem (A), jeśli nie wiesz, co dalej.', 240);
  g.sound.music('sledztwo');
  g.saveGame(true);
}

// =============================================================================================
// Asher idzie za Rudym
// =============================================================================================
function makeAsher(g, x, y) {
  const a = new Actor({ id: 'asherF', x, y, dir: DIR.down, sheet: g.art.sheet('asher'), solid: false, through: true, trigger: 'action', run: talkAsher, update: followAI, speed: 5 });
  a.data.trail = [];
  a.data.turnToPlayer = true;
  a.data.talkNear = true;
  return a;
}
export function followers(g) {
  if (!g.flag('asher') || g.flag('asherAway')) return [];
  const p = player(g);
  if (!p) return [];
  const bx = p.x - DX[p.dir], by = p.y - DY[p.dir];
  const m = g.world.map;
  const ok = m && !m.isSolid(bx, by);
  return [makeAsher(g, ok ? bx : p.x, ok ? by : p.y)];
}
function followAI(a, dt, g) {
  const p = player(g);
  if (!p || a.data.stay) return;
  const D = a.data;
  if (D.px === undefined) { D.px = p.x; D.py = p.y; }
  if (p.x !== D.px || p.y !== D.py) { D.trail.push([D.px, D.py]); D.px = p.x; D.py = p.y; if (D.trail.length > 4) D.trail.shift(); }
  // lekkie chwianie się po piwie
  a.bob = Math.round(Math.sin(g.frame / 18) * 0.6);
  if (a.moving || a.route) return;
  if (Math.abs(a.x - p.x) + Math.abs(a.y - p.y) <= 1) { D.trail = D.trail.filter(([x, y]) => !(x === a.x && y === a.y)); return; }
  const nx = D.trail.shift();
  if (!nx) return;
  const dx = nx[0] - a.x, dy = nx[1] - a.y;
  a.speed = Math.max(4, p.speed);
  if (Math.abs(dx) + Math.abs(dy) === 1) a.startMove(dx === 1 ? DIR.right : dx === -1 ? DIR.left : dy === 1 ? DIR.down : DIR.up);
  else if (nx[0] !== a.x || nx[1] !== a.y) a.setPos(nx[0], nx[1]);
}

/** Rozmowa z Asherem: podpowiedź zależna od postępu. */
export async function talkAsher(g) {
  if (g.flag('fight')) { await g.say('Asher', 'asher_shock', 'Mordo, ja stąd kibicuję! Lej w te korzenie!'); return; }
  if (has(g, 'mikstura')) { await g.say('Asher', 'asher_serious', 'Mamy miksturę. Dom Blazera. Najpierw boczne korzenie, na końcu doniczka. Tak pisało w dzienniku.'); return; }
  if (!g.hasItem('dziennik')) {
    const lines = [
      ['asher', 'Dom Ryukiego jest za tym wysokim płotem. Furtka od strony ulicy. Masz klucze, mordo.'],
      ['asher_happy', 'Wiesz, co jest najlepsze w ogrodnikach? Zawsze wszystko zapisują. Szukaj notatek.'],
      ['asher', 'Gdyby mnie coś zjadło, to też bym chciał, żeby ktoś przeszukał mój dom. Tylko nie szafkę pod zlewem.'],
    ];
    const l = lines[(g.state.flags.asherTalk = (g.state.flags.asherTalk || 0) + 1) % lines.length];
    await g.say('Asher', l[0], l[1]);
    return;
  }
  const need = [];
  if (!g.hasItem('opryskiwacz')) need.push('opryskiwacz i chwastobójca są w szopie Ryukiego (róg ogrodu)');
  if (!g.hasItem('sol')) need.push('sól kamienna w szafce w kuchni Ryukiego');
  if (!g.hasItem('spirytus')) {
    if (!g.flag('stash')) {
      await g.say('Asher', 'asher_sad', 'Spirytus… im mocniejszy, tym lepiej. Mordo. Ja… ja mam taki. Ostatnią butelkę. Schowaną na czarną godzinę.');
      await g.say('Rudy', 'rudy_serious', 'Asher. To jest czarna godzina. Zbyszek zjadł człowieka.');
      await g.say('Asher', 'asher_sad', 'Wiem, wiem… Jest w parku. W krzaku. W którym krzaku… nie pamiętam. W krzaku.');
      g.flag('stash', true);
      g.objective('Znajdź spirytus Ashera w jednym z krzaków w parku (na zachód od ulicy).');
      return;
    }
    need.push('mój spirytus jest w którymś krzaku w parku');
  }
  if (need.length) await g.say('Asher', 'asher', `Brakuje nam jeszcze: ${need.join('; ')}.`);
  else await g.say('Asher', 'asher', 'Mamy wszystko. Mieszaj, mordo.');
}
export async function talkAsherBench(g) { await g.note('Asher śpi na ławce. Chrapie jak kosiarka Ryukiego.'); }

// =============================================================================================
// ulica w rozdziale 2: furtka, drzwi, szopa, park
// =============================================================================================
export async function gateCh2(g, ev) {
  if (g.flag('gateOpen')) return;
  if (!g.hasItem('klucze')) { await g.note('Furtka zamknięta na kłódkę.'); return; }
  g.sound.sfx('lock');
  await g.note('Na kółku Ryukiego jest kluczyk z zieloną nalepką „FURTKA”. Pasuje.');
  g.sound.sfx('door');
  ev.imgFrame = 1; ev.solid = false; ev.trigger = null;
  g.flag('gateOpen', true);
  await g.say('Asher', 'asher_happy', 'Pierwszy raz wchodzę gdzieś drzwiami. Dziwne uczucie.');
}

export async function ryukiDoor(g) {
  if (!g.hasItem('klucze')) { await g.note('Drzwi zamknięte.'); return; }
  if (!g.flag('ryukiHouse')) {
    g.flag('ryukiHouse', true);
    g.sound.sfx('lock');
    await g.note('Klucz z niebieską nalepką „DOM”. Zamek przekręca się gładko, naoliwiony co do kropli.');
  }
  await g.transfer('dom_ryukiego', 7, 9, 'up', { sfx: 'door' });
  if (!g.flag('ryukiInside')) {
    g.flag('ryukiInside', true);
    await g.say('Rudy', 'rudy_serious', 'Czysto jak w aptece. Pachnie płynem do podłóg i nawozem.');
    await g.say('Asher', 'asher', 'Mordo, buty zdejmujemy? Na wycieraczce pisze, żeby wycierać dwa razy.');
    await g.say('Rudy', 'rudy_angry', 'Szukaj notatek, Asher. Czegokolwiek o tym koncentracie.');
  }
}
export async function leaveRyukiHouse(g) { await g.transfer('ulica', 31, 20, 'down', { sfx: 'door' }); }

export async function shed(g) {
  if (!g.hasItem('klucze')) { await g.note('Szopa zamknięta na kłódkę.'); return; }
  if (g.hasItem('opryskiwacz') || g.hasItem('mikstura')) { await g.note('Szopa Ryukiego. Narzędzia wiszą na swoich obrysach na ścianie. Puste miejsce po opryskiwaczu wygląda jak wyrzut sumienia.'); return; }
  g.sound.sfx('lock'); g.sound.sfx('door');
  await g.note('Szopa Ryukiego. Każde narzędzie wisi na ścianie w obrysie narysowanym markerem.');
  if (!g.hasItem('dziennik')) {
    await g.say('Rudy', 'rudy_serious', 'Grabie, sekatory, worki z nawozem… Nie wiem nawet, czego szukam. Ryuki musiał gdzieś zapisać, jak z tym walczyć.');
    return;
  }
  await g.note('Na półce z czaszkami: „Herbicyd 3000”. Pod nią ciśnieniowy opryskiwacz z lancą.');
  g.gainItem('opryskiwacz', true); g.gainItem('chwastobojca');
  await g.say('Asher', 'asher_shock', 'Mordo, na tej butelce jest trupia czaszka. I napis: „Nie pić”. Trochę mnie to boli osobiście.');
  await checkMix(g);
}

export async function parkBush(g, i) {
  if (!g.flag('stash') && g.hasItem('dziennik') && !g.hasItem('spirytus')) {
    // ktoś szuka w krzakach, zanim zapytał Ashera: Asher sam się przyznaje
    await g.say('Asher', 'asher_sad', 'Mordo… skąd wiedziałeś? Tak. Tu gdzieś schowałem spirytus. Na czarną godzinę. W którymś krzaku.');
    g.flag('stash', true);
    g.objective('Znajdź spirytus Ashera w jednym z krzaków w parku (na zachód od ulicy).');
  }
  if (!g.flag('stash')) {
    await g.note(['Krzak. Zwykły krzak.', 'Krzak. Coś w nim szeleści. Chyba jeż.', 'Krzak bzu. Pachnie wiosną. Pod spodem kapsel.'][i]);
    return;
  }
  if (g.hasItem('spirytus') || g.hasItem('mikstura')) { await g.note('Krzak. Przeszukany do ostatniej gałązki.'); return; }
  g.sound.sfx('rustle');
  if (i === 0) { await g.note('W krzaku: pusta butelka po piwie.'); await g.say('Asher', 'asher', 'Moja. Z zeszłego wtorku. Albo środy. Nie ta.'); return; }
  if (i === 2) { await g.note('W krzaku: jeż. Jeż patrzy na Rudego z wyrzutem.'); await g.say('Asher', 'asher_shock', 'Sorry, Zdzisiu. To nie do ciebie.'); return; }
  await g.note('Głęboko w krzaku, owinięta w reklamówkę z napisem „NA CZARNĄ GODZINĘ”: butelka spirytusu.');
  g.gainItem('spirytus');
  const a = g.actor('asherF');
  if (a) g.faceTo(a, player(g));
  await g.say('Asher', 'asher_sad', 'Żegnaj, przyjaciółko. Byłaś ze mną w zimne noce. Nigdy cię nie zapomnę.');
  await g.say('Rudy', 'rudy_serious', 'Asher, ona jest tutaj. Przecież ją jeszcze widzisz.');
  await g.say('Asher', 'asher_sad', 'Ale już nie jest moja, mordo. Już nie jest moja.');
  await checkMix(g);
}

export async function catCh2(g) {
  g.sound.sfx('meow');
  await g.note('Mruczek. Ma nastroszony ogon i patrzy w stronę domu Blazera.');
  await g.say('Asher', 'asher', 'Nawet kot wie, że tam nie wchodzimy bez planu.');
}

export async function blazerDoor(g) {
  if (has(g, 'mikstura')) { await startFight(g, true); return; }
  g.sound.sfx('growl'); g.shake(3, 20);
  await g.note('Z wyważonych drzwi wysuwa się gruba, kolczasta łodyga i syczy. Rudy odskakuje.');
  await g.say('Rudy', 'rudy_scared', 'Bez planu tam nie wchodzę. Nie chcę skończyć jak Ryuki.');
  if (g.hasItem('dziennik')) await g.say('Asher', 'asher', 'Najpierw mikstura, mordo. Chwastobójca, sól i… mój spirytus.');
}

// =============================================================================================
// dom Ryukiego: dziennik, sól, piwnica
// =============================================================================================
export async function notebook(g, ev) {
  await g.note('Na biurku leży zielony zeszyt: „DZIENNIK OGRODNIKA – ŚCIŚLE TAJNE”.');
  await g.note('Str. 47: „TURBO-WZROST X – mój własny koncentrat. Jedna kropla na dziesięć litrów wody. Dozownik ukryty w mosiężnej końcówce konewki. NIKOMU NIE POŻYCZAĆ.”');
  await g.note('Str. 52: „Próba z cukinią. Dawka podwójna. Cukinia wielkości kajaka. Przestała reagować na moje polecenia.”');
  await g.note('Str. 53: „Cukinia zjadła kosiarkę.”');
  await g.note('Str. 54: „Pokonałem cukinię miksturą ANTY-WZROST: Herbicyd 3000 (szopa) + garść soli kamiennej (szafka w kuchni) + spirytus, im mocniejszy, tym lepiej. Wszystko do opryskiwacza.”');
  await g.note('„Wlewać PROSTO W KORZENIE. Najpierw w boczne węzły korzeni, na samym końcu do doniczki. Roślina będzie się bronić pnączami. Patrzeć pod nogi!”');
  g.gainItem('dziennik');
  ev.visible = false; ev.trigger = null;
  await g.say('Rudy', 'rudy_shock', 'Blazer przelał przez tę końcówkę całą konewkę. To nie podwójna dawka. To jakieś tysiąc razy więcej!');
  await g.say('Asher', 'asher_sad', 'Spirytus… im mocniejszy, tym lepiej…');
  await g.say('Rudy', 'rudy_serious', 'Asher?');
  await g.say('Asher', 'asher_sad', 'Nic, mordo. Nic. Wiedziałem, że kiedyś przyjdzie mi wybierać między przyjacielem a butelką.');
  g.objective('Zbierz składniki mikstury: Herbicyd 3000 i opryskiwacz (szopa), sól kamienna (kuchnia Ryukiego), spirytus (zapytaj Ashera).');
}

export async function saltCabinet(g) {
  if (g.hasItem('sol') || g.hasItem('mikstura')) { await g.note('Szafka. Przyprawy ułożone alfabetycznie. Od anyżu do ziela angielskiego.'); return; }
  if (!g.hasItem('dziennik')) { await g.note('Szafka. Przyprawy ułożone alfabetycznie, słoiki z etykietami, worek soli kamiennej na dole.'); return; }
  g.sound.sfx('door');
  await g.note('Na dole szafki: worek soli kamiennej z dopiskiem „PODJAZD – ZIMA”.');
  g.gainItem('sol');
  await g.say('Asher', 'asher', 'Sól na pomidora. Zawsze tak robię. Tylko zwykle potem go zjadam.');
  await checkMix(g);
}

export async function cellarDoor(g) {
  await g.note('Stalowe drzwi do piwnicy. Kłódka, a na kółku Ryukiego nie ma pasującego klucza. Na drzwiach kartka: „PIWNICA – NIE WCHODZIĆ – TRWA SEANS”.');
  if (g.flag('cellarHeard')) { await g.note('Zza drzwi dobiega cichutko: „…przyjaźń to magia…”.'); return; }
  g.flag('cellarHeard', true);
  await g.note('Zza drzwi dobiega cichutka melodyjka: „♪ przyjaźń to magia… ♪”. I coś jakby stłumione wołanie.');
  await g.say('Rudy', 'rudy_serious', 'Słyszałeś coś? Jakby ktoś krzyczał „pomocy”.');
  await g.say('Asher', 'asher', 'Mordo, ja codziennie słyszę, jak ktoś krzyczy „pomocy”. Najczęściej to ja.');
  await g.say('Rudy', 'rudy_serious', 'Ryuki ogląda kreskówki w piwnicy? Dziwny człowiek. Dobra, nie nasza sprawa.');
}

/** Gdy są wszystkie składniki: mieszanie w opryskiwaczu. */
async function checkMix(g) {
  if (!has(g, 'opryskiwacz', 'chwastobojca', 'sol', 'spirytus')) return;
  await g.wait(20);
  await g.say('Rudy', 'rudy_serious', 'Mamy wszystko. Chwastobójca, sól, spirytus. Mieszamy.');
  g.sound.sfx('pour');
  await g.note('Rudy wlewa Herbicyd 3000 do opryskiwacza. Potem sól. Asher drżącymi rękami odkręca butelkę spirytusu…');
  await g.say('Asher', 'asher_sad', 'Jeden łyczek na pożegnanie?');
  await g.say('Rudy', 'rudy_angry', 'NIE.');
  g.sound.sfx('pour');
  await g.note('…i wszystko ląduje w opryskiwaczu. Rudy pompuje ciśnienie. Mieszanka bulgocze i śmierdzi jak piekło.');
  for (const i of ['opryskiwacz', 'chwastobojca', 'sol', 'spirytus']) g.loseItem(i);
  g.gainItem('mikstura');
  await g.say('Asher', 'asher_serious', 'Dobra, mordo. Idziemy zabić pomidora.');
  g.objective('Wlej miksturę ANTY-WZROST w korzenie Zbyszka (dom Blazera): najpierw dwa boczne węzły korzeni, na końcu doniczka.');
  g.saveGame(true);
}

// =============================================================================================
// walka: pnącza uderzają w zaznaczone pola, Rudy wlewa miksturę w korzenie
// =============================================================================================
const FIGHT = { warn: [0.95, 0.8, 0.65], every: [1.55, 1.25, 1.0] };

async function startFight(g, first) {
  const p = player(g);
  g.flag('fight', true); g.flag('fightReady', true); g.flag('noSave', true);
  g.flag('root1', false); g.flag('root2', false);
  g.flag('asherAway', true);
  g.sound.music(null);
  await g.transfer('dom_ruina', 6, 9, 'up', { sfx: first ? 'door' : null });
  g.tint = NIGHT_IN;
  const as = new Actor({ id: 'asherDoor', x: 6, y: 10, dir: DIR.up, sheet: g.art.sheet('asher'), solid: false, through: true, trigger: 'action', run: talkAsher });
  as.data.talkNear = true;
  g.world.actors.push(as);
  g.hearts = { n: 3, max: 3 };
  const mon = g.actor('zbyszek');
  if (first && !g.flag('fightSeen')) {
    g.flag('fightSeen', true);
    mon.imgFrame = 2; g.sound.sfx('roar'); g.shake(8, 40);
    await g.say('???', 'zbyszek_roar', 'GRRRAAAAHHH!!!');
    mon.imgFrame = 0;
    await g.say('Rudy', 'rudy_scared', 'Dobra, Zbyszku. Spokojnie. Mam tu dla ciebie coś do picia.');
    await g.say('Asher', 'asher_shock', 'Mordo, patrz pod nogi! Jak na podłodze zaświeci się czerwony znak, to tam uderzy pnącze!');
    await g.say('Rudy', 'rudy_serious', 'Dwa boczne węzły korzeni: przy łóżku i przy lodówce. Potem doniczka.');
  }
  g.sound.music('potwor');
  g.toast('Podejdź do węzła korzeni i naciśnij A. Unikaj czerwonych znaków!', 220);
  // kontroler walki
  const F = { t: 2.2, warns: [], vines: [], inv: 0 };
  g.fightState = F;
  g.world.actors.push(new Actor({ id: 'walka', x: 0, y: 0, visible: false, solid: false, update: (a, dt, gg) => fightAI(gg, dt) }));
  g.world.overlays.push((gg, cx, cy) => drawFight(g, gg, cx, cy));
  p.dir = DIR.up;
}

function stage(g) { return (g.flag('root1') ? 1 : 0) + (g.flag('root2') ? 1 : 0); }

function fightAI(g, dt) {
  const F = g.fightState, p = player(g);
  if (!F || !g.flag('fight') || F.over) return;
  const mon = g.actor('zbyszek');
  const st = stage(g);
  if (mon && !F.anim) mon.imgFrame = st >= 2 ? 4 : Math.floor(g.world.time * 1.6) % 2;
  F.inv = Math.max(0, F.inv - dt);
  for (const v of F.vines) v.t += dt;
  F.vines = F.vines.filter((v) => v.t < 0.35);
  if (g.busy || g.windows.length) return;
  F.t -= dt;
  if (F.t <= 0) {
    F.t = FIGHT.every[st] + Math.random() * 0.3;
    const tx = p.x, ty = p.y;
    F.warns.push({ x: tx, y: ty, t: 0, dur: FIGHT.warn[st] });
    if (st >= 1) {
      const opts = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => [tx + a * 2, ty + b * 2]).filter(([x, y]) => !g.world.map.isSolid(x, y));
      const o = opts[Math.floor(Math.random() * opts.length)];
      if (o) F.warns.push({ x: o[0], y: o[1], t: 0, dur: FIGHT.warn[st] + 0.15 });
    }
    if (st >= 2) {
      const o = [[tx + 1, ty], [tx - 1, ty]][Math.floor(Math.random() * 2)];
      if (!g.world.map.isSolid(o[0], o[1])) F.warns.push({ x: o[0], y: o[1], t: -0.25, dur: FIGHT.warn[st] });
    }
    g.sound.sfx('rustle');
  }
  for (const w of F.warns) {
    w.t += dt;
    if (w.t >= w.dur && !w.done) {
      w.done = true;
      F.vines.push({ x: w.x, y: w.y, t: 0 });
      g.sound.sfx('whoosh'); g.shake(2, 8);
      if (p.x === w.x && p.y === w.y && F.inv <= 0) hit(g);
    }
  }
  F.warns = F.warns.filter((w) => !w.done);
}

function hit(g) {
  const F = g.fightState, p = player(g);
  F.inv = 1.3;
  g.hearts.n--;
  g.sound.sfx('bonk'); g.shake(7, 24); g.flash('rgba(255,40,40,0.55)', 14);
  g.label(p, ['AŁA!', 'UFF!', 'MOJA MARYNARKA!'][g.hearts.n % 3] || 'AŁA!', 1.2, '#ff8080');
  // odrzut w stronę drzwi, jeśli jest miejsce
  if (!p.moving && g.world.canEnter(p, p.x, p.y + 1)) { const d = p.dir; p.startMove(DIR.down); p.dir = d; }
  if (g.hearts.n <= 0) {
    F.over = true;
    g.cutscene(async () => {
      g.sound.music(null);
      const mon = g.actor('zbyszek');
      mon.imgFrame = 2; g.sound.sfx('roar');
      await g.wait(30);
      await g.fadeOut(30, '#0a2a0a');
      g.hearts = null; g.fightState = null;
      g.fade.a = 0; g.fade.target = 0;
      g.gameOver('Zbyszek złapał Rudego pnączem i wypluł go na ulicę. Razem z kaszkietem.', 'POKONANY!');
    });
  }
}

function drawFight(g, gg, cx, cy) {
  const F = g.fightState;
  if (!F) return;
  const mon = g.actor('zbyszek');
  const f = g.frame;
  for (const w of F.warns) {
    if (w.t < 0) continue;
    const k = Math.min(1, w.t / w.dur), X = w.x * T - cx + 8, Y = w.y * T - cy + 9;
    const r = 3 + k * 5;
    gg.fillStyle = `rgba(255,40,40,${0.18 + k * 0.35 + (f % 8 < 4 ? 0.1 : 0)})`;
    gg.beginPath(); gg.ellipse(X, Y, r + 1, (r + 1) * 0.6, 0, 0, 7); gg.fill();
    gg.strokeStyle = `rgba(255,220,220,${0.5 + k * 0.5})`; gg.lineWidth = 1;
    gg.beginPath(); gg.moveTo(X - 3, Y - 2); gg.lineTo(X + 3, Y + 2); gg.moveTo(X + 3, Y - 2); gg.lineTo(X - 3, Y + 2); gg.stroke();
  }
  for (const v of F.vines) {
    const x0 = mon.rx + 8 - cx + (v.x < mon.x ? -12 : v.x > mon.x ? 12 : 0), y0 = mon.ry + 14 - cy;
    drawVine(gg, x0, y0, v.x * T - cx + 8, v.y * T - cy + 10, v.t + v.x, stage(g) >= 2);
  }
}

async function rootAction(g, ev, n) {
  if (!g.flag('fight') || g.flag('root' + n)) { await g.note('Wypalony węzeł korzeni. Już nie pulsuje.'); return; }
  const mon = g.actor('zbyszek');
  const F = g.fightState;
  F.anim = true;
  g.sound.sfx('pour');
  await g.note('Rudy wbija lancę opryskiwacza w pulsujący węzeł korzeni i naciska spust.');
  g.sound.sfx('squish');
  ev.img = g.art.obj('root_dead');
  g.flag('root' + n, true);
  mon.imgFrame = 2; g.sound.sfx('roar'); g.shake(8, 40); g.flash('rgba(200,255,150,0.6)', 10);
  await g.wait(30);
  mon.imgFrame = stage(g) >= 2 ? 4 : 0;
  F.anim = false;
  F.warns = []; F.t = 1.2;
  if (stage(g) === 1) await g.say('Asher', 'asher_shock', 'Działa, mordo! Zaczął się trząść! Jeszcze jeden!');
  else await g.say('Asher', 'asher_shock', 'Brązowieje! Teraz doniczka! Do doniczki z nim!');
}

async function monsterAction(g) {
  if (g.flag('chapter2Done')) { await g.note('Zwiędnięta kupka liści w rozbitej doniczce.'); return; }
  if (!g.flag('fight')) { await g.note('Zbyszek. Trzy metry wściekłego pomidora.'); return; }
  if (stage(g) < 2) {
    await g.note('Rudy podchodzi do doniczki, ale korzenie wokół niej pulsują i wiją się jak węże.');
    await g.say('Rudy', 'rudy_serious', 'Dziennik mówił: najpierw boczne węzły korzeni. Doniczka na samym końcu.');
    return;
  }
  await finale(g);
}

// =============================================================================================
// finał
// =============================================================================================
async function finale(g) {
  const p = player(g);
  const mon = g.actor('zbyszek');
  const F = g.fightState;
  F.over = true; F.warns = []; F.vines = [];
  g.hearts = null;
  g.sound.music(null);
  g.sound.sfx('pour');
  await g.note('Rudy wbija lancę głęboko w ziemię w rozbitej doniczce i opróżnia opryskiwacz do ostatniej kropli.');
  for (let i = 0; i < 6; i++) { mon.imgFrame = i % 2 ? 2 : 4; g.sound.sfx(i % 2 ? 'roar' : 'squish'); g.shake(6 + i, 20); g.flash('rgba(220,255,180,0.5)', 8); await g.wait(22); }
  await g.say('???', 'zbyszek_hurt', 'GRRRhhhh… hhhh… blbhhh…');
  mon.imgFrame = 4;
  g.tween(mon, 'opacity', 0.6, 40);
  await g.wait(40);
  mon.imgFrame = 5; mon.opacity = 1;
  g.sound.sfx('thud'); g.shake(10, 40);
  await g.wait(30);
  // wyplute Ryuki
  g.sound.sfx('burp');
  const r = new Actor({ id: 'ryuki', x: 6, y: 5, dir: DIR.down, sheet: g.art.sheet('ryuki'), through: true, speed: 4 });
  r.pose = 'grab';
  g.world.actors.push(r);
  g.jump(r, 12, 26);
  await g.move(r, 'd');
  r.pose = null; r.through = false;
  g.sound.sfx('squish');
  await g.wait(30);
  await g.say('Ryuki', 'ryuki_slime', '…Bleeh.');
  await g.say('Ryuki', 'ryuki_slime', 'Tam w środku było ciepło. I wilgotno. I pachniało keczupem.');
  await g.say('Rudy', 'rudy_shock', 'Panie Ryuki! Pan żyje!');
  await g.say('Ryuki', 'ryuki_slime', 'Żyję. Gdzie moje okulary?');
  await g.note('Rudy podaje Ryukiemu okulary. Ryuki wyciera je o polo. Teraz są jeszcze bardziej zielone.');
  const as = g.actor('asherDoor');
  as.through = true;
  await g.move(as, 'u u');
  as.dir = DIR.up;
  await g.say('Asher', 'asher_shock', 'Mordo… zabiliśmy pomidora.');
  await g.say('Asher', 'asher_sad', 'Mój spirytus nie zginął na marne.');
  // końcówka w gruzach
  const nz = new Actor({ id: 'koncowka', x: 4, y: 5, img: g.art.obj('nozzle'), solid: false, shadow: false });
  g.world.actors.push(nz);
  g.sound.sfx('alert');
  await g.balloon(r, 'alert');
  r.through = true;
  await g.move(r, 'l l');
  r.dir = DIR.up; r.through = false;
  g.world.actors.splice(g.world.actors.indexOf(nz), 1);
  g.sound.sfx('item');
  await g.say('Ryuki', 'ryuki_calm', 'Moja końcówka. Moja piękna, mosiężna końcówka.');
  await g.say('Ryuki', 'ryuki_sus', 'Dozownik pusty. Do ostatniej kropli. Ten idiota wlał w swojego pomidora rok mojej pracy.');
  r.dir = DIR.right;
  await g.say('Ryuki', 'ryuki_calm', 'Dziękuję wam. Obu. Nawet temu w czapce.');
  await g.say('Asher', 'asher_happy', 'Hik! Polecam się.');
  await g.say('Rudy', 'rudy_serious', 'A Blazer? Nie widział go pan? Od rana go nie ma.');
  await g.say('Ryuki', 'ryuki_evil', 'Blazer… ma się dobrze. Uczy się właśnie o przyjaźni.');
  await g.say('Ryuki', 'ryuki_evil', 'A teraz wybaczcie. Muszę wrócić do piwnicy. Obiecałem komuś seans.');
  await g.say('Rudy', 'rudy_shock', '…Do piwnicy?');
  await g.say('Ryuki', 'ryuki_evil', 'Boku no Pico samo się nie obejrzy.');
  await g.move(r, 'd d d d');
  r.visible = false;
  g.sound.sfx('door');
  await g.wait(30);
  await g.say('Asher', 'asher', 'Mordo… co to jest Boku no Pico?');
  await g.say('Rudy', 'rudy_scared', 'Nie pytaj. Po prostu… nie pytaj.');
  // mały pomidor ucieka z gruzów
  const tm = new Actor({ id: 'pomidorek', x: 6, y: 5, img: g.art.obj('tomato'), solid: false, through: true, shadow: false, speed: 2.5 });
  g.world.actors.push(tm);
  await g.wait(30);
  g.sound.sfx('pop');
  g.jump(tm, 4, 12);
  await g.wait(20);
  g.label(tm, 'hehe', 1.4, '#ff8a7a');
  await g.move(tm, 'r r r r r');
  tm.visible = false;
  await g.balloon(p, 'question');
  await g.say('Rudy', 'rudy_serious', 'Asher. Widziałeś to?');
  await g.say('Asher', 'asher', 'Mordo, ja dziś widziałem wszystko. Idziemy na piwo.');
  await g.fadeOut(80);
  g.sound.music(null);
  // filmowa scenka: pomidorek w zaułku, menel, przemiana i epidemia (wstęp do rozdziału 3)
  await playOutbreak(g);
  g.tint = null; g.fightState = null;
  g.flag('fight', false); g.flag('noSave', false); g.flag('chapter2Done', true);
  g.saveGame(true);
  g.credits([
    { text: 'KONIEC ROZDZIAŁU 2', size: 1.5, col: '#ffe8a3', gap: 2.4 },
    { text: 'Zbyszek urósł', size: 1, col: '#c9d3f2', gap: 3 },
    { logo: true, size: 1.3 },
    { text: 'Blazer wciąż siedzi w piwnicy…', size: 1.1 },
    { text: '…a miasto należy już do umarłych.', size: 0.9, bold: false, gap: 3 },
    { text: 'Postacie', size: 0.8, col: '#9fb0dd' },
    { text: 'Rudy – elegancki, choć w musztardzie', size: 0.9, bold: false },
    { text: 'Asher – wiecznie wstawiony przyjaciel z ławki', size: 0.9, bold: false },
    { text: 'Ryuki – ogrodnik, porywacz, wypluty', size: 0.9, bold: false },
    { text: 'Blazer – przywiązany do krzesła, uczy się przyjaźni', size: 0.9, bold: false },
    { text: 'Zbyszek – pomidor, który urósł', size: 0.9, bold: false },
    { text: 'Mruczek – kot, który wiedział', size: 0.9, bold: false, gap: 3 },
    { text: 'Ciąg dalszy: Rozdział 3 – Martwa Lipowa', size: 1.1, col: '#ffe8a3' },
  ], () => g.startChapter(3));
}

async function leaveRuin(g) {
  if (g.flag('fight')) { await g.say('Rudy', 'rudy_serious', 'Nie ma odwrotu. Asher stoi w drzwiach i trzyma kciuki.'); const p = player(g); await g.move(p, 'u'); return; }
  await g.transfer('ulica', 5, 6, 'down', { sfx: 'door' });
}

/** Ponowienie walki po przegranej. */
export async function retryFight(g) {
  g.mapCache = {};
  g.world.overlays = [];
  g.flag('fight', false);
  const p = player(g);
  p.route = null; p.through = false; p.forced = false;
  g.fade.a = 1;
  await g.cutscene(() => startFight(g, false));
  await g.fadeIn(20);
}
