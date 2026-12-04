#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"

echo "=== [1/4] Render 1920x1080 ==="
node render.js

echo "=== [2/4] Crop to vertical + light grade ==="
ffmpeg -y -i filmkit.mp4 \
  -vf "crop=608:1080:(iw-608)/2:0,\
       scale=1080:1920:flags=lanczos,\
       eq=brightness=0.05:contrast=1.08:gamma=1.28,\
       unsharp=5:5:0.3:5:5:0.0" \
  -c:v libx264 -preset medium -crf 20 -pix_fmt yuv420p \
  -c:a copy \
  out_vertical.mp4

echo "=== [3/4] Voice mux (10 segments, PA filter, beat-aligned) ==="
if [ -f voice_1.mp3 ]; then
  ffmpeg -y -i out_vertical.mp4 \
    -i voice_1.mp3 -i voice_2.mp3 -i voice_3.mp3 -i voice_4.mp3 -i voice_5.mp3 \
    -i voice_6.mp3 -i voice_7.mp3 -i voice_8.mp3 -i voice_9.mp3 -i voice_10.mp3 \
    -filter_complex "[0:a]volume=0.55[bg];\
                     [1:a]highpass=f=300,lowpass=f=3400,aecho=0.8:0.85:40:0.06,adelay=1500|1500,volume=0.95[v1];\
                     [2:a]highpass=f=300,lowpass=f=3400,aecho=0.8:0.85:40:0.06,adelay=7000|7000,volume=0.95[v2];\
                     [3:a]highpass=f=300,lowpass=f=3400,aecho=0.8:0.85:40:0.06,adelay=12500|12500,volume=0.95[v3];\
                     [4:a]highpass=f=300,lowpass=f=3400,aecho=0.8:0.85:40:0.06,adelay=17500|17500,volume=0.95[v4];\
                     [5:a]highpass=f=300,lowpass=f=3400,aecho=0.8:0.85:40:0.06,adelay=23500|23500,volume=0.95[v5];\
                     [6:a]highpass=f=300,lowpass=f=3400,aecho=0.8:0.85:40:0.06,adelay=31000|31000,volume=0.95[v6];\
                     [7:a]highpass=f=300,lowpass=f=3400,aecho=0.8:0.85:40:0.06,adelay=34500|34500,volume=0.95[v7];\
                     [8:a]highpass=f=300,lowpass=f=3400,aecho=0.8:0.85:40:0.06,adelay=39000|39000,volume=0.95[v8];\
                     [9:a]highpass=f=300,lowpass=f=3400,aecho=0.8:0.85:40:0.06,adelay=45500|45500,volume=0.95[v9];\
                     [10:a]highpass=f=300,lowpass=f=3400,aecho=0.8:0.85:40:0.06,adelay=55500|55500,volume=0.95[v10];\
                     [bg][v1][v2][v3][v4][v5][v6][v7][v8][v9][v10]amix=inputs=11:duration=first:dropout_transition=0:normalize=0" \
    -c:v copy -c:a aac -b:a 192k \
    out_final.mp4
  echo "Voice muxed."
else
  cp out_vertical.mp4 out_final.mp4
  echo "No voice files. Procedural audio only."
fi

echo "=== [4/4] ffprobe ==="
ffprobe -v error -print_format json -show_format -show_streams out_final.mp4
