#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"

echo "=== [1/3] Render 1080x1920 (native vertical) ==="
node render.js

echo "=== [2/3] Light grade ==="
ffmpeg -y -i filmkit.mp4 \
  -vf "eq=brightness=0.03:contrast=1.07:gamma=1.18,\
       unsharp=5:5:0.25:5:5:0.0" \
  -c:v libx264 -preset medium -crf 20 -pix_fmt yuv420p \
  -c:a copy \
  out_vertical.mp4

echo "=== [3/3] Voice mux (15 segments, close narration, beat-aligned) ==="
if [ -f voice_1.mp3 ]; then
  # delays aligned to caption times: 0.4,4.2,7.1,11,15.2,19.8,24.4,28.9,33.6,38,41,44.9,49,51.6,55
  DELAYS=(400 4200 7100 11000 15200 19800 24400 28900 33600 38000 41000 44900 49000 51600 55000)

  INPUTS="-i out_vertical.mp4"
  for i in $(seq 1 15); do INPUTS="$INPUTS -i voice_$i.mp3"; done

  FC="[0:a]volume=0.62[bg];"
  MIX="[bg]"
  for i in $(seq 1 15); do
    d=${DELAYS[$((i-1))]}
    FC="$FC[$i:a]aformat=sample_rates=44100,adelay=${d}|${d},volume=0.98[v$i];"
    MIX="$MIX[v$i]"
  done
  FC="$FC${MIX}amix=inputs=16:duration=first:dropout_transition=0:normalize=0"

  ffmpeg -y $INPUTS -filter_complex "$FC" \
    -c:v copy -c:a aac -b:a 192k \
    out_final.mp4
  echo "Voice muxed."
else
  cp out_vertical.mp4 out_final.mp4
  echo "No voice segments. Procedural audio only."
fi

echo "=== ffprobe ==="
node -e "
const {execFileSync}=require('child_process');
const ffprobe=require('@ffprobe-installer/ffprobe').path;
const j=JSON.parse(execFileSync(ffprobe,['-v','error','-print_format','json','-show_format','-show_streams','out_final.mp4']).toString());
for(const s of j.streams){
  if(s.codec_type==='video') console.log('VIDEO:', s.codec_name, s.width+'x'+s.height, 'fps', s.r_frame_rate, 'dur', (+s.duration).toFixed(2));
  else console.log('AUDIO:', s.codec_name, s.sample_rate+'Hz', s.channels+'ch', 'dur', (+s.duration).toFixed(2));
}"
