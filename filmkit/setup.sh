#!/usr/bin/env bash
# setup.sh — one-time setup of the kit in a fresh sandbox or computer. Run from the filmkit folder:
#   bash setup.sh            (SKIP_INSTALL=1 bash setup.sh  to only run the checks)
# Stops at the first problem and says what to do.
#
# SANDBOX NOTE (Mistral sandbox, 14 Dec 2026): if the text/caption kit tests fail with
# "caption brightest pixel 0" or "expected an error, got none", the sandbox has no system fonts
# and measureText() returns 0. Fix: copy the kit's DejaVu fonts into ~/.fonts —
#   mkdir -p ~/.fonts && cp node_modules/dejavu-fonts-ttf/ttf/DejaVuSans*.ttf ~/.fonts/
# Also, ffmpeg-static/ffprobe-static cannot download here; the kit's own
# @ffmpeg-installer/linux-x64 and @ffprobe-installer/linux-x64 packages work — point
# FFMPEG_BIN and FFPROBE_BIN at their binaries when running setup.sh and the renders.
set -u
cd "$(dirname "$0")"
ok()   { echo "  ✓ $1"; }
fail() { echo "  ✗ $1"; echo "SETUP STOPPED — fix the line above, then run: bash setup.sh"; exit 1; }
echo "== 1. Node"
command -v node >/dev/null || fail "node not found: install Node.js 20 or newer"
major=$(node -p 'process.versions.node.split(".")[0]'); [ "$major" -ge 20 ] || fail "Node $(node -v) is too old: need 20+"
ok "Node $(node -v)"
echo "== 2. npm packages"
if [ "${SKIP_INSTALL:-0}" != "1" ]; then
  npm install --no-audit --no-fund || fail "npm install failed (no network? a package version gone? try: npm install <name>@latest)"
fi
node -e "require.resolve('@napi-rs/canvas')" 2>/dev/null && ok "@napi-rs/canvas" || { node -e "require('/opt/npm-tools/node_modules/@napi-rs/canvas')" 2>/dev/null && ok "@napi-rs/canvas (system copy)" || fail "@napi-rs/canvas missing: npm install @napi-rs/canvas@0.1.100"; }
for p in ffmpeg-static ffprobe-static dejavu-fonts-ttf; do
  node -e "require.resolve('$p')" 2>/dev/null && ok "$p" || echo "  ! $p not installed — OK only if the system copy works (checked below / system bold font used)"
done
node -e "require.resolve('kokoro-js')" 2>/dev/null && ok "kokoro-js (draft voice)" || echo "  ! kokoro-js missing: draft voice unavailable (npm install kokoro-js); everything else works"
echo "== 3. ffmpeg / ffprobe"
node -e "const s=require('child_process').spawnSync;const c=[process.env.FFMPEG_BIN];try{c.push(require('ffmpeg-static'))}catch(e){};c.push('ffmpeg');process.exit(c.some(x=>x&&s(x,['-version']).status===0)?0:1)" && ok "ffmpeg" || fail "ffmpeg not runnable: npm install ffmpeg-static, or install ffmpeg"
node -e "const s=require('child_process').spawnSync;const c=[process.env.FFPROBE_BIN];try{c.push(require('ffprobe-static').path)}catch(e){};c.push('ffprobe');process.exit(c.some(x=>x&&s(x,['-version']).status===0)?0:1)" && ok "ffprobe" || fail "ffprobe not runnable: npm install ffprobe-static"
echo "== 4. Kit tests"
node kit.test.js | tail -1 | grep -q " 0 failed" && ok "$(node kit.test.js | tail -1)" || fail "kit tests failing: node kit.test.js (report it; don't change the kit to pass)"
echo "== 5. Template episode"
(cd shorts/_template && node template.js check >/dev/null 2>&1) && ok "template passes check" || fail "template check fails: cd shorts/_template && node template.js check"
echo "SETUP OK — read START_HERE.md, then REPO_GUIDE.md"
