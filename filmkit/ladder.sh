#!/usr/bin/env bash
# filmkit/ladder.sh — run the check ladder for one episode; stop at the first failure.
# usage: bash filmkit/ladder.sh <ep>          (episode folder filmkit/shorts/<ep>/, main file <ep>.js)
# Exit 0 = steps 1–5 pass. Exit 1 = a step failed: its output is the ONE error to fix next.
set -u
EP="${1:?usage: bash filmkit/ladder.sh <ep>}"
KIT="$(cd "$(dirname "$0")" && pwd)"
DIR="$KIT/shorts/$EP"
MAIN="$DIR/$EP.js"
[ -f "$MAIN" ] || { echo "no $MAIN — copy shorts/_template to shorts/$EP and rename template.js to $EP.js"; exit 1; }
fail() { echo; echo "LADDER STOPPED at step $1: $2"; echo "Fix the first error above, log it in $DIR/FIXLOG.md, then re-run."; exit 1; }
step() { echo; echo "== step $1: $2"; }

step 0 "script lint (SCRIPT_TEMPLATE.md): hook, loops, causal chain, facts, repetition"
if [ -f "$DIR/script.txt" ]; then
  others=$(ls "$KIT"/shorts/*/script.txt 2>/dev/null | grep -v "^$DIR/" | grep -v "/_template/")
  facts=""; [ -f "$DIR/facts.json" ] && facts="--facts $DIR/facts.json"
  node "$KIT/script_lint.js" "$DIR/script.txt" $facts ${others:+--against $others} | grep -v "^  W" || true
  node "$KIT/script_lint.js" "$DIR/script.txt" $facts ${others:+--against $others} >/dev/null || fail 0 "script lint — run node ../../script_lint.js script.txt --facts facts.json for the warnings too; script changes need the human"
else echo "no script.txt (## SECTION script with [LOOP]/[PAYOFF]/[Fxx] tags) — skipped"; fi

step 1 "syntax (kit + episode)"
bad=0
for f in "$KIT"/*.js "$DIR"/*.js; do [ -f "$f" ] || continue; node --check "$f" || { echo "SYNTAX FAIL $f"; bad=1; }; done
for f in "$DIR"/*.json; do [ -f "$f" ] || continue; node -e "JSON.parse(require('fs').readFileSync('$f','utf8'))" || { echo "JSON FAIL $f"; bad=1; }; done
[ $bad = 0 ] || fail 1 "syntax errors"
echo "ok"

step 2 "kit tests (every guard must fire on its bad case)"
(cd "$KIT" && node kit.test.js | tail -3) ; [ "${PIPESTATUS[0]:-0}" = 0 ] || (cd "$KIT" && node kit.test.js >/dev/null) || fail 2 "kit.test.js — run 'node kit.test.js' in filmkit/ for the full list"

step 2b "reference specs (R1/R2): every real object drawn from sourced measurements"
node -e "
  const fs=require('fs'), path=require('path'), PR=require('$KIT/props.js'); let bad=0, n=0;
  for (const d of ['$KIT/refs', '$DIR/refs']) { if (!fs.existsSync(d)) continue;
    for (const f of fs.readdirSync(d).filter(f => f.endsWith('.json'))) { n++; const s = PR.load(path.join(d, f)), v = PR.validate(s);
      if (v.errs.length) { bad = 1; console.log(v.errs.join('\n')); } else console.log((s.status === 'verified' ? 'verified ' : 'DRAFT    ') + s.id + (v.est.length ? '  (' + v.est.length + ' estimated parts)' : '')); } }
  if (!n) console.log('no reference specs yet');
  process.exit(bad);" || fail 2b "reference spec errors — fix the spec from its sources (node ../../refsheet.js <id> to see it)"

step 3 "narration vs measured voice clips"
if [ -f "$DIR/vcdur.json" ]; then
  node -e "
    try { const C=require('$KIT/cues.js'), n=require('$DIR/narration.json'), d=require('$DIR/vcdur.json');
      C.checkDurations(C.buildCues(n), d);
      console.log('cues ok:', d.flat().length, 'clips,', n.join(' ').split(/\s+/).length, 'words');
    } catch (e) { console.log(e.message); process.exit(1); }" || fail 3 "cue list and clips disagree (re-run: node ../../gen-voice-cues.js with KOKORO_RESUME=1)"
else echo "no vcdur.json yet: timing is ESTIMATED (fine while building; required before the final video)"; fi

step 4 "episode check: whole film, deep and flat, every guard"
(cd "$DIR" && node "$EP.js" check both) 2>&1 | tee "$DIR/out_check.log"
[ "${PIPESTATUS[0]}" = 0 ] || fail 4 "episode check"
grep -q "kitCheck: shots, cues, intents, places all consistent" "$DIR/out_check.log" || fail 4 "check did not finish"

step 5 "stills at every shot start (+0.3 s)"
B=$(cd "$DIR" && node "$EP.js" bounds) || fail 5 "bounds"
(cd "$DIR" && node "$EP.js" still deep "$B" >/dev/null) || fail 5 "stills"
echo "$(echo "$B" | tr ',' '\n' | wc -l) stills in $DIR/out — now LOOK at them (AGENT_FIX_LOOP.md section 4)"

echo; echo "LADDER PASSED steps 1–5. Next: still review, then the final build (AGENT_FIX_LOOP.md sections 4–5)."
