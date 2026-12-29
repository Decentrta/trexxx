'use strict';
// import-voice.js — turns raw voice clips from ANY tool (qwen_voice.py, a human recording…) into the
// kit's format: trims silence, loudness-matches every clip, writes vcp/vc_{sec}_{k}.mp3 and
// vcdur.json (the measured timing).
//   cd shorts/<ep> && node ../../import-voice.js            reads vc_raw/raw_{sec}_{k}.wav (1-based)
// Env: VOICE_TARGET_DB (default -17.5 dB mean volume — the highest target the -1.5 dBFS limiter permits for this voice's crest; lands the film ≈ -18.5 LUFS), VOICE_TOLERANCE_DB (default 1.5).
// The gain is applied inside one float filter graph (volume → alimiter true-peak -1.5 dBFS),
// from a float temp wav — never by re-writing a 16-bit intermediate. The import FAILS if any
// clip's final mean is more than the tolerance off the target, and prints the clip-level spread.
// --natural   for narration read in whole passages and cut at the lines (narrate.py / the Colab notebook): the clips follow each other
//             without a gap and carry the narrator's own pauses, so nothing is trimmed and the WHOLE narration gets one single gain.
//             It writes voice.json, and timeline.js then adds no gaps of its own.
// Checks that there is exactly one clip for every caption line in cues.json and none extra.
const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');
const ARGV = process.argv.slice(2), NATURAL = ARGV.includes('--natural');
const DIR = path.resolve(ARGV.filter(a => !a.startsWith('--'))[0] || process.cwd());
const RAW = path.join(DIR, 'vc_raw'), PDIR = path.join(DIR, 'vcp');
const { buildCues } = require(path.join(__dirname, 'cues.js'));
const CUES = buildCues(require(path.join(DIR, 'narration.json')));
const TARGET = parseFloat(process.env.VOICE_TARGET_DB || '-17.5');
const TOL = parseFloat(process.env.VOICE_TOLERANCE_DB || '1.5');
const LIMIT = 0.8414; // true-peak ceiling, -1.5 dBFS
const FF = (() => { const c = [process.env.FFMPEG_BIN]; try { c.push(require('ffmpeg-static')); } catch (e) {} c.push('ffmpeg');
  for (const x of c) if (x && spawnSync(x, ['-version'], { stdio: 'ignore' }).status === 0) return x; throw new Error('ffmpeg not found: npm i ffmpeg-static'); })();
const FP = (() => { const c = [process.env.FFPROBE_BIN]; try { c.push(require('ffprobe-static').path); } catch (e) {} c.push('ffprobe');
  for (const x of c) if (x && spawnSync(x, ['-version'], { stdio: 'ignore' }).status === 0) return x; throw new Error('ffprobe not found: npm i ffprobe-static'); })();
const TRIM = 'silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse';
const trim = (i, o) => spawnSync(FF, ['-y', '-i', i, '-af', TRIM, '-c:a', 'pcm_f32le', o], { stdio: ['ignore', 'ignore', 'pipe'] });
const applyGain = (i, o, gainDb) => spawnSync(FF, ['-y', '-i', i, '-af', `volume=${gainDb.toFixed(2)}dB,alimiter=limit=${LIMIT}:level=0`, '-c:a', 'pcm_f32le', o], { stdio: ['ignore', 'ignore', 'pipe'] });
const encodeMp3 = (i, o) => spawnSync(FF, ['-y', '-i', i, '-c:a', 'libmp3lame', '-ar', '44100', '-b:a', '96k', o], { stdio: ['ignore', 'ignore', 'pipe'] });
const volOf = p => {
  const r = spawnSync(FF, ['-i', p, '-af', 'volumedetect', '-f', 'null', '-'], { encoding: 'utf8', stdio: ['ignore', 'ignore', 'pipe'] });
  const m = (r.stderr.match(/mean_volume: ([-\d.]+) dB/) || [])[1];
  const x = (r.stderr.match(/max_volume: ([-\d.]+) dB/) || [])[1];
  return { mean: m === undefined ? NaN : parseFloat(m), max: x === undefined ? NaN : parseFloat(x) };
};
const durOf = p => parseFloat(spawnSync(FP, ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', p], { encoding: 'utf8' }).stdout.trim());

if (!fs.existsSync(RAW)) throw new Error('no vc_raw/ folder in ' + DIR + ' — put raw_{sec}_{k}.wav clips there (qwen_voice.py does)');
const want = new Set(CUES.flatMap((c, i) => c.map((_, k) => `raw_${i + 1}_${k + 1}.wav`)));
const RAWF = fs.readdirSync(RAW).filter(f => (NATURAL ? /^raw_\d+_\d+\.(wav|flac)$/ : /^raw_\d+_\d+\.wav$/).test(f)), have = RAWF.map(f => f.replace(/\.flac$/, '.wav'));
const missing = [...want].filter(f => !have.includes(f)), extra = have.filter(f => !want.has(f));
if (missing.length) throw new Error(`missing ${missing.length} clip(s): ${missing.slice(0, 8).join(', ')} — the narration changed? re-run export-cues.js and qwen_voice.py`);
if (extra.length) throw new Error(`extra clip(s) not in cues.json: ${extra.slice(0, 8).join(', ')} — delete them (old narration)`);
fs.mkdirSync(PDIR, { recursive: true });
if (NATURAL) {
  const files = CUES.flatMap((c, i) => c.map((txt, k) => ({ i, k, txt, f: path.join(RAW, RAWF.find(f => f.startsWith(`raw_${i + 1}_${k + 1}.`))) })));
  const pcm = f => { const r = spawnSync(FF, ['-v', 'error', '-i', f, '-f', 'f32le', '-ac', '1', '-ar', '44100', '-'], { maxBuffer: 1 << 28 }); if (r.status !== 0) throw new Error('cannot decode ' + f); return new Float32Array(r.stdout.buffer.slice(r.stdout.byteOffset, r.stdout.byteOffset + (r.stdout.length >> 2) * 4)); };
  let e = 0, n = 0, pk = 0; for (const q of files) { q.x = pcm(q.f); for (const v of q.x) { pk = Math.max(pk, Math.abs(v)); if (Math.abs(v) > 0.003) { e += v * v; n++; } } }
  // one gain and one continuous limiter over the joined narration: levelling clip by clip would pump in the middle of sentences
  const AU = require(path.join(__dirname, 'audio.js')), gain = Math.pow(10, TARGET / 20) / Math.sqrt(e / Math.max(1, n)), out = CUES.map(() => []);
  const all = new Float32Array(files.reduce((a, q) => a + q.x.length, 0)); let o = 0; for (const q of files) { q.o = o; for (let i = 0; i < q.x.length; i++) all[o + i] = q.x[i] * gain; o += q.x.length; }
  const worked = AU.limit(all, 44100, 0.7);
  for (const q of files) {
    const tmp = path.join(PDIR, '_tmp.wav'); AU.writeWav(tmp, all.slice(q.o, q.o + q.x.length), 44100);
    const r = spawnSync(FF, ['-y', '-v', 'error', '-i', tmp, '-c:a', 'libmp3lame', '-b:a', '128k', path.join(PDIR, `vc_${q.i + 1}_${q.k + 1}.mp3`)]); fs.unlinkSync(tmp);
    if (r.status !== 0) throw new Error('encode failed: ' + q.f);
    const d = q.x.length / 44100, wps = q.txt.split(/\s+/).length / d; if (!(d > 0.15)) throw new Error('empty clip ' + q.f);
    if (wps > 5.5 || wps < 0.7) console.warn(`  listen to s${q.i + 1}c${q.k + 1}: ${wps.toFixed(1)} words a second — "${q.txt}"`);
    out[q.i][q.k] = +d.toFixed(4);
  }
  fs.writeFileSync(path.join(DIR, 'vcdur.json'), JSON.stringify(out)); fs.writeFileSync(path.join(DIR, 'voice.json'), JSON.stringify({ natural: true, clips: files.length }));
  console.log(`imported ${files.length} clips with the narrator's own pauses; one gain for all: ${(20 * Math.log10(gain)).toFixed(1)} dB, peaks held ${(worked * 100).toFixed(1)}% of the time; ${out.flat().reduce((a, b) => a + b, 0).toFixed(1)} s`);
  process.exit(0);
}
const means = [];
const all = CUES.map((cues, i) => cues.map((txt, k) => {
  const mp3 = path.join(PDIR, `vc_${i + 1}_${k + 1}.mp3`), tmp = mp3.replace(/\.mp3$/, '.f32.wav');
  const name = `s${i + 1}c${k + 1}`;
  const r = trim(path.join(RAW, `raw_${i + 1}_${k + 1}.wav`), tmp);
  if (r.status !== 0) throw new Error('trim failed on ' + name + ': ' + String(r.stderr).slice(-300));
  const before = volOf(tmp);
  if (!isFinite(before.mean)) { fs.unlinkSync(tmp); throw new Error('volumedetect failed on ' + name); }
  // iterative loudness match, all in float: gain → limiter may shave the mean on hot clips,
  // so re-measure and correct (max 4 passes) before the single mp3 encode.
  let cur = tmp, pass = 0;
  while (pass < 4) {
    const v = volOf(cur);
    const gain = TARGET - v.mean;
    if (Math.abs(gain) < 0.05) break;
    const next = tmp.replace(/\.f32\.wav$/, `.g${pass}.f32.wav`);
    const g = applyGain(cur, next, gain);
    if (cur !== tmp) fs.unlinkSync(cur);
    cur = next;
    if (g.status !== 0) throw new Error('gain failed on ' + name + ': ' + String(g.stderr).slice(-300));
    pass++;
  }
  const after = volOf(cur);
  const e = encodeMp3(cur, mp3);
  if (cur !== tmp) fs.unlinkSync(cur);
  fs.unlinkSync(tmp);
  if (e.status !== 0) throw new Error('encode failed on ' + name + ': ' + String(e.stderr).slice(-300));
  const d = durOf(mp3), words = txt.split(/\s+/).length, wps = words / d;
  if (!(d > 0.15)) throw new Error(`bad clip ${name} (${d}s): "${txt}"`);
  if (wps > 4.5 || wps < 1.2) console.warn(`  check ${name}: ${words} words in ${d.toFixed(2)} s (${wps.toFixed(1)} w/s) — words skipped or repeated? "${txt}"`);
  means.push({ name, mean: after.mean, max: after.max });
  return +d.toFixed(3);
}));
const lo = means.reduce((a, b) => (b.mean < a.mean ? b : a)), hi = means.reduce((a, b) => (b.mean > a.mean ? b : a));
const spread = (hi.mean - lo.mean).toFixed(2);
const off = means.filter(m => Math.abs(m.mean - TARGET) > TOL);
if (off.length) throw new Error(`loudness check FAILED: ${off.length} clip(s) more than ${TOL} dB off ${TARGET} dB — worst ${off.reduce((a, b) => (Math.abs(b.mean - TARGET) > Math.abs(a.mean - TARGET) ? b : a)).name} at ${off.reduce((a, b) => (Math.abs(b.mean - TARGET) > Math.abs(a.mean - TARGET) ? b : a)).mean} dB`);
const hit = means.filter(m => m.max > -1.6).length;
console.log(`loudness: target ${TARGET} dB, spread ${spread} dB (min ${lo.mean} dB ${lo.name}, max ${hi.mean} dB ${hi.name})${hit ? `, ${hit} clip(s) limited at -1.5 dBFS` : ''}`);
fs.writeFileSync(path.join(DIR, 'vcdur.json'), JSON.stringify(all));
console.log(`imported ${CUES.flat().length} clips → vcp/ ; total speech ${all.flat().reduce((a, b) => a + b, 0).toFixed(1)} s → vcdur.json`);
