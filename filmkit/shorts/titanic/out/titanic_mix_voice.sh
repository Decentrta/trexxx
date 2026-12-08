#!/bin/sh
# usage: ./titanic_mix_voice.sh titanic_2_5d.mp4 titanic_voiceover.wav out.mp4   (voice file timed to the cue sheet, starting at 0:00)
ffmpeg -y -i "$1" -i "$2" -filter_complex "[1:a]aformat=sample_rates=44100:channel_layouts=mono,asplit[v][vsc];[0:a][vsc]sidechaincompress=threshold=0.03:ratio=6:attack=15:release=350[ducked];[ducked][v]amix=inputs=2:normalize=0:weights='1 1.6'[a]" -map 0:v -map "[a]" -c:v copy -c:a aac -b:a 192k "$3"
