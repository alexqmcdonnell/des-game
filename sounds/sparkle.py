"""Rebuild the original FastPass flourish with Python 3 and FFmpeg."""
from math import exp, pi, sin, tau
from pathlib import Path
import struct
import subprocess

RATE = 44100
# Every note speaks before the score counter starts fading at 460 ms.
# Onset, MIDI pitch, amplitude, decay time in seconds.
NOTES = [(0, 76, .86, .16), (.079, 79, .74, .14),
         (.152, 83, .66, .14), (.224, 86, .53, .15),
         (.343, 88, .68, .235), (.350, 72, .43, .24)]
# A soft wood tone, a slightly detuned celesta bar and two bright overtones.
PARTIALS = [(1, 1, 1), (1.004, .19, 1.2), (2.005, .17, .48), (3.96, .063, .32)]


def render():
    samples = [0.] * int(1.2 * RATE)
    for onset, pitch, level, decay in NOTES:
        omega = tau * 440 * 2 ** ((pitch - 69) / 12)
        start = round(onset * RATE)
        for j in range(len(samples) - start):
            t = j / RATE
            attack = sin(.5 * pi * min(1, t / .023)) ** 2
            tone = sum(gain * sin(omega * ratio * t) * exp(-t / (decay * length))
                       for ratio, gain, length in PARTIALS)
            samples[start + j] += level * attack * tone
    # Short, diffuse reflections and a cosine fade at the tail.
    dry = samples.copy()
    for delay, gain in [(.049, .085), (.091, .066), (.153, .034)]:
        offset = round(delay * RATE)
        for j in range(offset, len(samples)):
            samples[j] += gain * dry[j - offset]
    for j in range(1, round(.20 * RATE)):
        samples[-j] *= sin(.5 * pi * j / (.20 * RATE)) ** 2
    return struct.pack(f'<{len(samples)}f', *samples)


if __name__ == '__main__':
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'f32le',
                    '-ar', str(RATE), '-ac', '1', '-i', '-',
                    '-af', 'volume=-9.1dB', '-b:a', '112k',
                    str(Path(__file__).with_name('3.mp3'))], input=render(), check=True)
