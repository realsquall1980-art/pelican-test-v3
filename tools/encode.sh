#!/usr/bin/env bash
# G4b：把 out/final_frames/f_00000.jpg..f_08219.jpg（60fps, 1920×1080）与 audio/out/film_mix.wav 合成成片。
# JPEG 为 full-range，显式转 tv-range 的 yuv420p，避免播放器把黑位抬灰。
set -euo pipefail
cd "$(dirname "$0")/.."
FR=out/final_frames
WAV=audio/out/film_mix.wav
OUT=out/pelican-test-v3.mp4
N=$(ls "$FR"/f_*.jpg | wc -l | tr -d ' ')
echo "frames=$N (期望 8220)"
[ "$N" = "8220" ] || { echo "帧数不对：$N ≠ 8220"; exit 1; }
ffmpeg -y -hide_banner -loglevel warning \
  -framerate 60 -start_number 0 -i "$FR/f_%05d.jpg" \
  -i "$WAV" \
  -vf "scale=in_range=full:out_range=tv:flags=bicubic,format=yuv420p" -color_range tv \
  -c:v libx264 -preset slow -crf 17 -profile:v high -level 4.2 -pix_fmt yuv420p \
  -c:a aac -b:a 192k -ar 48000 -ac 2 \
  -movflags +faststart -shortest "$OUT"
ffprobe -v error -show_entries format=duration,size,bit_rate -show_entries stream=codec_name,width,height,r_frame_rate,pix_fmt -of default=nw=1 "$OUT"
echo "OK → $OUT"
