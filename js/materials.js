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

export function drawWear(wear = 0.3) {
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
drawWear(0.3);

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

const GEMS = {
  clear: 0xffffff, aurora: 0xf4f6ff, red: 0xd8102e, blue: 0x1f5fd6, purple: 0x7a2fd0,
  green: 0x109a5c, pink: 0xe8489c, black: 0x1a1a1d,
};
const gemCache = {};
let envCube = null; // cube map of the studio, used for refraction through the facets

// Gem = refracting body (studio light bent through flat facets) + additive surface reflection.
export function gemMat(c = 'clear') {
  if (gemCache[c]) return gemCache[c];
  const clear = c === 'clear' || c === 'aurora';
  const col = new THREE.Color(GEMS[c] ?? GEMS.clear);
  const body = new THREE.MeshBasicMaterial({
    color: clear ? 0xf2f3f6 : col.clone().lerp(new THREE.Color(0xffffff), 0.12),
    envMap: envCube, combine: THREE.MultiplyOperation, reflectivity: 1, refractionRatio: 1 / 2.17,
  });
  const shell = new THREE.MeshPhysicalMaterial({
    color: 0x000000, metalness: 0, roughness: 0.0, ior: 2.17, specularIntensity: 1, envMapIntensity: 1.1,
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, flatShading: true,
  });
  if (c === 'aurora') { shell.iridescence = 0.7; shell.iridescenceIOR = 1.35; shell.iridescenceThicknessRange = [380, 720]; }
  if (c === 'black') { body.color.set(0x050506); }
  return (gemCache[c] = { body, shell });
}
export function gemMesh(geo, c) {
  const { body, shell } = gemMat(c);
  const m = new THREE.Mesh(geo, body);
  const s = new THREE.Mesh(geo, shell); s.renderOrder = 2; m.add(s);
  return m;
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
  envCube.mapping = THREE.CubeRefractionMapping;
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
