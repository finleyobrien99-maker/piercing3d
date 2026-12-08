import { METALS, GEM_COLOURS, setWear, setGemColour } from './materials.js';
import { THREADING, ITEMS, AREAS, PLACEMENTS, PHOTOS } from './data.js';
import { DRAWINGS } from './anatomy.js';

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const short = (n) => n.replace(/^Blue Banana /, '');
const byId = Object.fromEntries(ITEMS.map((i) => [i.id, i]));
const phone = matchMedia('(max-width: 899px)');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

const params = new URLSearchParams(location.search);
const state = {
  item: byId[params.get('piece')] ? params.get('piece') : 'hinged-segment-ring',
  variant: +params.get('style') || 0,
  metal: METALS[params.get('metal')] ? params.get('metal') : 'asSold',
  stone: GEM_COLOURS[params.get('stone')] ? params.get('stone') : '',
  area: 'ear', spot: null, apart: false, ctx: null,
};
if (!byId[state.item].variants[state.variant]) state.variant = 0;

function priceHTML(p) {
  const [now, was] = String(p).split(/\s+was:?\s+/i);
  return `<span class="price${was ? ' price--sale' : ''}">${esc(now)}</span>${was ? `<span class="price--was">${esc(was)}</span>` : ''}`;
}
const priceText = (p) => String(p).split(/\s+was:?\s+/i)[0];

/* ======================= the reading column ======================= */

// where's it going
$('#areaTabs').innerHTML = AREAS.map((a) => `<button class="tab" role="tab" id="tab-${a.id}" data-area="${a.id}" aria-selected="${a.id === state.area}">${esc(a.name)}</button>`).join('');
function renderSpots() {
  $('#spots').innerHTML = PLACEMENTS.filter((p) => p.area === state.area).map((p) => `<button class="spot${p.id === state.spot ? ' on' : ''}" data-spot="${p.id}" aria-pressed="${p.id === state.spot}">${esc(p.name)}</button>`).join('');
  $('#stageMap').innerHTML = `<div class="map">${DRAWINGS[state.area]}${PLACEMENTS.filter((p) => p.area === state.area).map((p) =>
    `<button class="hot${p.id === state.spot ? ' on' : ''}${p.x > 290 ? ' flip' : ''}" data-spot="${p.id}" style="left:${(p.x / 400) * 100}%;top:${(p.y / 560) * 100}%" aria-label="${esc(p.name)}"><span>${esc(p.name)}</span></button>`).join('')}</div>`;
  $$('.tab').forEach((t) => t.setAttribute('aria-selected', String(t.dataset.area === state.area)));
}
function pickSpot(id) {
  const p = PLACEMENTS.find((x) => x.id === id); if (!p) return;
  state.spot = id; state.area = p.area; renderSpots();
  $('#result').innerHTML = `<h3>${esc(p.name)}</h3>
    <p>Most people wear <b>${esc(p.gauge)}</b>, ${esc(p.length.charAt(0).toLowerCase() + p.length.slice(1))}.</p>
    <div class="result__list">${p.items.map((i) => `<button data-goto="${i}">${esc(byId[i].type)}<span>See It In 3D</span></button>`).join('')}</div>
    <small>Typical sizes for a healed piercing. New piercing? Check with your piercer before you change anything.</small>`;
  if (state.ctx?.type === 'map') setStageText(p.name, `${p.gauge} · ${p.length}`);
}
$('#areaTabs').addEventListener('click', (e) => { const t = e.target.closest('.tab'); if (!t) return; state.area = t.dataset.area; state.spot = null; $('#result').innerHTML = ''; renderSpots(); if (state.ctx?.type === 'map') setStageText("Where's It Going?", 'Tap a dot, or pick from the list'); });
document.addEventListener('click', (e) => {
  const s = e.target.closest('[data-spot]'); if (s) pickSpot(s.dataset.spot);
  const g = e.target.closest('[data-goto]'); if (g) { selectItem(g.dataset.goto, 0, { scroll: true }); }
});
renderSpots();

// how it stays in
const COUNTS = { 'thread-internal': 'internally threaded', 'thread-external': 'externally threaded', 'thread-threadless': 'threadless' };
const RUNIN = { 'thread-internal': 'Internally threaded.', 'thread-external': 'Externally threaded.', 'thread-threadless': 'Threadless.' };
$('#fastenList').innerHTML = THREADING.map((t) => {
  const ph = PHOTOS[t.id];
  return `<div class="fasten__step" id="${t.id}" data-stage="piece" data-model="${t.model}" data-metal="${t.metal}" data-name="${esc(t.name)}">
    <p data-reveal><b>${RUNIN[t.id]}</b> ${esc(t.desc)}</p>
    <div class="proof" data-reveal style="--d:80ms">
      ${ph ? `<div class="proof__img" style="--zoom:${ph.zoom}"><img src="${ph.src}" srcset="${ph.src} 480w, ${ph.src2} 840w" sizes="120px" width="120" height="120" alt="${esc(ph.n)}" loading="lazy"></div>` : `<span></span>`}
      <div><strong>${esc(t.stat)}</strong>${COUNTS[t.id]} pieces on bluebanana.com right now.${ph ? ` <a class="link" href="${esc(ph.u)}" target="_blank" rel="noopener">Shop This One</a>` : ''}</div>
    </div>
  </div>`;
}).join('');
// the threadless step has no product photo yet: let the number lead
$$('.fasten__step .proof').forEach((p) => { if (!p.querySelector('img')) p.style.gridTemplateColumns = '1fr'; });
$$('.proof > span').forEach((s) => s.remove());

// the range
const groups = ['Barbells', 'Studs & Tops', 'Rings', 'Ear', 'Surface', 'Stretched'].filter((g) => ITEMS.some((i) => i.group === g));
$('#rangeList').innerHTML = groups.map((g) => `<div class="group"><h3>${esc(g)}</h3>${ITEMS.filter((i) => i.group === g).map((it) =>
  `<div class="item" id="${it.id}"><button class="item__name" aria-expanded="false" aria-controls="d-${it.id}" data-item="${it.id}">${esc(it.type)}</button><div class="item__detail" id="d-${it.id}" hidden></div></div>`).join('')}</div>`).join('');

function detailHTML(it, k) {
  const v = it.variants[k], pr = v.product, ph = PHOTOS[it.id];
  return `<p>${esc(it.desc)}</p>
    ${it.variants.length > 1 ? `<div class="variants" role="group" aria-label="${esc(it.type)} styles">${it.variants.map((x, i) => `<button class="var${i === k ? ' on' : ''}" data-var="${i}" aria-pressed="${i === k}">${esc(x.label)}</button>`).join('')}</div>` : ''}
    <p class="how"><b>How it works.</b> ${esc(it.how)}</p>
    <div class="buy"><div><p>Modelled on</p><a class="name" href="${esc(pr.u)}" target="_blank" rel="noopener">${esc(short(pr.n))}</a>${priceHTML(pr.p)}${v.note ? `<p>${esc(v.note)}</p>` : ''}${v.also ? `<p>With <a class="link" href="${esc(v.also.u)}" target="_blank" rel="noopener">${esc(short(v.also.n))}</a> ${priceHTML(v.also.p)}</p>` : ''}</div>
      <a class="btn btn--yellow" href="${esc(pr.u)}" target="_blank" rel="noopener">Buy It</a></div>
    <dl class="spec"><dt>Gauge</dt><dd>${esc(it.gauge)}</dd><dt>Size</dt><dd>${esc(it.size)}</dd><dt>Fits</dt><dd>${esc(it.fits.join(', '))}</dd></dl>
    ${ph ? `<figure class="real"><img src="${ph.src}" srcset="${ph.src} 480w, ${ph.src2} 840w" sizes="160px" width="160" height="160" alt="${esc(ph.n)}" loading="lazy"><figcaption><b>The real thing</b>Blue Banana's own photo of the ${esc(ph.n)}. <a class="link" href="${esc(ph.u)}" target="_blank" rel="noopener">Shop It</a></figcaption></figure>` : ''}
    <p class="share"><button class="link" data-share>Copy A Link To This Build</button><span class="share__msg" role="status"></span></p>`;
}
function selectItem(id, k = 0, { scroll = false, keep = null } = {}) {
  const it = byId[id]; if (!it) return;
  const anchorTop = keep ? keep.getBoundingClientRect().top : null;
  state.item = id; state.variant = it.variants[k] ? k : 0; state.apart = false;
  $$('.item').forEach((el) => {
    const on = el.id === id, d = el.querySelector('.item__detail');
    el.classList.toggle('on', on);
    el.querySelector('.item__name').setAttribute('aria-expanded', String(on));
    if (on) d.innerHTML = detailHTML(it, state.variant);
    d.hidden = !on;
  });
  if (keep) window.scrollBy(0, keep.getBoundingClientRect().top - anchorTop); // stop the list jumping as rows open and close
  if (scroll) document.getElementById(id).scrollIntoView({ behavior: reduced.matches ? 'auto' : 'smooth', block: 'start' });
  syncURL();
  if (state.ctx?.type === 'range') applyContext(state.ctx, true);
}
$('#rangeList').addEventListener('click', (e) => {
  const n = e.target.closest('.item__name');
  if (n) { if (n.dataset.item !== state.item) selectItem(n.dataset.item, 0, { keep: n }); return; }
  const v = e.target.closest('.var[data-var]');
  if (v) selectItem(state.item, +v.dataset.var);
  const s = e.target.closest('[data-share]');
  if (s) {
    const msg = s.parentElement.querySelector('.share__msg');
    navigator.clipboard?.writeText(location.href).then(() => { msg.textContent = 'Link copied.'; }, () => { msg.textContent = location.href; });
  }
});
// on a desktop, pointing at a name shows it on the stage straight away; clicking keeps it
let hoverT = 0;
function preview(id) {
  if (state.ctx?.type !== 'range' || !viewer) return;
  if (!id || id === state.item) { applyContext(state.ctx, true); return; }
  const it = byId[id], v = it.variants[0];
  viewer.show(v.model, v.metal); viewer.setExplode('closed');
  setStageText(it.type, `${esc(v.label)} · ${esc(priceText(v.product.p))}`);
  soldMetal = v.metal || 'steel'; syncChip();
  $('#toolApart').hidden = !viewer.canTakeApart();
}
$('#rangeList').addEventListener('pointerover', (e) => {
  const n = e.target.closest('.item__name');
  if (!n || e.pointerType !== 'mouse') return;
  clearTimeout(hoverT); hoverT = setTimeout(() => preview(n.dataset.item), 120);
});
$('#rangeList').addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') { clearTimeout(hoverT); hoverT = setTimeout(() => preview(null), 180); } });
function syncURL() {
  const q = new URLSearchParams({ piece: state.item, style: state.variant });
  if (state.metal !== 'asSold') q.set('metal', state.metal);
  if (state.stone) q.set('stone', state.stone);
  history.replaceState(null, '', `?${q}${location.hash}`);
}

// sizes
const SIZE_GROUPS = [
  ['Lobe And Stretched', ['lobe', 'stretched']],
  ['Outer Ear', ['helix', 'forward-helix', 'industrial', 'flat']],
  ['Inner Ear', ['rook', 'daith', 'tragus', 'anti-tragus', 'conch', 'snug']],
  ['Nose', ['nostril', 'septum']],
  ['Mouth', ['medusa', 'monroe', 'labret', 'lip', 'tongue']],
  ['Eyebrow And Cheek', ['eyebrow', 'cheek']],
  ['Body', ['nipple', 'navel']],
  ['Surface', ['neck', 'collarbone', 'chest', 'hip']],
];
const P = Object.fromEntries(PLACEMENTS.map((p) => [p.id, p]));
$('#sizeList').innerHTML = SIZE_GROUPS.map(([name, ids], i) => `<details class="bar"${i ? '' : ' open'}><summary>${esc(name)}</summary><div class="rows">
  <div class="row row--head"><span>Piercing</span><span>Gauge</span><span>Size</span></div>
  ${ids.map((id) => { const p = P[id]; return `<div class="row"><b>${esc(p.name)}</b><span>${esc(p.gauge)}</span><span>${esc(p.length)}</span></div>`; }).join('')}
</div></details>`).join('');

/* ======================= stage controls ======================= */
const stageEl = $('#stage');
function setStageText(name, sub) { $('#nowName').textContent = name; $('#nowPrice').innerHTML = sub; }

$('#metalList').innerHTML = `<button class="opt opt--wide" data-metal="asSold"><i id="soldSwatch" style="background:#cfd0d3"></i>As Sold</button>` +
  Object.entries(METALS).map(([k, f]) => `<button class="opt" data-metal="${k}"><i style="background:${f.swatch}"></i>${esc(f.label.replace('Coloured Titanium ', 'Titanium '))}</button>`).join('');
const AB = '#e4eefb', SOLD_STONE = '#d9edf8';
const gemSwatch = (g) => (g.ab ? AB : g.hex);
$('#stoneList').innerHTML = `<button class="opt opt--gem opt--wide" data-stone=""><i style="background:${SOLD_STONE}"></i>As Sold</button>` +
  Object.entries(GEM_COLOURS).map(([k, g]) => `<button class="opt opt--gem" data-stone="${k}"><i style="background:${gemSwatch(g)}"></i>${esc(g.label)}</button>`).join('');

// with "As Sold" picked, the chip shows the metal the piece on stage is really made of
let soldMetal = 'steel';
function syncChip() {
  const sw = (METALS[soldMetal] || METALS.steel).swatch;
  $('#chipMetal').style.background = state.metal === 'asSold' ? sw : METALS[state.metal].swatch;
  const s = $('#soldSwatch'); if (s) s.style.background = sw;
}
function applyMetal(k) {
  state.metal = k; viewer?.setMetal(k);
  $$('[data-metal]', $('#metalList')).forEach((b) => b.classList.toggle('on', b.dataset.metal === k));
  syncChip();
  syncURL();
}
function applyStone(k) {
  state.stone = k; setGemColour(k); viewer?.refresh();
  $$('[data-stone]', $('#stoneList')).forEach((b) => b.classList.toggle('on', b.dataset.stone === k));
  const g = GEM_COLOURS[k];
  $('#chipStone').style.background = !k ? SOLD_STONE : gemSwatch(g);
  syncURL();
}
$('#metalList').addEventListener('click', (e) => { const b = e.target.closest('[data-metal]'); if (b) applyMetal(b.dataset.metal); });
$('#stoneList').addEventListener('click', (e) => { const b = e.target.closest('[data-stone]'); if (b) applyStone(b.dataset.stone); });
$('#wear').addEventListener('input', (e) => { setWear(+e.target.value); viewer?.refresh(); });

const pops = { toolMetal: $('#popMetal'), toolStone: $('#popStone') };
function closePops(except) { for (const [id, p] of Object.entries(pops)) if (id !== except) { p.hidden = true; $('#' + id).setAttribute('aria-expanded', 'false'); } }
for (const id of Object.keys(pops)) {
  $('#' + id).addEventListener('click', (e) => {
    e.stopPropagation();
    const open = pops[id].hidden; closePops(id);
    pops[id].hidden = !open; $('#' + id).setAttribute('aria-expanded', String(open));
    if (open) pops[id].querySelector('.on, button')?.focus();
  });
}
document.addEventListener('click', (e) => { if (!e.target.closest('.pop')) closePops(); });
addEventListener('keydown', (e) => { if (e.key === 'Escape') closePops(); });

function syncApart() {
  $('#toolApart').setAttribute('aria-pressed', String(state.apart));
  $('.tool__txt', $('#toolApart')).textContent = state.apart ? 'Put It Back' : 'Take Apart';
  $('#scrubRow').hidden = !state.apart;
}
$('#toolApart').addEventListener('click', () => {
  state.apart = !state.apart; syncApart();
  viewer?.setExplode(state.apart ? 'open' : defaultMode());
});
$('#scrub').addEventListener('input', (e) => { viewer?.setExplode('scrub'); viewer?.setScrub(+e.target.value); });
$('#toolZoom').addEventListener('click', () => {
  const z = viewer ? viewer.setZoom(viewer.zoom > 1.2 ? 1 : 2.2) : 1;
  $('#toolZoom').setAttribute('aria-pressed', String(z > 1.2));
  $('#toolZoom').setAttribute('aria-label', z > 1.2 ? 'Zoom out' : 'Zoom in');
});

/* ======================= which piece the stage shows ======================= */
const defaultMode = () => (state.ctx && state.ctx.type !== 'range' ? 'auto' : 'closed');
function applyContext(ctx, force = false) {
  if (!force && state.ctx && state.ctx.el === ctx.el) return;
  const typeChanged = state.ctx?.type !== ctx.type || state.ctx?.el !== ctx.el;
  state.ctx = ctx;
  if (typeChanged) state.apart = false;
  syncApart();
  const map = ctx.type === 'map';
  stageEl.classList.toggle('is-map', map);
  $('#stageMap').hidden = !map;
  $('.stage__tools').hidden = map;
  closePops();
  $('#stageTag').textContent = '';
  if (map) {
    viewer?.show(null);
    const p = PLACEMENTS.find((x) => x.id === state.spot);
    setStageText(p ? p.name : "Where's It Going?", p ? `${p.gauge} · ${p.length}` : 'Tap a dot, or pick from the list');
    return;
  }
  let model, metal, name, sub;
  if (ctx.type === 'range') {
    const it = byId[state.item], v = it.variants[state.variant];
    model = v.model; metal = v.metal; name = it.type; sub = `${esc(v.label)} · ${esc(priceText(v.product.p))}`;
  } else if (ctx.type === 'hero') {
    const it = byId[ctx.el.dataset.item], v = it.variants[+ctx.el.dataset.variant];
    model = ctx.el.dataset.stage; metal = ctx.el.dataset.metal; name = ctx.el.dataset.name; sub = `${esc(it.type)} · ${esc(priceText(v.product.p))}`;
  } else {
    model = ctx.el.dataset.model; metal = ctx.el.dataset.metal; name = ctx.el.dataset.name; sub = 'How it stays in';
  }
  setStageText(name, sub);
  soldMetal = metal || 'steel'; syncChip();
  if (!viewer) return;
  viewer.show(model, metal);
  viewer.setExplode(state.apart ? 'open' : defaultMode());
  $('#toolApart').hidden = !viewer.canTakeApart();
}

const probes = () => [$('#top'), $('#finder'), $('#fastenings'), ...$$('.fasten__step'), $('#range'), $('#sizes'), $('#get-pierced')];
function readContext() {
  const sb = stageEl.getBoundingClientRect();
  const y = phone.matches ? sb.bottom + (innerHeight - sb.bottom) * 0.3 : innerHeight * 0.45;
  let el = null;
  for (const p of probes()) if (p.getBoundingClientRect().top <= y) el = p;
  el ||= $('#top');
  if (el.id === 'fastenings') el = $('.fasten__step');
  const st = el.dataset.stage;
  const type = st === 'map' ? 'map' : st === 'piece' ? 'piece' : st === 'range' ? 'range' : 'hero';
  $$('.fasten__step').forEach((s) => s.classList.toggle('is-active', s === el));
  applyContext({ el, type });
}
let ticking = false;
addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(() => { ticking = false; readContext(); }); } }, { passive: true });
addEventListener('resize', readContext);

/* entrances: each part of a section rises in once, in order */
$$('.col section').forEach((sec) => [...sec.children].forEach((c, i) => { if (!c.hasAttribute('data-reveal') && !c.matches('#fastenList, .sr-only')) { c.setAttribute('data-reveal', ''); c.style.setProperty('--d', `${Math.min(i, 4) * 80}ms`); } }));
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver((en) => en.forEach((x) => { if (x.isIntersecting) { x.target.classList.add('in'); io.unobserve(x.target); } }), { rootMargin: '0px 0px -8% 0px' });
  $$('[data-reveal]').forEach((el) => io.observe(el));
} else $$('[data-reveal]').forEach((el) => el.classList.add('in'));

/* ======================= start the 3D ======================= */
let viewer = null;
selectItem(state.item, state.variant);
applyMetal(state.metal); applyStone(state.stone);
readContext();
try {
  const { createViewer } = await import('./viewer.js');
  viewer = await createViewer({
    canvas: $('#gl'), host: stageEl,
    safe: () => ({ top: phone.matches ? 30 : 48, bottom: $('#stageBar').offsetHeight }),
    onExplode: (v) => { if (state.apart) $('#scrub').value = v; },
    onAddon: (n) => { $('#stageTag').textContent = `Add On: ${n}`; },
  });
  if (params.has('debug')) window.__viewer = viewer;
  $('#loaderText').textContent = 'Polishing';
  viewer.setMetal(state.metal);
  applyContext(state.ctx, true);
  await viewer.compile();
  document.body.classList.add('ready');
  // build the rest of the range while the browser is idle, so picking one later is instant
  const queue = [...THREADING.map((x) => [x.model, x.metal]), ...ITEMS.flatMap((x) => x.variants.map((v) => [v.model, v.metal]))];
  const idle = window.requestIdleCallback || ((f) => setTimeout(() => f({ timeRemaining: () => 8 }), 60));
  const warm = (dl) => { while (queue.length && dl.timeRemaining() > 4) viewer.warm(...queue.shift()); if (queue.length) idle(warm); };
  idle(warm);
} catch (err) {
  console.error(err);
  $('#loaderText').textContent = "Your browser couldn't start the 3D view. Everything else on the page still works.";
  $('.stage__loading i').remove();
}
