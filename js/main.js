import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { MAT, FINISHES, setFinish, setWear, loadEnvironment } from './materials.js';
import { BUILDERS } from './models.js';
import { THREADING, ITEMS } from './data.js';

const $ = (s, el = document) => el.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const loaderText = $('#loaderText');

// ================= DOM =================
const pad = (n) => String(n).padStart(2, '0');

function chips(list) { return list.map((f) => `<span class="chip">${esc(f)}</span>`).join(''); }

$('#threading').innerHTML = THREADING.map((t, i) => `
  <section class="piece" id="${t.id}" data-model="${t.id}" data-side="${i % 2 ? 'left' : 'right'}" ${t.anim !== false ? 'data-anim="loop"' : ''} data-name="${esc(t.name)}">
    <div class="ghost" aria-hidden="true">${esc(t.name.split(' ')[0])}</div>
    <div class="card">
      <div class="meta"><span>${esc(t.kicker)}</span><span class="dot"></span><span>How it fastens</span></div>
      <h2>${esc(t.name)}</h2>
      <p class="desc">${esc(t.desc)}</p>
      <ul class="pros">${t.pros.map((p) => `<li>${esc(p)}</li>`).join('')}</ul>
      <div class="stat"><span class="num">${t.stat}</span><span class="lbl">${esc(t.statLabel)}<br><em>on bluebanana.com at time of build</em></span></div>
      <button class="inspect" data-inspect="${t.id}">Inspect in 3D <span aria-hidden="true">↗</span></button>
    </div>
  </section>`).join('');

$('#catalogue').innerHTML = ITEMS.map((it, i) => `
  <section class="piece" id="${it.id}" data-model="${it.id}" data-side="${i % 2 ? 'left' : 'right'}" ${it.anim ? 'data-anim="loop"' : ''} data-name="${esc(it.name)}">
    <div class="ghost" aria-hidden="true">${esc(it.name.split(' ').slice(-1)[0])}</div>
    <div class="card">
      <div class="meta"><span>${pad(i + 1)} / ${pad(ITEMS.length)}</span><span class="dot"></span><span>${esc(it.group)}</span></div>
      <h2>${esc(it.name)}</h2>
      ${it.aka ? `<p class="aka">aka ${esc(it.aka)}</p>` : ''}
      <p class="desc">${esc(it.desc)}</p>
      <dl class="spec">
        <div><dt>Gauge</dt><dd>${esc(it.gauge)}</dd></div>
        <div><dt>Size</dt><dd>${esc(it.size)}</dd></div>
        <div><dt>Fastening</dt><dd>${esc(it.fasten)}</dd></div>
      </dl>
      <div class="fits"><span class="lbl">Fits</span>${chips(it.fits)}</div>
      <button class="inspect" data-inspect="${it.id}">Inspect in 3D <span aria-hidden="true">↗</span></button>
    </div>
  </section>`).join('');

const names = ITEMS.map((i) => i.name);
$('#marquee').innerHTML = `<div class="track">${[...names, ...names].map((n) => `<span>${esc(n)}</span><i>✦</i>`).join('')}</div>`;

// location finder (inverted from ITEMS.fits)
const LOC = {};
ITEMS.forEach((it) => it.fits.forEach((f) => (LOC[f] ||= []).push(it)));
const locNames = Object.keys(LOC).sort();
$('#locGrid').innerHTML = locNames.map((l) => `<button class="loc" data-loc="${esc(l)}">${esc(l)}<sup>${LOC[l].length}</sup></button>`).join('');
function pickLoc(l) {
  document.querySelectorAll('.loc').forEach((b) => b.classList.toggle('on', b.dataset.loc === l));
  $('#locOut').innerHTML = `<p class="locHead">${esc(l)}: ${LOC[l].length} options</p>` +
    LOC[l].map((it) => `<a href="#${it.id}" class="locItem"><span>${esc(it.name)}</span><em>${esc(it.group)}</em></a>`).join('');
}
$('#locGrid').addEventListener('click', (e) => { const b = e.target.closest('.loc'); if (b) pickLoc(b.dataset.loc); });
pickLoc('Helix');

// finish swatches (global dock + inspector)
function swatches(el) {
  el.innerHTML = Object.entries(FINISHES).map(([k, f]) => `<button class="sw" data-finish="${k}" title="${esc(f.label)}" aria-label="${esc(f.label)}" style="background:${f.swatch}"></button>`).join('');
}
swatches($('#dockSwatches')); swatches($('#insFinish'));
let finishKey = 'titanium';
function applyFinish(k) {
  finishKey = k; setFinish(k);
  document.querySelectorAll('.sw').forEach((b) => b.classList.toggle('on', b.dataset.finish === k));
  $('#dockLabel').textContent = FINISHES[k].label;
}
document.addEventListener('click', (e) => { const b = e.target.closest('.sw'); if (b) applyFinish(b.dataset.finish); });
applyFinish('titanium');

// ================= THREE =================
const canvas = $('#gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
renderer.toneMapping = THREE.NeutralToneMapping; // product-photo style, no filmic crush
renderer.toneMappingExposure = 1.2;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x060607);
const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 100);
camera.position.set(0, 0, 7);

loaderText.textContent = 'Lighting the studio';
scene.environment = await loadEnvironment(renderer);
scene.environmentIntensity = 1.25;

const controls = new OrbitControls(camera, canvas);
controls.enabled = false; controls.enableDamping = true; controls.enablePan = false;
controls.minDistance = 2.6; controls.maxDistance = 14; controls.autoRotateSpeed = 1.2;

const stage = new THREE.Group(); scene.add(stage);
const cache = {};

function getPiece(k) {
  if (cache[k]) return cache[k];
  const raw = BUILDERS[k]();
  raw.updateMatrixWorld(true);
  const sph = new THREE.Box3().setFromObject(raw).getBoundingSphere(new THREE.Sphere());
  const inner = new THREE.Group(); inner.add(raw); raw.position.sub(sph.center);
  const outer = new THREE.Group(); outer.add(inner);
  outer.userData.norm = 1.3 / sph.radius;
  outer.userData.tilt = raw.userData.tilt || 0;
  outer.userData.front = !!raw.userData.front;
  const parts = [];
  raw.traverse((o) => { if (o.userData.ex || o.userData.hinge) { o.userData.home = o.position.clone(); o.userData.homeQ = o.quaternion.clone(); parts.push(o); } });
  outer.userData.parts = parts;
  outer.userData.state = { t: 0, dir: 1 };
  outer.userData.ex = 0;
  return (cache[k] = outer);
}

function applyExplode(piece, t) {
  for (const o of piece.userData.parts) {
    if (o.userData.ex) o.position.copy(o.userData.home).addScaledVector(o.userData.ex, t);
    if (o.userData.hinge) { o.quaternion.copy(o.userData.homeQ); o.rotateOnAxis(o.userData.hinge.axis, o.userData.hinge.angle * t); }
  }
}

let current = null, currentKey = null;
function show(k) {
  if (k === currentKey) return;
  if (current) current.userData.state.dir = -1;
  currentKey = k;
  if (!k || k === 'none') { current = null; return; }
  current = getPiece(k);
  current.userData.state.dir = 1;
  if (current.userData.state.t <= 0) current.userData.spinIn = Math.PI * 1.4;
  if (!current.parent) stage.add(current);
}

// ================= scroll / interaction =================
const sections = [...document.querySelectorAll('[data-model]')];
let active = null, sectionProgress = 0, side = 'right';
let inspecting = false, explodeOn = false;
const mouse = new THREE.Vector2(), mouseS = new THREE.Vector2();
addEventListener('pointermove', (e) => { mouse.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight * 2 - 1)); });

function pickActive() {
  const mid = innerHeight * 0.5;
  let found = null;
  for (const s of sections) { const r = s.getBoundingClientRect(); if (r.top <= mid && r.bottom > mid) { found = s; sectionProgress = (mid - r.top) / r.height; break; } }
  if (found !== active) {
    active = found;
    show(found ? found.dataset.model : null);
    side = found?.dataset.side || 'right';
    const nm = found?.dataset.name;
    $('#hudName').textContent = nm || '';
    $('#hud').classList.toggle('show', !!nm);
    document.querySelectorAll('.piece').forEach((s) => s.classList.toggle('active', s === found));
  }
  const doc = document.documentElement;
  $('#progress').style.transform = `scaleX(${scrollY / Math.max(1, doc.scrollHeight - innerHeight)})`;
}

const homeCam = new THREE.Vector3(0, 0, 7);
function openInspector(k) {
  const sec = document.getElementById(k); if (sec && sec !== active) sec.scrollIntoView({ behavior: 'instant', block: 'center' });
  show(sec?.dataset.model || k); inspecting = true; explodeOn = false;
  $('#explode').textContent = 'Take it apart'; $('#explode').setAttribute('aria-pressed', 'false');
  document.body.classList.add('inspecting');
  $('#insName').textContent = sec?.dataset.name || '';
  $('#inspector').setAttribute('aria-hidden', 'false');
  controls.enabled = true; controls.autoRotate = true; controls.target.set(0, 0, 0);
  camera.position.set(0, 0.8, 6.4);
  $('#insClose').focus();
}
function closeInspector() {
  inspecting = false; document.body.classList.remove('inspecting');
  $('#inspector').setAttribute('aria-hidden', 'true');
  controls.enabled = false; camera.position.copy(homeCam); camera.lookAt(0, 0, 0);
}
document.addEventListener('click', (e) => { const b = e.target.closest('[data-inspect]'); if (b) openInspector(b.dataset.inspect); });
$('#insClose').addEventListener('click', closeInspector);
addEventListener('keydown', (e) => { if (e.key === 'Escape' && inspecting) closeInspector(); });
$('#explode').addEventListener('click', () => {
  explodeOn = !explodeOn;
  $('#explode').textContent = explodeOn ? 'Put it back together' : 'Take it apart';
  $('#explode').setAttribute('aria-pressed', String(explodeOn));
});
controls.addEventListener('start', () => { controls.autoRotate = false; });
$('#wear').addEventListener('input', (e) => setWear(+e.target.value));

// ================= loop =================
let vw = 0, vh = 0;
function resize() {
  vw = innerWidth; vh = innerHeight;
  renderer.setSize(vw, vh, false);
  camera.aspect = vw / vh; camera.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();

const view = { x: 0, y: 0 };
const ease = (t) => 1 - Math.pow(1 - t, 3);
const back = (t) => { const c = 1.6; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
const clock = new THREE.Clock();
let first = true;

function frame() {
  const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
  if (!inspecting) pickActive();
  mouseS.lerp(mouse, 0.05);

  // where the piece sits on screen
  const wide = vw > 900;
  const tx = inspecting ? 0 : wide ? (side === 'right' ? -vw * 0.2 : vw * 0.2) : 0;
  const ty = inspecting ? 0 : wide ? 0 : vh * 0.17;
  view.x += (tx - view.x) * 0.06; view.y += (ty - view.y) * 0.06;
  camera.setViewOffset(vw, vh, view.x, view.y, vw, vh);

  for (const p of [...stage.children]) {
    const st = p.userData.state;
    st.t = THREE.MathUtils.clamp(st.t + st.dir * dt * 1.6, 0, 1);
    if (st.t <= 0 && st.dir < 0) { stage.remove(p); continue; }
    const s = p.userData.norm * (st.dir > 0 ? Math.max(0.0001, back(st.t)) : ease(st.t));
    p.scale.setScalar(s);
    const spinIn = (1 - ease(st.t)) * (st.dir > 0 ? 2.4 : -2.4);
    if (!inspecting || p !== current) {
      const prog = p === current ? sectionProgress : 0;
      p.rotation.y = (p.userData.front ? Math.sin(t * 0.45) * 0.75 + prog * 1.2 : t * 0.28 + prog * Math.PI * 1.3) + spinIn + mouseS.x * 0.35;
      p.rotation.x = 0.22 + p.userData.tilt + Math.sin(t * 0.5) * 0.12 - mouseS.y * 0.25;
      p.rotation.z = Math.sin(t * 0.33) * 0.05;
      p.position.y = Math.sin(t * 0.9) * 0.05;
    }
    // explode
    const animated = active?.dataset.anim === 'loop' && p === current;
    let target = 0;
    if (inspecting && p === current) target = explodeOn ? 1 : 0;
    else if (animated) { const ph = (t * 0.32) % 1; target = THREE.MathUtils.smoothstep(Math.sin(ph * Math.PI * 2) * 0.5 + 0.5, 0.25, 0.85); }
    p.userData.ex += (target - p.userData.ex) * (inspecting ? 0.08 : 0.15);
    applyExplode(p, p.userData.ex);
  }


  if (inspecting) controls.update();
  renderer.render(scene, camera);
  if (first) { first = false; document.body.classList.add('ready'); }
  requestAnimationFrame(frame);
}

loaderText.textContent = 'Polishing';
// pre-build the first few so the start is smooth, rest builds lazily
['hero', 'thread-internal', 'thread-external'].forEach(getPiece);
pickActive();
requestAnimationFrame(frame);

// build the remaining pieces in idle time
const queue = [...THREADING.map((x) => x.id), ...ITEMS.map((x) => x.id)];
const idle = window.requestIdleCallback || ((f) => setTimeout(() => f({ timeRemaining: () => 8 }), 60));
function warm(dl) { while (queue.length && dl.timeRemaining() > 4) getPiece(queue.shift()); if (queue.length) idle(warm); }
idle(warm);
