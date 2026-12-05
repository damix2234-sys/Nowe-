// Interfejs w stylu RPG Makera: okno wiadomości z portretem i imieniem, wybory, menu pauzy, ekran tytułowy,
// ekran przegranej, napisy końcowe, komunikaty, cel misji. Rysowany w rozdzielczości ekranu (ostry tekst).

const FONT = '"Trebuchet MS", "Segoe UI", Roboto, "DejaVu Sans", sans-serif';

/** Okno w stylu RPG Makera: granatowy gradient, jasna ramka, zaokrąglone rogi. */
export function drawWindow(G, x, y, w, h, u, alpha = 0.88) {
  const r = 6 * u;
  G.save();
  G.globalAlpha = alpha;
  const gr = G.createLinearGradient(0, y, 0, y + h);
  gr.addColorStop(0, '#24345e'); gr.addColorStop(1, '#0d1530');
  G.fillStyle = gr;
  roundRect(G, x, y, w, h, r); G.fill();
  G.globalAlpha = 1;
  G.lineWidth = 2 * u; G.strokeStyle = '#e6ecff';
  roundRect(G, x + u, y + u, w - 2 * u, h - 2 * u, r); G.stroke();
  G.lineWidth = u; G.strokeStyle = 'rgba(0,0,0,0.6)';
  roundRect(G, x + 2.5 * u, y + 2.5 * u, w - 5 * u, h - 5 * u, r * 0.8); G.stroke();
  G.restore();
}
export function roundRect(G, x, y, w, h, r) {
  G.beginPath();
  G.moveTo(x + r, y); G.lineTo(x + w - r, y); G.quadraticCurveTo(x + w, y, x + w, y + r);
  G.lineTo(x + w, y + h - r); G.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  G.lineTo(x + r, y + h); G.quadraticCurveTo(x, y + h, x, y + h - r);
  G.lineTo(x, y + r); G.quadraticCurveTo(x, y, x + r, y); G.closePath();
}

/** Tekst z obrysem (czytelny na każdym tle). */
export function textOut(G, s, x, y, size, col = '#fff', align = 'left', weight = 'bold', out = 'rgba(0,0,0,0.85)') {
  G.font = `${weight} ${size}px ${FONT}`;
  G.textAlign = align; G.textBaseline = 'alphabetic';
  G.lineJoin = 'round'; G.lineWidth = Math.max(2, size * 0.18); G.strokeStyle = out;
  G.strokeText(s, x, y);
  G.fillStyle = col; G.fillText(s, x, y);
}

const COLORS = { y: '#ffe066', r: '#ff6b6b', g: '#8be28b', b: '#8ec5ff', w: '#ffffff', p: '#ffb3e6' };

/** Podział tekstu z kolorami {y}…{/} na linie mieszczące się w szerokości. */
function layout(G, text, maxW, size) {
  G.font = `bold ${size}px ${FONT}`;
  const lines = [];
  for (const para of text.split('\n')) {
    let line = [], lineW = 0, col = '#ffffff';
    const tokens = para.split(/(\{[a-z/]\})/).filter(Boolean);
    const words = [];
    for (const tk of tokens) {
      const m = /^\{([a-z/])\}$/.exec(tk);
      if (m) { col = m[1] === '/' ? '#ffffff' : COLORS[m[1]] || '#ffffff'; continue; }
      for (const w of tk.split(/(\s+)/)) if (w) words.push({ w, col });
    }
    for (const wd of words) {
      const ww = G.measureText(wd.w).width;
      if (lineW + ww > maxW && line.length && wd.w.trim()) { lines.push(line); line = []; lineW = 0; if (!wd.w.trim()) continue; }
      line.push({ ...wd, x: lineW });
      lineW += ww;
    }
    lines.push(line);
  }
  return lines;
}

// ---------------------------------------------------------------------------------------------
// okno wiadomości
// ---------------------------------------------------------------------------------------------
export class MessageBox {
  constructor(game, { name = '', face = null, text = '', pos = 'bottom' }) {
    this.game = game; this.name = name; this.face = face; this.text = text; this.pos = pos;
    this.shown = 0; this.done = false; this.t = 0; this.lines = null; this.total = 0;
    this.open = 0;
  }
  update(inp) {
    this.t++;
    this.open = Math.min(1, this.open + 0.25);
    if (!this.lines) return;
    const sp = this.game.settings.textSpeed;
    if (this.shown < this.total) {
      const before = Math.floor(this.shown);
      this.shown = Math.min(this.total, this.shown + sp);
      if (Math.floor(this.shown) !== before && Math.floor(this.shown) % 3 === 0 && this.game.settings.textSound) this.game.sound.sfx('text');
      if (inp.ok && this.t > 4) this.shown = this.total;
    } else if (inp.ok || (inp.cancel && this.t > 10)) { this.done = true; this.game.sound.sfx('cursor'); }
  }
  draw(G, W, H, u) {
    const pad = 12 * u;
    const bh = Math.round(H * 0.3), bw = Math.min(W - 24 * u, 900 * u);
    const bx = Math.round((W - bw) / 2), by = this.pos === 'top' ? Math.round(12 * u) : Math.round(H - bh - 10 * u);
    const k = this.open;
    G.save();
    if (k < 1) { G.translate(bx + bw / 2, by + bh / 2); G.scale(1, k); G.translate(-(bx + bw / 2), -(by + bh / 2)); }
    drawWindow(G, bx, by, bw, bh, u);
    G.restore();
    if (k < 1) return;
    let tx = bx + pad;
    const art = this.game.art;
    if (this.face) {
      const fs = bh - 2 * pad;
      const img = art.face(this.face);
      if (img) {
        G.imageSmoothingEnabled = img.width > 64;
        G.imageSmoothingQuality = 'high';
        G.fillStyle = 'rgba(0,0,0,0.35)'; G.fillRect(bx + pad, by + pad, fs, fs);
        G.drawImage(img, bx + pad, by + pad, fs, fs);
        G.imageSmoothingEnabled = false;
        G.strokeStyle = 'rgba(230,236,255,0.75)'; G.lineWidth = 1.5 * u; G.strokeRect(bx + pad, by + pad, fs, fs);
      }
      tx += fs + pad;
    }
    const size = Math.round(Math.min(H * 0.052, 22 * u));
    if (!this.lines) {
      this.lines = layout(G, this.text, bx + bw - pad - tx, size);
      this.total = this.lines.reduce((a, l) => a + l.reduce((b, w) => b + w.w.length, 0), 0);
      this.lineH = size * 1.32;
    }
    // imię mówiącego w osobnym okienku
    if (this.name) {
      G.font = `bold ${size}px ${FONT}`;
      const nw = G.measureText(this.name).width + 22 * u, nh = size * 1.6;
      const nx = bx + (this.face ? 0 : 0), ny = by - nh + 3 * u;
      drawWindow(G, nx, ny, nw, nh, u, 0.92);
      textOut(G, this.name, nx + 11 * u, ny + nh * 0.68, size, '#ffe8a3');
    }
    let left = Math.floor(this.shown);
    let y = by + pad + size;
    for (const line of this.lines) {
      for (const wd of line) {
        if (left <= 0) break;
        const s = wd.w.slice(0, left);
        left -= wd.w.length;
        textOut(G, s, tx + wd.x, y, size, wd.col, 'left', 'bold', 'rgba(0,0,0,0.7)');
      }
      y += this.lineH;
      if (left <= 0) break;
    }
    if (this.shown >= this.total && Math.floor(this.t / 14) % 2 === 0) {
      const ax = bx + bw - pad - 6 * u, ay = by + bh - pad - 2 * u;
      G.fillStyle = '#ffe8a3';
      G.beginPath(); G.moveTo(ax - 6 * u, ay - 6 * u); G.lineTo(ax + 6 * u, ay - 6 * u); G.lineTo(ax, ay + 2 * u); G.closePath(); G.fill();
    }
  }
}

// ---------------------------------------------------------------------------------------------
// wybór (lista opcji)
// ---------------------------------------------------------------------------------------------
export class ChoiceBox {
  constructor(game, options, { cancel = -1, title = '' } = {}) {
    this.game = game; this.options = options; this.cancelIdx = cancel; this.title = title;
    this.sel = 0; this.done = false; this.result = -1; this.t = 0; this.rects = [];
  }
  update(inp) {
    this.t++;
    const n = this.options.length;
    if (inp.hit('up')) { this.sel = (this.sel + n - 1) % n; this.game.sound.sfx('cursor'); }
    if (inp.hit('down')) { this.sel = (this.sel + 1) % n; this.game.sound.sfx('cursor'); }
    if (inp.hit('tap') && this.rects.length) {
      const x = inp.tapX * this.game.dpr, y = inp.tapY * this.game.dpr;
      const i = this.rects.findIndex((r) => x >= r[0] && x <= r[0] + r[2] && y >= r[1] && y <= r[1] + r[3]);
      if (i >= 0) { this.sel = i; this.pick(i); return; }
      return;
    }
    if (inp.hit('ok') && this.t > 3) this.pick(this.sel);
    else if (inp.cancel && this.cancelIdx >= 0) { this.result = this.cancelIdx; this.done = true; this.game.sound.sfx('cancel'); }
  }
  pick(i) { this.result = i; this.done = true; this.game.sound.sfx('ok'); }
  draw(G, W, H, u) {
    const size = Math.round(Math.min(H * 0.052, 22 * u));
    G.font = `bold ${size}px ${FONT}`;
    const iw = Math.max(...this.options.map((o) => G.measureText(o).width)) + 60 * u;
    const ih = size * 1.9;
    const w = Math.max(iw, 180 * u), h = ih * this.options.length + 20 * u;
    const x = Math.round(W - w - 20 * u), y = Math.round(H - Math.round(H * 0.3) - 16 * u - h - 30 * u);
    drawWindow(G, x, Math.max(10 * u, y), w, h, u, 0.94);
    const y0 = Math.max(10 * u, y) + 10 * u;
    this.rects = [];
    this.options.forEach((o, i) => {
      const ry = y0 + i * ih;
      this.rects.push([x, ry, w, ih]);
      if (i === this.sel) {
        G.fillStyle = `rgba(255,255,255,${0.16 + 0.06 * Math.sin(this.t / 6)})`;
        roundRect(G, x + 8 * u, ry + 2 * u, w - 16 * u, ih - 4 * u, 4 * u); G.fill();
        G.fillStyle = '#ffe8a3';
        const ax = x + 18 * u, ay = ry + ih / 2;
        G.beginPath(); G.moveTo(ax - 5 * u, ay - 6 * u); G.lineTo(ax + 4 * u, ay); G.lineTo(ax - 5 * u, ay + 6 * u); G.closePath(); G.fill();
      }
      textOut(G, o, x + 30 * u, ry + ih * 0.66, size, i === this.sel ? '#ffffff' : '#c9d3f2');
    });
  }
}

// ---------------------------------------------------------------------------------------------
// menu pauzy: przedmioty, cel, opcje, zapis
// ---------------------------------------------------------------------------------------------
export class PauseMenu {
  constructor(game) {
    this.game = game; this.done = false; this.t = 0;
    this.page = 'main'; this.sel = 0; this.rects = [];
    this.items = ['Przedmioty', 'Cel', 'Opcje', 'Zapisz grę', 'Wróć do tytułu', 'Wróć do gry'];
  }
  update(inp) {
    this.t++;
    const g = this.game;
    const list = this.list();
    const n = list.length;
    if (inp.hit('up') && n) { this.sel = (this.sel + n - 1) % n; g.sound.sfx('cursor'); }
    if (inp.hit('down') && n) { this.sel = (this.sel + 1) % n; g.sound.sfx('cursor'); }
    if (this.page === 'opts' && (inp.hit('left') || inp.hit('right'))) { this.adjust(this.sel, inp.hit('right') ? 1 : -1); return; }
    let tapped = -1;
    if (inp.hit('tap') && this.rects.length) {
      const x = inp.tapX * g.dpr, y = inp.tapY * g.dpr;
      tapped = this.rects.findIndex((r) => x >= r[0] && x <= r[0] + r[2] && y >= r[1] && y <= r[1] + r[3]);
      if (tapped >= 0) this.sel = tapped;
      else if (this.closeRect && x >= this.closeRect[0] && x <= this.closeRect[0] + this.closeRect[2] && y >= this.closeRect[1] && y <= this.closeRect[1] + this.closeRect[3]) { this.back(); return; }
    }
    if ((inp.hit('ok') && this.t > 3) || tapped >= 0) this.activate(this.sel, tapped >= 0);
    else if (inp.cancel || (inp.hit('menu') && this.t > 3)) this.back();
  }
  back() {
    const g = this.game;
    g.sound.sfx('cancel');
    if (this.page === 'main') this.done = true;
    else { this.page = 'main'; this.sel = 0; }
  }
  list() {
    const g = this.game;
    if (this.page === 'main') return this.items;
    if (this.page === 'items') return g.state.items.length ? g.state.items.map((id) => g.data.items[id].name) : ['(pusto)'];
    if (this.page === 'opts') {
      const s = g.settings;
      return [`Muzyka: ${Math.round(s.music * 10)}`, `Efekty: ${Math.round(s.sfx * 10)}`, `Tempo tekstu: ${['wolno', 'normalnie', 'szybko', 'od razu'][s.textSpeedIdx]}`, `Zawsze biegnij: ${s.alwaysRun ? 'tak' : 'nie'}`, `Dźwięk tekstu: ${s.textSound ? 'tak' : 'nie'}`, 'Gotowe'];
    }
    return [];
  }
  adjust(i, d) {
    const g = this.game, s = g.settings;
    if (i === 0) s.music = Math.max(0, Math.min(1, Math.round((s.music + d * 0.1) * 10) / 10));
    if (i === 1) s.sfx = Math.max(0, Math.min(1, Math.round((s.sfx + d * 0.1) * 10) / 10));
    if (i === 2) s.textSpeedIdx = (s.textSpeedIdx + d + 4) % 4;
    if (i === 3) s.alwaysRun = !s.alwaysRun;
    if (i === 4) s.textSound = !s.textSound;
    g.applySettings();
    g.sound.sfx('cursor');
  }
  activate(i, tap) {
    const g = this.game;
    if (this.page === 'main') {
      g.sound.sfx('ok');
      if (i === 0) { this.page = 'items'; this.sel = 0; }
      else if (i === 1) { this.page = 'goal'; this.sel = 0; }
      else if (i === 2) { this.page = 'opts'; this.sel = 0; }
      else if (i === 3) { if (g.canSave()) { g.saveGame(); g.toast('Zapisano grę'); } else g.toast('Teraz nie można zapisać!'); this.done = true; }
      else if (i === 4) { this.done = true; g.toTitle(); }
      else this.done = true;
    } else if (this.page === 'opts') {
      if (i === 5) { this.page = 'main'; this.sel = 2; g.sound.sfx('ok'); }
      else this.adjust(i, tap ? 1 : 1);
    } else if (this.page === 'items' || this.page === 'goal') { this.page = 'main'; this.sel = 0; g.sound.sfx('cancel'); }
  }
  draw(G, W, H, u) {
    const g = this.game;
    G.fillStyle = 'rgba(0,0,0,0.45)'; G.fillRect(0, 0, W, H);
    const size = Math.round(Math.min(H * 0.05, 22 * u));
    const w = Math.min(W - 40 * u, 560 * u), x = Math.round((W - w) / 2);
    const h = Math.min(H - 30 * u, 330 * u), y = Math.round((H - h) / 2);
    drawWindow(G, x, y, w, h, u, 0.95);
    const titles = { main: 'Menu', items: 'Przedmioty', goal: 'Cel', opts: 'Opcje' };
    textOut(G, titles[this.page], x + 18 * u, y + 18 * u + size, size * 1.15, '#ffe8a3');
    // przycisk zamknięcia (dotyk)
    const cs = 30 * u;
    this.closeRect = [x + w - cs - 10 * u, y + 10 * u, cs, cs];
    G.strokeStyle = '#e6ecff'; G.lineWidth = 2 * u;
    G.beginPath(); G.moveTo(this.closeRect[0] + 8 * u, this.closeRect[1] + 8 * u); G.lineTo(this.closeRect[0] + cs - 8 * u, this.closeRect[1] + cs - 8 * u);
    G.moveTo(this.closeRect[0] + cs - 8 * u, this.closeRect[1] + 8 * u); G.lineTo(this.closeRect[0] + 8 * u, this.closeRect[1] + cs - 8 * u); G.stroke();
    const top = y + 30 * u + size * 1.4;
    this.rects = [];
    if (this.page === 'goal') {
      const lines = layout(G, g.state.objective || 'Brak celu.', w - 40 * u, size);
      let yy = top + size;
      for (const l of lines) { for (const wd of l) textOut(G, wd.w, x + 20 * u + wd.x, yy, size, wd.col); yy += size * 1.4; }
      textOut(G, `Czas gry: ${g.playTimeText()}`, x + 20 * u, y + h - 18 * u, size * 0.8, '#9fb0dd', 'left', 'normal');
      return;
    }
    const list = this.list();
    const ih = size * 1.75;
    list.forEach((o, i) => {
      const ry = top + i * ih;
      this.rects.push([x + 10 * u, ry, w - 20 * u, ih]);
      if (i === this.sel) { G.fillStyle = 'rgba(255,255,255,0.15)'; roundRect(G, x + 12 * u, ry + 2 * u, w - 24 * u, ih - 4 * u, 4 * u); G.fill(); }
      textOut(G, o, x + 26 * u, ry + ih * 0.68, size, i === this.sel ? '#ffffff' : '#c9d3f2');
      if (this.page === 'opts' && i < 5 && i === this.sel) textOut(G, '◀ ▶', x + w - 26 * u, ry + ih * 0.68, size * 0.85, '#ffe8a3', 'right');
    });
    if (this.page === 'items' && g.state.items.length) {
      const it = g.data.items[g.state.items[Math.min(this.sel, g.state.items.length - 1)]];
      const lines = layout(G, it.desc, w - 40 * u, size * 0.85);
      let yy = y + h - 20 * u - (lines.length - 1) * size * 1.15;
      for (const l of lines) { for (const wd of l) textOut(G, wd.w, x + 20 * u + wd.x, yy, size * 0.85, '#c9d3f2', 'left', 'normal'); yy += size * 1.15; }
    }
  }
}
