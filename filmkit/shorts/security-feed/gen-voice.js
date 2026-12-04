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
// 55s. Each segment is muxed at a fixed offset in post.sh (see DELAYS there),
// aligned to the caption beats:
//   seg1 0.5s  hook (covers captions 1+2)   seg2 8s   awake
//   seg3 12s  office empty                  seg4 16s  not in the feed
//   seg5 19s  checks the room               seg6 22.5s under the desk
//   seg7 25.5s behind the door              seg8 28.5s back to the desk
//   seg9 31.5s two of me                    seg10 36.5s feed is not empty
//   seg11 41.5s it moves                    seg12 45.5s sits up, looks
//   seg13 50s  alone
const SEGMENTS = [
  "The monitor shows me sleeping in my chair. I'm at the desk.",
  'I am right here. Awake.',
  'The office is empty.',
  'Not in the feed.',
  'I get up. I check the room.',
  'Under the desk. Nothing.',
  'Behind the door. Nobody.',
  'I go back to my desk.',
  'Now the feed shows two of me.',
  'The room is empty. The feed is not.',
  'The sleeping one moves.',
  'It sits up. It looks at the camera.',
  "I'm alone. The feed says otherwise.",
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
