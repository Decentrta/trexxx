'use strict';
// make_description.js — regenerates DESCRIPTION.md and SOURCES.md from the timeline and facts.json,
// then checks the YouTube limits. Run from the episode folder: node make_description.js
// Re-run after the final voice: the chapter timestamps follow the timing.
const fs = require('fs');
const TL = require('../../timeline.js');
const narration = require('./narration.json');
const T = TL.build({ narration, cdur: (() => { try { return require('./vcdur.json'); } catch (e) { return null; } })(), tails: 3, lastTail: 5 });
const facts = require('./facts.json');
const arr = facts.facts || facts;
const mmss = t => { const s = Math.round(t), m = Math.floor(s / 60); return m + ':' + String(s % 60).padStart(2, '0'); };

const SECS = [
  'Cold open — three taps on the key',
  'The promise — two desks, one ocean',
  'The rota — a working day',
  'The traffic — what went through the room',
  'The machine — what the set could reach',
  'The warnings — did they reach the bridge?',
  'The other desk — Evans, alone',
  'The one who listened — Cottam wakes the Carpathia',
  'The answer — back to the key',
];

const byUrl = new Map();
for (const f of arr) for (const s of (f.sources || [])) {
  if (!s.url) continue;
  if (!byUrl.has(s.url)) byUrl.set(s.url, { titles: new Set(), facts: new Set() });
  byUrl.get(s.url).titles.add(s.title);
  byUrl.get(s.url).facts.add(f.id);
}
const group = u => {
  if (/AmInq|USInq/.test(u)) return 'US SENATE INQUIRY';
  if (/BOTInq\d/.test(u)) return 'BRITISH INQUIRY';
  if (/BOTReport/.test(u)) return 'BRITISH WRECK COMMISSIONER\u2019S REPORT';
  return 'OTHER';
};
const shortLabel = (url, titles) => {
  const t = [...titles].join(' ');
  const day = t.match(/Day (\d+)/), who = t.match(/Evans|Bride|Cottam|Rostron|Boxhall|Lord/);
  if (group(url) === 'US SENATE INQUIRY') return 'Day ' + (day ? day[1] : '?') + (who ? ' — ' + who[0] : '');
  if (group(url) === 'BRITISH INQUIRY') return 'Day ' + (day ? day[1] : '?') + (who ? ' — ' + who[0] : '');
  if (group(url) === 'BRITISH WRECK COMMISSIONER\u2019S REPORT') return t.match(/Californian/) ? 'Report — the Californian' : 'Report — the messages';
  if (/USCG/.test(t)) return 'USCG Proceedings 2012 (Hersey)';
  if (/Installation/.test(t)) return 'Encyclopedia Titanica — the Marconi installation';
  if (/SOS/.test(t)) return 'Encyclopedia Titanica — the CQD position';
  if (/handbook|passenger handbook/i.test(t)) return 'White Star handbook 1911 (rates), via Encyclopedia Titanica';
  if (/Cape Race/.test(t)) return 'Wikipedia — Cape Race';
  if (/Magnetic detector/.test(t)) return 'Wikipedia — the magnetic detector';
  if (/Wireless Ship Act/.test(t)) return 'Wikipedia — the Wireless Ship Act';
  if (/Early Radio History/.test(t)) return 'Early Radio History — the 1912 amendment';
  if (/visitthecapitol/.test(url)) return 'US Capitol Visitor Center — the Radio Act of 1912';
  if (/RF Cafe/.test(t)) return 'RF Cafe — Titanic and the Marconi company';
  return [...titles][0].slice(0, 60);
};

const groups = { 'US SENATE INQUIRY': [], 'BRITISH INQUIRY': [], 'BRITISH WRECK COMMISSIONER\u2019S REPORT': [], 'OTHER': [] };
for (const [u, v] of byUrl) groups[group(u)].push({ url: u, label: shortLabel(u, v.titles), day: (u.match(/(?:AmInq|BOTInq)(\d+)/) || [0, 99])[1] });
for (const g of Object.values(groups)) g.sort((a, b) => a.day - b.day || a.label.localeCompare(b.label));

let d = [];
d.push('What Did a Titanic Wireless Operator Actually Do All Day?');
d.push('');
d.push('ON WATCH \u00b7 Episode 1. Rebuilt from the inquiry records: the Marconi room of the Titanic, its two operators, and the night of 14 April 1912 \u2014 the rota, the telegrams, the ice warnings, and the desk where the calls went on. No sinking and no casualties are shown: only the job, from real testimony.');
d.push('');
d.push('CHAPTERS');
d.push('0:00 ' + SECS[0]);
SECS.slice(1).forEach((nm, i) => d.push(mmss(T.SEC[i + 1].t0) + ' ' + nm));
d.push('');
d.push('SOURCES');
for (const g of Object.keys(groups)) { if (!groups[g].length) continue; d.push(''); d.push(g); groups[g].forEach(x => d.push(x.label + ' \u2014 ' + x.url)); }
d.push('');
d.push('(Chapter timestamps follow the current cut. Regenerate with node make_description.js after the final voice.)');
fs.writeFileSync('DESCRIPTION.md', d.join('\n') + '\n');

let s = [];
s.push('# SOURCES — On Watch ep. 1 (Titanic wireless operator)');
s.push('');
s.push('The full annotated list behind facts.json. The YouTube description carries a short version of the same links.');
s.push('');
for (const g of Object.keys(groups)) {
  if (!groups[g].length) continue;
  s.push('## ' + g);
  s.push('');
  for (const x of groups[g]) {
    const v = byUrl.get(x.url);
    s.push('- ' + [...v.titles].map(t => t.replace(/\s*\((verbatim[^)]*)?\)/g, '').trim()).filter(Boolean).join('; '));
    s.push('  ' + x.url);
    s.push('  used for: ' + [...v.facts].join(', '));
  }
  s.push('');
}
fs.writeFileSync('SOURCES.md', s.join('\n') + '\n');

const chapterLines = d.filter(l => /^\d+:\d\d /.test(l));
if (chapterLines[0] !== '0:00 ' + SECS[0]) throw new Error('DESCRIPTION.md: the first chapter must start at 0:00 (got "' + chapterLines[0] + '")');
if (d.join('\n').length > 5000) throw new Error(`DESCRIPTION.md is ${d.join('\n').length} characters — YouTube's limit is 5000`);
console.log('DESCRIPTION.md ' + d.join('\n').length + ' chars, first chapter 0:00 OK; ' + byUrl.size + ' unique sources');
