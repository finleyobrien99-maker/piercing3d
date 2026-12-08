import * as THREE from 'three';
import { MAT, metalMat, loadEnvironment } from './materials.js';
import { BUILDERS, explodeTo, canTakeApart, takeApartSecs } from './models.js';

/* The 3D stage: one canvas inside the sticky stage panel, a jewellery lightbox, a soft drop shadow,
   drag to turn, pinch or button to zoom, and the take-apart timeline. It only renders while the stage
   is on screen and something is moving, and lowers its resolution if the device can't keep up. */

const ease = (t) => 1 - Math.pow(1 - t, 3);
const back = (t) => { const c = 1.5; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
const FSV = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';

export async function createViewer({ canvas, host, safe = () => ({ top: 0, bottom: 0 }), onExplode, onAddon }) {
  const coarse = matchMedia('(pointer: coarse)').matches;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.autoClear = false;
  const BG = new THREE.Color(0xededed);
  renderer.setClearColor(BG, 1);
  const dprCap = coarse ? 1.5 : 2;
  let dpr = Math.min(window.devicePixelRatio || 1, dprCap);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 100);
  const VIEW = new THREE.Vector3(0, 0.2, 1).normalize();
  scene.environment = await loadEnvironment(renderer);
  const stage = new THREE.Group();
  scene.add(stage);

  /* ---------- drop shadow: the silhouette, blurred, laid on the backdrop below and to the right ---------- */
  const rtOpt = { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
  const sA = new THREE.WebGLRenderTarget(4, 4, { ...rtOpt, depthBuffer: true });
  const sB = new THREE.WebGLRenderTarget(4, 4, { ...rtOpt, depthBuffer: false });
  const maskMat = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
  const blurMat = new THREE.ShaderMaterial({
    uniforms: { t: { value: null }, d: { value: new THREE.Vector2() }, s: { value: 3.2 } },
    vertexShader: FSV, depthTest: false, depthWrite: false,
    fragmentShader: 'varying vec2 vUv; uniform sampler2D t; uniform vec2 d; uniform float s; void main(){ float a = 0.0, W = 0.0; for (int i = -9; i <= 9; i++) { float f = float(i); float w = exp(-f * f / (2.0 * s * s)); a += texture2D(t, vUv + d * f).r * w; W += w; } gl_FragColor = vec4(vec3(a / W), 1.0); }',
  });
  const compMat = new THREE.ShaderMaterial({
    uniforms: { t: { value: sA.texture }, k: { value: 0.3 }, o: { value: new THREE.Vector2() } },
    vertexShader: FSV, transparent: true, depthTest: false, depthWrite: false, toneMapped: false,
    fragmentShader: 'varying vec2 vUv; uniform sampler2D t; uniform float k; uniform vec2 o; void main(){ gl_FragColor = vec4(0.0, 0.0, 0.0, texture2D(t, vUv + o).r * k); }',
  });
  const fsScene = new THREE.Scene(), fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const fsQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), blurMat);
  fsQuad.frustumCulled = false; fsScene.add(fsQuad);
  const unmasked = []; // see-through skin planes stay out of the shadow
  function shadowPass() {
    const env = scene.environment;
    scene.environment = null; scene.overrideMaterial = maskMat;
    for (const m of unmasked) m.visible = false;
    renderer.setRenderTarget(sA); renderer.setClearColor(0x000000, 1); renderer.clear();
    renderer.render(scene, camera);
    for (const m of unmasked) m.visible = true;
    scene.overrideMaterial = null; scene.environment = env;
    fsQuad.material = blurMat;
    blurMat.uniforms.t.value = sA.texture; blurMat.uniforms.d.value.set(1 / sA.width, 0);
    renderer.setRenderTarget(sB); renderer.render(fsScene, fsCam);
    blurMat.uniforms.t.value = sB.texture; blurMat.uniforms.d.value.set(0, 1 / sA.height);
    renderer.setRenderTarget(sA); renderer.render(fsScene, fsCam);
    renderer.setRenderTarget(null); renderer.setClearColor(BG, 1);
  }

  /* ---------- pieces ---------- */
  let metalKey = 'asSold';
  const cache = {};
  function paint(p) {
    const asSold = metalKey === 'asSold', base = asSold ? p.userData.soldMetal || 'steel' : metalKey;
    p.traverse((o) => {
      if (!o.isMesh) return;
      if (o.material === MAT.metal) o.userData.isMetal = true;
      if (o.userData.isMetal) o.material = metalMat(asSold && o.userData.metalKey ? o.userData.metalKey : base);
    });
  }
  function piece(model, soldMetal) {
    const k = model + '|' + (soldMetal || '');
    if (cache[k]) return cache[k];
    const raw = BUILDERS[model]();
    raw.updateMatrixWorld(true);
    const sph = new THREE.Box3().setFromObject(raw).getBoundingSphere(new THREE.Sphere());
    const inner = new THREE.Group(); inner.add(raw); raw.position.sub(sph.center);
    const outer = new THREE.Group(); outer.add(inner);
    raw.traverse((o) => { if (o.isMesh && o.material === MAT.skin) unmasked.push(o); });
    Object.assign(outer.userData, { raw, norm: 1.3 / sph.radius, tilt: raw.userData.tilt || 0, soldMetal: soldMetal || 'steel', t: 0, dir: 1, ex: 0, loopT: 0, spin: 0 });
    paint(outer);
    return (cache[k] = outer);
  }

  let current = null, currentKey = null, explodeMode = 'closed', scrub = 0;
  function show(model, metal) {
    const k = model ? model + '|' + (metal || '') : null;
    if (k === currentKey) return current;
    if (current) current.userData.dir = -1;
    currentKey = k;
    current = model ? piece(model, metal) : null;
    if (current) {
      Object.assign(current.userData, { dir: 1, loopT: 0, ex: 0 });
      ctl.yaw = 0; ctl.vy = 0; ctl.pitch = 0;
      if (ctl.zoomTo > 1.05) requestAnimationFrame(() => pickFocus()); else focusTo.set(0, 0, 0);
      if (!current.parent) stage.add(current);
    }
    wake();
    return current;
  }

  /* ---------- turning and zooming by hand ---------- */
  const ctl = { yaw: 0, pitch: 0, vy: 0, vp: 0, zoom: 1, zoomTo: 1, last: -10, pts: new Map(), pinch: 0, zoom0: 1, lx: 0, ly: 0 };
  canvas.style.touchAction = 'pan-y';
  const now = () => performance.now() / 1000;
  canvas.addEventListener('pointerdown', (e) => {
    ctl.pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    canvas.setPointerCapture(e.pointerId);
    ctl.lx = e.clientX; ctl.ly = e.clientY; ctl.vy = ctl.vp = 0; ctl.last = now();
    if (ctl.pts.size === 2) { const [a, b] = [...ctl.pts.values()]; ctl.pinch = Math.hypot(a.x - b.x, a.y - b.y); ctl.zoom0 = ctl.zoomTo; }
    host.classList.add('grabbing'); wake();
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!ctl.pts.has(e.pointerId)) return;
    ctl.pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ctl.pts.size === 2) {
      const [a, b] = [...ctl.pts.values()];
      setZoom(ctl.zoom0 * Math.hypot(a.x - b.x, a.y - b.y) / Math.max(1, ctl.pinch));
      return;
    }
    const dx = e.clientX - ctl.lx, dy = e.clientY - ctl.ly;
    ctl.lx = e.clientX; ctl.ly = e.clientY; ctl.last = now();
    if (explodeMode === 'scrub') {
      scrub = THREE.MathUtils.clamp(scrub + dx / (host.clientWidth * 0.55), 0, 1);
      onExplode?.(scrub);
    } else {
      ctl.yaw += dx * 0.009; ctl.vy = dx * 0.009;
      if (e.pointerType !== 'touch') { ctl.pitch = THREE.MathUtils.clamp(ctl.pitch + dy * 0.006, -0.8, 0.8); ctl.vp = dy * 0.006; }
    }
    wake();
  });
  const up = (e) => { ctl.pts.delete(e.pointerId); if (!ctl.pts.size) host.classList.remove('grabbing'); };
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('wheel', (e) => { if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); setZoom(ctl.zoomTo * Math.exp(-e.deltaY * 0.01)); }, { passive: false });
  canvas.addEventListener('dblclick', (e) => { if (ctl.zoomTo > 1.2) setZoom(1); else { pickFocus(e.clientX, e.clientY); setZoom(2.4, false); } });

  // zooming goes in on a detail, not the empty middle of a ring: the point double-clicked,
  // or else the stone (or part) nearest the camera
  const focus = new THREE.Vector3(), focusTo = new THREE.Vector3(), ray = new THREE.Raycaster(), tmp = new THREE.Vector3(), ndc = new THREE.Vector2();
  function pickFocus(cx, cy) {
    focusTo.set(0, 0, 0);
    if (!current) return;
    current.updateMatrixWorld(true);
    if (cx != null) {
      const r = canvas.getBoundingClientRect();
      ndc.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ndc, camera);
      const hit = ray.intersectObject(current, true)[0];
      if (hit) { focusTo.copy(hit.point); return; }
    }
    let best = -Infinity;
    current.traverse((o) => {
      if (!o.isMesh || !o.visible || o.material === MAT.skin) return;
      if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
      tmp.copy(o.geometry.boundingSphere.center).applyMatrix4(o.matrixWorld);
      const gem = o.material.isShaderMaterial && o.material.uniforms?.tint ? 1 : 0;
      const score = tmp.clone().applyMatrix4(camera.matrixWorldInverse).z + gem * 0.6;
      if (score > best) { best = score; focusTo.copy(tmp); }
    });
  }
  function setZoom(z, auto = true) {
    const was = ctl.zoomTo;
    ctl.zoomTo = THREE.MathUtils.clamp(z, 1, 3);
    if (auto && was <= 1.05 && ctl.zoomTo > 1.05) pickFocus();
    ctl.last = now(); wake(); return ctl.zoomTo;
  }

  /* ---------- size, resolution and visibility ---------- */
  let W = 1, H = 1, visible = true, running = false;
  function resize() {
    const r = host.getBoundingClientRect();
    W = Math.max(2, Math.round(r.width)); H = Math.max(2, Math.round(r.height));
    renderer.setPixelRatio(dpr); renderer.setSize(W, H, false);
    camera.aspect = W / H; camera.updateProjectionMatrix();
    sA.setSize(Math.ceil(W / 3), Math.ceil(H / 3)); sB.setSize(Math.ceil(W / 3), Math.ceil(H / 3));
    wake();
  }
  new ResizeObserver(resize).observe(host);
  new IntersectionObserver((en) => { visible = en[en.length - 1].isIntersecting; if (visible) wake(); }, { threshold: 0.01 }).observe(host);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); });

  /* ---------- the loop ---------- */
  const timer = new THREE.Timer();
  timer.connect(document);
  let ema = 1 / 60, slow = 0, quiet = 0, t = 0;
  function wake() { quiet = 0; if (!running && visible && !document.hidden) { running = true; renderer.setAnimationLoop(frame); } }

  function frame(ts) {
    timer.update(ts);
    const dt = Math.min(timer.getDelta(), 0.05);
    t += dt;
    if (!visible || document.hidden) { running = false; renderer.setAnimationLoop(null); return; }

    // keep up: drop the resolution a step if frames run long for a couple of seconds
    ema += (dt - ema) * 0.05;
    if (ema > 0.03 && dpr > 1) { slow += dt; if (slow > 2) { dpr = Math.max(1, dpr - 0.25); slow = 0; resize(); } } else slow = 0;

    const still = reduced.matches;
    const idle = now() - ctl.last > 2.6 && ctl.zoomTo < 1.2; // hold still while zoomed in
    if (!ctl.pts.size) {
      ctl.yaw += ctl.vy; ctl.vy *= Math.pow(0.02, dt);
      ctl.pitch += ctl.vp; ctl.vp *= Math.pow(0.02, dt);
      if (idle) ctl.pitch += (0 - ctl.pitch) * Math.min(1, dt * 1.5);
    }
    ctl.zoom += (ctl.zoomTo - ctl.zoom) * Math.min(1, dt * 7);

    // frame the piece in the clear part of the stage, above the control bar
    const s = safe(), availH = Math.max(80, H - s.top - s.bottom);
    const fit = Math.min(availH / H, W / H);
    const d = 1.3 / (0.95 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * fit) / ctl.zoom;
    const zk = THREE.MathUtils.smoothstep(ctl.zoom, 1, 2.2);
    focus.lerp(focusTo, Math.min(1, dt * 6));
    camera.position.copy(VIEW).multiplyScalar(d).addScaledVector(focus, zk);
    camera.lookAt(tmp.copy(focus).multiplyScalar(zk));
    camera.setViewOffset(W, H, 0, (s.bottom - s.top) / 2, W, H);

    let moving = !still || ctl.pts.size > 0 || Math.abs(ctl.vy) + Math.abs(ctl.vp) > 1e-4 || Math.abs(ctl.zoomTo - ctl.zoom) > 1e-3 || focus.distanceToSquared(focusTo) > 1e-6;
    for (let i = stage.children.length - 1; i >= 0; i--) {
      const p = stage.children[i];
      const u = p.userData, raw = u.raw;
      u.t = THREE.MathUtils.clamp(u.t + u.dir * dt * (still ? 6 : 1.7), 0, 1);
      if (u.t <= 0 && u.dir < 0) { stage.remove(p); continue; }
      if (u.t > 0 && u.t < 1) moving = true;
      const sc = u.norm * (u.dir > 0 ? Math.max(0.0001, back(u.t)) : ease(u.t));
      p.scale.setScalar(sc / (1 + u.ex * 0.35));
      if (!still && idle && p === current) u.spin += dt * 0.24;
      const spinIn = still ? 0 : (1 - ease(u.t)) * (u.dir > 0 ? 2.2 : -2.2);
      p.rotation.y = u.spin + (p === current ? ctl.yaw : 0) + spinIn;
      p.rotation.x = 0.04 + u.tilt + (p === current ? ctl.pitch : 0) + (still ? 0 : Math.sin(t * 0.5) * 0.06);
      p.rotation.z = still ? 0 : Math.sin(t * 0.33) * 0.03;
      p.position.y = still ? 0 : Math.sin(t * 0.9) * 0.03;

      if (raw.userData.swing) { // dangles hang to the floor and swing as the piece turns
        const omega = dt > 0 ? (p.rotation.y - (u.prevYaw ?? p.rotation.y)) / dt : 0;
        u.prevYaw = p.rotation.y;
        p.updateMatrixWorld();
        raw.userData.swing(dt, omega, t);
        moving = moving || !still;
      }
      if (p !== current) { explodeTo(raw, u.ex); continue; }
      if (raw.userData.loop) { // the add-on carousel runs its own screw-on, screw-off loop
        u.loopT += dt; raw.userData.loop(u.loopT); moving = true;
        if (raw.userData.currentAddon) onAddon?.(raw.userData.currentAddon);
        continue;
      }
      const dur = takeApartSecs(raw);
      let target = 0;
      if (explodeMode === 'open') target = 1;
      else if (explodeMode === 'scrub') target = scrub;
      else if (explodeMode === 'auto' && canTakeApart(raw)) {
        u.loopT += dt;
        const ph = u.loopT % (dur * 2 + 4.2);
        target = ph < 1.4 ? 0 : ph < dur + 3.0 ? 1 : 0;
        moving = true;
      }
      const rate = explodeMode === 'scrub' ? dt * 4 : dt / dur;
      const before = u.ex;
      u.ex += THREE.MathUtils.clamp(target - u.ex, -rate, rate);
      if (u.ex !== before) { moving = true; if (explodeMode !== 'scrub') onExplode?.(u.ex); }
      explodeTo(raw, u.ex);
    }

    // stop drawing once everything has settled (reduced motion, or a still piece)
    quiet = moving ? 0 : quiet + 1;
    if (quiet > 3) { running = false; renderer.setAnimationLoop(null); return; }

    compMat.uniforms.o.value.set(-0.012, 0.03).multiplyScalar(ctl.zoom);
    shadowPass();
    renderer.clear();
    fsQuad.material = compMat; renderer.render(fsScene, fsCam);
    renderer.render(scene, camera);
  }

  resize();
  return {
    renderer,
    show,
    setMetal(k) { metalKey = k; for (const p of Object.values(cache)) paint(p); wake(); },
    setExplode(mode) { explodeMode = mode; if (mode === 'scrub' && current) scrub = current.userData.ex; if (current) current.userData.loopT = 0; wake(); },
    setScrub(v) { scrub = v; wake(); },
    setZoom,
    get zoom() { return ctl.zoomTo; },
    canTakeApart() { return !!current && !current.userData.raw.userData.loop && canTakeApart(current.userData.raw); },
    refresh: wake,
    warm(model, metal) { piece(model, metal); },
    async compile() { try { await renderer.compileAsync(scene, camera); } catch { /* older drivers compile lazily */ } },
  };
}
