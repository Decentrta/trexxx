#!/usr/bin/env bash
# Lighthouse Keeper — mux narration (voice_N.mp3) over the rendered bed, ep1 mux4 pattern.
# Delays come from the film itself: node lighthouse-keeper.js sections  (ms per act, one per line).
set -euo pipefail
cd "$(dirname "$0")"

FF="ffmpeg"; command -v ffmpeg >/dev/null 2>&1 || FF=$(node -e "console.log(require('ffmpeg-static'))")
N=$(ls voice_*.mp3 2>/dev/null | grep -Ec '^voice_[0-9]+\.mp3$')
[ "$N" -gt 0 ] || { echo "no voice_N.mp3 — run gen-voice-kokoro.js first"; exit 1; }
[ -f out/lighthouse-keeper_2_5d.mp4 ] || { echo "no out/lighthouse-keeper_2_5d.mp4 — run: node lighthouse-keeper.js video deep"; exit 1; }

mapfile -t DELAYS < <(node lighthouse-keeper.js sections)

INPUTS="-i out/lighthouse-keeper_2_5d.mp4"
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
  out/lighthouse-keeper_final.mp4
echo "Voice muxed -> out/lighthouse-keeper_final.mp4"
