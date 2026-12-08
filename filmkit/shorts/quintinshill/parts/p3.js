// @@CARDS@@
const CARDS = [
  { sec: 0, cue: 4, span: 2, kind: 'small', txt: '22 MAY 1915 \u00b7 QUINTINSHILL, NEAR GRETNA' },
  { sec: 0, cue: 7, span: 2, kind: 'num', main: () => '6:42 AM', sub: 'TROOP TRAIN OFFERED', col: ORG },
  { sec: 0, cue: 9, kind: 'num', main: () => '6:49 AM', sub: 'SEVEN MINUTES', col: '#ffffff' },
  { sec: 1, cue: 4, kind: 'small', txt: 'ONE TRAIN PER SECTION' },
  { sec: 1, cue: 7, kind: 'small', txt: 'ONE SIGNALMAN PER SHIFT' },
  { sec: 1, cue: 10, kind: 'q', txt: 'HOW DOES ONE MAN KEEP A STRETCH OF RAILWAY IN HIS HEAD?' },
  { sec: 1, cue: 11, kind: 'q', txt: 'WHAT WERE THE SAFEGUARDS?' },
  { sec: 1, cue: 12, kind: 'q', txt: 'WHAT HAPPENED TO EVERY ONE OF THEM?' },
  { sec: 2, cue: 5, kind: 'small', txt: 'IS THE LINE CLEAR?' },
  { sec: 2, cue: 6, kind: 'small', txt: 'TRAIN ENTERING SECTION' },
  { sec: 2, cue: 7, kind: 'small', txt: 'TRAIN OUT OF SECTION' },
  { sec: 2, cue: 8, kind: 'small', txt: 'THE TRAIN REGISTER' },
  { sec: 3, cue: 1, span: 3, kind: 'num', main: () => '1 \u00b7 THE COLLAR', sub: '', col: ORG },
  { sec: 3, cue: 4, span: 4, kind: 'num', main: () => '2 \u00b7 RULE 55', sub: '3 MINUTES', col: '#ffffff' },
  { sec: 3, cue: 8, span: 2, kind: 'num', main: () => 'THE RECORD', sub: '', col: ORG },
  { sec: 4, cue: 1, kind: 'small', txt: 'GEORGE MEAKIN \u00b7 NIGHT' },
  { sec: 4, cue: 2, kind: 'small', txt: 'JAMES TINSLEY \u00b7 DAY' },
  { sec: 4, cue: 3, kind: 'small', txt: '6:00 AM OFFICIAL CHANGE' },
  { sec: 4, cue: 5, kind: 'small', txt: '1.5 MILES ON FOOT' },
  { sec: 4, cue: 16, kind: 'quote', txt: 'want of discipline', src: 'BOARD OF TRADE INQUIRY' },
  { sec: 5, cue: 9, kind: 'small', txt: 'ABOUT 6:30 AM \u00b7 TINSLEY ARRIVES' },
  { sec: 5, cue: 13, kind: 'num', main: () => '6:38 AM', sub: 'FIRST EXPRESS: SAFE', col: ORG },
  { sec: 6, cue: 0, span: 3, kind: 'num', main: () => '6:40 AM', sub: 'RULE 55', col: ORG },
  { sec: 6, cue: 6, span: 3, kind: 'num', main: () => '6:42 AM', sub: 'TROOP TRAIN OFFERED', col: '#ffffff' },
  { sec: 6, cue: 10, kind: 'num', main: () => '6:47 AM', sub: 'SIGNAL OFF', col: '#ffffff' },
  { sec: 6, cue: 15, kind: 'num', main: () => '6:49 AM', sub: '', col: ORG },
  { sec: 7, cue: 0, span: 2, kind: 'num', main: () => '1/7TH ROYAL SCOTS', sub: 'ABOUT 500 MEN', col: ORG },
  { sec: 7, cue: 2, span: 2, kind: 'num', main: () => 'GAS LIGHTING', sub: '', col: '#ffffff' },
  { sec: 7, cue: 4, span: 1, kind: 'num', main: () => 'FIRE BURNED UNTIL NEXT MORNING', sub: '', col: '#ffffff' },
  { sec: 7, cue: 9, kind: 'num', main: () => '82 NOT IDENTIFIED', sub: '', col: '#ffffff' },
  { sec: 7, cue: 10, kind: 'small', txt: 'BRITAIN\u2019S WORST RAIL DISASTER' },
  { sec: 8, cue: 2, kind: 'num', main: () => 'MEAKIN 18 MONTHS', sub: '', col: ORG },
  { sec: 8, cue: 3, kind: 'num', main: () => 'TINSLEY 3 YEARS', sub: '', col: '#ffffff' },
  { sec: 8, cue: 6, span: 3, kind: 'num', main: () => 'TRACK CIRCUITS', sub: 'WOULD HAVE PREVENTED IT \u00b7 BOARD OF TRADE', col: '#ffffff' },
  { sec: 8, cue: 12, span: 2, kind: 'num', main: () => '30 SIMILAR INCIDENTS', sub: '1896 TO 1908 \u00b7 NONE PROSECUTED \u00b7 RAILWAY GAZETTE, 1915', col: ORG },
  { sec: 8, cue: 14, kind: 'small', txt: 'MAY HAVE' },
  { sec: 8, cue: 15, kind: 'small', txt: 'RELEASED 15 DEC 1916' },
];
// @@CLOCK@@
const CLOCK_LBL = ['22 MAY 1915', 'QUINTINSHILL', 'THE BLOCK', 'THE SAFEGUARDS', 'THE ARRANGEMENT', 'THE MORNING', 'SEVEN MINUTES', '22 MAY 1915', 'SEPTEMBER 1915', 'TODAY'];
const atMin = m => m / (24 * 60);
function clockMin(t) {
  const { sec, f } = shotAt(t);
  if (sec === 0) {
    if (t < cueT(0, 7, 0)) return atMin(6 * 60 + 42);
    if (t < cueT(0, 9, 0)) return lerp(atMin(6 * 60 + 42), atMin(6 * 60 + 49), ramp(t, cueT(0, 7, 0), cueT(0, 9, 0)));
    return atMin(6 * 60);
  }
  if (sec === 1 || sec === 2 || sec === 3 || sec === 4) return lerp(atMin(6 * 60), atMin(6 * 60 + 30), f);
  if (sec === 5) return lerp(atMin(6 * 60 + 20), atMin(6 * 60 + 38), f);
  if (sec === 6) return lerp(atMin(6 * 60 + 40), atMin(6 * 60 + 49), clamp(f * 1.1, 0, 1));
  if (sec === 7) return atMin(9 * 60);
  if (sec === 8) return atMin(10 * 60);
  return atMin(7 * 60);
}
// @@OVERLAYS@@
function drawTitleCard(ctx, t) {
  const a = bump(t, TT0, TT1, 0.18); if (a < 0.02) return;
  ctx.fillStyle = 'rgba(4,6,14,' + (0.55 * a).toFixed(3) + ')'; ctx.fillRect(0, 0, W, H);
  ctx.font = 'bold 84px CapFont';
  const ls = wrap(ctx, 'WHAT DID A RAILWAY SIGNALMAN ACTUALLY DO ALL DAY?', 1180);
  const y0 = 430;
  claim('ttlcard', 160, y0 - 74, 1600, ls.length * 96 + 16, t);
  ls.forEach((ln, k) => outlined(ctx, ln, W / 2, y0 + k * 96, 84, '#f4ecd8', 'center', a));
  label(ctx, 'ttltag', 'QUINTINSHILL \u00b7 22 MAY 1915', W / 2, y0 + ls.length * 96 + 28, 40, ORG, a, t, 'center');
}
function drawColdOpen(ctx, t) {
  ctx.fillStyle = '#04060d'; ctx.fillRect(0, 0, W, H);
  if (t > 0.3) {
    const a = 1 - ramp(t, 0.3, 1.0), fx = lerp(-300, W + 300, ramp(t, 0.3, 0.95));
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createLinearGradient(fx - 260, 0, fx + 260, 0);
    g.addColorStop(0, 'rgba(255,150,60,0)'); g.addColorStop(0.5, `rgba(255,170,70,${0.55 * a})`); g.addColorStop(1, 'rgba(255,150,60,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.restore();
  }
}
function overlays(ctx, t) {
  if (t < 1.2) return;
  const sec = sceneAt(t);
  const ca = t < 2.2 ? ramp(t, 1.6, 2.2) : 1;
  const clbl = sec === 8 && t >= cueT(8, 15, 0) - 0.3 ? 'DEC 1916' : CLOCK_LBL[sec];
  if (ca > 0.02 && !(sec === 9 && shotAt(t).ft > 0.76)) drawClock24(ctx, 1690, 205, 84, clockMin(t), clbl, ca, t);
  drawTitleCard(ctx, t);
  for (const c of CARDS) {
    if (c.sec !== sec) continue;
    const t0 = CUE_T[G(c.sec, c.cue)], t1 = cueEnd(c.sec, c.cue + (c.span ? c.span - 1 : 0)), a = bump(t, t0, t1, Math.min(0.2, (t1 - t0) * 0.3));
    if (a < 0.02) continue;
    if (c.kind === 'num') drawNum(ctx, c, a, t, t0, t1);
    else if (c.kind === 'quote') drawQuoteCard(ctx, c, a, t);
    else if (c.kind === 'q') drawQCardMap(ctx, c, a, t);
    else if (c.kind === 'stamp') drawStamp(ctx, c, a, t);
    else drawSmall(ctx, c, a, t);
  }
  if (sec === 1 && shotAt(t).shot >= 4) { const a = bump(t, cueT(1, 13, 0), cueEnd(1, 13), 0.2); if (a > 0.02) drawLowerThird(ctx, a, t); }
  if (sec === 3 && shotAt(t).shot === 2) drawQTimer(ctx, shotAt(t).f, t);
  if (sec === 6 && !isBlack(t) && shotAt(t).shot === 3) label(ctx, 'recon', 'RECONSTRUCTION', 90, 340, 36, PALE, 0.85, t, 'left');
}
function drawQCardMap(ctx, c, a, t) {
  ctx.font = 'bold 64px CapFont'; const w0 = ctx.measureText(c.txt).width;
  label(ctx, 'q' + c.sec + c.cue, c.txt, W / 2, 750, Math.max(30, Math.min(64, Math.floor(64 * 1400 / Math.max(1, w0)))), '#ffd9a8', a, t, 'center');
}
function drawEndCardText(ctx, t) {
  const st = shotAt(t); if (st.sec !== 9 || st.ft < 0.80) return;
  const a = ramp(st.ft, 0.80, 0.87);
  const y0 = 330;
  ctx.save(); ctx.globalAlpha = a * 0.78; ctx.fillStyle = 'rgba(6,9,18,0.85)'; ctx.fillRect(0, y0 - 96, W, 590); ctx.restore();
  claim('endcard', 0, y0 - 96, W, 590, t);
  outlined(ctx, 'A PROMISE MADE BY MACHINERY,', W / 2, y0, 60, '#f4ecd8', 'center', a);
  outlined(ctx, 'KEPT BY MEMORY', W / 2, y0 + 78, 60, '#f4ecd8', 'center', a);
  outlined(ctx, 'MORE FORGOTTEN JOBS, REBUILT FROM REAL RECORDS', W / 2, y0 + 186, 44, '#ffd9a8', 'center', a);
  outlined(ctx, 'SUBSCRIBE', W / 2, y0 + 262, 54, ORG, 'center', a * (0.75 + 0.25 * Math.sin(t * 3)));
  outlined(ctx, 'BASED ON PUBLISHED ACCOUNTS OF THE INQUIRY AND TRIAL', W / 2, y0 + 322, 30, PALE, 'center', a);
  outlined(ctx, 'SOURCES: NATIONAL RECORDS OF SCOTLAND \u00b7 THE NATIONAL ARCHIVES \u00b7 WIKIPEDIA (INQUIRY SUMMARY)', W / 2, y0 + 356, 30, PALE, 'center', a);
  outlined(ctx, 'REMEMBERED AT LARBERT STATION', W / 2, y0 + 402, 30, PALE, 'center', a);
  outlined(ctx, 'NO IMPACT, FIRE OR INJURIES ARE SHOWN', W / 2, y0 + 448, 30, PALE, 'center', a);
}
