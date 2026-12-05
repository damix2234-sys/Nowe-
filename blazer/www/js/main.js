// Blazer: punkt startowy gry.
import { Game } from './engine/game.js';
import { Art } from './art/index.js';
import { DATA } from './game/data.js';
import { MAPS } from './game/maps.js';
import * as STORY from './game/story.js';

const game = new Game(document.getElementById('screen'), { art: new Art(), data: DATA, maps: MAPS, story: STORY });
window.__game = game;
game.start();
