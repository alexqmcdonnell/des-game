"""Rebuild the original FastPass flourish with Python 3 and FFmpeg."""
from math import exp, pi, sin, tau
from pathlib import Path
from random import Random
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
    # A rising trail opens into a low pop and a fan of pitched sparks.
    # Use a private seed to keep every render identical.
    rng = Random(3)
    for i in range(int(.325 * RATE)):
        t = i / RATE
        whistle = sin(tau * (390*t + 870*t*t + 2650*t**3))
        samples[i] += (.21*whistle + .06*rng.uniform(-1,1)) * sin(pi*t/.325)**2
    haze = 0
    for j in range(int(.43 * RATE)):
        t = j / RATE
        haze = .87*haze + .13*rng.uniform(-1,1)
        boom = sin(tau*(84*t + 5*(1-exp(-28*t))))
        samples[j+int(.317 * RATE)] += (.53*boom + 2.1*haze)*exp(-17*t)
    for k in range(32):
        start = round(RATE*rng.uniform(.34,.87))
        hz = rng.choice([1319,1568,1976,2349,2637,3136,3951])*rng.uniform(.994,1.006)
        for j in range(int(.235 * RATE)):
            t = j / RATE
            samples[start+j] += (.064*sin(tau*hz*t)*exp(-20*t)
                                 + .098*rng.uniform(-1,1)*exp(-180*t))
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
                    '-af', 'volume=-9.5dB', '-b:a', '80k',
                    str(Path(__file__).with_name('3.mp3'))], input=render(), check=True)
