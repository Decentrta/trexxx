// The bike itself, built from code in millimetres in the look of a clean study model: a Yamaha MT-15, exterior
// only. A naked streetfighter, so the delta-box frame and the sealed 155 cc single are on show — the bodywork is
// the compact twin-eye headlight cowl, muscular tank shrouds, a split seat with a sharp upswept tail, a small
// under-cowl, and a short side-exit muffler. Gold upside-down forks, ten-spoke wheels with a wide rear tyre,
// box-section swingarm with chain drive on the left. update(th, ops) poses everything for the teardown clock th
// (degrees): 0° is fully assembled, 360° is every exterior part laid out in workshop order. Nothing inside is
// ever revealed: the engine leaves as one sealed lump.
import * as THREE from 'three';
import {E, exOf, lay, smoother} from './kin.js';

const V3 = THREE.Vector3;
const D2R = Math.PI / 180;
const mod = (a, m) => ((a % m) + m) % m;

// ------------------------------------------------------------ geometry helpers
function spokeWheel(rimR, width, spokes, mat, hubR = 45, spokeW = 26) {
  const g = new THREE.Group();
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(rimR, rimR, width, 40, 1, true), mat);
  rim.rotation.z = Math.PI / 2;
  g.add(rim);
  const lipT = new THREE.Mesh(new THREE.TorusGeometry(rimR, 6, 10, 40), mat);
  lipT.rotation.y = Math.PI / 2;
  g.add(lipT);
  const lipB = lipT.clone();
  lipB.position.x = -width;
  g.add(lipB);
  for (let i = 0; i < spokes; i++) {
    const a = (i / spokes) * Math.PI * 2;
    const s = new THREE.Mesh(new THREE.BoxGeometry(width + 6, spokeW, rimR - hubR), mat);
    s.position.set(-width / 2, 0, 0);
    const holder = new THREE.Group();
    holder.rotation.x = a;
    holder.add(s);
    g.add(holder);
  }
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(hubR, hubR, width + 16, 24), mat);
  hub.rotation.z = Math.PI / 2;
  g.add(hub);
  return g;
}
function tireGeo(rOut, width) {
  const tube = width / 2;
  const g = new THREE.TorusGeometry(rOut - tube, tube, 20, 44);
  g.rotateY(Math.PI / 2);
  return g;
}
function tubeAlong(pts, r, seg = 32) {
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new V3(...p))), seg, r, 12, false);
}

export function buildEngine(opts = {}) {
  const root = new THREE.Group();
  const M = {
    body: new THREE.MeshStandardMaterial({color: '#1e2c52', roughness: 0.24, metalness: 0.35}),
    body2: new THREE.MeshStandardMaterial({color: '#141d38', roughness: 0.3, metalness: 0.3}),
    dark: new THREE.MeshStandardMaterial({color: '#232529', roughness: 0.5, metalness: 0.55}),
    black: new THREE.MeshStandardMaterial({color: '#17181b', roughness: 0.55, metalness: 0.4}),
    steel: new THREE.MeshStandardMaterial({color: '#c9cbd0', roughness: 0.26, metalness: 0.95}),
    alu: new THREE.MeshStandardMaterial({color: '#b6b9bf', roughness: 0.34, metalness: 0.88}),
    gold: new THREE.MeshStandardMaterial({color: '#c3a35f', roughness: 0.3, metalness: 0.9}),
    engine: new THREE.MeshStandardMaterial({color: '#3a3d43', roughness: 0.42, metalness: 0.8}),
    glass: new THREE.MeshPhysicalMaterial({color: '#dfe6ee', roughness: 0.05, metalness: 0, transparent: true, opacity: 0.32}),
    rubber: new THREE.MeshStandardMaterial({color: '#1c1d20', roughness: 0.92, metalness: 0}),
    red: new THREE.MeshStandardMaterial({color: '#d6182b', roughness: 0.4, metalness: 0.2}),
    lamp: new THREE.MeshStandardMaterial({color: '#f5f7fa', roughness: 0.15, metalness: 0.1, emissive: '#dfe6ee', emissiveIntensity: 0.55}),
    tail: new THREE.MeshStandardMaterial({color: '#5a1017', roughness: 0.2, metalness: 0.2, emissive: '#d6182b', emissiveIntensity: 0.7}),
    plateM: new THREE.MeshStandardMaterial({color: '#e8e9ec', roughness: 0.5, metalness: 0.1}),
  };
  const add = (g, geo, mat, shadow = true) => {
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = shadow;
    m.receiveShadow = true;
    g.add(m);
    return m;
  };
  const G = {};
  const group = (name) => (G[name] = new THREE.Group());
  const place = (name, x, y, z, rx = 0, ry = 0, rz = 0) => {
    G[name].position.set(x, y, z);
    G[name].rotation.set(rx, ry, rz);
    root.add(G[name]);
  };

  // wheels: axle centres, ground at y 0; front 110/70-17, rear 140/70-17, wheelbase 1335
  const FWR = 293;
  const RWR = 314;
  const FW = [0, FWR, 668];
  const RW = [0, RWR, -668];

  // ------------------------------------------------------------ front wheel + single disc
  group('fw');
  add(G.fw, tireGeo(FWR, 110), M.rubber);
  G.fw.add(spokeWheel(216, 62, 10, M.black, 45, 18));
  const fd = add(G.fw, new THREE.CylinderGeometry(141, 141, 4.5, 40), M.steel);
  fd.rotation.z = Math.PI / 2;
  fd.position.x = 70;
  place('fw', ...FW);

  // ------------------------------------------------------------ rear wheel + disc + sprocket
  group('rw');
  add(G.rw, tireGeo(RWR, 140), M.rubber);
  G.rw.add(spokeWheel(216, 92, 10, M.black, 55, 18));
  const rd = add(G.rw, new THREE.CylinderGeometry(110, 110, 4.5, 40), M.steel);
  rd.rotation.z = Math.PI / 2;
  rd.position.x = 82;
  G.rw.add(rd);
  const spr = add(G.rw, new THREE.CylinderGeometry(105, 105, 7, 40), M.steel);
  spr.rotation.z = Math.PI / 2;
  spr.position.x = -82;
  place('rw', ...RW);

  // ------------------------------------------------------------ USD forks (gold lowers), fender, caliper
  const rake = 26 * D2R;
  group('fork');
  const fholder = new THREE.Group();
  fholder.rotation.x = -rake;
  G.fork.add(fholder);
  for (const x of [-90, 90]) {
    const low = add(fholder, new THREE.CylinderGeometry(27, 25, 330, 20), M.gold);
    low.position.set(x, 165, 0);
    const up = add(fholder, new THREE.CylinderGeometry(19, 19, 330, 16), M.steel);
    up.position.set(x, 450, 0);
  }
  for (const y of [455, 545]) {
    const clamp = add(fholder, new THREE.CylinderGeometry(55, 55, 32, 24), M.dark);
    clamp.rotation.x = Math.PI / 2;
    clamp.position.set(0, y, 0);
  }
  place('fork', 0, FWR, 668);
  const fender = add(G.fork, new THREE.CylinderGeometry(318, 318, 180, 24, 1, true, Math.PI / 2 - 0.35, 1.0), M.body2, false);
  fender.rotation.z = Math.PI / 2;
  fender.position.set(0, 300, 30);
  const caliper = add(G.fork, new THREE.BoxGeometry(52, 100, 78), M.dark);
  caliper.position.set(96, 90, -50);
  group('bars');
  const xbar = add(G.bars, new THREE.CylinderGeometry(13, 13, 620, 14), M.dark);
  xbar.rotation.z = Math.PI / 2;
  for (const x of [-75, 75]) {
    const riser = add(G.bars, new THREE.CylinderGeometry(14, 16, 90, 12), M.black);
    riser.position.set(x, 34, -36);
  }
  for (const x of [-295, 295]) add(G.bars, new THREE.CylinderGeometry(12, 14, 130, 12), M.black).rotation.x = Math.PI / 2;
  add(G.bars, new THREE.CylinderGeometry(19, 19, 70, 16), M.black).position.set(0, 8, -60);
  place('bars', 0, 1035, 380, 0.12);
  group('mirrors');
  for (const x of [-1, 1]) {
    const stalk = add(G.mirrors, new THREE.CylinderGeometry(6, 6, 140, 10), M.black);
    stalk.rotation.z = x * 0.85;
    stalk.position.set(x * 55, 14, 0);
    const head = add(G.mirrors, new THREE.BoxGeometry(90, 48, 16), M.dark);
    head.position.set(x * 112, 48, -6);
    head.rotation.y = x * -0.35;
  }
  place('mirrors', 0, 1065, 420);

  // ------------------------------------------------------------ twin-eye headlight cowl
  group('cowl');
  const cowlBody = add(G.cowl, new THREE.SphereGeometry(140, 24, 18), M.body, false);
  cowlBody.scale.set(1.0, 0.72, 0.58);
  const cowlFront = add(G.cowl, new THREE.SphereGeometry(120, 20, 14), M.black, false);
  cowlFront.scale.set(0.86, 0.6, 0.4);
  cowlFront.position.set(0, -6, 62);
  for (const x of [-56, 56]) {
    const eye = add(G.cowl, new THREE.CylinderGeometry(21, 21, 16, 20), M.lamp, false);
    eye.rotation.x = Math.PI / 2;
    eye.position.set(x, 62, 88);
    const ring = add(G.cowl, new THREE.TorusGeometry(23, 3.5, 8, 20), M.dark, false);
    ring.position.set(x, 62, 92);
  }
  const headlamp = add(G.cowl, new THREE.CylinderGeometry(42, 46, 22, 20), M.dark, false);
  headlamp.rotation.x = Math.PI / 2;
  headlamp.position.set(0, -16, 96);
  const visor = add(G.cowl, new THREE.SphereGeometry(150, 18, 12, Math.PI * 0.32, Math.PI * 0.36, Math.PI * 0.32, Math.PI * 0.2), M.glass, false);
  visor.scale.set(0.5, 0.55, 0.8);
  visor.rotation.x = -0.5;
  visor.position.set(0, 86, 30);
  place('cowl', 0, 1045, 545, 0.06);

  // ------------------------------------------------------------ tank shrouds, tank, under-cowl
  const shroudShape = (w) => {
    const sh = new THREE.Shape();
    sh.moveTo(-50, -150);
    sh.quadraticCurveTo(70, -190, 150, -110);
    sh.quadraticCurveTo(205, -20, 160, 70);
    sh.quadraticCurveTo(90, 130, 10, 100);
    sh.quadraticCurveTo(-80, 40, -50, -150);
    const g = new THREE.ExtrudeGeometry(sh, {depth: w, bevelEnabled: true, bevelThickness: 7, bevelSize: 7, bevelSegments: 2});
    g.rotateY(Math.PI / 2);
    return g;
  };
  group('shroudL');
  add(G.shroudL, shroudShape(24), M.body);
  place('shroudL', -148, 855, 60, 0, 0, -0.1);
  group('shroudR');
  add(G.shroudR, shroudShape(24), M.body);
  place('shroudR', 148, 855, 60, 0, 0, 0.1);
  group('tank');
  const tk = add(G.tank, new THREE.SphereGeometry(165, 26, 20), M.body);
  tk.scale.set(0.88, 0.58, 1.4);
  const cap = add(G.tank, new THREE.CylinderGeometry(32, 36, 12, 18), M.alu);
  cap.position.set(0, 92, 10);
  place('tank', 0, 890, 130, 0.05);
  group('belly');
  const bl = add(G.belly, new THREE.BoxGeometry(230, 60, 330), M.body2);
  bl.position.set(0, -20, 60);
  const bl2 = add(G.belly, new THREE.BoxGeometry(210, 40, 200), M.body2);
  bl2.position.set(0, 10, -60);
  place('belly', 0, 300, 150);

  // ------------------------------------------------------------ radiator
  group('rad');
  add(G.rad, new THREE.BoxGeometry(200, 230, 30), M.dark);
  for (let i = 0; i < 8; i++) add(G.rad, new THREE.BoxGeometry(186, 4, 4), M.black).position.y = -100 + i * 29;
  add(G.rad, tubeAlong([[-80, 110, 20], [-120, 170, 0], [-130, 220, -30]], 12), M.black);
  add(G.rad, tubeAlong([[80, 110, 20], [120, 170, 0], [130, 220, -30]], 12), M.black);
  place('rad', 0, 600, 430);

  // ------------------------------------------------------------ seat, tail, number plate
  group('seat');
  const seatBase = add(G.seat, new THREE.BoxGeometry(260, 46, 330), M.black);
  seatBase.position.set(0, -20, 0);
  const seatFront = add(G.seat, new THREE.BoxGeometry(240, 40, 170), M.dark);
  seatFront.position.set(0, 14, 90);
  const seatRear = add(G.seat, new THREE.BoxGeometry(220, 46, 130), M.dark);
  seatRear.position.set(0, 22, -70);
  place('seat', 0, 775, -130);
  group('tail');
  const tailSh = new THREE.Shape();
  tailSh.moveTo(-105, 0);
  tailSh.lineTo(105, 0);
  tailSh.lineTo(88, 105);
  tailSh.quadraticCurveTo(0, 165, -88, 105);
  tailSh.closePath();
  const tailG = new THREE.ExtrudeGeometry(tailSh, {depth: 180, bevelEnabled: true, bevelThickness: 9, bevelSize: 9, bevelSegments: 2});
  tailG.translate(0, 0, -90);
  tailG.rotateY(Math.PI / 2);
  add(G.tail, tailG, M.body);
  add(G.tail, new THREE.BoxGeometry(96, 30, 12), M.tail).position.set(0, 108, -104);
  place('tail', 0, 830, -400, 0.18);
  group('plate');
  const pl = add(G.plate, new THREE.BoxGeometry(170, 100, 8), M.plateM);
  pl.position.set(0, 20, 0);
  add(G.plate, new THREE.CylinderGeometry(9, 9, 130, 10), M.dark).rotation.x = 0.9;
  place('plate', 0, 740, -560, 0.1);

  // ------------------------------------------------------------ frame + sealed engine + swingarm + shock
  group('frame');
  const spar = (x) => {
    const s = add(G.frame, new THREE.BoxGeometry(46, 130, 520), M.body2);
    s.position.set(x, 615, 175);
    s.rotation.x = -0.61;
    const sub = add(G.frame, new THREE.BoxGeometry(36, 80, 430), M.body2);
    sub.position.set(x * 0.72, 800, -280);
    sub.rotation.x = 0.18;
  };
  spar(-105);
  spar(105);
  const headTube = add(G.frame, new THREE.CylinderGeometry(44, 44, 200, 20), M.body2);
  headTube.rotation.x = -rake;
  headTube.position.set(0, 800, 385);
  for (const x of [-130, 130]) add(G.frame, new THREE.BoxGeometry(40, 150, 110), M.body2).position.set(x, 470, -40);
  place('frame');
  group('engine');
  const block = add(G.engine, new THREE.BoxGeometry(200, 290, 330), M.engine);
  block.position.set(0, 0, 20);
  const head = add(G.engine, new THREE.BoxGeometry(196, 90, 300), M.engine);
  head.position.set(0, 185, 40);
  head.rotation.x = 0.14;
  const clutch = add(G.engine, new THREE.CylinderGeometry(76, 76, 46, 26), M.alu);
  clutch.rotation.z = Math.PI / 2;
  clutch.position.set(112, -50, -50);
  const ign = add(G.engine, new THREE.CylinderGeometry(58, 58, 40, 22), M.alu);
  ign.rotation.z = Math.PI / 2;
  ign.position.set(-108, -70, -30);
  const sump = add(G.engine, new THREE.BoxGeometry(170, 50, 280), M.engine);
  sump.position.set(0, -165, 10);
  place('engine', 0, 460, 40);
  group('swing');
  for (const x of [-100, 100]) {
    const arm = add(G.swing, new THREE.BoxGeometry(56, 92, 640), M.alu);
    arm.position.set(x, 392, -354);
    arm.rotation.x = -0.24;
  }
  const cross = add(G.swing, new THREE.BoxGeometry(170, 80, 90), M.alu);
  cross.position.set(0, 460, -80);
  add(G.swing, new THREE.CylinderGeometry(48, 48, 290, 20), M.dark).rotation.z = Math.PI / 2;
  place('swing', 0, 0, 0);
  group('shock');
  add(G.shock, new THREE.CylinderGeometry(30, 30, 190, 18), M.red).position.set(0, 85, 0);
  add(G.shock, new THREE.CylinderGeometry(14, 14, 160, 12), M.steel).position.set(0, -70, 0);
  for (const y of [170, -140]) add(G.shock, new THREE.CylinderGeometry(38, 38, 20, 18), M.alu).position.set(0, y, 0);
  place('shock', 0, 580, -250, 0.5);
  group('chain');
  {
    const CX = -95;
    const pts = [];
    for (let i = 0; i <= 12; i++) {
      const u = i / 12;
      pts.push([CX, 525 - u * 106, -40 - u * 628]);
    }
    for (let i = 0; i <= 14; i++) {
      const a = Math.PI / 2 + (i / 14) * Math.PI;
      pts.push([CX, 314 + 105 * Math.sin(a), -668 + 105 * Math.cos(a)]);
    }
    for (let i = 0; i <= 12; i++) {
      const u = i / 12;
      pts.push([CX, 209 + u * 206, -668 + u * 628]);
    }
    for (let i = 0; i <= 10; i++) {
      const a = (3 * Math.PI) / 2 + (i / 10) * Math.PI;
      pts.push([CX, 470 + 55 * Math.sin(a), -40 + 55 * Math.cos(a)]);
    }
    add(G.chain, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new V3(...p)), true), 90, 8, 10, true), M.dark);
  }
  place('chain');

  // ------------------------------------------------------------ exhaust, pegs, stand
  group('exh');
  add(G.exh, tubeAlong([[100, 600, 210], [135, 470, 265], [152, 360, 170], [152, 330, 20]], 20, 40), M.steel);
  const can = add(G.exh, new THREE.CylinderGeometry(52, 56, 370, 22), M.steel);
  can.rotation.x = 1.42;
  can.position.set(152, 372, -170);
  add(G.exh, new THREE.CylinderGeometry(57, 57, 14, 22), M.dark).rotation.x = 1.42;
  place('exh', 0, 0, 0);
  group('pegs');
  for (const x of [-1, 1]) {
    const br = add(G.pegs, new THREE.BoxGeometry(55, 22, 85), M.dark);
    br.position.set(x * 155, 0, 0);
    const peg = add(G.pegs, new THREE.CylinderGeometry(11, 11, 65, 10), M.steel);
    peg.rotation.z = Math.PI / 2;
    peg.position.set(x * 190, 0, 0);
  }
  place('pegs', 0, 440, -90);
  group('stand');
  const leg = add(G.stand, new THREE.CylinderGeometry(9, 9, 280, 10), M.dark);
  leg.position.set(0, -120, 30);
  leg.rotation.z = 0.5;
  leg.rotation.x = 0.2;
  add(G.stand, new THREE.BoxGeometry(46, 18, 84), M.dark).position.set(-26, -258, 48);
  place('stand', -140, 430, -110);

  // ------------------------------------------------------------ teardown choreography: each group's exit vector and layer
  const EX = [
    ['cowl', [0, 180, 540], 0.02],
    ['mirrors', [-240, 160, 140], 0.05],
    ['shroudL', [-460, 60, 60], 0.14],
    ['shroudR', [460, 60, 60], 0.15],
    ['tank', [0, 380, 60], 0.19],
    ['seat', [0, 300, 0], 0.28],
    ['tail', [0, 340, -300], 0.31],
    ['plate', [0, 240, -380], 0.34],
    ['bars', [0, 180, 80], 0.42],
    ['rad', [0, 40, 360], 0.45],
    ['belly', [0, -200, 60], 0.48],
    ['fw', [-420, -140, 260], 0.54],
    ['rw', [420, -140, -260], 0.57],
    ['fork', [0, -60, 480], 0.66],
    ['exh', [260, 120, -120], 0.78],
    ['chain', [-420, 0, -140], 0.82],
    ['swing', [0, -60, -420], 0.88],
    ['shock', [-260, 180, -80], 0.92],
    ['pegs', [-180, -120, 0], 0.96],
    ['stand', [-160, -200, 0], 0.99],
    ['engine', [0, -260, 40], 1.02],
    ['frame', [0, 320, 60], 1.06],
  ];
  const BASE = new Map(EX.map(([n]) => [n, new V3()]));
  for (const [n] of EX) BASE.get(n).copy(G[n].position);
  const tmp = new V3();

  /** ops: labels (callout anchors visible), pace (0..1 of the clock already applied via th) */
  const update = (th) => {
    const p = exOf(th);
    for (const [n, dir, a] of EX) {
      const g = G[n];
      const k = lay(p, a);
      g.position.copy(BASE.get(n)).addScaledVector(tmp.set(...dir), k);
      // parts ease a little rotation as they leave, like hands laying them out
      g.rotation.z = (g.userData.rz0 ?? (g.userData.rz0 = g.rotation.z)) + k * (dir[0] ? -0.12 * Math.sign(dir[0]) : 0);
    }
  };
  root.scale.setScalar(0.001);
  return {root, update, M, G, E, EX};
}
