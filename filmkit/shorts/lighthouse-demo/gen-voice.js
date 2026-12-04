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

// Narration is generated in SEGMENTS, one per caption line. Each segment is
// muxed at a fixed offset in post.sh (see DELAYS there), aligned to the
// caption beats — every window is clear of the next.
const SEGMENTS = [
  'What did a Roman lighthouse keeper actually do all day?',
  'This is the Tower of Hercules, in Spain.',
  'Roman-built. Nearly fifty-seven metres tall. Still lit today.',
  'Historians think the fire burned wood, carried up by hand.',
  'A ramp spiralled around the tower. Fuel was likely carried up it.',
  'Nearly fifty-seven metres of climbing. Every load.',
  'Three levels. Four chambers each. Supplies, maybe. Or the keepers.',
  'At the top, he stacked the wood and waited for dusk.',
  'Nothing to do but watch the horizon.',
  'Dusk. He lights the fire.',
  'Out at sea, ships steered by that light.',
  'All night. Every night. For years.',
  'Today the ramp is gone.',
  'The tower still shines.',
  'Follow for more forgotten jobs.',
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
