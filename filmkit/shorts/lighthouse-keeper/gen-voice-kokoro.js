'use strict';
// Kokoro TTS (local, no quota) — generates voice_1..10.mp3 from narration.json.
//   node gen-voice-kokoro.js                # regenerate ALL segments
//   KOKORO_RESUME=1 node gen-voice-kokoro.js
//   node gen-voice-kokoro.js 3 4            # only segments 3 and 4
// Keeps ElevenLabs takes: renames existing voice_N.mp3 to voice_eleven_N.mp3 before overwriting.
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const { KokoroTTS } = require('kokoro-js');

const VOICE = process.env.KOKORO_VOICE || 'bm_george';
const SPEED = parseFloat(process.env.KOKORO_SPEED || '0.95');
const GAP = 0.4; // silence between chunks (s)
const SR = 24000;
const DIR = __dirname;
const texts = require('./narration.json');

const FF = require('ffmpeg-static');
function toMp3(wavPath, mp3Path) {
  const r = spawnSync(FF, ['-y', '-i', wavPath, '-ar', '44100', '-b:a', '128k', mp3Path], { stdio: ['ignore', 'ignore', 'pipe'] });
  if (r.status !== 0) throw new Error('ffmpeg mp3 failed: ' + r.stderr.toString().slice(-300));
}

// split long narration into sentence groups the model can handle
function chunk(text, max = 600) {
  const sentences = text.match(/[^.!?…]+[.!?…]+["')\]]*\s*|\S+$/g) || [text];
  const out = [];
  let cur = '';
  for (let s of sentences) {
    if ((cur + ' ' + s).trim().length > max && cur) { out.push(cur.trim()); cur = s; }
    else cur = cur ? cur + ' ' + s : s;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

(async () => {
  const only = process.argv.slice(2).map(Number).filter(Boolean);
  const resume = process.env.KOKORO_RESUME === '1';
  const tts = await KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX', { dtype: 'q8' });

  for (let i = 0; i < texts.length; i++) {
    const n = i + 1;
    if (only.length && !only.includes(n)) continue;
    const mp3 = path.join(DIR, `voice_${n}.mp3`);
    if (resume && fs.existsSync(mp3) && fs.statSync(mp3).size > 20000) { console.log(`seg ${n}: exists, skip`); continue; }
    if (fs.existsSync(mp3) && fs.statSync(mp3).size > 20000 && !fs.existsSync(path.join(DIR, `voice_eleven_${n}.mp3`))) {
      fs.renameSync(mp3, path.join(DIR, `voice_eleven_${n}.mp3`));
      console.log(`seg ${n}: kept previous take as voice_eleven_${n}.mp3`);
    }
    const t0 = Date.now();
    const parts = [];
    for (const c of chunk(texts[i])) {
      const a = await tts.generate(c, { voice: VOICE, speed: SPEED });
      parts.push(a.audio);
      parts.push(new Float32Array(Math.round(SR * GAP)));
    }
    const total = parts.reduce((s, p) => s + p.length, 0) - Math.round(SR * GAP);
    const buf = new Float32Array(total);
    let off = 0;
    for (const p of parts) { const k = Math.min(p.length, total - off); buf.set(p.subarray(0, k), off); off += p.length; }
    const wav = path.join(DIR, `voice_${n}.wav`);
    const audio = { audio: buf, sampling_rate: SR };
    fs.writeFileSync(wav, Buffer.from(audio.toWav ? audio.toWav() : wavFromF32(buf, SR)));
    toMp3(wav, mp3);
    fs.unlinkSync(wav);
    const secs = total / SR;
    console.log(`seg ${n}: ${secs.toFixed(2)}s (${texts[i].length} chars, ${(secs / texts[i].length * 1000).toFixed(0)} ms/char) in ${((Date.now() - t0) / 1000).toFixed(0)}s -> voice_${n}.mp3`);
  }
  console.log('done');
})().catch(e => { console.error('FAIL:', e); process.exit(1); });

function wavFromF32(f32, sr) {
  const n = f32.length, b = Buffer.alloc(44 + n * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(sr, 24); b.writeUInt32LE(sr * 2, 28);
  b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, f32[i])) * 32767), 44 + i * 2);
  return b;
}
