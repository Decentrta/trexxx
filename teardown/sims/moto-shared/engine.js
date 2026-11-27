// The single itself, built from code in millimetres in the look of a clean study model: a gloss-black crankcase with
// a finned air-cooled barrel over a glass liner holding the charge, a polished piston and black rod on a built-up
// crank with two counterweighted webs, an SOHC head with two valves under coil springs and a bucket-lifting
// camshaft, the cam chain climbing to its 30-tooth sprocket from the 15-tooth crank sprocket, a carburettor bell on
// the intake, a header off the exhaust port, the ignition rotor on the left of the crank, and red overlay arrows.
// update(th, ops) poses everything for crank angle th (degrees).
import * as THREE from 'three';
import {chargeOf, E, liftEx, liftIn, piston, pressure, VALVE} from './kin.js';

const V3 = THREE.Vector3;
const D2R = Math.PI / 180;
const DECK = E.deck;
const CAM_Y = DECK + 69;
const CHAIN_Z = 78;
const LIFT = VALVE.lift;
const smoother = (x) => {
  const u = Math.min(1, Math.max(0, x));
  return u * u * u * (u * (u * 6 - 15) + 10);
};

// ------------------------------------------------------------ geometry helpers
function gearGeo(teeth, rOut, rRoot, width, holeR = 0) {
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
  const g = new THREE.ExtrudeGeometry(sh, {depth: width, bevelEnabled: true, bevelThickness: 1, bevelSize: 0.8, bevelSegments: 1, curveSegments: 4});
  g.translate(0, 0, -width / 2);
  g.computeVertexNormals();
  return g;
}
function helixGeo(r, wire, turns, len, seg = 200) {
  const pts = [];
  for (let i = 0; i <= seg; i++) {
    const u = i / seg;
    const a = u * turns * Math.PI * 2;
    pts.push(new V3(Math.cos(a) * r, u * len, Math.sin(a) * r));
  }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), seg, wire, 8, false);
}
// a crank web: the main boss, the pin boss and a counterweight sector opposite the pin, in the XY plane
function webGeo(thick) {
  const sh = new THREE.Shape();
  const R = 46;
  sh.moveTo(-R * Math.sin(1.02), -R * Math.cos(1.02));
  sh.absarc(0, 0, R, -Math.PI / 2 - 1.02, -Math.PI / 2 + 1.02, false);
  sh.lineTo(13, 12);
  sh.absarc(0, E.r, 16, 0, Math.PI, false);
  sh.lineTo(-13, 12);
  sh.closePath();
  const g = new THREE.ExtrudeGeometry(sh, {depth: thick, bevelEnabled: true, bevelThickness: 1.5, bevelSize: 1.5, bevelSegments: 2, curveSegments: 28});
  g.translate(0, 0, -thick / 2);
  return g;
}
// the crankcase side profile: a rounded block with the crank bore
function caseGeo(thick) {
  const sh = new THREE.Shape();
  sh.moveTo(-72, -112);
  sh.lineTo(72, -112);
  sh.lineTo(72, 24);
  sh.quadraticCurveTo(72, 32, 62, 32);
  sh.lineTo(-62, 32);
  sh.quadraticCurveTo(-72, 32, -72, 24);
  sh.closePath();
  const hole = new THREE.Path();
  hole.absarc(0, 0, 48.5, 0, Math.PI * 2, true);
  sh.holes.push(hole);
  const g = new THREE.ExtrudeGeometry(sh, {depth: thick, bevelEnabled: true, bevelThickness: 2, bevelSize: 2, bevelSegments: 2, curveSegments: 28});
  g.translate(0, 0, -thick / 2);
  return g;
}
function plateGeo(thick) {
  const sh = new THREE.Shape();
  sh.moveTo(-66, -112);
  sh.lineTo(66, -112);
  sh.lineTo(66, 30);
  sh.lineTo(-66, 30);
  sh.closePath();
  const hole = new THREE.Path();
  hole.absarc(0, 0, 17, 0, Math.PI * 2, true);
  sh.holes.push(hole);
  const g = new THREE.ExtrudeGeometry(sh, {depth: thick, bevelEnabled: true, bevelThickness: 1.5, bevelSize: 1.5, bevelSegments: 1, curveSegments: 24});
  g.translate(0, 0, -thick / 2);
  return g;
}
// the case's top deck: a rectangle with a wide round hole the crank webs swing through
function topGeo(thick) {
  const sh = new THREE.Shape();
  sh.moveTo(-64, -44);
  sh.lineTo(64, -44);
  sh.lineTo(64, 44);
  sh.lineTo(-64, 44);
  sh.closePath();
  const hole = new THREE.Path();
  hole.absarc(0, 0, 51, 0, Math.PI * 2, true);
  sh.holes.push(hole);
  const g = new THREE.ExtrudeGeometry(sh, {depth: thick, bevelEnabled: true, bevelThickness: 1.5, bevelSize: 1.5, bevelSegments: 1, curveSegments: 32});
  g.translate(0, 0, -thick / 2);
  g.rotateX(-Math.PI / 2);
  return g;
}
// the finned barrel: up the outside past nine fins to the head spigot, back down the bore wall
function barrelGeo() {
  const p = [];
  const P = (r, y) => p.push(new THREE.Vector2(r, y));
  P(45, 50);
  P(45, 55);
  const R = [52, 57, 61, 63, 62, 59, 56, 53, 51];
  for (let k = 0; k < 9; k++) {
    const y = 58 + k * 7.6;
    P(42, y - 1.4);
    P(R[k], y + 1.2);
    P(R[k] - 0.8, y + 2.4);
    P(42, y + 4);
  }
  P(42, 129);
  P(36, 132);
  P(31, 132.5);
  P(31, DECK);
  P(28.4, DECK);
  P(28.4, 50);
  const g = new THREE.LatheGeometry(p, 64);
  g.computeVertexNormals();
  return g;
}

/** opts.caps: a colour; with a section on, the cut gets a flat face of it wherever it passes through a solid. */
export function buildEngine(opts = {}) {
  const root = new THREE.Group();
  const M = {
    black: new THREE.MeshPhysicalMaterial({color: '#141518', roughness: 0.3, metalness: 0.2, clearcoat: 0.7, clearcoatRoughness: 0.18}),
    blackMatte: new THREE.MeshPhysicalMaterial({color: '#1b1c1f', roughness: 0.55, metalness: 0.15, clearcoat: 0.25}),
    steel: new THREE.MeshStandardMaterial({color: '#cfd2d6', roughness: 0.22, metalness: 1}),
    alu: new THREE.MeshStandardMaterial({color: '#d9dbdf', roughness: 0.3, metalness: 0.85}),
    bronze: new THREE.MeshStandardMaterial({color: '#b98a55', roughness: 0.3, metalness: 0.9}),
    ceramic: new THREE.MeshPhysicalMaterial({color: '#f3f0ea', roughness: 0.35, metalness: 0, clearcoat: 0.6}),
    glass: new THREE.MeshPhysicalMaterial({color: '#ffffff', roughness: 0.05, metalness: 0, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 1.6}),
    red: new THREE.MeshBasicMaterial({color: '#e3172c', transparent: true, opacity: 0.9, depthWrite: false}),
  };
  const add = (parent, geo, mat, cast = true) => {
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = cast;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  };

  // ------------------------------------------------------------ crankcase: body, end plates, top deck, sump
  const caseG = new THREE.Group();
  root.add(caseG);
  const bodyC = add(caseG, caseGeo(88), M.black);
  bodyC.position.z = -2;
  for (const z of [-48, 44]) {
    const pl = add(caseG, plateGeo(12), M.black);
    pl.position.z = z;
  }
  const top = add(caseG, topGeo(14), M.black);
  top.position.y = 32;
  const sump = new THREE.Group();
  root.add(sump);
  add(sump, new THREE.BoxGeometry(148, 34, 100), M.blackMatte).position.y = -100;
  add(sump, new THREE.BoxGeometry(160, 10, 112), M.black).position.y = -83;
  add(sump, new THREE.CylinderGeometry(7, 7, 6, 6), M.steel).position.set(40, -118, 30);

  // ------------------------------------------------------------ barrel: fins, glass liner
  const barrel = new THREE.Group();
  root.add(barrel);
  add(barrel, barrelGeo(), M.blackMatte);
  const liner = add(barrel, new THREE.CylinderGeometry(E.bore / 2 + 1.5, E.bore / 2 + 1.5, DECK - 50, 48, 1, true), M.glass, false);
  liner.position.y = 50 + (DECK - 50) / 2;
  liner.renderOrder = 3;
  for (const y of [50, DECK]) {
    const ring = add(barrel, new THREE.TorusGeometry(E.bore / 2 + 2.5, 2.6, 10, 48), M.black);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = y;
  }
  // head nuts on four short studs standing on the barrel's deck face
  for (const [x, z] of [[-38, -34], [38, -34], [-38, 34], [38, 34]]) {
    add(barrel, new THREE.CylinderGeometry(3, 3, 10, 10), M.steel).position.set(x, DECK + 4, z);
    const nut = add(barrel, new THREE.CylinderGeometry(7, 7, 6, 6), M.steel);
    nut.position.set(x, DECK + 11, z);
    nut.rotation.x = Math.PI / 4;
  }

  // ------------------------------------------------------------ the charge: a column of gas between crown and deck
  const charge = new THREE.Mesh(new THREE.CylinderGeometry(E.bore / 2 - 1, E.bore / 2 - 1, 1, 40), new THREE.MeshBasicMaterial({color: '#4a90e2', transparent: true, opacity: 0.35, depthWrite: false}));
  charge.renderOrder = 2;
  root.add(charge);

  // ------------------------------------------------------------ piston and rod
  const pistonG = new THREE.Group();
  root.add(pistonG);
  const body2 = add(pistonG, new THREE.CylinderGeometry(E.bore / 2 - 1.5, E.bore / 2 - 1.5, 32, 48), M.alu);
  body2.position.y = -1;
  for (let k = 0; k < 2; k++) {
    const r = add(pistonG, new THREE.TorusGeometry(E.bore / 2 - 1.2, 1.5, 8, 48), M.blackMatte);
    r.rotation.x = Math.PI / 2;
    r.position.y = 9 - k * 6;
  }
  const pinM = add(pistonG, new THREE.CylinderGeometry(8, 8, 36, 16), M.steel);
  pinM.rotation.x = Math.PI / 2;
  const rod = new THREE.Group();
  root.add(rod);
  const beam = add(rod, new THREE.BoxGeometry(12, 1, 9), M.black);
  const big = add(rod, new THREE.CylinderGeometry(20, 20, 15, 32), M.black);
  big.rotation.x = Math.PI / 2;
  const small = add(rod, new THREE.CylinderGeometry(12, 12, 15, 24), M.black);
  small.rotation.x = Math.PI / 2;

  // ------------------------------------------------------------ crankshaft: webs, pin, journals, shafts, sprocket, rotor
  const crank = new THREE.Group();
  root.add(crank);
  for (const z of [-14, 14]) {
    const w = add(crank, webGeo(11), M.black);
    w.position.z = z;
  }
  const cpin = add(crank, new THREE.CylinderGeometry(11, 11, 17, 28), M.steel);
  cpin.rotation.x = Math.PI / 2;
  cpin.position.y = E.r;
  for (const z of [-26, 26]) {
    const j = add(crank, new THREE.CylinderGeometry(11, 11, 14, 28), M.steel);
    j.rotation.x = Math.PI / 2;
    j.position.z = z;
  }
  for (const [z0, z1] of [[-33, -80], [33, 80]]) {
    const s = add(crank, new THREE.CylinderGeometry(9, 9, z1 - z0, 20), M.steel);
    s.rotation.x = Math.PI / 2;
    s.position.z = (z0 + z1) / 2;
  }
  const crankSprocket = add(crank, gearGeo(15, 17.5, 14, 9, 5), M.black);
  crankSprocket.position.z = CHAIN_Z;
  // the ignition rotor on the left shaft
  const rotor = add(crank, new THREE.CylinderGeometry(36, 36, 20, 48), M.black);
  rotor.rotation.x = Math.PI / 2;
  rotor.position.z = -68;
  const rim = add(crank, new THREE.TorusGeometry(36.5, 3, 8, 48), M.alu);
  rim.position.z = -68;
  // a timing mark on the rotor rim, lit red
  const mark = new THREE.Mesh(new THREE.BoxGeometry(4, 8, 4), M.red);
  mark.position.set(0, 34, -68);
  crank.add(mark);

  // ------------------------------------------------------------ head: flange, block, chamber, valves, plug, ports
  const head = new THREE.Group();
  root.add(head);
  const flange = add(head, new THREE.CylinderGeometry(46, 46, 8, 48), M.black);
  flange.position.y = DECK + 4;
  const block = add(head, new THREE.BoxGeometry(84, 36, 96), M.black);
  block.position.y = DECK + 26;
  // the chamber: a shallow dome hanging under the block, dark inside
  const dome = add(
    head,
    new THREE.SphereGeometry(24, 32, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2),
    new THREE.MeshStandardMaterial({color: '#2a2c30', roughness: 0.5, metalness: 0.3, side: THREE.BackSide}),
  );
  dome.scale.y = 0.3;
  dome.position.y = DECK + 8;
  dome.renderOrder = 1;
  const valves = [
    {z: -12, kind: 'in', disc: 15},
    {z: 12, kind: 'ex', disc: 13.5},
  ].map((v) => {
    const vg = new THREE.Group();
    head.add(vg);
    vg.position.z = v.z;
    const stem = add(vg, new THREE.CylinderGeometry(3.2, 3.2, 56, 12), M.steel);
    stem.position.y = DECK + 22;
    const disc = add(vg, new THREE.CylinderGeometry(v.disc, 6, 6, 28), M.steel);
    disc.position.y = DECK - 4;
    const bucket = add(vg, new THREE.CylinderGeometry(14, 14, 12, 28), M.steel);
    bucket.position.y = DECK + 50;
    const spring = new THREE.Group();
    head.add(spring);
    spring.position.set(0, DECK + 26, v.z);
    add(spring, helixGeo(10.5, 2, 8, 26), M.steel);
    add(spring, helixGeo(7, 1.4, 10, 26), M.bronze);
    const ret = add(vg, new THREE.CylinderGeometry(13, 13, 3.5, 24), M.black);
    ret.position.y = DECK + 41;
    return {...v, vg, spring};
  });
  // spark plug, entering from the top between the cam and the exhaust port, leaning forward
  const plug = new THREE.Group();
  head.add(plug);
  plug.position.set(0, DECK + 34, 30);
  plug.rotation.x = -0.5;
  add(plug, new THREE.CylinderGeometry(6, 6, 34, 16), M.ceramic).position.y = 24;
  add(plug, new THREE.CylinderGeometry(8, 8, 9, 6), M.steel).position.y = 5;
  add(plug, new THREE.CylinderGeometry(2, 2, 8, 8), M.steel).position.y = 43;
  // intake: a bell mouth on a short bend out of the rear port
  const inPts = [new V3(0, DECK + 20, -46), new V3(0, DECK + 22, -62), new V3(0, DECK + 18, -74)];
  add(head, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(inPts), 20, 13, 18, false), M.black);
  const bell = add(head, new THREE.CylinderGeometry(17, 12, 12, 28, 1, true), M.alu, false);
  bell.rotation.x = Math.PI / 2;
  bell.position.set(0, DECK + 18, -84);
  // exhaust: a header curving out of the front port and down
  const exPts = [new V3(0, DECK + 20, 46), new V3(0, DECK + 24, 62), new V3(0, DECK + 18, 78), new V3(0, DECK - 6, 92), new V3(0, DECK - 44, 98), new V3(0, DECK - 84, 96)];
  add(head, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(exPts), 40, 12, 18, false), M.black);
  add(head, new THREE.TorusGeometry(20, 12, 12, 28), M.black).position.set(0, DECK + 30, 40);

  // ------------------------------------------------------------ cam cover and camshaft
  const cover = new THREE.Group();
  root.add(cover);
  add(cover, new THREE.BoxGeometry(76, 46, 118), M.black).position.y = DECK + 69;
  add(cover, new THREE.BoxGeometry(84, 6, 126), M.blackMatte).position.y = DECK + 45;
  add(cover, new THREE.CylinderGeometry(9, 9, 4, 20), M.alu).position.set(0, DECK + 93, -30);
  const cam = new THREE.Group();
  root.add(cam);
  const shaft = add(cam, new THREE.CylinderGeometry(7, 7, 124, 20), M.steel);
  shaft.rotation.x = Math.PI / 2;
  shaft.position.z = 19;
  const camSprocket = add(cam, gearGeo(30, 33, 29.5, 9, 8), M.black);
  camSprocket.position.z = CHAIN_Z;
  for (const z of [-36, 44]) {
    add(cam, new THREE.CylinderGeometry(11, 11, 10, 20), M.black).position.set(0, 0, z);
  }
  const lobes = valves.map((v) => {
    const lg = new THREE.Group();
    lg.position.set(0, 0, v.z);
    cam.add(lg);
    const sh = new THREE.Shape();
    sh.absellipse(0, 3.5, 13, 17, 0, Math.PI * 2, false, 0);
    const lobe = add(lg, new THREE.ExtrudeGeometry(sh, {depth: 12, bevelEnabled: true, bevelSize: 1, bevelThickness: 1, bevelSegments: 1, curveSegments: 24}), M.black);
    lobe.position.z = -6;
    // the lobe's local rotation puts its nose down when this valve peaks
    const peak = v.kind === 'in' ? (VALVE.in[0] + VALVE.in[1]) / 2 : (VALVE.ex[0] + VALVE.ex[1]) / 2;
    lg.rotation.z = ((peak / 2 - 90) * Math.PI) / 180;
    return {lg, v};
  });

  // ------------------------------------------------------------ the cam chain: links advancing round the two sprockets
  const r1 = (15 * 6.35) / Math.PI / 2;
  const r2 = (30 * 6.35) / Math.PI / 2;
  const L = CAM_Y;
  const ny = (r1 - r2) / L;
  const nx = Math.sqrt(1 - ny * ny);
  const aT = Math.atan2(ny, nx);
  // the loop clockwise: the cam's top arc from its left tangent to its right, down the right branch, the crank's
  // bottom arc, and back up the left branch — the way the chain runs with a clockwise crank
  const pts = [];
  for (let a = Math.PI - aT; a >= -aT; a -= 0.02) pts.push([Math.cos(a) * r2, L + Math.sin(a) * r2]);
  for (let a = -aT; a >= -Math.PI + aT; a -= 0.02) pts.push([Math.cos(a) * r1, Math.sin(a) * r1]);
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const TOTAL = cum[cum.length - 1];
  const N_LINKS = Math.floor(TOTAL / 6.35);
  const pointAt = (s) => {
    s = ((s % TOTAL) + TOTAL) % TOTAL;
    let lo = 0;
    let hi = cum.length - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (cum[mid] <= s) lo = mid;
      else hi = mid;
    }
    const k = (s - cum[lo]) / (cum[lo + 1] - cum[lo] || 1);
    const [x0, y0] = pts[lo];
    const [x1, y1] = pts[hi];
    return [x0 + (x1 - x0) * k, y0 + (y1 - y0) * k, Math.atan2(y1 - y0, x1 - x0)];
  };
  const chain = new THREE.Group();
  root.add(chain);
  const plates = new THREE.InstancedMesh(new THREE.BoxGeometry(9.5, 3.6, 2.2), M.blackMatte, N_LINKS);
  const rollers = new THREE.InstancedMesh(new THREE.CylinderGeometry(2.4, 2.4, 4.4, 10), M.steel, N_LINKS);
  plates.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  rollers.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  chain.add(plates, rollers);
  chain.position.z = CHAIN_Z;
  const tmpM = new THREE.Matrix4();
  const tmpQ = new THREE.Quaternion();
  const tmpE = new THREE.Euler();
  const poseChain = (th) => {
    const v = th * D2R * r1;
    for (let i = 0; i < N_LINKS; i++) {
      const [x, y, ang] = pointAt(i * 6.35 + v);
      tmpQ.setFromEuler(tmpE.set(0, 0, ang));
      tmpM.makeRotationFromQuaternion(tmpQ);
      tmpM.setPosition(x, y, 0);
      plates.setMatrixAt(i, tmpM);
      const [rx, ry] = pointAt(i * 6.35 + 3.175 + v);
      tmpM.makeRotationX(Math.PI / 2);
      tmpM.setPosition(rx, ry, 0);
      rollers.setMatrixAt(i, tmpM);
    }
    plates.instanceMatrix.needsUpdate = true;
    rollers.instanceMatrix.needsUpdate = true;
  };

  // the red arrow riding beside the barrel, pointing the way the piston moves
  const arrow = new THREE.Group();
  root.add(arrow);
  const shaftA = new THREE.Mesh(new THREE.CylinderGeometry(4, 4, 46, 12), M.red);
  shaftA.position.y = -10;
  const tipA = new THREE.Mesh(new THREE.ConeGeometry(11, 26, 18), M.red);
  tipA.position.y = 23;
  arrow.add(shaftA, tipA);
  arrow.position.set(-84, 90, 0);
  arrow.renderOrder = 5;

  const CHARGE_COL = [new THREE.Color('#3f8de0'), new THREE.Color('#5d6670'), new THREE.Color('#ff6a1f'), new THREE.Color('#8b8f95')];
  const tmp = new V3();
  // cutaway: 'glass' (clear liner), 'solid' (opaque liner), 'section' (everything past the plane cut away)
  const CLIP = new THREE.Plane(new V3(0, 0, -1), 0);

  // the isolate fade: a see-through twin of every material, worn by the parts solo puts away while they go
  const GHOST = new Map(
    Object.values(M).map((m) => {
      const g = m.clone();
      g.transparent = true;
      g.depthWrite = false;
      return [m, g];
    }),
  );
  root.traverse((m) => m.isMesh && (m.userData.mat0 = m.material));
  const ghosted = new Set();

  // section caps (opts.caps): stencil twins that paint the cut face
  let cap = null;
  const helpers = [];
  if (opts.caps) {
    const inc = THREE.IncrementWrapStencilOp;
    const dec = THREE.DecrementWrapStencilOp;
    const count = (side, op) =>
      new THREE.MeshBasicMaterial({side, colorWrite: false, depthWrite: false, depthTest: false, stencilWrite: true, stencilFunc: THREE.AlwaysStencilFunc, stencilFail: op, stencilZFail: op, stencilZPass: op, clippingPlanes: [CLIP]});
    helpers.push(count(THREE.BackSide, inc), count(THREE.FrontSide, dec));
    const solid = new Set([M.black, M.blackMatte, M.steel, M.alu, M.bronze, M.ceramic]);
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
  const C0 = new V3(0, 0.1, 0);
  const placeCap = () => {
    if (!cap) return;
    cap.position.copy(C0).addScaledVector(CLIP.normal, -CLIP.distanceToPoint(C0));
    cap.quaternion.setFromUnitVectors(new V3(0, 0, 1), tmp.copy(CLIP.normal).negate());
  };

  const clipMats = () => [...Object.values(M), ...GHOST.values(), charge.material, dome.material];
  let cutNow = 'glass';
  const setCut = (mode, zWorld = 0, normal = new V3(0, 0, -1)) => {
    CLIP.normal.copy(normal);
    CLIP.constant = zWorld;
    placeCap();
    if (mode === cutNow) return;
    cutNow = mode;
    for (const m of clipMats()) {
      m.clippingPlanes = mode === 'section' ? [CLIP] : null;
      m.needsUpdate = true;
    }
    if (cap) for (const mat of [...helpers, cap.material]) mat.visible = mode === 'section';
    const solid = mode === 'solid';
    M.glass.color.set(solid ? '#2b2d31' : '#ffffff');
    M.glass.opacity = solid ? 0.94 : glassOpacity;
    M.glass.depthWrite = solid;
  };
  let glassOpacity = 0.16;
  const setRefract = (on) => {
    glassOpacity = on ? 0.16 : 0.05;
    M.glass.envMapIntensity = on ? 1.6 : 0.3;
    if (cutNow !== 'solid') M.glass.opacity = glassOpacity;
  };
  /** ops: charge, arrows, solo (0: the barrel column alone, -1: all), fire, explode (0..1) */
  const update = (th, ops = {}) => {
    for (const m of ghosted) m.material = m.userData.mat0;
    ghosted.clear();
    const all = (ops.solo ?? -1) < 0;
    const aRest = all ? 1 : 1 - Math.min(1, Math.max(0, ops.fade ?? 1));
    // explode: cover, then cam, then head, then barrel, then piston and rod up; sump, then crank down
    const ex = ops.explode ?? 0;
    const lay = (a) => smoother((ex - a) / 0.45);
    const eSump = lay(0);
    const eCrank = lay(0.12);
    const DCov = 215 * lay(0.22);
    const DCam = 165 * lay(0.3);
    const DH = 115 * lay(0.38);
    const DB = 55 * lay(0.5);
    const DP = 85 * lay(0.62);
    const DK = 75 * eCrank;
    const DS = 130 * eSump;
    root.position.y = 0.13 * eSump;
    sump.position.y = -DS;

    const cAng = -th * D2R; // the crank turns clockwise seen from the front
    crank.rotation.z = cAng;
    crank.position.y = -DK;
    cam.rotation.z = cAng / 2;
    cam.position.y = DCam;
    cover.position.y = DCov;
    head.position.y = DH;
    barrel.position.y = DB;
    charge.visible = (ops.charge ?? 1) > 0.01 && ex <= 0;
    poseChain(ex > 0 ? 0 : th);
    chain.visible = ex <= 0.01;

    const chargeOn = ops.charge ?? 1;
    const arrowsOn = ops.arrows ?? 1;
    const fireOn = ops.fire ?? 0;
    const {s, P} = piston(0, th);
    pistonG.position.y = s + DP;
    rod.visible = ex <= 0.01;
    // the rod: crank pin to piston pin
    const a = new V3(P[0], P[1], 0);
    const b = new V3(0, s, 0);
    tmp.subVectors(b, a);
    const len = tmp.length();
    rod.position.copy(a).add(b).multiplyScalar(0.5);
    rod.position.y += DP;
    rod.rotation.set(0, 0, Math.atan2(tmp.y, tmp.x) - Math.PI / 2);
    beam.scale.y = len - 26;
    big.position.y = -len / 2;
    small.position.y = len / 2;
    // the charge column and its colour by stroke
    const ps = ((th % 720) + 720) % 720;
    const crown = s + 15;
    charge.position.y = (crown + DECK) / 2;
    charge.scale.y = Math.max(1, DECK - crown);
    const key = chargeOf(ps);
    charge.material.color.copy(CHARGE_COL[key]);
    const glow = key === 2 ? Math.min(1, pressure(ps) / 40) : 0;
    charge.material.opacity = chargeOn * (key === 2 ? 0.35 + 0.45 * glow : key === 0 ? 0.32 : 0.22);
    if (fireOn > 0 && chargeOn <= 0.01 && key === 2) {
      charge.material.opacity = fireOn * (0.35 + 0.45 * glow);
      charge.visible = true;
    }
    if (!all) charge.material.opacity *= aRest;
    if (ex > 0) charge.visible = false;
    // valves open by their lift, springs squeeze with them
    for (const v of valves) {
      const Lv = (v.kind === 'in' ? liftIn(ps) : liftEx(ps)) * LIFT;
      v.vg.position.y = -Lv;
      v.spring.scale.y = (26 - Lv) / 26;
    }
    // the arrow: along the bore, the way the piston is heading, strongest mid-stroke
    const {s: s2} = piston(0, th + 2);
    const vel = s2 - s;
    arrow.position.y = 90 + DP;
    arrow.rotation.z = vel > 0 ? 0 : Math.PI;
    arrow.scale.setScalar(arrowsOn * Math.min(1, Math.abs(vel) / 0.55));
    arrow.visible = arrowsOn * Math.abs(vel) > 0.05 && ex <= 0.01;

    // solo: the barrel column alone (case and sump fade away)
    caseG.visible = all;
    sump.visible = all;
    if (!all && aRest > 0.001) {
      const rest = [caseG, sump];
      for (const [m, g] of GHOST) g.opacity = (m.transparent ? m.opacity : 1) * aRest;
      for (const o of rest) {
        o.visible = true;
        o.traverse((m) => {
          if (m.isMesh && GHOST.has(m.userData.mat0)) {
            m.material = GHOST.get(m.userData.mat0);
            ghosted.add(m);
          }
        });
      }
    }
  };
  // the engine is modelled in mm; one world unit is a metre (the cap lives in world units, outside the root)
  root.scale.setScalar(0.001);
  return {root, update, M, valves, crank, cam, setCut, setRefract, CLIP, cap, E};
}
