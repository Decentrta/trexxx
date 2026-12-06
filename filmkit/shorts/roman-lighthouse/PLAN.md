# PLAN.md — Episode 1: "What Did a Lighthouse Keeper Actually Do All Day?" (Point Reyes, c. 1888)

Status: DRAFT — waiting for user OK before any scene code is written.
Prepared per `AGENT_GUIDE.md` §3 and the Episode 1 Production Brief (Fixed, Dec 5 2026). Smoke test (§1) already run and delivered. All visuals from this kit's functions only (`fog.js` 16:9 base). The brief's "Visual style" replacement section + the guide override everything else; the paper palette is dead.

---

## 1. Format & architecture

- **16:9, 1920×1080, 30 fps.** Base file: copy of `fog.js` → `keeper.js` in this folder; per `AGENT_GUIDE.md` §4.2 the helpers move to `common.js` and each of the 10 sections gets its own scene file (`scene01.js` … `scene10.js`) exporting `{DUR, LINES, camAt, render(ctx,t), audio(buf,t0)}`; a small `render.js` stitches scenes at their offsets. Pieces are cut from `fog.js`, never rewritten.
- **Two versions from one code base:** `keeper_2_5d.mp4` (gradients, additive glow, parallax, dust, handheld sway) and `keeper_2d.mp4` (flat colours, no glow). `DEEP` is the only switch.
- Target runtime **≈ 12:00–12:30** (sum of section windows = 725 s + transitions), above the 8:30 floor.
- Layout guard (`claim()`) enforced over the whole timeline; `node keeper.js check` must print "layout guard: no overlaps".

## 2. Narration pipeline (substitution flagged for approval)

Brief rule 5 says "generate it with ElevenLabs". ElevenLabs is not available in this environment. **Proposal: use local Kokoro TTS (bm_george, speed 0.95) exactly as in the previous episodes** — generate per section, measure the real mp3 durations with ffprobe, then cut every shot table to the measured audio. No audio is ever stretched to fit picture. If you have an ElevenLabs key you want used instead, say so and I'll wire a drop-in replacement script; the pipeline is identical from "measure" onward.
No voice is muxed into the delivered mp4s (guide §2: no voice; SFX-only beds + SRT + cue sheet + mix script). The narration below is what the voice-over will read.

## 3. Colour script (from the brief, kit palettes)

| Seq | Light | Sky / wall | Key light | Keeper colour |
|---|---|---|---|---|
| 1 Failing clockwork | night interior | #060b1b→#17233d | amber lamp glow 255,200,110 | grey wool nightshirt, dark cap |
| 2 The day we follow | dawn→day | kit sky table (SKYK) | rising sun | 4 figures, 4 coat colours |
| 3 Morning cleaning | low gold sun | warm stone + brass | sun through glass (additive) | pale tunic #dccca4 + white apron |
| 4 Fuel climb | dark stairwell | dark grey-blue | hanging lantern (warm) | navy coat |
| 5 Workshop | bright day | blue→pale blue, green-grey ground | sun | brown work coat |
| 6 Fog | night fog | navy + fog blobs + moon | window + furnace glow | yellow oilskin #d7b244, navy cap #2d4678 |
| 7 Sunset | dusk | orange→indigo | lamp + lens glow | pale tunic |
| 8 Earthquake | dim dawn | grey-blue | lens + beam | grey nightshirt |
| 9 Kate Walker | overcast day | grey-blue harbour | window glow | dark blue dress, white apron |
| 10 Conclusion | sunrise | dawn gradient | final lens flash | yellow oilskin |

## 4. Fixed narration script (LINES source text)

Word budgets follow the brief's retime table (cold open trimmed to ~115 words per the brief's note). Captions are cut from these paragraphs into cues of ≤12 words / ≤2 lines; exact cue start times are set after the voice mp3s are measured (brief rule 4). Verbatim replacement wording from the brief is marked ●.

**S1 — Cold open (~112 w, 0:00–0:55)**
"It's two in the morning, and you're awake because a weight is falling. One hundred and seventy pounds of iron, sinking down a shaft, pulling a rope that turns gears that turn the largest object in the building — a six-thousand-pound glass lens. If the weight reaches the bottom, the lens stops. If the lens stops, the light stops. And if the light stops, a ship out there sees nothing but black water. So you get up. You rewind the weight. This is the job."

**S2 — The day we follow (~83 w, ~0:55–1:35)**
"This is Point Reyes, California — one of the windiest, foggiest lights on the Pacific coast. Running it took a head keeper and three assistants, on six-hour shifts, around the clock, every day of the year. Four men, one building, and a list of jobs that never got shorter. This is one of those days — rebuilt from the keepers' own logbook, and the official instructions they worked under."

**S3 — Sunrise cleaning (~225 w, ~1:35–3:15)**
"At sunrise, the working day started inside the lantern room. The instructions said the lamp was to be extinguished at sunrise and lit punctually at sunset — so at dawn, the flame goes out, and the lens gets covered against the daylight. The rules even listed the approved materials: ● rouge, whiting, buffskins, and cleaning cloths. Then the cleaning. Every prism of a first-order lens was hand-polished — dust first, with a soft brush, then the glass, in slow circles until the glints travelled. The wicks were trimmed every four hours, or oftener if necessary. And outside the glass, the sea worked against all of it: salt spray dried white on the panes, and it had to come off before the next night. The keepers also kept a daily journal — of the quantity of oil expended. Every drop was written down. The job was not mostly fire and drama. It was mostly this: a bright room, cold glass, and the same careful hands, every single morning."

**S4 — Fuel climb (~159 w, ~3:15–4:30)**
"And the fuel didn't carry itself. At Cape Lookout, North Carolina — the comparison station — the keeper climbed a two-hundred-and-sixteen-step spiral, carrying two five-gallon cans of oil, about forty-five pounds each, at least once a day. The lens up top held more than a thousand glass prisms, and every one of them depended on that oil. Heavy rope-and-barrel hoists may have been rigged at some stations — one account even mentions a horse walking a circle to raise the cans — but may have is the honest wording. The rule that is not a maybe: the oil was logged. Received, used, and expended, every day, in the keeper's journal. You climbed the stairs, you fed the light, and you wrote down how much it ate."

**S5 — The workshop and the log (~169 w, ~4:30–6:00)**
"Back at Point Reyes, the job changed tools all day — cloth, wrench, brush, shovel — but never changed away from paper. The keepers' log for 1888 survives, and it reads like a repair ticket. September first: the siren broke, and the keeper worked on it until midnight. October twenty-first: lens cleaned three times. Brightwork, seven times. June second, two in the morning: the south siren got bunged up — so they changed off to the right one. June fifth: the steam cutter came off the south siren; it had four cogs broke. No drama in the wording. Just the work, in the same flat handwriting as always: polish, log, repair, whitewash — everything kept inspection-ready, because the Inspector could appear when he liked."

**S6 — Fog (~230 w, ~6:00–7:50)** — replacement narration, verbatim from the brief ●
"Then the fog arrived. A lighthouse beam is useful only if someone can see it, so in thick fog the station needed sound. At Point Reyes that meant a steam-powered fog signal, and steam meant coal. One entry in the 1888 log reads: keepers put down 226 sacks of coal. The log reads like a repair ticket. June first: very foggy. June second, two in the morning: the south siren got bunged up, so the keeper changed over to the other one. June fifth: the steam cutter came off the south siren. It had four cogs broke. Now add the wind. At Point Reyes, sixty-mile-an-hour winds are common, and the highest recorded was 133. Keepers sometimes moved between buildings on their hands and knees. The fog could hold on for many hours at a time — and through all of it, the horn kept sounding, because in fog the sound was the light."

**S7 — Sunset (~183 w, ~7:50–9:15)**
"At sunset, the whole day turned around. Covers off. Wick trimmed. Flame lit — punctually at sunset, the instructions said, and they meant it. The lens around the flame is the reason the light reaches so far: six thousand pounds of glass and brass, twenty-four panels, each panel a ring of prisms bent to bend every ray of one candle out to the horizon. The whole drum turns once every two minutes — which means one flash every five seconds, all night, to anyone counting. And someone was always counting. Through the night, the weight sank, and the keeper wound it again and again, every two hours and twenty minutes, climbing down to the clockwork in the dark. Soot from the flame settled on the prisms and dimmed the beam, so the wicks were trimmed every four hours and the glass never stayed dirty for long."

**S8 — Earthquake (~131 w, ~9:15–10:15)**
"On April 18th, 1906, the ground near Point Reyes shifted — by as much as twenty-four feet. Buildings fell in San Francisco. At the lighthouse, the only damage was that the great lens slipped off its turning tracks. The light went dark. A clock somewhere in the station started counting thirteen minutes while two keepers pushed and lifted the six-thousand-pound drum back onto its rails. Thirteen minutes. Then the beam came back, sweeping the water like nothing had happened — the only structure on that coast that barely noticed the worst earthquake in its history."

**S9 — Kate Walker (~162 w, ~10:15–11:25)**
"And it was not only men. At Robbins Reef, in New York Harbor — the comparison station — the keeper was Kate Walker: a widow on a rock with two children. She wound the clockwork that turned her light once every five hours — by her own count; in a New York Times interview she said five was enough, but she wound it every three, to take no chances. For nineteen years, she said, her light never failed. When the fog signal broke, she rang the bell by hand until the Lighthouse Depot could repair it. And when boats got into trouble in the harbour ice, she pulled people out of the water — she estimated about fifty rescues across thirty-five years of service. She retired in 1919. The job description never said any of that. She did it anyway."

**S10 — Conclusion (~91 w, ~11:25–12:05)**
"So — what did a lighthouse keeper actually do all day? He cleaned glass that would only get dirty again. He hauled oil up stairs that never got shorter. He fed a furnace against the fog, fought wind with his hands and knees, wound a weight all night, and wrote every drop of it down. All so that one flash every five seconds arrived on time. Follow for more forgotten jobs."

Total ≈ 1,540 words → at the measured TTS rate (~2.6 w/s) plus visual beats: ≈ 12:10. Retime after voice generation (brief rule 4), shot tables cut to measured section durations.

## 5. Shot list (one idea per shot; windows = targets until voice-measured)

Tag legend: **N** = giant number card (116–140 px #ff8a4c + 42–48 px label, top-left slot, via `label()`); **C** = clock overlay (top-right, 160 px); **T** = typical-practice / hedge label; **CMP** = COMPARISON tag + station name. Never two N at once.

**S1 Failing clockwork (night interior, 6 shots)**
| # | One idea | Camera | Moves | Text |
|---|---|---|---|---|
| 1.1 | The hook | locked, black frame | amber flash sweep → lens room fades up | disclaimer 3 s ("A representative day based on official U.S. lighthouse instructions and surviving station records, c. 1870–1905."); first caption ≤0.5 s |
| 1.2 | The weight is sinking | slow push-in | clockwork cutaway: weight slides down tube, rope slips, gears turn | N: 170-POUND WEIGHT |
| 1.3 | The keeper wakes | close-up, slow push | eyes open, blink, gaze to ceiling | — |
| 1.4 | The chain: weight→gears→lens→beam | cutaway diagram, slow drift | lens turns, visibly slowing | N: ONE FLASH EVERY 5 SECONDS |
| 1.5 | He rewinds it | follow shot | walks in, grabs crank, hauls weight up | N: REWIND EVERY 2 H 20 MIN |
| 1.6 | The scale of the job | pull-back + crane | rain streaks, beam, tiny figure | caption "Welcome to work." |

**S2 The day we follow (2)**
| 2.1 | Four keepers share a day | locked wide, big clock | one figure splits into 4; six-hour arcs fill dial | N: 4 KEEPERS × 6-HOUR SHIFTS; C: dawn→dusk arcs |
| 2.2 | Sunrise, work starts | slow push on station | rolled checklist drops on keeper | C: SUNRISE |

**S3 Morning cleaning (7)**
| 3.1 | Lamp out, lens covered | establishing, lantern room | flame shrinks out, cover slides over | C: SUNRISE; cover = T label |
| 3.2 | Apron on | close follow, torso | apron tied behind back | T label |
| 3.3 | Dust | close-up lens | feather brush, motes catch sunlight | — |
| 3.4 | Polishing | medium, slow drift | linen circles, glints travel prisms | — |
| 3.5 | Approved materials | locked, card reveal | 4 items stamp in one by one | label: ROUGE · WHITING · BUFFSKIN · CLEANING CLOTHS |
| 3.6 | Salt spray outside | medium outside glass | spray hits, keeper wipes gripping rail | — |
| 3.7 | Cloudy→brilliant | push-in, flash transition | lens clears, sun fans out | source card: Light-House Board instructions |

**S4 Fuel climb — Cape Lookout CMP (6)**
| 4.1 | Comparison station | establishing wide, tall tower | waves, flag | CMP: CAPE LOOKOUT, NORTH CAROLINA |
| 4.2 | The climb | side-view cutaway, follow up | cans swing and drag; counter rises | N: 216 STEPS |
| 4.3 | The load | close-up cans | handles bite hands, sweat drop | N: 2 × 5-GALLON CANS, ≈45 LB EACH |
| 4.4 | Step 215 | medium reaction | looks up, one more flight, slumps | — |
| 4.5 | Another way up | diagram | rope + horse hoist outside; stamp | T: "MAY HAVE" |
| 4.6 | Every drop written down | close-up | pen writes oil entry | small label: 1,000+ GLASS PRISMS |

**S5 Workshop + log (5)**
| 5.1 | Job changes tools | locked medium | cloth/wrench/brush/shovel/logbook swap in hands | — |
| 5.2 | The real 1888 log | cards over station | 3 entries type in | Sep 1 / Oct 21 / Jun 2 cards |
| 5.3 | The siren breaks | close-up → pull-back | siren bursts into drawn springs + cogs; clock races to midnight | N: KEEPER WORKED TILL 12 MID |
| 5.4 | Constant polishing | locked wide time-lapse | ghost-trail wipe loops, lens then brass | N: LENS CLEANED 3 TIMES · BRIGHTWORK 7 TIMES |
| 5.5 | Inspection-ready | medium | whitewashes fence, stands back, wipes brow | T label; source card: Point Reyes Keeper's Log, 1888 |

**S6 Fog (6)** — reuses the finished fog film's functions nearly as-is, new log-based text
| 6.1 | Fog swallows the beam | slow push on tower | fog blobs roll in, beam fades | C: spinning, label ANY DAY THE FOG CAME IN |
| 6.2 | Sound instead of light | follow into fog-signal house | lever, steam hiss, horns + rings | — |
| 6.3 | The furnace | cutaway interior | shovelling cycle, flame, gauge shake | N: 226 SACKS OF COAL (one entry, March 1888) |
| 6.4 | Log as repair ticket | cards | 3 entries type in | Jun 1 / Jun 2 / Jun 5 cards |
| 6.5 | The wind | follow shot | hem shears, drops to hands and knees | N: 60 MPH COMMON · N: 133 MPH RECORDED (sequential) |
| 6.6 | The siren jams | close-up, hard cut | jam grind, switch to other siren | — |

**S7 Sunset (6)**
| 7.1 | Sunset begins | locked wide dusk | sun sinks | C: SUNSET |
| 7.2 | Covers off, flame lit | medium | cover pulled, flame catches | — |
| 7.3 | 24 panels | push-in on lens | panels build around flame | N: 24 LENS PANELS, then N: 6,000-POUND LENS |
| 7.4 | The beam sweeps | pull-back outside | beam crosses ships | N: 1 REVOLUTION EVERY 2 MINUTES |
| 7.5 | Winding through the night | locked time-lapse | moon crosses; repeated winding | — |
| 7.6 | Soot and the wick | close-up | soot dims, trimming brightens | N: WICKS TRIMMED EVERY 4 HOURS |

**S8 Earthquake (5)**
| 8.1 | A calm lens | slow push | lens turns | — |
| 8.2 | The ground moves | camera shake | crack opens in foreground, world slides sideways | — |
| 8.3 | Lens jumps its rail | cutaway | lens tilts off track, timer starts | — |
| 8.4 | Repair | medium | two keepers push, lift, reset | — |
| 8.5 | Back on | pull-back | timer stops, beam returns | N: ONLY 13 MINUTES OFFLINE |

**S9 Kate Walker — Robbins Reef CMP (5)**
| 9.1 | Not only men | dissolve + cool flash | silhouette becomes Kate | CMP: ROBBINS REEF, NEW YORK HARBOR |
| 9.2 | Two children | medium | children run in, she checks light | — |
| 9.3 | Wound every 3 hours | close-up | label changes 5 HOURS → 3 HOURS | N: WOUND EVERY 3 HOURS |
| 9.4 | Fog signal fails | medium | she rings the bell by hand | — |
| 9.5 | The rescues | wide, rough water | boat bobs, counter climbs | N: AS MANY AS 50 RESCUES ("she estimated") |

**S10 Conclusion (4)**
| 10.1 | Everything he did | rapid cuts 0.5 s | 8 callback icons flash | — |
| 10.2 | Sunrise again | push-in beside lens | flame out, sunlight | C: SUNRISE |
| 10.3 | One flash | pull-out exterior | lens flashes once, 5-s count | N: ONE FLASH EVERY 5 SECONDS |
| 10.4 | End card | locked | flash becomes logo | "Follow for more forgotten jobs." + sources line + reconstruction disclaimer |

## 6. Set pieces & props (each satisfies the §5 detail rule: fill, gradient, highlight, texture, shadow, contents, motion, light)

- **Lantern room + Fresnel lens** (hero): drum of 24 panels with concentric prism rings, brass frame, additive glow, rotating at 1 rev/2 min so one bright panel passes every 5 s; lens cover (T); soot layer dimming (7.6). Copied from `lighthouse.js` drawTower/diagram + `drawBeam`.
- **Clockwork cutaway**: weight in a tube, hemp rope over a drum, turning gears with visible teeth, governor; weight y driven by a 2 h 20 min sawtooth; crank + ratchet for the rewind.
- **Spiral stair (side-view cutaway)**: 216 steps, stone texture, handrail; counter overlay.
- **Fog-signal building + boiler room**: from `drawStation` + `drawInterior` of `fog.js` (riveted boiler, firebox, gauge, coal bunker with individual lumps + spill), plus two brass horns with sound rings (fog film already has these).
- **Point Reyes station exterior + 308-ft cliff**: `drawStation`-derived; parking/mining of the 1888 log cards over it.
- **Cape Lookout tower (CMP)**: taller, simpler tower variant of `drawTower` with its own palette.
- **Robbins Reef (CMP)**: harbour rock tower with a bell stand + hand mallet, grey-blue overcast sky, ice-floe water for the rescue shot, small rowboat bobbing.
- **Props from hand points**: oil cans (2×, handles), feather brush, linen cloth, wrench, shovel, logbook + pen, crank, bell mallet, whitewash brush + fence, children (small rig figures).

## 7. Character plan

- **Keeper (Point Reyes)**: `drawPerson`-wrapped rig, never edited; palette per section from §3 (nightshirt grey / tunic #dccca4 / navy coat / oilskin #d7b244). Path-driven gait (`kpos(t)` → speed → `gaitPhAt`); poses from the rig table + keyframed overrides (`poseAt`): wake (sitFloor→stand), crank rewind (lever), brush/polish cycles (one cycle + ghost copies at time-lapse), can-carry (CARRY both-arms override), crawl = **custom `drawCrawler` copy** (rig gait switches off at big lean — guide §7). Face via `keeperFace(t)` with scheduled blinks; props drawn from returned `handL/handR`.
- **Four keepers (2.1)**: same draw function, four palettes (grey, navy, brown, yellow coats); split-in-four animated by 4 spawn offsets.
- **Second keeper (8.4)**: same function, brown coat.
- **Kate Walker**: dark blue dress (skirt:1) + white apron, hair bun; bell mallet in `handR`.
- **Children (9.2)**: small-scale rig figures with run pose.
- Figure height 25–35% in action shots, ≥20% minimum, never bare sticks.

## 8. Layout plan

- Top-left slot: number cards + labels only, one at a time (`label()` → `claim()` guard).
- **Top-right slot (new): 24-hour clock**, 160 px, kit dial style (navy disc, 24 ticks, orange progress arc, white hand); per-section times: S1 2:00 AM, S2 dawn, S3 SUNRISE, S4 7:30 AM, S5 9:00 AM→12 MID, S6 spinning + "ANY DAY THE FOG CAME IN", S7 SUNSET→night, S8 dim dawn, S9 no clock (Kate beats carry labels), S10 SUNRISE.
- Bottom zone: captions only (16:9: y > 872), 54 px bold white, 13 px outline, ≤2 lines, ≤12 words, fade 0.12/0.18.
- Centre: action. Cut flashes between sections; source/disclaimer cards occupy their own claimed slots.
- `check` runs the guard across the entire 12-minute timeline.

## 9. Sound plan (procedural, `synth()`)

- Beds: sea swell + wind (gust LFO, gain ∝ wind²), night drone chord, lantern-room room tone, boiler roar (S6), harbour lap (S9).
- Spot effects: weight hum + rope creak (1.2), crank ratchet + haul (1.5), gulls (2.2/10.2), cloth/apron (3.2), glass squeak of polishing (3.4/5.4), spray hiss (3.6), footstep clacks on stairs from gait (4.2), pen scratch (4.6/5.2), wrench clank (5.1), siren burst + clock whirr to midnight (5.3), whitewash wet strokes (5.5), lever + steam + horn blast with echoes (6.2), shovel scrape + firebox whump (6.3), jam grind + switch clank (6.6), flame catch + crackle following flame intensity (7.2), wind-up clicks (7.5), quake rumble + crack + shudder (8.2/8.3), push-grunt strain (8.4), bell chimes per hand stroke (9.4), oars + ice creak (9.5), final flash swell (10.3), end chord.
- 30% duck under every caption; tanh soft-clip; normalise 0.9; mean ≈ −22 dB.

## 10. Facts policy

**Confirmed and used** (per the brief's fact-check, checked 4–5 Dec 2026): 170-lb weight / 2 h 20 min rewind; 6,000-lb lens, 24 panels, 1 rev/2 min, 1 flash/5 s; head keeper + 3 assistants, 6-hr shifts; 60 mph common / 133 mph recorded; crawling on hands and knees (re-verify NPS page before publishing); 1906 quake: lens slipped off tracks, ~13 min offline; 1888 log entries (Jun 1 "very foggy", Jun 2 "south siren got bunged up…changed off", Jun 5 "four cogs broke", Sep 1 siren broke / worked till midnight, Oct 21 lens 3× / brightwork 7×, Mar 16 "226 sacks of coal"); wicks every 4 h; approved materials (rouge, whiting, buffskins, cleaning cloths); lamp lit at sunset; Cape Lookout 216 steps, 2×5-gal ≈45 lb, 1,000+ prisms, oil journal; Kate Walker (3 h vs 5 h winding, 19 years, two children, ~50 rescues "she estimated", bell by hand, NYT interview no year, 35 years / retired 1919); quake displacement "as much as twenty-four feet" (NPS: up to 24.5 ft).

**Cut / banned from screens**: 140 lb coal/hour, 3,360 lb, 1.68 tons, "18 feet", "Wickies", linen-apron/cotton rule (visuals of apron/cover allowed with T label), Kate's brass/polish/“her son”, "half an hour before sunset", "repaired same day", 2 a.m. cog break (→ Jun 5), fog "days or weeks" (→ "many hours at a time").

**Hedges on screen**: covers over lens, apron, whitewashing, rope-and-horse hoist → "typical practice" / "may have". Log cards use only the entries quoted above. Sources line on the end card; reconstruction disclaimer 3 s at start.

## 11. Build order & verification chain (per section)

1. `common.js` + `render.js` scaffold cut from `fog.js`; `keeper.js` CLI (`check`, `audio`, `video deep|flat`, `still`, `assets`, `sections`, `info`).
2. For each section N: scene file → stills deep+flat at shot mids → contact sheet → 14-question check vs `reference/` → fix → next section. **Show you each section's contact sheet before starting the next.**
3. After all sections: full-timeline `check` → Kokoro voice → measure → retime shot tables → re-`check` → `audio` (sfx wav + SRT + cues + mix script) → `video deep` + `video flat` → ffprobe + frames-from-mp4 + volumedetect → deliver both mp4s, SRT, cue sheet, sfx wav, mix script, and the unverified/reconstructed note.
4. ffmpeg is not on PATH here: renders will use the `ffmpeg-static` binary via a PATH shim (no renderer code changes).

## 12. Delivery

Branch `vibe/roman-lighthouse-c3b4b6` (already contains kit + smoke test). Per-section commits with explicit paths; final media split <100 MB (`-c copy` parts + rejoin) if needed. Draft PR to main after the stills pass and your OK on sections.

---

**Awaiting OK** on: (a) this plan, (b) the Kokoro-for-ElevenLabs substitution in §2, (c) folder/film name `keeper.js` in `filmkit/shorts/roman-lighthouse/`.

## Revision 3 addendum — script v2 rebuild
Narration replaced with "The Lighthouse Keeper — Fixed Script v2" verbatim (10 segments). Reordered by rising stakes: hook → map → morning → fuel → repairs → sunset/night → fog → earthquake → Kate Walker → ending. Hook opens at second 0 (cold open, LEAD=1); title is a 1.5 s overlay in the hook; the full-screen disclaimer became a 3 s lower-third in the Map. The "thirteen minutes" open loop from the hook is paid off in the earthquake chapter with a corner timer (00:00→13:00). All cards re-set per the v2 script; one card at a time. Voice re-generated (Kokoro bm_george @ 0.62 per AGENT_GUIDE.md §4 — the script's ElevenLabs reference is overridden by the guide) and re-measured: 584.7 s total, film 684.64 s (11:24.64), above the 8:30 floor. Kokoro at 0.62 runs slower than the script's 165 wpm estimate, so the film lands near 11:25 rather than the script's tight 9–10 min picture estimate; per the script's own rule no padding chapters were added.

## Revision 4 — voiced delivery, per-cue sync (post-review fix)
Viewer review of the revision-3 voiced mp4s reported: a sluggish read, captions
drifting ahead of/behind the narration, and clips that appeared truncated or
started after a pause. Root causes: whole-section voice blocks (one clip per
act) with captions placed by word-proportion, and KOKORO_SPEED 0.62. Fix:
- gen-voice-cues.js regenerates the narration as one silence-trimmed clip
  per caption cue (161 clips, Kokoro bm_george @ 0.8); durations measured to
  vcdur.json and baked into keeper.js as CDUR.
- keeper.js now derives each caption start time from its clip measured
  position (caption-voice lock by construction); sections derive from the
  clips, and the title card anchors to the hook payoff line.
- Film re-timed to 704.59 s (11:45); check passes; both versions re-rendered;
  voice assembled by out/keeper_voice_build.sh and ducked into the SFX bed by
  out/keeper_mix_voice.sh; ffprobe + encoded-frame verification repeated.
