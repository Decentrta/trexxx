#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"

echo "=== [1/4] Render 1920x1080 ==="
node render.js

echo "=== [2/4] Crop to vertical + light grade ==="
ffmpeg -y -i filmkit.mp4 \
  -vf "crop=608:1080:(iw-608)/2:0,\
       scale=1080:1920:flags=lanczos,\
       eq=brightness=0.04:contrast=1.08:gamma=1.25,\
       unsharp=5:5:0.3:5:5:0.0" \
  -c:v libx264 -preset medium -crf 20 -pix_fmt yuv420p \
  -c:a copy \
  out_vertical.mp4

echo "=== [3/4] Voice mux (PA filter + tiny echo) ==="
if [ -f voice.mp3 ]; then
  ffmpeg -y -i out_vertical.mp4 -i voice.mp3 \
    -filter_complex "[0:a]volume=0.6[bg];\
                     [1:a]highpass=f=300,lowpass=f=3200,\
                          aecho=0.8:0.85:40:0.08,\
                          adelay=1500|1500,volume=0.95[v];\
                     [bg][v]amix=inputs=2:duration=first:\
                          dropout_transition=0" \
    -c:v copy -c:a aac -b:a 192k \
    out_final.mp4
  echo "Voice muxed."
else
  cp out_vertical.mp4 out_final.mp4
  echo "No voice.mp3. Procedural audio only."
fi

echo "=== [4/4] ffprobe ==="
ffprobe -v error -print_format json -show_format -show_streams out_final.mp4
