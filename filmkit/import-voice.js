'use strict';
// import-voice.js — turns raw voice clips from ANY tool (qwen_voice.py, a human recording…) into the
// kit's format: trims silence, writes vcp/vc_{sec}_{k}.mp3 and vcdur.json (the measured timing).
//   cd shorts/<ep> && node ../../import-voice.js            reads vc_raw/raw_{sec}_{k}.wav (1-based)
// Checks that there is exactly one clip for every caption line in cues.json and none extra.
const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');
const DIR = path.resolve(process.argv[2] || process.cwd());
const RAW = path.join(DIR, 'vc_raw'), PDIR = path.join(DIR, 'vcp');
const { buildCues } = require(path.join(__dirname, 'cues.js'));
const CUES = buildCues(require(path.join(DIR, 'narration.json')));
const FF = (() => { const c = [process.env.FFMPEG_BIN]; try { c.push(require('ffmpeg-static')); } catch (e) {} c.push('ffmpeg');
  for (const x of c) if (x && spawnSync(x, ['-version'], { stdio: 'ignore' }).status === 0) return x; throw new Error('ffmpeg not found: npm i ffmpeg-static'); })();
const FP = (() => { const c = [process.env.FFPROBE_BIN]; try { c.push(require('ffprobe-static').path); } catch (e) {} c.push('ffprobe');
  for (const x of c) if (x && spawnSync(x, ['-version'], { stdio: 'ignore' }).status === 0) return x; throw new Error('ffprobe not found: npm i ffprobe-static'); })();
const trim = (i, o) => spawnSync(FF, ['-y', '-i', i, '-af', 'silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse', '-ar', '44100', '-b:a', '96k', o], { stdio: ['ignore', 'ignore', 'pipe'] });
const durOf = p => parseFloat(spawnSync(FP, ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', p], { encoding: 'utf8' }).stdout.trim());

if (!fs.existsSync(RAW)) throw new Error('no vc_raw/ folder in ' + DIR + ' — put raw_{sec}_{k}.wav clips there (qwen_voice.py does)');
const want = new Set(CUES.flatMap((c, i) => c.map((_, k) => `raw_${i + 1}_${k + 1}.wav`)));
const have = fs.readdirSync(RAW).filter(f => /^raw_\d+_\d+\.wav$/.test(f));
const missing = [...want].filter(f => !have.includes(f)), extra = have.filter(f => !want.has(f));
if (missing.length) throw new Error(`missing ${missing.length} clip(s): ${missing.slice(0, 8).join(', ')} — the narration changed? re-run export-cues.js and qwen_voice.py`);
if (extra.length) throw new Error(`extra clip(s) not in cues.json: ${extra.slice(0, 8).join(', ')} — delete them (old narration)`);
fs.mkdirSync(PDIR, { recursive: true });
const all = CUES.map((cues, i) => cues.map((txt, k) => {
  const mp3 = path.join(PDIR, `vc_${i + 1}_${k + 1}.mp3`), r = trim(path.join(RAW, `raw_${i + 1}_${k + 1}.wav`), mp3);
  if (r.status !== 0) throw new Error('ffmpeg failed on ' + mp3 + ': ' + String(r.stderr).slice(-300));
  const d = durOf(mp3), words = txt.split(/\s+/).length, wps = words / d;
  if (!(d > 0.15)) throw new Error(`bad clip s${i + 1}c${k + 1} (${d}s): "${txt}"`);
  if (wps > 4.5 || wps < 1.2) console.warn(`  check s${i + 1}c${k + 1}: ${words} words in ${d.toFixed(2)} s (${wps.toFixed(1)} w/s) — words skipped or repeated? "${txt}"`);
  return +d.toFixed(3);
}));
fs.writeFileSync(path.join(DIR, 'vcdur.json'), JSON.stringify(all));
console.log(`imported ${CUES.flat().length} clips → vcp/ ; total speech ${all.flat().reduce((a, b) => a + b, 0).toFixed(1)} s → vcdur.json`);
