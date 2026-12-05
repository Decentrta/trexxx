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

echo "=== [3/4] Voice mux (8 segments, PA filter + echo, beat-aligned) ==="
if [ -f voice_1.mp3 ]; then
  ffmpeg -y -i out_vertical.mp4 \
    -i voice_1.mp3 -i voice_2.mp3 -i voice_3.mp3 -i voice_4.mp3 \
    -i voice_5.mp3 -i voice_6.mp3 -i voice_7.mp3 -i voice_8.mp3 \
    -filter_complex "[0:a]volume=0.6[bg];\
                     [1:a]highpass=f=300,lowpass=f=3200,aecho=0.8:0.85:40:0.08,adelay=500|500,volume=0.95[v1];\
                     [2:a]highpass=f=300,lowpass=f=3200,aecho=0.8:0.85:40:0.08,adelay=8500|8500,volume=0.95[v2];\
                     [3:a]highpass=f=300,lowpass=f=3200,aecho=0.8:0.85:40:0.08,adelay=13500|13500,volume=0.95[v3];\
                     [4:a]highpass=f=300,lowpass=f=3200,aecho=0.8:0.85:40:0.08,adelay=25200|25200,volume=0.95[v4];\
                     [5:a]highpass=f=300,lowpass=f=3200,aecho=0.8:0.85:40:0.08,adelay=31500|31500,volume=0.95[v5];\
                     [6:a]highpass=f=300,lowpass=f=3200,aecho=0.8:0.85:40:0.08,adelay=37200|37200,volume=0.95[v6];\
                     [7:a]highpass=f=300,lowpass=f=3200,aecho=0.8:0.85:40:0.08,adelay=48200|48200,volume=0.95[v7];\
                     [8:a]highpass=f=300,lowpass=f=3200,aecho=0.8:0.85:40:0.08,adelay=51700|51700,volume=0.95[v8];\
                     [bg][v1][v2][v3][v4][v5][v6][v7][v8]amix=inputs=9:duration=first:dropout_transition=0:normalize=0" \
    -c:v copy -c:a aac -b:a 192k \
    out_final.mp4
  echo "Voice muxed."
else
  cp out_vertical.mp4 out_final.mp4
  echo "No voice segments. Procedural audio only."
fi

echo "=== [4/4] ffprobe ==="
ffprobe -v error -print_format json -show_format -show_streams out_final.mp4
