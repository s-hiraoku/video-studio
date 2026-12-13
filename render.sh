#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p outputs
normalize='scale=1280:720:force_original_aspect_ratio=decrease,pad=1280:720:(ow-iw)/2:(oh-ih)/2,setsar=1,fps=30'
encode=(-c:v libx264 -pix_fmt yuv420p -movflags +faststart)
if [[ "${1:-}" == --demo && $# == 1 ]]; then
  ffmpeg -hide_banner -loglevel error -n \
    -f lavfi -i 'color=c=0x101829:s=1280x720:r=30:d=5' \
    -f lavfi -i 'sine=frequency=110:sample_rate=48000:duration=5' \
    -vf "drawgrid=w=80:h=80:t=1:c=0x294264,drawbox=x=160:y=354:w=960:h=12:c=0x4ddcff:t=fill:enable='between(t,0.5,4.5)',drawtext=fontfile=/System/Library/Fonts/Helvetica.ttc:text='MOTION STUDY':fontsize=68:fontcolor=white:x=(w-tw)/2:y=230,fade=in:d=0.4,fade=out:st=4.5:d=0.5" \
    -af 'volume=0.2,afade=in:d=0.3,afade=out:st=4.3:d=0.7' \
    "${encode[@]}" -c:a aac outputs/motion-preview.mp4
elif [[ $# == 3 ]]; then
  # Replace the clip's original audio with the supplied track.
  ffmpeg -hide_banner -loglevel error -n -i "$1" -stream_loop -1 -i "$2" \
    -map 0:v:0 -map 1:a:0 -vf "$normalize" "${encode[@]}" -c:a aac -shortest "$3"
else
  printf '%s\n' 'Usage: bash render.sh --demo | bash render.sh CLIP AUDIO OUTPUT.mp4' >&2
  exit 2
fi
