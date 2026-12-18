"""Rebuild Lawn Care's pull-start mower with NumPy, SciPy and FFmpeg."""
from pathlib import Path
import subprocess

import numpy as np
from scipy.signal import butter, fftconvolve, sosfilt

RATE = 44100
t = np.arange(round(1.76 * RATE)) / RATE


def ease(start, end):
    return .5 - .5 * np.cos(np.pi * np.clip((t - start) / (end - start), 0, 1))


def render():
    rng = np.random.default_rng(19)
    out = np.zeros_like(t)

    def noise(lo, hi):
        filt = butter(2, [lo, hi], fs=RATE, btype='bandpass', output='sos')
        x = sosfilt(filt, rng.normal(size=len(t)))
        return x / x.std()

    def strike(at, strength, duration, metal):
        # Mechanical knocks with a short, bright attack and a hollow tail.
        start = round(at * RATE)
        if start >= len(t):
            return
        s = t[:min(round(.14 * RATE), len(t) - start)]
        hit = metal[start:start + len(s)] * np.exp(-s / .003)
        for hz, level in [(238, .9), (535, .7), (1430, .32), (2970, .2)]:
            hit += level * np.sin(2 * np.pi * hz * s) * np.exp(-s / duration)
        out[start:start + len(s)] += strength * hit

    # Ratchet engages, rope rasps across the guide, handle recoils.
    metal = noise(680, 8300)
    strike(.004, .45, .02, metal)
    strike(.024, .23, .012, metal)
    pull = ease(.018, .14) * (1 - ease(.21, .34))
    teeth = np.cumsum(43 + 131 * pull) / RATE
    out += pull * (.14 * noise(950, 4600) + .20 * noise(440, 950))
    for index in np.flatnonzero(np.diff(np.floor(teeth[:round(.32 * RATE)]))):
        strike(t[index], rng.uniform(.08, .21), .004, metal)
    strike(.37, .4, .017, metal)
    strike(.393, .19, .012, metal)

    # A single-cylinder four-stroke fires once per two revolutions.
    # The first uneven pops catch early enough for the short scoring cue.
    rpm = np.interp(t, [0, .06, .23, .32, .42, .48, .63, .78, .96, 1.14, 1.76],
                    [0, 410, 840, 920, 1450, 1350, 2770, 3540, 3050, 3220, 3090])
    rpm *= 1 + np.interp(t, t[::680], rng.normal(0, .018, len(t[::680])))
    crank = np.cumsum(rpm) / (60 * RATE)
    ignition = np.flatnonzero(np.diff(np.floor((crank - crank[round(.263 * RATE)]) / 2)))
    exhaust = noise(155, 890) + .35 * noise(990, 4600)
    for index in ignition:
        if t[index] < .2:
            strike(t[index], .37, .024, metal)
            continue
        s = t[:min(round(.105 * RATE), len(t) - index)]
        # Each exhaust pulse excites the muffler and the metal deck.
        hz = rng.normal(1, .045)
        pulse = exhaust[index:index + len(s)] * np.exp(-s / .009) * .53
        for freq, gain, decay in [(103, 1.1, .022), (175, .77, .019),
                                  (346, .51, .012), (632, .28, .008)]:
            pulse += gain * np.exp(-s / decay) * np.sin(2 * np.pi * hz * freq * s)
        out[index:index + len(s)] += rng.uniform(.8, 1.2) * pulse
        strike(t[index] + .012, .15, .008, metal)

    # Blade wash and the engine's rising mechanical buzz under the exhaust.
    phase = 2 * np.pi * crank
    wash = noise(88, 390) * .27 + noise(420, 3200) * .16
    out += rpm / 3300 * (wash * (.93 + .28 * np.sin(2 * phase))
                         + .27 * np.sin(phase) + .36 * np.sin(2 * phase)
                         + .19 * np.sin(4 * phase) + .08 * np.sin(7 * phase))
    reflection = rng.normal(size=len(t)) * np.exp(-20 * t) * ease(.005, .018)
    out += .22 * fftconvolve(out, reflection / np.linalg.norm(reflection))[:len(t)]
    out = np.tanh(.66 * out) * (1 - ease(1.23, 1.76))
    return out.astype('<f4').tobytes()


if __name__ == '__main__':
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'f32le',
                    '-ar', str(RATE), '-ac', '1', '-i', '-',
                    '-af', 'volume=-8dB', '-b:a', '96k',
                    str(Path(__file__).with_name('19.mp3'))], input=render(), check=True)
