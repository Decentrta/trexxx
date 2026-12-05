'use strict';
// ElevenLabs TTS for Episode 1 — 10 narration segments, one per story section.
// Voice: Brian (nPczCjzI2devNBz1zQrb) — deep, resonant documentary narrator.
// Writes voice_1.mp3 .. voice_10.mp3 (mp3 44100 Hz, 128 kbps).
const fs = require('fs');
const path = require('path');
const VOICE_ID = 'nPczCjzI2devNBz1zQrb';
const MODEL_ID = 'eleven_multilingual_v2';
const OUT_FORMAT = 'mp3_44100_128';
const KEY = (process.env.ELEVENLABS_API_KEY ||
  fs.readFileSync(path.join(__dirname, '.env'), 'utf8'))
  .match(/^\s*ELEVENLABS_API_KEY\s*=\s*(.+)\s*$/m)[1].trim();

const SEGMENTS = require('./narration.json');

async function main() {
  for (let i = 0; i < SEGMENTS.length; i++) {
    const file = path.join(__dirname, `voice_${i + 1}.mp3`);
    if (fs.existsSync(file) && fs.statSync(file).size > 20000) { console.log(`seg ${i + 1}: exists, skip`); continue; }
    const txt = SEGMENTS[i];
    if (txt.length > 4500) throw new Error(`segment ${i + 1} too long: ${txt.length}`);
    const url = `https://api.elevenlabs.io/v1/text-to-speech/${VOICE_ID}?output_format=${OUT_FORMAT}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'xi-api-key': KEY, 'Content-Type': 'application/json', 'Accept': 'audio/mpeg' },
      body: JSON.stringify({
        text: txt, model_id: MODEL_ID,
        voice_settings: { stability: 0.5, similarity_boost: 0.8, style: 0.25, use_speaker_boost: true },
      }),
    });
    if (!res.ok) { console.error(`seg ${i + 1} HTTP ${res.status}:`, (await res.text()).slice(0, 300)); process.exitCode = 1; return; }
    const buf = Buffer.from(await res.arrayBuffer());
    fs.writeFileSync(file, buf);
    console.log(`seg ${i + 1}: ${txt.length} chars -> ${(buf.length / 1024).toFixed(0)} KB`);
  }
  console.log('all segments done');
}
main().catch(e => { console.error('FATAL', e.message); process.exit(1); });
