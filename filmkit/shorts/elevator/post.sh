#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"

echo "=== [1/4] Rendering 1920x1080 master ==="
node render.js
# render.js hardcodes output to filmkit.mp4 in this folder

echo "=== [2/4] Vertical crop + retro grade ==="
ffmpeg -y -i filmkit.mp4 \
  -vf "crop=608:1080:(iw-608)/2:0,\
       scale=1080:1920:flags=lanczos,\
       eq=brightness=0.10:contrast=1.15:gamma=1.40,\
       colorbalance=rs=0.02:bs=-0.03,\
       rgbashift=rh=2:bh=-2,\
       drawgrid=w=iw:h=4:t=1:c=black@0.04,\
       noise=alls=2:allf=t+u,\
       colorlevels=rimin=0.04:gimin=0.04:bimin=0.04" \
  -c:v libx264 -preset medium -crf 20 -pix_fmt yuv420p \
  -c:a copy \
  out_vertical_retro.mp4

if [ -f voice.mp3 ]; then
  echo "=== [3/4] Voice mux ==="
  ffmpeg -y -i out_vertical_retro.mp4 -i voice.mp3 \
    -filter_complex "[0:a]volume=0.65[bg];\
                     [1:a]highpass=f=80,lowpass=f=4000,\
                          adelay=1500|1500,volume=0.9[v];\
                     [bg][v]amix=inputs=2:duration=first:\
                          dropout_transition=0" \
    -c:v copy -c:a aac -b:a 192k \
    out_final.mp4
else
  echo "=== [3/4] No voice.mp3 present — skipping voice mux ==="
  cp out_vertical_retro.mp4 out_final.mp4
fi

echo "=== [4/4] ffprobe ==="
ffprobe -v error -print_format json -show_format -show_streams out_final.mp4
