// Procedural, fully posable mannequin (body + hands + face) built from primitives.
// Every joint is an Object3D; a pose is { joint: [x, y, z] in degrees } plus face params.
// Coordinates: Y up, figure faces +Z (the camera), the figure's own left is +X.
import * as THREE from 'three';

const D = Math.PI / 180;
const FINGERS = ['thumb', 'index', 'middle', 'ring', 'pinky'];

export const FACE0 = {
  browInL: 0, browInR: 0, browOutL: 0, browOutR: 0, // raise (+) / lower (−), in units ~mm
  lidL: 1, lidR: 1, // 1 open, 0 closed, >1 wide
  gazeX: 0, gazeY: 0, // −1..1 (person's own left = +X)
  smile: 0, // corner up (+) / down (−)
  smileL: 0, smileR: 0, // one-sided
  open: 0, // jaw/mouth open 0..1
  press: 0, // lip compression 0..1 (thin lips)
  pucker: 0, // lips forward/narrow
  wide: 0, // mouth stretched sideways (fear)
  sneer: 0, // nose wrinkle / upper lip raise (disgust)
  teeth: 0, // show teeth
};

function mat(color, rough = 0.75) { return new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0 }); }
function capsule(r, len, m) {
  const g = new THREE.CapsuleGeometry(r, Math.max(0.001, len), 6, 14);
  g.translate(0, -len / 2 - r * 0.15, 0); // hangs down from joint
  const mesh = new THREE.Mesh(g, m); mesh.castShadow = true; return mesh;
}
function joint(name, parent, x, y, z) { const j = new THREE.Object3D(); j.name = name; j.position.set(x, y, z); parent.add(j); return j; }

export function buildFigure(kind = 'male') {
  const F = kind === 'female';
  const skin = mat(F ? '#e7b896' : '#d9a27c', 0.6);
  const shirt = mat(F ? '#3f6f8f' : '#5a6270');
  const pants = mat(F ? '#2b2f3a' : '#2f3542');
  const shoe = mat('#1d1b1a', 0.5);
  const hairM = mat(F ? '#5a3522' : '#2b2420', 0.85);
  const S = F ? 0.94 : 1; // overall scale
  const sw = F ? 0.165 : 0.2; // half shoulder width
  const hw = F ? 0.115 : 0.1; // half hip width

  const root = new THREE.Group();
  const J = {};
  const hips = J.hips = joint('hips', root, 0, 0.98 * S, 0);
  // pelvis
  const pelvis = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), pants);
  pelvis.scale.set(hw + 0.06, 0.1, 0.11); pelvis.position.y = -0.02; hips.add(pelvis);
  const spine = J.spine = joint('spine', hips, 0, 0.06, 0);
  const abd = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.12, 6, 16), shirt);
  abd.scale.set(F ? 1.15 : 1.3, 1, 0.85); abd.position.y = 0.1; spine.add(abd);
  const chest = J.chest = joint('chest', spine, 0, 0.2, 0);
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.14, 6, 18), shirt);
  torso.scale.set(F ? 1.25 : 1.5, 1, 0.85); torso.position.y = 0.11; chest.add(torso);
  if (F) { for (const sx of [-1, 1]) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.055, 14, 10), shirt); b.position.set(sx * 0.06, 0.1, 0.085); chest.add(b); } }
  const neck = J.neck = joint('neck', chest, 0, 0.29, 0);
  neck.add(capsule(0.045, 0.05, skin).translateY(0.09));
  const head = J.head = joint('head', neck, 0, 0.09, 0.005);
  // head
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.105, 32, 24), skin);
  skull.scale.set(0.9, 1.08, 1); skull.position.y = 0.1; skull.castShadow = true; head.add(skull);
  const jaw = new THREE.Mesh(new THREE.SphereGeometry(0.075, 24, 16), skin);
  jaw.scale.set(F ? 0.92 : 1.02, 0.82, 0.9); jaw.position.set(0, 0.05, 0.012); head.add(jaw);
  for (const sx of [-1, 1]) { const ear = new THREE.Mesh(new THREE.SphereGeometry(0.022, 12, 10), skin); ear.scale.set(0.5, 1, 0.8); ear.position.set(sx * 0.094, 0.1, 0); head.add(ear); }
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.045, 12), skin);
  nose.rotation.x = Math.PI / 2 + 0.25; nose.position.set(0, 0.095, 0.108); head.add(nose);
  // hair
  if (F) {
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.112, 28, 20, 0, Math.PI * 2, 0, Math.PI * 0.43), hairM);
    cap.scale.set(0.97, 1.1, 1.06); cap.position.set(0, 0.125, -0.01); head.add(cap);
    const sideL = new THREE.Mesh(new THREE.CapsuleGeometry(0.03, 0.12, 4, 10), hairM); sideL.position.set(0.085, 0.07, -0.02); head.add(sideL);
    const sideR = sideL.clone(); sideR.position.x = -0.085; head.add(sideR);
    const back = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.16, 6, 16), hairM);
    back.scale.set(1.1, 1, 0.55); back.position.set(0, 0.0, -0.06); head.add(back);
  } else {
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.11, 28, 20, 0, Math.PI * 2, 0, Math.PI * 0.4), hairM);
    cap.scale.set(0.95, 1.08, 1.04); cap.position.set(0, 0.13, -0.012); head.add(cap);
  }
  // face parts
  const faceG = new THREE.Group(); faceG.position.set(0, 0.1, 0); head.add(faceG);
  const white = mat('#f3efe8', 0.35), iris = mat(F ? '#4a6b46' : '#3b2a1e', 0.3), lidM = skin;
  const browM = mat(F ? '#4a2c1c' : '#231d19', 0.9);
  const eyes = {};
  for (const [side, sx] of [['L', 1], ['R', -1]]) {
    const socket = new THREE.Group(); socket.position.set(sx * 0.034, 0.02, 0.088); faceG.add(socket);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.0155, 16, 12), white); socket.add(ball);
    const look = new THREE.Group(); socket.add(look);
    const ir = new THREE.Mesh(new THREE.SphereGeometry(0.0085, 12, 10), iris); ir.position.z = 0.012; look.add(ir);
    const pu = new THREE.Mesh(new THREE.SphereGeometry(0.0045, 10, 8), mat('#080808', 0.2)); pu.position.z = 0.017; look.add(pu);
    const lidU = new THREE.Mesh(new THREE.SphereGeometry(0.0185, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), lidM); socket.add(lidU);
    const lidD = new THREE.Mesh(new THREE.SphereGeometry(0.0182, 16, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), lidM); socket.add(lidD);
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.0065, 0.008), browM);
    const browP = new THREE.Group(); browP.position.set(sx * 0.036, 0.048, 0.1); browP.add(brow); faceG.add(browP);
    eyes[side] = { look, lidU, lidD, browP, brow, sx };
  }
  const mouthG = new THREE.Group(); mouthG.position.set(0, -0.045, 0.098); faceG.add(mouthG);
  const lipM = mat(F ? '#b5524e' : '#a4605a', 0.5);
  const mouthIn = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10), mat('#3a1414', 0.9)); mouthIn.scale.set(0.02, 0.001, 0.006); mouthG.add(mouthIn);
  const teethM = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.007, 0.004), mat('#f4f1ea', 0.3)); teethM.visible = false; mouthG.add(teethM);
  const lipU = new THREE.Mesh(new THREE.BufferGeometry(), lipM), lipD = new THREE.Mesh(new THREE.BufferGeometry(), lipM);
  mouthG.add(lipU, lipD);
  const sneerL = new THREE.Mesh(new THREE.SphereGeometry(0.008, 8, 6), skin); sneerL.position.set(0.016, 0.07 - 0.045 + 0.045 - 0.0, 0.1);
  // arms
  for (const [side, sx] of [['L', 1], ['R', -1]]) {
    const sh = J['shoulder' + side] = joint('shoulder' + side, chest, sx * sw, 0.235, 0);
    const delt = new THREE.Mesh(new THREE.SphereGeometry(F ? 0.05 : 0.06, 14, 10), shirt); sh.add(delt);
    sh.add(capsule(F ? 0.042 : 0.05, 0.22, shirt));
    const el = J['elbow' + side] = joint('elbow' + side, sh, 0, -0.29, 0);
    el.add(capsule(F ? 0.034 : 0.04, 0.2, skin));
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.04, 14), shirt); cuff.position.y = -0.02; el.add(cuff);
    const wr = J['wrist' + side] = joint('wrist' + side, el, 0, -0.255, 0);
    const palm = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.085, 0.026), skin); palm.position.y = -0.045; palm.castShadow = true; wr.add(palm);
    // fingers: index..pinky across the palm (+X toward thumb side for left hand when palm faces body)
    const fx = { index: 0.028, middle: 0.009, ring: -0.01, pinky: -0.027 };
    for (const f of FINGERS) {
      let base;
      if (f === 'thumb') { base = joint(`${f}1${side}`, wr, sx * 0.036, -0.02, 0.012); base.rotation.z = sx * 0.6; }
      else base = joint(`${f}1${side}`, wr, sx * fx[f], -0.088, 0);
      const len1 = f === 'thumb' ? 0.032 : f === 'pinky' ? 0.024 : 0.03;
      const r = f === 'thumb' ? 0.0105 : 0.0095;
      base.add(capsule(r, len1, skin));
      const mid = joint(`${f}2${side}`, base, 0, -len1 - 0.012, 0);
      mid.add(capsule(r * 0.92, len1 * 0.75, skin));
      J[`${f}1${side}`] = base; J[`${f}2${side}`] = mid;
    }
  }
  // legs
  for (const [side, sx] of [['L', 1], ['R', -1]]) {
    const hp = J['hip' + side] = joint('hip' + side, hips, sx * hw, -0.04, 0);
    hp.add(capsule(F ? 0.07 : 0.072, 0.36, pants));
    const kn = J['knee' + side] = joint('knee' + side, hp, 0, -0.44, 0);
    kn.add(capsule(F ? 0.05 : 0.055, 0.36, pants));
    const an = J['ankle' + side] = joint('ankle' + side, kn, 0, -0.43, 0);
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.06, 0.24), shoe); foot.position.set(0, -0.03, 0.06); foot.castShadow = true; an.add(foot);
  }
  root.userData = { J, eyes, lipU, lipD, mouthG, mouthIn, teethM, faceG, kind, upper: 0.29, lower: 0.255 };
  root.traverse((o) => { if (o.isMesh) { o.castShadow = true; } });
  setFace(root, FACE0);
  return root;
}

// lips as tubes along a curve; rebuilt per frame (cheap: small geometry)
function lipGeo(pts, r) {
  const curve = new THREE.CatmullRomCurve3(pts);
  return new THREE.TubeGeometry(curve, 20, r, 6, false);
}
export function setFace(fig, f) {
  const { eyes, lipU, lipD, mouthIn, teethM } = fig.userData;
  for (const side of ['L', 'R']) {
    const e = eyes[side];
    const own = side === 'L';
    const lid = own ? f.lidL : f.lidR;
    e.look.rotation.y = (f.gazeX || 0) * 0.55; // + = toward figure's own left
    e.look.rotation.x = -(f.gazeY || 0) * 0.45;
    // upper lid: rotate down to close (open=1 → up)
    const op = Math.max(0, Math.min(1.3, lid));
    e.lidU.rotation.x = 0.2 - op * 0.75;
    e.lidD.rotation.x = -0.15 + Math.min(1, op) * 0.55;
    const inn = own ? f.browInL : f.browInR, out = own ? f.browOutL : f.browOutR;
    e.browP.position.y = 0.048 + ((inn + out) / 2) * 0.0035;
    e.brow.rotation.z = e.sx * (inn - out) * 0.06; // inner up → slant
  }
  const s = f.smile || 0, sl = (f.smileL || 0) + s, sr = (f.smileR || 0) + s;
  const w = 0.024 * (1 + (f.wide || 0) * 0.35 - (f.pucker || 0) * 0.35 + Math.max(0, s) * 0.12);
  const open = (f.open || 0) * 0.022;
  const thin = 1 - (f.press || 0) * 0.65;
  const up = (f.sneer || 0) * 0.006;
  const cyL = sl * 0.009, cyR = sr * 0.009;
  const z0 = 0, zc = -0.006 + (f.pucker || 0) * 0.006;
  const mid = (f.pucker || 0) * 0.008;
  const U = [new THREE.Vector3(-w, cyR, zc), new THREE.Vector3(-w * 0.45, 0.003 + up - Math.max(0, s) * 0.001, z0 + mid), new THREE.Vector3(0, 0.0045 + up, z0 + mid + 0.002), new THREE.Vector3(w * 0.45, 0.003 + up, z0 + mid), new THREE.Vector3(w, cyL, zc)];
  const dropMid = open + Math.max(0, s) * 0.0045 - Math.max(0, -s) * 0.003;
  const Dn = [new THREE.Vector3(-w, cyR - open * 0.2, zc), new THREE.Vector3(-w * 0.45, -0.004 - dropMid * 0.85, z0 + mid), new THREE.Vector3(0, -0.005 - dropMid, z0 + mid + 0.002), new THREE.Vector3(w * 0.45, -0.004 - dropMid * 0.85, z0 + mid), new THREE.Vector3(w, cyL - open * 0.2, zc)];
  lipU.geometry.dispose(); lipD.geometry.dispose();
  lipU.geometry = lipGeo(U, 0.0042 * thin); lipD.geometry = lipGeo(Dn, 0.0048 * thin);
  mouthIn.scale.set(w * 0.85, 0.0015 + open * 0.5 + Math.max(0, s) * 0.002 * (f.teeth || 0), 0.006);
  mouthIn.position.y = -dropMid * 0.5;
  teethM.visible = (f.teeth || 0) > 0.2 || open > 0.008;
  teethM.position.set(0, 0.0015, 0.001); teethM.scale.set((w / 0.015) * 0.5, 1, 1);
}

// ---------------- poses ----------------
export const REST = {
  shrugL: 0, shrugR: 0,
  ikL: [0.215, -0.29, 0.06, 1, -0.1, -0.6], ikR: [-0.215, -0.29, 0.06, -1, -0.1, -0.6],
  wristL: [0, 0, 0], wristR: [0, 0, 0],
  hipL: [0, 0, 2], hipR: [0, 0, -2],
  ...Object.fromEntries(['L', 'R'].flatMap((s) => ['index', 'middle', 'ring', 'pinky'].flatMap((f) => [[`${f}1${s}`, [-12, 0, 0]], [`${f}2${s}`, [-14, 0, 0]]]))),
};
const _v = () => new THREE.Vector3();
function solveArm(fig, side, ik) {
  const { J, upper: a, lower: b } = fig.userData;
  const sh = J['shoulder' + side], el = J['elbow' + side];
  const S = sh.position.clone(); // in chest space
  const T = new THREE.Vector3(ik[0], ik[1], ik[2]);
  const pole = new THREE.Vector3(ik[3] ?? (side === 'L' ? 1 : -1), ik[4] ?? -0.2, ik[5] ?? -0.6);
  const toT = T.clone().sub(S); let d = toT.length();
  d = Math.min(a + b - 1e-3, Math.max(Math.abs(a - b) + 1e-3, d));
  const dir = toT.normalize();
  const pp = pole.clone().sub(dir.clone().multiplyScalar(pole.dot(dir))); if (pp.lengthSq() < 1e-6) pp.set(0, 0, -1); pp.normalize();
  const cosA = (a * a + d * d - b * b) / (2 * a * d), sinA = Math.sqrt(Math.max(0, 1 - cosA * cosA));
  const u = dir.clone().multiplyScalar(cosA).add(pp.clone().multiplyScalar(sinA)).normalize(); // upper arm dir
  const E = S.clone().add(u.clone().multiplyScalar(a));
  const f = S.clone().add(dir.clone().multiplyScalar(d)).sub(E).normalize(); // forearm dir
  const cosE = Math.max(-1, Math.min(1, u.dot(f))); const flex = Math.acos(cosE);
  const wf = f.clone().sub(u.clone().multiplyScalar(f.dot(u))); if (wf.lengthSq() < 1e-8) wf.set(0, 0, 1); wf.normalize();
  const ey = u.clone().negate(), ez = wf, ex = _v().crossVectors(ey, ez).normalize();
  const m = new THREE.Matrix4().makeBasis(ex, ey, ez);
  sh.quaternion.setFromRotationMatrix(m);
  el.rotation.set(-flex, 0, 0);
}
export function applyPose(fig, pose) {
  const { J } = fig.userData;
  for (const k in J) {
    const v = (pose && pose[k]) || REST[k] || [0, 0, 0];
    if (!Array.isArray(v)) continue;
    if (k.startsWith('shoulder') || k.startsWith('elbow')) { if (pose && pose['ik' + k.slice(-1)]) continue; }
    J[k].rotation.set(v[0] * D, v[1] * D, v[2] * D);
  }
  for (const side of ['L', 'R']) { J['shoulder' + side].position.y = (fig.userData.shoulderY ?? 0.235) + ((pose && pose['shrug' + side]) || 0); }
  for (const side of ['L', 'R']) { const ik = pose && pose['ik' + side]; if (ik) solveArm(fig, side, ik); }
  if (pose && pose.root) fig.position.set(pose.root[0], pose.root[1], pose.root[2]); else fig.position.set(0, 0, 0);
  if (pose && pose.turn != null) fig.rotation.y = pose.turn * D; else fig.rotation.y = 0;
}
const lerp = (a, b, t) => a + (b - a) * t;
export function mixPose(a, b, t) {
  const out = {};
  const keys = new Set([...Object.keys(REST), ...Object.keys(a || {}), ...Object.keys(b || {})]);
  for (const k of keys) {
    if (k === 'face') continue;
    const va = (a && a[k]) ?? REST[k] ?? (k === 'turn' ? 0 : [0, 0, 0]);
    const vb = (b && b[k]) ?? REST[k] ?? (k === 'turn' ? 0 : [0, 0, 0]);
    out[k] = Array.isArray(va) ? va.map((x, i) => lerp(x, vb[i], t)) : lerp(va, vb, t);
  }
  const fa = { ...FACE0, ...((a && a.face) || {}) }, fb = { ...FACE0, ...((b && b.face) || {}) };
  out.face = Object.fromEntries(Object.keys(FACE0).map((k) => [k, lerp(fa[k], fb[k], t)]));
  return out;
}
// mirror helper: write a left-side value for the right side
export const M = ([x, y, z]) => [x, -y, -z];
