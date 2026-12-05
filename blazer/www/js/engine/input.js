// Sterowanie: klawiatura (strzałki/WASD, Z/Spacja/Enter = akcja, X/Esc = anuluj/menu, Shift = bieg)
// oraz ekran dotykowy (krzyżak, przyciski A i B, przycisk menu). Stan „wciśnięty” i „dopiero wciśnięty”.

const KEYMAP = {
  ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
  KeyZ: 'ok', Space: 'ok', Enter: 'ok', NumpadEnter: 'ok', KeyE: 'ok',
  KeyX: 'cancel', Escape: 'cancel', Backspace: 'cancel',
  ShiftLeft: 'run', ShiftRight: 'run',
  KeyM: 'menu', Tab: 'menu',
};

export class Input {
  constructor() {
    this.down = new Set();
    this.pressed = new Set();
    this.dir4 = null; // kierunek z krzyżaka
    this.touchUsed = false;
    this.lastTap = 0;
    window.addEventListener('keydown', (e) => {
      const k = KEYMAP[e.code];
      if (!k) return;
      e.preventDefault();
      if (!this.down.has(k)) this.pressed.add(k);
      this.down.add(k);
    });
    window.addEventListener('keyup', (e) => { const k = KEYMAP[e.code]; if (k) this.down.delete(k); });
    window.addEventListener('blur', () => { this.down.clear(); this.dir4 = null; });
    this.bindTouch();
  }

  bindTouch() {
    const pad = document.getElementById('dpad');
    const touch = document.getElementById('touch');
    const showTouch = () => { if (!this.touchUsed) { this.touchUsed = true; touch.classList.add('on'); } };
    // dotyk gdziekolwiek: włączenie przycisków; dotknięcie ekranu poza przyciskami = akcja w dialogach
    window.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'touch') showTouch();
      if (e.target && e.target.id === 'screen') { this.pressed.add('tap'); this.tapX = e.clientX; this.tapY = e.clientY; }
    });
    if (matchMedia('(pointer: coarse)').matches) showTouch();
    // krzyżak: kierunek z położenia palca względem środka (z martwą strefą), przesuwanie palca zmienia kierunek
    let padId = null;
    const arrows = { up: pad.querySelector('.up'), down: pad.querySelector('.down'), left: pad.querySelector('.left'), right: pad.querySelector('.right') };
    const setDir = (d) => {
      if (d === this.dir4) return;
      if (this.dir4) arrows[this.dir4].classList.remove('on');
      if (d && d !== this.dir4) this.pressed.add(d);
      this.dir4 = d;
      if (d) arrows[d].classList.add('on');
    };
    const fromEvent = (e) => {
      const r = pad.getBoundingClientRect();
      const x = e.clientX - (r.left + r.width / 2), y = e.clientY - (r.top + r.height / 2);
      if (Math.hypot(x, y) < 12) return null;
      return Math.abs(x) > Math.abs(y) ? (x > 0 ? 'right' : 'left') : (y > 0 ? 'down' : 'up');
    };
    pad.addEventListener('pointerdown', (e) => { e.preventDefault(); padId = e.pointerId; pad.setPointerCapture(e.pointerId); setDir(fromEvent(e)); });
    pad.addEventListener('pointermove', (e) => { if (e.pointerId === padId) setDir(fromEvent(e)); });
    const end = (e) => { if (e.pointerId === padId) { padId = null; setDir(null); } };
    pad.addEventListener('pointerup', end); pad.addEventListener('pointercancel', end);
    // przyciski: A = akcja/zatwierdź, B = bieg (przytrzymanie) / anuluj, menu
    const btn = (id, key, extra) => {
      const el = document.getElementById(id);
      const ids = new Set();
      el.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); ids.add(e.pointerId); el.setPointerCapture(e.pointerId); el.classList.add('on'); if (!this.down.has(key)) this.pressed.add(key); this.down.add(key); if (extra) this.pressed.add(extra); });
      const up = (e) => { if (!ids.has(e.pointerId)) return; ids.delete(e.pointerId); if (!ids.size) { el.classList.remove('on'); this.down.delete(key); } };
      el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    };
    btn('btnA', 'ok');
    btn('btnB', 'run', 'cancelB');
    btn('btnMenu', 'menu');
  }

  /** Kierunek ruchu (ostatnio wciśnięty z klawiatury albo krzyżak). */
  get dir() {
    if (this.dir4) return this.dir4;
    for (const d of ['up', 'down', 'left', 'right']) if (this.down.has(d)) return this.lastKeyDir && this.down.has(this.lastKeyDir) ? this.lastKeyDir : d;
    return null;
  }

  isDown(k) { return this.down.has(k) || (k === this.dir4); }
  hit(k) { return this.pressed.has(k); }
  /** Zatwierdzenie: A, Z/Spacja/Enter albo dotknięcie ekranu. */
  get ok() { return this.pressed.has('ok') || this.pressed.has('tap'); }
  /** Anulowanie: X/Esc albo krótkie dotknięcie B. */
  get cancel() { return this.pressed.has('cancel') || this.pressed.has('cancelB'); }

  endFrame() {
    for (const d of ['up', 'down', 'left', 'right']) if (this.pressed.has(d) && !this.dir4) this.lastKeyDir = d;
    this.pressed.clear();
  }
}
