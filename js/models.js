import * as THREE from 'three';
import { MAT, gemMesh, opalMat } from './materials.js';

// All units are millimetres. Every builder returns a THREE.Group.
// Parts that come apart carry userData.ex (explode offset) or userData.hinge.

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0);
const PI = Math.PI;
const M = (geo, mat = MAT.metal) => new THREE.Mesh(geo, mat);
const v2 = (pts) => pts.map(([x, y]) => new THREE.Vector2(Math.max(x, 0.0005), y));
const lathe = (pts, seg = 96, mat) => M(new THREE.LatheGeometry(v2(pts), seg), mat);

class Helix extends THREE.Curve {
  constructor(r, len, turns) { super(); this.r = r; this.len = len; this.turns = turns; }
  getPoint(t, o = new THREE.Vector3()) { const a = t * this.turns * PI * 2; return o.set(Math.cos(a) * this.r, t * this.len, Math.sin(a) * this.r); }
}
class Arc extends THREE.Curve {
  constructor(R, a0, span) { super(); this.R = R; this.a0 = a0; this.span = span; }
  getPoint(t, o = new THREE.Vector3()) { const a = this.a0 + t * this.span; return o.set(Math.cos(a) * this.R, Math.sin(a) * this.R, 0); }
}

// ---------- small parts ----------
function thread(r, len, pitch = 0.3) {
  const g = new THREE.Group();
  const core = M(new THREE.CylinderGeometry(r * 0.8, r * 0.8, len, 32)); core.position.y = len / 2; g.add(core);
  const turns = len / pitch;
  g.add(M(new THREE.TubeGeometry(new Helix(r * 0.8, len, turns), Math.ceil(turns * 24), r * 0.22, 8, false)));
  const tipCap = M(new THREE.CircleGeometry(r * 0.8, 24)); tipCap.rotation.x = -PI / 2; tipCap.position.y = len; g.add(tipCap);
  return g;
}
function disc(r, mat = MAT.metal) { const m = M(new THREE.CircleGeometry(r, 40), mat); m.rotation.x = -PI / 2; return m; } // faces +Y
function orientedGroup(pos, dir) { const g = new THREE.Group(); g.position.copy(pos); g.quaternion.setFromUnitVectors(UP, dir.clone().normalize()); return g; }

// ---------- gem cuts ----------
// Build a faceted solid from stacked rings. Each ring: [radius, y, angular offset in steps]. Radius 0 = apex.
// Rings with a half-step offset create the triangular star/kite facets of a real brilliant.
function ringsGeo(rings, n, shape) {
  const pos = [];
  const pt = (r, y, off, i) => {
    const a = ((i + off) / n) * PI * 2;
    let x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (shape) [x, z] = shape(x, z, a);
    return [x, y, z];
  };
  for (let k = 0; k < rings.length - 1; k++) {
    const A = rings[k], B = rings[k + 1];
    for (let i = 0; i < n; i++) {
      const a0 = pt(...A, i), a1 = pt(...A, i + 1), b0 = pt(...B, i), b1 = pt(...B, i + 1);
      if (A[0] > 0) pos.push(...a0, ...b0, ...a1);   // skipped when A is an apex
      if (B[0] > 0) pos.push(...a1, ...b0, ...b1);   // skipped when B is an apex
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals(); // non-indexed, so every facet is flat
  return g;
}
const pinch = (k) => (x, z, a) => [x * k, z];
const CUTS = {
  round: { n: 16, rings: (r) => [[0, -0.86 * r, 0], [0.52 * r, -0.47 * r, 0.5], [0.86 * r, -0.16 * r, 0], [r, -0.03 * r, 0.5], [r, 0.03 * r, 0.5], [0.86 * r, 0.15 * r, 0], [0.56 * r, 0.3 * r, 0.5], [0, 0.3 * r, 0]] },
  oval: { n: 16, shape: pinch(1.35), rings: (r) => CUTS.round.rings(r) },
  marquise: { n: 16, shape: (x, z, a) => [x * 1.75, z * Math.pow(Math.abs(Math.sin(a)), 0.45)], rings: (r) => CUTS.round.rings(r) },
  pear: { n: 16, shape: (x, z, a) => [x * 1.4, Math.cos(a) > 0 ? z * (1 - 0.8 * Math.pow(Math.cos(a), 2)) : z], rings: (r) => CUTS.round.rings(r) },
  princess: { n: 4, off: 0.5, rings: (r) => [[0, -0.74 * r, 0.5], [0.4 * r, -0.55 * r, 0], [0.75 * r, -0.28 * r, 0.5], [r, -0.03 * r, 0.5], [r, 0.03 * r, 0.5], [0.72 * r, 0.22 * r, 0.5], [0, 0.22 * r, 0.5]] },
  trillion: { n: 3, off: 0.25, rings: (r) => [[0, -0.6 * r, 0.25], [0.6 * r, -0.3 * r, 0.75], [r, -0.03 * r, 0.25], [r, 0.03 * r, 0.25], [0.78 * r, 0.16 * r, 0.75], [0.58 * r, 0.24 * r, 0.25], [0, 0.24 * r, 0.25]] },
  emerald: { n: 4, off: 0.5, shape: pinch(1.6), rings: (r) => [[0, -0.5 * r, 0.5], [0.45 * r, -0.36 * r, 0.5], [0.78 * r, -0.17 * r, 0.5], [r, -0.03 * r, 0.5], [r, 0.03 * r, 0.5], [0.88 * r, 0.11 * r, 0.5], [0.74 * r, 0.18 * r, 0.5], [0, 0.18 * r, 0.5]] },
};
const STRETCH = { oval: 1.35, marquise: 1.75, pear: 1.4, emerald: 1.6 };
function gemGeo(d, cut = 'round') {
  const C = CUTS[cut] || CUTS.round, r = d / 2;
  const g = ringsGeo(C.rings(r), C.n, C.shape);
  const n = g.attributes.position.count, a = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) { a[i * 2] = r; a[i * 2 + 1] = STRETCH[cut] || 1; }
  g.setAttribute('gemS', new THREE.BufferAttribute(a, 2)); // lets the shader trace in unit-stone space
  return g;
}
function cabochonGeo(d) {
  const r = d / 2;
  return new THREE.LatheGeometry(v2([[0, -0.12 * r], [r * 0.98, -0.12 * r], [r, 0], [r * 0.95, 0.16 * r], [r * 0.82, 0.32 * r], [r * 0.6, 0.45 * r], [r * 0.32, 0.53 * r], [0, 0.55 * r]]), 64);
}
// bezel cup that follows the stone's outline
function bezelGeo(d, cut = 'round') {
  const C = CUTS[cut] || CUTS.round, r = d / 2;
  const prof = [[0, -0.95 * r], [0.55 * r, -0.95 * r], [1.1 * r, -0.12 * r], [1.15 * r, 0.14 * r], [1.07 * r, 0.24 * r], [0.97 * r, 0.17 * r], [0.9 * r, -0.2 * r], [0, -0.2 * r]];
  if (cut === 'round' || cut === 'cabochon') return new THREE.LatheGeometry(v2(prof), 64);
  const n = C.n <= 4 ? C.n : 64, off = C.off || 0;
  return ringsGeo(prof.map(([x, y]) => [x, y, off]), n, C.shape);
}

// ---------- heads (built with their base at y=0, pointing +Y) ----------
const HEADS = {
  ball(d) {
    const g = new THREE.Group(); const b = M(new THREE.SphereGeometry(d / 2, 72, 48)); b.position.y = d / 2 * 0.95; g.add(b); return g;
  },
  gemball(d, color = 'clear') { // ball with a stone set flush in its tip
    const g = HEADS.ball(d);
    const s = HEADS.gem(d * 0.46, color); s.position.y = d * 0.95 - d * 0.46 * 0.62; g.add(s);
    return g;
  },
  gem(d, color = 'clear', cut = 'round') { // bezel set
    const r = d / 2, g = new THREE.Group(), w = new THREE.Group();
    if (color === 'opal' || cut === 'cabochon') {
      g.add(M(bezelGeo(d, 'round')));
      const cab = M(cabochonGeo(d * 0.96), color === 'opal' ? opalMat() : undefined);
      if (color !== 'opal') cab.material = gemMesh(new THREE.BufferGeometry(), color).material;
      cab.position.y = r * 0.08; g.add(cab);
    } else {
      g.add(M(bezelGeo(d, cut)));
      const gem = gemMesh(gemGeo(d, cut), color); gem.position.y = r * 0.01; g.add(gem);
    }
    g.position.y = r * 0.95; w.add(g); return w;
  },
  prong(d, color = 'clear', cut = 'round', spec = {}) {
    const n = spec.n || (cut === 'princess' ? 4 : 4);
    const r = d / 2, g = new THREE.Group(), w = new THREE.Group();
    const corner = cut === 'princess' ? 0.98 : 1.04;
    g.add(gemMesh(gemGeo(d, cut), color));
    const ring = M(new THREE.TorusGeometry(r * 0.62, r * 0.07, 12, 48)); ring.rotation.x = PI / 2; ring.position.y = -r * 0.42; g.add(ring);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * PI * 2 + PI / n, c = Math.cos(a), s = Math.sin(a);
      const curve = new THREE.CatmullRomCurve3([V(c * r * 0.22, -r * 0.92, s * r * 0.22), V(c * r * 0.62, -r * 0.42, s * r * 0.62), V(c * r * corner, r * 0.02, s * r * corner), V(c * r * (corner - 0.13), r * 0.27, s * r * (corner - 0.13))]);
      g.add(M(new THREE.TubeGeometry(curve, 24, r * 0.075, 10)));
      const tip = M(new THREE.SphereGeometry(r * 0.09, 16, 12)); tip.position.set(c * r * (corner - 0.13), r * 0.27, s * r * (corner - 0.13)); g.add(tip);
    }
    const base = M(new THREE.SphereGeometry(r * 0.28, 24, 16)); base.position.y = -r * 0.92; g.add(base);
    g.position.y = r * 1.18; w.add(g); return w;
  },
  disc(d) {
    const r = d / 2;
    return lathe([[0, 0], [r - 0.25, 0], [r - 0.05, 0.08], [r, 0.3], [r - 0.05, 0.52], [r - 0.25, 0.6], [0, 0.6]], 72);
  },
  spike(d) {
    const r = d / 2;
    return lathe([[0, 0], [r * 0.9, 0], [r, r * 0.12], [r * 0.95, r * 0.3], [r * 0.5, d * 0.85], [0.02, d * 1.5], [0, d * 1.5]], 72);
  },
  flower(d, color = 'clear', cut, spec = {}) { // marquise petals around a centre stone
    const g = new THREE.Group(), pr = d * 0.55;
    g.add(lathe([[0, 0], [pr * 0.92, 0], [pr, 0.15], [pr * 0.95, 0.4], [0, 0.4]], 64));
    const centre = spec.center || 'opal';
    const c = HEADS.gem(d * 0.32, centre, centre === 'opal' ? 'cabochon' : 'round'); c.position.y = 0.28; g.add(c);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * PI * 2, p = HEADS.gem(d * 0.24, color, 'marquise');
      p.position.set(Math.cos(a) * d * 0.29, 0.22, Math.sin(a) * d * 0.29); p.rotation.y = -a; p.rotation.z = -0.08; g.add(p);
    }
    for (let i = 0; i < 6; i++) {
      const a = ((i + 0.5) / 6) * PI * 2, b = M(new THREE.SphereGeometry(d * 0.035, 12, 8));
      b.position.set(Math.cos(a) * d * 0.44, 0.42, Math.sin(a) * d * 0.44); g.add(b);
    }
    return g;
  },
};

// top = head + whatever pin it carries
function makeTop(spec, g) {
  const top = new THREE.Group();
  const head = HEADS[spec.head](spec.d, spec.color, spec.cut, spec);
  top.add(head);
  if (spec.fasten === 'internal') { const t = thread(g * 0.3, g * 1.9, 0.27); t.position.y = -g * 1.9; top.add(t); }
  if (spec.fasten === 'threadless') {
    const L = g * 2.8;
    const c = new THREE.CatmullRomCurve3([V(0, 0.3, 0), V(0, -L * 0.35, 0), V(g * 0.12, -L * 0.72, 0), V(g * 0.32, -L, 0)]);
    top.add(M(new THREE.TubeGeometry(c, 40, g * 0.16, 12)));
    const tipBall = M(new THREE.SphereGeometry(g * 0.16, 12, 8)); tipBall.position.set(g * 0.32, -L, 0); top.add(tipBall);
  }
  if (spec.fasten === 'external' && spec.head === 'ball') {
    const h = disc(g * 0.33, MAT.hole); h.rotation.x = PI / 2; h.position.y = -spec.d * 0.03; top.add(h);
  }
  return { top, head };
}

// mount a top onto a bar end at pos, pointing out along dir
function attachEnd(parent, pos, dir, spec, g, capR = 0) {
  dir = dir.clone().normalize();
  const q = new THREE.Quaternion().setFromUnitVectors(UP, dir);
  let p = pos.clone();
  if (capR) { const k = orientedGroup(pos, dir); k.add(disc(capR)); parent.add(k); }
  if (spec.fasten === 'internal' || spec.fasten === 'threadless') {
    const k = orientedGroup(pos, dir); const h = disc(g * 0.3, MAT.hole); h.position.y = 0.004; k.add(h); parent.add(k);
  }
  if (spec.fasten === 'external') {
    const tl = g * 1.5, t = thread(g / 2, tl, 0.3); t.position.copy(pos); t.quaternion.copy(q); parent.add(t);
    p = pos.clone().addScaledVector(dir, tl);
  }
  const { top, head } = makeTop(spec, g);
  top.position.copy(p); top.quaternion.copy(q);
  if (spec.face) { // decoration faces the viewer (+Z) whatever way the bar end points
    const qi = q.clone().invert();
    head.quaternion.copy(qi.clone().multiply(new THREE.Quaternion().setFromUnitVectors(UP, V(0, 0, 1))));
    const zLocal = V(0, 0, 1).applyQuaternion(qi);
    head.position.set(0, spec.d * 0.5, 0).addScaledVector(zLocal, -spec.d * 0.55);
  }
  if (spec.fasten !== 'weld') {
    top.userData.ex = dir.clone().multiplyScalar(spec.d * 0.6 + g * 2.6);
    // how a hand takes it off: internal pin is g*1.9 long, external thread g*1.5
    if (spec.fasten === 'internal') top.userData.motion = { type: 'screw', thread: g * 1.9, turns: 6 };
    else if (spec.fasten === 'external') top.userData.motion = { type: 'screw', thread: g * 1.5, turns: 5 };
    else if (spec.fasten === 'threadless') top.userData.motion = { type: 'pull' };
  }
  parent.add(top);
  return top;
}

function straightBar(len, g, a, b) {
  const grp = new THREE.Group();
  const body = M(new THREE.CylinderGeometry(g / 2, g / 2, len, 48, 1)); body.rotation.z = PI / 2; grp.add(body);
  attachEnd(grp, V(-len / 2, 0, 0), V(-1, 0, 0), a, g);
  attachEnd(grp, V(len / 2, 0, 0), V(1, 0, 0), b, g);
  return grp;
}

function arcBar(R, a0, span, g, a, b) {
  const grp = new THREE.Group(), c = new Arc(R, a0, span);
  grp.add(M(new THREE.TubeGeometry(c, Math.ceil(span * 60), g / 2, 36, false)));
  attachEnd(grp, c.getPoint(0), c.getTangent(0).negate(), a, g, g / 2);
  attachEnd(grp, c.getPoint(1), c.getTangent(1), b, g, g / 2);
  return { grp, curve: c };
}

function arcTube(R, a0, span, g, mat = MAT.metal) {
  const c = new Arc(R, a0, span), grp = new THREE.Group();
  grp.add(M(new THREE.TubeGeometry(c, Math.max(12, Math.ceil(span * 48)), g / 2, 32, false), mat));
  for (const t of [0, 1]) {
    const d = c.getTangent(t); if (!t) d.negate();
    const k = orientedGroup(c.getPoint(t), d); k.add(disc(g / 2, mat)); grp.add(k);
  }
  return { grp, curve: c };
}

// hinged ring. segCenter = angle where the opening segment sits
function clicker(R, g, segCenter, segSpan, openAngle = -1.9) {
  const grp = new THREE.Group();
  const a0 = segCenter + segSpan / 2;
  grp.add(arcTube(R, a0, PI * 2 - segSpan, g).grp);
  const ha = segCenter - segSpan / 2, H = V(Math.cos(ha) * R, Math.sin(ha) * R, 0);
  const pivot = new THREE.Group(); pivot.position.copy(H);
  const seg = arcTube(R, ha, segSpan, g * 0.92).grp; seg.position.copy(H).negate(); pivot.add(seg);
  pivot.userData.hinge = { axis: V(0, 0, 1), angle: openAngle };
  grp.add(pivot);
  const knuckle = M(new THREE.SphereGeometry(g * 0.56, 32, 24)); knuckle.scale.set(1, 1, 0.92); knuckle.position.copy(H); grp.add(knuckle);
  return grp;
}

// ---------- the catalogue ----------
export const BUILDERS = {};
const B = BUILDERS;

B['straight-barbell'] = () => straightBar(14, 1.6, { head: 'ball', d: 5, fasten: 'external' }, { head: 'ball', d: 5, fasten: 'external' });

B['curved-barbell'] = () => {
  const span = 1.35;
  return arcBar(7, -PI / 2 - span / 2, span, 1.2, { head: 'gemball', d: 3.4, fasten: 'internal', color: 'amethyst' }, { head: 'spike', d: 3.2, fasten: 'internal' }).grp;
};

B['circular-barbell'] = () => {
  const gap = 1.75;
  return arcBar(4.6, -PI / 2 + gap / 2, PI * 2 - gap, 1.2, { head: 'spike', d: 3, fasten: 'external' }, { head: 'spike', d: 3, fasten: 'external' }).grp;
};

B['labret'] = () => straightBar(8, 1.2, { head: 'disc', d: 4, fasten: 'weld' }, { head: 'gem', d: 3.6, fasten: 'internal', color: 'clear', cut: 'princess' });

B['tragus-bar'] = () => straightBar(6, 1.2, { head: 'disc', d: 3, fasten: 'weld' }, { head: 'flower', d: 4.4, fasten: 'internal', color: 'clear', center: 'opal' });

B['nose-stud'] = () => {
  const grp = new THREE.Group(), g = 0.8;
  const c = new THREE.CatmullRomCurve3([V(0, 0, 0), V(0, -4, 0), V(0.05, -5.8, 0.05), V(0.6, -6.7, 0.2), V(1.7, -7.0, 0.35), V(2.7, -6.4, 0.5), V(2.9, -5.4, 0.6), V(2.3, -4.7, 0.65), V(1.5, -4.9, 0.7)]);
  grp.add(M(new THREE.TubeGeometry(c, 160, g / 2, 20)));
  const end = M(new THREE.SphereGeometry(g / 2, 20, 12)); end.position.copy(c.getPoint(1)); grp.add(end);
  const head = HEADS.gem(2.6, 'opal', 'cabochon'); grp.add(head);
  return grp;
};

B['industrial'] = () => straightBar(38, 1.6, { head: 'spike', d: 5, fasten: 'external' }, { head: 'ball', d: 5, fasten: 'external' });

function navel(color = 'amethyst', dropC = 'aqua') {
  const R = 9, span = 10 / 9;
  const { grp, curve } = arcBar(R, PI - span, span, 1.6,
    { head: 'gemball', d: 5, fasten: 'internal', color },
    { head: 'prong', d: 8, fasten: 'internal', color, n: 6, face: true });
  const bottom = grp.children[grp.children.length - 1];
  const end = curve.getPoint(1);
  const dangle = new THREE.Group();
  let y = end.y - 9.4;
  const bail = M(new THREE.TorusGeometry(0.7, 0.16, 12, 32)); bail.position.set(end.x, y + 0.4, 0.4); dangle.add(bail);
  for (let i = 0; i < 5; i++) {
    const l = M(new THREE.TorusGeometry(0.55, 0.14, 12, 32)); l.scale.y = 1.35;
    l.position.set(end.x, y - i * 1.05, 0.4); if (i % 2) l.rotation.y = PI / 2; dangle.add(l);
  }
  y -= 5 * 1.05 + 0.6;
  const drop = HEADS.gem(5.2, dropC, 'pear');
  // table faces the viewer, point of the pear points up to the chain
  drop.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(0, 1, 0), V(0, 0, 1), V(1, 0, 0)));
  drop.position.set(end.x, y - 4.4, -1.2); dangle.add(drop);
  const loop = M(new THREE.TorusGeometry(0.6, 0.15, 12, 32)); loop.position.set(end.x, y + 0.2, 0.4); loop.rotation.y = PI / 2; dangle.add(loop);
  grp.add(dangle);
  grp.updateMatrixWorld(true);
  bottom.attach(dangle); // the dangle hangs off the bottom gem, so it comes off with it
  grp.userData.front = true;
  return grp;
}
B['navel'] = () => navel('amethyst', 'aqua');
B['hero'] = () => navel('clear', 'aurora');

B['nipple'] = () => straightBar(14, 1.6, { head: 'prong', d: 5, fasten: 'external', color: 'ruby', cut: 'princess', face: true }, { head: 'prong', d: 5, fasten: 'external', color: 'ruby', cut: 'princess', face: true });

B['bcr'] = () => {
  const grp = new THREE.Group(), R = 5, g = 1.2, bd = 3.2;
  const gap = 2 * Math.asin((bd / 2) / R) * 0.82;
  grp.add(arcTube(R, -PI / 2 + gap / 2, PI * 2 - gap, g).grp);
  const bead = new THREE.Group(); bead.position.set(0, -R, 0);
  bead.add(M(new THREE.SphereGeometry(bd / 2, 72, 48)));
  const st = HEADS.gem(bd * 0.5, 'sapphire'); st.rotation.x = PI / 2; st.position.z = bd / 2 * 0.62; bead.add(st);
  for (const s of [-1, 1]) { const k = orientedGroup(V(s * bd / 2 * 0.985, 0, 0), V(s, 0, 0)); k.add(disc(g * 0.36, MAT.hole)); bead.add(k); }
  bead.userData.ex = V(0, -4, 1); bead.userData.motion = { type: 'pop' };
  grp.add(bead);
  return grp;
};

B['segment'] = () => {
  const grp = new THREE.Group(), R = 5, g = 1.2, s = 0.62;
  grp.add(arcTube(R, -PI / 2 + s / 2, PI * 2 - s, g).grp);
  const seg = arcTube(R, -PI / 2 - s / 2, s, g).grp; seg.userData.ex = V(0, -4, 1.5); seg.userData.motion = { type: 'pop' }; grp.add(seg);
  return grp;
};

B['clicker'] = () => clicker(5, 1.6, -PI / 2, 1.15);

B['septum-clicker'] = () => {
  const R = 5, g = 1.2;
  const grp = clicker(R, g, PI / 2, 1.3, 1.9);
  const n = 7;
  for (let i = 0; i < n; i++) {
    const a = -PI / 2 + (i - (n - 1) / 2) * 0.27;
    const size = 2.2 - Math.abs(i - (n - 1) / 2) * 0.28;
    const h = i === 3 ? HEADS.gem(size * 0.95, 'ruby', 'marquise') : HEADS.gem(size, 'clear', i % 2 ? 'round' : 'trillion');
    h.rotation.x = PI / 2; if (i !== 3) h.rotation.y = a + PI / 2;
    h.position.set(Math.cos(a) * (R + size * 0.25), Math.sin(a) * (R + size * 0.25), 0.1); grp.add(h);
    const bead = M(new THREE.SphereGeometry(0.42, 20, 14));
    bead.position.set(Math.cos(a) * (R + size * 0.5 + 1.1), Math.sin(a) * (R + size * 0.5 + 1.1), 0); grp.add(bead);
  }
  const band = arcTube(R + 1.2, -PI / 2 - 0.95, 1.9, 0.5).grp; band.position.z = -0.5; grp.add(band);
  return grp;
};

B['seamless'] = () => {
  const grp = new THREE.Group(), R = 4.2, g = 1;
  grp.add(arcTube(R, PI / 2 + 0.008, PI * 2 - 0.016, g).grp);
  const flex = new THREE.Group(); grp.add(flex);
  return grp;
};

B['daith'] = () => {
  const R = 4.5, g = 1.2, grp = clicker(R, g, PI * 0.78, 1.0, 1.8);
  const sizes = [2.6, 2.2, 1.9, 1.6, 1.3, 1.1];
  sizes.forEach((s, i) => {
    const a = -PI * 0.15 - i * 0.34;
    const h = i % 2 ? HEADS.prong(s, 'aqua') : HEADS.gem(s, 'clear', 'marquise');
    h.rotation.x = PI / 2; if (!(i % 2)) h.rotation.y = a + PI / 2;
    h.position.set(Math.cos(a) * (R + 0.5), Math.sin(a) * (R + 0.5), -0.2); grp.add(h);
  });
  return grp;
};

B['threadless-top'] = () => straightBar(7, 1.2, { head: 'disc', d: 4, fasten: 'weld' }, { head: 'flower', d: 5.8, fasten: 'threadless', color: 'pink', center: 'clear' });

B['dermal'] = () => {
  const grp = new THREE.Group();
  const s = new THREE.Shape(); s.absarc(-2.3, 0, 1.3, PI / 2, PI * 1.5, false); s.absarc(2.3, 0, 1.3, -PI / 2, PI / 2, false); s.closePath();
  for (const x of [-2.3, 2.3]) { const h = new THREE.Path(); h.absarc(x, 0, 0.55, 0, PI * 2, true); s.holes.push(h); }
  const foot = M(new THREE.ExtrudeGeometry(s, { depth: 0.3, bevelEnabled: true, bevelThickness: 0.12, bevelSize: 0.12, bevelSegments: 4, curveSegments: 48 }));
  foot.rotation.x = -PI / 2; grp.add(foot);
  const post = M(new THREE.CylinderGeometry(0.75, 0.95, 2.4, 48)); post.position.y = 1.5; grp.add(post);
  const fillet = M(new THREE.TorusGeometry(0.95, 0.2, 12, 48)); fillet.rotation.x = PI / 2; fillet.position.y = 0.42; grp.add(fillet);
  attachEnd(grp, V(0, 2.7, 0), V(0, 1, 0), { head: 'prong', d: 5, fasten: 'internal', color: 'clear', n: 6 }, 1.6, 0.75);
  const skin = M(new THREE.BoxGeometry(17, 0.05, 10), MAT.skin); skin.position.y = 1.9; grp.add(skin);
  grp.userData.tilt = 0.3;
  return grp;
};

B['staple'] = () => {
  const grp = new THREE.Group(), g = 1.6, w = 12, h = 4, rr = 1.5;
  const path = new THREE.CurvePath();
  path.add(new THREE.LineCurve3(V(-w / 2, h, 0), V(-w / 2, rr, 0)));
  path.add(new THREE.QuadraticBezierCurve3(V(-w / 2, rr, 0), V(-w / 2, 0, 0), V(-w / 2 + rr, 0, 0)));
  path.add(new THREE.LineCurve3(V(-w / 2 + rr, 0, 0), V(w / 2 - rr, 0, 0)));
  path.add(new THREE.QuadraticBezierCurve3(V(w / 2 - rr, 0, 0), V(w / 2, 0, 0), V(w / 2, rr, 0)));
  path.add(new THREE.LineCurve3(V(w / 2, rr, 0), V(w / 2, h, 0)));
  grp.add(M(new THREE.TubeGeometry(path, 240, g / 2, 36)));
  attachEnd(grp, V(-w / 2, h, 0), V(0, 1, 0), { head: 'gem', d: 3.6, fasten: 'internal', color: 'emerald', cut: 'emerald' }, g, g / 2);
  attachEnd(grp, V(w / 2, h, 0), V(0, 1, 0), { head: 'gem', d: 3.6, fasten: 'internal', color: 'emerald', cut: 'emerald' }, g, g / 2);
  grp.userData.tilt = 0.55;
  return grp;
};

const FLARE = (r, L) => [[r + 0.55, -L], [r + 0.75, -L + 0.3], [r + 0.55, -L + 0.95], [r, -L + 1.9], [r, L - 1.9], [r + 0.55, L - 0.95], [r + 0.75, L - 0.3], [r + 0.55, L]];

B['plug'] = () => {
  const grp = new THREE.Group(), r = 5, L = 5.5;
  grp.add(lathe([[0, -L], ...FLARE(r, L), [r * 0.82, L], [r * 0.78, L - 0.35], [0, L - 0.35]], 160));
  const ring = M(new THREE.TorusGeometry(r * 0.8, 0.12, 12, 96)); ring.rotation.x = PI / 2; ring.position.y = L - 0.05; grp.add(ring);
  const gem = HEADS.gem(r * 1.3, 'opal', 'cabochon'); gem.position.y = L - 1.45; grp.add(gem);
  grp.rotation.x = PI / 2;
  const w = new THREE.Group(); w.add(grp); return w;
};

B['tunnel'] = () => {
  const grp = new THREE.Group(), r = 6, L = 5.5, t = 0.55;
  grp.add(lathe([[r - t, -L], ...FLARE(r, L), [r - t, L], [r - t, -L]], 160));
  grp.rotation.x = PI / 2;
  const w = new THREE.Group(); w.add(grp); return w;
};

B['flesh-tube'] = () => {
  const grp = new THREE.Group(), r = 6, L = 5.5, t = 0.5;
  grp.add(lathe([[r - t, -L], [r + 0.55, -L], [r + 0.75, -L + 0.3], [r + 0.55, -L + 0.95], [r, -L + 1.9], [r, L - 2.4], [r - 0.12, L - 2.2], [r - 0.12, L], [r - t, L], [r - t, -L]], 160));
  const th = new THREE.Group(), turns = 7;
  th.add(M(new THREE.TubeGeometry(new Helix(r - 0.12, 2.2, turns), turns * 48, 0.13, 8, false)));
  th.position.y = L - 2.3; grp.add(th);
  const cap = lathe([[r - 0.1, 0], [r + 0.75, 0], [r + 0.95, 0.35], [r + 0.75, 1.0], [r - 0.1, 1.0], [r - 0.1, 0]], 160);
  const capG = new THREE.Group(); capG.add(cap); capG.position.y = L - 1.6; capG.userData.ex = V(0, 6, 0); capG.userData.motion = { type: 'screw', thread: 2.2, turns: 4 }; grp.add(capG);
  grp.rotation.x = PI / 2;
  const w = new THREE.Group(); w.add(grp); return w;
};

B['taper'] = () => {
  const grp = new THREE.Group(), pts = [[0, -15], [0.55, -14.85], [0.85, -14.5]];
  for (let i = 0; i <= 24; i++) { const y = -14.2 + (i / 24) * 18.2; pts.push([0.9 + ((y + 14.2) / 18.2) * 3.1, y]); }
  pts.push([4, 9], [3.9, 9.45], [3.5, 9.75], [0, 9.8]);
  grp.add(lathe(pts, 128, MAT.acrylic));
  for (const [y, R] of [[-3, 2.85], [7.2, 4.35]]) {
    const o = M(new THREE.TorusGeometry(R, 0.55, 24, 96), MAT.rubber); o.rotation.x = PI / 2; o.position.y = y; grp.add(o);
  }
  grp.rotation.z = -PI / 2 * 0.85;
  const w = new THREE.Group(); w.add(grp); return w;
};

B['ear-cuff'] = () => {
  const grp = new THREE.Group(), R = 6, gap = 0.85, a0 = PI + gap / 2, span = PI * 2 - gap;
  for (const z of [-0.85, 0.85]) { const t = arcTube(R, a0, span, 0.8).grp; t.position.z = z; grp.add(t); }
  const n = Math.floor(span / 0.16);
  for (let i = 0; i <= n; i++) {
    const a = a0 + (i / n) * span;
    const b = M(new THREE.SphereGeometry(0.55, 24, 16)); b.position.set(Math.cos(a) * R, Math.sin(a) * R, 0); grp.add(b);
  }
  for (const a of [a0, a0 + span]) { const e = M(new THREE.SphereGeometry(1.15, 40, 28)); e.position.set(Math.cos(a) * R, Math.sin(a) * R, 0); grp.add(e); }
  return grp;
};

// ---------- threading explainers ----------
B['thread-internal'] = () => straightBar(12, 1.6, { head: 'ball', d: 5, fasten: 'internal' }, { head: 'ball', d: 5, fasten: 'internal' });
B['thread-external'] = () => straightBar(12, 1.6, { head: 'ball', d: 5, fasten: 'external' }, { head: 'ball', d: 5, fasten: 'external' });
B['thread-threadless'] = () => straightBar(8, 1.2, { head: 'disc', d: 4, fasten: 'weld' }, { head: 'prong', d: 4, fasten: 'threadless', color: 'clear', n: 6 });
