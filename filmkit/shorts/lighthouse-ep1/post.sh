#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"

echo "=== [1/3] Render 1920x1080 (procedural bed audio) ==="
node render.js

FF=$(node -e "console.log(require('ffmpeg-static'))")

echo "=== [2/3] Light grade ==="
"$FF" -y -i filmkit.mp4 \
  -vf "eq=brightness=0.02:contrast=1.06:gamma=1.12,\
       unsharp=5:5:0.22:5:5:0.0" \
  -c:v libx264 -preset medium -crf 20 -pix_fmt yuv420p \
  -c:a copy \
  out_vertical.mp4

echo "=== [3/3] Voice mux (existing voice_N.mp3 only, delays from story.js) ==="
N=$(ls voice_*.mp3 2>/dev/null | grep -Ec '^voice_[0-9]+\.mp3$')
if [ "$N" -gt 0 ]; then
  mapfile -t DELAYS < <(node -e "
const S=require('./story.js');
const n=$N;
for(let i=0;i<n;i++) console.log(Math.round((S.sections[i].t0+0.6)*1000));
")
  INPUTS="-i out_vertical.mp4"
  for i in $(seq 1 "$N"); do INPUTS="$INPUTS -i voice_$i.mp3"; done

  FC="[0:a]volume=0.55[bg];"
  MIX="[bg]"
  for i in $(seq 1 "$N"); do
    d=${DELAYS[$((i-1))]}
    FC="$FC[$i:a]aformat=sample_rates=44100,adelay=${d}|${d},volume=1.05[v$i];"
    MIX="$MIX[v$i]"
  done
  FC="$FC${MIX}amix=inputs=$((N+1)):duration=first:dropout_transition=0:normalize=0"

  "$FF" -y $INPUTS -filter_complex "$FC" \
    -c:v copy -c:a aac -b:a 192k \
    out_final.mp4
  echo "Voice muxed."
else
  cp out_vertical.mp4 out_final.mp4
  echo "No voice segments yet — bed only."
fi

echo "=== ffprobe ==="
node -e "
const {execFileSync}=require('child_process');
const ffprobe=require('@ffprobe-installer/ffprobe').path;
const j=JSON.parse(execFileSync(ffprobe,['-v','error','-print_format','json','-show_format','-show_streams','out_final.mp4']).toString());
console.log('DUR', (+j.format.duration).toFixed(2)+'s');
for(const s of j.streams){
  if(s.codec_type==='video') console.log('VIDEO:', s.codec_name, s.width+'x'+s.height, 'fps', s.r_frame_rate);
  else console.log('AUDIO:', s.codec_name, s.sample_rate+'Hz', s.channels+'ch');
}"
