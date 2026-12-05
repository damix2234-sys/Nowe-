// Zbiór grafiki gry: arkusze postaci, portrety, obrazy obiektów (z pamięcią podręczną), dymki, logo.
import { buildSheet, buildFace, drawBalloon, drawLabel, drawLogo, pixelText } from './chars.js';
import { objectImage } from './paint.js';
import { buildPortrait } from './portraits.js';
import { loadHD, hasHDSheet, buildHDSheet, hdFace } from './hd.js';

export class Art {
  constructor() { this.sheets = {}; this.faces = {}; this.objs = {}; }
  load() { return loadHD(); }
  sheet(name) { return this.sheets[name] || (this.sheets[name] = hasHDSheet(name) ? buildHDSheet(name) : buildSheet(name)); }
  face(name) { if (!(name in this.faces)) this.faces[name] = hdFace(name) || buildPortrait(name) || buildFace(name); return this.faces[name]; }
  obj(kind) { return this.objs[kind] || (this.objs[kind] = objectImage(kind)); }
  drawBalloon(g, b, x, y) { drawBalloon(g, b, x, y); }
  drawLabel(g, l, x, y) { drawLabel(g, l, x, y); }
  drawLogo(G, x, y, size, t) { drawLogo(G, x, y, size, t); }
  pixelText(g, s, x, y, col) { pixelText(g, s, x, y, col); }
}
