// The movement itself, built from code in millimetres in the look of a clean study model: a rhodium main plate
// carrying the going train — a mainspring barrel with its coiled spring, the centre, third and fourth wheels, the
// 15-tooth escape wheel rocking on a ruby-tipped pallet fork, and the balance wheel with its blued hairspring under
// a balance cock. Crown and stem at 145° wind the ratchet. update(th, ops) poses everything for fourth-wheel angle
// th (degrees; the small-seconds hand). Adjacent wheels alternate sign so every mesh turns against its neighbour.
import * as THREE from 'three';
import {W, balanceA, barrelA, centerA, escapeA, fourthA, palletA, thirdA} from './kin.js';

const V3 = THREE.Vector3;
const D2R = Math.PI / 180;
const smoother = (x) => {
  const u = Math.min(1, Math.max(0, x));
  return u * u * u * (u * (u * 6 - 15) + 10);
};
// positions from the mesh chain, module 0.09: pitch radii touch, so every pair meshes on its centre distance
const P = {
  center: [0, 0],
  barrel: [(4.05 * Math.cos(145 * D2R)).toFixed(3) * 1, 4.05 * Math.sin(145 * D2R)],
  third: [(3.06 * Math.cos(255 * D2R)).toFixed(3) * 1, 3.06 * Math.sin(255 * D2R)],
  fourth: [2.338, -2.117],
  escape: [4.069, -5.827],
  pallet: [1.062, -6.921],
  balance: [-2.696, -8.324],
};
const CW = 145 * D2R; // the winding line: crown and stem sit along the barrel's direction
const deg = (a) => a * D2R;

// ------------------------------------------------------------ geometry helpers
function gearGeo(teeth, rOut, rRoot, width, holeR = 0.3) {
  const sh = new THREE.Shape();
  for (let i = 0; i < teeth; i++) {
    const a0 = (i / teeth) * Math.PI * 2;
    const da = (Math.PI * 2) / teeth;
    const pts = [
      [rRoot, a0],
      [rRoot, a0 + da * 0.2],
      [rOut, a0 + da * 0.33],
      [rOut, a0 + da * 0.62],
      [rRoot, a0 + da * 0.75],
    ];
    pts.forEach(([r, a], k) => (i === 0 && k === 0 ? sh.moveTo(r * Math.cos(a), r * Math.sin(a)) : sh.lineTo(r * Math.cos(a), r * Math.sin(a))));
  }
  sh.closePath();
  if (holeR) {
    const h = new THREE.Path();
    h.absarc(0, 0, holeR, 0, Math.PI * 2, true);
    sh.holes.push(h);
  }
  const g = new THREE.ExtrudeGeometry(sh, {depth: width, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.08, bevelSegments: 1, curveSegments: 4});
  g.rotateX(-Math.PI / 2);
  g.computeVertexNormals();
  return g;
}
// an extruded flat shape: drawn in (x, z) as given, extruded upward by depth
function flatGeo(pts, depth, r = 1.2) {
  const sh = new THREE.Shape();
  const n = pts.length;
  for (let i = 0; i < n; i++) {
    const [x, z] = pts[i];
    const [xn, zn] = pts[(i + 1) % n];
    const mx = (x + xn) / 2;
    const mz = (z + zn) / 2;
    if (i === 0) sh.moveTo((x + mx) / 2, (z + mz) / 2);
    sh.quadraticCurveTo(x, z, mx, mz);
  }
  sh.closePath();
  const g = new THREE.ExtrudeGeometry(sh, {depth, bevelEnabled: true, bevelThickness: 0.12, bevelSize: 0.12, bevelSegments: 1, curveSegments: 8});
  g.rotateX(-Math.PI / 2);
  g.computeVertexNormals();
  return g;
}
// a flat Archimedean spiral of round wire: the hairspring, and (fat and flat) the mainspring
function spiralGeo(rIn, rOut, turns, wire, seg = 420) {
  const pts = [];
  for (let i = 0; i <= seg; i++) {
    const u = i / seg;
    const a = u * turns * Math.PI * 2;
    const r = rIn + (rOut - rIn) * u;
    pts.push(new V3(Math.cos(a) * r, 0, Math.sin(a) * r));
  }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), seg, wire, 8, false);
}

export function buildEngine(opts = {}) {
  const root = new THREE.Group();
  const M = {
    plate: new THREE.MeshStandardMaterial({color: '#a9acb2', roughness: 0.42, metalness: 0.85}),
    bridge: new THREE.MeshStandardMaterial({color: '#c3c6cb', roughness: 0.3, metalness: 0.9}),
    brass: new THREE.MeshStandardMaterial({color: '#c9a24d', roughness: 0.34, metalness: 0.92}),
    steel: new THREE.MeshStandardMaterial({color: '#c9cbd0', roughness: 0.24, metalness: 0.96}),
    black: new THREE.MeshStandardMaterial({color: '#232529', roughness: 0.5, metalness: 0.6}),
    red: new THREE.MeshStandardMaterial({color: '#d6182b', roughness: 0.4, metalness: 0.2}),
    ruby: new THREE.MeshStandardMaterial({color: '#b8133a', roughness: 0.18, metalness: 0.35, emissive: '#5c0718', emissiveIntensity: 0.5}),
    blued: new THREE.MeshStandardMaterial({color: '#2c55b8', roughness: 0.28, metalness: 0.85}),
    glass: new THREE.MeshPhysicalMaterial({color: '#ffffff', roughness: 0.05, metalness: 0, transparent: true, opacity: 0.16, transmission: 0.6, thickness: 0.5}),
  };
  const glassOpacity = 0.16;
  const add = (g, geo, mat, shadow = true) => {
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = shadow;
    m.receiveShadow = true;
    g.add(m);
    return m;
  };
  const cyl = (r, h, mat) => new THREE.CylinderGeometry(r, r, h, 28);
  // a wheel with its arbor: pitch radius from the module, posed by angle with the mesh sign applied
  const wheels = {};
  const wheel = (name, [x, z], teeth, pitchR, y, mat, sign) => {
    const g = new THREE.Group();
    root.add(g);
    g.position.set(x, 0, z);
    const t = W.teeth[teeth];
    add(g, gearGeo(t, pitchR * 1.06, pitchR * 0.92, 0.5), mat).position.y = y;
    add(g, cyl(0.3, 3.6, M.steel)).position.y = 4.2;
    wheels[name] = {g, sign};
    return g;
  };

  // ------------------------------------------------------------ main plate
  const plateG = new THREE.Group();
  root.add(plateG);
  add(plateG, cyl(18, 2.4, M.plate)).position.y = 1.2;
  add(plateG, cyl(17.4, 0.5, M.black)).position.y = -0.15;

  // ------------------------------------------------------------ the barrel: drum, teeth, coiled mainspring, ratchet
  const barrelG = new THREE.Group();
  root.add(barrelG);
  barrelG.position.set(P.barrel[0], 0, P.barrel[1]);
  const drum = add(barrelG, cyl(4.35, 2.8, M.glass), M.glass, false);
  drum.position.y = 4.8;
  add(barrelG, gearGeo(80, 3.83, 3.32, 0.6), M.brass).position.y = 5.2;
  add(barrelG, cyl(4.1, 0.5, M.black)).position.y = 6.25;
  const spring = add(barrelG, spiralGeo(0.95, 3.55, 6, 0.34), M.blued);
  spring.scale.y = 2.6;
  spring.position.y = 4.8;
  add(barrelG, cyl(0.85, 4.4, M.steel)).position.y = 4.6;
  add(barrelG, gearGeo(48, 2.55, 2.35, 0.5), M.steel).position.y = 6.75;
  wheels.barrel = {g: barrelG, sign: 1};

  // ------------------------------------------------------------ the going train
  wheel('center', P.center, 'center', 2.7, 3.4, M.brass, -1);
  add(root, cyl(0.45, 1.8, M.steel)).position.set(P.center[0], 5.4, P.center[1]);
  wheel('third', P.third, 'third', 2.88, 5.2, M.brass, 1);
  wheel('fourth', P.fourth, 'fourth', 3.78, 3.4, M.brass, -1);
  add(root, cyl(0.36, 1.8, M.steel)).position.set(P.fourth[0], 5.4, P.fourth[1]);
  // the escape wheel: 15 club teeth, steel, light
  const escapeG = new THREE.Group();
  root.add(escapeG);
  escapeG.position.set(P.escape[0], 0, P.escape[1]);
  add(escapeG, gearGeo(15, 2.12, 1.38, 0.4, 0.22), M.steel).position.y = 5.0;
  add(escapeG, cyl(0.26, 3.6, M.steel)).position.y = 4.2;
  add(root, cyl(0.315, 1.6, M.steel)).position.set(P.escape[0], 3.4, P.escape[1]);

  // ------------------------------------------------------------ the pallet fork and its two rubies
  const palletG = new THREE.Group();
  root.add(palletG);
  const palDir = Math.atan2(P.balance[1] - P.pallet[1], P.balance[0] - P.pallet[0]);
  palletG.position.set(P.pallet[0], 5.0, P.pallet[1]);
  palletG.rotation.y = -palDir;
  const fork = new THREE.Group();
  palletG.add(fork);
  add(fork, new THREE.BoxGeometry(3.1, 0.5, 0.75), M.steel).position.x = -1.2;
  add(fork, new THREE.BoxGeometry(0.8, 0.8, 2.1), M.steel).position.set(-2.5, 0, 0);
  const pal1 = add(fork, new THREE.BoxGeometry(1.15, 0.55, 0.5), M.ruby);
  pal1.position.set(-2.6, 0, -0.85);
  pal1.rotation.y = 0.42;
  const pal2 = add(fork, new THREE.BoxGeometry(1.15, 0.55, 0.5), M.ruby);
  pal2.position.set(-1.85, 0, 0.95);
  pal2.rotation.y = -0.42;
  add(fork, new THREE.BoxGeometry(0.75, 0.42, 1.7), M.steel).position.set(0.85, 0, 0);
  add(fork, cyl(0.09, 1.4, M.steel)).rotation.x = Math.PI / 2;
  add(root, cyl(0.4, 1.2, M.ruby)).position.set(P.pallet[0], 6.1, P.pallet[1]);

  // ------------------------------------------------------------ the balance: rim, spokes, screws, roller, hairspring
  const balanceG = new THREE.Group();
  root.add(balanceG);
  balanceG.position.set(P.balance[0], 0, P.balance[1]);
  add(balanceG, cyl(0.35, 4.2, M.steel)).position.y = 6.4;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(5.2, 0.55, 14, 56), M.brass);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 6.9;
  rim.castShadow = true;
  balanceG.add(rim);
  const spoke = (a) => {
    const s = add(balanceG, new THREE.BoxGeometry(10.4, 0.42, 0.7), M.brass);
    s.position.y = 6.9;
    s.rotation.y = a;
  };
  spoke(0.5);
  spoke(0.5 + Math.PI / 2);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const s = add(balanceG, cyl(0.34, 0.5, M.steel));
    s.position.set(Math.cos(a) * 5.2, 6.9, Math.sin(a) * 5.2);
    s.rotation.z = Math.PI / 2;
    s.rotation.y = -a;
  }
  const roller = add(balanceG, cyl(0.6, 0.3, M.ruby));
  roller.position.y = 5.0;
  add(balanceG, new THREE.BoxGeometry(0.24, 0.24, 0.7), M.steel).position.set(0, 5.0, 0.5);
  const hair = add(balanceG, spiralGeo(1.1, 3.9, 5.5, 0.06), M.blued);
  hair.position.y = 7.45;

  // ------------------------------------------------------------ bridges: barrel bridge, train bridge, balance cock
  const bridgesG = new THREE.Group();
  root.add(bridgesG);
  const jewel = (x, z, y) => add(bridgesG, cyl(0.5, 0.32, M.ruby)).position.set(x, y, z);
  const screw = (x, z, y) => {
    const s = add(bridgesG, cyl(0.55, 0.3, M.steel));
    s.position.set(x, y, z);
    add(bridgesG, new THREE.BoxGeometry(0.7, 0.1, 0.12), M.black).position.set(x, y + 0.18, z);
  };
  add(bridgesG, flatGeo([[-8.8, -0.9], [2.2, -0.9], [2.2, 6.9], [-8.8, 6.9]], 0.8), M.bridge).position.y = 5.8;
  add(bridgesG, flatGeo([[-3.2, -9.3], [8.2, -9.3], [8.2, -1.1], [-3.2, -1.1]], 0.8), M.bridge).position.y = 5.8;
  jewel(0, 0, 6.7);
  jewel(P.third[0], P.third[1], 6.7);
  jewel(P.fourth[0], P.fourth[1], 6.7);
  jewel(P.escape[0], P.escape[1], 6.7);
  screw(-7.9, 6.0, 6.75);
  screw(1.3, -8.4, 6.75);
  screw(7.3, -8.4, 6.75);
  const cockG = new THREE.Group();
  root.add(cockG);
  const armLen = 11;
  const cockAng = 215 * D2R;
  const arm = add(cockG, new THREE.BoxGeometry(armLen, 0.7, 2.5), M.bridge);
  const [ax, az] = P.balance;
  arm.position.set(ax + (Math.cos(cockAng) * armLen) / 2, 8.0, az + (Math.sin(cockAng) * armLen) / 2);
  arm.rotation.y = -cockAng;
  add(cockG, cyl(2.3, 0.7, M.bridge)).position.set(ax, 8.0, az);
  add(cockG, cyl(0.5, 0.3, M.ruby)).position.set(ax, 8.45, az);
  screw(-13.2, -11.6, 8.45);

  // ------------------------------------------------------------ hands: small seconds on the fourth, minutes on the centre
  const handsG = new THREE.Group();
  root.add(handsG);
  const secHand = new THREE.Group();
  handsG.add(secHand);
  secHand.position.set(P.fourth[0], 6.6, P.fourth[1]);
  add(secHand, new THREE.BoxGeometry(4.4, 0.16, 0.34), M.blued).position.x = 1.7;
  add(secHand, cyl(0.42, 0.35, M.steel)).position.y = 0.1;
  const minHand = new THREE.Group();
  handsG.add(minHand);
  minHand.position.set(0, 7.0, 0);
  add(minHand, new THREE.BoxGeometry(9.6, 0.16, 0.5), M.blued).position.x = 3.4;
  add(minHand, new THREE.BoxGeometry(2.4, 0.16, 0.8), M.blued).position.x = -1.2;
  add(minHand, cyl(0.5, 0.35, M.steel)).position.y = 0.1;

  // ------------------------------------------------------------ crown, stem, crown wheel
  const crownG = new THREE.Group();
  root.add(crownG);
  const stem = add(crownG, new THREE.CylinderGeometry(0.32, 0.32, 4.6, 12), M.steel);
  stem.rotation.z = Math.PI / 2;
  stem.position.set(20.2, 4.6, 0);
  const crown = add(crownG, new THREE.CylinderGeometry(2.3, 2.3, 2.6, 24), M.steel);
  crown.rotation.z = Math.PI / 2;
  crown.position.set(23.4, 4.6, 0);
  const knurl = new THREE.Mesh(new THREE.CylinderGeometry(2.45, 2.45, 2.2, 24, 1, true), M.steel);
  knurl.rotation.z = Math.PI / 2;
  knurl.position.set(23.4, 4.6, 0);
  crownG.add(knurl);
  add(crownG, cyl(0.32, 3.4, M.steel)).rotation.z = Math.PI / 2;
  const crownWheel = add(crownG, gearGeo(36, 1.95, 1.78, 0.45), M.steel);
  crownWheel.position.set(-7.0, 6.75, 4.9);

  // ------------------------------------------------------------ the red arrow beside the barrel
  const arrow = new THREE.Group();
  root.add(arrow);
  const shaftA = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 2.6, 10), M.red);
  shaftA.position.y = -0.5;
  const tipA = new THREE.Mesh(new THREE.ConeGeometry(0.62, 1.4, 14), M.red);
  tipA.position.y = 1.2;
  arrow.add(shaftA, tipA);
  arrow.position.set(P.barrel[0] - 5.6, 5.2, P.barrel[1] + 4.6);
  arrow.rotation.z = -0.5;
  arrow.renderOrder = 5;

  // cutaway: 'glass' (see into the barrel), 'solid' (opaque drum), 'section' (everything past the plane cut away)
  const CLIP = new THREE.Plane(new V3(0, 0, -1), 0);
  const ghostMats = new Map(
    Object.values(M).map((m) => {
      const g = m.clone();
      g.transparent = true;
      g.depthWrite = false;
      return [m, g];
    }),
  );
  root.traverse((m) => m.isMesh && (m.userData.mat0 = m.material));
  const ghosted = new Set();
  let cap = null;
  const helpers = [];
  if (opts.caps) {
    const inc = THREE.IncrementWrapStencilOp;
    const dec = THREE.DecrementWrapStencilOp;
    const count = (side, op) =>
      new THREE.MeshBasicMaterial({side, colorWrite: false, depthWrite: false, depthTest: false, stencilWrite: true, stencilFunc: THREE.AlwaysStencilFunc, stencilFail: op, stencilZFail: op, stencilZPass: op, clippingPlanes: [CLIP]});
    helpers.push(count(THREE.BackSide, inc), count(THREE.FrontSide, dec));
    const solid = new Set(Object.values(M).filter((m) => m !== M.glass));
    const parts = [];
    root.traverse((m) => m.isMesh && solid.has(m.material) && parts.push(m));
    for (const m of parts) {
      for (const mat of helpers) {
        const h = new THREE.Mesh(m.geometry, mat);
        h.renderOrder = 1;
        m.add(h);
      }
    }
    const rep = THREE.ReplaceStencilOp;
    cap = new THREE.Mesh(
      new THREE.PlaneGeometry(1.2, 1.2),
      new THREE.MeshStandardMaterial({color: opts.caps, roughness: 0.55, metalness: 0, side: THREE.DoubleSide, stencilWrite: true, stencilRef: 0, stencilFunc: THREE.NotEqualStencilFunc, stencilFail: rep, stencilZFail: rep, stencilZPass: rep}),
    );
    cap.renderOrder = 1.1;
    cap.onAfterRender = (r) => r.clearStencil();
    for (const mat of [...helpers, cap.material]) mat.visible = false;
  }
  const C0 = new V3(0, 0.002, 0);
  const placeCap = () => {
    if (!cap) return;
    cap.position.copy(C0).addScaledVector(CLIP.normal, -CLIP.constant * 0.001);
    cap.quaternion.setFromUnitVectors(new V3(0, 0, 1), new V3().copy(CLIP.normal).negate());
  };

  const clipMats = () => [...Object.values(M), ...ghostMats.values()];
  let cutNow = 'glass';
  const setCut = (mode, zWorld = 0) => {
    CLIP.constant = -zWorld;
    placeCap();
    if (mode === cutNow) return;
    cutNow = mode;
    for (const m of clipMats()) {
      m.clippingPlanes = mode === 'section' ? [CLIP] : null;
      m.needsUpdate = true;
    }
    if (cap) for (const mat of [...helpers, cap.material]) mat.visible = mode === 'section';
    M.glass.opacity = mode === 'solid' ? 0.95 : glassOpacity;
    M.glass.depthWrite = mode === 'solid';
    M.glass.transmission = mode === 'solid' ? 0 : 0.6;
  };
  const setRefract = (on) => {
    M.glass.transmission = cutNow === 'solid' ? 0 : on ? 0.6 : 0;
    M.glass.opacity = cutNow === 'solid' ? 0.95 : on ? glassOpacity : 0.08;
  };

  /** ops: arrows, solo (0: the escapement alone, -1: all), explode (0..1), wind (0..1), tick (a beat flash 0..1) */
  const update = (th, ops = {}) => {
    for (const m of ghosted) m.material = m.userData.mat0;
    ghosted.clear();
    const all = (ops.solo ?? -1) < 0;
    const aRest = all ? 1 : 1 - Math.min(1, Math.max(0, ops.fade ?? 1));
    const ex = ops.explode ?? 0;
    const lay = (a) => smoother((ex - a) / 0.45);
    const ePlate = lay(0);
    const DPlate = -26 * ePlate;
    const DBarrel = 12 * lay(0.15);
    const DTrain = 26 * lay(0.3);
    const DBridges = 44 * lay(0.45);
    const DBalance = 52 * lay(0.58);
    const DCock = 62 * lay(0.7);
    const DHands = 34 * lay(0.55);
    const DCrown = 26 * lay(0.4);
    plateG.position.y = DPlate;
    barrelG.position.y = DBarrel;
    balanceG.position.y = DBalance;
    cockG.position.y = DCock;
    bridgesG.position.y = DBridges;
    handsG.position.y = DHands;
    crownG.position.x = DCrown;

    // every wheel posed at its own angle, alternating sign so each mesh turns against its neighbour
    wheels.barrel.g.rotation.y = barrelA(th) * D2R;
    wheels.center.g.rotation.y = -centerA(th) * D2R;
    wheels.third.g.rotation.y = thirdA(th) * D2R;
    wheels.fourth.g.rotation.y = -fourthA(th) * D2R;
    escapeG.rotation.y = escapeA(th) * D2R;
    fork.rotation.y = palletA(th) * D2R;
    balanceG.rotation.y = balanceA(th) * D2R;
    hair.scale.setScalar(1 + 0.05 * Math.sin(Math.PI * th));
    const wind = ops.wind ?? 0;
    crownWheel.rotation.y = -wind * 3 * 6 * D2R;

    const arrowsOn = ops.arrows ?? 1;
    const tick = ops.tick ?? 0;
    arrow.scale.setScalar((arrowsOn * (0.85 + 0.35 * tick)).toFixed(3) * 1);
    arrow.visible = arrowsOn > 0.05 && ex <= 0.01;
    M.ruby.emissiveIntensity = 0.5 + 1.6 * tick;

    // solo: the escapement alone (plate, train, barrel, hands, crown, bridges fade away)
    const rest = [plateG, barrelG, handsG, crownG, bridgesG, wheels.center.g, wheels.third.g, wheels.fourth.g];
    for (const o of rest) o.visible = all || aRest > 0.001;
    if (!all && aRest > 0.001) {
      for (const [m, g] of ghostMats) g.opacity = (m.transparent ? m.opacity : 1) * aRest;
      for (const o of rest) {
        o.traverse((m) => {
          if (m.isMesh && ghostMats.has(m.userData.mat0)) {
            m.material = ghostMats.get(m.userData.mat0);
            ghosted.add(m);
          }
        });
      }
    }
  };
  root.scale.setScalar(0.001);
  return {root, update, M, wheels, balanceG, cockG, escapeG, palletG, barrelG, bridgesG, handsG, crownG, plateG, P, setCut, setRefract, CLIP, cap, W};
}
