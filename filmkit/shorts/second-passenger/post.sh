#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"

echo "=== [1/4] Render 1080x1920 (native vertical) ==="
node render.js

echo "=== [2/4] Light grade ==="
ffmpeg -y -i filmkit.mp4 \
  -vf "eq=brightness=0.06:contrast=1.10:gamma=1.32,unsharp=5:5:0.3:5:5:0.0" \
  -c:v libx264 -preset medium -crf 20 -pix_fmt yuv420p \
  -c:a copy \
  out_vertical.mp4

echo "=== [3/4] Voice mux (17 segments, PA filter + echo, beat-aligned) ==="
if [ -f voice_1.mp3 ]; then
  # delays aligned to caption times: 0.4,3.8,6.2,10.2,13.3,15.5,18.4,21.9,24.2,26.8,30.4,33.3,36.0,45.2,47.9,50.7,52.0
  DELAYS=(400 3800 6200 10200 13300 15500 18400 21900 24200 26800 30400 33300 36000 45200 47900 50700 52000)

  INPUTS="-i out_vertical.mp4"
  for i in $(seq 1 17); do INPUTS="$INPUTS -i voice_$i.mp3"; done

  FC="[0:a]volume=0.6[bg];"
  MIX="[bg]"
  for i in $(seq 1 17); do
    d=${DELAYS[$((i-1))]}
    FC="$FC[$i:a]highpass=f=300,lowpass=f=3200,aecho=0.8:0.85:40:0.08,adelay=${d}|${d},volume=0.95[v$i];"
    MIX="$MIX[v$i]"
  done
  FC="$FC${MIX}amix=inputs=18:duration=first:dropout_transition=0:normalize=0"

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
