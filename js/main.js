import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { HorizontalBlurShader } from 'three/addons/shaders/HorizontalBlurShader.js';
import { VerticalBlurShader } from 'three/addons/shaders/VerticalBlurShader.js';
import { MAT, METALS, GEM_COLOURS, metalMat, setWear, setGemColour, loadEnvironment } from './materials.js';
import { BUILDERS, explodeTo, canTakeApart, takeApartSecs } from './models.js';
import { THREADING, ITEMS } from './data.js';

const $ = (s, el = document) => el.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const pad = (n) => String(n).padStart(2, '0');
const loaderText = $('#loaderText');

/* ======================= DOM ======================= */
function priceHTML(p) {
  const [now, was] = String(p).split(/\s+was:?\s+/i);
  return `<span class="price${was ? ' price--sale' : ''}">${esc(now)}</span>${was ? `<span class="price--was">${esc(was)}</span>` : ''}`;
}
function productHTML(v) {
  const pr = v.product, also = v.also;
  return `<p class="lbl">Modelled On</p>
    <a class="prod-name" href="${esc(pr.u)}" target="_blank" rel="noopener">${esc(pr.n.replace(/^Blue Banana /, ''))}</a>
    <p class="prod-price">${priceHTML(pr.p)}</p>
    ${also ? `<p class="prod-also">With <a href="${esc(also.u)}" target="_blank" rel="noopener">${esc(also.n.replace(/^Blue Banana /, ''))}</a> ${priceHTML(also.p)}</p>` : ''}
    <a class="prod-link" href="${esc(pr.u)}" target="_blank" rel="noopener">View On Blue Banana</a>`;
}

$('#threading').innerHTML = THREADING.map((t, i) => `
  <section class="piece" id="${t.id}" data-model="${t.model}" data-metal="${t.metal}" data-side="${i % 2 ? 'left' : 'right'}" data-name="${esc(t.name)}">
    <div class="ghost" aria-hidden="true">${esc(t.name.split(' ')[0])}</div>
    <div class="card">
      <div class="meta"><span>${esc(t.kicker)}</span><span class="dot"></span><span>How It Fastens</span></div>
      <h2 class="section-title">${esc(t.name)}</h2>
      <p class="desc">${esc(t.desc)}</p>
      <ul class="pros">${t.pros.map((p) => `<li>${esc(p)}</li>`).join('')}</ul>
      <div class="stat"><span class="num">${t.stat}</span><span class="lbl">${esc(t.statLabel)}<em>On bluebanana.com, December 2026</em></span></div>
      <button class="inspect" data-inspect="${t.id}">Inspect In 3D</button>
    </div>
  </section>`).join('');

$('#catalogue').innerHTML = ITEMS.map((it, i) => {
  const v = it.variants[0];
  return `
  <section class="piece" id="${it.id}" data-model="${v.model}" data-metal="${v.metal ?? ''}" data-side="${i % 2 ? 'left' : 'right'}" data-name="${esc(it.type)}" data-variant="0">
    <div class="ghost" aria-hidden="true">${esc(it.type.split(' ').slice(-1)[0])}</div>
    <div class="card">
      <div class="meta"><span>${pad(i + 1)} / ${pad(ITEMS.length)}</span><span class="dot"></span><span>${esc(it.group)}</span></div>
      <h2 class="section-title">${esc(it.type)}</h2>
      <p class="desc">${esc(it.desc)}</p>
      ${it.variants.length > 1 ? `<div class="variants" role="group" aria-label="${esc(it.type)} styles">${it.variants.map((x, k) => `<button class="var${k ? '' : ' on'}" data-var="${k}" aria-pressed="${!k}">${esc(x.label)}</button>`).join('')}</div>` : ''}
      <div class="how"><span class="lbl">How It Works</span><p>${esc(it.how)}</p></div>
      <div class="product">${productHTML(v)}</div>
      <dl class="spec"><div><dt>Gauge</dt><dd>${esc(it.gauge)}</dd></div><div><dt>Size</dt><dd>${esc(it.size)}</dd></div></dl>
      <div class="fits"><span class="lbl">Fits</span>${it.fits.map((f) => `<span class="chip">${esc(f)}</span>`).join('')}</div>
      <button class="inspect" data-inspect="${it.id}">Inspect In 3D</button>
    </div>
  </section>`;
}).join('');

const types = ITEMS.map((i) => i.type);
$('#marquee').innerHTML = `<div class="track">${[...types, ...types].map((n) => `<span>${esc(n)}</span><i></i>`).join('')}</div>`;

const LOC = {};
ITEMS.forEach((it) => it.fits.forEach((f) => (LOC[f] ||= []).push(it)));
$('#locGrid').innerHTML = Object.keys(LOC).sort().map((l) => `<button class="loc" data-loc="${esc(l)}">${esc(l)}<sup>${LOC[l].length}</sup></button>`).join('');
function pickLoc(l) {
  document.querySelectorAll('.loc').forEach((b) => b.classList.toggle('on', b.dataset.loc === l));
  $('#locOut').innerHTML = `<p class="locHead">${esc(l)}: ${LOC[l].length} Options</p>` + LOC[l].map((it) => `<a href="#${it.id}" class="locItem"><span>${esc(it.type)}</span><em>${esc(it.group)}</em></a>`).join('');
}
$('#locGrid').addEventListener('click', (e) => { const b = e.target.closest('.loc'); if (b) pickLoc(b.dataset.loc); });
pickLoc('Helix');

/* metal + stone pickers: only Blue Banana's own materials and crystal colours */
let metalKey = 'asSold', gemKey = '';
function metalSwatches(el) {
  el.innerHTML = `<button class="sw sw--sold" data-metal="asSold" title="As Sold" aria-label="As Sold">As Sold</button>` +
    Object.entries(METALS).map(([k, f]) => `<button class="sw" data-metal="${k}" title="${esc(f.label)}" aria-label="${esc(f.label)}" style="background:${f.swatch}"></button>`).join('');
}
function gemSwatches(el) {
  el.innerHTML = `<button class="gsw orig" data-gem="" title="As Sold" aria-label="Stones as sold"></button>` +
    Object.entries(GEM_COLOURS).map(([k, g]) => `<button class="gsw" data-gem="${k}" title="${esc(g.label)}" aria-label="${esc(g.label)}" style="background:${g.ab ? 'conic-gradient(#fff,#ffd6f0,#d6f3ff,#fff3c4,#fff)' : `radial-gradient(circle at 35% 30%,#fff 0,${g.hex} 40%,${g.hex} 62%,#000 140%)`}"></button>`).join('');
}
metalSwatches($('#dockMetals')); metalSwatches($('#insMetals'));
gemSwatches($('#dockGems')); gemSwatches($('#insGems'));
const updateLabel = () => {
  $('#dockLabel').textContent = `${metalKey === 'asSold' ? 'Metal As Sold' : METALS[metalKey].label} · ${gemKey ? GEM_COLOURS[gemKey].label : 'Stones As Sold'}`;
};
function applyMetalChoice(k) {
  metalKey = k;
  document.querySelectorAll('.sw').forEach((b) => b.classList.toggle('on', b.dataset.metal === k));
  for (const [key, p] of Object.entries(cache)) paintPiece(p);
  updateLabel();
}
function applyGem(k) {
  gemKey = k; setGemColour(k);
  document.querySelectorAll('.gsw').forEach((b) => b.classList.toggle('on', b.dataset.gem === k));
  updateLabel();
}
document.addEventListener('click', (e) => {
  const m = e.target.closest('.sw'); if (m) applyMetalChoice(m.dataset.metal);
  const g = e.target.closest('.gsw'); if (g) applyGem(g.dataset.gem);
  const v = e.target.closest('.var[data-var]'); if (v && v.closest('.piece')) pickVariant(v.closest('.piece'), +v.dataset.var);
});

/* ======================= THREE ======================= */
const canvas = $('#gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.toneMappingExposure = 1.0;

const scene = new THREE.Scene();
const BG = new THREE.Color(0xededed);
scene.background = BG;
const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 100);
const HOME = new THREE.Vector3(0, 1.35, 6.8), LOOK = new THREE.Vector3(0, -0.12, 0);
camera.position.copy(HOME); camera.lookAt(LOOK);

loaderText.textContent = 'Setting Up The Lightbox';
scene.environment = await loadEnvironment(renderer);

const controls = new OrbitControls(camera, canvas);
controls.enabled = false; controls.enableDamping = true; controls.enablePan = false;
controls.minDistance = 2.4; controls.maxDistance = 14; controls.autoRotateSpeed = 1.1;

const stage = new THREE.Group(); scene.add(stage);

/* soft contact shadow, like a product sitting on a lightbox floor */
const SH = { w: 5.5, h: 5.5, camH: 3.4, y: -1.48 };
const shadowGroup = new THREE.Group(); shadowGroup.position.y = SH.y; scene.add(shadowGroup);
const rtShadow = new THREE.WebGLRenderTarget(512, 512), rtBlur = new THREE.WebGLRenderTarget(512, 512);
rtShadow.texture.generateMipmaps = rtBlur.texture.generateMipmaps = false;
const planeGeo = new THREE.PlaneGeometry(SH.w, SH.h).rotateX(Math.PI / 2);
const shadowPlane = new THREE.Mesh(planeGeo, new THREE.MeshBasicMaterial({ map: rtShadow.texture, opacity: 0.42, transparent: true, depthWrite: false, toneMapped: false }));
shadowPlane.renderOrder = 1; shadowPlane.scale.y = -1; shadowGroup.add(shadowPlane);
const blurPlane = new THREE.Mesh(planeGeo); blurPlane.visible = false; shadowGroup.add(blurPlane);
const shadowCam = new THREE.OrthographicCamera(-SH.w / 2, SH.w / 2, SH.h / 2, -SH.h / 2, 0, SH.camH); shadowCam.rotation.x = Math.PI / 2; shadowGroup.add(shadowCam);
const depthMat = new THREE.MeshDepthMaterial(); depthMat.userData.darkness = { value: 1.15 };
depthMat.onBeforeCompile = (sh) => { sh.uniforms.darkness = depthMat.userData.darkness; sh.fragmentShader = `uniform float darkness;\n${sh.fragmentShader.replace('gl_FragColor = vec4( vec3( 1.0 - fragCoordZ ), opacity );', 'gl_FragColor = vec4( vec3( 0.0 ), ( 1.0 - fragCoordZ ) * darkness );')}`; };
depthMat.depthTest = depthMat.depthWrite = false;
const hBlur = new THREE.ShaderMaterial(HorizontalBlurShader), vBlur = new THREE.ShaderMaterial(VerticalBlurShader); hBlur.depthTest = vBlur.depthTest = false;
function blurShadow(amount) {
  blurPlane.visible = true;
  blurPlane.material = hBlur; hBlur.uniforms.tDiffuse.value = rtShadow.texture; hBlur.uniforms.h.value = amount / 256;
  renderer.setRenderTarget(rtBlur); renderer.render(blurPlane, shadowCam);
  blurPlane.material = vBlur; vBlur.uniforms.tDiffuse.value = rtBlur.texture; vBlur.uniforms.v.value = amount / 256;
  renderer.setRenderTarget(rtShadow); renderer.render(blurPlane, shadowCam);
  blurPlane.visible = false;
}
function renderShadow() {
  scene.background = null; shadowPlane.visible = false; scene.overrideMaterial = depthMat;
  const ca = renderer.getClearAlpha(); renderer.setClearAlpha(0);
  renderer.setRenderTarget(rtShadow); renderer.clear(); renderer.render(scene, shadowCam);
  scene.overrideMaterial = null; blurShadow(3.2); blurShadow(1.2);
  renderer.setRenderTarget(null); renderer.setClearAlpha(ca); scene.background = BG; shadowPlane.visible = true;
}

/* pieces */
const cache = {};
function paintPiece(p) {
  const asSold = metalKey === 'asSold', base = asSold ? (p.userData.soldMetal || 'steel') : metalKey;
  p.traverse((o) => {
    if (!o.isMesh) return;
    if (o.material === MAT.metal) o.userData.isMetal = true;
    if (o.userData.isMetal) o.material = metalMat(asSold && o.userData.metalKey ? o.userData.metalKey : base);
  });
}
function getPiece(model, soldMetal) {
  const k = model + '|' + (soldMetal || '');
  if (cache[k]) return cache[k];
  const raw = BUILDERS[model]();
  raw.updateMatrixWorld(true);
  const sph = new THREE.Box3().setFromObject(raw).getBoundingSphere(new THREE.Sphere());
  const inner = new THREE.Group(); inner.add(raw); raw.position.sub(sph.center);
  const outer = new THREE.Group(); outer.add(inner);
  Object.assign(outer.userData, { raw, norm: 1.3 / sph.radius, tilt: raw.userData.tilt || 0, soldMetal: soldMetal || 'steel', state: { t: 0, dir: 1 }, ex: 0, loopT: 0 });
  paintPiece(outer);
  return (cache[k] = outer);
}

let current = null, currentKey = null;
function show(model, metal) {
  const k = model ? model + '|' + (metal || '') : null;
  if (k === currentKey) return;
  if (current) current.userData.state.dir = -1;
  currentKey = k;
  if (!model || model === 'none') { current = null; return; }
  current = getPiece(model, metal);
  current.userData.state.dir = 1; current.userData.loopT = 0;
  if (!current.parent) stage.add(current);
}

function pickVariant(sec, k) {
  const it = ITEMS.find((x) => x.id === sec.id); if (!it) return;
  const v = it.variants[k];
  sec.dataset.variant = k; sec.dataset.model = v.model; sec.dataset.metal = v.metal ?? '';
  sec.querySelectorAll('.var').forEach((b, i) => { b.classList.toggle('on', i === k); b.setAttribute('aria-pressed', String(i === k)); });
  sec.querySelector('.product').innerHTML = productHTML(v);
  if (sec === active || inspecting) { show(v.model, v.metal); refreshInspector(); }
}

/* ======================= scroll + inspector ======================= */
const sections = [...document.querySelectorAll('[data-model]')];
let active = null, sectionProgress = 0, side = 'right', inspecting = false, explodeOn = false, inspectSec = null;
const mouse = new THREE.Vector2(), mouseS = new THREE.Vector2();
addEventListener('pointermove', (e) => mouse.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight * 2 - 1)));

function pickActive() {
  const mid = innerHeight * 0.5;
  let found = null;
  for (const s of sections) { const r = s.getBoundingClientRect(); if (r.top <= mid && r.bottom > mid) { found = s; sectionProgress = (mid - r.top) / r.height; break; } }
  if (found !== active) {
    active = found;
    show(found ? found.dataset.model : null, found?.dataset.metal);
    side = found?.dataset.side || 'right';
    $('#hudName').textContent = found?.dataset.name || '';
    $('#hud').classList.toggle('show', !!found?.dataset.name);
    document.querySelectorAll('.piece').forEach((s) => s.classList.toggle('active', s === found));
  }
  const doc = document.documentElement;
  $('#progress').style.transform = `scaleX(${scrollY / Math.max(1, doc.scrollHeight - innerHeight)})`;
}
function refreshInspector() {
  if (!inspecting || !current) return;
  const raw = current.userData.raw, can = canTakeApart(raw);
  $('#explode').hidden = !can;
  const it = ITEMS.find((x) => x.id === inspectSec?.id);
  const v = it ? it.variants[+inspectSec.dataset.variant || 0] : null;
  $('#insName').textContent = it ? it.type : inspectSec?.dataset.name || '';
  $('#insSub').textContent = v ? v.product.n.replace(/^Blue Banana /, '') : '';
  $('#insVariants').innerHTML = it && it.variants.length > 1 ? it.variants.map((x, k) => `<button class="var${k === (+inspectSec.dataset.variant || 0) ? ' on' : ''}" data-ivar="${k}">${esc(x.label)}</button>`).join('') : '';
}
$('#insVariants').addEventListener('click', (e) => { const b = e.target.closest('[data-ivar]'); if (b && inspectSec) { pickVariant(inspectSec, +b.dataset.ivar); explodeOn = false; syncExplodeBtn(); } });
function syncExplodeBtn() { $('#explode').textContent = explodeOn ? 'Put It Back Together' : 'Take It Apart'; $('#explode').setAttribute('aria-pressed', String(explodeOn)); }
function openInspector(id) {
  const sec = document.getElementById(id); if (!sec) return;
  if (sec !== active) sec.scrollIntoView({ behavior: 'instant', block: 'center' });
  inspectSec = sec; show(sec.dataset.model, sec.dataset.metal);
  inspecting = true; explodeOn = false; syncExplodeBtn();
  document.body.classList.add('inspecting');
  $('#inspector').setAttribute('aria-hidden', 'false');
  controls.enabled = true; controls.autoRotate = true; controls.target.copy(LOOK);
  camera.position.set(0, 1.25, 6.3);
  refreshInspector();
  $('#insClose').focus();
}
function closeInspector() {
  inspecting = false; inspectSec = null; document.body.classList.remove('inspecting');
  $('#inspector').setAttribute('aria-hidden', 'true');
  controls.enabled = false; camera.position.copy(HOME); camera.lookAt(LOOK);
  active = null; pickActive();
}
document.addEventListener('click', (e) => { const b = e.target.closest('[data-inspect]'); if (b) openInspector(b.dataset.inspect); });
$('#insClose').addEventListener('click', closeInspector);
addEventListener('keydown', (e) => { if (e.key === 'Escape' && inspecting) closeInspector(); });
$('#explode').addEventListener('click', () => { explodeOn = !explodeOn; syncExplodeBtn(); });
controls.addEventListener('start', () => { controls.autoRotate = false; });
$('#wear').addEventListener('input', (e) => setWear(+e.target.value));

/* ======================= loop ======================= */
let vw = 0, vh = 0;
function resize() { vw = innerWidth; vh = innerHeight; renderer.setSize(vw, vh, false); camera.aspect = vw / vh; camera.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();
const view = { x: 0, y: 0 };
const ease = (t) => 1 - Math.pow(1 - t, 3);
const back = (t) => { const c = 1.5; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
const clock = new THREE.Clock();
let first = true;

function frame() {
  const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
  if (!inspecting) pickActive();
  mouseS.lerp(mouse, 0.05);

  const wide = vw > 900;
  const tx = inspecting ? 0 : wide ? (side === 'right' ? -vw * 0.2 : vw * 0.2) : 0;
  const ty = inspecting ? 0 : wide ? 0 : vh * 0.17;
  view.x += (tx - view.x) * 0.06; view.y += (ty - view.y) * 0.06;
  camera.setViewOffset(vw, vh, view.x, view.y, vw, vh);

  for (const p of [...stage.children]) {
    const st = p.userData.state, raw = p.userData.raw;
    st.t = THREE.MathUtils.clamp(st.t + st.dir * dt * 1.6, 0, 1);
    if (st.t <= 0 && st.dir < 0) { stage.remove(p); continue; }
    const s = p.userData.norm * (st.dir > 0 ? Math.max(0.0001, back(st.t)) : ease(st.t));
    p.scale.setScalar(s / (1 + p.userData.ex * 0.35));
    const spinIn = (1 - ease(st.t)) * (st.dir > 0 ? 2.2 : -2.2);
    if (!inspecting || p !== current) {
      const prog = p === current ? sectionProgress : 0;
      p.rotation.y = t * 0.26 + prog * Math.PI * 1.2 + spinIn + mouseS.x * 0.3;
      p.rotation.x = 0.04 + p.userData.tilt + Math.sin(t * 0.5) * 0.1 - mouseS.y * 0.2;
      p.rotation.z = Math.sin(t * 0.33) * 0.04;
      p.position.y = Math.sin(t * 0.9) * 0.04;
    }
    // demo the mechanism on scroll; the inspector button drives it by hand
    const isCur = p === current;
    if (isCur && !inspecting && raw.userData.loop) { p.userData.loopT += dt; raw.userData.loop(p.userData.loopT); if (raw.userData.currentAddon) $('#hudName').textContent = `Add On: ${raw.userData.currentAddon}`; continue; }
    const dur = takeApartSecs(raw);
    let target = 0;
    if (inspecting && isCur) target = explodeOn ? 1 : 0;
    else if (isCur && canTakeApart(raw)) {
      p.userData.loopT += dt;
      const ph = p.userData.loopT % (dur * 2 + 4.2);
      target = ph < 1.4 ? 0 : ph < dur + 3.0 ? 1 : 0;
    }
    p.userData.ex += THREE.MathUtils.clamp(target - p.userData.ex, -dt / dur, dt / dur);
    explodeTo(raw, p.userData.ex);
  }
  if (inspecting) controls.update();
  renderShadow();
  renderer.render(scene, camera);
  if (first) { first = false; document.body.classList.add('ready'); }
  requestAnimationFrame(frame);
}

loaderText.textContent = 'Polishing';
getPiece('hero', 'steel');
applyMetalChoice('asSold'); applyGem('');
pickActive();
requestAnimationFrame(frame);

// warm the rest of the range in idle time so scrolling stays smooth
const queue = [...THREADING.map((x) => [x.model, x.metal]), ...ITEMS.flatMap((x) => x.variants.map((v) => [v.model, v.metal]))];
const idle = window.requestIdleCallback || ((f) => setTimeout(() => f({ timeRemaining: () => 8 }), 60));
function warm(dl) { while (queue.length && dl.timeRemaining() > 4) { const [m, mt] = queue.shift(); getPiece(m, mt); } if (queue.length) idle(warm); }
idle(warm);
