import * as THREE from 'three';

// ---------- Procedural wear: scratches, polish grain, dings ----------
const S = 1024;
const roughCanvas = document.createElement('canvas');
const bumpCanvas = document.createElement('canvas');
roughCanvas.width = roughCanvas.height = bumpCanvas.width = bumpCanvas.height = S;

export const roughTex = new THREE.CanvasTexture(roughCanvas);
export const bumpTex = new THREE.CanvasTexture(bumpCanvas);
for (const t of [roughTex, bumpTex]) {
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(3, 3);
  t.anisotropy = 8;
  t.colorSpace = THREE.NoColorSpace;
}

const BASE = 90; // base roughness value in the map (0.353)

function stroke(ctxs, x, y, len, ang, w, bend) {
  const x2 = x + Math.cos(ang) * len, y2 = y + Math.sin(ang) * len;
  const cx = (x + x2) / 2 + Math.cos(ang + Math.PI / 2) * bend;
  const cy = (y + y2) / 2 + Math.sin(ang + Math.PI / 2) * bend;
  for (const [ctx, style] of ctxs) {
    ctx.strokeStyle = style; ctx.lineWidth = w;
    for (const ox of [0, -S, S]) for (const oy of [0, -S, S]) {
      if (ox && (x2 > 0 && x2 < S && x > 0 && x < S)) continue;
      if (oy && (y2 > 0 && y2 < S && y > 0 && y < S)) continue;
      ctx.beginPath(); ctx.moveTo(x + ox, y + oy);
      ctx.quadraticCurveTo(cx + ox, cy + oy, x2 + ox, y2 + oy); ctx.stroke();
    }
  }
}

export function drawWear(wear = 0.15) {
  const rc = roughCanvas.getContext('2d'), bc = bumpCanvas.getContext('2d');
  rc.fillStyle = `rgb(${BASE},${BASE},${BASE})`; rc.fillRect(0, 0, S, S);
  bc.fillStyle = 'rgb(128,128,128)'; bc.fillRect(0, 0, S, S);
  rc.lineCap = bc.lineCap = 'round';
  // subtle low-frequency roughness variation (handling, oils)
  for (let i = 0; i < 60; i++) {
    const x = Math.random() * S, y = Math.random() * S, r = 60 + Math.random() * 220;
    const g = rc.createRadialGradient(x, y, 0, x, y, r);
    const v = Math.random() < 0.5 ? '255,255,255' : '0,0,0';
    g.addColorStop(0, `rgba(${v},${0.025 + wear * 0.03})`); g.addColorStop(1, `rgba(${v},0)`);
    rc.fillStyle = g; rc.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // polishing grain: very faint, mostly one direction
  for (let i = 0; i < 500; i++) {
    stroke([[rc, `rgba(255,255,255,${0.015 + Math.random() * 0.025})`]],
      Math.random() * S, Math.random() * S, S * (0.2 + Math.random() * 0.6), (Math.random() - 0.5) * 0.04, 0.5, 0);
  }
  // hairline scratches: thin, short-ish, random direction, low contrast
  const n = Math.floor(wear * 900);
  for (let i = 0; i < n; i++) {
    const len = Math.pow(Math.random(), 2.5) * S * 0.18 + 3;
    const w = 0.3 + Math.random() * 0.5;
    const al = 0.06 + Math.random() * 0.22;
    stroke([[rc, `rgba(255,255,255,${al})`], [bc, `rgba(0,0,0,${al * 0.5})`]],
      Math.random() * S, Math.random() * S, len, Math.random() * Math.PI * 2, w, (Math.random() - 0.5) * len * 0.08);
  }
  // a few deeper marks only when worn
  for (let i = 0; i < wear * wear * 40; i++) {
    stroke([[rc, 'rgba(255,255,255,0.35)'], [bc, 'rgba(0,0,0,0.35)']],
      Math.random() * S, Math.random() * S, 20 + Math.random() * 120, Math.random() * Math.PI * 2, 0.9, (Math.random() - 0.5) * 10);
  }
  roughTex.needsUpdate = bumpTex.needsUpdate = true;
}
drawWear(0.15);

// ---------- Finishes ----------
export const FINISHES = {
  titanium: { label: 'Titanium', color: 0xc4bfb8, roughness: 0.22, swatch: '#a9a6a1' },
  chrome: { label: 'Polished steel', color: 0xcfd0d3, roughness: 0.1, swatch: '#d6d7da' },
  gold: { label: '18k gold', color: 0xf5d18f, roughness: 0.14, swatch: '#d9b46a' },
  rose: { label: 'Rose gold', color: 0xeec1a6, roughness: 0.14, swatch: '#d7a48b' },
  black: { label: 'Black PVD', color: 0x38373a, roughness: 0.3, swatch: '#2b2a2d' },
  rainbow: { label: 'Anodised', color: 0xa9a9ad, roughness: 0.18, irid: 1, swatch: 'linear-gradient(135deg,#b96aa0,#6b62c4,#3e9fc2,#9fc25a)' },
};

export const MAT = {
  metal: new THREE.MeshPhysicalMaterial({
    metalness: 1, roughness: 0.5, roughnessMap: roughTex, bumpMap: bumpTex, bumpScale: 0.12,
    side: THREE.DoubleSide, envMapIntensity: 1,
    iridescence: 0, iridescenceIOR: 1.6, iridescenceThicknessRange: [250, 600],
  }),
  hole: new THREE.MeshBasicMaterial({ color: 0x030303 }),
  rubber: new THREE.MeshPhysicalMaterial({ color: 0x0c0c0d, roughness: 0.5, metalness: 0, clearcoat: 0.4, clearcoatRoughness: 0.35 }),
  acrylic: new THREE.MeshPhysicalMaterial({
    color: 0xb48cff, metalness: 0, roughness: 0.04, transmission: 1, thickness: 5, ior: 1.49,
    attenuationColor: new THREE.Color(0x8a5cff), attenuationDistance: 16, envMapIntensity: 1, specularIntensity: 1,
  }),
  skin: new THREE.MeshPhysicalMaterial({
    color: 0xf0c2ae, roughness: 0.4, transparent: true, opacity: 0.11, depthWrite: false, side: THREE.DoubleSide,
  }),
};

export function setFinish(key) {
  const f = FINISHES[key];
  const m = MAT.metal;
  m.color.set(f.color);
  m.roughness = f.roughness / (BASE / 255);
  const ir = f.irid || 0;
  if ((ir > 0) !== (m.iridescence > 0)) m.needsUpdate = true;
  m.iridescence = ir * 0.8;
}
setFinish('titanium');

export function setWear(v) { drawWear(v); MAT.metal.bumpScale = 0.05 + v * 0.3; }

// ---------- Stones ----------
export const GEM_COLOURS = {
  clear: { label: 'Diamond white', hex: '#ffffff' },
  ruby: { label: 'Ruby', hex: '#c8102e' },
  sapphire: { label: 'Sapphire', hex: '#1f4fd6' },
  emerald: { label: 'Emerald', hex: '#0d9a5a' },
  amethyst: { label: 'Amethyst', hex: '#8c45d6' },
  aqua: { label: 'Aquamarine', hex: '#86d8ec' },
  peridot: { label: 'Peridot', hex: '#a2d62c' },
  citrine: { label: 'Citrine', hex: '#f4a817' },
  pink: { label: 'Pink', hex: '#f25ca8' },
  jet: { label: 'Jet', hex: '#121214' },
};
const ALIAS = { red: 'ruby', blue: 'sapphire', purple: 'amethyst', green: 'emerald', black: 'jet' };
let envCube = null;
let gemOverride = null;
const gemCache = {}, gemMats = [];

const GEM_VS = `
attribute vec2 gemS;            // stone radius, horizontal stretch of the cut
varying vec3 vN; varying vec3 vP; varying vec3 vLP; varying vec3 vLV; varying vec3 vLN;
void main(){
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vP = wp.xyz; vN = normalize(mat3(modelMatrix) * normal);
  vec3 camL = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz;
  vec3 sc = vec3(gemS.x * gemS.y, gemS.x, gemS.x);
  vLP = position / sc; vLV = (position - camL) / sc; vLN = normalize(normal * sc);
  gl_Position = projectionMatrix * viewMatrix * wp;
}`;
// Traced brilliant: refract in through the real facet, reflect twice off the cone-shaped pavilion
// (8 mains + 16 lower-girdle facets, total internal reflection), exit through the table or crown facet.
// Three IORs give dispersion ("fire"); colour is absorbed along the path; Fresnel reflection on top.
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
  for (int k = 0; k < 2; k++) {
    float t = hitCone(p, d);
    if (t < 0.0) break;
    p += d * t;
    bool lower = length(p.xz) > 0.62;
    vec3 n = facetN(p, lower ? 16.0 : 8.0, lower ? 0.25 : 0.0);
    d = reflect(d, n);
    if (d.y > 0.0) break;
  }
  float t = (0.3 - p.y) / max(d.y, 1e-3);
  vec3 q = p + d * max(t, 0.0);
  vec3 ne = vec3(0.0, 1.0, 0.0);
  if (length(q.xz) > 0.56) { float st = 6.2831853 / 16.0, phi = atan(q.z, q.x); phi = (floor(phi / st) + 0.5) * st; ne = normalize(vec3(cos(phi) * 0.55, 0.83, sin(phi) * 0.55)); }
  vec3 o = refract(d, -ne, eta);
  if (dot(o, o) < 1e-4) o = reflect(d, -ne);
  return normalize(mat3(modelMatrix) * o);
}
void main(){
  vec3 V = normalize(vP - cameraPosition);
  vec3 N = normalize(vN);
  vec3 lv = normalize(vLV), ln = normalize(vLN);
  float c = clamp(dot(-V, N), 0.0, 1.0);
  float f0 = pow((ior - 1.0) / (ior + 1.0), 2.0);
  float F = f0 + (1.0 - f0) * pow(1.0 - c, 5.0);
  vec3 R = env(reflect(V, N));
  R *= mix(vec3(1.0), 0.55 + 0.45 * cos(6.2832 * (c * 1.7 + vec3(0.0, 0.33, 0.67))), ab);
  vec3 body = vec3(env(trace(vLP, lv, ln, ior * (1.0 - disp))).r,
                   env(trace(vLP, lv, ln, ior)).g,
                   env(trace(vLP, lv, ln, ior * (1.0 + disp))).b);
  body *= tint * mix(vec3(1.0), tint, 0.5);
  vec3 col = mix(body * bright, R, F);
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export function gemMat(c = 'clear') {
  if (gemCache[c]) return gemCache[c];
  const ab = c === 'aurora', key = ab ? 'clear' : (ALIAS[c] || c);
  const m = new THREE.ShaderMaterial({
    uniforms: {
      envMap: { value: envCube }, tint: { value: new THREE.Color(GEM_COLOURS[gemOverride || key].hex) },
      ior: { value: 2.17 }, disp: { value: 0.022 }, ab: { value: ab ? 0.85 : 0 }, bright: { value: 1.6 },
    },
    vertexShader: GEM_VS, fragmentShader: GEM_FS,
  });
  m.userData.key = key; gemMats.push(m);
  return (gemCache[c] = m);
}
export function gemMesh(geo, c) {
  if (c === 'opal') return new THREE.Mesh(geo, opalMat());
  return new THREE.Mesh(geo, gemMat(c));
}
export function setGemColour(k) {
  gemOverride = k || null;
  for (const m of gemMats) m.uniforms.tint.value.set(GEM_COLOURS[gemOverride || m.userData.key].hex);
}

// White opal cabochon: play-of-colour flecks under a glossy dome
let _opal = null;
export function opalMat() {
  if (_opal) return _opal;
  const c = document.createElement('canvas'); c.width = c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#d9e6ee'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 1400; i++) {
    const x = Math.random() * 512, y = Math.random() * 512, r = 3 + Math.pow(Math.random(), 2) * 26;
    const hue = [200, 170, 140, 320, 30, 260][(Math.random() * 6) | 0] + Math.random() * 30;
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, `hsla(${hue},95%,62%,${0.25 + Math.random() * 0.45})`); gr.addColorStop(1, `hsla(${hue},95%,62%,0)`);
    g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  g.fillStyle = 'rgba(235,242,248,0.25)'; g.fillRect(0, 0, 512, 512);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  _opal = new THREE.MeshPhysicalMaterial({
    map: t, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.03, ior: 1.45,
    iridescence: 0.55, iridescenceIOR: 1.4, iridescenceThicknessRange: [250, 650],
    sheen: 0.6, sheenColor: new THREE.Color(0xa8dcff), sheenRoughness: 0.4,
  });
  return _opal;
}

// ---------- Environment: photographed studio HDRI (Poly Haven "Studio Small 03", CC0) ----------
export async function loadEnvironment(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  let tex;
  try {
    const { RGBELoader } = await import('three/addons/loaders/RGBELoader.js');
    const hdr = await new RGBELoader().loadAsync('assets/studio.hdr');
    hdr.mapping = THREE.EquirectangularReflectionMapping;
    tex = pmrem.fromEquirectangular(hdr).texture;
    envCube = new THREE.WebGLCubeRenderTarget(512, { type: THREE.HalfFloatType }).fromEquirectangularTexture(renderer, hdr).texture;
    hdr.dispose();
  } catch (e) {
    console.warn('HDRI failed, using RoomEnvironment', e);
    const { RoomEnvironment } = await import('three/addons/environments/RoomEnvironment.js');
    const room = new RoomEnvironment();
    tex = pmrem.fromScene(room, 0.04).texture;
    const rt = new THREE.WebGLCubeRenderTarget(256, { type: THREE.HalfFloatType });
    new THREE.CubeCamera(0.1, 100, rt).update(renderer, room);
    envCube = rt.texture;
  }
  pmrem.dispose();
  for (const m of gemMats) m.uniforms.envMap.value = envCube;
  return tex;
}

export function makeSparkTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, 'rgba(255,255,255,1)'); grd.addColorStop(0.08, 'rgba(255,255,255,0.8)');
  grd.addColorStop(0.25, 'rgba(255,255,255,0.12)'); grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd; g.fillRect(0, 0, 128, 128);
  g.globalCompositeOperation = 'lighter';
  for (const [w, h] of [[128, 3], [3, 128], [60, 2], [2, 60]]) {
    const lg = g.createLinearGradient(64 - w / 2, 64 - h / 2, 64 + w / 2, 64 + h / 2);
    lg.addColorStop(0, 'rgba(255,255,255,0)'); lg.addColorStop(0.5, 'rgba(255,255,255,1)'); lg.addColorStop(1, 'rgba(255,255,255,0)');
    g.save(); if (w === 60 || w === 2) { g.translate(64, 64); g.rotate(Math.PI / 4); g.translate(-64, -64); }
    g.fillStyle = lg; g.fillRect(64 - w / 2, 64 - h / 2, w, h); g.restore();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
