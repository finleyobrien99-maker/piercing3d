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
  t.repeat.set(2, 2);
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

export function drawWear(wear = 0.45) {
  const rc = roughCanvas.getContext('2d'), bc = bumpCanvas.getContext('2d');
  rc.fillStyle = `rgb(${BASE},${BASE},${BASE})`; rc.fillRect(0, 0, S, S);
  bc.fillStyle = 'rgb(128,128,128)'; bc.fillRect(0, 0, S, S);
  rc.lineCap = bc.lineCap = 'round';

  // fine polishing grain (long faint parallel-ish lines)
  for (let i = 0; i < 700; i++) {
    const y = Math.random() * S, a = (Math.random() - 0.5) * 0.06;
    stroke([[rc, `rgba(255,255,255,${0.03 + Math.random() * 0.05})`], [bc, `rgba(0,0,0,${0.03})`]],
      Math.random() * S, y, S * (0.3 + Math.random() * 0.7), a, 0.6, 0);
  }
  // swirl marks from polishing cloths
  for (let i = 0; i < 40 * (0.3 + wear); i++) {
    const cx = Math.random() * S, cy = Math.random() * S, r = 40 + Math.random() * 260;
    const a0 = Math.random() * Math.PI * 2, a1 = a0 + 0.3 + Math.random() * 1.4;
    rc.strokeStyle = `rgba(255,255,255,${0.06 + Math.random() * 0.12})`; rc.lineWidth = 0.7;
    rc.beginPath(); rc.arc(cx, cy, r, a0, a1); rc.stroke();
  }
  // proper scratches
  const n = Math.floor(40 + wear * 1600);
  for (let i = 0; i < n; i++) {
    const len = Math.pow(Math.random(), 3) * S * 0.45 + 4;
    const w = 0.4 + Math.pow(Math.random(), 2) * 1.8;
    const al = 0.2 + Math.random() * 0.7;
    stroke([[rc, `rgba(255,255,255,${al})`], [bc, `rgba(0,0,0,${al * 0.8})`]],
      Math.random() * S, Math.random() * S, len, Math.random() * Math.PI * 2, w, (Math.random() - 0.5) * len * 0.15);
  }
  // dings and pits
  for (let i = 0; i < wear * 220; i++) {
    const x = Math.random() * S, y = Math.random() * S, r = 0.6 + Math.random() * 2.4;
    rc.fillStyle = `rgba(255,255,255,${0.4 + Math.random() * 0.5})`; rc.beginPath(); rc.arc(x, y, r, 0, 7); rc.fill();
    bc.fillStyle = `rgba(0,0,0,${0.5})`; bc.beginPath(); bc.arc(x, y, r, 0, 7); bc.fill();
  }
  roughTex.needsUpdate = bumpTex.needsUpdate = true;
}
drawWear(0.45);

// ---------- Finishes ----------
export const FINISHES = {
  titanium: { label: 'Titanium', color: 0xbdc0c6, roughness: 0.2, swatch: '#b9bcc3' },
  chrome: { label: 'Polished steel', color: 0xf4f4f6, roughness: 0.07, swatch: '#f2f2f4' },
  gold: { label: '18k gold', color: 0xf7c66c, roughness: 0.12, swatch: '#e9b75c' },
  rose: { label: 'Rose gold', color: 0xf0ae95, roughness: 0.12, swatch: '#e3a28a' },
  black: { label: 'Black PVD', color: 0x1d1d21, roughness: 0.24, swatch: '#26262b' },
  rainbow: { label: 'Anodised', color: 0xc8c8cc, roughness: 0.1, irid: 1, swatch: 'linear-gradient(135deg,#ff4fb0,#7a5cff,#2ad1ff,#b7ff4a)' },
};

export const MAT = {
  metal: new THREE.MeshPhysicalMaterial({
    metalness: 1, roughness: 0.5, roughnessMap: roughTex, bumpMap: bumpTex, bumpScale: 0.9,
    side: THREE.DoubleSide, envMapIntensity: 1.25,
    iridescence: 0, iridescenceIOR: 1.9, iridescenceThicknessRange: [180, 820],
  }),
  hole: new THREE.MeshBasicMaterial({ color: 0x030303 }),
  rubber: new THREE.MeshPhysicalMaterial({ color: 0x0c0c0d, roughness: 0.5, metalness: 0, clearcoat: 0.4, clearcoatRoughness: 0.35 }),
  acrylic: new THREE.MeshPhysicalMaterial({
    color: 0xb48cff, metalness: 0, roughness: 0.04, transmission: 1, thickness: 5, ior: 1.49,
    attenuationColor: new THREE.Color(0x8a5cff), attenuationDistance: 16, envMapIntensity: 1.6, specularIntensity: 1,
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
  m.iridescence = ir;
}
setFinish('titanium');

export function setWear(v) { drawWear(v); MAT.metal.bumpScale = 0.3 + v * 1.2; }

const GEMS = {
  clear: 0xffffff, aurora: 0xf2f4ff, red: 0xff2448, blue: 0x2f7bff, purple: 0xa04bff,
  green: 0x1fe08c, pink: 0xff5cc4, black: 0x2a2a30,
};
const gemCache = {};
export function gemMat(c = 'clear') {
  if (gemCache[c]) return gemCache[c];
  const col = new THREE.Color(GEMS[c] ?? GEMS.clear);
  const m = new THREE.MeshPhysicalMaterial({
    color: col, metalness: 0, roughness: 0, transmission: 0.72, thickness: 4.5, ior: 2.4, dispersion: 6,
    flatShading: true, envMapIntensity: 3.4, specularIntensity: 1, specularColor: new THREE.Color(0xffffff),
    attenuationColor: col, attenuationDistance: c === 'clear' || c === 'aurora' ? 8 : 2.2,
  });
  if (c === 'aurora') { m.iridescence = 1; m.iridescenceIOR = 1.6; m.iridescenceThicknessRange = [300, 900]; }
  if (c === 'black') { m.transmission = 0.2; m.metalness = 0.1; }
  return (gemCache[c] = m);
}

// ---------- Studio environment: softboxes + strip lights for chrome streaks ----------
export function makeEnvironment(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const s = new THREE.Scene();
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(60, 48, 24),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: `varying vec3 vP; void main(){
        float h = vP.y;
        vec3 c = mix(vec3(0.004,0.004,0.006), vec3(0.06,0.062,0.07), smoothstep(-0.3, 1.0, h));
        c += vec3(0.32,0.29,0.26) * pow(max(0.0, 1.0 - abs(h + 0.02) * 7.0), 3.0) * 0.6;
        gl_FragColor = vec4(c, 1.0); }`,
    })
  );
  s.add(dome);
  const panel = (w, h, pos, intensity, color = 0xffffff) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(intensity), side: THREE.DoubleSide }));
    m.position.set(...pos); m.lookAt(0, 0, 0); s.add(m);
  };
  panel(34, 2.4, [0, 22, 6], 7);             // overhead strip
  panel(2.6, 30, [-22, 2, 6], 5, 0xfff0dc);  // warm left strip
  panel(2.2, 30, [22, -2, -4], 4, 0xdbe6ff); // cool right strip
  panel(26, 1.4, [0, -8, 22], 4);            // low front kicker
  panel(14, 14, [8, 10, -24], 2.2);          // back softbox
  panel(6, 6, [-14, -10, -16], 1.4, 0xffd6f0);
  for (let i = 0; i < 18; i++) {             // pin lights -> tiny hard glints
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.5, 8, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 1, 1).multiplyScalar(40) }));
    const a = Math.random() * Math.PI * 2, e = (Math.random() - 0.3) * 1.4;
    b.position.set(Math.cos(a) * Math.cos(e) * 30, Math.sin(e) * 30, Math.sin(a) * Math.cos(e) * 30);
    s.add(b);
  }
  const tex = pmrem.fromScene(s, 0.012).texture;
  pmrem.dispose();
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
