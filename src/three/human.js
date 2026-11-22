// Realistic human figures (Meshy-generated, Mixamo-rigged, meshopt-compressed GLB).
// Two motion sources drive the same skeleton:
//  1. Book gestures (gestures.js) are posed on the procedural mannequin from figure.js, used as an
//     invisible "driver". Each driver joint's world rotation is retargeted onto the matching bone.
//  2. Mocap clips (Meshy preset motions) stored rig-independently as world-rotation deltas
//     D = W(t)·Wrest⁻¹ per bone (see tools/extract_anims.py) and applied as D·Wrest of this rig.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { buildFigure, applyPose } from './figure.js';

const norm = (n) => n.replace(/^mixamorig\d*[:_]?/i, '').replace(/^.*:/, '');
const SIDES = [['L', 'Left'], ['R', 'Right']];

// driver joint -> [mixamo bone, child bone used for the rest direction, driver child joint]
const MAP = {
  hips: ['Hips', 'Spine', 'spine'], spine: ['Spine', 'Spine1', 'chest'], chest: ['Spine2', 'Neck', 'neck'],
  neck: ['Neck', 'Head', 'head'], head: ['Head', 'HeadTop_End', null],
};
for (const [s, S] of SIDES) {
  Object.assign(MAP, {
    ['shoulder' + s]: [S + 'Arm', S + 'ForeArm', 'elbow' + s],
    ['elbow' + s]: [S + 'ForeArm', S + 'Hand', 'wrist' + s],
    ['wrist' + s]: [S + 'Hand', S + 'HandMiddle1', 'middle1' + s],
    ['hip' + s]: [S + 'UpLeg', S + 'Leg', 'knee' + s],
    ['knee' + s]: [S + 'Leg', S + 'Foot', 'ankle' + s],
    ['ankle' + s]: [S + 'Foot', S + 'ToeBase', null],
    ['thumb1' + s]: [S + 'HandThumb2', S + 'HandThumb3', 'thumb2' + s],
    ['thumb2' + s]: [S + 'HandThumb3', S + 'HandThumb4', null],
  });
  for (const f of ['index', 'middle', 'ring', 'pinky']) {
    const F = f[0].toUpperCase() + f.slice(1);
    MAP[f + '1' + s] = [S + 'Hand' + F + '1', S + 'Hand' + F + '2', f + '2' + s];
    MAP[f + '2' + s] = [S + 'Hand' + F + '2', S + 'Hand' + F + '3', null];
  }
}
// default driver-space directions for joints without a driver child
const DIR = { head: [0, 1, 0], ankleL: [0, -0.35, 1], ankleR: [0, -0.35, 1] };
// finger tips copy the extra curl of the middle phalanx
const COPY = {};
for (const [s, S] of SIDES) for (const f of ['Index', 'Middle', 'Ring', 'Pinky']) COPY[S + 'Hand' + f + '3'] = S + 'Hand' + f + '2';

function b64ToBuf(b64) {
  const bin = atob(b64); const u = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
  return u.buffer;
}

const gltfCache = new Map();
export function loadGLB(id, b64) {
  if (!gltfCache.has(id)) {
    gltfCache.set(id, (async () => {
      await MeshoptDecoder.ready;
      const loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);
      return await new Promise((res, rej) => loader.parse(b64ToBuf(b64), '', res, rej));
    })());
  }
  return gltfCache.get(id);
}

// ---- mocap clip library (rig independent) ----
let CLIPS = null;
export function loadClips(meta, b64) {
  if (CLIPS) return CLIPS;
  const buf = b64ToBuf(b64);
  CLIPS = { fps: meta.fps, bones: meta.bones, list: meta.clips.map((c) => ({
    ...c, dur: (c.n - 1) / meta.fps,
    q: new Int16Array(buf, c.q, c.n * meta.bones.length * 4),
    h: new Int16Array(buf, c.h, c.n * 3),
  })) };
  return CLIPS;
}

const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _q3 = new THREE.Quaternion();
const _v = new THREE.Vector3(), _v2 = new THREE.Vector3();

export function makeHuman(gltf, kind = 'male') {
  const root = gltf.scene;
  root.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true; o.frustumCulled = false;
      const m = o.material; if (m) { m.side = THREE.FrontSide; m.metalness = 0; m.roughness = 0.78; if (m.map) m.map.anisotropy = 4; m.needsUpdate = true; }
    }
  });
  const bones = {}; const order = [];
  root.traverse((o) => { if (o.isBone) { bones[norm(o.name)] = o; order.push(o); } });
  root.updateMatrixWorld(true);
  const rootInv = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const restLocal = new Map(), restWorld = new Map(), restPosLocal = new Map();
  const wq = (b) => { const m = new THREE.Matrix4().multiplyMatrices(rootInv, b.matrixWorld); const q = new THREE.Quaternion(); m.decompose(_v, q, _v2); return q; };
  const wp = (b) => _v.setFromMatrixPosition(new THREE.Matrix4().multiplyMatrices(rootInv, b.matrixWorld)).clone();
  for (const b of order) { restLocal.set(b, b.quaternion.clone()); restWorld.set(b, wq(b)); restPosLocal.set(b, b.position.clone()); }
  const P = (n) => (bones[n] ? wp(bones[n]) : null);
  const A = {
    hips: P('Hips'), chest: P('Spine2'), neck: P('Neck'), head: P('Head'), top: P('HeadTop_End'),
    shL: P('LeftArm'), elL: P('LeftForeArm'), wrL: P('LeftHand'), shR: P('RightArm'),
    hipL: P('LeftUpLeg'), knL: P('LeftLeg'), anL: P('LeftFoot'), eyes: P('headfront'),
  };
  const height = A.top ? A.top.y : (A.head ? A.head.y + 0.16 : 1.7);

  // ---- driver mannequin, rescaled to this anatomy ----
  const driver = buildFigure(kind);
  const J = driver.userData.J;
  const mann = buildFigure(kind).userData;
  mann.J = mann.J;
  if (A.hips && A.chest && A.shL && A.elL && A.wrL) {
    J.hips.position.set(0, A.hips.y, 0);
    const spineY = (A.chest.y - A.hips.y) * 0.35;
    J.spine.position.set(0, spineY, 0); J.chest.position.set(0, A.chest.y - A.hips.y - spineY, 0);
    const sx = Math.abs(A.shL.x), sy = A.shL.y - A.chest.y;
    J.shoulderL.position.set(sx, sy, 0); J.shoulderR.position.set(-sx, sy, 0);
    driver.userData.shoulderY = sy;
    driver.userData.upper = A.shL.distanceTo(A.elL); driver.userData.lower = A.elL.distanceTo(A.wrL);
    J.elbowL.position.y = J.elbowR.position.y = -driver.userData.upper;
    J.wristL.position.y = J.wristR.position.y = -driver.userData.lower;
    if (A.neck) J.neck.position.set(0, A.neck.y - A.chest.y, 0);
    if (A.head && A.neck) J.head.position.set(0, A.head.y - A.neck.y, 0);
    if (A.hipL && A.knL && A.anL) {
      J.hipL.position.set(Math.abs(A.hipL.x), A.hipL.y - A.hips.y, 0); J.hipR.position.set(-Math.abs(A.hipL.x), A.hipL.y - A.hips.y, 0);
      J.kneeL.position.y = J.kneeR.position.y = -A.hipL.distanceTo(A.knL);
      J.ankleL.position.y = J.ankleR.position.y = -A.knL.distanceTo(A.anL);
    }
  }
  // IK targets were authored in the mannequin's chest space: rescale about the chest by arm length,
  // and shift so the mannequin's face lands on this model's face.
  const ikScale = (driver.userData.upper + driver.userData.lower) / (mann.upper + mann.lower);
  driver.updateMatrixWorld(true);
  // rest directions of the driver (all joint rotations at construction values)
  const dPos = (j) => driver.worldToLocal(j.getWorldPosition(new THREE.Vector3()));
  const corr = new Map(); // bone -> X (world pre-rotation aligning GLB rest direction to driver rest direction)
  for (const [jn, [bn, cn, dj]] of Object.entries(MAP)) {
    const b = bones[bn]; if (!b || !J[jn]) continue;
    const c = bones[cn];
    let gDir = null;
    if (c) gDir = wp(c).sub(wp(b));
    let dDir = null;
    if (dj && J[dj]) dDir = dPos(J[dj]).sub(dPos(J[jn]));
    else if (DIR[jn]) dDir = new THREE.Vector3(...DIR[jn]);
    let X = new THREE.Quaternion();
    if (jn !== 'hips' && gDir && dDir && gDir.lengthSq() > 1e-8 && dDir.lengthSq() > 1e-8) X.setFromUnitVectors(gDir.normalize(), dDir.normalize());
    corr.set(b, X);
  }
  const jointOf = new Map(); for (const [jn, [bn]] of Object.entries(MAP)) if (bones[bn]) jointOf.set(bones[bn], jn);

  // driver joint world rotation relative to the driver root (driver rest frames are identity)
  const dWorld = (jn, out) => { out.identity(); const ch = []; let o = J[jn]; while (o && o !== driver) { ch.push(o); o = o.parent; } for (let i = ch.length - 1; i >= 0; i--) out.multiply(ch[i].quaternion); return out; };
  const dRest = new Map(); // driver rest world rotation (thumb base is pre-rotated)
  { const save = new Map(); for (const k in J) save.set(k, J[k].quaternion.clone()); for (const jn of Object.keys(MAP)) if (J[jn]) dRest.set(jn, dWorld(jn, new THREE.Quaternion())); }

  const target = new Map();
  const cur = new Map(); // last applied local rotations (for blending)
  function setLocal(b, q, blend) {
    if (blend < 1 && cur.has(b)) q = _q3.copy(cur.get(b)).slerp(q, blend);
    b.quaternion.copy(q);
    if (!cur.has(b)) cur.set(b, new THREE.Quaternion());
    cur.get(b).copy(b.quaternion);
  }
  function solveTargets(getD, blend) {
    target.clear();
    for (const b of order) {
      const n = norm(b.name);
      const D = getD(b, n);
      const pw = b.parent && target.get(b.parent);
      let tw;
      if (D) tw = D.clone().multiply(restWorld.get(b));
      else if (COPY[n] && bones[COPY[n]] && pw) {
        // tip: rest local + same extra curl as the middle phalanx
        const mid = bones[COPY[n]];
        const extra = _q2.copy(restLocal.get(mid)).invert().multiply(mid.quaternion);
        tw = pw.clone().multiply(restLocal.get(b)).multiply(extra);
      } else tw = (pw ? pw.clone() : new THREE.Quaternion()).multiply(restLocal.get(b));
      target.set(b, tw);
      const loc = pw ? _q.copy(pw).invert().multiply(tw) : tw.clone();
      setLocal(b, loc, blend);
    }
  }

  let mode = 'pose', clip = null, clipT = 0, clipRate = 1, clipLoop = false, onClipEnd = null, blendT = 1;
  const hipsRest = bones.Hips ? restPosLocal.get(bones.Hips).clone() : null;
  const hipH = A.hips ? A.hips.y : 0.95;

  function applyDriver(p, blend = 1) {
    const sp = scalePose(p);
    applyPose(driver, sp);
    driver.updateMatrixWorld(true);
    const tmp = new THREE.Quaternion(), inv = new THREE.Quaternion();
    solveTargets((b) => {
      const jn = jointOf.get(b); if (!jn) return null;
      // delta of the driver joint from its own rest, then the rest-direction correction
      const Dw = dWorld(jn, tmp).multiply(inv.copy(dRest.get(jn)).invert());
      return Dw.clone().multiply(corr.get(b) || _q2.identity());
    }, blend);
    if (bones.Hips && hipsRest) {
      bones.Hips.position.copy(hipsRest);
      bones.Hips.position.y += (J.hips.position.y - (A.hips ? A.hips.y : 0)) * 0;
    }
    root.rotation.y = p && p.turn != null ? (p.turn * Math.PI) / 180 : 0;
    root.position.set(p && p.root ? p.root[0] : 0, 0, p && p.root ? p.root[2] : 0);
  }
  // IK targets are authored in the mannequin's chest space. Map them relative to the shoulder
  // (low targets) and to the head centre (targets at face height), blended by height.
  const mS = new THREE.Vector3(mann.J.shoulderL.position.x, mann.J.shoulderL.position.y, 0);
  const mH = new THREE.Vector3(0, mann.J.neck.position.y + mann.J.head.position.y + 0.1, 0.005);
  const gS = new THREE.Vector3(J.shoulderL.position.x, J.shoulderL.position.y, 0);
  const gH = (A.head && A.top && A.chest) ? new THREE.Vector3(0, (A.head.y + A.top.y) / 2 - A.chest.y, ((A.head.z + A.top.z) / 2 - A.chest.z)) : mH.clone();
  const headScale = (A.top && A.head) ? Math.max(0.7, Math.min(1.3, (A.top.y - A.head.y) / 0.215)) : ikScale;
  function mapIK(v, side) {
    const sgn = side === 'L' ? 1 : -1;
    const T = new THREE.Vector3(v[0], v[1], v[2]);
    const Sm = mS.clone(); Sm.x *= sgn; const Sg = gS.clone(); Sg.x *= sgn;
    const a = Sg.clone().add(T.clone().sub(Sm).multiplyScalar(ikScale));
    const b = gH.clone().add(T.clone().sub(mH).multiplyScalar(headScale));
    const w = Math.max(0, Math.min(1, (T.y - Sm.y) / (mH.y - Sm.y)));
    const ws = w * w * (3 - 2 * w);
    return a.multiplyScalar(1 - ws).add(b.multiplyScalar(ws));
  }
  function scalePose(p) {
    if (!p) return p;
    const o = { ...p };
    for (const k of ['ikL', 'ikR']) if (p[k]) { const v = p[k]; const t = mapIK(v, k.slice(-1)); o[k] = [t.x, t.y, t.z, v[3], v[4], v[5]]; }
    for (const k of ['shrugL', 'shrugR']) if (p[k]) o[k] = p[k] * ikScale;
    return o;
  }
  const boneIdx = new Map();
  function applyClip(c, t, blend = 1) {
    const C = CLIPS; const nb = C.bones.length;
    if (!boneIdx.size) C.bones.forEach((n, i) => { if (bones[n]) boneIdx.set(bones[n], i); });
    const f = Math.max(0, Math.min(c.n - 1, t * C.fps)); const f0 = Math.floor(f), f1 = Math.min(c.n - 1, f0 + 1), a = f - f0;
    const qa = new THREE.Quaternion(), qb = new THREE.Quaternion();
    solveTargets((b) => {
      const i = boneIdx.get(b); if (i == null) return null;
      const o0 = (f0 * nb + i) * 4, o1 = (f1 * nb + i) * 4;
      qa.set(c.q[o0] / 32767, c.q[o0 + 1] / 32767, c.q[o0 + 2] / 32767, c.q[o0 + 3] / 32767).normalize();
      qb.set(c.q[o1] / 32767, c.q[o1 + 1] / 32767, c.q[o1 + 2] / 32767, c.q[o1 + 3] / 32767).normalize();
      return qa.clone().slerp(qb, a);
    }, blend);
    if (bones.Hips && hipsRest) {
      const h0 = f0 * 3, h1 = f1 * 3;
      const hx = (c.h[h0] + (c.h[h1] - c.h[h0]) * a) / 10000, hy = (c.h[h0 + 1] + (c.h[h1 + 1] - c.h[h0 + 1]) * a) / 10000, hz = (c.h[h0 + 2] + (c.h[h1 + 2] - c.h[h0 + 2]) * a) / 10000;
      // hips' parent is the identity armature, so local = model space offset
      const s = bones.Hips.parent && bones.Hips.parent.isBone ? 1 : 1;
      bones.Hips.position.set(hipsRest.x + hx * hipH * s, hipsRest.y + hy * hipH * s, hipsRest.z + hz * hipH * s);
    }
    root.rotation.y = 0; root.position.set(0, 0, 0);
  }

  return {
    root, bones, driver, anatomy: A, height, ikScale,
    headPos() { return bones.Head ? root.localToWorld(wp(bones.Head)) : new THREE.Vector3(0, height - 0.12, 0); },
    pose(p, blend = 1) { mode = 'pose'; clip = null; applyDriver(p, blend); },
    playClip(name, { loop = false, rate = 1, from = 0 } = {}) {
      if (!CLIPS) return 0;
      const c = CLIPS.list.find((x) => x.name === name); if (!c) return 0;
      clip = c; clipT = from; clipRate = rate; clipLoop = loop; mode = 'clip'; blendT = 0;
      return c.dur;
    },
    clipPose(name, t) { const c = CLIPS && CLIPS.list.find((x) => x.name === name); if (c) { mode = 'pose'; applyClip(c, t); } },
    set clipRate(r) { clipRate = r; }, get clipTime() { return clipT; }, get clip() { return clip; },
    onClipEnd(fn) { onClipEnd = fn; },
    pauseClip() { if (clip) mode = 'clip-paused'; }, resumeClip() { if (clip) mode = 'clip'; },
    seekClip(t) { clipT = t; if (clip) applyClip(clip, clipT); },
    get mode() { return mode; },
    update(dt) {
      if (mode === 'clip' && clip) {
        clipT += dt * clipRate; blendT = Math.min(1, blendT + dt / 0.35);
        if (clipT >= clip.dur) { if (clipLoop) clipT %= clip.dur; else { clipT = clip.dur; mode = 'clip-paused'; onClipEnd && onClipEnd(); } }
        applyClip(clip, clipT, blendT < 1 ? 0.25 + blendT * 0.75 : 1);
      }
    },
  };
}
