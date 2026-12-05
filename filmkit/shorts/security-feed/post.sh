#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"

echo "=== [1/4] Render 1920x1080 ==="
node render.js

echo "=== [2/4] Crop to vertical + light grade ==="
ffmpeg -y -i filmkit.mp4 \
  -vf "crop=608:1080:(iw-608)/2:0,\
       scale=1080:1920:flags=lanczos,\
       eq=brightness=0.06:contrast=1.10:gamma=1.32,\
       unsharp=5:5:0.3:5:5:0.0" \
  -c:v libx264 -preset medium -crf 20 -pix_fmt yuv420p \
  -c:a copy \
  out_vertical.mp4

echo "=== [3/4] Voice mux (13 segments, PA filter + echo, beat-aligned) ==="
if [ -f voice_1.mp3 ]; then
  # delays aligned to caption times: 0.5, 8, 12, 16, 19, 22.5, 25.5, 28.5, 31.5, 36.5, 41.5, 45.5, 50
  DELAYS=(500 8000 12000 16000 19000 22500 25500 28500 31500 36500 41500 45500 50000)

  INPUTS="-i out_vertical.mp4"
  for i in $(seq 1 13); do INPUTS="$INPUTS -i voice_$i.mp3"; done

  FC="[0:a]volume=0.6[bg];"
  MIX="[bg]"
  for i in $(seq 1 13); do
    d=${DELAYS[$((i-1))]}
    FC="$FC[$i:a]highpass=f=300,lowpass=f=3200,aecho=0.8:0.85:40:0.08,adelay=${d}|${d},volume=0.95[v$i];"
    MIX="$MIX[v$i]"
  done
  FC="$FC${MIX}amix=inputs=14:duration=first:dropout_transition=0:normalize=0"

  ffmpeg -y $INPUTS -filter_complex "$FC" \
    -c:v copy -c:a aac -b:a 192k \
    out_final.mp4
  echo "Voice muxed."
else
  cp out_vertical.mp4 out_final.mp4
  echo "No voice segments. Procedural audio only."
fi

echo "=== [4/4] ffprobe ==="
node -e "
const {execFileSync}=require('child_process');
const ffprobe=require('@ffprobe-installer/ffprobe').path;
const j=JSON.parse(execFileSync(ffprobe,['-v','error','-print_format','json','-show_format','-show_streams','out_final.mp4']).toString());
for(const s of j.streams){
  if(s.codec_type==='video') console.log('VIDEO:', s.codec_name, s.width+'x'+s.height, 'fps', s.r_frame_rate, 'dur', (+s.duration).toFixed(2));
  else console.log('AUDIO:', s.codec_name, s.sample_rate+'Hz', s.channels+'ch', 'dur', (+s.duration).toFixed(2));
}"
