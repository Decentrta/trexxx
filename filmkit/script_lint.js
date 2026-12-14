'use strict';
// script_lint.js — checks a narration script against SCRIPT_TEMPLATE.md before any picture is built.
//
//   node script_lint.js <script.txt> [--minutes 8] [--facts facts.json] [--against a.txt b.json …]
//   node script_lint.js <narration.json> --raw        (an old script with no tags: metrics + the checks that need none)
//
// Script format (same file build_narration.js reads):
//   ## COLD OPEN            section headings (## NAME). First must be COLD OPEN, second PROMISE, last ANSWER.
//   Spoken line.            one or more spoken lines per section
//   [LOOP A: question]      opens curiosity loop A here (not spoken)
//   [PAYOFF A]              closes loop A here
//   [F07] [F07,F12]         the facts.json claim(s) the sentence before rests on
//   [VIS: …] [anything]     picture/voice directions (not spoken)
//
// Exit 1 on any E (error). W (warning) lines are for the human/agent to judge.
// Codes: S1 cold open · S2 first loop · S3 loops close · S4 loop coverage + rehooks · S5 sentence length
//        S6 causal chain · S7 citations spoken · S8 list dumps · S9 filler/meta · S10 digits · S11 length
//        S12 repeated wording across episodes · S13 call to action · S14 facts · S15 viewer address · S16 long quotes
const fs = require('fs');

const WPM = 145;                                                                        // planning pace (speech incl. short pauses)
const ATTRIB = /\b(according to|wikipedia|one account|another account|one estimate|one summary|the record|records? show|sources? (say|says|differ)|historians)\b/gi;
const HEDGE = /\b(one account|by one account|one description|reportedly|may|might|perhaps|probably|about|nearly|around|said|says|told|claimed|remembered|recalled|according|accounts differ|not clear)\b/i;
const FILLER = /\b(in this video|today we('| a)re|today we will|let'?s dive|dive in|without further ado|before we begin|stay tuned|we will not show|make sure to|hey guys|welcome back|smash (that|the)|don'?t forget to|buckle up|you won'?t believe)\b/i;
const CAUSAL = /\b(but|so|therefore|because|until|which meant|that is why|that's why|instead|yet|unless|so that|though|however|still)\b/i;
const CTA = /\b(subscribe|follow|like the video|hit the bell|comment)\b/i;
const NUMWORD = /\b(\d[\d,.]*|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty|thirty|forty|fifty|sixty|hundred|thousand|million)\b/i;

function parse(file, raw) {
  const txt = fs.readFileSync(file, 'utf8');
  if (/\.json$/i.test(file)) {                                                          // narration.json: no tags, positional sections
    const arr = JSON.parse(txt);
    return arr.map((s, i) => ({ name: i === 0 ? 'COLD OPEN' : i === arr.length - 1 ? 'ANSWER' : i === 1 ? 'PROMISE' : `S${i + 1}`, text: String(s), tags: [] }));
  }
  const secs = []; let cur = null;
  for (const line of txt.split('\n')) {
    if (line.startsWith('## ')) { cur = { name: line.slice(3).trim().toUpperCase(), text: '', tags: [] }; secs.push(cur); continue; }
    if (!cur || !line.trim()) continue;
    let rest = line;
    rest = rest.replace(/\[([^\]]*)\]/g, (m, inner) => { cur.tags.push({ at: words(cur.text + ' ' + rest.slice(0, rest.indexOf(m))).length, tag: inner.trim() }); return ' '; });
    cur.text += ' ' + rest.trim();
  }
  for (const s of secs) s.text = s.text.replace(/\s+/g, ' ').trim();
  return secs;
}
const words = s => s.split(/\s+/).filter(w => /[A-Za-z0-9]/.test(w));
const sentences = s => {                                                        // split at . ! ? outside quotes
  const out = []; let cur = '', q = false;
  for (let i = 0; i < s.length; i++) { const ch = s[i]; cur += ch;
    if (ch === '"' ) q = !q; else if (ch === '“') q = true; else if (ch === '”') q = false;
    if (!q && /[.!?]/.test(ch) && (i + 1 >= s.length || /\s/.test(s[i + 1]))) { out.push(cur.trim()); cur = ''; }
    else if (q && /[.!?]/.test(ch) && /["”]/.test(s[i + 1] || '')) { cur += s[++i]; q = false; if (i + 1 >= s.length || /\s/.test(s[i + 1])) { out.push(cur.trim()); cur = ''; } } }
  if (cur.trim()) out.push(cur.trim());
  return out.filter(x => words(x).length);
};

function lint(file, o = {}) {
  const E = [], W = [], M = {};
  const secs = parse(file, o.raw);
  if (!secs.length) return { E: ['no sections (## NAME headings)'], W, M };
  const all = secs.map(s => s.text).join(' '), nW = words(all).length;
  const sents = secs.flatMap((s, si) => sentences(s.text).map(t => ({ t, si })));
  // absolute word index of each tag
  let base = 0; const tags = [];
  for (const [si, s] of secs.entries()) { for (const tg of s.tags) tags.push({ ...tg, si, abs: base + tg.at }); base += words(s.text).length; }
  const secStart = []; { let b = 0; for (const s of secs) { secStart.push(b); b += words(s.text).length; } }
  M.words = nW; M.minutes = +(nW / WPM).toFixed(1); M.sections = secs.length; M.sentences = sents.length;
  M.avgSentence = +(nW / Math.max(1, sents.length)).toFixed(1);

  // structure
  if (!o.raw) {
    if (secs[0].name !== 'COLD OPEN') E.push(`structure: first section must be "## COLD OPEN" (is "${secs[0].name}")`);
    if (!secs[1] || secs[1].name !== 'PROMISE') E.push('structure: second section must be "## PROMISE"');
    if (secs[secs.length - 1].name !== 'ANSWER') E.push('structure: last section must be "## ANSWER"');
  }
  // S1 cold open
  const open = secs[0], first = sentences(open.text)[0] || '';
  if (words(first).length > 16) E.push(`S1 first sentence is ${words(first).length} words (max 16): "${first}"`);
  if (/^(on|in)\s+(the\s+)?(\w+\s+)?(of\s+)?(january|february|march|april|may|june|july|august|september|october|november|december|\w+teen|\d{3,4}|nineteen|eighteen|the (morning|evening|night|summer|winter))/i.test(first))
    W.push(`S1 the film opens on a date: "${first.slice(0, 60)}…" — open on a thing, an action or a line of dialogue; the date can come second`);
  const openW = words(open.text).length; M.coldOpenWords = openW;
  if (openW > 95) E.push(`S1 cold open is ${openW} words (~${Math.round(openW / WPM * 60)} s); keep it ≤ 95 (~40 s): the promise must start before 45 s`);
  // S2–S4 loops
  const loops = {};
  for (const tg of tags) {
    let m;
    if ((m = tg.tag.match(/^LOOP\s+(\w+)\s*:\s*(.+)$/i))) { if (loops[m[1]]) E.push(`S3 loop ${m[1]} opened twice`); loops[m[1]] = { open: tg.abs, q: m[2], si: tg.si }; }
    else if ((m = tg.tag.match(/^PAYOFF\s+(\w+)/i))) { if (!loops[m[1]]) E.push(`S3 [PAYOFF ${m[1]}] before/without [LOOP ${m[1]}: …]`); else loops[m[1]].close = tg.abs; }
  }
  const L = Object.entries(loops); M.loops = L.length;
  if (!o.raw) {
    const firstOpen = Math.min(...L.map(([, l]) => l.open), Infinity);
    if (firstOpen > 60) E.push(`S2 first loop opens at word ${firstOpen === Infinity ? 'never' : firstOpen} (~${Math.round(firstOpen / WPM * 60)} s); open the main question within 60 words (~25 s)`);
    for (const [k, l] of L) if (l.close == null) E.push(`S3 loop ${k} ("${l.q}") never pays off`);
    const main = loops.A ? ['A', loops.A] : L.sort((a, b) => a[1].open - b[1].open)[0];   // loop A = the title question
    if (!loops.A) E.push('S3 no [LOOP A: …] — loop A is the title question; open it in COLD OPEN or PROMISE and pay it off in ANSWER');
    else if (loops.A.si > 1) E.push('S3 loop A (the title question) must open in COLD OPEN or PROMISE');
    if (main && main[1].close != null && main[1].close < nW * 0.6) W.push(`S3 the main loop ${main[0]} pays off at ${Math.round(main[1].close / nW * 100)}% — keep the title question alive into the last third`);
    if (L.length < 4) E.push(`S4 only ${L.length} loops; plan ≥ 4 (main question + one per act + the turn)`);
    // coverage: between end of PROMISE and start of ANSWER, some loop must be open
    const from = secStart[2] || 0, to = secStart[secs.length - 1];
    let gap = 0, worst = 0, worstAt = 0;
    for (let w = from; w < to; w++) { const anyOpen = L.some(([, l]) => l.open <= w && (l.close == null || l.close > w)); gap = anyOpen ? 0 : gap + 1; if (gap > worst) { worst = gap; worstAt = w; } }
    if (worst > 40) E.push(`S4 ${worst} words (~${Math.round(worst / WPM * 60)} s) with no open question, ending near word ${worstAt} — open a new loop before the old one pays off`);
    const events = tags.filter(t => /^(LOOP|PAYOFF)\b/i.test(t.tag)).map(t => t.abs).sort((a, b) => a - b);
    let prev = 0; for (const e of [...events, nW]) { if (e - prev > 260) W.push(`S4 ${e - prev} words (~${Math.round((e - prev) / WPM * 60)} s) without a new question or a payoff (from word ${prev}) — add a rehook`); prev = e; }
  }
  // S5 sentence length
  for (const s of sents) { const n = words(s.t).length; if (n > 30) E.push(`S5 ${n}-word sentence (max 30): "${s.t.slice(0, 80)}…"`); else if (n > 22) W.push(`S5 ${n}-word sentence: "${s.t.slice(0, 70)}…"`); }
  if (M.avgSentence > 18) W.push(`S5 average sentence ${M.avgSentence} words — aim 9–16 for the ear`);
  // S6 causal chain
  const andThen = (all.match(/\band then\b/gi) || []).length; M.andThen = andThen;
  if (andThen > 2) W.push(`S6 "and then" ×${andThen} — replace with "but" / "so" / "therefore" (each beat should cause the next)`);
  for (let i = 2; i < secs.length - 1; i++) if (!CAUSAL.test(secs[i].text)) E.push(`S6 section ${secs[i].name} has no turn (but / so / because / until / instead…): it is a list of facts, not a step in the story`);
  // S7 attribution spoken
  const at = all.match(ATTRIB) || []; M.attributions = at.length; M.attribPer1000 = +(at.length / nW * 1000).toFixed(1);
  if (/\bwikipedia\b/i.test(all)) E.push('S7 "Wikipedia" is spoken — name sources on screen (card/end card); in the voice, hedge in ≤ 3 words ("by one account")');
  if (M.attribPer1000 > 6) W.push(`S7 ${at.length} spoken attributions (${M.attribPer1000}/1000 words) — move sourcing to cards; keep a hedge only where the claim is single-source or disputed`);
  // S8 list dumps
  for (const s of sents) { const caps = (s.t.match(/(?<![.!?]\s)(?<!^)\b[A-Z][a-z]+/g) || []).length, commas = (s.t.match(/,/g) || []).length;
    if (caps >= 5 || commas >= 5) W.push(`S8 list sentence (${caps} names, ${commas} commas): "${s.t.slice(0, 80)}…" — keep the one item that matters, put the rest on a card`); }
  // S9 filler/meta
  for (const s of sents) { const m = s.t.match(FILLER); if (m) E.push(`S9 filler/meta phrase "${m[0]}": "${s.t.slice(0, 70)}"`); }
  // S10 digits (TTS reads them unevenly; captions must match the voice)
  const dig = all.match(/\b\d[\d,.]*\b/g) || []; if (dig.length) W.push(`S10 digits in narration (${dig.slice(0, 6).join(', ')}) — spell numbers as they should be spoken`);
  // S11 length
  if (o.minutes) { const lo = o.minutes * WPM * 0.88, hi = o.minutes * WPM * 1.12; if (nW < lo || nW > hi) E.push(`S11 ${nW} words for ${o.minutes} min (want ${Math.round(lo)}–${Math.round(hi)} at ~${WPM} wpm)`); }
  for (const s of secs) { const n = words(s.text).length; if (n > 300) W.push(`S11 section ${s.name} is ${n} words (~${Math.round(n / WPM * 60)} s) — split it, or make sure it has its own loop`); }
  // S12 repeated wording across episodes (YouTube demonetises template-based, repetitive content)
  if (o.against && o.against.length) {
    const unq = t => t.replace(/[“"][^”"]*[”"]/g, ' '); const grams = t => { const w = words(unq(t).toLowerCase().replace(/[^a-z0-9' ]/g, ' ')); const g = new Set(); for (let i = 0; i + 6 < w.length; i++) g.add(w.slice(i, i + 7).join(' ')); return g; };
    const mine = grams(all), shared = new Set();
    for (const f of o.against) { const other = parse(f, /\.json$/i.test(f)).map(s => s.text).join(' '); for (const g of grams(other)) if (mine.has(g)) shared.add(g); }
    // merge overlapping 7-grams into phrases
    const phrases = []; const ws = words(unq(all).toLowerCase().replace(/[^a-z0-9' ]/g, ' '));
    let run = null; for (let i = 0; i + 6 < ws.length; i++) { const hit = shared.has(ws.slice(i, i + 7).join(' ')); if (hit && !run) run = [i, i + 7]; else if (hit) run[1] = i + 7; else if (run) { phrases.push(ws.slice(run[0], run[1]).join(' ')); run = null; } }
    if (run) phrases.push(ws.slice(run[0], run[1]).join(' '));
    M.sharedPhrases = phrases.length;
    for (const p of phrases) W.push(`S12 same wording as an earlier episode: "${p}"`);
    if (phrases.length > 3) E.push(`S12 ${phrases.length} phrases reused from earlier episodes — keep the format, rewrite the words (template-like repetition risks YouTube's inauthentic-content rule)`);
  }
  // S13 call to action
  const ctas = sents.filter(s => CTA.test(s.t)); M.cta = ctas.length;
  if (ctas.length > 1) E.push(`S13 ${ctas.length} call-to-action sentences (max 1)`);
  for (const c of ctas) if (c.si !== secs.length - 1 && !o.raw) E.push(`S13 call to action outside ANSWER: "${c.t.slice(0, 60)}" (a mid-video ask is where viewers leave)`);
  if (ctas[0] && words(ctas[0].t).length > 20) W.push(`S13 call to action is ${words(ctas[0].t).length} words — keep it ≤ 20 and give a reason (the next job)`);
  // S14 facts
  if (o.facts) {
    const F = JSON.parse(fs.readFileSync(o.facts, 'utf8')), byId = Object.fromEntries((Array.isArray(F) ? F : F.facts || []).map(f => [f.id, f]));
    const cited = tags.filter(t => /^F\d+/.test(t.tag)).flatMap(t => t.tag.split(/[ ,]+/).filter(Boolean).map(id => ({ id, si: t.si, abs: t.abs })));
    const allW = words(all), hedged = {};
    for (const c of cited) { const f = byId[c.id]; if (!f) { E.push(`S14 [${c.id}] is not in ${o.facts}`); continue; }
      if (f.status === 'not-found') E.push(`S14 [${c.id}] has status not-found: cut or re-source "${f.claim}"`);
      if (/to-verify|draft/.test(f.status)) W.push(`S14 [${c.id}] is ${f.status}: verify before voice`);
      if (/single-source|conflict/.test(f.status)) hedged[c.id] = hedged[c.id] || HEDGE.test(allW.slice(Math.max(0, c.abs - 35), c.abs + 1).join(' ')); }
    for (const [id, h] of Object.entries(hedged)) if (!h) W.push(`S14 [${id}] is ${byId[id].status} but no sentence citing it hedges it (one account / he said / the accounts differ…)`);
    M.factsCited = new Set(cited.map(c => c.id)).size;
  }
  if (!o.raw) { // every sentence with a number or a quote should be tagged with a fact id
    let si0 = 0; for (const [si, s] of secs.entries()) { let b = 0;
      for (const st of sentences(s.text)) { const n = words(st).length, end = b + n;
        const tagged = s.tags.some(t => /^F\d+/.test(t.tag) && t.at >= b && t.at <= end + 30);
        if (!tagged && (/[“"]/.test(st) || /\b\d|\b(hundred|thousand|million|percent|miles|metres|meters|kilometres|hours|minutes|seconds)\b/i.test(st)) && si !== secs.length - 1)
          W.push(`S14 number/quote without a fact id: "${st.slice(0, 70)}"`);
        b = end; } si0 += words(s.text).length; }
  }
  // S15 viewer address
  const you = (all.match(/\byou(r|'ll|'re)?\b/gi) || []).length; M.you = you;
  if (you < 3) W.push(`S15 the viewer is addressed ${you}× — put them in the job ("Put on the headphones…") at least 3 times`);
  // S16 long quotes
  for (const q of all.match(/[“"][^”"]{2,}[”"]/g) || []) if (words(q).length > 25) W.push(`S16 ${words(q).length}-word quote — cut to the shortest line that carries the point`);
  return { E, W, M };
}

module.exports = { lint, parse };

if (require.main === module) {
  const a = process.argv.slice(2); if (!a[0]) { console.error('usage: node script_lint.js <script.txt|narration.json> [--minutes N] [--facts facts.json] [--against files…] [--raw]'); process.exit(2); }
  const o = { raw: a.includes('--raw') || /\.json$/i.test(a[0]), against: [] };
  for (let i = 1; i < a.length; i++) { if (a[i] === '--minutes') o.minutes = +a[++i]; else if (a[i] === '--facts') o.facts = a[++i]; else if (a[i] === '--against') { while (a[i + 1] && !a[i + 1].startsWith('--')) o.against.push(a[++i]); } }
  const { E, W, M } = lint(a[0], o);
  console.log('script:', Object.entries(M).map(([k, v]) => `${k} ${v}`).join(' · '));
  for (const w of W) console.log('  W', w);
  for (const e of E) console.log('  E', e);
  console.log(E.length ? `SCRIPT LINT: ${E.length} error(s), ${W.length} warning(s)` : `SCRIPT LINT: passed (${W.length} warning(s) to judge)`);
  process.exit(E.length ? 1 : 0);
}
