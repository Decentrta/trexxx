# The First Friend — 10-Minute Stickman Story (150-Image Cut)

Full assembly of the 4-chapter stickman story: **The Threat → The Alliance → The Transformation → The Legacy**.

- `dog_story_video.mp4` — final cut: 1920×1080, 24 fps, **exactly 10:00.00** (150 images × 4 s), with a soft ambient placeholder audio track.
- `images/001.jpg … 150.jpg` — every frame, all generated from one style anchor (`anchor.jpg`): flat 2D, thick black outlines, flat colors, same stickman character throughout.
- `scenes.json` — the 150 scene prompts used.
- Chapter markers: Ch 1 = images 1–35, Ch 2 = 36–80, Ch 3 = 81–120, Ch 4 = 121–150.

## Replacing the ambient track with your voiceover

No TTS service was available during assembly, so the video ships with a generated ambient placeholder. Once you have `voice.mp3` (e.g. from ElevenLabs), swap it in:

```bash
ffmpeg -i dog_story_video.mp4 -i voice.mp3 -map 0:v -map 1:a -c:v copy -c:a aac -shortest dog_story_final.mp4
```

If your voiceover isn't exactly 600 s, regenerate the visuals to match: each image duration = `voice_duration / 150`. Edit `concat.txt` durations, then re-run the encode:

```bash
ffmpeg -y -f concat -safe 0 -i concat.txt -i voice.mp3 \
  -vf "scale=1920:1440:force_original_aspect_ratio=increase,crop=1920:1080,fps=24,format=yuv420p" \
  -c:v libx264 -preset veryfast -crf 24 -c:a aac -b:a 128k -movflags +faststart -shortest dog_story_final.mp4
```
