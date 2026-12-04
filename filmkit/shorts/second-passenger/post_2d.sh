#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"

echo "=== [1/2] Render 2D flat 1080x1920 (FILMKIT_LOOK=flat) ==="
FILMKIT_LOOK=flat node render.js
mv filmkit.mp4 filmkit_2d.mp4

echo "=== [2/2] Package (no grade, no voice mux: flat colours are the look; procedural audio baked in by render.js) ==="
cp filmkit_2d.mp4 out_2d.mp4
node -e "const {execFileSync}=require('child_process');const ff=require('@ffprobe-installer/ffprobe').path;const j=JSON.parse(execFileSync(ff,['-v','error','-print_format','json','-show_format','-show_streams','out_2d.mp4']).toString());const v=j.streams.find(s=>s.codec_type==='video');const a=j.streams.find(s=>s.codec_type==='audio');console.log('out_2d.mp4:',v.codec_name,v.width+'x'+v.height,v.r_frame_rate+'fps',Math.round(j.format.duration*100)/100+'s',a.codec_name,a.sample_rate+'Hz',a.channels+'ch');"
