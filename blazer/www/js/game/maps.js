// Mapy: dom Blazera (wnętrze) i ulica z podwórkiem Blazera, zaułkiem i wypielęgnowanym ogrodem Ryukiego.
// Każda mapa: build() maluje warstwy i kolizje, events() tworzy postacie i obiekty z działaniami.
import { Painter } from '../art/paint.js';
import { Actor } from '../engine/world.js';
import { DIR } from '../engine/util.js';
import * as S from './story.js';
import { MAPS2, ulicaCh2 } from './maps2.js';
import { MAPS3, ulicaCh3 } from './story3.js';

// ---------------------------------------------------------------------------------------------
// pomocnicze: zdarzenie „obejrzyj” z tekstem
// ---------------------------------------------------------------------------------------------
const look = (x, y, lines, o = {}) => new Actor({
  x, y, trigger: 'action', solid: false, visible: false, priority: o.below ? 'below' : 'same', data: { far: !!o.far },
  run: async (g) => { for (const l of lines) { if (Array.isArray(l)) await g.say(l[0], l[1], l[2]); else await g.note(l); } },
});

export const MAPS = {
  // =============================================================================================
  // dom Blazera
  // =============================================================================================
  dom: {
    name: 'Dom Blazera',
    music: (g) => (g.flag('ending') ? null : 'dom'),
    build() {
      const P = new Painter('dom', 14, 11, 'floor');
      P.fill('kitchen', 9, 3, 4, 7);
      P.backWall(0, 0, 14, { paper: '#c9b98a' });
      P.sideWall(0, 3, 8); P.sideWall(13, 3, 8);
      P.bottomWall(1, 10, 12, [6]);
      P.frontWindow(3, 10); P.frontWindow(10, 10);
      P.obj(10, (lo) => { lo.fillStyle = '#24180f'; lo.fillRect(6 * 16, 10 * 16, 16, 16); lo.fillStyle = '#6a4a2a'; lo.fillRect(6 * 16 + 1, 10 * 16, 14, 3); });
      P.doormat(6, 9);
      P.wallItem('window', 3, 1); P.wallItem('window', 11, 1);
      P.wallItem('poster', 1, 1, '#2a2a2e'); P.wallItem('poster', 6, 1, '#c23b3b'); P.wallItem('clock', 8, 1);
      P.furniture('rug', 4, 5);
      P.furniture('bed', 1, 3);
      P.furniture('tv', 4, 3);
      P.furniture('desk', 7, 3);
      P.furniture('sofa', 4, 7);
      P.furniture('pizza', 8, 6);
      P.furniture('laundry', 1, 8);
      P.furniture('counter', 9, 3);
      P.furniture('shelf', 11, 3);
      P.furniture('fridge', 12, 3);
      P.furniture('table', 10, 6);
      P.furniture('chair', 9, 6);
      P.furniture('trash', 12, 9);
      return P.finish();
    },
    events(g) {
      const A = g.art;
      const plant = new Actor({ id: 'zbyszek', x: 3, y: 3, img: A.obj('plant'), trigger: 'action', run: S.lookPlant });
      plant.imgFrame = g.flag('plantStage') || 0;
      const can = new Actor({ id: 'konewka', x: 1, y: 6, img: A.obj('can_blazer'), trigger: 'action', run: S.takeOwnCan, visible: !g.hasItem('konewka') && !g.flag('ending') });
      return [
        plant, can,
        new Actor({ id: 'drzwi', x: 6, y: 10, trigger: 'touch', priority: 'below', solid: false, visible: false, run: S.leaveHouse }),
        new Actor({ x: 1, y: 3, trigger: 'action', solid: false, visible: false, run: S.bed }),
        new Actor({ x: 2, y: 3, trigger: 'action', solid: false, visible: false, run: S.bed }),
        ...[[2, 4], [2, 5], [1, 5]].map(([x, y]) => new Actor({ x, y, trigger: 'action', solid: false, visible: false, run: S.bed })),
        new Actor({ x: 3, y: 10, trigger: 'action', solid: false, visible: false, run: S.frontWindow }),
        new Actor({ x: 10, y: 10, trigger: 'action', solid: false, visible: false, run: S.frontWindow }),
        look(4, 3, ['Telewizor. Leci powtórka meczu z 2009 roku.', ['Blazer', 'blazer_sly', 'Znam wynik. I tak oglądam.']]),
        look(5, 3, ['Konsola i pad lepiący się od czipsów.']),
        look(7, 3, ['Komputer. Otwarta strona: „Jak zrobić końcówkę do konewki z butelki – 3 sposoby”.', ['Blazer', 'blazer_sad', 'Próbowałem wszystkich trzech. Zbyszek prawie utonął.']]),
        look(8, 3, ['Komputer. Pulpit zawalony memami o kotach.']),
        new Actor({ x: 8, y: 6, trigger: 'action', solid: false, visible: false, run: S.pizzaBoxes }),
        look(1, 8, ['Góra prania. Czystego? Brudnego? Nauka tego nie rozstrzygnie.']),
        look(4, 7, ['Kanapa. Między poduszkami: pilot, trzy frytki i moneta.', ['Blazer', 'blazer_happy', 'Moneta! Dzień zaczyna się świetnie.']]),
        look(5, 7, ['Kanapa. Pachnie chipsami paprykowymi.']),
        look(6, 7, ['Kanapa. Sprężyna wystaje i patrzy na ciebie.']),
        look(9, 3, ['Zlew pełen naczyń. Czekają, aż umyją się same.', ['Blazer', 'blazer', 'Kiedyś się doczekają.']]),
        look(10, 3, ['Blat. Kubek z napisem „NAJLEPSZY SĄSIAD”. Prezent od Ryukiego? Raczej nie.']),
        look(11, 3, ['Półka z płytami. Same zespoły metalowe i jedna płyta z kolędami.']),
        new Actor({ x: 12, y: 3, trigger: 'action', solid: false, visible: false, run: S.fridge }),
        look(10, 6, ['Stół. Ostatni posiłek przy nim zjadła mucha.']),
        look(11, 6, ['Stół. Lepki. Bardzo lepki.']),
        look(9, 6, ['Krzesło. Służy za wieszak.']),
        look(12, 9, ['Worek śmieci.', ['Blazer', 'blazer', 'Wyniosę jutro. Mówię tak od tygodnia.']]),

        look(6, 2, ['Plakat zespołu „Krwawy Ślimak”. Wokalista ma takie włosy jak Blazer. Prawie.']),
        look(1, 2, ['Plakat z czarnym kotem. Kot wygląda na rozczarowanego.']),
        look(8, 2, ['Zegar stoi na 11:47. Od dwóch lat.']),
        look(11, 2, ['Przez okno widać podwórko. Kanapa na trawniku czeka.']),
      ];
    },
  },

  // =============================================================================================
  // ulica Lipowa: podwórko Blazera, sąsiedzi, ulica, park, zaułek, ogród Ryukiego
  // =============================================================================================
  ulica: {
    name: 'Ulica Lipowa',
    music: (g) => (g.flag('chase') ? 'poscig' : 'osiedle'),
    onEnter: (g) => S.enterStreet(g),
    build() {
      const P = new Painter('ulica', 44, 30, 'grass');
      // ulica i chodniki
      P.fill('walk', 0, 10, 44, 1); P.fill('road', 0, 11, 44, 3); P.fill('walk', 0, 14, 44, 1);
      P.laneDashes(12, 0, 43); P.crosswalk(4, 11, 2, 3); P.manhole(15, 12); P.puddle(27, 13);
      // podwórko Blazera: chwasty, ścieżka, rupiecie, połamany płotek
      P.fill('weeds', 1, 6, 11, 3); P.fill('dirt', 5, 6, 1, 4);
      P.house(2, 1, 8, 3, 2, { style: 'blazer', door: 3, windows: [1, 6], chimney: 6 });
      P.fence('broken', 1, 9, 11, 9, [[5, 9], [6, 9], [8, 9]]);
      P.bush(8, 9); // krzak przy płotku Blazera (kryjówka Ryukiego w finale)
      P.junk('mailbox', 6, 9);
      P.junk('couch', 2, 7); P.junk('washer', 8, 7); P.junk('tires', 10, 7); P.junk('crates', 10, 6); P.junk('gnome', 7, 8); P.junk('bike', 1, 6);
      // dom sąsiadów (Nowakowie)
      P.house(14, 1, 8, 3, 2, { style: 'neighbor', door: 3, windows: [1, 6] });
      P.fill('stone', 17, 6, 1, 3);
      P.flowers(14, 6, 2, 1); P.flowers(20, 6, 2, 1, ['#ffffff', '#e8457c']);
      P.fence('picket', 13, 9, 22, 9, [[17, 9]]);
      P.tree(12, 7);
      // pusta działka
      P.fill('weeds', 23, 0, 21, 10);
      P.tree(27, 4); P.tree(35, 6); P.tree(40, 3, 'maple'); P.bush(31, 8); P.bush(24, 8);
      P.obj(8, (lo) => { const X = 30 * 16, Y = 8 * 16; lo.fillStyle = '#5e4630'; lo.fillRect(X + 7, Y + 4, 2, 11); lo.fillStyle = '#1d1416'; lo.fillRect(X + 1, Y - 4, 14, 9); lo.fillStyle = '#f4f0e0'; lo.fillRect(X + 2, Y - 3, 12, 7); lo.fillStyle = '#c23b3b'; lo.fillRect(X + 3, Y - 2, 10, 2); lo.fillRect(X + 3, Y + 1, 7, 1); });
      P.m.block(30, 8, 1, 1, false);
      // latarnie, samochody, kosze
      P.lamp(22, 10); P.lamp(30, 10); P.lamp(9, 14); P.lamp(38, 14);
      P.hydrant(26, 10); P.streetSign(1, 14); P.drain(8, 11, true); P.drain(25, 13, false); P.drain(36, 11, true);
      P.car(20, 11, '#c23b3b'); P.car(33, 13, '#3b6fd1');
      P.junk('bins', 3, 10);
      // park po zachodniej stronie
      P.tree(3, 18); P.tree(9, 17); P.tree(5, 24); P.tree(11, 26, 'maple'); P.tree(2, 28);
      P.bush(7, 21); P.bush(12, 20); P.bush(1, 22); P.flowers(7, 27, 2, 1); P.bench(5, 19);
      // zaułek wzdłuż płotu Ryukiego
      P.fill('weeds', 15, 15, 5, 15); P.fill('dirt', 17, 15, 2, 15);
      P.junk('bins', 16, 16); P.junk('tires', 15, 27); P.junk('crates', 19, 18);
      // posesja Ryukiego: wysoki płot, zadbany dom, szopa, trawnik w pasy, oczko wodne, warzywnik
      P.fill('lawn', 21, 16, 19, 13);
      P.fill('water', 29, 24, 5, 3);
      P.fill('paver', 26, 20, 11, 1); P.fill('paver', 23, 16, 1, 4);
      for (const [x, y] of [[23, 20], [24, 21], [25, 22], [26, 22], [28, 21], [27, 22]]) P.stepStone(x, y);
      P.house(26, 15, 11, 3, 2, { style: 'ryuki', door: 5, windows: [1, 3, 7, 9] });
      P.house(37, 16, 3, 1, 2, { style: 'shed', door: 1 });
      P.fence('tall', 20, 15, 25, 15, [[23, 15]]);
      P.fence('tall', 37, 15, 40, 15);
      P.fence('tall', 20, 16, 20, 29, [[20, 24]]);
      P.fence('tall', 40, 16, 40, 29);
      P.fence('tall', 21, 29, 39, 29);
      P.greenhouse(24, 16);
      P.raisedBed(21, 17, 2, 'cabbage');
      P.gardenTable(27, 20); P.grill(35, 20);
      P.gardenLamp(28, 23); P.gardenLamp(34, 27);
      P.raisedBed(37, 22, 2, 'tomato');
      P.tree(24, 26, 'apple'); P.tree(38, 26, 'pine');
      P.thuja(21, 21); P.thuja(21, 27); P.thuja(22, 28); P.thuja(39, 20);
      P.bush(24, 21); P.bush(24, 23); P.bush(26, 25, { flowers: '#e8457c' }); P.bush(26, 27); P.bush(36, 25, { flowers: '#f4f0f0' });
      P.birdbath(28, 27); P.stoneDeco(33, 22);
      P.junk('hose', 25, 19); P.junk('rake', 36, 19);
      P.waterAnim();
      const m = P.finish();
      m.region('ogrod', 21, 16, 19, 13);
      m.region('zaulek', 15, 15, 5, 15);
      m.region('staw', 29, 24, 5, 3);
      return m;
    },
    events(g, map) {
      if (g.flag('ch3')) return ulicaCh3(g, map);
      if (g.flag('ch2')) return ulicaCh2(g, map);
      const A = g.art;
      // obluzowana deska: przejście tylko dla Blazera (gdy już ją znalazł)
      map.special.set(map.idx(20, 24), (actor) => actor.isPlayer && !!g.flag('plank'));
      const list = [
        new Actor({ id: 'drzwiBlazera', x: 5, y: 5, trigger: 'touch', visible: false, solid: false, run: S.enterHouse }),
        new Actor({ id: 'deska', x: 20, y: 24, img: A.obj('plank'), trigger: 'action', solid: false, run: S.plank }),
        new Actor({ id: 'furtka', x: 23, y: 15, img: A.obj('gate'), trigger: 'action', run: S.gate }),
        new Actor({ id: 'konewkaRyukiego', x: 35, y: 23, img: A.obj(g.flag('stolen') ? 'can_empty' : 'can'), trigger: 'action', run: S.ryukiCan }),
        new Actor({ id: 'mruczek', x: 17, y: 21, sheet: A.sheet('cat'), speed: g.data.speed.cat, trigger: 'action', run: S.cat, update: S.catAI }),
        g.flag('ending')
          ? new Actor({ id: 'ryuki', x: 8, y: 8, dir: DIR.down, sheet: A.sheet('ryuki'), visible: false, solid: false, data: { mode: 'script' } })
          : new Actor({ id: 'ryuki', x: 30, y: 21, dir: DIR.down, sheet: A.sheet('ryuki'), speed: g.data.speed.ryukiPatrol, trigger: 'action', run: S.talkRyuki, update: S.ryukiAI }),
        new Actor({ id: 'rudy', x: 26, y: 10, dir: DIR.left, sheet: A.sheet('rudy_hd'), visible: false, solid: false }),
        look(6, 9, ['Skrzynka na listy. Rachunek. Rachunek. Upomnienie.'], {}),
        look(8, 7, ['Stara pralka. Teraz służy za stolik na piwo.']),
        look(2, 7, ['Kanapa na trawniku. Mama mówiła, że to niedorzeczne.', ['Blazer', 'blazer_sly', 'Mama się myliła. To salon letni.']]),
        look(3, 7, ['Kanapa. Ktoś na niej spał. Chyba kot. Oby kot.']),
        look(10, 7, ['Opony od samochodu, którego nie mam.']),
        look(10, 6, ['Skrzynki po piwie. Puste.', ['Blazer', 'blazer_sad', 'Niestety.']]),
        look(7, 8, ['Krasnal Heniek. Stracił nos w nieznanych okolicznościach.']),
        look(1, 6, ['Rower. Ostatnio jeździł nim ktoś w poprzednim stuleciu.']),
        look(3, 10, ['Kosze na śmieci. Zielony na plastik, szary na resztę. Blazer wszystko wrzuca do zielonego.']),
        look(17, 5, ['Drzwi państwa Nowaków. Kartka: „Wyjechaliśmy nad morze. Blazer, NIE pożyczaj kosiarki!”', ['Blazer', 'blazer_sly', 'Przecież oddałem. Prawie całą.']]),
        look(30, 8, ['Tabliczka: „DZIAŁKA NA SPRZEDAŻ”.', ['Blazer', 'blazer', 'Ciekawe, czy przyjmują zapłatę w kapslach.']]),
        look(20, 11, ['Samochód pana Nowaka. Lśni. W przeciwieństwie do Blazera.']),
        look(21, 11, ['Samochód pana Nowaka. Na tylnej szybie naklejka: „Nie parkuj na mojej trawie, Blazer”.']),
        look(33, 13, ['Niebieskie auto. Ktoś zostawił w środku kanapkę. Kusi.']),
        look(34, 13, ['Niebieskie auto. Zamknięte.']),
        look(16, 16, ['Kosze w zaułku. Śmierdzą jak niedzielny poranek u Blazera.']),
        look(29, 24, ['Oczko wodne ze złotymi rybkami. Ryuki pewnie zna każdą z imienia.'], {}),
        look(37, 22, ['Grządka z pomidorami Ryukiego. Ogromne, czerwone, lśniące.', ['Blazer', 'blazer_sad', 'Zbyszku, nie patrz. Proszę, nie patrz.']]),
        look(38, 22, ['Tabliczka: „Pomidory malinowe. NIE DOTYKAĆ. Policzone.”']),
        look(28, 23, ['Lampka solarna. Wypolerowana tak, że widać w niej odbicie Blazera.', ['Blazer', 'blazer_sad', 'Wolałbym nie widzieć.']]),
        look(34, 27, ['Lampka ogrodowa. Ustawiona dokładnie w równej odległości od stawu i płotu.']),
        look(38, 18, ['Szopa na narzędzia. Zamknięta na kłódkę. Ryuki ufa ludziom jak kot odkurzaczowi.']),
        look(31, 19, ['Drzwi domu Ryukiego. Wycieraczka: „WYTRZYJ BUTY. DWA RAZY.”']),
        look(25, 19, ['Zwinięty wąż ogrodowy. Ryuki zwija go w idealne kółeczka.']),
        look(24, 17, ['Szklarnia. Papryka, ogórki i termometr z dokładnością do pół stopnia.']),
        look(25, 17, ['Szklarnia. Na drzwiach grafik podlewania rozpisany na cały rok.']),
        look(21, 17, ['Grządka z kapustą. Rządki równe co do centymetra.']),
        look(22, 17, ['Kapusta. Ma się lepiej niż Blazer.']),
        look(27, 20, ['Stolik ogrodowy. Obrus przypięty klamerkami, żeby nie zwiał.']),
        look(28, 20, ['Dzbanek kompotu. Pachnie truskawkami. Blazer zaczyna się ślinić.']),
        look(35, 20, ['Grill. Wyczyszczony na błysk. Wygląda, jakby nikt nigdy niczego na nim nie upiekł.']),
        look(28, 27, ['Poidełko dla ptaków. Woda zmieniana codziennie, jak widać.']),
        look(26, 10, ['Hydrant. Czerwony. Blazer kiedyś się na niego nadział, wracając z imprezy.']),
        look(1, 14, ['Tabliczka: „ul. Lipowa”. Ktoś dopisał flamastrem: „Blazer śmierdzi”.', ['Blazer', 'blazer_sad', 'To nawet nie jest śmieszne. To jest prawda.']]),
        look(5, 19, ['Ławka w parku. Wyryte serduszko i napis „K + M”.']),
        look(6, 19, ['Ławka. Gołąb patrzy na Blazera podejrzliwie.']),
        look(36, 19, ['Grabie. Oparte o ścianę pod idealnym kątem czterdziestu pięciu stopni.']),
      ];
      // ryby w stawie
      for (const [x, y] of [[30, 24], [32, 25], [31, 26]]) list.push(new Actor({ x, y, img: A.obj('koi'), through: true, solid: false, priority: 'below', speed: 0.8, update: S.koiAI, trigger: 'action', run: async (gg) => gg.note('Złota rybka patrzy na Blazera z wyższością. Życzeń nie spełnia.') }));
      return list;
    },
  },
};
Object.assign(MAPS, MAPS2, MAPS3);
