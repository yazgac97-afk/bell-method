// Three.js stage: renderer, lights, floor, orbit camera, gesture player.
// Figures: 'm1' | 'w1' | 'w2' = realistic Meshy people (human.js); 'male' | 'female' = stylised mannequin.
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { buildFigure, applyPose, setFace, mixPose, REST } from './figure.js';
import { loadGLB, loadClips, makeHuman } from './human.js';

const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
export const REAL = ['w1', 'w2', 'm1'];
export const isReal = (k) => REAL.includes(k);
export const FIGURES = [
  ['w1', 'Woman · blazer'], ['w2', 'Woman · denim'], ['m1', 'Man · jacket'], ['female', 'Mannequin ♀'], ['male', 'Mannequin ♂'],
];

export const VIEWS = {
  body: { pos: [0, 1.05, 3.1], target: [0, 0.95, 0] },
  upper: { pos: [0, 1.45, 1.55], target: [0, 1.35, 0] },
  face: { pos: [0, 1.6, 0.62], target: [0, 1.58, 0] },
  side: { pos: [2.4, 1.15, 1.6], target: [0, 0.95, 0] },
};

let dataP = null;
function humansData() { if (!dataP) dataP = import('./humans_data.js'); return dataP; }

export function createStage(canvas, { kind = 'w1', theme = 'dark', onReady, preserve = true } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, preserveDrawingBuffer: preserve });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  const scene = new THREE.Scene();
  const light = theme === 'light';
  const bg = light ? '#e9e3d6' : '#14171d';
  scene.background = new THREE.Color(bg);
  scene.fog = new THREE.Fog(bg, 6, 14);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  const camera = new THREE.PerspectiveCamera(30, 1, 0.05, 50);
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true; controls.minDistance = 0.3; controls.maxDistance = 6; controls.enablePan = true;
  controls.maxPolarAngle = Math.PI * 0.62;

  const hemi = new THREE.HemisphereLight('#fff6e8', '#30343c', 0.9); scene.add(hemi);
  const key = new THREE.DirectionalLight('#fff1dc', 2.1); key.position.set(2.2, 3.4, 2.6); key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024); key.shadow.camera.left = -1.5; key.shadow.camera.right = 1.5; key.shadow.camera.top = 2.2; key.shadow.camera.bottom = -0.2;
  key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02;
  scene.add(key);
  const fill = new THREE.DirectionalLight('#ffe9d6', 0.45); fill.position.set(-2.4, 1.6, 2.2); scene.add(fill);
  const rim = new THREE.DirectionalLight('#9fc6ff', 0.7); rim.position.set(-2.5, 2.2, -2); scene.add(rim);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(3, 48), new THREE.MeshStandardMaterial({ color: light ? '#d6cfbf' : '#1d2129', roughness: 1 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

  // a simple chair for the seated motions
  const chair = new THREE.Group(); chair.visible = false; scene.add(chair);
  { const wood = new THREE.MeshStandardMaterial({ color: light ? '#8a6a4a' : '#5a4636', roughness: 0.7 });
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.05, 0.44), wood); seat.position.y = -0.025; seat.castShadow = true; seat.receiveShadow = true; chair.add(seat);
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.5, 0.04), wood); back.position.set(0, 0.25, -0.22); back.castShadow = true; chair.add(back);
    for (const [x, z] of [[-0.2, -0.19], [0.2, -0.19], [-0.2, 0.19], [0.2, 0.19]]) { const leg = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1, 0.04), wood); leg.position.set(x, -0.5, z); leg.castShadow = true; chair.add(leg); } }
  let wantChair = false;
  const _hp = new THREE.Vector3();
  function syncProps() {
    chair.visible = !!(wantChair && human && human.bones.Hips);
    if (!chair.visible) return;
    human.root.updateMatrixWorld(true);
    human.bones.Hips.getWorldPosition(_hp);
    const seatY = Math.max(0.3, _hp.y - 0.09);
    chair.position.set(_hp.x, seatY, _hp.z - 0.06);
    chair.scale.set(1, 1, 1);
    // legs reach the floor
    chair.children.slice(2).forEach((l) => { l.scale.y = seatY; l.position.y = -seatY / 2; });
  }
  let fig = null, human = null, curKind = null, curView = 'body', loading = false, disposed = false;
  let gesture = null, t0 = 0, speed = 1, playing = false, onEnd = null, clock = 0;
  let headY = 1.58, bodyH = 1.7;

  function setView(v) {
    curView = v; const V = VIEWS[v] || VIEWS.body;
    let dy = 0, s = 1;
    if (human) { s = bodyH / 1.75; dy = headY - 1.58 * s; }
    else dy = curKind === 'male' ? (v === 'face' ? 0.07 : v === 'upper' ? 0.05 : 0.03) : 0.02;
    const T = v === 'face' && human ? [0, headY + 0.02, 0] : [V.target[0], V.target[1] * (human ? s : 1) + (v === 'upper' && human ? dy * 0.6 : human ? 0 : dy), V.target[2]];
    const Pz = v === 'face' && human ? 0.75 : V.pos[2];
    const Py = v === 'face' && human ? headY + 0.03 : V.pos[1] * (human ? s : 1) + (human ? 0 : dy);
    camera.position.set(V.pos[0], Py, Pz); controls.target.set(T[0], T[1], T[2]); controls.update();
  }

  async function setKind(k) {
    if (k === curKind) return;
    curKind = k;
    if (fig) { scene.remove(fig); fig.traverse((o) => { if (o.geometry && !human) o.geometry.dispose(); }); fig = null; }
    human = null; scene.environment = null;
    if (isReal(k)) {
      loading = true;
      try {
        const D = await humansData();
        const [gltf] = await Promise.all([loadGLB(k, D.MODELS[k].b64)]);
        loadClips(D.CLIP_META, D.CLIP_B64);
        if (disposed || curKind !== k) return;
        human = makeHuman(gltf, D.MODELS[k].kind);
        fig = human.root; scene.add(fig);
        scene.environment = env; hemi.intensity = 0.35; key.intensity = 1.9;
        bodyH = human.height; headY = human.headPos().y;
        human.onClipEnd(() => { playing = false; onEnd && onEnd(); });
      } catch (e) { console.error('figure load failed', e); human = null; }
      loading = false;
    }
    if (!human) { fig = buildFigure(isReal(k) ? 'female' : k); scene.add(fig); hemi.intensity = 0.9; key.intensity = 2.1; }
    setView(curView);
    if (gesture) { if (gesture.clip) startClip(); else showAt(clock); }
    else idle();
    onReady && onReady(k, !!human);
  }

  function poseAt(g, t) {
    const keys = g.keys;
    if (t <= keys[0][0]) return mixPose(keys[0][1], keys[0][1], 0);
    for (let i = 0; i < keys.length - 1; i++) {
      const [ta, pa] = keys[i], [tb, pb] = keys[i + 1];
      if (t <= tb) return mixPose(pa, pb, ease((t - ta) / (tb - ta)));
    }
    return mixPose(keys[keys.length - 1][1], keys[keys.length - 1][1], 0);
  }
  function showAt(t) {
    if (!fig) return;
    const p = gesture && gesture.keys ? poseAt(gesture, t) : mixPose(REST, REST, 0);
    if (human) human.pose(p); else { applyPose(fig, p); setFace(fig, blink(p.face, performance.now())); }
  }
  function idle() { if (human) human.pose(mixPose(REST, REST, 0)); }
  function startClip() {
    if (!human || !gesture || !gesture.clip) return;
    const d = human.playClip(gesture.clip, { rate: speed, from: 0 });
    if (!d) { playing = false; }
  }
  const gEnd = (g) => (g.clip ? (human && human.clip ? human.clip.dur : 4) : g.keys[g.keys.length - 1][0]);

  let raf = 0, last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (fig) {
      if (gesture && gesture.clip) {
        if (human) { human.clipRate = playing ? speed : 0; human.update(dt); }
      } else if (gesture && playing) {
        clock += dt * speed;
        const end = gEnd(gesture);
        if (clock >= end) { clock = end; playing = false; onEnd && onEnd(); }
        showAt(clock);
      } else if (gesture) showAt(clock);
      else if (!human) { const p = mixPose(REST, REST, 0); applyPose(fig, p); setFace(fig, blink(p.face, now)); }
      if (!human) breathe(fig, now);
      syncProps();
    }
    controls.update();
    renderer.render(scene, camera);
    raf = requestAnimationFrame(frame);
  }
  let nextBlink = performance.now() + 2500;
  function blink(face, now) {
    face = face || {};
    if (now > nextBlink + 140) nextBlink = now + 2200 + Math.random() * 3000;
    if (now > nextBlink && now < nextBlink + 140) return { ...face, lidL: (face.lidL ?? 1) * 0.05, lidR: (face.lidR ?? 1) * 0.05 };
    return face;
  }
  function breathe(f, now) { const b = Math.sin(now / 900) * 0.006; f.userData.J && f.userData.J.chest.scale.set(1, 1 + b, 1 + b * 1.5); }

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  const ro = new ResizeObserver(resize); ro.observe(canvas);
  resize(); setKind(kind); raf = requestAnimationFrame(frame);

  return {
    play(g, { rate = 1, from = 0 } = {}) {
      gesture = g; clock = from; speed = rate; playing = true; wantChair = g.part === 'Oturuş';
      if (g.clip) { if (human) startClip(); }
      else showAt(clock);
    },
    pause() { playing = false; if (human && gesture && gesture.clip) human.pauseClip(); },
    resume() { if (gesture) { playing = true; if (human && gesture.clip) human.resumeClip(); } },
    get playing() { return playing; },
    seekEnd() {
      if (!gesture) return;
      if (gesture.clip) { if (human && human.clip) { human.seekClip(gesture.peak != null ? gesture.peak : human.clip.dur * 0.55); human.pauseClip(); } }
      else { clock = gEnd(gesture); }
      playing = false;
    },
    setRate(r) { speed = r; if (human) human.clipRate = r; },
    onEnd(fn) { onEnd = fn; },
    setView, setKind,
    get kind() { return curKind; }, get real() { return !!human; }, get loading() { return loading; },
    pose(p) { wantChair = false; gesture = { keys: [[0, p], [0.01, p]] }; clock = 0.01; playing = false; showAt(clock); },
    // renders the current frame and returns a JPEG data URL (for the photo album)
    snapshot(w = 480, h = 640, q = 0.82) {
      syncProps();
      const ow = canvas.width, oh = canvas.height, oa = camera.aspect;
      renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
      renderer.render(scene, camera);
      const url = canvas.toDataURL('image/jpeg', q);
      renderer.setSize(ow, oh, false); camera.aspect = oa; camera.updateProjectionMatrix(); resize();
      return url;
    },
    poseClipAt(name, t, seated = false) { if (human) { gesture = null; playing = false; wantChair = seated; human.clipPose(name, t); syncProps(); } },
    dispose() { disposed = true; cancelAnimationFrame(raf); ro.disconnect(); controls.dispose(); pmrem.dispose(); env.dispose(); renderer.dispose(); },
    renderer, camera, scene, controls,
  };
}
