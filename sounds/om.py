"""Rebuild Yoga's voiced Om with Python 3, NumPy, SciPy and FFmpeg."""
from pathlib import Path
import subprocess

import numpy as np
from scipy.signal import butter, fftconvolve, sosfilt

RATE = 44100
t = np.arange(round(1.63 * RATE)) / RATE


def ease(start, end):
    return .5 - .5 * np.cos(np.pi * np.clip((t - start) / (end - start), 0, 1))


def voice(pitch, rng):
    # Scoop gently into the note, then settle as the breath runs out.
    hz = pitch * (1 - .085 * (1 - ease(0, .105)) - .038 * ease(.15, .58)
                  - .075 * ease(.89, 1.38))
    hz += .55 * np.sin(29 * t) + .36 * np.sin(15 * t)
    hz += np.interp(t, t[::320], rng.normal(0, .48, len(t[::320])))
    phase = 2 * np.pi * np.cumsum(hz) / RATE
    # Round the vowel, then close the lips early enough to hear the hum
    # even during the short excerpt played in the score count.
    rounded, closed = ease(.06, .33), ease(.265, .422)
    formants = [(530 - 142 * rounded - 122 * closed, 90),
                (920 - 165 * rounded + 315 * closed, 114),
                (2520 - 350 * closed, 180), (3280, 260)]
    out = np.zeros_like(t)
    for n in range(1, 33):
        f = n * hz
        # A falling glottal spectrum filtered by vocal tract resonances.
        response = 1 / n
        for center, width in formants:
            response = response / (1 - (f / center)**2 + 1j * f * width / center**2)
        out += np.imag(response * np.exp(1j * n * phase))
    # Soft airflow across the vowel disappears as the lips meet.
    breath = sosfilt(butter(2, [450, 3200], fs=RATE, btype='bandpass', output='sos'),
                     rng.normal(size=len(t)))
    out += breath * (.05 + .21 * (1 - ease(0, .13))) * (1 - closed)
    out *= 1 - .17 * closed
    out *= 1 + np.interp(t, t[::360], rng.normal(0, .021, len(t[::360])))
    return out * ease(0, .093) * (1 - ease(.88, 1.4))


def render():
    rng = np.random.default_rng(18)
    chant = voice(137, rng)
    # A quiet unison double gives the sustained hum a little movement.
    chant += .22 * np.roll(voice(134, rng), round(.031 * RATE))
    # Quiet early reflections and diffuse room decay.
    room = rng.normal(size=len(t)) * np.exp(-10 * t) * ease(.012, .055)
    room *= .31 / np.linalg.norm(room)
    for delay, gain in [(.026, .09), (.043, .07), (.075, .045)]:
        room[round(delay * RATE)] += gain
    wet = chant + fftconvolve(chant, room)[:len(t)]
    wet *= 1 - ease(1.42, 1.63)
    return (wet / np.max(np.abs(wet))).astype('<f4').tobytes()


if __name__ == '__main__':
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'f32le',
                    '-ar', str(RATE), '-ac', '1', '-i', '-',
                    '-af', 'volume=-5dB', '-b:a', '80k',
                    str(Path(__file__).with_name('18.mp3'))], input=render(), check=True)
