// Stadion do widoku meczu 3D: murawa w shaderze (pasy koszenia, przebarwienia, lekkie wydeptanie, linie liczone
// matematycznie, ostre z każdej odległości), bramki ze słupkami, stelażem i siatką (zwis, falowanie po golu),
// chorągiewki rożne, bandy LED, trybuny z kibicami, maszty oświetlenia, słońce z cieniami.
import * as THREE from '../vendor/three/three.module.min.js';

const PW = 68, PL = 105;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

function canvasTex(w, h, draw, opts = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = opts.srgb === false ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  if (opts.repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...opts.repeat); }
  t.anisotropy = opts.aniso || 8;
  return t;
}

/** Drobna faktura trawy (źdźbła, kępki) jako mnożnik jasności, średnio ok. 1. */
function grassDetail() {
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#d0d0d0'; g.fillRect(0, 0, w, h);
    let s = 12345;
    const rnd = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; };
    for (let i = 0; i < 42000; i++) {
      const x = rnd() * w, y = rnd() * h, l = 1.5 + rnd() * 4, v = 170 + rnd() * 85;
      g.strokeStyle = `rgb(${v},${v},${v})`; g.lineWidth = 0.9;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rnd() - 0.5) * 1.6, y - l); g.stroke();
    }
    // ciemniejsze kępki
    for (let i = 0; i < 260; i++) {
      const x = rnd() * w, y = rnd() * h, r = 3 + rnd() * 9;
      const gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, 'rgba(120,120,120,0.35)'); gr.addColorStop(1, 'rgba(120,120,120,0)');
      g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
  }, { srgb: false, aniso: 16 });
}

// shader murawy (współrzędne świata: x w poprzek boiska, z wzdłuż; boisko |x| ≤ 34, |z| ≤ 52,5)
const PITCH_GLSL = `
varying vec2 vPitch;
uniform float uSide;
float h21(vec2 p){ p = fract(p * vec2(233.34, 851.73)); p += dot(p, p + 23.45); return fract(p.x * p.y); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), u.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), u.x), u.y); }
float fbm(vec2 p){ float s = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { s += a * vn(p); p = p * 2.07 + 17.1; a *= 0.5; } return s; }
float sdBox(vec2 p, vec2 b){ vec2 d = abs(p) - b; return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0); }
float segD(vec2 p, vec2 a, vec2 b){ vec2 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0); return length(pa - ba * h); }
float pitchLines(vec2 p){
  vec2 q = abs(p);
  float d = abs(sdBox(p, vec2(34.0, 52.5)));
  d = min(d, segD(p, vec2(-34.0, 0.0), vec2(34.0, 0.0)));
  d = min(d, abs(length(p) - 9.15));
  d = min(d, max(length(p) - 0.11, 0.0));
  d = min(d, abs(sdBox(q - vec2(0.0, 44.25), vec2(20.16, 8.25))));
  d = min(d, abs(sdBox(q - vec2(0.0, 49.75), vec2(9.16, 2.75))));
  d = min(d, max(length(q - vec2(0.0, 41.5)) - 0.11, 0.0));
  if (q.y < 36.0) d = min(d, abs(length(q - vec2(0.0, 41.5)) - 9.15));
  if (q.x < 34.0 && q.y < 52.5) d = min(d, abs(length(q - vec2(34.0, 52.5)) - 1.0));
  return d;
}
vec3 grassColor(vec2 p){
  float st = smoothstep(-0.07, 0.07, sin(3.14159265 * (p.y + 52.5) / 5.25)) * 2.0 - 1.0;
  float macro = fbm(p * 0.045) - 0.5;
  float mid = fbm(p * 0.33 + 7.3) - 0.5;
  vec3 c = vec3(0.064, 0.215, 0.045);
  c *= (1.0 + 0.16 * st * uSide) * (1.0 + 0.2 * macro) * (1.0 + 0.09 * mid);
  vec2 q = abs(p);
  // lekkie wydeptanie w polu bramkowym, przy punkcie karnym i na środku
  float wear = smoothstep(8.5, 1.0, length((q - vec2(0.0, 50.6)) * vec2(0.6, 1.0))) * smoothstep(0.42, 0.78, fbm(p * 0.7));
  wear += 0.6 * smoothstep(2.2, 0.3, length(q - vec2(0.0, 41.5))) * smoothstep(0.35, 0.7, fbm(p * 1.1 + 3.0));
  wear += 0.5 * smoothstep(2.6, 0.4, length(p)) * smoothstep(0.4, 0.75, fbm(p * 0.9 + 9.0));
  c = mix(c, vec3(0.27, 0.25, 0.12), clamp(wear, 0.0, 1.0) * 0.38);
  float outside = smoothstep(0.0, 1.2, max(q.x - 34.0, q.y - 52.5));
  c *= 1.0 - 0.05 * outside;
  return c;
}
float lineMask(vec2 p){ float d = pitchLines(p); float aa = max(fwidth(d), 0.003); return 1.0 - smoothstep(0.06 - aa, 0.06 + aa, d); }
`;

function pitchMaterial(detail, uniforms) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, map: detail, roughness: 0.93, metalness: 0 });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uSide = uniforms.uSide;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vPitch;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPitch = (modelMatrix * vec4(position, 1.0)).xz;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\n${PITCH_GLSL}`)
      .replace('#include <map_fragment>', `#include <map_fragment>
      {
        diffuseColor.rgb *= grassColor(vPitch) * 1.22;
        float lm = lineMask(vPitch);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.80, 0.82, 0.80) * (0.92 + 0.08 * diffuseColor.g / 0.4), lm * 0.94);
      }`);
  };
  m.customProgramCacheKey = () => 'pitch-v2';
  return m;
}

/** Siatka bramki: oczka romboidalne, linki z miękkimi brzegami (przezroczyste w oddali jak prawdziwa siatka). */
function netTexture() {
  // oczko 12 cm, linka ok. 7 mm (z daleka biała mgiełka jak w transmisji, z bliska wyraźne oczka)
  return canvasTex(128, 128, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.strokeStyle = 'rgba(255,255,255,1)'; g.lineWidth = 9; g.lineCap = 'round'; g.lineJoin = 'round';
    g.beginPath();
    g.moveTo(0, h / 2); g.lineTo(w / 2, 0); g.lineTo(w, h / 2); g.lineTo(w / 2, h); g.closePath();
    g.stroke();
    g.fillStyle = 'rgba(255,255,255,1)';
    for (const [x, y] of [[0, h / 2], [w / 2, 0], [w, h / 2], [w / 2, h]]) { g.beginPath(); g.arc(x, y, 7, 0, 7); g.fill(); }
  }, { repeat: [1, 1], aniso: 8 });
}

/** Panel siatki z funkcji (u, v) → punkt; UV w oczkach co `cell` metrów. */
function netPanel(fn, nu, nv, lu, lv, cell) {
  const pos = [], uv = [], idx = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const p = fn(i / nu, j / nv);
    pos.push(p[0], p[1], p[2]); uv.push((i / nu) * lu / cell, (j / nv) * lv / cell);
  }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1;
    idx.push(a, b, d, a, d, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function goalNetMaterial(tex, hit) {
  const m = new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide, depthWrite: false, color: 0xffffff, opacity: 1 });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uHit = hit.pos; sh.uniforms.uHitT = hit.t; sh.uniforms.uHitA = hit.amp;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uHit; uniform float uHitT; uniform float uHitA;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      {
        float dh = distance(position, uHit);
        float wave = uHitA * exp(-dh * 1.1) * sin(dh * 8.0 - uHitT * 15.0) * exp(-uHitT * 2.0);
        // fala rozchodząca się od miejsca uderzenia piłki (wybrzuszenie siatki na zewnątrz)
        transformed += normalize(normal) * wave + vec3(0.0, 0.0, 1.0) * uHitA * 1.4 * exp(-dh * 1.6) * exp(-uHitT * 3.0);
      }`);
  };
  m.customProgramCacheKey = () => 'goalnet';
  return m;
}

/** Kibice na trybunach: rzędy krzesełek, postacie w barwach drużyn i własnych ubraniach, część miejsc pusta. */
function crowdTex(colors) {
  return canvasTex(1024, 512, (g, w, h) => {
    g.fillStyle = '#3b4250'; g.fillRect(0, 0, w, h);
    let s = 777;
    const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    const rows = 20, cols = 120;
    for (let row = 0; row < rows; row++) {
      const y = row * (h / rows);
      g.fillStyle = row % 2 ? '#2f4a7a' : '#33507f'; g.fillRect(0, y + h / rows * 0.7, w, h / rows * 0.3);
      for (let i = 0; i < cols; i++) {
        const x = i * (w / cols) + (row % 2) * (w / cols / 2) + rnd() * 1.5;
        if (rnd() < 0.06) { g.fillStyle = '#3d63a3'; g.fillRect(x + 1, y + 10, 6, 7); continue; } // puste krzesełko
        const c = rnd() < 0.6 ? colors[Math.floor(rnd() * colors.length)] : ['#d8d8d8', '#3a3a3a', '#6d5440', '#e6d2b4', '#24365f', '#8b1e1e', '#2f5d34'][Math.floor(rnd() * 7)];
        const up = rnd() < 0.15 ? -3 : 0; // część kibiców stoi
        g.fillStyle = c; g.fillRect(x, y + 9 + up, 7, 10);
        g.fillStyle = ['#efcfae', '#d2a47c', '#94643f', '#5c3b23'][Math.floor(rnd() * 4)];
        g.beginPath(); g.arc(x + 3.5, y + 6 + up, 3.1, 0, 7); g.fill();
        if (rnd() < 0.12) { g.fillStyle = c; g.fillRect(x - 1, y + 2 + up, 2, 8); g.fillRect(x + 6, y + 2 + up, 2, 8); } // ręce w górze
      }
    }
  }, { repeat: [8, 1], aniso: 8 });
}

function adsTex() {
  return canvasTex(2048, 96, (g, w, h) => {
    const items = [['#0b3d91', '#ffffff', 'SELEKCJONER'], ['#d81e2a', '#ffffff', 'KARIERA'], ['#111111', '#f2d000', 'FUTBOL'], ['#1f9d55', '#ffffff', 'LIGA'],
      ['#f2f2f2', '#0b3d91', 'MISTRZOSTWA'], ['#ff7a00', '#ffffff', 'GOL'], ['#5b2a86', '#ffffff', 'PUCHAR'], ['#0f6d7a', '#ffffff', 'STADION']];
    const cw = w / items.length;
    items.forEach(([bg, fg, t], i) => {
      const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, bg); gr.addColorStop(1, '#000000');
      g.fillStyle = bg; g.fillRect(i * cw, 0, cw, h);
      g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(i * cw, h * 0.82, cw, h * 0.18);
      g.fillStyle = fg; g.font = 'bold 54px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, (i + 0.5) * cw, h * 0.47);
    });
  }, { repeat: [3, 1], aniso: 8 });
}

/**
 * Buduje stadion w scenie. Zwraca { sun, stands, update(dt, t, focus), netHit(pos3) }.
 * opts: { quality, kits: [kitA, kitB] }
 */
export function buildStadium(scene, renderer, opts = {}) {
  const S = scene;
  const q = opts.quality ?? 1;
  const maxAniso = renderer.capabilities.getMaxAnisotropy ? renderer.capabilities.getMaxAnisotropy() : 8;
  S.background = new THREE.Color(0x9cc3e8);
  S.fog = new THREE.Fog(0x9cc3e8, 160, 520);
  // niebo
  const sky = new THREE.Mesh(new THREE.SphereGeometry(500, 24, 12), new THREE.MeshBasicMaterial({ side: THREE.BackSide, vertexColors: true, fog: false }));
  {
    const g = sky.geometry, pos = g.attributes.position, col = [];
    for (let i = 0; i < pos.count; i++) { const y = pos.getY(i) / 500; const c = new THREE.Color().lerpColors(new THREE.Color(0xe2ecf6), new THREE.Color(0x4a80c2), clamp(y * 1.6, 0, 1)); col.push(c.r, c.g, c.b); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  }
  S.add(sky);
  // światło: niebo + słońce z cieniami (zawodnicy, piłka, bramki)
  S.add(new THREE.HemisphereLight(0xe6f0ff, 0x3a5a30, 0.9));
  const sun = new THREE.DirectionalLight(0xfff1dc, 2.6);
  sun.position.set(-30, 70, 25);
  if (q >= 1) {
    sun.castShadow = true;
    sun.shadow.mapSize.set(q >= 2 ? 4096 : 2048, q >= 2 ? 4096 : 2048);
    const c = sun.shadow.camera; c.left = -34; c.right = 34; c.top = 34; c.bottom = -34; c.near = 5; c.far = 220;
    sun.shadow.bias = -0.00025; sun.shadow.normalBias = 0.02;
  }
  S.add(sun); S.add(sun.target);

  // podłoże wokół boiska (beton, bieżnia techniczna) i murawa
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(260, 300), new THREE.MeshStandardMaterial({ color: 0x4d5158, roughness: 0.95 }));
  ground.rotation.x = -Math.PI / 2; ground.position.y = -0.03; ground.receiveShadow = true; S.add(ground);
  const uniforms = { uSide: { value: 1 } };
  const detail = grassDetail();
  detail.wrapS = detail.wrapT = THREE.RepeatWrapping;
  detail.repeat.set(82 / 1.6, 117 / 1.6);
  detail.anisotropy = Math.min(16, maxAniso);
  const pitch = new THREE.Mesh(new THREE.PlaneGeometry(82, 117), pitchMaterial(detail, uniforms));
  pitch.rotation.x = -Math.PI / 2; pitch.receiveShadow = true; S.add(pitch);

  // bramki
  const postM = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.28, metalness: 0.05 });
  const frameM = new THREE.MeshStandardMaterial({ color: 0xc9ccd2, roughness: 0.45, metalness: 0.4 });
  const netTex = netTexture();
  netTex.anisotropy = Math.min(8, maxAniso);
  const goals = [];
  const R = 0.06, HW = 3.66 + R, H = 2.44 + R, topD = 0.9, baseD = 2.05, NX = 3.7;
  for (const zEnd of [PL / 2, -PL / 2]) {
    const G = new THREE.Group();
    G.position.set(0, 0, zEnd);
    if (zEnd < 0) G.rotation.y = Math.PI; // lokalnie +z = za linią bramkową (na zewnątrz boiska)
    S.add(G);
    const cyl = (a, b, r, mat, seg = 16) => {
      const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
      const d = new THREE.Vector3().subVectors(B, A), L = d.length();
      const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, L, seg), mat);
      m.position.copy(A).addScaledVector(d, 0.5);
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
      m.castShadow = q >= 1; G.add(m);
      return m;
    };
    // słupki i poprzeczka (12 cm), zaokrąglone narożniki
    cyl([-HW, 0, 0], [-HW, H, 0], R, postM, 24); cyl([HW, 0, 0], [HW, H, 0], R, postM, 24);
    cyl([-HW, H, 0], [HW, H, 0], R, postM, 24);
    for (const x of [-HW, HW]) { const s2 = new THREE.Mesh(new THREE.SphereGeometry(R, 16, 12), postM); s2.position.set(x, H, 0); G.add(s2); }
    // stelaż siatki
    const fr = 0.022;
    cyl([-NX, H - 0.02, R], [-NX, H - 0.02, topD], fr, frameM, 8); cyl([NX, H - 0.02, R], [NX, H - 0.02, topD], fr, frameM, 8);
    cyl([-NX, H - 0.02, topD], [NX, H - 0.02, topD], fr, frameM, 8);
    cyl([-NX, H - 0.02, topD], [-NX, 0.02, baseD], fr, frameM, 8); cyl([NX, H - 0.02, topD], [NX, 0.02, baseD], fr, frameM, 8);
    cyl([-NX, 0.02, baseD], [NX, 0.02, baseD], fr, frameM, 8);
    cyl([-NX, 0.02, R], [-NX, 0.02, baseD], fr, frameM, 8); cyl([NX, 0.02, R], [NX, 0.02, baseD], fr, frameM, 8);
    // siatka: góra, tył (z wybrzuszeniem), boki; oczka ok. 12 cm
    const hit = { pos: { value: new THREE.Vector3(0, -10, 0) }, t: { value: 10 }, amp: { value: 0 } };
    const nm = goalNetMaterial(netTex, hit);
    const cell = 0.12;
    const sag = (u, v) => Math.sin(Math.PI * u) * Math.sin(Math.PI * v);
    const top = netPanel((u, v) => [-NX + 2 * NX * u, H - 0.03 - 0.12 * sag(u, v), R + (topD - R) * v], 40, 6, 2 * NX, topD, cell);
    const backL = Math.hypot(H, baseD - topD);
    const back = netPanel((u, v) => { const y = (H - 0.03) * (1 - v), z = topD + (baseD - topD) * v; return [-NX + 2 * NX * u, y, z + 0.14 * sag(u, v)]; }, 40, 16, 2 * NX, backL, cell);
    const side = (sx) => netPanel((u, v) => {
      const y = (H - 0.03) * v, depth = baseD + (topD - baseD) * (y / H);
      return [sx * NX - sx * 0.07 * sag(u, v), y, R + (depth - R) * u];
    }, 14, 16, baseD, H, cell);
    for (const g of [top, back, side(-1), side(1)]) { const m = new THREE.Mesh(g, nm); m.renderOrder = 3; G.add(m); }
    // siatka leżąca na ziemi w bramce (dolna krawędź)
    goals.push({ G, hit, zEnd });
  }

  // chorągiewki rożne (powiewają)
  const flagM = new THREE.MeshStandardMaterial({ map: canvasTex(64, 48, (g, w, h) => { g.fillStyle = '#ffd400'; g.fillRect(0, 0, w, h); g.fillStyle = '#e02020'; for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) if ((i + j) % 2) g.fillRect(i * 16, j * 16, 16, 16); }), side: THREE.DoubleSide, roughness: 0.8 });
  const poleM = new THREE.MeshStandardMaterial({ color: 0xf2f2f2, roughness: 0.5 });
  const flags = [];
  for (const [x, z] of [[-PW / 2, -PL / 2], [PW / 2, -PL / 2], [PW / 2, PL / 2], [-PW / 2, PL / 2]]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 1.55, 8), poleM);
    pole.position.set(x, 0.775, z); pole.castShadow = q >= 1; S.add(pole);
    const fg = new THREE.PlaneGeometry(0.46, 0.34, 8, 1);
    fg.translate(0.23, 0, 0);
    const f = new THREE.Mesh(fg, flagM);
    f.position.set(x, 1.38, z); f.castShadow = q >= 1; S.add(f);
    flags.push({ f, base: fg.attributes.position.array.slice(), ph: x * 0.3 + z * 0.1 });
  }

  // bandy reklamowe LED (świecące, przewijane)
  const ads = adsTex();
  const boardM = new THREE.MeshStandardMaterial({ map: ads, emissiveMap: ads, emissive: 0xffffff, emissiveIntensity: 0.55, roughness: 0.5 });
  const backM = new THREE.MeshStandardMaterial({ color: 0x1b1f26, roughness: 0.8 });
  const board = (len, x, z, ry) => {
    const G = new THREE.Group(); G.position.set(x, 0, z); G.rotation.y = ry; S.add(G);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(len, 0.9), boardM); face.position.set(0, 0.5, 0.06); G.add(face);
    const box = new THREE.Mesh(new THREE.BoxGeometry(len, 1.0, 0.1), backM); box.position.set(0, 0.5, 0); box.castShadow = q >= 1; G.add(box);
  };
  board(PL + 8, -(PW / 2 + 5.5), 0, Math.PI / 2); board(PL + 8, PW / 2 + 5.5, 0, -Math.PI / 2);
  board(PW - 14, -0.5 * (PW - 14) / 2 - 8, -(PL / 2 + 4.5), 0); board(PW - 14, 0.5 * (PW - 14) / 2 + 8, -(PL / 2 + 4.5), 0);
  board(PW - 14, -0.5 * (PW - 14) / 2 - 8, PL / 2 + 4.5, Math.PI); board(PW - 14, 0.5 * (PW - 14) / 2 + 8, PL / 2 + 4.5, Math.PI);

  // trybuny: trzy kondygnacje schodkowe z kibicami, dach na kratownicy
  const kits = opts.kits || [];
  const kh = (kits[0] && kits[0].shirt) || '#c8102e', ka = (kits[1] && kits[1].shirt) || '#1e5bd8';
  const crowdM = new THREE.MeshStandardMaterial({ map: crowdTex([kh, kh, kh, kh, ka]), roughness: 0.92, emissive: 0x202020 });
  const standM = new THREE.MeshStandardMaterial({ color: 0x5a6170, roughness: 0.9 });
  const roofM = new THREE.MeshStandardMaterial({ color: 0xd4d9df, roughness: 0.5, metalness: 0.2 });
  const stands = [];
  const stand = (len, cx, cz, ry) => {
    const G = new THREE.Group(); G.position.set(cx, 0, cz); G.rotation.y = ry; S.add(G);
    stands.push(G);
    const rows = 8;
    for (let i = 0; i < rows; i++) {
      const st = new THREE.Mesh(new THREE.BoxGeometry(len, 2.0, 3.4), standM); st.position.set(0, 1.0 + i * 2.0, -i * 3.4); G.add(st);
      const face = new THREE.Mesh(new THREE.PlaneGeometry(len, 2.6), crowdM);
      face.position.set(0, 1.0 + i * 2.0 + 1.25, -i * 3.4 + 1.2); face.rotation.x = -0.55; G.add(face);
    }
    const roof = new THREE.Mesh(new THREE.BoxGeometry(len, 0.5, 22), roofM); roof.position.set(0, rows * 2.0 + 10, -14); G.add(roof);
    for (let k = -2; k <= 2; k++) { const col = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, rows * 2.0 + 10, 8), frameM); col.position.set((k / 2.2) * len * 0.45, (rows * 2.0 + 10) / 2, -26); G.add(col); }
  };
  stand(PL + 34, -(PW / 2 + 11), 0, Math.PI / 2); stand(PL + 34, PW / 2 + 11, 0, -Math.PI / 2);
  stand(PW + 34, 0, -(PL / 2 + 10), 0); stand(PW + 34, 0, PL / 2 + 10, Math.PI);
  // maszty oświetlenia
  const towerM = new THREE.MeshStandardMaterial({ color: 0x8a9098, roughness: 0.6, metalness: 0.3 }), lampM = new THREE.MeshBasicMaterial({ color: 0xfffbe8 });
  for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    const t = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.7, 44, 8), towerM); t.position.set(x * (PW / 2 + 26), 22, z * (PL / 2 + 24)); S.add(t);
    const l = new THREE.Mesh(new THREE.BoxGeometry(7, 3.4, 0.6), lampM); l.position.set(x * (PW / 2 + 26), 44, z * (PL / 2 + 24)); l.lookAt(0, 0, 0); S.add(l);
  }

  let time = 0;
  return {
    sun, stands, pitch, uniforms,
    /** Klatka: przewijanie band, chorągiewki, fala siatki, słońce i cienie za akcją. */
    update(dt, focus, side) {
      time += dt;
      ads.offset.x = (time * 0.018) % 1;
      uniforms.uSide.value = side || 1;
      for (const fl of flags) {
        const p = fl.f.geometry.attributes.position;
        for (let i = 0; i < p.count; i++) {
          const x0 = fl.base[i * 3], y0 = fl.base[i * 3 + 1];
          p.setXYZ(i, x0, y0, Math.sin(time * 5.5 + x0 * 9 + fl.ph) * 0.05 * (x0 / 0.46));
        }
        p.needsUpdate = true;
      }
      for (const g of goals) if (g.hit.amp.value > 0) { g.hit.t.value += dt; if (g.hit.t.value > 3) g.hit.amp.value = 0; }
      if (focus && sun.castShadow) {
        sun.position.set(focus.x - 30, 70, focus.z + 25);
        sun.target.position.set(focus.x, 0, focus.z);
      }
    },
    /** Piłka w siatce: fala od miejsca uderzenia (pos w świecie 3D). */
    netHit(pos) {
      const g = goals.reduce((a, b) => (Math.abs(b.zEnd - pos.z) < Math.abs(a.zEnd - pos.z) ? b : a));
      const local = g.G.worldToLocal(pos.clone());
      local.z = Math.min(local.z, baseD - 0.1);
      g.hit.pos.value.copy(local); g.hit.t.value = 0; g.hit.amp.value = 0.16;
    },
    /** Głębokość siatki na danej wysokości (do zatrzymania piłki w bramce). */
    netDepth(y) { return baseD + (topD - baseD) * clamp(y / H, 0, 1) - 0.13; },
  };
}
