// @@CARDS@@
// The 46 card texts from the builder brief section G - the only allowed on-screen card texts.
// Each card starts on the first word of its own sentence; spans cover multi-cue sentences.
const CARDS = [
  { sec: 0, cue: 2, kind: 'quote', txt: '"SAY, OLD MAN, WE ARE STOPPED AND SURROUNDED BY ICE."' },
  { sec: 0, cue: 4, kind: 'quote', txt: '"SHUT UP, SHUT UP, I AM BUSY; I AM WORKING CAPE RACE."' },
  { sec: 0, cue: 6, kind: 'small', txt: 'ONE OPERATOR \u00b7 ON DUTY SINCE 7 AM' },
  { sec: 1, cue: 1, span: 2, kind: 'small', txt: 'THE WIRELESS SUITE \u00b7 SILENT ROOM \u00b7 MARCONI ROOM \u00b7 BED ROOM \u00b7 ONE SUMMARY, SOURCE UNNAMED' },
  { sec: 1, cue: 4, kind: 'small', txt: 'TWO OPERATORS \u00b7 JACK PHILLIPS, CHIEF \u00b7 HAROLD BRIDE, ASSISTANT' },
  { sec: 1, cue: 6, span: 3, kind: 'q', txt: '1 \u00b7 WHAT WAS THE WIRELESS ROOM FOR? | 2 \u00b7 WHY DID A FRIENDLY WARNING SOUND LIKE NOISE? | 3 \u00b7 WHAT DID THE SAME JOB LOOK LIKE ON THE OTHER SHIP?' },
  { sec: 2, cue: 1, span: 3, kind: 'small', txt: 'A WATCH OF SIX HOURS \u00b7 PHILLIPS 8 PM TO 2 AM \u00b7 BRIDE 2 AM TO 8 AM' },
  { sec: 2, cue: 5, kind: 'small', txt: 'BRIDE TOOK OVER AT MIDNIGHT \u00b7 TWO HOURS EARLY' },
  { sec: 2, cue: 8, kind: 'quote', txt: '"I WAS WRITING UP THE ACCOUNTS."', src: 'HAROLD BRIDE' },
  { sec: 3, cue: 1, kind: 'small', txt: 'MARCONIGRAMS \u00b7 PASSENGERS\u2019 PERSONAL MESSAGES' },
  { sec: 3, cue: 2, span: 3, kind: 'small', txt: 'ABOUT 250 TELEGRAMS \u00b7 SOUTHAMPTON TO CAPE RACE \u00b7 BRIDE' },
  { sec: 3, cue: 6, span: 2, kind: 'quote', txt: '"I WAS DELIVERING THEM FOR MR. PHILLIPS."', src: 'BRIDE' },
  { sec: 3, cue: 8, span: 2, kind: 'small', txt: 'MESSAGES FOR THE CAPTAIN CAME THROUGH \u201cALL THE TIME\u201d' },
  { sec: 4, cue: 1, span: 2, kind: 'quote', txt: '"IT WAS A 5 KILOWATT, THE DISK DISCHARGER FITTED WITH MAGNETIC DETECTOR AND VALVE AND RECEIVER AND EMERGENCY GEARS."', src: 'BRIDE' },
  { sec: 4, cue: 4, kind: 'small', txt: 'THE AERIAL \u00b7 WIRES BETWEEN THE TWO MASTS' },
  { sec: 4, cue: 7, span: 3, kind: 'small', txt: 'EVANS \u00b7 FURTHEST REACH 250 MILES \u00b7 60-VOLT DYNAMO' },
  { sec: 4, cue: 11, kind: 'small', txt: 'TITANIC \u00b7 HIGHER AERIAL \u00b7 MORE SENSITIVE DETECTOR \u00b7 EVANS\u2019S UNDERSTANDING' },
  { sec: 4, cue: 12, span: 2, kind: 'small', txt: 'NEARLY SIX HOURS TO REPAIR THE SET \u00b7 BRIDE\u2019S LETTER' },
  { sec: 5, cue: 0, span: 2, kind: 'small', txt: 'ICE WARNINGS \u00b7 LA TOURAINE \u00b7 CARONIA \u00b7 NOORDAM \u00b7 AMERIKA \u00b7 BALTIC \u00b7 CALIFORNIAN' },
  { sec: 5, cue: 3, kind: 'quote', txt: '"THREE LARGE BERGS FIVE MILES TO SOUTHWARD OF US."', src: 'THE CALIFORNIAN\u2019S MESSAGE' },
  { sec: 5, cue: 6, span: 2, kind: 'quote', txt: '\u201cIT IS ALL RIGHT. I HEARD YOU SENDING IT TO THE \u2018ANTILLIAN,\u2019 AND I HAVE GOT IT.\u201d', src: 'EVANS' },
  { sec: 5, cue: 9, span: 2, kind: 'quote', txt: 'AMERICAN INQUIRY \u00b7 \u201cI RECEIVED THAT MESSAGE MYSELF AND DELIVERED IT TO THE CAPTAIN.\u201d', src: 'BRIDE' },
  { sec: 5, cue: 11, span: 3, kind: 'small', txt: 'BRITISH INQUIRY \u00b7 DELIVERED TO THE OFFICER ON THE BRIDGE \u00b7 ABOUT TWO MINUTES \u00b7 BRIDE' },
  { sec: 5, cue: 15, span: 2, kind: 'small', txt: 'MESABA WARNING \u00b7 REACHED THE BRIDGE? NOT CLEAR' },
  { sec: 6, cue: 0, kind: 'small', txt: 'ONE OPERATOR \u00b7 NO ASSISTANT' },
  { sec: 6, cue: 1, span: 8, kind: 'small', txt: 'ON WATCH \u00b7 7:00 TO 8:30 \u00b7 9:00 TO 12:30 \u00b7 1:00 TO 3:00 \u00b7 3:00 TO 5:30 \u00b7 6:00 TO 11:20 \u00b7 BREAKFAST AND DINNER' },
  { sec: 6, cue: 9, kind: 'small', txt: 'NEARLY 15 HOURS ON WATCH \u00b7 ADDED UP FROM EVANS\u2019S OWN TIMES' },
  { sec: 6, cue: 10, span: 2, kind: 'small', txt: 'AT NIGHT \u00b7 TITANIC\u2019S PAIR \u00b7 6 HOURS EACH' },
  { sec: 7, cue: 3, kind: 'quote', txt: '\u201cSHUT UP, SHUT UP, I AM BUSY.\u201d', src: 'US INQUIRY' },
  { sec: 7, cue: 4, kind: 'quote', txt: '\u201cKEEP OUT.\u201d', src: 'BRITISH INQUIRY' },
  { sec: 7, cue: 5, span: 3, kind: 'quote', txt: '\u201cDDD\u201d \u00b7 READ AS \u201cKEEP OUT; I AM WORKING CAPE RACE\u201d', src: 'WIKIPEDIA\u2019S ACCOUNT' },
  { sec: 7, cue: 9, span: 2, kind: 'small', txt: 'ABOUT 11:30 PM \u00b7 SHIP\u2019S TIME \u00b7 PHONES DOWN' },
  { sec: 7, cue: 11, kind: 'quote', txt: '\u201cAS A RULE. IT ALL DEPENDS WHERE WE ARE.\u201d', src: 'EVANS' },
  { sec: 7, cue: 17, kind: 'quote', txt: '\u201cAND, OF COURSE, YOU CANNOT DO THAT WHEN YOU ARE ASLEEP IN BED?\u201d \u201cNO.\u201d', src: 'EVANS' },
  { sec: 7, cue: 18, kind: 'small', txt: 'HE NEVER RECEIVED THE CALL FOR HELP \u00b7 EVANS, US INQUIRY' },
  { sec: 8, cue: 0, kind: 'small', txt: 'CARPATHIA \u00b7 HAROLD COTTAM \u00b7 MARCONI OPERATOR' },
  { sec: 8, cue: 4, kind: 'quote', txt: '\u201cI WAS WAITING FOR THE PARISIAN.\u201d', src: 'COTTAM' },
  { sec: 8, cue: 6, span: 4, kind: 'quote', txt: '\u201cCOME AT ONCE. IT IS A DISTRESS MESSAGE; C. Q. D.\u201d', src: 'COTTAM' },
  { sec: 8, cue: 12, kind: 'quote', txt: '\u201cA MATTER OF A COUPLE OF MINUTES.\u201d', src: 'COTTAM' },
  { sec: 8, cue: 13, span: 2, kind: 'small', txt: 'THE CAPTAIN WROTE THE POSITION ON \u201cA LITTLE SLIP OF PAPER\u201d' },
  { sec: 8, cue: 16, kind: 'small', txt: 'CQD \u00b7 MARCONI OPERATORS, 1904' },
  { sec: 8, cue: 17, kind: 'small', txt: 'SOS \u00b7 RATIFIED 1908' },
  { sec: 8, cue: 18, span: 2, kind: 'small', txt: 'ABOUT 2 AM \u00b7 POWER ALMOST GONE' },
  { sec: 9, cue: 1, kind: 'small', txt: 'RADIO ACT OF 1912 \u00b7 SHIPS TO MAN DISTRESS FREQUENCIES AROUND THE CLOCK (SINGLE SOURCE)' },
  { sec: 10, cue: 0, kind: 'small', txt: 'WHAT DID A TITANIC WIRELESS OPERATOR ACTUALLY DO ALL DAY?' },
  { sec: 10, cue: 5, span: 2, kind: 'small', txt: 'A TELEGRAM OFFICE WITH A LIFELINE ATTACHED.' }
];
// @@CLOCK@@
const CLOCK_LBL = ['', 'THE WIRELESS SUITE', 'THE ROTA', 'THE TRAFFIC', 'THE MACHINE', 'THE WARNINGS', 'THE OTHER DESK', 'THE ANSWER', 'THE ONE WHO LISTENED', 'THE RULE', '']; // the writer doc's section titles
const atMin = m => m / (24 * 60);
function clockMin(t) { return atMin(0); }
// @@OVERLAYS@@
function drawTitleCard(ctx, t) {
  const a = bump(t, TT0, TT1, 0.18); if (a < 0.02) return;
  ctx.fillStyle = 'rgba(4,6,14,' + (0.55 * a).toFixed(3) + ')'; ctx.fillRect(0, 0, W, H);
  ctx.font = 'bold 78px CapFont';
  const ls = wrap(ctx, 'WHAT DID THE TITANIC\u2019S WIRELESS OPERATORS ACTUALLY DO ALL DAY?', 1240);
  const y0 = 430;
  claim('ttlcard', 160, y0 - 74, 1600, ls.length * 92 + 16, t);
  ls.forEach((ln, k) => outlined(ctx, ln, W / 2, y0 + k * 92, 78, '#f4ecd8', 'center', a));
  label(ctx, 'ttltag', 'THE NORTH ATLANTIC \u00b7 APRIL 1912', W / 2, y0 + ls.length * 92 + 28, 40, ORG, a, t, 'center');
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
  if (ca < 0.02 || (sec === 10 && shotAt(t).ft > 0.76)) return;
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
  const st = shotAt(t); if (st.sec !== 10 || st.shot !== 2) return;                      // the end card rides the last shot only
  const a = ramp(st.f, 0.10, 0.40);
  const y0 = 330;
  ctx.save(); ctx.globalAlpha = a * 0.78; ctx.fillStyle = 'rgba(6,9,18,0.85)'; ctx.fillRect(0, y0 - 96, W, 590); ctx.restore();
  claim('endcard', 0, y0 - 96, W, 590, t);
  outlined(ctx, 'A TELEGRAM OFFICE WITH A LIFELINE ATTACHED.', W / 2, y0, 60, '#f4ecd8', 'center', a);
  outlined(ctx, 'MORE FORGOTTEN JOBS, REBUILT FROM REAL RECORDS', W / 2, y0 + 110, 44, '#ffd9a8', 'center', a);
  outlined(ctx, 'SUBSCRIBE', W / 2, y0 + 186, 54, ORG, 'center', a * (0.75 + 0.25 * Math.sin(t * 3)));
  outlined(ctx, 'BASED ON PUBLISHED ACCOUNTS AND SURVIVING RECORDS', W / 2, y0 + 246, 30, PALE, 'center', a);
  outlined(ctx, 'SOURCES: US SENATE AND BRITISH INQUIRY TRANSCRIPTS (TITANICINQUIRY.ORG)', W / 2, y0 + 286, 30, PALE, 'center', a);
  outlined(ctx, 'RADIO RULES: NATIONAL INSTITUTE OF STANDARDS AND TECHNOLOGY', W / 2, y0 + 324, 30, PALE, 'center', a);
  outlined(ctx, 'NO SINKING OR CASUALTIES ARE SHOWN', W / 2, y0 + 374, 30, PALE, 'center', a);
}
