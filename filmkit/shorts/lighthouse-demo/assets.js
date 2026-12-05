// FILMKIT — write the voice/delivery assets from story.js: SRT, cue sheet, mix script
const fs = require('fs');
const path = require('path');
const S = require('./story.js');
const OUT = path.join(__dirname, 'out');
fs.mkdirSync(OUT, { recursive: true });

const ts = x => {
  const h = Math.floor(x / 3600), m = Math.floor(x / 60) % 60, s = Math.floor(x) % 60, ms = Math.round((x % 1) * 1000);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')},${String(ms).padStart(3, '0')}`;
};

fs.writeFileSync(path.join(OUT, 'lighthouse_captions.srt'),
  S.captions.map((c, i) => `${i + 1}\n${ts(c[0])} --> ${ts(c[0] + c[2])}\n${c[1]}\n`).join('\n'));

let cue = 'THE LIGHTHOUSE KEEPER — voice-over cue sheet (58 s)\nDelivery: warm documentary voice, measured, a little wonder.\nEach line must START at the time shown and fit inside the window.\n\n';
S.captions.forEach((c, i) => {
  cue += `${String(i + 1).padStart(2)}  ${c[0].toFixed(1).padStart(4)}s – ${(c[0] + c[2]).toFixed(1).padStart(4)}s  (${c[2].toFixed(1)}s window)  ${c[1]}\n`;
});
cue += '\nSilent stretches (no voice, let the sound design carry): 47.5–49.0 s (roman-to-modern cut), 53.9–55.0 s (beams), 57.6 s on (black).\n';
fs.writeFileSync(path.join(OUT, 'lighthouse_voiceover_cues.txt'), cue);

fs.writeFileSync(path.join(OUT, 'lighthouse_mix_voice.sh'), `#!/bin/sh
# Lay your recorded voice (one file, timed to the cue sheet, starting at 0:00) on
# top of a finished picture and duck the sound bed under it.
# usage: ./lighthouse_mix_voice.sh out_final.mp4 my_voice.wav out_with_voice.mp4
ffmpeg -y -i "$1" -i "$2" -filter_complex "[0:a]asplit[bed][bedsc];[1:a]aformat=sample_rates=44100:channel_layouts=mono,asplit[v][vsc];[bed][vsc]sidechaincompress=threshold=0.03:ratio=6:attack=15:release=350[ducked];[ducked][v]amix=inputs=2:normalize=0:weights='1 1.6'[a]" -map 0:v -map "[a]" -c:v copy -c:a aac -b:a 192k "$3"
`);
console.log('assets written to out/: SRT,', S.captions.length, 'cues, mix script');
