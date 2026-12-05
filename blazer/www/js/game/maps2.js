// Mapy rozdziału 2: piwnica Ryukiego, wnętrze jego domu, zdewastowany dom Blazera
// oraz zdarzenia na ulicy Lipowej w czasie rozdziału 2 (Rudy i Asher szukają sposobu na roślinę).
import { Painter } from '../art/paint2.js';
import { Actor } from '../engine/world.js';
import { DIR } from '../engine/util.js';
import * as S2 from './story2.js';

const look = (x, y, lines, o = {}) => new Actor({
  x, y, trigger: 'action', solid: false, visible: false, priority: o.below ? 'below' : 'same', data: { far: !!o.far },
  run: async (g) => { for (const l of lines) { if (Array.isArray(l)) await g.say(l[0], l[1], l[2]); else await g.note(l); } },
});

export const MAPS2 = {
  // =============================================================================================
  // piwnica Ryukiego
  // =============================================================================================
  piwnica: {
    name: 'Piwnica Ryukiego',
    music: null,
    build() {
      const P = new Painter('piwnica', 12, 9, 'concrete');
      P.backWall(0, 0, 12, { paper: '#a9a69c' });
      P.sideWall(0, 3, 6); P.sideWall(11, 3, 6);
      P.bottomWall(1, 8, 10);
      P.wallDeco('pipes', 7, 0, { w: 4 });
      P.wallDeco('pegboard', 3, 1);
      P.wallDeco('smallwin', 9, 1);
      P.deco('stairs', 1, 3);
      P.deco('boxes', 3, 3);
      P.deco('boiler', 8, 3);
      P.deco('jars', 9, 3); P.deco('jars', 10, 3);
      P.deco('washer', 10, 5);
      P.deco('bchair', 6, 5);
      P.deco('workbench', 1, 6);
      P.deco('mower', 10, 7);
      P.deco('fdrain', 4, 7); P.deco('stain', 8, 6);
      P.m.block(5, 3, 3, 1, false); // telewizor na szafce
      P.wallDeco('bulb', 6, 3);
      return P.finish();
    },
    events(g) {
      const A = g.art;
      return [
        new Actor({ id: 'tv', x: 6, y: 3, img: A.obj('tv_pony'), solid: false, shadow: false }),
        look(9, 3, ['Półka z przetworami. Ogórki, dżem truskawkowy, kompot. Każdy słoik podpisany i opatrzony datą.']),
        look(10, 3, ['Słoiki z pomidorami. Etykieta: „Pomidory malinowe – rocznik 2024 – WYBITNY”.']),
        look(8, 3, ['Piec. Mruczy jak kot. Jedyny przyjazny dźwięk w tej piwnicy.']),
      ];
    },
  },

  // =============================================================================================
  // dom Ryukiego (wnętrze)
  // =============================================================================================
  dom_ryukiego: {
    name: 'Dom Ryukiego',
    music: 'sledztwo',
    build() {
      const P = new Painter('dom_ryukiego', 16, 11, 'parquet');
      P.fill('tiles', 11, 3, 4, 7);
      P.backWall(0, 0, 16, { paper: '#e6dcc4' });
      P.sideWall(0, 3, 8); P.sideWall(15, 3, 8);
      P.bottomWall(1, 10, 14, [7]);
      P.obj(10, (lo) => { lo.fillStyle = '#2a1e14'; lo.fillRect(7 * 16, 10 * 16, 16, 16); lo.fillStyle = '#5b3d26'; lo.fillRect(7 * 16 + 1, 10 * 16, 14, 3); });
      P.doormat(7, 9, '#5a6a3a');
      P.wallItem('window', 3, 1); P.wallItem('window', 12, 1);
      P.wallDeco('frame', 5, 1); P.wallDeco('photo', 9, 1); P.wallDeco('frame', 10, 1); P.wallDeco('cellar', 7, 1);
      P.wallItem('clock', 14, 1);
      P.deco('tvunit', 1, 3);
      P.deco('bookshelf', 4, 3); P.deco('bookshelf', 5, 3);
      P.deco('desk2', 8, 3);
      P.deco('monstera', 10, 3);
      P.deco('kcounter', 11, 3); P.deco('kcabinet', 13, 3); P.deco('fridge2', 14, 3);
      P.deco('rug2', 2, 5);
      P.deco('coffeetable', 2, 6);
      P.deco('sofa2', 1, 8);
      P.deco('armchair', 5, 6);
      P.deco('monstera', 1, 6);
      P.deco('dtable', 12, 6); P.deco('dchair', 11, 6); P.deco('dchair', 14, 6);
      P.deco('monstera', 14, 9);
      return P.finish();
    },
    events(g) {
      const A = g.art;
      const nb = new Actor({ id: 'dziennik', x: 9, y: 3, img: A.obj('notebook'), trigger: 'action', solid: false, shadow: false, run: S2.notebook, visible: !g.hasItem('dziennik') });
      nb.img = { ...nb.img, oy: -5 };
      const list = [
        nb,
        new Actor({ x: 7, y: 10, trigger: 'touch', priority: 'below', solid: false, visible: false, run: S2.leaveRyukiHouse }),
        new Actor({ x: 7, y: 2, trigger: 'action', solid: false, visible: false, run: S2.cellarDoor }),
        new Actor({ x: 13, y: 3, trigger: 'action', solid: false, visible: false, run: S2.saltCabinet }),
        look(1, 3, ['Telewizor. Na nośniku USB podpisanym „DO PIWNICY” leży sterta płyt z kreskówkami o kucykach.', ['Rudy', 'rudy_serious', 'Dziwny człowiek.']]),
        look(2, 3, ['Szafka RTV. Piloty ułożone od największego do najmniejszego.']),
        look(4, 3, ['Regał z książkami: „Pomidor – mój przyjaciel”, „Trawnik idealny”, „Jak przetrwać sąsiada”.']),
        look(5, 3, ['Regał. Cała półka o nawozach. Na grzbiecie jednej: „TURBO-WZROST X – notatki”. Pusto, ktoś ją wyjął.']),
        look(8, 3, ['Biurko. Ołówki zatemperowane, linijka, kalkulator. Ani jednego okruszka.']),
        look(10, 3, ['Monstera. Liście przecierane na mokro. Codziennie.']),
        look(11, 3, ['Zlew. Lśni. Rudy widzi w nim swoje odbicie w musztardowej marynarce.', ['Rudy', 'rudy_sad', 'Nie patrz, Rudy. Nie patrz.']]),
        look(12, 3, ['Blat. Deska do krojenia, nóż, pojemnik z napisem „SÓL – kuchenna”. Pusty.']),
        look(14, 3, ['Lodówka. Na drzwiach magnes: „Kto je, nie kradnie”. I grafik obiadów na cały miesiąc.']),
        look(12, 6, ['Stół. Miska z pomidorami malinowymi.', ['Asher', 'asher_happy', 'Mordo, kanapeczkę bym zrobił.']]),
        look(13, 6, ['Obrus wykrochmalony tak, że mógłby stać sam.']),
        look(5, 6, ['Fotel. Na oparciu złożony w kostkę kocyk.']),
        look(2, 8, ['Kanapa. Poduszki ułożone pod kątem prostym.', ['Asher', 'asher', 'Mógłbym się zdrzemnąć…'], ['Rudy', 'rudy_angry', 'Nie teraz!']]),
        look(3, 6, ['Stolik. Na nim „Działkowiec” z zakreślonym artykułem: „Nawozy domowe – czy to legalne?”']),
        look(5, 2, ['Dyplom: „Złota Konewka 2023 – za najpiękniejszy ogród osiedla”.']),
        look(9, 2, ['Zdjęcie: Ryuki dumnie trzyma ogromną cukinię. Cukinia ma… zęby?']),
        look(10, 2, ['Dyplom: „Złota Konewka 2024”. Obok pusty gwóźdź na rok 2025.']),
      ];
      list.push(...S2.followers(g));
      return list;
    },
  },

  // =============================================================================================
  // zdewastowany dom Blazera
  // =============================================================================================
  dom_ruina: {
    name: 'Dom Blazera (?)',
    music: null,
    build() {
      const P = new Painter('dom_ruina', 14, 11, 'ruin');
      P.backWall(0, 0, 14, { paper: '#9a8c62' });
      P.sideWall(0, 3, 8); P.sideWall(13, 3, 8);
      P.bottomWall(1, 10, 12, [6]);
      P.frontWindow(3, 10); P.frontWindow(10, 10);
      P.obj(10, (lo) => { lo.fillStyle = '#24180f'; lo.fillRect(6 * 16, 10 * 16, 16, 16); lo.fillStyle = '#6a4a2a'; lo.fillRect(6 * 16 + 1, 10 * 16, 14, 3); lo.fillStyle = '#3a2614'; lo.fillRect(6 * 16 + 3, 10 * 16 + 4, 9, 2); });
      P.wallItem('window', 3, 1); P.wallItem('window', 11, 1);
      P.wallItem('poster', 1, 1, '#2a2a2e');
      P.wallDeco('vinesW', 0, 1, { w: 5 }); P.wallDeco('vinesW', 8, 1, { w: 6 });
      P.deco('bedBroken', 1, 3);
      P.deco('debris', 8, 3); P.deco('debris', 9, 3);
      P.deco('tvBroken', 10, 3);
      P.deco('hole', 8, 6); P.deco('hole', 4, 7);
      P.deco('wardrobeDown', 10, 7);
      P.deco('debris', 1, 9); P.deco('debris', 12, 9);
      P.deco('fridgeDown', 11, 6);
      // roślina w miejscu kanapy i dywanu: blokuje 3×2 kafelki
      P.m.block(5, 3, 3, 2, false);
      for (const [x, y, len, dir] of [[3, 5, 2, 'h'], [7, 5, 4, 'h'], [2, 6, 2, 'v'], [6, 5, 3, 'v']]) P.deco('vinesF', x, y, { len, dir });
      for (const [x, y] of [[4, 5], [9, 5], [3, 8], [7, 8], [10, 9], [5, 9]]) P.deco('leaves', x, y);
      P.deco('boxesFlat', 7, 7); P.deco('shards', 3, 9); P.deco('shards', 10, 9); P.deco('puddleIn', 9, 8);
      P.deco('crack', 5, 6); P.deco('crack', 11, 5); P.deco('crack', 2, 8);
      return P.finish();
    },
    events(g) {
      return S2.ruinEvents(g);
    },
  },
};

/** Zdarzenia ulicy w rozdziale 2 (zastępują zdarzenia z rozdziału 1). */
export function ulicaCh2(g, map) {
  const A = g.art;
  map.special.set(map.idx(20, 24), (actor) => actor.isPlayer);
  const open = !!g.flag('gateOpen');
  const gate = new Actor({ id: 'furtka', x: 23, y: 15, img: A.obj('gate'), trigger: 'action', run: S2.gateCh2, solid: !open });
  gate.imgFrame = open ? 1 : 0;
  const list = [
    gate,
    new Actor({ id: 'drzwiBlazera', x: 5, y: 5, trigger: 'touch', visible: false, solid: false, run: S2.blazerDoor }),
    new Actor({ id: 'drzwiRyukiego', x: 31, y: 19, trigger: 'touch', visible: false, solid: false, run: S2.ryukiDoor }),
    new Actor({ id: 'szopa', x: 38, y: 18, trigger: 'touch', visible: false, solid: false, run: S2.shed }),
    new Actor({ id: 'mruczek', x: 17, y: 21, sheet: A.sheet('cat'), speed: g.data.speed.cat, trigger: 'action', run: S2.catCh2, update: S2.catAI }),
    // krzaki w parku: schowek Ashera
    ...[[7, 21], [12, 20], [1, 22]].map(([x, y], i) => new Actor({ x, y, trigger: 'action', solid: false, visible: false, run: (gg) => S2.parkBush(gg, i) })),
    look(26, 10, ['Hydrant. Rudy się o niego potknął wracając z wesela kuzyna. Dwa razy.']),
    look(1, 14, ['Tabliczka: „ul. Lipowa”. Ktoś dopisał flamastrem: „Blazer śmierdzi”.', ['Rudy', 'rudy_serious', 'Prawda.']]),
    look(38, 22, ['Tabliczka: „Pomidory malinowe. NIE DOTYKAĆ. Policzone.”', ['Asher', 'asher', 'Ile ich jest?'], ['Rudy', 'rudy_serious', 'Za dużo jak na jeden dzień z pomidorami.']]),
    look(37, 22, ['Grządka z pomidorami Ryukiego. Zwykłe, grzeczne pomidory. Na razie.']),
    look(24, 17, ['Szklarnia. Na drzwiach kartka: „Próbka nr 7 – NIE OTWIERAĆ”. W środku pusto. Na szczęście.']),
    look(35, 20, ['Grill. Wyczyszczony na błysk.', ['Asher', 'asher_happy', 'Po wszystkim zrobimy kiełbaski.']]),
    look(27, 20, ['Stolik ogrodowy z dzbankiem kompotu.', ['Asher', 'asher', 'Kompot. Smutny napój.']]),
    look(28, 27, ['Poidełko dla ptaków.']),
    look(29, 24, ['Oczko wodne. Złote rybki nerwowo krążą. Wyczuwają, że coś jest nie tak.'], {}),
    look(36, 19, ['Grabie. Rudy rozważa je jako broń. Rozsądek wygrywa.']),
    look(25, 19, ['Wąż ogrodowy zwinięty w idealne kółeczka.']),
    look(6, 9, ['Skrzynka Blazera. Wystaje z niej upomnienie z elektrowni i ulotka pizzerii.']),
    look(2, 7, ['Kanapa na trawniku Blazera. Zarośnięta pnączem, które wypełzło z domu.']),
    look(8, 7, ['Pralka-stolik. Ktoś na niej zostawił niedopite piwo.', ['Asher', 'asher_happy', 'O, to moje!'], ['Rudy', 'rudy_angry', 'Zostaw.']]),
    look(5, 19, ['Ławka Ashera. Na desce wyryte: „Asher tu spał”. I niżej: „i tu”. I jeszcze niżej: „i tu też”.']),
    look(6, 19, ['Ławka. Pachnie piwem i przygodą.']),
    look(17, 9, ['Furtka sąsiadów. U Nowaków ciemno. Wyjechali nad morze, szczęściarze.']),
    look(34, 13, ['Niebieskie auto. Zamknięte.']),
    look(20, 11, ['Czerwone auto. Na szybie mandat.']),
  ];
  for (const [x, y] of [[30, 24], [32, 25], [31, 26]]) list.push(new Actor({ x, y, img: A.obj('koi'), through: true, solid: false, priority: 'below', speed: 0.8, update: S2.koiAI, trigger: 'action', run: async (gg) => gg.note('Złota rybka. Pływa szybciej niż zwykle.') }));
  // Asher śpi na ławce, dopóki Rudy go nie obudzi
  if (!g.flag('asher')) {
    const as = new Actor({ id: 'asher', x: 5, y: 19, dir: DIR.down, sheet: A.sheet('asher'), solid: false, trigger: 'action', run: S2.talkAsherBench });
    as.pose = 'bench'; as.shadow = false; as.z = 4;
    list.push(as);
  }
  list.push(...S2.followers(g));
  return list;
}
