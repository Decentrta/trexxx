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
const VOICE_ID = '21m00Tcm4TlvDq8ikWAM'; // Adam — deep male
const MODEL_ID = 'eleven_multilingual_v2';

const text = fs.readFileSync(path.join(__dirname, 'voice.txt'), 'utf8').trim();

async function main() {
  const res = await fetch(
    `https://api.elevenlabs.io/v1/text-to-speech/${VOICE_ID}?output_format=mp3_44100_128`,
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
    console.error('ElevenLabs API error:', res.status, err);
    process.exit(1);
  }

  const buf = Buffer.from(await res.arrayBuffer());
  const out = path.join(__dirname, 'voice.mp3');
  fs.writeFileSync(out, buf);
  console.log(`voice.mp3 written: ${(buf.length / 1024).toFixed(0)} KB`);
}

main().catch(e => { console.error(e); process.exit(1); });
