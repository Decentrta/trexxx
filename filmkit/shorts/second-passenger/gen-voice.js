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

// Narration is generated in SEGMENTS so the PA voice runs through the whole
// 48s instead of ending at ~26s. Each segment is muxed at a fixed offset in
// post.sh (see DELAYS there), aligned to the story beats:
//   seg1 0.5s  mirror shows two   seg2 4s  only I am in the car
//   seg3 8s   two figures          seg4 12s look right / empty seat
//   seg5 15s  seat empty           seg6 18s mirror two figures
//   seg7 21s  passenger seat       seg8 25s back seat
//   seg9 29s  gone                 seg10 33s I drive alone
//   seg11 37s pull over / get out seg12 41s check the back
//   seg13 44s driver's side       seg14 47s someone in the seat
//   seg15 50s it is me            seg16 52s doors locked
const SEGMENTS = [
  'The mirror shows two people in the car.',
  'Only I am in the car.',
  'I check the mirror. Two figures.',
  'I look to the right.',
  'The seat is empty.',
  'I look in the mirror. Two figures.',
  'It is in the passenger seat.',
  'It is in the back seat.',
  'It is gone.',
  'I drive. I am alone.',
  'I pull over. I get out.',
  'I check the back. Empty.',
  'I turn to the drivers side.',
  'Someone is in the drivers seat.',
  'It is me.',
  'The doors are locked.',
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
