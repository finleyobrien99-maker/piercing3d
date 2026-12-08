import * as THREE from 'three';

/* =====================================================================
   Wear maps: polishing grain, hairline scratches, dings.
   Shared by every metal so the wear slider affects the whole range.
   ===================================================================== */
const S = 1024;
const roughCanvas = document.createElement('canvas');
const bumpCanvas = document.createElement('canvas');
roughCanvas.width = roughCanvas.height = bumpCanvas.width = bumpCanvas.height = S;
export const roughTex = new THREE.CanvasTexture(roughCanvas);
export const bumpTex = new THREE.CanvasTexture(bumpCanvas);
for (const t of [roughTex, bumpTex]) {
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 3); t.anisotropy = 8; t.colorSpace = THREE.NoColorSpace;
}
const BASE = 90; // base roughness value in the map (0.353)

function stroke(ctxs, x, y, len, ang, w, bend) {
  const x2 = x + Math.cos(ang) * len, y2 = y + Math.sin(ang) * len;
  const cx = (x + x2) / 2 + Math.cos(ang + Math.PI / 2) * bend, cy = (y + y2) / 2 + Math.sin(ang + Math.PI / 2) * bend;
  for (const [ctx, style] of ctxs) {
    ctx.strokeStyle = style; ctx.lineWidth = w;
    for (const ox of [0, -S, S]) for (const oy of [0, -S, S]) {
      ctx.beginPath(); ctx.moveTo(x + ox, y + oy); ctx.quadraticCurveTo(cx + ox, cy + oy, x2 + ox, y2 + oy); ctx.stroke();
    }
  }
}
export function drawWear(wear = 0.12) {
  const rc = roughCanvas.getContext('2d'), bc = bumpCanvas.getContext('2d');
  rc.fillStyle = `rgb(${BASE},${BASE},${BASE})`; rc.fillRect(0, 0, S, S);
  bc.fillStyle = 'rgb(128,128,128)'; bc.fillRect(0, 0, S, S);
  rc.lineCap = bc.lineCap = 'round';
  for (let i = 0; i < 50; i++) {
    const x = Math.random() * S, y = Math.random() * S, r = 60 + Math.random() * 220;
    const g = rc.createRadialGradient(x, y, 0, x, y, r), v = Math.random() < 0.5 ? '255,255,255' : '0,0,0';
    g.addColorStop(0, `rgba(${v},${0.02 + wear * 0.03})`); g.addColorStop(1, `rgba(${v},0)`);
    rc.fillStyle = g; rc.fillRect(x - r, y - r, r * 2, r * 2);
  }
  for (let i = 0; i < 420; i++) stroke([[rc, `rgba(255,255,255,${0.012 + Math.random() * 0.02})`]], Math.random() * S, Math.random() * S, S * (0.2 + Math.random() * 0.6), (Math.random() - 0.5) * 0.04, 0.5, 0);
  const n = Math.floor(wear * 900);
  for (let i = 0; i < n; i++) {
    const len = Math.pow(Math.random(), 2.5) * S * 0.18 + 3, al = 0.06 + Math.random() * 0.22;
    stroke([[rc, `rgba(255,255,255,${al})`], [bc, `rgba(0,0,0,${al * 0.5})`]], Math.random() * S, Math.random() * S, len, Math.random() * Math.PI * 2, 0.3 + Math.random() * 0.5, (Math.random() - 0.5) * len * 0.08);
  }
  for (let i = 0; i < wear * wear * 40; i++) stroke([[rc, 'rgba(255,255,255,0.35)'], [bc, 'rgba(0,0,0,0.35)']], Math.random() * S, Math.random() * S, 20 + Math.random() * 120, Math.random() * Math.PI * 2, 0.9, (Math.random() - 0.5) * 10);
  roughTex.needsUpdate = bumpTex.needsUpdate = true;
}
drawWear(0.12);

/* =====================================================================
   Metals: only what Blue Banana sells (Jewellery Material filter).
   Colours are measured reflectance (F0) values for each alloy.
   ===================================================================== */
export const METALS = {
  steel:      { label: 'Surgical Steel',     color: '#c9cacc', rough: 0.1,  swatch: '#cfd0d3' },
  ptitanium:  { label: 'Polished Titanium',  color: '#cbc5bd', rough: 0.07, swatch: '#cdc8c0' },
  titanium:   { label: 'Titanium',           color: '#bab3aa', rough: 0.2,  swatch: '#b0aaa2' },
  btitanium:  { label: 'Black Titanium',     color: '#2c2c2f', rough: 0.42, swatch: '#2a2a2d' },
  pvdblack:   { label: 'Black PVD Steel',    color: '#1d1d20', rough: 0.12, swatch: '#141416' },
  ctpurple:   { label: 'Coloured Titanium (Purple)',    color: '#6b35d9', rough: 0.09, irid: 0.35, swatch: '#6a35d8' },
  ctblue:     { label: 'Coloured Titanium (Blue)',      color: '#2e6ae3', rough: 0.09, irid: 0.35, swatch: '#2e6ae3' },
  ctturq:     { label: 'Coloured Titanium (Turquoise)', color: '#1fb5c2', rough: 0.09, irid: 0.35, swatch: '#1fb5c2' },
  ctfuchsia:  { label: 'Coloured Titanium (Fuchsia)',   color: '#d8358f', rough: 0.09, irid: 0.35, swatch: '#d8358f' },
  ctrainbow:  { label: 'Coloured Titanium (Rainbow)',   color: '#b9b4c6', rough: 0.08, rainbow: true, swatch: 'linear-gradient(135deg,#d8358f,#6b35d9,#2e6ae3,#1fb5c2,#d6b23a)' },
  plasmagold: { label: 'Plasma Gold',        color: '#f2c878', rough: 0.09, swatch: '#e7bb63' },
  rosegold:   { label: 'Rose Gold',          color: '#eebda3', rough: 0.09, swatch: '#dca288' },
  gold14:     { label: '14K Gold',           color: '#efd29e', rough: 0.07, swatch: '#e2c389' },
  wgold14:    { label: '14K White Gold',     color: '#e8e5df', rough: 0.06, swatch: '#e6e3dc' },
  gold18:     { label: '18K Gold',           color: '#f6cd82', rough: 0.06, swatch: '#ecc06b' },
  silver:     { label: 'Sterling Silver',    color: '#f3f2ef', rough: 0.09, swatch: '#ecebe8' },
};

// rainbow anodising: heat-tint bands along the piece, done with a thin-film thickness map
function rainbowMapUnused() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 64;
  const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 512, 0);
  [0, 0.18, 0.33, 0.5, 0.66, 0.82, 1].forEach((s, i) => gr.addColorStop(s, `rgb(${[30, 120, 200, 255, 180, 90, 30][i]},0,0)`));
  g.fillStyle = gr; g.fillRect(0, 0, 512, 64);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.NoColorSpace; return t;
}
const metalCache = {};
export function metalMat(key) {
  if (metalCache[key]) return metalCache[key];
  const f = METALS[key] || METALS.steel;
  const m = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(f.color), metalness: 1, roughness: f.rough / (BASE / 255),
    roughnessMap: roughTex, bumpMap: bumpTex, bumpScale: 0.08, envMapIntensity: 1, side: THREE.DoubleSide,
  });
  if (f.irid) { m.iridescence = f.irid; m.iridescenceIOR = 2.0; m.iridescenceThicknessRange = [220, 420]; }
  if (f.rainbow) { // heat-tinted bands: gold, magenta, purple, blue, teal, flowing across the piece
    m.color.set('#ffffff'); m.iridescence = 0.3; m.iridescenceIOR = 1.8; m.iridescenceThicknessRange = [250, 450];
    m.onBeforeCompile = (sh) => {
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRbPos;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvRbPos = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vRbPos;
vec3 rb(float t){ t = fract(t); vec3 c0 = vec3(0.86,0.70,0.24), c1 = vec3(0.78,0.22,0.50), c2 = vec3(0.38,0.22,0.80), c3 = vec3(0.18,0.42,0.90), c4 = vec3(0.12,0.72,0.66);
  float s = t * 5.0; vec3 c = s < 1.0 ? mix(c0,c1,s) : s < 2.0 ? mix(c1,c2,s-1.0) : s < 3.0 ? mix(c2,c3,s-2.0) : s < 4.0 ? mix(c3,c4,s-3.0) : mix(c4,c0,s-4.0);
  return pow(c, vec3(2.2)); }`)
        .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= rb(dot(vRbPos, vec3(0.42, 0.3, 0.12)) * 0.5 + 0.2);');
    };
  }
  m.userData.metalKey = key;
  return (metalCache[key] = m);
}
export function setWear(v) { drawWear(v); for (const m of Object.values(metalCache)) m.bumpScale = 0.04 + v * 0.3; }

// placeholder the models use; swapped for the real metal when a piece is shown
export const MAT = {
  metal: new THREE.MeshStandardMaterial({ color: 0x888888, metalness: 1, roughness: 0.2 }),
  hole: new THREE.MeshBasicMaterial({ color: 0x050505 }),
  rubber: new THREE.MeshPhysicalMaterial({ color: 0x0c0c0d, roughness: 0.48, metalness: 0, clearcoat: 0.35, clearcoatRoughness: 0.4 }),
  skin: new THREE.MeshPhysicalMaterial({ color: 0xf0c2ae, roughness: 0.45, transparent: true, opacity: 0.12, depthWrite: false, side: THREE.DoubleSide }),
};

/* =====================================================================
   Non-metal materials Blue Banana sells: acrylic, silicone, wood,
   BioFlex, Tiger's Eye, Moonstone, Rose Quartz, synthetic opal.
   ===================================================================== */
function canvasTex(w, h, draw, srgb = true, repeat = [1, 1]) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); t.anisotropy = 8; return t;
}
const rnd = (a, b) => a + Math.random() * (b - a);
const stoneCache = {};
export function stoneMat(key) {
  if (stoneCache[key]) return stoneCache[key];
  let m;
  switch (key) {
    case 'rosequartz': {
      const map = canvasTex(512, 512, (g, w, h) => {
        g.fillStyle = '#f4c3cf'; g.fillRect(0, 0, w, h);
        for (let i = 0; i < 60; i++) { const x = rnd(0, w), y = rnd(0, h), r = rnd(20, 120); const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(255,240,244,${rnd(0.15, 0.4)})`); gr.addColorStop(1, 'rgba(255,240,244,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
      });
      m = new THREE.MeshPhysicalMaterial({ map, color: 0xffffff, roughness: 0.12, transmission: 0.45, thickness: 6, ior: 1.54, attenuationColor: new THREE.Color('#f0a0b6'), attenuationDistance: 10, clearcoat: 1, clearcoatRoughness: 0.05 });
      break;
    }
    case 'tigerseye': {
      const map = canvasTex(1024, 256, (g, w, h) => {
        for (let x = 0; x < w; x += 2) {
          const v = Math.sin(x * 0.045 + Math.sin(x * 0.011) * 3) * 0.5 + 0.5, k = Math.sin(x * 0.17) * 0.5 + 0.5;
          const r = 70 + v * 150 * (0.6 + 0.4 * k), gg = 40 + v * 105 * (0.6 + 0.4 * k), b = 12 + v * 35;
          g.fillStyle = `rgb(${r | 0},${gg | 0},${b | 0})`; g.fillRect(x, 0, 2, h);
        }
        g.globalAlpha = 0.25; for (let i = 0; i < 300; i++) { g.fillStyle = Math.random() < 0.5 ? '#2a1606' : '#f3c66b'; g.fillRect(rnd(0, w), 0, rnd(1, 3), h); }
      });
      m = new THREE.MeshPhysicalMaterial({ map, roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.04, anisotropy: 0.9, sheen: 0.6, sheenColor: new THREE.Color('#ffcf6a'), sheenRoughness: 0.25 });
      break;
    }
    case 'moonstone':
      m = new THREE.MeshPhysicalMaterial({ color: 0xdfe6f0, roughness: 0.12, transmission: 0.3, thickness: 6, ior: 1.52, attenuationColor: new THREE.Color('#c9d8f2'), attenuationDistance: 8, clearcoat: 1, clearcoatRoughness: 0.03, sheen: 1, sheenColor: new THREE.Color('#5d9bff'), sheenRoughness: 0.28, iridescence: 0.4, iridescenceIOR: 1.25, iridescenceThicknessRange: [300, 520] });
      break;
    case 'wood': {
      const map = canvasTex(512, 512, (g, w, h) => {
        g.fillStyle = '#d9b98a'; g.fillRect(0, 0, w, h);
        for (let i = 0; i < 140; i++) { const y = rnd(0, h); g.strokeStyle = `rgba(${rnd(120, 160) | 0},${rnd(80, 110) | 0},${rnd(40, 60) | 0},${rnd(0.08, 0.3)})`; g.lineWidth = rnd(0.5, 3); g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= w; x += 16) g.lineTo(x, y + Math.sin(x * 0.02 + i) * 4); g.stroke(); }
      });
      m = new THREE.MeshPhysicalMaterial({ map, roughness: 0.55, clearcoat: 0.25, clearcoatRoughness: 0.4 });
      break;
    }
    case 'acrylicblack':
      m = new THREE.MeshPhysicalMaterial({ color: 0x0c0c0e, roughness: 0.05, clearcoat: 1, clearcoatRoughness: 0.02, ior: 1.49 });
      break;
    case 'glitterblue': {
      // blue acrylic with metal flake: random flake normals catch the light individually
      const nrm = canvasTex(512, 512, (g, w, h) => {
        g.fillStyle = 'rgb(128,128,255)'; g.fillRect(0, 0, w, h);
        for (let i = 0; i < 9000; i++) { g.fillStyle = `rgb(${rnd(40, 215) | 0},${rnd(40, 215) | 0},${rnd(150, 255) | 0})`; g.fillRect(rnd(0, w), rnd(0, h), rnd(1, 3), rnd(1, 3)); }
      }, false, [3, 3]);
      m = new THREE.MeshPhysicalMaterial({ color: 0x1d4fe0, roughness: 0.14, metalness: 0.25, normalMap: nrm, normalScale: new THREE.Vector2(0.9, 0.9), clearcoat: 1, clearcoatRoughness: 0.02, transmission: 0.25, thickness: 4 });
      break;
    }
    case 'clearacrylic':
      m = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.06, transmission: 1, thickness: 0.8, ior: 1.49, attenuationColor: new THREE.Color('#eef6ff'), attenuationDistance: 5 });
      break;
    case 'siliconeblack':
      m = new THREE.MeshPhysicalMaterial({ color: 0x151517, roughness: 0.62, sheen: 0.35, sheenColor: new THREE.Color('#6c6c74'), sheenRoughness: 0.6 });
      break;
    case 'siliconepink':
      m = new THREE.MeshPhysicalMaterial({ color: 0xff2f92, roughness: 0.55, sheen: 0.4, sheenColor: new THREE.Color('#ffc2df'), sheenRoughness: 0.6 });
      break;
    case 'diceblue':
      m = new THREE.MeshPhysicalMaterial({ color: 0x1e57ea, roughness: 0.08, transmission: 0.55, thickness: 3, ior: 1.49, clearcoat: 1, clearcoatRoughness: 0.02 });
      break;
    case 'whitepaint':
      m = new THREE.MeshPhysicalMaterial({ color: 0xf6f6f6, roughness: 0.35 });
      break;
    default:
      m = new THREE.MeshStandardMaterial({ color: 0xff00ff });
  }
  return (stoneCache[key] = m);
}

// synthetic opal: play-of-colour flecks under a glossy dome
const opalCache = {};
export function opalMat(tone = 'white') {
  if (opalCache[tone]) return opalCache[tone];
  const base = { white: '#dde8ef', green: '#1f9f97', pink: '#efc2d8' }[tone] || '#dde8ef';
  const hues = { white: [200, 170, 140, 320, 30, 260], green: [165, 140, 190, 120, 200, 95], pink: [320, 290, 200, 170, 340, 260] }[tone];
  const map = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 1600; i++) {
      const x = rnd(0, w), y = rnd(0, h), r = 3 + Math.pow(Math.random(), 2) * 26, hue = hues[(Math.random() * hues.length) | 0] + rnd(0, 25);
      const gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, `hsla(${hue},95%,${tone === 'green' ? 55 : 62}%,${rnd(0.25, 0.7)})`); gr.addColorStop(1, `hsla(${hue},95%,60%,0)`);
      g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
    }
  });
  return (opalCache[tone] = new THREE.MeshPhysicalMaterial({
    map, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.03, ior: 1.45,
    iridescence: 0.5, iridescenceIOR: 1.4, iridescenceThicknessRange: [250, 650], sheen: 0.5, sheenColor: new THREE.Color('#a8dcff'), sheenRoughness: 0.4,
  }));
}

/* =====================================================================
   Stones: Blue Banana's own crystal colour names, traced brilliant shader.
   ===================================================================== */
export const GEM_COLOURS = {
  crystal:   { label: 'Crystal', hex: '#ffffff' },
  ab:        { label: 'Aurora Borealis', hex: '#ffffff', ab: true },
  siam:      { label: 'Siam', hex: '#a3102a' },
  rose:      { label: 'Rose', hex: '#f0699a' },
  lightrose: { label: 'Light Rose', hex: '#f7b8cb' },
  fuchsia:   { label: 'Fuchsia', hex: '#df1f7c' },
  amethyst:  { label: 'Amethyst', hex: '#8b4fd2' },
  tanzanite: { label: 'Tanzanite', hex: '#6a5bd8' },
  sapphire:  { label: 'Sapphire', hex: '#1f4fd6' },
  capri:     { label: 'Capri', hex: '#1e8fe2' },
  aqua:      { label: 'Aqua', hex: '#86d8ec' },
  zircon:    { label: 'Zircon', hex: '#1fb4c9' },
  peridot:   { label: 'Peridot', hex: '#a2d62c' },
  emerald:   { label: 'Emerald', hex: '#0d9a5a' },
  jet:       { label: 'Jet', hex: '#121214' },
};
let envCube = null, gemOverride = null;
const gemCache = {}, gemMats = [];

const GEM_VS = `
attribute vec2 gemS;
varying vec3 vN; varying vec3 vP; varying vec3 vLP; varying vec3 vLV; varying vec3 vLN;
void main(){
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vP = wp.xyz; vN = normalize(mat3(modelMatrix) * normal);
  vec3 camL = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz;
  vec3 sc = vec3(gemS.x * gemS.y, gemS.x, gemS.x);
  vLP = position / sc; vLV = (position - camL) / sc; vLN = normalize(normal * sc);
  gl_Position = projectionMatrix * viewMatrix * wp;
}`;
// Light refracts in through the real facet, reflects twice off the pavilion cone
// (8 mains + 16 lower-girdle facets), exits through table or crown; 3 IORs = fire.
const GEM_FS = `
uniform samplerCube envMap; uniform vec3 tint; uniform float ior; uniform float disp; uniform float ab; uniform float bright;
uniform mat4 modelMatrix;
varying vec3 vN; varying vec3 vP; varying vec3 vLP; varying vec3 vLV; varying vec3 vLN;
const float H = 0.86;
vec3 env(vec3 d){ return textureCube(envMap, d).rgb; }
float hitCone(vec3 p, vec3 d){
  float yy = p.y + H;
  float a = d.y * d.y - H * H * (d.x * d.x + d.z * d.z);
  float b = 2.0 * (yy * d.y - H * H * (p.x * d.x + p.z * d.z));
  float c = yy * yy - H * H * (p.x * p.x + p.z * p.z);
  float disc = b * b - 4.0 * a * c;
  if (disc < 0.0 || abs(a) < 1e-5) return -1.0;
  float sq = sqrt(disc), tm = 1e9;
  float ts[2]; ts[0] = (-b - sq) / (2.0 * a); ts[1] = (-b + sq) / (2.0 * a);
  for (int i = 0; i < 2; i++) { float t = ts[i]; if (t > 1e-3) { float y = p.y + t * d.y; if (y < 0.02 && y > -H - 0.02) tm = min(tm, t); } }
  return tm < 1e8 ? tm : -1.0;
}
vec3 facetN(vec3 q, float nf, float off){
  float st = 6.2831853 / nf, phi = atan(q.z, q.x);
  phi = (floor(phi / st + off) + 0.5 - off) * st;
  return normalize(vec3(H * cos(phi), -1.0, H * sin(phi)));
}
vec3 trace(vec3 p, vec3 v, vec3 N, float eta){
  vec3 d = refract(v, N, 1.0 / eta);
  if (dot(d, d) < 1e-4) d = reflect(v, N);
  for (int k = 0; k < 4; k++) { // keep bouncing until the ray reaches the table or crown before the next pavilion wall
    float t = hitCone(p, d); if (t < 0.0) break;
    if (d.y > 0.0 && (0.3 - p.y) / d.y < t) break;
    p += d * t;
    bool lower = length(p.xz) > 0.62;
    d = reflect(d, facetN(p, lower ? 16.0 : 8.0, lower ? 0.25 : 0.0));
  }
  if (d.y <= 0.0) d = normalize(vec3(-d.x, abs(d.y) + 0.2, -d.z)); // still heading down: send it back up through the stone
  float t = (0.3 - p.y) / max(d.y, 1e-3);
  vec3 q = p + d * max(t, 0.0), ne = vec3(0.0, 1.0, 0.0);
  if (length(q.xz) > 0.56) { float st = 6.2831853 / 16.0, phi = atan(q.z, q.x); phi = (floor(phi / st) + 0.5) * st; ne = normalize(vec3(cos(phi) * 0.55, 0.83, sin(phi) * 0.55)); }
  vec3 o = refract(d, -ne, eta);
  if (dot(o, o) < 1e-4) o = reflect(d, -ne);
  return normalize(mat3(modelMatrix) * o);
}
void main(){
  vec3 V = normalize(vP - cameraPosition), N = normalize(vN);
  vec3 lv = normalize(vLV), ln = normalize(vLN);
  float c = clamp(dot(-V, N), 0.0, 1.0);
  float f0 = pow((ior - 1.0) / (ior + 1.0), 2.0);
  float F = f0 + (1.0 - f0) * pow(1.0 - c, 5.0);
  vec3 R = env(reflect(V, N));
  R *= mix(vec3(1.0), 0.55 + 0.45 * cos(6.2832 * (c * 1.7 + vec3(0.0, 0.33, 0.67))), ab);
  vec3 body = vec3(env(trace(vLP, lv, ln, ior * (1.0 - disp))).r, env(trace(vLP, lv, ln, ior)).g, env(trace(vLP, lv, ln, ior * (1.0 + disp))).b);
  body *= mix(vec3(1.0), 0.6 + 0.4 * cos(6.2832 * (dot(ln, vec3(0.7, 0.3, 0.5)) * 2.0 + vec3(0.0, 0.33, 0.67))), ab * 0.5);
  body *= tint * mix(vec3(1.0), tint, 0.5);
  gl_FragColor = vec4(mix(body * bright, R, F), 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export function gemMat(c = 'crystal') {
  if (c === 'clear') c = 'crystal';
  if (c === 'aurora') c = 'ab';
  if (gemCache[c]) return gemCache[c];
  const def = GEM_COLOURS[c] || GEM_COLOURS.crystal;
  const m = new THREE.ShaderMaterial({
    uniforms: {
      envMap: { value: envCube }, tint: { value: new THREE.Color(GEM_COLOURS[gemOverride || c]?.hex || def.hex) },
      ior: { value: 2.17 }, disp: { value: 0.022 }, ab: { value: def.ab ? 0.85 : 0 }, bright: { value: 1.25 },
    },
    vertexShader: GEM_VS, fragmentShader: GEM_FS,
  });
  m.userData.key = c; gemMats.push(m);
  return (gemCache[c] = m);
}
export function setGemColour(k) {
  gemOverride = k || null;
  for (const m of gemMats) {
    const key = gemOverride || m.userData.key;
    m.uniforms.tint.value.set(GEM_COLOURS[key].hex);
    m.uniforms.ab.value = GEM_COLOURS[key].ab ? 0.85 : 0;
  }
}
export function gemMesh(geo, c) { return new THREE.Mesh(geo, gemMat(c)); }

/* =====================================================================
   Jewellery lightbox: white sweep, two softboxes, black flags.
   This is how product shots on a white page get their contrast lines.
   ===================================================================== */
// Diffusion fabric never ends in a hard edge: each light and flag is a rounded panel whose brightness
// feathers out to nothing, so reflections read as the soft gradients of a product photograph.
function featherTex(feather) {
  const N = 128, c = document.createElement('canvas'); c.width = c.height = N;
  const g = c.getContext('2d'), img = g.createImageData(N, N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = Math.abs((x + 0.5) / N * 2 - 1), v = Math.abs((y + 0.5) / N * 2 - 1);
    const d = Math.max(u, v) * 0.55 + Math.hypot(u, v) * 0.45; // rounded-rect distance
    const a = 1 - THREE.MathUtils.smoothstep(d, 1 - feather, 1);
    const i = (y * N + x) * 4; img.data[i] = img.data[i + 1] = img.data[i + 2] = 255; img.data[i + 3] = Math.round(a * 255);
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; return t;
}
export function buildLightbox(forGems = false) {
  const s = new THREE.Scene();
  s.add(new THREE.Mesh(new THREE.SphereGeometry(60, 64, 32), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `varying vec3 vP; void main(){
      float h = vP.y;
      vec3 c = mix(vec3(0.6, 0.6, 0.61), vec3(1.0, 0.995, 0.985), smoothstep(-0.6, 0.55, h));
      c *= 0.93 + 0.07 * smoothstep(-1.0, 1.0, vP.z);
      gl_FragColor = vec4(c, 1.0); }`,
  })));
  const soft = { light: featherTex(0.55), card: featherTex(0.8), flag: featherTex(0.5) };
  const panel = (w, h, pos, k, tex, add = true) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({
      color: new THREE.Color(1, 1, 1).multiplyScalar(k), map: tex, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      blending: add ? THREE.AdditiveBlending : THREE.NormalBlending,
    }));
    if (!add) m.material.color.setRGB(k, k, k * 1.04);
    m.position.set(...pos); m.lookAt(0, 0, 0); m.renderOrder = add ? 2 : 1; s.add(m); return m;
  };
  panel(34, 22, [2, 27, 8], 2.6, soft.light);         // big overhead diffuser
  panel(10, 36, [-25, 6, 12], 1.9, soft.light);        // tall strip, front left
  panel(10, 34, [25, 3, -10], 1.5, soft.light);        // tall strip, back right
  panel(36, 22, [0, 2, 30], 0.6, soft.card);           // broad front fill card: flat charms facing the camera catch this
  panel(16, 42, [-19, 0, -26], 0.03, soft.flag, false); // black flags: the dark contour lines
  panel(12, 38, [28, 1, 13], 0.04, soft.flag, false);
  // stones keep the dark bench edge: it gives their facets the contrast that makes them read as cut
  panel(70, 8, [0, -21, 25], forGems ? 0.06 : 0.3, soft.flag, false);  // bench edge in front, low and soft
  return s;
}
export async function loadEnvironment(renderer) {
  const scene = buildLightbox();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const tex = pmrem.fromScene(scene, 0.01).texture;
  pmrem.dispose();
  const rt = new THREE.WebGLCubeRenderTarget(512, { type: THREE.HalfFloatType });
  new THREE.CubeCamera(0.1, 100, rt).update(renderer, buildLightbox(true));
  envCube = rt.texture;
  for (const m of gemMats) m.uniforms.envMap.value = envCube;
  return tex;
}
