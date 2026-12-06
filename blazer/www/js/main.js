// Blazer: punkt startowy gry.
import { Game } from './engine/game.js';
import { Art } from './art/index.js';
import { DATA } from './game/data.js';
import { MAPS } from './game/maps.js';
import * as S1 from './game/story.js';
import * as S2 from './game/story2.js';
import * as S3 from './game/story3.js';

const STORY = {
  ...S1, ...S2, ...S3,
  onLoad: async (g) => (await S3.onLoad3(g)) || S2.onLoad(g),
  retry: (g) => (g.flag('siege') ? S3.retrySiege(g) : g.flag('fight') ? S2.retryFight(g) : S1.retry(g)),
};
const game = new Game(document.getElementById('screen'), { art: new Art(), data: DATA, maps: MAPS, story: STORY });
window.__game = game;
game.art.load().then(() => game.start());
