// Narzędzia wspólne: kierunki, liczby losowe z ziarnem, matematyka.

export const DIR = { down: 0, left: 1, right: 2, up: 3 };
export const DIRS = ['down', 'left', 'right', 'up'];
export const DX = [0, -1, 1, 0];
export const DY = [1, 0, 0, -1];
export const opposite = (d) => 3 - d;

export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;

/** Generator liczb pseudolosowych z ziarnem (mulberry32). */
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Stały skrót liczbowy dla współrzędnych (zmienność kafelków bez losowania przy każdej klatce). */
export function hash2(x, y, s = 0) {
  let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
