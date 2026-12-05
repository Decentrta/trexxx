#!/bin/sh
# usage: ./keeper_mix_voice.sh keeper_2_5d.mp4 voiceover.wav out.mp4   (voice file timed to the cue sheet, starting at 0:00)
ffmpeg -y -i "$1" -i "$2" -filter_complex "[0:a]asplit[bed][bedsc];[1:a]aformat=sample_rates=44100:channel_layouts=mono,asplit[v][vsc];[bed][vsc]sidechaincompress=threshold=0.03:ratio=6:attack=15:release=350[ducked];[ducked][v]amix=inputs=2:normalize=0:weights='1 1.6'[a]" -map 0:v -map "[a]" -c:v copy -c:a aac -b:a 192k "$3"
