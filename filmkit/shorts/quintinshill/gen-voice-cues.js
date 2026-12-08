'use strict';
// Per-caption-cue Kokoro TTS — one clip per caption so captions lock to the voice.
//   KOKORO_SPEED=0.8 node gen-voice-cues.js            # generate all cues
//   KOKORO_RESUME=1 KOKORO_SPEED=0.8 node gen-voice-cues.js
// Reads narration.json, splits cues exactly like keeper.js splitCues, writes
// vcp/vc_{sec}_{k}.mp3 (sec 1-based, k 1-based, silence-trimmed) and vcdur.json
// ([[dur...], ...] per section, seconds).
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const { KokoroTTS } = require('kokoro-js');

const VOICE = process.env.KOKORO_VOICE || 'bm_george';
const SPEED = parseFloat(process.env.KOKORO_SPEED || '0.8');
const SR = 24000;
const DIR = __dirname;
const PDIR = path.join(DIR, 'vcp');
const texts = require('./narration.json');
const FF = require('ffmpeg-static');

function splitCues(text, maxW = 14) {
  const sents = []; let cur = [];
  for (const tok of text.split(/\s+/)) {
    if (!tok) continue;
    cur.push(tok);
    if (/[.!?]["')\]]?$/.test(tok)) { sents.push(cur); cur = []; }
  }
  if (cur.length) sents.push(cur);
  const cues = [];
  const emit = ws => {
    if (ws.length <= maxW) { cues.push(ws.join(' ')); return; }
    const bounds = [];
    for (let i = 0; i < ws.length - 1; i++) if (/[,;:—]$/.test(ws[i])) bounds.push(i);
    if (!bounds.length) { cues.push(ws.join(' ')); return; }
    let best = bounds[0], bd = Infinity;
    for (const b of bounds) { const d = Math.abs(b + 1 - (ws.length - b - 1)); if (d < bd) { bd = d; best = b; } }
    emit(ws.slice(0, best + 1)); emit(ws.slice(best + 1));
  };
  for (const ws of sents) emit(ws);
  return cues;
}
const trim = (inp, outp) => spawnSync(FF, ['-y', '-i', inp, '-af', 'silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse', '-ar', '44100', '-b:a', '96k', outp], { stdio: ['ignore', 'ignore', 'pipe'] });
const durOf = p => {
  const FP = path.join(DIR, '../../..', 'node_modules/@ffprobe-installer/linux-x64/ffprobe');
  const r = spawnSync(FP, ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', p], { encoding: 'utf8' });
  return parseFloat(r.stdout.trim());
};

(async () => {
  fs.mkdirSync(PDIR, { recursive: true });
  const tts = await KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX', { dtype: 'q8' });
  const all = [];
  for (let i = 0; i < texts.length; i++) {
    const cues = splitCues(texts[i]);
    const durs = [];
    for (let k = 0; k < cues.length; k++) {
      const raw = path.join(PDIR, `raw_${i + 1}_${k + 1}.wav`), mp3 = path.join(PDIR, `vc_${i + 1}_${k + 1}.mp3`);
      if (!(process.env.KOKORO_RESUME === '1' && fs.existsSync(mp3) && fs.statSync(mp3).size > 3000)) {
        const a = await tts.generate(cues[k], { voice: VOICE, speed: SPEED });
        const buf = Buffer.from(a.audio.toWav ? a.audio.toWav() : wavFromF32(a.audio, SR));
        fs.writeFileSync(raw, buf);
        const r = trim(raw, mp3);
        if (r.status !== 0) throw new Error('trim failed: ' + r.stderr.toString().slice(-300));
        fs.unlinkSync(raw);
      }
      const d = durOf(mp3);
      if (!(d > 0.15)) throw new Error(`bad duration ${d} for sec ${i + 1} cue ${k + 1}: "${cues[k]}"`);
      durs.push(d);
      process.stdout.write(`s${i + 1}c${k + 1}/${cues.length} ${d.toFixed(2)}s  `);
    }
    console.log(`\nsec ${i + 1}: ${cues.length} cues, ${durs.reduce((a, b) => a + b, 0).toFixed(1)}s speech`);
    all.push(durs);
  }
  fs.writeFileSync(path.join(DIR, 'vcdur.json'), JSON.stringify(all));
  console.log('total speech:', all.flat().reduce((a, b) => a + b, 0).toFixed(1), 's -> vcdur.json');
})().catch(e => { console.error('FAIL:', e); process.exit(1); });

function wavFromF32(f32, sr) {
  const n = f32.length, b = Buffer.alloc(44 + n * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(sr, 24); b.writeUInt32LE(sr * 2, 28);
  b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, f32[i])) * 32767), 44 + i * 2);
  return b;
}
