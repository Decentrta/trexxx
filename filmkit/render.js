'use strict';
// filmkit/render.js — the command line for every episode. The only kit file that loads
// @napi-rs/canvas, fonts and ffmpeg. An episode file ends with:
//
//   module.exports = make;                                       // make(createCanvas) → engine.episode(...)
//   if (require.main === module) require('../../render.js').cli(make, __dirname);
//
// Commands (run from the episode folder):
//   node <ep>.js check [deep|flat|both]    whole film at 10 fps + every guard; last line "kitCheck: … consistent"
//   node <ep>.js still deep|flat 1.2,30,61 PNG stills to out/
//   node <ep>.js bounds                    shot-start times (+0.3 s), comma-separated, for stills and sheets
//   node <ep>.js assets                    out/: captions .srt, cue sheet, voice_build.sh, places.json, intents.json
//   node <ep>.js audio                     out/<ep>_sfx.wav (+ assets) from the episode's sound()
//   node <ep>.js video deep|flat [--draft] out/<ep>_2_5d.mp4 or _2d.mp4; mixes out/voiceover.wav if present
//                                          (refuses estimated timing or draft reference specs unless --draft)

const fs = require('fs'), path = require('path'), { spawn, spawnSync } = require('child_process');
const G = require('./guards.js');
const AU = require('./audio.js');

function loadCanvas() {
  for (const m of ['@napi-rs/canvas', '/opt/npm-tools/node_modules/@napi-rs/canvas']) { try { return require(m); } catch (e) {} }
  throw new Error('@napi-rs/canvas is not installed: npm i @napi-rs/canvas');
}
function registerFont(CL) {
  const cands = [];
  try { cands.push(require.resolve('dejavu-fonts-ttf/ttf/DejaVuSans-Bold.ttf')); } catch (e) {}
  for (const base of (process.env.NODE_PATH || '').split(path.delimiter)) if (base) cands.push(path.join(base, 'dejavu-fonts-ttf/ttf/DejaVuSans-Bold.ttf'));
  cands.push('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', '/usr/share/fonts/dejavu/DejaVuSans-Bold.ttf', 'C:/Windows/Fonts/arialbd.ttf', '/System/Library/Fonts/Supplemental/Arial Bold.ttf');
  for (const fp of cands) { try { if (fs.existsSync(fp)) { CL.GlobalFonts.registerFromPath(fp, 'CapFont'); break; } } catch (e) {} }
  G.fontGuard();                                                                 // G1
}
function ffmpegBin() {
  const cands = [process.env.FFMPEG_BIN]; try { cands.push(require('ffmpeg-static')); } catch (e) {}
  cands.push('ffmpeg');
  for (const c of cands) if (c && spawnSync(c, ['-version'], { stdio: 'ignore' }).status === 0) return c;
  throw new Error('ffmpeg not found: set FFMPEG_BIN or npm i ffmpeg-static');
}
// G12 — new episodes must not depend on the retired engine (rig.js, keeper.js, fog.js, p1–p5 parts)
function legacyScan(dir) {
  const errs = [], bad = /require\(\s*['"]([^'"]*?(?:^|\/)(?:rig|keeper|fog|p[1-5])(?:\.js)?)['"]\s*\)/g;
  for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.js'))) {
    const src = fs.readFileSync(path.join(dir, f), 'utf8'); let m;
    while ((m = bad.exec(src))) errs.push(`G12 ${f}: requires "${m[1]}" — new episodes use the kit (rig2, util, timeline, engine), not the retired engine`);
  }
  return errs;
}
// raw RGBA frames → H.264 + AAC. frameBuf(i) returns a Buffer of W*H*4 bytes (or a promise of one).
async function encode({ W, H, FPS, n, frameBuf, sfx, vox, out, ff, grain = 0, crf = 16, sfxGain = 0.10, from = 0, total = null, log = () => {} }) {
  // the final mix is computed here, in float: ffmpeg versions disagree about padded filter graphs, arithmetic does not.
  let mixTmp = null;
  if (sfx && vox) { mixTmp = sfx.replace(/(\.[a-z]+)$/, '.mix.wav'); const r = AU.mixdown(sfx, vox, mixTmp, { gain: sfxGain, dur: total || n / FPS, ff }); log(`mix: level ${r.lift >= 0 ? '+' : ''}${r.lift.toFixed(1)} dB, limiter working ${(r.limited * 100).toFixed(1)}% of the time`); }
  const args = ['-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-r', String(FPS), '-i', '-'];
  const track = mixTmp || sfx || vox; if (track) args.push(...(from ? ['-ss', from.toFixed(4)] : []), '-i', track, '-map', '0:v', '-map', '1:a');
  // BT.709 conversion AND tags: untagged BT.601 video is read as BT.709 by YouTube, which shifts every colour
  args.push('-vf', 'scale=out_color_matrix=bt709:out_range=tv:flags=accurate_rnd+full_chroma_int' + (grain ? `,noise=c0s=${grain}:c0f=t+u` : ''), '-c:v', 'libx264', '-preset', 'veryfast', '-crf', String(crf), '-pix_fmt', 'yuv420p',
    '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv');
  if (track) args.push('-af', 'pan=stereo|c0=c0|c1=c0', '-c:a', 'aac', '-b:a', '160k', '-shortest');
  args.push('-movflags', '+faststart', out);
  const p = spawn(ff, args, { stdio: ['pipe', 'ignore', 'pipe'] }); p.stdin.on('error', () => {}); let dead = false; p.on('close', () => { dead = true; });   // an early ffmpeg death is reported with ffmpeg's own words, not as EPIPE
  let err = ''; p.stderr.on('data', d => { err += d; if (err.length > 20000) err = err.slice(-10000); });
  const done = new Promise((res, rej) => p.on('close', c => (c === 0 ? res() : rej(new Error('ffmpeg failed: ' + err.slice(-800))))));
  for (let i = 0; i < n; i++) {
    if (dead) { await done; throw new Error('ffmpeg stopped early'); }
    const buf = await frameBuf(i);
    if (buf.length !== W * H * 4) throw new Error(`frame ${i}: ${buf.length} bytes, expected ${W * H * 4}`);
    if (!p.stdin.write(buf)) await Promise.race([new Promise(r => p.stdin.once('drain', r)), done]);
    if (i % 300 === 0) log(`frame ${i}/${n}`);
  }
  p.stdin.end(); await done;
  if (mixTmp) { try { fs.unlinkSync(mixTmp); } catch (e) {} }
  if (sfx || vox) {
    const r = spawnSync(ff, ['-i', out, '-af', 'volumedetect', '-f', 'null', '-'], { encoding: 'utf8', stdio: ['ignore', 'ignore', 'pipe'] });
    const max = parseFloat((r.stderr.match(/max_volume: ([-\d.]+) dB/) || [])[1]);
    const mean = parseFloat((r.stderr.match(/mean_volume: ([-\d.]+) dB/) || [])[1]);
    const e = spawnSync(ff, ['-i', out, '-af', 'ebur128', '-f', 'null', '-'], { encoding: 'utf8', stdio: ['ignore', 'ignore', 'pipe'] });
    const lufs = [...e.stderr.matchAll(/I:\s+([-\d.]+) LUFS/g)].pop();
    log(`loudness: max ${max} dB, mean ${mean} dB, integrated ${lufs ? lufs[1] : '?'} LUFS (target ≈ -16)`);
    if (!(max <= -1.0)) throw new Error(`final audio too loud: max ${max} dB > -1.0 dB (limiter should hold -1)`);
  }
}

// a final film is bigger than GitHub takes in one file: 40 MB parts plus a Windows joiner (double-click JOIN.bat)
function splitForGit(file, size = 40 * 1024 * 1024) {
  const buf = fs.readFileSync(file); if (buf.length <= size) return [file];
  const dir = path.join(path.dirname(file), 'parts'), base = path.basename(file), names = []; fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir);
  for (let i = 0; i * size < buf.length; i++) { const n = `${base}.${String(i + 1).padStart(3, '0')}`; fs.writeFileSync(path.join(dir, n), buf.subarray(i * size, (i + 1) * size)); names.push(n); }
  fs.writeFileSync(path.join(dir, 'JOIN.bat'), `@echo off\r\ncd /d "%~dp0"\r\ncopy /b ${names.map(n => `"${n}"`).join(' + ')} "${base}"\r\npause\r\n`);
  console.log(`split into ${names.length} parts in out/parts: push that folder to the preview branch; the human downloads all of it and runs JOIN.bat`); return names;
}

async function cli(make, dir, argv = process.argv.slice(2)) {
  const [cmd, a1, a2] = argv;
  const OUT = path.join(dir, 'out'); fs.mkdirSync(OUT, { recursive: true });
  const CL = loadCanvas(); registerFont(CL);
  const ep = make(CL.createCanvas), { T, S, W, H, FPS } = ep, name = ep.name;
  const mode = m => (m === 'flat' ? false : true);
  const writeAssets = () => {
    fs.writeFileSync(path.join(OUT, `${name}_captions.srt`), AU.srt(T));
    fs.writeFileSync(path.join(OUT, `${name}_voiceover_cues.txt`), AU.cueSheet(T, ep.opts.cueSheetHead || `${name} — voice-over cue sheet`, ep.opts.factStatus));
    fs.writeFileSync(path.join(OUT, `${name}_voice_build.sh`), AU.voiceScript(T));
    fs.writeFileSync(path.join(OUT, 'places.json'), JSON.stringify(S.places(), null, 1));
    fs.writeFileSync(path.join(OUT, 'intents.json'), JSON.stringify(S.intents(), null, 1));
  };
  if (cmd === 'bounds') { console.log(S.bounds().join(',')); return; }
  if (cmd === 'still') {
    ep.setDeep(mode(a1)); const cv = CL.createCanvas(W, H), ctx = cv.getContext('2d');
    for (const t of String(a2 || '1').split(',').map(Number)) { ep.frame(ctx, t); const f = path.join(OUT, `${name}_${a1 === 'flat' ? 'flat' : 'deep'}_${String(t).replace('.', '_')}.png`); fs.writeFileSync(f, cv.toBuffer('image/png')); console.log(f); }
    return;
  }
  if (cmd === 'check') {
    const modes = a1 === 'both' ? [true, false] : [mode(a1)];
    const r = ep.check({ modes, extra: legacyScan(dir) });
    fs.writeFileSync(path.join(OUT, 'depth_report.json'), JSON.stringify({ coverage: r.depthCoverage, shots: r.depthLog }, null, 2));
    writeAssets();
    console.log(`rendered ${r.frames} frames (memory +${r.memGrowMB} MB); ${S.flat().length} shots; depth covers ${(r.depthCoverage * 100).toFixed(1)}% of ${T.DUR.toFixed(1)} s; ${T.words} words, ${(T.words / (T.speech / 60)).toFixed(0)} wpm of speech`);
    if (r.estimated) console.log('WARNING: timing is ESTIMATED (no vcdur.json). Run gen-voice-cues.js before the final video.');
    if (r.draftRefs.length) console.log(`WARNING: draft reference specs (estimated parts): ${r.draftRefs.join(', ')} — verify them (refsheet.js) before the final video.`);
    console.log('kitCheck: shots, cues, intents, places all consistent');
    return;
  }
  if (cmd === 'assets') { writeAssets(); console.log('assets written to', OUT); return; }
  if (cmd === 'audio') {
    if (!ep.opts.sound) throw new Error('episode has no sound(AU, T) function');
    AU.writeWav(path.join(OUT, `${name}_sfx.wav`), ep.opts.sound(AU, T), 44100); writeAssets(); console.log('audio + assets written'); return;
  }
  if (cmd === 'video') {
    if (T.estimated && !argv.includes('--draft')) throw new Error('timing is estimated (no vcdur.json): run gen-voice-cues.js first, or add --draft for a rough cut');
    if (!argv.includes('--draft')) {                                            // final video: every reference drawn must be verified
      const PR = require('./props.js'); const probe = CL.createCanvas(W, H).getContext('2d');
      for (let t = 0; t < T.DUR; t += 1) ep.frame(probe, t);
      const drafts = [...PR.USED.values()].filter(s => s.status !== 'verified').map(s => s.id);
      if (drafts.length) throw new Error(`R1 draft reference specs: ${drafts.join(', ')} — verify their estimated parts (node ../../refsheet.js <id>), or add --draft for a rough cut`);
    }
    const deep = mode(a1); ep.setDeep(deep);
    const sfx = path.join(OUT, `${name}_sfx.wav`);
    if (ep.opts.sound) AU.writeWav(sfx, ep.opts.sound(AU, T), 44100);
    const vox = path.join(OUT, 'voiceover.wav');
    if (!T.estimated && fs.existsSync(path.join(dir, 'vcp'))) { const v = AU.buildVoice(T, dir, vox, ffmpegBin()); console.log(`voice: ${v.clips} clips placed, peak ${v.peak.toFixed(2)}`); }
    const val = k => (argv.includes(k) ? Number(argv[argv.indexOf(k) + 1]) : null), si = val('--sec');                    // --sec 3 = one section (1-based); --from/--to = seconds. A partial render never replaces the film.
    if (si !== null && !T.SEC[si - 1]) throw new Error(`--sec ${si}: this film has sections 1 to ${T.SEC.length}`);
    const t0 = si !== null ? T.SEC[si - 1].t0 : val('--from') || 0, t1 = si !== null ? (T.SEC[si] ? T.SEC[si].t0 : T.DUR) : val('--to') || T.DUR, f0 = Math.round(t0 * FPS), part = f0 > 0 || t1 < T.DUR - 0.001;
    if (!(t1 > t0)) throw new Error('--to must be after --from');
    const out = path.join(OUT, `${name}_${deep ? '2_5d' : '2d'}${part ? (si !== null ? `_sec${si}` : `_${Math.round(t0)}-${Math.round(t1)}`) : ''}.mp4`);
    const cv = CL.createCanvas(W, H), ctx = cv.getContext('2d');
    await encode({ W, H, FPS, n: Math.ceil(Math.min(t1, T.DUR) * FPS) - f0, from: f0 / FPS, total: T.DUR, frameBuf: i => { ep.frame(ctx, (i + f0) / FPS); return cv.data(); },
      sfx: fs.existsSync(sfx) ? sfx : null, vox: fs.existsSync(vox) ? vox : null, out, ff: ffmpegBin(), grain: ep.opts.grain || 0, sfxGain: ep.opts.sfxGain || 0.10, crf: argv.includes('--crf') ? Number(argv[argv.indexOf('--crf') + 1]) : argv.includes('--draft') ? 26 : 16, log: console.log });
    console.log('wrote', out); if (!argv.includes('--draft') && !part) splitForGit(out); return;
  }
  console.log('usage: node <ep>.js check [deep|flat|both] | still deep|flat t1,t2 | bounds | assets | audio | video deep|flat [--draft] [--crf N] [--sec N | --from S --to S]');
  process.exitCode = 2;
}

module.exports = { cli, splitForGit, encode, legacyScan, loadCanvas, registerFont, ffmpegBin };
