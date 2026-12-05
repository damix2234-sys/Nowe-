// Test logiki gry Blazer bez przeglądarki: budowa map, dostępność dróg, symulacja pościgu
// (automat biegnący do domu ucieka, automat idący zostaje złapany).
// Uruchomienie: node tools/logic-test.mjs
const fakeCtx = () => new Proxy({}, { get: (t, k) => (k in t ? t[k] : () => ({ addColorStop() {} })), set: (t, k, v) => { t[k] = v; return true; } });
globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: fakeCtx }) };

const { MAPS } = await import('../www/js/game/maps.js');
const { DATA } = await import('../www/js/game/data.js');
const { World, Actor } = await import('../www/js/engine/world.js');
const { pathLength } = await import('../www/js/engine/path.js');
const STORY = await import('../www/js/game/story.js');

let fails = 0;
const ok = (cond, msg) => { console.log(`${cond ? 'OK ' : 'BŁĄD'} ${msg}`); if (!cond) fails++; };

const fakeArt = { obj: () => ({ c: null, w: 16, h: 16 }), sheet: () => ({ c: null, fw: 24, fh: 32 }) };

function makeGame() {
  const g = {
    art: fakeArt, data: DATA, scene: 'map', busy: 0, windows: [], state: { flags: {}, items: [] },
    flag(n, v) { if (v === undefined) return this.state.flags[n]; this.state.flags[n] = v; return v; },
    hasItem(id) { return this.state.items.includes(id); },
    label() {}, sound: { sfx() {}, music() {} }, caught: false,
    cutscene(fn) { if (fn.name === 'caught') this.caught = true; else if (fn.name === 'spotted') this.spotted = true; },
    faceTo(a, b) { const dx = b.x - a.x, dy = b.y - a.y; if (Math.abs(dx) > Math.abs(dy)) a.dir = dx > 0 ? 2 : 1; else if (dy) a.dir = dy > 0 ? 0 : 3; },
    actor(id) { return this.world.actors.find((a) => a.id === id); },
  };
  g.world = new World(g);
  return g;
}

// ---------------------------------------------------------------------------------------------
// mapy
// ---------------------------------------------------------------------------------------------
const g0 = makeGame();
const dom = MAPS.dom.build(fakeArt, g0), ulica = MAPS.ulica.build(fakeArt, g0);
ok(dom.w === 14 && dom.h === 11, 'mapa domu 14×11');
ok(ulica.w === 44 && ulica.h === 30, 'mapa ulicy 44×30');
const pl = new Actor({ isPlayer: true });
const solidFor = (m, a) => (x, y) => m.isSolid(x, y, a);
ok(pathLength(dom.w, dom.h, 2, 6, 6, 10, solidFor(dom, pl)) < Infinity, 'dom: z łóżka do drzwi wyjściowych');
ok(pathLength(dom.w, dom.h, 6, 9, 3, 4, solidFor(dom, pl)) < Infinity, 'dom: od drzwi do Zbyszka');
g0.flag('plank', false);
ulica.special.set(ulica.idx(20, 24), (a) => a.isPlayer && !!g0.flag('plank'));
ok(pathLength(ulica.w, ulica.h, 5, 6, 19, 24, solidFor(ulica, pl)) < Infinity, 'ulica: od domu Blazera do deski w płocie (zaułek)');
const gateShut = (m, a) => (x, y) => (x === 23 && y === 15) || m.isSolid(x, y, a); // furtka zamknięta (obiekt na mapie)
ok(pathLength(ulica.w, ulica.h, 19, 24, 34, 23, gateShut(ulica, pl)) === Infinity, 'ogród zamknięty, dopóki deska nieznana');
g0.flag('plank', true);
ok(pathLength(ulica.w, ulica.h, 19, 24, 34, 23, solidFor(ulica, pl)) < Infinity, 'przez deskę do konewki');
const ry = new Actor({ id: 'ryuki' });
ok(pathLength(ulica.w, ulica.h, 31, 20, 23, 14, solidFor(ulica, ry)) < Infinity, 'Ryuki: z werandy przez furtkę na chodnik');
ok(ulica.isSolid(20, 24, ry), 'Ryuki nie przechodzi przez deskę');

// ---------------------------------------------------------------------------------------------
// symulacja pościgu
// ---------------------------------------------------------------------------------------------
function chase(run, route) {
  const g = makeGame();
  g.flag('plank', true); g.flag('chase', true);
  const map = MAPS.ulica.build(fakeArt, g);
  const actors = MAPS.ulica.events(g, map);
  const p = new Actor({ id: 'player', isPlayer: true, x: 34, y: 23, dir: 'right' });
  g.world.player = p;
  g.world.setMap(map, actors);
  const r = g.actor('ryuki');
  r.setPos(31, 20); r.speed = DATA.speed.ryukiChase; r.data.mode = 'chase'; r.data.delay = 45; r.data.shout = 9999; r.data.overlay = true;
  const WAY = route === 'alley' ? [[21, 24], [19, 24], [19, 15], [15, 14], [5, 10], [5, 6]] : [[21, 24], [19, 24], [14, 24], [5, 15], [5, 10], [5, 6]];
  let wi = 0, minD = 99;
  const dt = 1 / 60;
  for (let f = 0; f < 60 * 40; f++) {
    p.speed = run ? DATA.speed.run : DATA.speed.walk;
    if (!p.moving) {
      if (p.x === 5 && p.y === 6) return { escaped: true, minD, t: f / 60 };
      let [tx, ty] = WAY[wi];
      if (p.x === tx && p.y === ty) { wi = Math.min(wi + 1, WAY.length - 1); [tx, ty] = WAY[wi]; }
      let best = Infinity, bd = -1;
      for (let d = 0; d < 4; d++) {
        const nx = p.x + [0, -1, 1, 0][d], ny = p.y + [1, 0, 0, -1][d];
        if (map.isSolid(nx, ny, p)) continue;
        const L = pathLength(map.w, map.h, nx, ny, tx, ty, (x, y) => map.isSolid(x, y, p));
        if (L < best) { best = L; bd = d; }
      }
      if (bd >= 0) g.world.tryMove(p, bd);
    }
    p.step(dt);
    STORY.ryukiAI(r, dt, g);
    r.step(dt);
    minD = Math.min(minD, Math.hypot(r.rx - p.rx, r.ry - p.ry) / 16);
    if (g.caught) return { escaped: false, minD, t: f / 60 };
  }
  return { escaped: false, minD, t: 40, timeout: true };
}

const a = chase(true, 'alley'), b = chase(true, 'park'), c = chase(false, 'alley');
console.log('bieg zaułkiem', JSON.stringify(a)); console.log('bieg przez park', JSON.stringify(b)); console.log('chód zaułkiem', JSON.stringify(c));
ok(a.escaped && a.minD >= 1.3, 'biegiem przez zaułek da się uciec (z zapasem)');
ok(b.escaped && b.minD >= 1.3, 'biegiem przez park da się uciec (z zapasem)');
ok(!c.escaped && !c.timeout, 'idąc, Blazer zostaje złapany');

if (fails) { console.log(`\n${fails} błędów`); process.exit(1); }
console.log('\nWszystkie testy zaliczone.');
