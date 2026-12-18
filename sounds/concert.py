"""Trim the CC0 crowd recording credited in CREDITS.md using FFmpeg.

Pass the high quality preview as the sole argument, or pipe its bytes to stdin.
Source: https://cdn.freesound.org/previews/678/678541_14787385-hq.mp3
"""
from pathlib import Path
import subprocess
import sys

source = sys.argv[1] if len(sys.argv) > 1 else 'pipe:0'
# Keep the first natural swell, with a soft tail after the count cue.
subprocess.run([
    'ffmpeg', '-loglevel', 'error', '-y', '-i', source, '-map_metadata', '-1',
    '-af', 'atrim=start=0.18:duration=1.16,asetpts=PTS-STARTPTS,highpass=f=130,'
           'volume=-4dB,afade=t=in:d=0.035,afade=t=out:st=0.61:d=0.55:curve=hsin',
    '-ac', '1', '-ar', '24000', '-b:a', '48k', str(Path(__file__).with_name('17.mp3'))
], input=sys.stdin.buffer.read() if source == 'pipe:0' else None, check=True)
