// The bike itself, built from code in millimetres in the look of a clean study model: a modern 999 cc supersport,
// exterior only. Twin-spar frame, a sealed inline-four lump, full fairing with nose and belly pan, alloy tank,
// seat unit with tail light, upside-down forks with twin discs, five-spoke wheels, an underslung exhaust and a
// braced swingarm with chain drive. update(th, ops) poses everything for the teardown clock th (degrees): 0° is
// fully assembled, 360° is every exterior part laid out in workshop order. Nothing inside is ever revealed.
import * as THREE from 'three';
import {E, exOf, lay, smoother} from './kin.js';

const V3 = THREE.Vector3;
const D2R = Math.PI / 180;
const mod = (a, m) => ((a % m) + m) % m;

// ------------------------------------------------------------ geometry helpers
function latheProfile(pts, seg = 40) {
  return new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg);
}
function spokeWheel(rimR, width, spokes, mat, hubR = 45) {
  const g = new THREE.Group();
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(rimR, rimR, width, 40, 1, true), mat);
  rim.rotation.z = Math.PI / 2;
  g.add(rim);
  const lipT = new THREE.Mesh(new THREE.TorusGeometry(rimR, 7, 10, 40), mat);
  lipT.rotation.y = Math.PI / 2;
  g.add(lipT);
  const lipB = lipT.clone();
  lipB.position.x = -width;
  g.add(lipB);
  for (let i = 0; i < spokes; i++) {
    const a = (i / spokes) * Math.PI * 2;
    const s = new THREE.Mesh(new THREE.BoxGeometry(width + 6, 26, rimR - hubR), mat);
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
    body: new THREE.MeshStandardMaterial({color: '#b31226', roughness: 0.22, metalness: 0.35}),
    body2: new THREE.MeshStandardMaterial({color: '#8f0e1f', roughness: 0.28, metalness: 0.3}),
    dark: new THREE.MeshStandardMaterial({color: '#232529', roughness: 0.5, metalness: 0.55}),
    black: new THREE.MeshStandardMaterial({color: '#17181b', roughness: 0.55, metalness: 0.4}),
    steel: new THREE.MeshStandardMaterial({color: '#c9cbd0', roughness: 0.26, metalness: 0.95}),
    alu: new THREE.MeshStandardMaterial({color: '#b6b9bf', roughness: 0.34, metalness: 0.88}),
    engine: new THREE.MeshStandardMaterial({color: '#4b4e55', roughness: 0.42, metalness: 0.8}),
    glass: new THREE.MeshPhysicalMaterial({color: '#dfe6ee', roughness: 0.05, metalness: 0, transparent: true, opacity: 0.32}),
    rubber: new THREE.MeshStandardMaterial({color: '#1c1d20', roughness: 0.92, metalness: 0}),
    red: new THREE.MeshStandardMaterial({color: '#d6182b', roughness: 0.4, metalness: 0.2}),
    lamp: new THREE.MeshStandardMaterial({color: '#f5f7fa', roughness: 0.15, metalness: 0.1, emissive: '#dfe6ee', emissiveIntensity: 0.55}),
    tail: new THREE.MeshStandardMaterial({color: '#8f0e1f', roughness: 0.2, metalness: 0.2, emissive: '#d6182b', emissiveIntensity: 0.7}),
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

  // wheels: axle centres, ground at y 0
  const FW = [0, E.wheelR, 705];
  const RW = [0, E.wheelR, -705];

  // ------------------------------------------------------------ front wheel + discs
  group('fw');
  add(G.fw, tireGeo(E.wheelR, 150), M.rubber);
  G.fw.add(spokeWheel(228, 62, 5, M.black));
  const fd1 = add(G.fw, new THREE.CylinderGeometry(150, 150, 4.5, 40), M.steel);
  fd1.rotation.z = Math.PI / 2;
  fd1.position.x = 78;
  const fd2 = fd1.clone();
  fd2.position.x = -78;
  G.fw.add(fd2);
  place('fw', ...FW);

  // ------------------------------------------------------------ rear wheel + disc + sprocket
  group('rw');
  add(G.rw, tireGeo(E.wheelR, 185), M.rubber);
  G.rw.add(spokeWheel(228, 82, 5, M.black, 52));
  const rd = add(G.rw, new THREE.CylinderGeometry(135, 135, 4.5, 40), M.steel);
  rd.rotation.z = Math.PI / 2;
  rd.position.x = -85;
  G.rw.add(rd);
  const spr = add(G.rw, new THREE.CylinderGeometry(118, 118, 8, 44), M.steel);
  spr.rotation.z = Math.PI / 2;
  spr.position.x = 88;
  place('rw', ...RW);

  // ------------------------------------------------------------ forks, fender, calipers
  group('fork');
  const rake = 24 * D2R;
  for (const x of [-95, 95]) {
    const leg = add(G.fork, new THREE.CylinderGeometry(26, 22, 560, 20), M.steel);
    leg.position.set(x, 0, 0);
    leg.rotation.x = rake;
  }
  for (const y of [96, -96]) {
    const clamp = add(G.fork, new THREE.CylinderGeometry(56, 56, 34, 24), M.dark);
    clamp.rotation.x = rake;
    clamp.position.set(0, y, 0);
  }
  place('fork', 0, 740, 430);
  const fender = add(G.fork, new THREE.CylinderGeometry(330, 330, 190, 24, 1, true, Math.PI * 0.62, Math.PI * 0.5), M.body, false);
  fender.material = M.body;
  fender.rotation.z = Math.PI / 2;
  fender.rotation.y = Math.PI;
  fender.position.set(0, -430, 265);
  for (const x of [-150, 150]) add(G.fork, new THREE.BoxGeometry(64, 60, 110), M.red).position.set(x, -300, 70);
  group('bars');
  const xbar = add(G.bars, new THREE.CylinderGeometry(14, 14, 330, 14), M.dark);
  xbar.rotation.z = Math.PI / 2;
  for (const x of [-160, 160]) add(G.bars, new THREE.CylinderGeometry(11, 13, 120, 12), M.black).rotation.x = Math.PI / 2;
  add(G.bars, new THREE.CylinderGeometry(20, 20, 60, 16), M.black).position.set(0, 30, -20);
  place('bars', 0, 1035, 330, 0.5);
  group('mirrors');
  for (const x of [-1, 1]) {
    const stalk = add(G.mirrors, new THREE.CylinderGeometry(7, 7, 130, 10), M.black);
    stalk.rotation.z = x * 0.7;
    stalk.position.set(x * 60, 12, 0);
    const head = add(G.mirrors, new THREE.BoxGeometry(95, 55, 18), M.dark);
    head.position.set(x * 118, 42, -12);
    head.rotation.y = x * -0.35;
  }
  place('mirrors', 0, 1105, 470);
  group('screen');
  const scr = add(G.screen, new THREE.SphereGeometry(300, 20, 14, Math.PI * 0.35, Math.PI * 0.3, Math.PI * 0.3, Math.PI * 0.24), M.glass, false);
  scr.scale.set(0.55, 0.7, 0.9);
  place('screen', 0, 1080, 520, -0.55);

  // ------------------------------------------------------------ fairings: nose, sides, belly
  group('nose');
  const noseSide = (x) => {
    const sh = new THREE.Shape();
    sh.moveTo(-40, -160);
    sh.quadraticCurveTo(-120, -60, -90, 120);
    sh.quadraticCurveTo(-40, 220, 120, 200);
    sh.quadraticCurveTo(210, 120, 170, -40);
    sh.quadraticCurveTo(120, -160, -40, -160);
    const g = new THREE.ExtrudeGeometry(sh, {depth: 26, bevelEnabled: true, bevelThickness: 8, bevelSize: 8, bevelSegments: 2});
    g.rotateY(Math.PI / 2);
    g.translate(x, 0, 0);
    return g;
  };
  add(G.nose, noseSide(-70), M.body);
  add(G.nose, noseSide(44), M.body);
  const noseTop = add(G.nose, new THREE.CylinderGeometry(120, 150, 180, 20, 1, false, 0, Math.PI), M.body);
  noseTop.rotation.z = Math.PI / 2;
  noseTop.rotation.y = Math.PI / 2;
  noseTop.position.set(0, 130, 60);
  for (const x of [-58, 58]) {
    const hl = add(G.nose, new THREE.CylinderGeometry(52, 52, 14, 24), M.lamp, false);
    hl.rotation.x = Math.PI / 2;
    hl.position.set(x, 20, 118);
  }
  place('nose', 0, 900, 560, 0.12);
  group('fairL');
  const sidePanel = (w) => {
    const sh = new THREE.Shape();
    sh.moveTo(-150, -170);
    sh.quadraticCurveTo(-60, -230, 120, -180);
    sh.quadraticCurveTo(210, -80, 160, 90);
    sh.quadraticCurveTo(60, 190, -90, 150);
    sh.quadraticCurveTo(-190, 60, -150, -170);
    const g = new THREE.ExtrudeGeometry(sh, {depth: w, bevelEnabled: true, bevelThickness: 9, bevelSize: 9, bevelSegments: 2});
    g.rotateY(Math.PI / 2);
    return g;
  };
  add(G.fairL, sidePanel(24), M.body);
  place('fairL', -158, 700, 100, 0, 0, -0.05);
  group('fairR');
  add(G.fairR, sidePanel(24), M.body);
  place('fairR', 158, 700, 100, 0, 0, -0.05);
  group('belly');
  add(G.belly, new THREE.BoxGeometry(230, 70, 400), M.body2);
  place('belly', 0, 280, 40);

  // ------------------------------------------------------------ radiator
  group('rad');
  add(G.rad, new THREE.BoxGeometry(240, 250, 34), M.dark);
  for (let i = 0; i < 9; i++) add(G.rad, new THREE.BoxGeometry(226, 4, 4), M.black).position.y = -110 + i * 28;
  add(G.rad, tubeAlong([[-90, 120, 30], [-140, 190, 10], [-150, 240, -20]], 14), M.black);
  add(G.rad, tubeAlong([[90, 120, 30], [140, 190, 10], [150, 240, -20]], 14), M.black);
  place('rad', 0, 600, 470);

  // ------------------------------------------------------------ tank, seat, tail
  group('tank');
  const tk = add(G.tank, new THREE.SphereGeometry(175, 26, 20), M.body);
  tk.scale.set(0.92, 0.6, 1.55);
  const cap = add(G.tank, new THREE.CylinderGeometry(34, 38, 14, 18), M.alu);
  cap.position.set(0, 100, -30);
  place('tank', 0, 985, 110, 0.06);
  group('seat');
  const seatBase = add(G.seat, new THREE.BoxGeometry(300, 60, 330), M.black);
  seatBase.position.set(0, -20, 0);
  const seatTop = add(G.seat, new THREE.BoxGeometry(290, 46, 260), M.dark);
  seatTop.position.set(0, 24, 30);
  place('seat', 0, 930, -180);
  group('tail');
  const tailSh = new THREE.Shape();
  tailSh.moveTo(-95, 0);
  tailSh.lineTo(95, 0);
  tailSh.lineTo(70, 150);
  tailSh.quadraticCurveTo(0, 195, -70, 150);
  tailSh.closePath();
  const tailG = new THREE.ExtrudeGeometry(tailSh, {depth: 190, bevelEnabled: true, bevelThickness: 10, bevelSize: 10, bevelSegments: 2});
  tailG.translate(0, 0, -95);
  tailG.rotateY(Math.PI / 2);
  add(G.tail, tailG, M.body);
  add(G.tail, new THREE.BoxGeometry(120, 34, 12), M.tail).position.set(0, 150, -130);
  place('tail', 0, 950, -420, -0.28);
  group('hugger');
  const hug = add(G.hugger, new THREE.CylinderGeometry(340, 340, 210, 22, 1, true, Math.PI * 0.6, Math.PI * 0.52), M.body2, false);
  hug.rotation.z = Math.PI / 2;
  hug.rotation.y = Math.PI;
  place('hugger', 0, E.wheelR, -660);

  // ------------------------------------------------------------ frame + engine + swingarm + shock
  group('frame');
  const spar = (x) => {
    const s = add(G.frame, new THREE.BoxGeometry(52, 120, 640), M.dark);
    s.position.set(x, 190, 130);
    s.rotation.x = -0.32;
    const sub = add(G.frame, new THREE.BoxGeometry(40, 90, 420), M.dark);
    sub.position.set(x * 0.75, 150, -330);
    sub.rotation.x = 0.22;
  };
  spar(-110);
  spar(110);
  const headTube = add(G.frame, new THREE.CylinderGeometry(48, 48, 210, 20), M.dark);
  headTube.rotation.x = rake;
  headTube.position.set(0, 745, 425);
  place('frame');
  group('engine');
  const block = add(G.engine, new THREE.BoxGeometry(250, 330, 360), M.engine);
  block.position.set(0, 0, 20);
  const head = add(G.engine, new THREE.BoxGeometry(250, 110, 340), M.engine);
  head.position.set(0, 205, 40);
  head.rotation.x = 0.22;
  const clutch = add(G.engine, new THREE.CylinderGeometry(95, 95, 60, 26), M.alu);
  clutch.rotation.z = Math.PI / 2;
  clutch.position.set(150, -60, -60);
  const cases = add(G.engine, new THREE.CylinderGeometry(70, 70, 230, 24), M.engine);
  cases.rotation.z = Math.PI / 2;
  cases.position.set(0, -140, -20);
  place('engine', 0, 500, 40);
  group('swing');
  for (const x of [-105, 105]) {
    const arm = add(G.swing, new THREE.BoxGeometry(56, 100, 560), M.alu);
    arm.position.set(x, 40, -270);
    arm.rotation.x = 0.12;
  }
  const cross = add(G.swing, new THREE.BoxGeometry(180, 90, 90), M.alu);
  cross.position.set(0, 110, -30);
  add(G.swing, new THREE.CylinderGeometry(52, 52, 300, 20), M.dark).rotation.z = Math.PI / 2;
  place('swing', 0, 490, 0);
  group('shock');
  add(G.shock, new THREE.CylinderGeometry(34, 34, 210, 18), M.red).position.set(0, 90, 0);
  add(G.shock, new THREE.CylinderGeometry(16, 16, 180, 12), M.steel).position.set(0, -60, 0);
  for (const y of [185, -150]) add(G.shock, new THREE.CylinderGeometry(44, 44, 22, 18), M.alu).position.set(0, y, 0);
  place('shock', 0, 640, -300, 0.55);
  group('chain');
  {
    const pts = [];
    for (let i = 0; i <= 12; i++) {
      const u = i / 12;
      pts.push([92, 532 - u * 102, -60 - u * 645]);
    }
    for (let i = 0; i <= 14; i++) {
      const a = Math.PI / 2 + (i / 14) * Math.PI;
      pts.push([92, 310 + 120 * Math.sin(a), -705 + 120 * Math.cos(a)]);
    }
    for (let i = 0; i <= 12; i++) {
      const u = i / 12;
      pts.push([92, 190 + u * 218, -705 + u * 645]);
    }
    for (let i = 0; i <= 10; i++) {
      const a = (3 * Math.PI) / 2 + (i / 10) * Math.PI;
      pts.push([100 + 62 * Math.cos(a), 470 + 62 * Math.sin(a), -60]);
    }
    add(G.chain, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new V3(...p)), true), 90, 9, 10, true), M.dark);
  }
  place('chain');

  // ------------------------------------------------------------ exhaust, pegs, stand
  group('exh');
  add(G.exh, tubeAlong([[110, 380, 230], [150, 300, 120], [155, 280, -80], [140, 330, -330], [135, 420, -520]], 30, 40), M.steel);
  const can = add(G.exh, new THREE.CylinderGeometry(58, 62, 430, 22), M.steel);
  can.rotation.x = 1.35;
  can.position.set(135, 520, -640);
  add(G.exh, new THREE.CylinderGeometry(64, 64, 16, 22), M.dark).rotation.x = 1.35;
  place('exh');
  group('pegs');
  for (const x of [-1, 1]) {
    const br = add(G.pegs, new THREE.BoxGeometry(60, 24, 90), M.dark);
    br.position.set(x * 170, 0, 0);
    const peg = add(G.pegs, new THREE.CylinderGeometry(12, 12, 70, 10), M.steel);
    peg.rotation.z = Math.PI / 2;
    peg.position.set(x * 205, 0, 0);
  }
  place('pegs', 0, 470, -60);
  group('stand');
  const leg = add(G.stand, new THREE.CylinderGeometry(10, 10, 300, 10), M.dark);
  leg.position.set(0, -130, 40);
  leg.rotation.z = 0.5;
  leg.rotation.x = 0.2;
  add(G.stand, new THREE.BoxGeometry(50, 20, 90), M.dark).position.set(-28, -278, 60);
  place('stand', -140, 460, -120);

  // ------------------------------------------------------------ teardown choreography: each group's exit vector and layer
  const EX = [
    ['nose', [0, 130, 620], 0.02],
    ['fairL', [-560, 40, 0], 0.02],
    ['fairR', [560, 40, 0], 0.02],
    ['belly', [0, -220, 60], 0.06],
    ['rad', [0, 60, 380], 0.1],
    ['tank', [0, 420, 60], 0.2],
    ['seat', [0, 330, 0], 0.26],
    ['tail', [0, 380, -320], 0.3],
    ['hugger', [0, 180, -240], 0.34],
    ['screen', [0, 260, 240], 0.38],
    ['mirrors', [-260, 220, 120], 0.42],
    ['bars', [0, 200, 60], 0.46],
    ['fw', [-420, -140, 260], 0.54],
    ['rw', [420, -140, -260], 0.56],
    ['fork', [0, -60, 480], 0.68],
    ['exh', [260, 140, -120], 0.8],
    ['chain', [420, 0, -140], 0.84],
    ['swing', [0, -60, -420], 0.9],
    ['shock', [-260, 200, -80], 0.94],
    ['pegs', [-180, -120, 0], 0.98],
    ['stand', [-160, -200, 0], 1.02],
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
