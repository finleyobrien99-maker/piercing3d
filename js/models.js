import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { MAT, gemMesh, opalMat, stoneMat, GEM_COLOURS } from './materials.js';

/* All units are millimetres, modelled on Blue Banana's own product photos.
   Moving parts carry userData.ex (+ userData.motion) or userData.hinge.
   Tension pieces (BCR, segment, seamless) get a choreography that flexes the ring itself. */

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0);
const PI = Math.PI;
const M = (geo, mat = MAT.metal) => new THREE.Mesh(geo, mat);
const v2 = (pts) => pts.map(([x, y]) => new THREE.Vector2(Math.max(x, 0.0005), y));
const lathe = (pts, seg = 96, mat) => M(new THREE.LatheGeometry(v2(pts), seg), mat);
const tag = (obj, key) => { obj.traverse((o) => { if (o.isMesh && o.material === MAT.metal) o.userData.metalKey = key; }); return obj; };

/* ---------------- curves ---------------- */
class Helix extends THREE.Curve {
  constructor(r, len, turns) { super(); Object.assign(this, { r, len, turns }); }
  getPoint(t, o = new THREE.Vector3()) { const a = t * this.turns * PI * 2; return o.set(Math.cos(a) * this.r, t * this.len, Math.sin(a) * this.r); }
}
class Arc extends THREE.Curve {
  constructor(R, a0, span) { super(); Object.assign(this, { R, a0, span }); }
  getPoint(t, o = new THREE.Vector3()) { const a = this.a0 + t * this.span; return o.set(Math.cos(a) * this.R, Math.sin(a) * this.R, 0); }
}
class HeartCurve extends THREE.Curve { // classic heart, gap at the top dip
  constructor(s, gap = 0.09) { super(); this.s = s; this.gap = gap; }
  getPoint(u, o = new THREE.Vector3()) {
    const t = this.gap + u * (PI * 2 - 2 * this.gap);
    return o.set(16 * Math.sin(t) ** 3 * this.s, (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * this.s, 0);
  }
}
// How a tension ring deforms when it's opened by hand:
// 'spread' = pliers opening the gap in-plane, 'twist' = ends twisted apart sideways.
class FlexCurve extends THREE.Curve {
  constructor(base, mode, amt) { super(); Object.assign(this, { base, mode, amt }); this.pivot = base.getPoint(0.5); this.size = base.getPoint(0).distanceTo(this.pivot); }
  getPoint(u, o = new THREE.Vector3()) {
    this.base.getPoint(u, o);
    if (!this.amt) return o;
    const s = 2 * u - 1;
    if (this.mode === 'spread') {
      const phi = -this.amt * s, c = Math.cos(phi), sn = Math.sin(phi), dx = o.x - this.pivot.x, dy = o.y - this.pivot.y;
      o.set(this.pivot.x + dx * c - dy * sn, this.pivot.y + dx * sn + dy * c, o.z);
    } else {
      o.z += this.amt * this.size * Math.sign(s) * s * s;
      o.x *= 1 + this.amt * 0.08 * s * s;
    }
    return o;
  }
}
function taperTube(curve, segs, radial, rFn) {
  const g = new THREE.TubeGeometry(curve, segs, 1, radial, false);
  const pos = g.attributes.position, P = V(), C = V();
  for (let i = 0; i <= segs; i++) {
    curve.getPointAt(i / segs, C); const r = rFn(i / segs);
    for (let j = 0; j <= radial; j++) { const k = i * (radial + 1) + j; P.fromBufferAttribute(pos, k).sub(C).multiplyScalar(r).add(C); pos.setXYZ(k, P.x, P.y, P.z); }
  }
  g.computeVertexNormals(); return g;
}

/* ---------------- small parts ---------------- */
function thread(r, len, pitch = 0.25) {
  const g = new THREE.Group();
  const core = M(new THREE.CylinderGeometry(r * 0.8, r * 0.8, len, 32)); core.position.y = len / 2; g.add(core);
  const turns = len / pitch;
  g.add(M(new THREE.TubeGeometry(new Helix(r * 0.8, len, turns), Math.ceil(turns * 24), r * 0.21, 8, false)));
  const tip = M(new THREE.CircleGeometry(r * 0.8, 24)); tip.rotation.x = -PI / 2; tip.position.y = len; g.add(tip);
  return g;
}
function disc(r, mat = MAT.metal) { const m = M(new THREE.CircleGeometry(r, 40), mat); m.rotation.x = -PI / 2; return m; } // faces +Y
function orientedGroup(pos, dir) { const g = new THREE.Group(); g.position.copy(pos); g.quaternion.setFromUnitVectors(UP, dir.clone().normalize()); return g; }
function arcTube(R, a0, span, g, mat = MAT.metal, segs) {
  const c = new Arc(R, a0, span), grp = new THREE.Group();
  grp.add(M(new THREE.TubeGeometry(c, segs || Math.max(12, Math.ceil(span * 56)), g / 2, 36, false), mat));
  const ends = [];
  for (const t of [0, 1]) {
    const d = c.getTangent(t); if (!t) d.negate();
    const k = orientedGroup(c.getPoint(t), d); k.add(disc(g / 2, mat)); grp.add(k); ends.push(k);
  }
  return { grp, curve: c, ends };
}
function oring(R, tube = 0.55) { const o = M(new THREE.TorusGeometry(R, tube, 24, 96), MAT.rubber); o.rotation.x = PI / 2; return o; }

/* ---------------- gem cuts ---------------- */
function ringsGeo(rings, n, shape) {
  const pos = [];
  const pt = (r, y, off, i) => { const a = ((i + off) / n) * PI * 2; let x = Math.cos(a) * r, z = Math.sin(a) * r; if (shape) [x, z] = shape(x, z, a); return [x, y, z]; };
  for (let k = 0; k < rings.length - 1; k++) {
    const A = rings[k], B = rings[k + 1];
    for (let i = 0; i < n; i++) {
      const a0 = pt(...A, i), a1 = pt(...A, i + 1), b0 = pt(...B, i), b1 = pt(...B, i + 1);
      if (A[0] > 0) pos.push(...a0, ...b0, ...a1);
      if (B[0] > 0) pos.push(...a1, ...b0, ...b1);
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g;
}
const pinch = (k) => (x, z) => [x * k, z];
const heartShapeFn = (x, z, a) => { const r = Math.hypot(x, z), t = a + PI / 2; return [16 * Math.sin(t) ** 3 / 17 * r, -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 17 * r]; };
const BRILLIANT = (r) => [[0, -0.86 * r, 0], [0.52 * r, -0.47 * r, 0.5], [0.86 * r, -0.16 * r, 0], [r, -0.03 * r, 0.5], [r, 0.03 * r, 0.5], [0.86 * r, 0.15 * r, 0], [0.56 * r, 0.3 * r, 0.5], [0, 0.3 * r, 0]];
const CUTS = {
  round: { n: 16, rings: BRILLIANT },
  oval: { n: 16, shape: pinch(1.35), rings: BRILLIANT },
  marquise: { n: 16, shape: (x, z, a) => [x * 1.75, z * Math.pow(Math.abs(Math.sin(a)), 0.45)], rings: BRILLIANT },
  pear: { n: 16, shape: (x, z, a) => [x * 1.4, Math.cos(a) > 0 ? z * (1 - 0.8 * Math.cos(a) ** 2) : z], rings: BRILLIANT },
  heart: { n: 32, shape: heartShapeFn, rings: BRILLIANT },
  princess: { n: 4, off: 0.5, rings: (r) => [[0, -0.74 * r, 0.5], [0.4 * r, -0.55 * r, 0], [0.75 * r, -0.28 * r, 0.5], [r, -0.03 * r, 0.5], [r, 0.03 * r, 0.5], [0.72 * r, 0.22 * r, 0.5], [0, 0.22 * r, 0.5]] },
  trillion: { n: 3, off: 0.25, rings: (r) => [[0, -0.6 * r, 0.25], [0.6 * r, -0.3 * r, 0.75], [r, -0.03 * r, 0.25], [r, 0.03 * r, 0.25], [0.78 * r, 0.16 * r, 0.75], [0.58 * r, 0.24 * r, 0.25], [0, 0.24 * r, 0.25]] },
};
const STRETCH = { oval: 1.35, marquise: 1.75, pear: 1.4 };
function gemGeo(d, cut = 'round') {
  const C = CUTS[cut] || CUTS.round, r = d / 2, g = ringsGeo(C.rings(r), C.n, C.shape);
  const n = g.attributes.position.count, a = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) { a[i * 2] = r; a[i * 2 + 1] = STRETCH[cut] || 1; }
  g.setAttribute('gemS', new THREE.BufferAttribute(a, 2));
  return g;
}
function cabochonGeo(d, h = 0.55) {
  const r = d / 2;
  return new THREE.LatheGeometry(v2([[0, -0.1 * r], [r * 0.99, -0.1 * r], [r, 0], [r * 0.95, 0.3 * h * r], [r * 0.8, 0.6 * h * r], [r * 0.55, 0.85 * h * r], [r * 0.28, 0.97 * h * r], [0, h * r]]), 64);
}
function bezelGeo(d, cut = 'round') {
  const C = CUTS[cut] || CUTS.round, r = d / 2;
  const prof = [[0, -0.95 * r], [0.55 * r, -0.95 * r], [1.1 * r, -0.12 * r], [1.14 * r, 0.14 * r], [1.07 * r, 0.24 * r], [0.98 * r, 0.18 * r], [0.9 * r, -0.2 * r], [0, -0.2 * r]];
  if (cut === 'round') return new THREE.LatheGeometry(v2(prof), 64);
  const n = C.n <= 4 ? C.n : 64;
  return ringsGeo(prof.map(([x, y]) => [x, y, C.off || 0]), n, C.shape);
}
function setStone(d, color, cut = 'round') { // bezel cup + stone, base at y=0
  const r = d / 2, g = new THREE.Group(), w = new THREE.Group();
  g.add(M(bezelGeo(d, cut)));
  const s = gemMesh(gemGeo(d, cut), color); s.position.y = r * 0.01; g.add(s);
  g.position.y = r * 0.95; w.add(g); return w;
}
function starShape(R, r = 0.45, n = 5) {
  const s = new THREE.Shape();
  for (let i = 0; i <= n * 2; i++) { const a = PI / 2 + (i * PI) / n, rr = i % 2 ? R * r : R; const x = Math.cos(a) * rr, y = Math.sin(a) * rr; i ? s.lineTo(x, y) : s.moveTo(x, y); }
  return s;
}
function heartShape(w) {
  const pts = []; const k = w / 34;
  for (let i = 0; i <= 64; i++) { const t = (i / 64) * PI * 2; pts.push(new THREE.Vector2(16 * Math.sin(t) ** 3 * k, (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * k)); }
  return new THREE.Shape(pts);
}
function puffed(shape, depth, bevel, mat = MAT.metal) { // polished flat charm with rounded edges, face toward +Y
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel * 0.9, bevelSegments: 6, curveSegments: 48 });
  g.rotateX(-PI / 2); g.translate(0, bevel, 0); return M(g, mat);
}
function fib(n) { const out = [], ga = PI * (3 - Math.sqrt(5)); for (let i = 0; i < n; i++) { const y = 1 - (i / (n - 1)) * 2, r = Math.sqrt(1 - y * y), th = ga * i; out.push(V(Math.cos(th) * r, y, Math.sin(th) * r)); } return out; }
const resinCache = {};
const resin = (c) => resinCache[c] ||= new THREE.MeshPhysicalMaterial({ color: new THREE.Color((GEM_COLOURS[c] || GEM_COLOURS.crystal).hex).multiplyScalar(c === 'crystal' || c === 'ab' ? 0.85 : 0.55), roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.08 });

/* ---------------- heads (base at y=0, pointing +Y) ---------------- */
const HEADS = {
  ball(d) { const g = new THREE.Group(); const b = M(new THREE.SphereGeometry(d / 2, 72, 48)); b.position.y = d / 2 * 0.95; g.add(b); return g; },
  gemball(d, color = 'crystal', cut, spec = {}, face) { // stone set flush into the ball
    const g = HEADS.ball(d), r = d / 2, ds = spec.stone || d * 0.56, rs = ds / 2;
    const dir = (face || UP).clone().normalize(), c = V(0, r * 0.95, 0);
    const k = orientedGroup(c.clone().addScaledVector(dir, r - 0.3 * rs - 0.03), dir);
    k.add(gemMesh(gemGeo(ds, 'round'), color));
    const lip = M(new THREE.TorusGeometry(rs * 1.03, rs * 0.06, 10, 48)); lip.rotation.x = PI / 2; lip.position.y = 0.02; k.add(lip);
    g.add(k); return g;
  },
  glitter(d, color = 'capri') { // ferido: crystals set in resin over a ball
    const g = new THREE.Group(), r = d / 2, c = V(0, r * 0.95, 0);
    const core = M(new THREE.SphereGeometry(r * 0.9, 48, 32), resin(color)); core.position.copy(c); g.add(core);
    for (const n of fib(34)) {
      if (n.y < -0.8) continue;
      const k = orientedGroup(c.clone().addScaledVector(n, r * 0.86), n);
      k.add(gemMesh(gemGeo(r * 0.5, 'round'), color)); g.add(k);
    }
    return g;
  },
  dice(d) {
    const g = new THREE.Group(), s = d * 0.82;
    const box = new THREE.Mesh(new RoundedBoxGeometry(s, s, s, 4, s * 0.16), stoneMat('diceblue')); box.position.y = s / 2; g.add(box);
    const pip = (x, y, z, n) => { const p = new THREE.Mesh(new THREE.CircleGeometry(s * 0.085, 20), stoneMat('whitepaint')); p.position.set(x, y + s / 2, z); p.lookAt(p.position.clone().add(n)); g.add(p); };
    const h = s / 2 + 0.005, q = s * 0.24;
    pip(0, h, 0, UP); // 1 on top
    [[-q, -q], [q, q]].forEach(([a, b]) => pip(a, b, h, V(0, 0, 1)));               // 2
    [[-q, -q], [0, 0], [q, q]].forEach(([a, b]) => pip(h, b, a, V(1, 0, 0)));       // 3
    [[-q, -q], [q, -q], [-q, q], [q, q]].forEach(([a, b]) => pip(-h, b, a, V(-1, 0, 0))); // 4
    [[-q, -q], [q, -q], [-q, q], [q, q], [0, 0]].forEach(([a, b]) => pip(a, b, -h, V(0, 0, -1))); // 5
    return g;
  },
  star(d) { return puffed(starShape(d / 2), 0.35, 0.32); },
  heart(d) { return puffed(heartShape(d), 0.35, 0.32); },
  bezel(d, color = 'crystal', cut = 'round') { return setStone(d, color, cut); },
  prong(d, color = 'crystal', cut = 'round', spec = {}) {
    const n = spec.n || 4, claw = !!spec.claw, r = d / 2, g = new THREE.Group(), w = new THREE.Group();
    const corner = cut === 'princess' ? 0.98 : 1.04;
    g.add(gemMesh(gemGeo(d, cut), color));
    const ring = M(new THREE.TorusGeometry(r * 0.62, r * 0.07, 12, 48)); ring.rotation.x = PI / 2; ring.position.y = -r * 0.42; g.add(ring);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * PI * 2 + PI / n, c = Math.cos(a), s = Math.sin(a), top = claw ? 0.36 : 0.27;
      const curve = new THREE.CatmullRomCurve3([V(c * r * 0.22, -r * 0.92, s * r * 0.22), V(c * r * 0.62, -r * 0.42, s * r * 0.62), V(c * r * corner, r * 0.02, s * r * corner), V(c * r * (corner - 0.13), r * top, s * r * (corner - 0.13))]);
      g.add(M(taperTube(curve, 24, 10, (t) => r * (claw ? 0.09 - t * 0.04 : 0.075))));
      const tip = M(new THREE.SphereGeometry(r * (claw ? 0.05 : 0.085), 16, 12)); tip.position.set(c * r * (corner - 0.13), r * top, s * r * (corner - 0.13)); g.add(tip);
    }
    const base = M(new THREE.SphereGeometry(r * 0.28, 24, 16)); base.position.y = -r * 0.92; g.add(base);
    g.position.y = r * 1.18; w.add(g); return w;
  },
  disc(d) { const r = d / 2; return lathe([[0, 0], [r - 0.25, 0], [r - 0.05, 0.08], [r, 0.3], [r - 0.05, 0.52], [r - 0.25, 0.6], [0, 0.6]], 72); },
  spike(d) { const r = d / 2; return lathe([[0, 0], [r * 0.9, 0], [r, r * 0.12], [r * 0.95, r * 0.3], [r * 0.5, d * 0.85], [0.02, d * 1.5], [0, d * 1.5]], 72); },
  opaldisc(d, tone = 'green') { // flat bezel with a low synthetic-opal cabochon
    const r = d / 2, g = new THREE.Group();
    g.add(lathe([[0, 0], [r * 0.98, 0], [r * 1.05, 0.12], [r * 1.06, 0.65], [r * 0.98, 0.78], [r * 0.9, 0.7], [r * 0.9, 0.35], [0, 0.35]], 72));
    const o = new THREE.Mesh(cabochonGeo(r * 1.8, 0.28), opalMat(tone)); o.position.y = 0.38; g.add(o);
    return g;
  },
  pave(d, color = 'ab') { // glitter dermal top: crystals packed into a shallow cup
    const r = d / 2, g = new THREE.Group();
    g.add(lathe([[0, 0], [r * 0.98, 0], [r * 1.05, 0.12], [r * 1.06, 0.7], [r * 0.98, 0.82], [r * 0.9, 0.74], [r * 0.9, 0.4], [0, 0.4]], 72));
    const bed = new THREE.Mesh(cabochonGeo(r * 1.8, 0.18), resin(color)); bed.position.y = 0.4; g.add(bed);
    const rs = r * 0.26, spots = [[0, 0]];
    for (let ring = 1; ring <= 2; ring++) { const n = ring * 6; for (let i = 0; i < n; i++) { const a = (i / n) * PI * 2 + ring * 0.3; spots.push([Math.cos(a) * ring * rs * 1.55, Math.sin(a) * ring * rs * 1.55]); } }
    for (const [x, z] of spots) { const s = gemMesh(gemGeo(rs * 1.75, 'round'), color); const yy = 0.4 + 0.15 * r * (1 - (x * x + z * z) / (r * r)); s.position.set(x, yy + 0.05, z); g.add(s); }
    return g;
  },
};
const COLLARED = new Set(['bezel', 'prong', 'star', 'heart', 'opaldisc', 'pave']);
const BALLISH = new Set(['ball', 'gemball', 'glitter', 'dice']);

/* ---------------- tops and how they fasten ---------------- */
function makeTop(spec, g, faceLocal) {
  const top = new THREE.Group(); let lift = 0;
  if (spec.fasten === 'external' && COLLARED.has(spec.head)) { // threaded socket under flat tops hides the bar's thread
    const tl = g * 1.5; lift = tl + 0.05;
    top.add(lathe([[0, 0], [g * 0.82, 0], [g * 0.86, 0.12], [g * 0.86, lift - 0.05], [g * 1.0, lift], [0, lift]], 48));
    const h = disc(g * 0.5, MAT.hole); h.rotation.x = PI / 2; h.position.y = -0.005; top.add(h);
  }
  const head = HEADS[spec.head](spec.d, spec.color, spec.cut, spec, faceLocal);
  head.position.y = lift; top.add(head);
  if (spec.fasten === 'internal') { const t = thread(g * 0.3, g * 1.9, 0.25); t.position.y = -g * 1.9; top.add(t); }
  if (spec.fasten === 'threadless') { // 0.6mm pin with a ~15 degree bend: the bend is what grips inside the post
    const L = g * 2.8, c = new THREE.CatmullRomCurve3([V(0, 0.3, 0), V(0, -L * 0.35, 0), V(g * 0.12, -L * 0.72, 0), V(g * 0.32, -L, 0)]);
    top.add(M(new THREE.TubeGeometry(c, 40, 0.3, 12)));
    const tb = M(new THREE.SphereGeometry(0.3, 12, 8)); tb.position.set(g * 0.32, -L, 0); top.add(tb);
  }
  if (spec.fasten === 'external' && BALLISH.has(spec.head)) { const h = disc(g * 0.42, MAT.hole); h.rotation.x = PI / 2; h.position.y = -spec.d * 0.03; top.add(h); }
  return top;
}
function attachEnd(parent, pos, dir, spec, g, capR = 0) {
  dir = dir.clone().normalize();
  const q = new THREE.Quaternion().setFromUnitVectors(UP, dir);
  if (capR) { const k = orientedGroup(pos, dir); k.add(disc(capR)); parent.add(k); }
  if (spec.fasten === 'internal' || spec.fasten === 'threadless') { const k = orientedGroup(pos, dir); const h = disc(g * 0.3, MAT.hole); h.position.y = 0.004; k.add(h); parent.add(k); }
  let tl = 0;
  if (spec.fasten === 'external') { tl = g * 1.5; const t = thread(g / 2, tl, 0.25); t.position.copy(pos); t.quaternion.copy(q); parent.add(t); }
  const faceLocal = spec.face ? V(0, 0, 1).applyQuaternion(q.clone().invert()) : null;
  const top = makeTop(spec, g, faceLocal);
  top.position.copy(pos); top.quaternion.copy(q);
  if (spec.fasten && spec.fasten !== 'weld') {
    top.userData.ex = dir.clone().multiplyScalar(spec.d * 0.6 + g * 2.6);
    if (spec.fasten === 'internal') top.userData.motion = { type: 'screw', thread: g * 1.9, turns: 6 };
    else if (spec.fasten === 'external') top.userData.motion = { type: 'screw', thread: tl, turns: Math.min(6, tl / 0.25) };
    else top.userData.motion = { type: 'pull' };
  }
  if (spec.metal) tag(top, spec.metal);
  parent.add(top);
  return top;
}
function straightBar(len, g, a, b) {
  const grp = new THREE.Group();
  const body = M(new THREE.CylinderGeometry(g / 2, g / 2, len, 48, 1)); body.rotation.z = PI / 2; grp.add(body);
  grp.userData.ends = [attachEnd(grp, V(-len / 2, 0, 0), V(-1, 0, 0), a, g), attachEnd(grp, V(len / 2, 0, 0), V(1, 0, 0), b, g)];
  return grp;
}
function arcBar(R, a0, span, g, a, b) {
  const grp = new THREE.Group(), c = new Arc(R, a0, span);
  grp.add(M(new THREE.TubeGeometry(c, Math.ceil(span * 60), g / 2, 40, false)));
  grp.userData.ends = [attachEnd(grp, c.getPoint(0), c.getTangent(0).negate(), a, g, g / 2), attachEnd(grp, c.getPoint(1), c.getTangent(1), b, g, g / 2)];
  return { grp, curve: c };
}

/* ---------------- tension rings: the ring itself flexes ---------------- */
function flexRing(base, g, mode, amt, segs = 180, mat = MAT.metal) {
  const cC = new FlexCurve(base, mode, 0), cO = new FlexCurve(base, mode, amt);
  const geo = new THREE.TubeGeometry(cC, segs, g / 2, 36, false), go = new THREE.TubeGeometry(cO, segs, g / 2, 36, false);
  geo.morphAttributes.position = [go.attributes.position]; geo.morphAttributes.normal = [go.attributes.normal];
  const grp = new THREE.Group(), mesh = M(geo, mat); grp.add(mesh);
  const pose = (c, t) => { const d = c.getTangent(t); if (!t) d.negate(); return { p: c.getPoint(t), q: new THREE.Quaternion().setFromUnitVectors(UP, d) }; };
  const caps = [0, 1].map((t) => { const k = new THREE.Group(); k.add(disc(g / 2, mat)); grp.add(k); const A = pose(cC, t), B = pose(cO, t); k.position.copy(A.p); k.quaternion.copy(A.q); return { k, A, B }; });
  grp.userData.setFlex = (f) => { mesh.morphTargetInfluences[0] = f; for (const c of caps) { c.k.position.lerpVectors(c.A.p, c.B.p, f); c.k.quaternion.slerpQuaternions(c.A.q, c.B.q, f); } };
  return grp;
}
const smooth = (x) => x * x * (3 - 2 * x);
const clamp01 = (x) => Math.min(1, Math.max(0, x));
// ring flexes open, the closure comes out, ring springs back (reverse to put it in)
function tensionChoreo(ring, part) {
  return (t) => {
    ring.userData.setFlex(t < 0.25 ? smooth(t / 0.25) : t < 0.7 ? 1 : 1 - smooth((t - 0.7) / 0.3));
    animatePart(part, clamp01((t - 0.25) / 0.45));
  };
}

/* ---------------- clickers: real hinge with rivet and latch tongue ---------------- */
function clicker({ R, g, segC = -PI / 2, segSpan = 1.0, open = 1.75, mat = MAT.metal }) {
  const grp = new THREE.Group(), seam = 0.012;
  const fixed = arcTube(R, segC + segSpan / 2 + seam, PI * 2 - segSpan - seam * 2, g, mat); grp.add(fixed.grp);
  const ha = segC + segSpan / 2, la = segC - segSpan / 2;
  const H = V(Math.cos(ha) * R, Math.sin(ha) * R, 0), L = V(Math.cos(la) * R, Math.sin(la) * R, 0);
  const pivot = new THREE.Group(); pivot.position.copy(H);
  const seg = arcTube(R, la + seam, segSpan - seam, g, mat).grp; seg.position.copy(H).negate(); pivot.add(seg);
  const into = V(Math.sin(la), -Math.cos(la), 0); // tongue points from the segment's latch end into the ring
  const tg = orientedGroup(L.clone().addScaledVector(into, g * 0.32).sub(H), into); tg.add(M(new THREE.CylinderGeometry(g * 0.2, g * 0.22, g * 0.64, 16), mat)); pivot.add(tg);
  pivot.userData.hinge = { axis: V(0, 0, 1), angle: open };
  grp.add(pivot);
  const sock = orientedGroup(L.clone().addScaledVector(into, 0.012), into.clone().negate()); const sh = disc(g * 0.23, MAT.hole); sh.position.y = 0.012; sock.add(sh); grp.add(sock);
  for (const z of [1, -1]) { // flush hinge rivet visible on both faces
    const rv = M(new THREE.TorusGeometry(g * 0.2, g * 0.028, 8, 32), mat); rv.position.set(H.x, H.y, z * g * 0.5); grp.add(rv);
    const rd = M(new THREE.CircleGeometry(g * 0.19, 24), mat); rd.position.set(H.x, H.y, z * (g * 0.5 + 0.003)); if (z < 0) rd.rotation.y = PI; grp.add(rd);
  }
  grp.userData.R = R;
  return grp;
}
function frontStones(grp, R, g, from, to, n, d, color, cut = 'round', z = g * 0.4) {
  for (let i = 0; i < n; i++) {
    const a = from + ((i + 0.5) / n) * (to - from);
    const s = gemMesh(gemGeo(d, cut), color); s.position.set(Math.cos(a) * R, Math.sin(a) * R, z); s.rotation.x = PI / 2; s.rotation.y = a + PI / 2; grp.add(s);
    const cup = M(new THREE.TorusGeometry(d * 0.53, d * 0.08, 8, 32)); cup.position.copy(s.position); cup.position.z -= d * 0.02; grp.add(cup);
  }
}

/* ---------------- take-apart choreography (shared with the page) ---------------- */
const UPV = V(0, 1, 0), XV = V(1, 0, 0), tmpV = V();
const inOut = (x) => 0.5 - 0.5 * Math.cos(PI * x);
const outCubic = (x) => 1 - Math.pow(1 - x, 3);
const outBack = (x) => { const c = 1.2; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
export function animatePart(o, u) {
  const d = o.userData;
  if (!d.home) { d.home = o.position.clone(); d.homeQ = o.quaternion.clone(); }
  o.position.copy(d.home); o.quaternion.copy(d.homeQ);
  if (d.hinge) { o.rotateOnAxis(d.hinge.axis, d.hinge.angle * (u < 1 ? outBack(u) : 1)); return; }
  if (!d.ex) return;
  const exLen = d.ex.length(); tmpV.copy(d.ex).normalize();
  const m = d.motion || { type: 'pop' };
  let dist = 0;
  if (m.type === 'screw') { // anticlockwise, backing out at the thread pitch, then lift clear
    const a = clamp01(u / 0.72), turn = inOut(a);
    o.rotateOnAxis(UPV, turn * m.turns * PI * 2);
    dist = turn * m.thread + outCubic(clamp01((u - 0.72) / 0.28)) * Math.max(0, exLen - m.thread);
  } else if (m.type === 'pull') { // grip, small twist and wiggle against the bent pin, then straight out
    const a = clamp01(u / 0.4);
    o.rotateOnAxis(XV, Math.sin(a * PI * 5) * 0.08 * (1 - a));
    o.rotateOnAxis(UPV, Math.sin(a * PI * 3) * 0.3 * (1 - a));
    dist = inOut(a) * exLen * 0.1 + outCubic(clamp01((u - 0.4) / 0.6)) * exLen * 0.9;
  } else if (m.type === 'slide') { // O-rings rolled off the end
    dist = inOut(u) * exLen; o.rotateOnAxis(XV, inOut(u) * 0.25);
  } else { // pop out against spring tension
    const a = clamp01(u / 0.3);
    dist = inOut(a) * exLen * 0.08 + outCubic(clamp01((u - 0.3) / 0.7)) * exLen * 0.92;
  }
  o.position.addScaledVector(tmpV, dist);
}
export function partsOf(raw) {
  if (raw.userData.parts) return raw.userData.parts;
  const parts = []; raw.traverse((o) => { if (o.userData.ex || o.userData.hinge) parts.push(o); });
  return (raw.userData.parts = parts);
}
export function explodeTo(raw, t) {
  if (raw.userData.choreo) return raw.userData.choreo(t);
  const parts = partsOf(raw), n = parts.length;
  parts.forEach((o, i) => animatePart(o, clamp01((t * n - i) / 0.85)));
}
export function canTakeApart(raw) { return !!raw.userData.choreo || partsOf(raw).length > 0; }
export function takeApartSecs(raw) { return raw.userData.dur || 2.2 * Math.max(1, partsOf(raw).length); }

/* =====================================================================
   The range. One builder per Blue Banana product (variants included).
   ===================================================================== */
export const BUILDERS = {};
const B = BUILDERS;

// ---- Barbells ----
B['straight-purple'] = () => straightBar(16, 1.6, { head: 'ball', d: 4, fasten: 'external' }, { head: 'ball', d: 4, fasten: 'external' });
B['curved-aqua'] = () => { const span = 1.35; return arcBar(7, -PI / 2 - span / 2, span, 1.2, { head: 'gemball', d: 3.2, fasten: 'external', color: 'aqua', face: true }, { head: 'gemball', d: 3.2, fasten: 'external', color: 'aqua', face: true }).grp; };
B['circular-purple'] = () => { const gap = 1.75; return arcBar(4.8, -PI / 2 + gap / 2, PI * 2 - gap, 1.6, { head: 'ball', d: 4, fasten: 'external' }, { head: 'ball', d: 4, fasten: 'external' }).grp; };
B['industrial-chain'] = () => { // two short bars joined by a chain: each bar goes through one hole
  const grp = new THREE.Group(), g = 1.2, len = 11;
  for (const s of [-1, 1]) {
    const bar = straightBar(len, g, { head: 'ball', d: 3, fasten: s < 0 ? 'external' : 'weld' }, { head: 'ball', d: 3, fasten: s > 0 ? 'external' : 'weld' });
    // inner end gets a soldered jump ring instead of a ball
    const inner = bar.userData.ends[s < 0 ? 1 : 0]; bar.remove(inner);
    const loop = M(new THREE.TorusGeometry(0.75, 0.22, 12, 32)); loop.position.set(s < 0 ? len / 2 + 0.6 : -len / 2 - 0.6, 0, 0); loop.rotation.x = PI / 2; bar.add(loop);
    bar.position.set(s * 12.5, 1.2, 0); bar.rotation.z = s * 0.24; grp.add(bar);
  }
  const A = V(-12.5 + 6.2 * Math.cos(0.24), 1.2 - 6.2 * Math.sin(0.24), 0), Bp = V(-A.x, A.y, 0);
  const n = 9;
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n, p = A.clone().lerp(Bp, t); p.y -= Math.sin(t * PI) * 3.4;
    const l = M(new THREE.TorusGeometry(0.62, 0.16, 10, 28)); l.scale.set(1.45, 1, 1); l.position.copy(p);
    const nx = A.clone().lerp(Bp, t + 0.02); nx.y -= Math.sin((t + 0.02) * PI) * 3.4;
    l.rotation.z = Math.atan2(nx.y - p.y, nx.x - p.x); if (i % 2) l.rotation.x = PI / 2; grp.add(l);
  }
  return grp;
};
function navelDouble(color = 'rose') {
  const R = 9, span = 10 / 9;
  return arcBar(R, PI - span, span, 1.6, { head: 'gemball', d: 5, fasten: 'external', color, face: true, stone: 3 }, { head: 'gemball', d: 8, fasten: 'weld', color, face: true, stone: 5 }).grp;
}
B['navel-double'] = () => navelDouble('rose');
B['navel-stars'] = () => { // stars drop: fixed bezel stone, chain, three star charms
  const R = 9, span = 10 / 9;
  const { grp, curve } = arcBar(R, PI - span, span, 1.6, { head: 'gemball', d: 5, fasten: 'external', color: 'crystal', face: true, stone: 3 }, { head: 'gemball', d: 5.5, fasten: 'weld', color: 'crystal', face: true, stone: 3.6 });
  const end = curve.getPoint(1); let y = end.y - 6.0;
  const d = new THREE.Group();
  const bail = M(new THREE.TorusGeometry(0.6, 0.15, 10, 28)); bail.position.set(end.x, y + 0.5, 0); d.add(bail);
  const sizes = [3.2, 4, 4.8];
  for (let k = 0; k < 3; k++) {
    for (let i = 0; i < 3; i++) { const l = M(new THREE.TorusGeometry(0.45, 0.12, 10, 24)); l.scale.y = 1.4; l.position.set(end.x, y - i * 0.9, 0); if (i % 2) l.rotation.y = PI / 2; d.add(l); }
    y -= 2.7 + sizes[k] * 0.45;
    const st = puffed(starShape(sizes[k] / 2), 0.3, 0.22); st.rotation.x = PI / 2; st.position.set(end.x, y, -0.2); d.add(st);
    const s = gemMesh(gemGeo(sizes[k] * 0.32, 'round'), 'crystal'); s.rotation.x = PI / 2; s.position.set(end.x, y, 0.55); d.add(s);
    y -= sizes[k] * 0.55;
  }
  const P = V(end.x, end.y - 5.5, 0); // the bail: everything below it hangs and swings
  hangFrom(grp, P).add(d); d.position.set(-P.x, -P.y, 0);
  return grp;
};

/* A dangle that hangs from a pivot: it stays pointing at the floor whichever way the bar is tipped,
   and swings when the piece is turned (a damped spring chasing a lag angle). The viewer calls swing() each frame. */
const NEG_Y = V(0, -1, 0);
function hangFrom(root, pivotPos) {
  const pivot = new THREE.Group(); pivot.position.copy(pivotPos); root.add(pivot);
  const st = { a: 0, v: 0, b: 0, w: 0 }, qp = new THREE.Quaternion(), down = V(), q = new THREE.Quaternion(), sw = new THREE.Quaternion(), e = new THREE.Euler();
  root.userData.swing = (dt, omega, t) => {
    const lag = THREE.MathUtils.clamp(-omega * 0.32, -0.55, 0.55);
    st.v += ((lag - st.a) * 36 - st.v * 3.0) * dt; st.a += st.v * dt;
    st.w += ((Math.sin(t * 1.6) * 0.05 - st.b) * 28 - st.w * 2.6) * dt; st.b += st.w * dt;
    pivot.parent.getWorldQuaternion(qp).invert();
    down.copy(NEG_Y).applyQuaternion(qp);
    q.setFromUnitVectors(NEG_Y, down);
    pivot.quaternion.copy(q).multiply(sw.setFromEuler(e.set(st.b, 0, st.a)));
  };
  return pivot;
}


/* Pave cross: a Gothic cross whose four arms flare into pointed diamond ends, polished, with crystals set
   single file down the shaft and in pairs at each end. Faces +Z, top tip at y = 0. */
function paveCross(color = 'crystal') {
  const s = 1.35, t = 2.5, arms = [[V(1, 0, 0), 6.6], [V(0, 1, 0), 7.6], [V(-1, 0, 0), 6.6], [V(0, -1, 0), 14]];
  const sh = new THREE.Shape(), P = (d, n, a, b) => [d.x * a + n.x * b, d.y * a + n.y * b];
  arms.forEach(([d, L], i) => {
    const n = V(-d.y, d.x, 0);
    const c1 = P(d, n, s, -s); i ? sh.lineTo(...c1) : sh.moveTo(...c1);
    sh.lineTo(...P(d, n, L - 3.9, -s));
    sh.quadraticCurveTo(...P(d, n, L - 2.8, -s), ...P(d, n, L - 2.45, -t)); // shaft flares into the diamond end
    sh.lineTo(...P(d, n, L, 0));
    sh.lineTo(...P(d, n, L - 2.45, t));
    sh.quadraticCurveTo(...P(d, n, L - 2.8, s), ...P(d, n, L - 3.9, s));
  });
  sh.closePath();
  const depth = 0.6, bevel = 0.34, top = depth + bevel * 2;
  const grp = new THREE.Group(); grp.add(puffed(sh, depth, bevel));
  const spots = [[0, 0, 2.05]];
  for (const [d, L] of arms) {
    const n = V(-d.y, d.x, 0), a0 = 2.05, a1 = L - 4.0, k = Math.floor((a1 - a0) / 1.95) + 1;
    for (let i = 0; i < k; i++) { const a = k === 1 ? (a0 + a1) / 2 : a0 + (i * (a1 - a0)) / (k - 1); spots.push([...P(d, n, a, 0), 1.95]); }
    spots.push([...P(d, n, L - 2.5, -1.15), 1.6], [...P(d, n, L - 2.5, 1.15), 1.6], [...P(d, n, L - 1.12, 0), 1.45]);
  }
  for (const [x, y, dd] of spots) { // shape (x, y) sits at (x, top, -y) on the face
    const k = new THREE.Group(); k.position.set(x, top - dd * 0.06, -y);
    k.add(gemMesh(gemGeo(dd, 'round'), color));
    const lip = M(new THREE.TorusGeometry(dd * 0.53, dd * 0.07, 10, 32)); lip.rotation.x = PI / 2; lip.position.y = dd * 0.02; k.add(lip);
    grp.add(k);
  }
  grp.rotation.x = PI / 2; // stand it up facing the camera
  const out = new THREE.Group(); out.add(grp);
  grp.position.set(0, -7.6, -top / 2); // top tip at y = 0, thickness centred on z = 0
  return out;
}

/* Surgical steel externally threaded Cross Navel Bar (Crystal), 1.6 x 10mm: a jewelled top ball that unscrews,
   a big jewelled bottom ball welded on, and the pave cross on an eyelet and open jump ring. */
B['navel-cross'] = () => {
  const R = 9, span = 10 / 9, g = 1.6;
  const { grp, curve } = arcBar(R, PI - span, span, g,
    { head: 'gemball', d: 5, fasten: 'external', color: 'crystal', face: true, stone: 3.2 },
    { head: 'gemball', d: 8, fasten: 'weld', color: 'crystal', face: true, stone: 5.4 });
  const end = curve.getPoint(1), dir = curve.getTangent(1).normalize();
  const eye = M(new THREE.TorusGeometry(0.5, 0.17, 12, 28)); eye.rotation.y = PI / 2; // welded tab under the ball, side on
  eye.position.copy(end).addScaledVector(dir, 4 * 0.95 + 4 - 0.15 + 0.45); grp.add(eye);
  const pivot = hangFrom(grp, eye.position.clone());
  const jump = M(new THREE.TorusGeometry(0.95, 0.16, 12, 40, PI * 2 - 0.3)); jump.rotation.z = -PI / 2 + 0.15 + PI; // open jump ring, gap at the side
  jump.position.set(0, -0.85, 0); pivot.add(jump);
  const bail = M(new THREE.TorusGeometry(0.6, 0.17, 12, 28)); bail.rotation.y = PI / 2; bail.position.set(0, -2.1, 0); pivot.add(bail);
  const cross = paveCross('crystal'); cross.position.y = -2.67; pivot.add(cross);
  return grp;
};
B['nipple-cz'] = () => straightBar(14, 1.6, { head: 'prong', d: 5, fasten: 'threadless', color: 'crystal' }, { head: 'prong', d: 5, fasten: 'threadless', color: 'crystal' });
B['staple'] = () => {
  const grp = new THREE.Group(), g = 1.6, w = 12, h = 6, rr = 3;
  const path = new THREE.CurvePath();
  path.add(new THREE.LineCurve3(V(-w / 2, h, 0), V(-w / 2, rr, 0)));
  path.add(new THREE.QuadraticBezierCurve3(V(-w / 2, rr, 0), V(-w / 2, 0, 0), V(-w / 2 + rr, 0, 0)));
  path.add(new THREE.LineCurve3(V(-w / 2 + rr, 0, 0), V(w / 2 - rr, 0, 0)));
  path.add(new THREE.QuadraticBezierCurve3(V(w / 2 - rr, 0, 0), V(w / 2, 0, 0), V(w / 2, rr, 0)));
  path.add(new THREE.LineCurve3(V(w / 2, rr, 0), V(w / 2, h, 0)));
  grp.add(M(new THREE.TubeGeometry(path, 260, g / 2, 40)));
  attachEnd(grp, V(-w / 2, h, 0), V(0, 1, 0), { head: 'ball', d: 4, fasten: 'external' }, g, g / 2);
  attachEnd(grp, V(w / 2, h, 0), V(0, 1, 0), { head: 'ball', d: 4, fasten: 'external' }, g, g / 2);
  grp.userData.tilt = 0.5;
  return grp;
};
B['tragus-gem'] = () => straightBar(6, 1.2, { head: 'ball', d: 3, fasten: 'external' }, { head: 'prong', d: 4, fasten: 'external', color: 'crystal' });

// ---- Labrets and tops ----
B['labret-aqua'] = () => straightBar(8, 1.2, { head: 'disc', d: 4, fasten: 'weld' }, { head: 'bezel', d: 3, fasten: 'internal', color: 'aqua' });
B['threadless-claw'] = () => straightBar(8, 1.2, { head: 'disc', d: 4, fasten: 'weld' }, { head: 'prong', d: 4, fasten: 'threadless', color: 'crystal', claw: true });

// ---- Add-ons: every Blue Banana add-on screws onto the same thread ----
B['addons'] = () => {
  const grp = new THREE.Group(), g = 1.6, len = 14;
  const body = M(new THREE.CylinderGeometry(g / 2, g / 2, len, 48, 1)); body.rotation.z = PI / 2; grp.add(body);
  const fixed = makeTop({ head: 'ball', d: 5, fasten: 'external' }, g); fixed.position.set(-len / 2, 0, 0); fixed.quaternion.setFromUnitVectors(UP, V(-1, 0, 0));
  const ft = thread(g / 2, g * 1.5); ft.position.set(-len / 2, 0, 0); ft.quaternion.copy(fixed.quaternion); grp.add(ft, fixed);
  const t = thread(g / 2, g * 1.5); t.position.set(len / 2, 0, 0); t.quaternion.setFromUnitVectors(UP, V(1, 0, 0)); grp.add(t);
  const specs = [
    { head: 'glitter', d: 5, color: 'capri' },
    { head: 'gemball', d: 5, color: 'capri', metal: 'plasmagold', stone: 3 },
    { head: 'dice', d: 5 },
    { head: 'star', d: 6 },
    { head: 'heart', d: 6 },
  ];
  const tops = specs.map((s) => {
    const tp = makeTop({ ...s, fasten: 'external' }, g); tp.position.set(len / 2, 0, 0); tp.quaternion.setFromUnitVectors(UP, V(1, 0, 0));
    tp.userData.ex = V(1, 0, 0).multiplyScalar(s.d * 0.6 + g * 2.6); tp.userData.motion = { type: 'screw', thread: g * 1.5, turns: 6 };
    if (s.metal) tag(tp, s.metal);
    tp.visible = false; grp.add(tp); return tp;
  });
  grp.userData.addonNames = ['Jewelled Glitter Ball (Capri)', 'Plasma Gold Jewelled Ball (Capri)', 'UV Dice Add On (Blue)', 'Star Top (Silver)', 'Heart Top (Silver)'];
  let current = 0; tops[0].visible = true;
  grp.userData.parts = [tops[0]];
  grp.userData.loop = (time) => { // screw on, show, unscrew, next add-on
    const P = 4.2, k = Math.floor(time / P) % tops.length, ph = (time % P) / P;
    if (k !== current) { tops[current].visible = false; current = k; grp.userData.parts = [tops[k]]; }
    tops[k].visible = true;
    const u = ph < 0.28 ? 1 - ph / 0.28 : ph < 0.7 ? 0 : (ph - 0.7) / 0.3;
    animatePart(tops[k], u);
    grp.userData.currentAddon = grp.userData.addonNames[k];
  };
  grp.userData.choreo = (u) => { for (const tp of tops) if (tp.visible) animatePart(tp, u); };
  grp.userData.dur = 2.4;
  return grp;
};

// ---- Rings ----
B['bcr'] = () => { // captive bead: ring tension holds the bead in its two dimples
  const grp = new THREE.Group(), R = 5, g = 1.2, bd = 3;
  const gap = 2 * Math.asin((bd / 2) / R) * 0.84;
  const ring = flexRing(new Arc(R, -PI / 2 + gap / 2, PI * 2 - gap), g, 'spread', 0.13); grp.add(ring);
  const bead = new THREE.Group(); bead.position.set(0, -R, 0);
  bead.add(M(new THREE.SphereGeometry(bd / 2, 72, 48)));
  for (const s of [-1, 1]) { const k = orientedGroup(V(s * bd / 2 * 0.985, 0, 0), V(s, 0, 0)); k.add(disc(g * 0.38, MAT.hole)); bead.add(k); }
  bead.userData.ex = V(0, -3, 2.4); bead.userData.motion = { type: 'pop' };
  grp.add(bead);
  grp.userData.choreo = tensionChoreo(ring, bead); grp.userData.dur = 3.2;
  return grp;
};
B['segment'] = () => {
  const grp = new THREE.Group(), R = 5, g = 1.2, s = 0.62;
  const ring = flexRing(new Arc(R, -PI / 2 + s / 2, PI * 2 - s), g, 'spread', 0.12); grp.add(ring);
  const seg = arcTube(R, -PI / 2 - s / 2 + 0.006, s - 0.012, g).grp; seg.userData.ex = V(0, -3, 2.4); seg.userData.motion = { type: 'pop' };
  grp.add(seg);
  grp.userData.choreo = tensionChoreo(ring, seg); grp.userData.dur = 3.2;
  return grp;
};
function twistRing(base, g, amt = 0.5) {
  const grp = new THREE.Group(), ring = flexRing(base, g, 'twist', amt); grp.add(ring);
  grp.userData.choreo = (t) => ring.userData.setFlex(smooth(t)); grp.userData.dur = 2.4;
  return grp;
}
B['seamless'] = () => twistRing(new Arc(5, PI / 2 + 0.004, PI * 2 - 0.008), 1.2, 0.55);
B['nose-ring'] = () => twistRing(new Arc(4, PI / 2 + 0.004, PI * 2 - 0.008), 0.8, 0.6);
B['daith-heart'] = () => twistRing(new HeartCurve(0.32, 0.06), 1.2, 0.5);
B['clicker-black'] = () => clicker({ R: 4.5, g: 1.2 });
B['clicker-eternity'] = () => { const R = 4.5, g = 1.2, grp = clicker({ R, g, segC: PI / 2, segSpan: 1.1 }); frontStones(grp, R, g, -PI / 2 - 2.0, -PI / 2 + 2.0, 26, 0.95, 'crystal'); return grp; };
B['clicker-opal'] = () => {
  const R = 4.5, g = 1.4, grp = clicker({ R, g, segC: PI / 2, segSpan: 1.1 });
  const op = new THREE.Mesh(new THREE.TubeGeometry(new Arc(R, -PI / 2 - 2.1, 4.2), 160, g * 0.4, 24, false), opalMat('white')); op.scale.z = 0.5; op.position.z = g * 0.33; grp.add(op);
  return grp;
};
B['septum-crystal'] = () => { const R = 4, g = 1.2, grp = clicker({ R, g, segC: PI / 2, segSpan: 1.2 }); frontStones(grp, R, g, -PI / 2 - 1.25, -PI / 2 + 1.25, 9, 1.35, 'crystal'); return grp; };

// ---- Ear ----
function huggie() {
  const grp = new THREE.Group(), R = 4.6, gap = 1.15;
  const band = arcTube(R, PI / 2 + gap / 2, PI * 2 - gap, 1.7); band.grp.scale.z = 1.45; grp.add(band.grp);
  for (const e of band.ends) { const h = disc(0.2, MAT.hole); h.position.y = 0.006; e.add(h); }
  // thin hinged post through the lobe, swings up and clicks into the far side
  const ha = PI / 2 + gap / 2, H = V(Math.cos(ha) * R, Math.sin(ha) * R, 0);
  const pivot = new THREE.Group(); pivot.position.copy(H);
  const post = new THREE.Mesh(new THREE.TubeGeometry(new Arc(R, PI / 2 - gap / 2 - 0.08, gap + 0.08), 40, 0.4, 16, false), MAT.metal); post.position.copy(H).negate(); pivot.add(post);
  pivot.userData.hinge = { axis: V(0, 0, 1), angle: 1.6 }; grp.add(pivot);
  return grp;
}
B['huggies'] = () => { const g = new THREE.Group(), a = huggie(), b = huggie(); a.position.x = -6; b.position.x = 6; b.rotation.y = 0.35; a.rotation.y = -0.35; g.add(a, b); return g; };
function stud() {
  const grp = new THREE.Group(), g = 0.8, len = 10;
  const post = M(new THREE.CylinderGeometry(g / 2, g / 2, len, 24)); post.position.y = -len / 2; grp.add(post);
  const head = HEADS.prong(5, 'crystal', 'round', { n: 4 }); grp.add(head);
  const t = thread(g / 2, 3.2, 0.2); t.position.y = -len + 3.2; t.rotation.x = PI; grp.add(t);
  // screw-on back nut
  const back = new THREE.Group(); back.add(lathe([[0, 0], [1.4, 0], [1.6, 0.2], [1.6, 1.4], [1.3, 1.8], [0, 1.8]], 48)); back.position.y = -len + 2.6; back.rotation.x = PI;
  back.userData.ex = V(0, -4.5, 0); back.userData.motion = { type: 'screw', thread: 2.6, turns: 6 }; grp.add(back);
  grp.rotation.z = PI / 2; return grp;
}
B['studs'] = () => { const g = new THREE.Group(), a = stud(), b = stud(); a.position.set(-4, 0, -2); b.position.set(4, 0, 2); a.rotation.y = 0.3; b.rotation.y = -0.3; g.add(a, b); g.userData.tilt = 0.15; return g; };
B['saddle-hanger'] = () => { // loop saddle: the hook sits through a stretched lobe, the crescent cups underneath
  const grp = new THREE.Group();
  const hook = new THREE.CatmullRomCurve3([V(-3.2, 13.5, -1), V(-1.2, 15.2, 0.4), V(1.6, 14, 1.2), V(2.1, 11.2, 1.4), V(0.9, 8.2, 1.2), V(0.1, 5.2, 1)]);
  grp.add(M(taperTube(hook, 160, 32, (t) => 0.55 + t * t * 1.9)));
  const tip = M(new THREE.SphereGeometry(0.55, 24, 16)); tip.position.copy(hook.getPoint(0)); grp.add(tip);
  const bulb = M(new THREE.SphereGeometry(2.5, 48, 32)); bulb.scale.set(1.25, 1.05, 0.9); bulb.position.set(0.1, 3.6, 1); grp.add(bulb);
  for (const s of [-1, 1]) {
    const horn = new THREE.CatmullRomCurve3([V(0.1, 3.4, 1), V(s * 3.6, 2.1, 0.9), V(s * 6.2, 4.2, 0.7), V(s * 6.4, 7.6, 0.5)]);
    grp.add(M(taperTube(horn, 120, 32, (t) => 2.2 * (1 - t) + 0.28)));
    const ht = M(new THREE.SphereGeometry(0.3, 16, 12)); ht.position.copy(horn.getPoint(1)); grp.add(ht);
  }
  grp.position.y = -7;
  const w = new THREE.Group(); w.add(grp); w.userData.static = true; return w;
};
B['ear-cuff-hearts'] = () => {
  const grp = new THREE.Group();
  const band = new THREE.Mesh(new THREE.TubeGeometry(new Arc(4.2, PI * 0.85, PI * 1.3), 120, 0.9, 32, false), MAT.metal); band.scale.z = 1.9; band.rotation.y = PI / 2; band.position.z = -3.2; grp.add(band);
  const outline = heartShape(13), hole = heartShape(8.6);
  outline.holes.push(new THREE.Path(hole.getPoints(64).reverse()));
  const frame = puffed(outline, 0.7, 0.35); frame.rotation.x = PI / 2; frame.position.set(0, 0.5, 0.6); grp.add(frame);
  const n = 18;
  for (let i = 0; i < n; i++) {
    const t = (i / n) * PI * 2, k = (13 * 0.83) / 34;
    const x = 16 * Math.sin(t) ** 3 * k, y = (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * k;
    const s = gemMesh(gemGeo(1.25, 'round'), 'lightrose'); s.rotation.x = PI / 2; s.position.set(x, y + 0.5, 1.98); grp.add(s);
    const cup = M(new THREE.TorusGeometry(0.66, 0.1, 8, 24)); cup.position.set(x, y + 0.5, 2.0); grp.add(cup);
  }
  const w = new THREE.Group(); w.add(grp); w.userData.static = true; return w;
};

// ---- Nose ----
function noseScrew(stone = 'amethyst', d = 2.2, mat) {
  const grp = new THREE.Group(), g = 0.8;
  const c = new THREE.CatmullRomCurve3([V(0, 0, 0), V(0, -4, 0), V(0.05, -5.8, 0.05), V(0.6, -6.7, 0.2), V(1.7, -7.0, 0.35), V(2.7, -6.4, 0.5), V(2.9, -5.4, 0.6), V(2.3, -4.7, 0.65), V(1.5, -4.9, 0.7)]);
  grp.add(M(new THREE.TubeGeometry(c, 160, g / 2, 20), mat));
  const e = M(new THREE.SphereGeometry(g / 2, 20, 12), mat); e.position.copy(c.getPoint(1)); grp.add(e);
  if (stone) grp.add(setStone(d, stone));
  return grp;
}
B['nose-screw'] = () => { const g = noseScrew('amethyst', 2.4); g.userData.static = true; return g; };
B['nose-3shape'] = () => {
  const grp = new THREE.Group(), g = 0.8;
  const a = noseScrew('rose', 1.6); a.position.x = -6; grp.add(a);
  const L = new THREE.Group(); // L-bend
  const lc = new THREE.CatmullRomCurve3([V(0, 0, 0), V(0, -5.2, 0), V(0.25, -6.1, 0), V(1.2, -6.4, 0), V(2.6, -6.4, 0)]);
  L.add(M(new THREE.TubeGeometry(lc, 80, g / 2, 16))); const le = M(new THREE.SphereGeometry(g / 2, 16, 10)); le.position.copy(lc.getPoint(1)); L.add(le); L.add(setStone(1.6, 'rose')); grp.add(L);
  const bone = new THREE.Group(); // nose bone: small ball end pops through
  const bp = M(new THREE.CylinderGeometry(g / 2, g / 2, 6, 16)); bp.position.y = -3; bone.add(bp);
  const bb = M(new THREE.SphereGeometry(0.75, 24, 16)); bb.position.y = -6.2; bone.add(bb); bone.add(setStone(1.6, 'rose')); bone.position.x = 6; grp.add(bone);
  grp.userData.static = true; return grp;
};
B['nose-retainer'] = () => {
  const grp = noseScrew(null, 0, stoneMat('clearacrylic'));
  const top = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.5, 32), stoneMat('clearacrylic')); top.position.y = 0.25; grp.add(top);
  grp.userData.static = true; return grp;
};

// ---- Surface ----
function anchor() {
  const grp = new THREE.Group();
  const s = new THREE.Shape(); s.absarc(-2.3, 0, 1.3, PI / 2, PI * 1.5, false); s.absarc(2.3, 0, 1.3, -PI / 2, PI / 2, false); s.closePath();
  for (const x of [-2.3, 2.3]) { const h = new THREE.Path(); h.absarc(x, 0, 0.55, 0, PI * 2, true); s.holes.push(h); }
  const foot = M(new THREE.ExtrudeGeometry(s, { depth: 0.3, bevelEnabled: true, bevelThickness: 0.12, bevelSize: 0.12, bevelSegments: 4, curveSegments: 48 })); foot.rotation.x = -PI / 2; grp.add(foot);
  grp.add(lathe([[0, 0.25], [1.05, 0.25], [0.8, 0.5], [0.72, 0.9], [0.72, 2.6], [0, 2.6]], 48));
  const hole = disc(0.35, MAT.hole); hole.position.y = 2.605; grp.add(hole);
  const skin = new THREE.Mesh(new THREE.BoxGeometry(17, 0.05, 10), MAT.skin); skin.position.y = 1.9; grp.add(skin);
  return grp;
}
function dermalTop(grp, head) {
  const top = new THREE.Group(); top.add(head);
  const t = thread(0.5, 1.6, 0.25); t.position.y = -1.6; top.add(t);
  top.position.y = 2.6; top.userData.ex = V(0, 5.5, 0); top.userData.motion = { type: 'screw', thread: 1.6, turns: 6 };
  grp.add(top); grp.userData.tilt = 0.32; return grp;
}
B['dermal-opal'] = () => dermalTop(anchor(), HEADS.opaldisc(5, 'green'));
B['dermal-glitter'] = () => dermalTop(anchor(), HEADS.pave(5, 'ab'));
B['skin-diver'] = () => { // one piece: a pointed post pushed into a dermal punch, no anchor plate
  const grp = new THREE.Group();
  grp.add(lathe([[0, -4.2], [0.35, -3.9], [1.3, -2.7], [1.35, -2.45], [0.55, -2.2], [0.5, 0], [0, 0]], 48));
  grp.add(setStone(3, 'rose'));
  const skin = new THREE.Mesh(new THREE.BoxGeometry(12, 0.05, 8), MAT.skin); skin.position.y = -0.6; grp.add(skin);
  grp.userData.static = true; grp.userData.tilt = 0.3; return grp;
};

// ---- Stretched ----
const FLARE = (r, L) => [[r + 0.55, -L], [r + 0.75, -L + 0.3], [r + 0.55, -L + 0.95], [r, -L + 1.9], [r, L - 1.9], [r + 0.55, L - 0.95], [r + 0.75, L - 0.3], [r + 0.55, L]];
const faceCam = (grp) => { grp.rotation.x = PI / 2; const w = new THREE.Group(); w.add(grp); return w; };
function screwFit(r, L, t, frontFill) { // body with front flare + thread, back flare screws off
  const grp = new THREE.Group();
  const prof = frontFill ? [[0, L], [r + 0.55, L], [r + 0.75, L - 0.3], [r + 0.55, L - 0.95], [r, L - 1.9], [r, -L + 2.4], [r - 0.12, -L + 2.2], [r - 0.12, -L], [r - t, -L], [r - t, L - 1.2], [0, L - 1.2]]
    : [[r - t, L], [r + 0.55, L], [r + 0.75, L - 0.3], [r + 0.55, L - 0.95], [r, L - 1.9], [r, -L + 2.4], [r - 0.12, -L + 2.2], [r - 0.12, -L], [r - t, -L], [r - t, L]];
  grp.add(lathe(prof, 160));
  const th = new THREE.Group(), turns = 7; th.add(M(new THREE.TubeGeometry(new Helix(r - 0.12, 2.2, turns), turns * 48, 0.13, 8, false))); th.position.y = -L; grp.add(th);
  const cap = new THREE.Group(); cap.add(lathe([[r - 0.1, 0], [r + 0.75, 0], [r + 0.95, 0.35], [r + 0.75, 1.0], [r - 0.1, 1.0], [r - 0.1, 0]], 160));
  cap.position.y = -L - 0.1; cap.rotation.x = PI; cap.position.y += 1.0; cap.userData.ex = V(0, -6, 0); cap.userData.motion = { type: 'screw', thread: 2.2, turns: 5 };
  grp.add(cap);
  return grp;
}
B['tunnel-black'] = () => faceCam(screwFit(6, 5.5, 0.55, false));
B['plug-steelgem'] = () => {
  const grp = screwFit(5, 5.5, 0.6, true), r = 5;
  const s = gemMesh(gemGeo(r * 1.7, 'round'), 'crystal'); s.position.y = 5.5 - 1.1; grp.add(s);
  const lip = M(new THREE.TorusGeometry(r * 0.87, 0.18, 12, 96)); lip.rotation.x = PI / 2; lip.position.y = 5.45; grp.add(lip);
  return faceCam(grp);
};
function planarUV(mesh, k = 0.08) { const g = mesh.geometry, p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) * k + 0.5, p.getZ(i) * k * 0.5 + p.getY(i) * k * 0.25 + 0.5); uv.needsUpdate = true; return mesh; }
function singleFlare(mat, r = 5, L = 5.5, dome = true) { // single flare at the front, O-ring holds it at the back
  const grp = new THREE.Group();
  const front = dome ? [[r + 0.6, L - 0.4], [r * 0.85, L + 0.6], [r * 0.5, L + 1.05], [0, L + 1.2]] : [[r + 0.6, L], [0, L]];
  grp.add(planarUV(lathe([[0, -L], [r - 0.2, -L], [r, -L + 0.25], [r, L - 1.4], [r + 0.55, L - 0.8], [r + 0.75, L - 0.45], ...front], 128, mat)));
  const o = oring(r + 0.25, 0.55); o.position.y = -L + 1.4; o.userData.ex = V(0, -7, 0); o.userData.motion = { type: 'slide' };
  grp.add(o);
  return faceCam(grp);
}
B['plug-rosequartz'] = () => singleFlare(stoneMat('rosequartz'));
B['plug-tigerseye'] = () => singleFlare(stoneMat('tigerseye'));
B['plug-moonstone'] = () => singleFlare(stoneMat('moonstone'));
B['plug-acrylic'] = () => singleFlare(stoneMat('acrylicblack'), 5, 5.5, false);
B['plug-wood'] = () => { // double-flared saddle, hand-turned
  const r = 6, L = 5.5, g = new THREE.Group(), pts = [[0, -L]];
  for (let i = 0; i <= 30; i++) { const y = -L + (i / 30) * 2 * L, k = Math.abs(y) / L; pts.push([r - 0.45 + 1.15 * Math.pow(k, 3), y]); }
  pts.push([0, L]); g.add(planarUV(lathe(pts, 128, stoneMat('wood')), 0.05));
  const w = faceCam(g); w.userData.static = true; return w;
};
B['plug-silicone'] = () => {
  const r = 5, L = 5, g = new THREE.Group();
  g.add(lathe([[0, -L], ...FLARE(r, L), [0, L]], 128, stoneMat('siliconeblack')));
  const st = puffed(starShape(r * 0.8, 0.42), 0.2, 0.12, stoneMat('siliconepink')); st.position.y = L - 0.08; g.add(st);
  const w = faceCam(g); w.userData.static = true; return w;
};
B['flesh-tube'] = () => { // straight steel tube held by two O-rings
  const r = 6, L = 6.5, t = 0.5, g = new THREE.Group();
  g.add(lathe([[r - t, -L], [r - 0.1, -L], [r, -L + 0.12], [r, L - 0.12], [r - 0.1, L], [r - t, L], [r - t, -L]], 160));
  for (const s of [-1, 1]) { const o = oring(r + 0.3, 0.62); o.position.y = s * (L - 1.6); o.userData.ex = V(0, s * 7, 0); o.userData.motion = { type: 'slide' }; g.add(o); }
  return faceCam(g);
};
function taper(mat, rTip, rBack, len, straight, rings) {
  const grp = new THREE.Group(), pts = [[0, -len / 2 - 0.4], [rTip * 0.6, -len / 2 - 0.25], [rTip, -len / 2]];
  for (let i = 1; i <= 24; i++) { const y = -len / 2 + (i / 24) * len; pts.push([rTip + (i / 24) * (rBack - rTip), y]); }
  pts.push([rBack, len / 2 + straight], [rBack * 0.95, len / 2 + straight + 0.45], [rBack * 0.6, len / 2 + straight + 0.7], [0, len / 2 + straight + 0.72]);
  grp.add(lathe(pts, 128, mat));
  rings.forEach(([y, R], i) => { const o = oring(R, 0.55); o.position.y = y; o.userData.ex = V(0, i ? 9 : -14, 0); o.userData.motion = { type: 'slide' }; grp.add(o); });
  grp.rotation.z = -PI / 2 * 0.85; const w = new THREE.Group(); w.add(grp); return w;
}
B['taper-glitter'] = () => taper(stoneMat('glitterblue'), 0.9, 4, 18, 5, [[-3, 2.4], [11.5, 4.45]]);
B['taper-steel'] = () => taper(MAT.metal, 0.5, 1.8, 26, 3, [[15, 2.1]]);

/* hero: the stars drop navel catches the light best */
B['hero'] = B['navel-stars'];
