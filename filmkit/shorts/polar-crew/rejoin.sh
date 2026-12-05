#!/usr/bin/env bash
# Rejoin the split film: cd filmkit/shorts/polar-crew/out && bash ../rejoin.sh
set -euo pipefail
cd "$(dirname "$0")/out"
FF="ffmpeg"; command -v ffmpeg >/dev/null 2>&1 || FF=$(node -e "console.log(require('ffmpeg-static'))" 2>/dev/null || echo ffmpeg)
"$FF" -y -f concat -safe 0 -i rejoin.txt -c copy polar-crew_final.mp4
echo "Rejoined -> out/polar-crew_final.mp4"
