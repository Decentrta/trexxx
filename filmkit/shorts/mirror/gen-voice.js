'use strict';
// THE MIRROR, THE LAG — segmented ElevenLabs voice (10 segments across 60s)
const fs = require('fs');
const path = require('path');

// API key from .env (git-ignored) — never hardcode
const envFile = path.join(__dirname, '.env');
const API_KEY = (fs.existsSync(envFile) && fs.readFileSync(envFile, 'utf8').match(/ELEVENLABS_API_KEY=(\S+)/) || [])[1];
if (!API_KEY) { console.error('No ELEVENLABS_API_KEY in .env'); process.exit(1); }
const VOICE_ID = 'EkK5I93UQWFDigLMpZcX';
const MODEL_ID = 'eleven_multilingual_v2';

const SEGMENTS = [
  'Three forty-one AM. You get up to wash your face.',
  'The mirror in this bathroom has always been slightly wrong.',
  'You wave. It waves. Half a second late.',
  'You stop. It keeps waving.',
  'You look up. It looks up. Slowly. Like it is deciding to.',
  'You look at the ceiling. It looks at you.',
  'You look back at the mirror. It is looking at the ceiling.',
  'You look up. It is already looking at you.',
  'The lag is growing. Half a second. A second. Two.',
  'It is not your reflection anymore.',
];

async function main() {
  for (let i = 0; i < SEGMENTS.length; i++) {
    const res = await fetch(
      `https://api.elevenlabs.io/v1/text-to-speech/${VOICE_ID}?output_format=mp3_44100_128`,
      {
        method: 'POST',
        headers: { 'xi-api-key': API_KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: SEGMENTS[i],
          model_id: MODEL_ID,
          voice_settings: { stability: 0.5, similarity_boost: 0.75, style: 0.2, use_speaker_boost: true },
        }),
      }
    );
    if (!res.ok) { console.error(`seg ${i + 1} error:`, res.status, await res.text()); process.exit(1); }
    const buf = Buffer.from(await res.arrayBuffer());
    fs.writeFileSync(path.join(__dirname, `voice_${i + 1}.mp3`), buf);
    console.log(`voice_${i + 1}.mp3: ${(buf.length / 1024).toFixed(0)} KB`);
  }
}
main().catch(e => { console.error(e); process.exit(1); });
