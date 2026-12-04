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
// 120s. Each segment is muxed at a fixed offset in post.sh (see DELAYS there),
// aligned to the caption/narration beats — every window is clear of the next:
//   seg1 0.8s   cold open hook      seg2 20.5s  266 steps
//   seg3 40.5s  miss one night      seg4 55.5s  trims the wick
//   seg5 62.5s  40 panes            seg6 70.5s  one smudge
//   seg7 85.5s  season of cargo     seg8 100.5s 300 ships
//   seg9 106.5s that was the job
const SEGMENTS = [
  'Before sunrise, before the harbour wakes, one man keeps three hundred ships off the rocks.',
  'Two hundred and sixty-six steps. Every morning. Rain or ice.',
  'Miss one night, and a ship misses the light.',
  'He trims the wick. He refills the whale oil by hand.',
  'Forty panes of glass, polished every night.',
  'One smudge, and the light blurs into nothing.',
  'Get it wrong, and a season of cargo meets the rocks.',
  'Three hundred ships depended on this flame.',
  'Tomorrow, he climbs the same steps again. That was the job.',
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
