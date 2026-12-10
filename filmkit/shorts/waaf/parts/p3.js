// @@CARDS@@
// Cards from the brief's card registry. Only cards whose wording was verified on an opened raw page are shown;
// C2 (EIGHT-HOUR WATCH) and C4 (FOUR WATCHES, A TO D) remain HOLD and are deliberately not drawn.
// Each card starts on the first word of its own sentence.
const CARDS = [
  { sec: 4, cue: 4, span: 2, kind: 'small', txt: 'FIVE MINUTES PER COLOUR' },
  { sec: 8, cue: 2, kind: 'small', txt: 'TEN SPECIAL DUTY WAAF AT UXBRIDGE' },
  { sec: 10, cue: 3, kind: 'quote', narrow: true, txt: '"NONE. I AM PUTTING IN MY LAST."', src: 'PARK, 15 SEPTEMBER 1940' }
];
// @@CLOCK@@
const CLOCK_LBL = ['', 'THE CHAIN', 'THE FIRST LINKS', 'THE FILTER ROOM', 'THE CLOCK', 'THE PLOTTER', 'THE TABLE', 'THE GALLERY', 'THE QUIET WATCH', 'THE WATCHES', '15 SEPTEMBER 1940', '']; // the writer doc's section titles
const atMin = m => m / (24 * 60);
function clockMin(t) { return atMin(0); }
// @@OVERLAYS@@
function drawTitleCard(ctx, t) {
  const a = bump(t, TT0, TT1, 0.18); if (a < 0.02) return;
  ctx.fillStyle = 'rgba(4,6,14,' + (0.55 * a).toFixed(3) + ')'; ctx.fillRect(0, 0, W, H);
  ctx.font = 'bold 78px CapFont';
  const ls = wrap(ctx, 'THE WOMEN WHO MOVED THE COUNTERS', 1340);
  const y0 = 430;
  claim('ttlcard', 160, y0 - 74, 1600, ls.length * 92 + 16, t);
  ls.forEach((ln, k) => outlined(ctx, ln, W / 2, y0 + k * 92, 78, '#f4ecd8', 'center', a));
  label(ctx, 'ttltag', 'A WAAF PLOTTER \u00b7 THE BATTLE OF BRITAIN \u00b7 1940', W / 2, y0 + ls.length * 92 + 28, 40, ORG, a, t, 'center');
}
function drawColdOpen(ctx, t) { return; }
function drawDateChip(ctx, t) {
  const sec = sceneAt(t), ca = t < 2.2 ? ramp(t, 1.6, 2.2) : 1;
  if (ca < 0.02 || (sec === 11 && shotAt(t).ft > 0.76)) return;
  const lbl = CLOCK_LBL[sec];
  if (!lbl) return;
  ctx.font = 'bold 30px CapFont'; const w = ctx.measureText(lbl).width;
  const bx = Math.max(40, W - 40 - (w + 76));
  ctx.save(); ctx.globalAlpha = ca * 0.9; ctx.fillStyle = 'rgba(8,12,24,0.88)'; ctx.fillRect(bx, 150, w + 76, 64); ctx.strokeStyle = 'rgba(255,214,150,0.5)'; ctx.lineWidth = 3; ctx.strokeRect(bx, 150, w + 76, 64); ctx.restore();
  claim('chip', bx - 6, 144, w + 88, 76, t);
  outlined(ctx, lbl, bx + 38, 182, 30, PALE, 'left', ca);
}
function overlays(ctx, t) {
  if (t < 1.2) return;
  const sec = sceneAt(t);
  drawDateChip(ctx, t);
  drawTitleCard(ctx, t);
  for (const c of CARDS) {
    if (c.sec !== sec) continue;
    const t0 = CUE_T[G(c.sec, c.cue)];
    let t1 = cueEnd(c.sec, c.cue + (c.span ? c.span - 1 : 0));
    const ci = CARDS.indexOf(c);
    if (ci >= 0 && ci + 1 < CARDS.length) t1 = Math.min(t1, CUE_T[G(CARDS[ci + 1].sec, CARDS[ci + 1].cue)]);
    if (t1 <= t0 + 0.25) continue;
    const a = bump(t, t0, t1, Math.min(0.2, (t1 - t0) * 0.3));
    if (a < 0.02) continue;
    if (c.kind === 'num') drawNum(ctx, c, a, t, t0, t1);
    else if (c.kind === 'quote') drawQuoteCard(ctx, c, a, t);
    else if (c.kind === 'q') drawQCardMap(ctx, c, a, t);
    else if (c.kind === 'stamp') drawStamp(ctx, c, a, t);
    else drawSmall(ctx, c, a, t);
  }
}
function drawQCardMap(ctx, c, a, t) {                                                     // one card, up to three lines (' | ' separated)
  const lines = c.txt.split(' | ');
  ctx.font = 'bold 44px CapFont';
  const ls = [];
  for (const ln of lines) { const w = wrap(ctx, ln, 1340); ls.push(...(w.length > 1 ? w : [ln])); }
  const bh = 44 + ls.length * 58 + 30, by = 560;
  ctx.save(); ctx.globalAlpha = a * 0.85; ctx.fillStyle = 'rgba(8,12,24,0.88)'; ctx.fillRect(W / 2 - 760, by, 1520, bh); ctx.strokeStyle = 'rgba(255,217,168,0.5)'; ctx.lineWidth = 3; ctx.strokeRect(W / 2 - 760, by, 1520, bh); ctx.restore();
  claim('q3' + c.sec, W / 2 - 760, by - 6, 1520, bh + 12, t);
  ls.forEach((ln, k) => outlined(ctx, ln, W / 2, by + 44 + k * 58, 44, '#ffd9a8', 'center', a));
}
function drawEndCardText(ctx, t) {
  const st = shotAt(t); if (st.sec !== 11 || st.shot !== 6) return;                      // the end card rides the last shot only
  const t0 = cueT(10, cueFind(11, /^The Uxbridge bunker/), 0);                           // the card waits for the final voice-over lines
  const a = ramp(t, t0 - 0.15, t0 + 0.85);
  const y0 = 330;
  ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = 'rgba(6,9,18,0.97)'; ctx.fillRect(0, 0, W, H); ctx.restore();
  claim('endcard', 0, y0 - 96, W, 470, t);
  outlined(ctx, 'MORE FORGOTTEN JOBS, REBUILT FROM REAL RECORDS', W / 2, y0 - 40, 44, '#ffd9a8', 'center', a);
  outlined(ctx, 'SUBSCRIBE', W / 2, y0 + 36, 54, ORG, 'center', a * (0.75 + 0.25 * Math.sin(t * 3)));
  outlined(ctx, 'NO FIGHTING OR CASUALTIES ARE SHOWN', W / 2, y0 + 126, 30, PALE, 'center', a);
  outlined(ctx, 'SOURCES: WIKIPEDIA (SECTOR CLOCK) \u00b7 AIRCREW REMEMBERED \u00b7 THE BATTLE OF BRITAIN LONDON MONUMENT', W / 2, y0 + 166, 30, PALE, 'center', a);
}
