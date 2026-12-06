#!/bin/sh
# rejoin the 2.5D master from its two lossless parts (v2, 684.64 s total)
cat keeper_2_5d_part0.mp4 keeper_2_5d_part1.mp4 > keeper_2_5d_joined.mp4
ffmpeg -y -v error -i keeper_2_5d_joined.mp4 -c copy keeper_2_5d.mp4
rm keeper_2_5d_joined.mp4
