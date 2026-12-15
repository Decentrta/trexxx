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
async function encode({ W, H, FPS, n, frameBuf, sfx, vox, out, ff, log = () => {} }) {
  const FCV = '[1:a]volume=0.10[sfx];[2:a]volume=2.0[v2];[sfx][v2]sidechaincompress=threshold=0.03:ratio=6:attack=15:release=350[duck];[duck][v2]amix=inputs=2,volume=2[a]';
  const scOK = !sfx || !vox || spawnSync(ff, ['-y', '-f', 'lavfi', '-i', 'sine=frequency=440:duration=0.1', '-f', 'lavfi', '-i', 'sine=frequency=880:duration=0.1', '-filter_complex', '[0:a]volume=0.10[s];[1:a]volume=2.0[v];[s][v]sidechaincompress=threshold=0.03:ratio=6:attack=15:release=350[d]', '-map', '[d]', '-f', 'null', '-'], { stdio: ['ignore', 'ignore', 'ignore'] }).status === 0;
  if (sfx && vox && !scOK) {
    log('note: one-pass ducking not usable with this ffmpeg — three-pass fallback (pre-scale, duck, mux), same result');
    const tmp = p => p.replace(/(\.[a-z]+)$/, '.tmp$1');
    const sfx10 = tmp(sfx), vox2 = tmp(vox), duck = tmp(sfx).replace(/\.tmp(\.[a-z]+)$/, '.duck$1');
    for (const [inp, o, g] of [[sfx, sfx10, '0.10'], [vox, vox2, '2.0']]) {
      const r = spawnSync(ff, ['-y', '-i', inp, '-af', `volume=${g}`, o], { stdio: ['ignore', 'ignore', 'ignore'] });
      if (r.status !== 0) throw new Error('pre-scale failed for ' + inp);
    }
    const r = spawnSync(ff, ['-y', '-i', sfx10, '-i', vox2, '-filter_complex', '[0:a][1:a]sidechaincompress=threshold=0.03:ratio=6:attack=15:release=350[duck]', '-map', '[duck]', duck], { stdio: ['ignore', 'ignore', 'ignore'] });
    if (r.status !== 0) throw new Error('duck pass failed');
    sfx = duck; vox = vox2;
    var postMix = '[1:a][2:a]amix=inputs=2,volume=2[a]';
  }
  const FC = scOK ? FCV : postMix;
  const args = ['-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-r', String(FPS), '-i', '-'];
  if (sfx) args.push('-i', sfx);
  if (sfx && vox) args.push('-i', vox, '-filter_complex', FC, '-map', '0:v', '-map', '[a]');
  else if (sfx) args.push('-map', '0:v', '-map', '1:a');
  else if (vox) args.push('-i', vox, '-map', '0:v', '-map', '1:a');
  args.push('-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p');
  if (sfx) args.push('-c:a', 'aac', '-b:a', '160k', '-ac', '2', '-shortest');
  args.push('-movflags', '+faststart', out);
  const p = spawn(ff, args, { stdio: ['pipe', 'ignore', 'pipe'] });
  let err = ''; p.stderr.on('data', d => { err += d; if (err.length > 20000) err = err.slice(-10000); });
  const done = new Promise((res, rej) => p.on('close', c => (c === 0 ? res() : rej(new Error('ffmpeg failed: ' + err.slice(-800))))));
  for (let i = 0; i < n; i++) {
    const buf = await frameBuf(i);
    if (buf.length !== W * H * 4) throw new Error(`frame ${i}: ${buf.length} bytes, expected ${W * H * 4}`);
    if (!p.stdin.write(buf)) await new Promise(r => p.stdin.once('drain', r));
    if (i % 300 === 0) log(`frame ${i}/${n}`);
  }
  p.stdin.end(); await done;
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
    if (!fs.existsSync(sfx) && ep.opts.sound) AU.writeWav(sfx, ep.opts.sound(AU, T), 44100);
    const vox = path.join(OUT, 'voiceover.wav');
    const out = path.join(OUT, `${name}_${deep ? '2_5d' : '2d'}.mp4`);
    const cv = CL.createCanvas(W, H), ctx = cv.getContext('2d');
    await encode({ W, H, FPS, n: Math.ceil(T.DUR * FPS), frameBuf: i => { ep.frame(ctx, i / FPS); return cv.data(); },
      sfx: fs.existsSync(sfx) ? sfx : null, vox: fs.existsSync(vox) ? vox : null, out, ff: ffmpegBin(), log: console.log });
    console.log('wrote', out); return;
  }
  console.log('usage: node <ep>.js check [deep|flat|both] | still deep|flat t1,t2 | bounds | assets | audio | video deep|flat [--draft]');
  process.exitCode = 2;
}

module.exports = { cli, encode, legacyScan, loadCanvas, registerFont, ffmpegBin };
