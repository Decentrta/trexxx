// @@CARDS@@
const CARDS = [
  { sec: 0, cue: 0, span: 1, kind: 'num', main: () => '20 SECONDS', sub: 'TO SEND A SHORT SIGNAL', col: ORG },
  { sec: 0, cue: 1, span: 3, kind: 'num', main: () => 'ABOUT A MINUTE', sub: 'TO TAKE A BEARING', col: '#ffffff' },
  { sec: 0, cue: 4, span: 1, kind: 'small', txt: 'ONE ESTIMATE \u00b7 ABOUT 1 IN 4 U-BOATS SUNK' },
  { sec: 1, cue: 0, span: 1, kind: 'small', txt: 'THREE QUESTIONS' },
  { sec: 1, cue: 1, kind: 'q', txt: 'WHAT WAS HE LISTENING FOR?' },
  { sec: 1, cue: 2, kind: 'q', txt: 'WHY WAS SENDING SO DANGEROUS?' },
  { sec: 1, cue: 3, kind: 'q', txt: 'WHAT HAPPENED WHEN THE ENEMY GOT THE MACHINE?' },
  { sec: 2, cue: 0, span: 2, kind: 'small', txt: 'HQ ASHORE DID THE TALKING' },
  { sec: 2, cue: 2, span: 2, kind: 'small', txt: 'BROADCAST TIMES \u00b7 HIGH FREQUENCY' },
  { sec: 2, cue: 4, span: 2, kind: 'small', txt: 'EVERY MESSAGE NUMBERED' },
  { sec: 2, cue: 7, kind: 'num', main: () => 'ON THE SURFACE', sub: 'TO RECEIVE ON HIGH FREQUENCY', col: ORG },
  { sec: 2, cue: 8, span: 2, kind: 'small', txt: 'SUBMERGED \u00b7 THE LOW-FREQUENCY LOOP' },
  { sec: 2, cue: 13, kind: 'small', txt: 'A DIARY FOUND ON U-505' },
  { sec: 2, cue: 14, kind: 'quote', txt: '"In the radio room it never gets below 38\u00b0 C [100\u00b0 F]."', src: 'U-505 DIARY, 1944 (TRANSLATION)' },
  { sec: 3, cue: 0, span: 2, kind: 'num', main: () => 'THE SHORT SIGNAL BOOK', sub: 'COMMON PHRASES \u2192 SHORT CODE', col: ORG },
  { sec: 3, cue: 2, kind: 'num', main: () => 'ABOUT 25 CHARACTERS', sub: 'A TYPICAL REPORT', col: '#ffffff' },
  { sec: 3, cue: 4, span: 3, kind: 'num', main: () => 'ENIGMA', sub: 'SCRAMBLED THE RESULT', col: ORG },
  { sec: 3, cue: 7, span: 2, kind: 'small', txt: 'OFF THE AIR BEFORE A BEARING' },
  { sec: 3, cue: 9, span: 2, kind: 'num', main: () => 'ABOUT 20 SECONDS', sub: 'A ROUTINE MESSAGE', col: '#ffffff' },
  { sec: 4, cue: 0, span: 2, kind: 'num', main: () => 'U-505 \u00b7 1944', sub: 'A FOLDER OF RADIO PAPERS', col: ORG },
  { sec: 4, cue: 2, kind: 'small', txt: '8 JANUARY \u2013 18 FEBRUARY' },
  { sec: 4, cue: 3, kind: 'small', txt: 'SMALL STRIPS AND PIECES OF PAPER' },
  { sec: 4, cue: 4, kind: 'small', txt: 'EVERY MESSAGE: DATE + TIME' },
  { sec: 4, cue: 5, span: 2, kind: 'small', txt: 'SCHEDULES OF FREQUENCIES' },
  { sec: 4, cue: 6, kind: 'small', txt: 'ATLANTIC \u00b7 AFRICA \u00b7 DIANA \u00b7 IRELAND' },
  { sec: 4, cue: 7, kind: 'small', txt: 'INSTRUCTIONS \u00b7 25 JANUARY' },
  { sec: 5, cue: 0, span: 2, kind: 'num', main: () => 'ABOUT A MINUTE', sub: 'OLD LOOP-ANTENNA BEARING', col: '#ffffff' },
  { sec: 5, cue: 2, span: 2, kind: 'num', main: () => 'HUFF-DUFF', sub: 'A BEARING ALMOST AT ONCE', col: ORG },
  { sec: 5, cue: 4, span: 2, kind: 'small', txt: 'CARRIED BY CONVOY ESCORTS' },
  { sec: 5, cue: 6, span: 2, kind: 'small', txt: 'RADAR ON THE SURFACE \u00b7 SONAR UNDER' },
  { sec: 5, cue: 8, span: 2, kind: 'small', txt: '20 SECONDS IS STILL TOO LONG' },
  { sec: 5, cue: 9, span: 3, kind: 'num', main: () => 'UNDER HALF A SECOND', sub: 'A WHOLE MESSAGE, BY MACHINE', col: '#ffffff' },
  { sec: 5, cue: 12, kind: 'small', txt: 'EVERY TRANSMISSION WAS A RISK' },
  { sec: 6, cue: 0, span: 3, kind: 'num', main: () => '9 MAY 1941', sub: 'U-110 \u00b7 CONVOY OB 318', col: ORG },
  { sec: 6, cue: 2, kind: 'small', txt: 'THE BOAT WAS BOARDED' },
  { sec: 6, cue: 3, kind: 'num', main: () => 'ENIGMA + SHORT SIGNAL BOOK', sub: 'TAKEN FROM U-110', col: '#ffffff' },
  { sec: 6, cue: 10, span: 3, kind: 'num', main: () => 'SHARK', sub: 'FOUR-ROTOR KEY \u00b7 FEBRUARY 1942', col: ORG },
  { sec: 6, cue: 12, span: 2, kind: 'small', txt: 'BLACKED OUT UNTIL 30 OCTOBER' },
  { sec: 6, cue: 16, span: 2, kind: 'num', main: () => '4 JUNE 1944', sub: 'U-505 CAPTURED \u00b7 ROTORS, CODEBOOKS, RADIO GEAR', col: ORG },
  { sec: 7, cue: 0, span: 2, kind: 'num', main: () => '57 U-BOATS', sub: 'AT THE START \u00b7 AT LEAST 300 WANTED', col: '#ffffff' },
  { sec: 7, cue: 2, kind: 'num', main: () => 'ABOUT 700 LOST', sub: 'WITH ABOUT 30,000 CREWMEN \u00b7 ONE ESTIMATE', col: '#ffffff' },
  { sec: 8, cue: 0, span: 2, kind: 'num', main: () => 'HIRSCHFELD \u00b7 U-109', sub: 'SENIOR TELEGRAPHIST', col: ORG },
  { sec: 8, cue: 1, span: 2, kind: 'small', txt: 'A DIARY \u2014 A COURT-MARTIAL OFFENCE' },
  { sec: 8, cue: 3, span: 2, kind: 'small', txt: 'ANOTHER DIARY \u00b7 FOUND ON U-505' },
  { sec: 8, cue: 7, kind: 'quote', txt: '"We have already gone three evenings without sausage."', src: 'DIARY FOUND ON U-505' },
  { sec: 8, cue: 8, span: 2, kind: 'small', txt: 'A REPAIRED RECEIVER \u00b7 A CAKE IN TIN CANS' },
  { sec: 8, cue: 10, kind: 'quote', txt: '"I\u2019m not really in the mood to write anything."', src: 'DIARY FOUND ON U-505' },
  { sec: 8, cue: 11, kind: 'num', main: () => 'LAST ENTRY \u00b7 4 JUNE 1944', col: '#ffffff' },
  { sec: 8, cue: 12, kind: 'small', txt: 'THE DAY THE BOAT WAS CAPTURED' },
  { sec: 9, cue: 0, span: 3, kind: 'small', txt: 'LISTEN \u00b7 CHECK THE NUMBERS \u00b7 SEND \u00b7 WAIT' },
  { sec: 9, cue: 4, span: 2, kind: 'num', main: () => 'HIDDEN BY THE SEA', sub: 'GIVEN AWAY BY THE AIR', col: ORG },
];
// @@CLOCK@@
const CLOCK_LBL = ['THE RADIO ROOM', 'THREE QUESTIONS', 'THE WATCH', 'THE MACHINE', 'THE PAPER', 'THE PROBLEM', 'THE STORY', 'THE NUMBERS', 'THE DIARIES', 'TODAY'];
const atMin = m => m / (24 * 60);
function clockMin(t) { return atMin(0); }
// @@OVERLAYS@@
function drawTitleCard(ctx, t) {
  const a = bump(t, TT0, TT1, 0.18); if (a < 0.02) return;
  ctx.fillStyle = 'rgba(4,6,14,' + (0.55 * a).toFixed(3) + ')'; ctx.fillRect(0, 0, W, H);
  ctx.font = 'bold 84px CapFont';
  const ls = wrap(ctx, 'WHAT DID A U-BOAT RADIO OPERATOR ACTUALLY DO ALL DAY?', 1180);
  const y0 = 430;
  claim('ttlcard', 160, y0 - 74, 1600, ls.length * 96 + 16, t);
  ls.forEach((ln, k) => outlined(ctx, ln, W / 2, y0 + k * 96, 84, '#f4ecd8', 'center', a));
  label(ctx, 'ttltag', 'THE ATLANTIC \u00b7 1941\u20131944', W / 2, y0 + ls.length * 96 + 28, 40, ORG, a, t, 'center');
}
function drawColdOpen(ctx, t) {
  ctx.fillStyle = '#04060d'; ctx.fillRect(0, 0, W, H);
  if (t > 0.3) {
    const a = 1 - ramp(t, 0.3, 1.0), fx = lerp(-300, W + 300, ramp(t, 0.3, 0.95));
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createLinearGradient(fx - 260, 0, fx + 260, 0);
    g.addColorStop(0, 'rgba(255,150,60,0)'); g.addColorStop(0.5, `rgba(120,170,255,${0.45 * a})`); g.addColorStop(1, 'rgba(120,150,255,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.restore();
  }
}
function drawDateChip(ctx, t) {
  const sec = sceneAt(t), ca = t < 2.2 ? ramp(t, 1.6, 2.2) : 1;
  if (ca < 0.02 || (sec === 9 && shotAt(t).ft > 0.76)) return;
  const lbl = CLOCK_LBL[sec];
  ctx.font = 'bold 30px CapFont'; const w = ctx.measureText(lbl).width;
  ctx.save(); ctx.globalAlpha = ca * 0.9; ctx.fillStyle = 'rgba(8,12,24,0.88)'; ctx.fillRect(1576, 150, w + 76, 64); ctx.strokeStyle = 'rgba(255,214,150,0.5)'; ctx.lineWidth = 3; ctx.strokeRect(1576, 150, w + 76, 64); ctx.restore();
  claim('chip', 1570, 144, w + 88, 76, t);
  outlined(ctx, lbl, 1614, 182, 30, PALE, 'left', ca);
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
  if (sec === 1 && shotAt(t).shot === 2) { const a = bump(t, cueT(1, 4, 0), cueEnd(1, 4), 0.2); if (a > 0.02) drawLowerThird(ctx, a, t); }
  if (sec === 6 && !isBlack(t) && shotAt(t).shot <= 1) label(ctx, 'recon', 'RECONSTRUCTION', 90, 340, 36, PALE, 0.85, t, 'left');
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
  outlined(ctx, 'HIDDEN BY THE SEA,', W / 2, y0, 60, '#f4ecd8', 'center', a);
  outlined(ctx, 'GIVEN AWAY BY THE AIR', W / 2, y0 + 78, 60, '#f4ecd8', 'center', a);
  outlined(ctx, 'MORE FORGOTTEN JOBS, REBUILT FROM REAL RECORDS', W / 2, y0 + 186, 44, '#ffd9a8', 'center', a);
  outlined(ctx, 'SUBSCRIBE', W / 2, y0 + 262, 54, ORG, 'center', a * (0.75 + 0.25 * Math.sin(t * 3)));
  outlined(ctx, 'BASED ON PUBLISHED ACCOUNTS AND SURVIVING RECORDS', W / 2, y0 + 322, 30, PALE, 'center', a);
  outlined(ctx, 'SOURCES: US NAVY HISTORY AND HERITAGE COMMAND \u00b7 U-BOAT ARCHIVE \u00b7 WIKIPEDIA', W / 2, y0 + 356, 30, PALE, 'center', a);
  outlined(ctx, 'NO FIGHTING OR CASUALTIES ARE SHOWN', W / 2, y0 + 402, 30, PALE, 'center', a);
}
