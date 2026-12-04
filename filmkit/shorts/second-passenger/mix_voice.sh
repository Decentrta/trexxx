#!/bin/sh
# Lay your recorded voice (one file, timed to the cue sheet, starting at 0:00) on top of a finished picture and duck the sound bed under it.
# usage: ./mix_voice.sh out_vertical.mp4 my_voice.wav out_final.mp4
ffmpeg -y -i "$1" -i "$2" -filter_complex "[0:a]asplit[bed][bedsc];[1:a]aformat=sample_rates=44100:channel_layouts=stereo,asplit[v][vsc];[bed][vsc]sidechaincompress=threshold=0.03:ratio=6:attack=15:release=350[ducked];[ducked][v]amix=inputs=2:normalize=0:weights='1 1.6'[a]" -map 0:v -map "[a]" -c:v copy -c:a aac -b:a 192k "$3"
