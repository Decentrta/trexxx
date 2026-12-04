'use strict';
const fs = require('fs');
const path = require('path');

// API key resolution: environment variable first, then a local .env file
// (git-ignored, never committed). Get a key at elevenlabs.io -> Profile -> API Keys.
function loadApiKey() {
  if (process.env.ELEVENLABS_API_KEY) return process.env.ELEVENLABS_API_KEY;
  const envPath = path.join(__dirname, '.env');
  if (fs.existsSync(envPath)) {
    for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
      const m = line.match(/^\s*ELEVENLABS_API_KEY\s*=\s*(.+)\s*$/);
      if (m) return m[1].trim();
    }
  }
  console.error('No API key: set ELEVENLABS_API_KEY (env var) or create .env with ELEVENLABS_API_KEY=sk_...');
  process.exit(1);
}
const API_KEY = loadApiKey();
const VOICE_ID = 'EkK5I93UQWFDigLMpZcX';
const MODEL_ID = 'eleven_multilingual_v2';

// Narration is generated in SEGMENTS so the voice runs through the whole 55s.
// Each segment is muxed at a fixed offset in post.sh (see DELAYS there),
// aligned to the caption times in story.js:
//   seg1 0.4s  mirror shows two     seg2 3.8s  only I'm in the car
//   seg3 6.2s  seat beside me       seg4 10.2s radio static
//   seg5 13.3s a streetlight passed seg6 15.5s he was sitting next to me
//   seg7 18.4s he didn't speak      seg8 21.9s looked in the mirror
//   seg9 24.2s back seat            seg10 26.8s breathe on my neck
//   seg11 30.4s didn't turn around  seg12 33.3s he was gone
//   seg13 36.0s pulled over         seg14 45.2s checked the back seat
//   seg15 47.9s someone in my seat  seg16 50.7s it was me
//   seg17 52.0s doors locked
const SEGMENTS = [
  'The mirror shows two people in the car.',
  "Only I'm in the car.",
  'I checked the seat beside me. Empty.',
  'I turned on the radio. Static.',
  'A streetlight passed.',
  'And he was sitting next to me.',
  "He didn't speak. He didn't move.",
  'I looked in the mirror.',
  'He was in the back seat.',
  'Close enough to breathe on my neck.',
  "I didn't turn around.",
  'Then... he was gone.',
  'I pulled over. I needed air.',
  'I checked the back seat. Nobody.',
  'I turned back. Someone was in my seat.',
  'It was me.',
  'The doors were locked. From the outside.',
];

async function synth(text, outFile) {
  const res = await fetch(
    'https://api.elevenlabs.io/v1/text-to-speech/' +
    VOICE_ID + '?output_format=mp3_44100_128',
    {
      method: 'POST',
      headers: {
        'xi-api-key': API_KEY,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        text,
        model_id: MODEL_ID,
        voice_settings: {
          stability: 0.5,
          similarity_boost: 0.75,
          style: 0.2,
          use_speaker_boost: true,
        },
      }),
    }
  );

  if (!res.ok) {
    const err = await res.text();
    console.error('ElevenLabs error:', res.status, err);
    process.exit(1);
  }

  const buf = Buffer.from(await res.arrayBuffer());
  fs.writeFileSync(path.join(__dirname, outFile), buf);
  console.log(outFile + ': ' + (buf.length / 1024).toFixed(0) + ' KB');
}

async function main() {
  for (let i = 0; i < SEGMENTS.length; i++) {
    await synth(SEGMENTS[i], 'voice_' + (i + 1) + '.mp3');
  }
}

main().catch(e => { console.error(e); process.exit(1); });
