#!/bin/sh
# Rejoin THE LIGHTHOUSE KEEPER (Point Reyes, 1888) 2.5D master from its
# GitHub <100 MB lossless parts. Parts are stream copies (-c copy) of
# out/keeper_2_5d.mp4, split at 480 s with the ffmpeg segment muxer.
# Run from filmkit/shorts/roman-lighthouse/out/
cat keeper_2_5d_part0.mp4 keeper_2_5d_part1.mp4 > keeper_2_5d.joined.mp4
# Lossless concat alternative (identical result for -c copy segments):
# ffmpeg -f concat -safe 0 -i <(printf "file '%s'\n" "$PWD"/keeper_2_5d_part{0,1}.mp4) -c copy keeper_2_5d.joined.mp4
