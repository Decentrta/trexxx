// Quintinshill signal box — elevation + plan sketches (review drawings, not film assets)
const path = require('path');
const { createCanvas, GlobalFonts } = require(path.join(__dirname, '..', '..', '..', 'node_modules', '@napi-rs', 'canvas'));
GlobalFonts.registerFromPath(path.join(__dirname, '..', '..', '..', 'node_modules', 'dejavu-fonts-ttf', 'ttf', 'DejaVuSans-Bold.ttf'), 'DejaVu');
GlobalFonts.registerFromPath(path.join(__dirname, '..', '..', '..', 'node_modules', 'dejavu-fonts-ttf', 'ttf', 'DejaVuSans.ttf'), 'DejaVuR');
const OUT = path.join(__dirname, 'stills');

const PAPER = '#f4efe2', INK = '#2a2620', DIM = '#8a4a2a', GLASS = '#cfd8dc', WOOD = '#c9b48a';
function arrow(ctx, x, y, dx, dy) { const L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - ux * 12 + uy * 5, y - uy * 12 - ux * 5); ctx.lineTo(x - ux * 12 - uy * 5, y - uy * 12 + ux * 5); ctx.closePath(); ctx.fill(); }
function dim2(ctx, x1, y1, x2, y2, txt) {
  ctx.strokeStyle = DIM; ctx.fillStyle = DIM; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  arrow(ctx, x1, y1, x2 - x1, y2 - y1); arrow(ctx, x2, y2, x1 - x2, y1 - y2);
  ctx.save(); ctx.translate((x1 + x2) / 2, (y1 + y2) / 2 - 10); ctx.font = '28px DejaVuR'; ctx.textAlign = 'center'; ctx.fillText(txt, 0, 0); ctx.restore();
}

// ── ELEVATION: front (track side) ──
// world: BOXE x -420..480 (900 wide), baseH 180, bodyH 640, roof peak -990, chimney top -1050
(() => {
  const cv = createCanvas(1600, 900), c = cv.getContext('2d');
  c.fillStyle = PAPER; c.fillRect(0, 0, 1600, 900);
  const sx = 1.0, sy = 0.55, ox = 520, gy = 810;
  const X = wx => ox + wx * sx, Y = wy => gy - (-wy) * sy;               // wy negative up
  c.strokeStyle = INK; c.lineWidth = 4; c.lineJoin = 'round';

  c.beginPath(); c.moveTo(60, gy); c.lineTo(1540, gy); c.stroke();
  c.setLineDash([14, 10]); c.lineWidth = 2; c.beginPath(); c.moveTo(60, gy + 22); c.lineTo(1540, gy + 22); c.stroke(); c.setLineDash([]);
  c.font = '28px DejaVuR'; c.fillStyle = INK; c.textAlign = 'left';
  c.fillText('track side (front)', 70, gy + 62);

  // brick base (0..-180)
  c.fillStyle = '#d8c2a8'; c.fillRect(X(-420), Y(0) - 180 * sy, 900 * sx, 180 * sy);
  c.strokeStyle = INK; c.lineWidth = 4; c.strokeRect(X(-420), Y(0) - 180 * sy, 900 * sx, 180 * sy);
  c.lineWidth = 1.5;
  for (let r = 1; r < 5; r++) { const yy = Y(0) - r * 180 * sy / 5; c.beginPath(); c.moveTo(X(-420), yy); c.lineTo(X(480), yy); c.stroke(); }

  // timber body (-180..-820)
  c.fillStyle = WOOD; c.fillRect(X(-420), Y(-820), 900 * sx, 640 * sy);
  c.strokeStyle = INK; c.lineWidth = 4; c.strokeRect(X(-420), Y(-820), 900 * sx, 640 * sy);
  c.lineWidth = 3; c.fillStyle = '#4a3a2a';
  for (const wx of [-420, -300, -180, -60, 60, 200, 340, 480]) c.fillRect(X(wx) - 6, Y(-820), 12, 640 * sy);

  // three windows (sill -540, head -780)
  for (const wx of [-370, -130, 110]) {
    c.fillStyle = GLASS; c.fillRect(X(wx), Y(-780), 190 * sx, 240 * sy);
    c.strokeStyle = INK; c.lineWidth = 4; c.strokeRect(X(wx), Y(-780), 190 * sx, 240 * sy);
    c.lineWidth = 2; c.beginPath();
    c.moveTo(X(wx + 95), Y(-780)); c.lineTo(X(wx + 95), Y(-540));
    c.moveTo(X(wx), Y(-660)); c.lineTo(X(wx + 190), Y(-660)); c.stroke();
    c.lineWidth = 3; c.fillStyle = '#4a3a2a'; c.fillRect(X(wx) - 6, Y(-790), 190 * sx + 12, 9);
  }
  // door + landing + stair
  c.fillStyle = '#6a5138'; c.fillRect(X(350), Y(-560), 90 * sx, 380 * sy);
  c.strokeStyle = INK; c.lineWidth = 4; c.strokeRect(X(350), Y(-560), 90 * sx, 380 * sy);
  c.fillStyle = '#8a7458'; c.fillRect(X(330), Y(-180), 150 * sx, 10);
  c.strokeStyle = INK; c.strokeRect(X(330), Y(-180), 150 * sx, 10);
  c.lineWidth = 3;
  for (let i = 1; i <= 7; i++) { const yy = Y(-180) + i * 22; c.beginPath(); c.moveTo(X(330) + i * 150 * sx / 8, yy); c.lineTo(X(330) + i * 150 * sx / 8 + 15, yy); c.stroke(); }
  c.beginPath(); c.moveTo(X(480), Y(-180)); c.lineTo(X(480), Y(-180) + 8 * 22); c.stroke();

  // hipped roof + chimney
  c.fillStyle = '#3e4652'; c.beginPath();
  c.moveTo(X(-460), Y(-820)); c.lineTo(X(0), Y(-990)); c.lineTo(X(520), Y(-820)); c.closePath(); c.fill();
  c.strokeStyle = INK; c.lineWidth = 4; c.stroke();
  c.fillStyle = '#6a5138'; c.fillRect(X(240), Y(-1050), 50, (1050 - 940) * sy + 120 * sy);
  c.strokeRect(X(240), Y(-1050), 50, (1050 - 940) * sy + 120 * sy);

  // signal post (right)
  c.lineWidth = 5; c.beginPath(); c.moveTo(X(700), gy); c.lineTo(X(700), Y(-880)); c.stroke();
  c.fillStyle = '#b33'; c.fillRect(X(700) - 38, Y(-880), 76, 24); c.strokeRect(X(700) - 38, Y(-880), 76, 24);

  // man (1.7 m) for scale
  const mx = X(800), mH = 1.7 * 164.7 * sy / 164.7 * 164.7 / 164.7;      // 1.7 m in world = 280 u
  const mh = 280 * sy * 0.98;
  c.strokeStyle = INK; c.lineWidth = 4;
  c.beginPath(); c.arc(mx, gy - mh + 10, 10, 0, Math.PI * 2); c.stroke();
  c.beginPath(); c.moveTo(mx, gy - mh + 20); c.lineTo(mx, gy - 36); c.moveTo(mx, gy - 36); c.lineTo(mx - 20, gy - 10); c.moveTo(mx, gy - 36); c.lineTo(mx + 20, gy - 10); c.moveTo(mx, gy - 36); c.lineTo(mx, gy); c.moveTo(mx, gy - 12); c.lineTo(mx - 16, gy + 5); c.moveTo(mx, gy - 12); c.lineTo(mx + 16, gy + 5); c.stroke();
  c.font = '28px DejaVuR'; c.fillStyle = INK; c.fillText('1.7 m man', mx - 44, gy - mh - 14);

  // dimensions
  dim2(c, X(-420), Y(-1030), X(480), Y(-1030), 'body 5.5 m wide');
  dim2(c, X(540), Y(0), X(540), Y(-820), 'base + body 5.0 m');
  dim2(c, X(-370), Y(-800), X(-180), Y(-800), 'window 1.15 m');

  c.font = '36px DejaVu'; c.fillStyle = INK;
  c.fillText('QUINTINSHILL BOX — FRONT ELEVATION (facing the track)', 60, 64);
  c.font = '28px DejaVuR'; c.fillStyle = DIM;
  c.fillText('man = 1.7 m · timber body on brick base · sill 3.3 m above rail · all windows inside the wall', 60, 112);
  c.fillText('door with landing + outside stair at the right · lever frame behind the windows', 60, 152);

  require('fs').writeFileSync(OUT + '/box_elevation.png', cv.toBuffer('image/png'));
})();

// ── PLAN: from above, track-side wall at the bottom ──
(() => {
  const cv = createCanvas(1600, 900), c = cv.getContext('2d');
  c.fillStyle = PAPER; c.fillRect(0, 0, 1600, 900);
  const sx = 0.60, ox = 740, oy = 620, DEPTH = 620;
  const X = wx => ox + wx * sx, Yw = wy => oy - wy * sx * 0.9;
  c.strokeStyle = INK; c.lineWidth = 5; c.lineJoin = 'round';

  // floor
  c.fillStyle = '#e8dfc8'; c.fillRect(X(-1000), Yw(DEPTH), 2150 * sx, DEPTH * sx * 0.9);
  c.strokeRect(X(-1000), Yw(DEPTH), 2150 * sx, DEPTH * sx * 0.9);

  // front (track-side) wall
  c.fillStyle = '#4a3a2a'; c.fillRect(X(-1100), oy - 16, 2350 * sx, 32);
  c.font = '26px DejaVuR'; c.fillStyle = INK; c.textAlign = 'center';
  c.fillText('track-side wall — windows face the track', X(400), oy + 44);
  for (const w of [{ x: -150, w: 220 }, { x: 110, w: 220 }, { x: 560, w: 290 }]) {
    c.fillStyle = GLASS; c.fillRect(X(w.x), oy - 12, w.w * sx, 24); c.strokeStyle = INK; c.lineWidth = 2; c.strokeRect(X(w.x), oy - 12, w.w * sx, 24);
  }
  c.fillStyle = '#6a5138'; c.fillRect(X(900), oy - 12, 100 * sx, 24); c.strokeRect(X(900), oy - 12, 100 * sx, 24);
  c.setLineDash([10, 8]); c.lineWidth = 2; c.beginPath(); c.moveTo(X(950), oy + 16); c.lineTo(X(950), oy + 104); c.stroke(); c.setLineDash([]);
  c.font = '26px DejaVuR'; c.fillStyle = DIM; c.fillText('outside stair', X(950), oy + 134);

  // lever frame just inside the windows
  c.fillStyle = '#7a5c3a'; c.fillRect(X(-140), Yw(170), 560 * sx, 80 * sx * 0.9);
  c.strokeStyle = INK; c.lineWidth = 4; c.strokeRect(X(-140), Yw(170), 560 * sx, 80 * sx * 0.9);
  c.lineWidth = 2; c.fillStyle = INK;
  for (const lx of [-100, -20, 60, 140, 220, 300, 380]) { c.beginPath(); c.moveTo(X(lx), Yw(170)); c.lineTo(X(lx), Yw(170) - 24); c.stroke(); }
  c.font = '28px DejaVu'; c.fillStyle = INK; c.fillText('LEVER FRAME (7 levers)', X(140), Yw(170) - 40);

  // register desk (left)
  c.fillStyle = '#8a6a44'; c.fillRect(X(-300), Yw(420), 320 * sx, 100 * sx * 0.9);
  c.strokeStyle = INK; c.lineWidth = 4; c.strokeRect(X(-300), Yw(420), 320 * sx, 100 * sx * 0.9);
  c.fillStyle = '#f7f2e2'; c.fillRect(X(-250), Yw(420) + 16, 180 * sx, 56 * sx * 0.9); c.strokeRect(X(-250), Yw(420) + 16, 180 * sx, 56 * sx * 0.9);
  c.font = '28px DejaVu'; c.fillStyle = INK; c.fillText('REGISTER DESK', X(-140), Yw(420) - 16);

  // block instruments on the left wall
  c.fillStyle = '#5a4630'; c.fillRect(X(-980), Yw(430) - 36, 36, 180 * sx * 0.9); c.strokeRect(X(-980), Yw(430) - 36, 36, 180 * sx * 0.9);
  c.font = '24px DejaVuR'; c.fillText('block instruments', X(-980) + 24, Yw(430) + 130);

  // bell on the wall
  c.beginPath(); c.arc(X(140), Yw(540), 24, 0, Math.PI * 2); c.fillStyle = '#b08d2f'; c.fill(); c.lineWidth = 3; c.stroke();
  c.font = '26px DejaVuR'; c.fillStyle = INK; c.fillText('BELL (wall shelf)', X(250), Yw(540));

  // stove (right corner)
  c.fillStyle = '#3a3f52'; c.fillRect(X(990), Yw(500), 130 * sx, 120 * sx * 0.9);
  c.strokeStyle = INK; c.lineWidth = 4; c.strokeRect(X(990), Yw(500), 130 * sx, 120 * sx * 0.9);
  c.font = '28px DejaVu'; c.fillStyle = INK; c.fillText('STOVE', X(1055), Yw(500) - 14);

  // figures for scale
  const man = (wx, wy) => { const px = X(wx), py = Yw(wy); c.strokeStyle = INK; c.lineWidth = 4; c.beginPath(); c.arc(px, py, 11, 0, Math.PI * 2); c.stroke(); c.beginPath(); c.moveTo(px, py + 11); c.lineTo(px, py + 50); c.moveTo(px, py + 20); c.lineTo(px - 18, py + 40); c.moveTo(px, py + 20); c.lineTo(px + 18, py + 40); c.moveTo(px, py + 50); c.lineTo(px - 14, py + 82); c.moveTo(px, py + 50); c.lineTo(px + 14, py + 82); c.stroke(); };
  man(140, 280); c.font = '24px DejaVuR'; c.fillStyle = INK; c.fillText('signalman at the levers', X(140), Yw(280) + 118);
  man(-140, 560); c.fillText('at the register', X(-140), Yw(560) + 118);

  c.textAlign = 'left'; c.font = '36px DejaVu'; c.fillStyle = INK;
  c.fillText('QUINTINSHILL BOX — PLAN (from above)', 60, 64);
  c.font = '28px DejaVuR'; c.fillStyle = DIM;
  c.fillText('lever frame in front of the windows · desk on the left · bell on the wall · stove in the corner', 60, 112);
  c.fillText('door + outside stair at the right · trains stay on the track layer, never inside', 60, 152);

  require('fs').writeFileSync(OUT + '/box_plan.png', cv.toBuffer('image/png'));
})();
console.log('sketches written');
