"""Render the previous version of Dining's two crunchy bites with NumPy, SciPy and FFmpeg."""
from pathlib import Path
import subprocess
import numpy as np
from scipy.signal import butter, sosfilt

rate = 44100
rng = np.random.default_rng(909)
mix = np.zeros(round(rate * .58))


def crunch(offset, pitch, level):
    t = np.arange(round(rate * .26)) / rate
    # Rounded jaw sound closing into a short, low pop.
    phase = 2*np.pi*pitch*(112*t + 6*(1-np.exp(-25*t)))
    body = (np.sin(phase) + .6*np.sin(2*phase) + .33*np.sin(3*phase))
    bite = body * .27 * np.exp(-19*t) * (1-np.exp(-300*t))
    # Flakes break at slightly different times, with fewer highs as the mouth closes.
    for k in range(42):
        start = .008 + .169*rng.random()**1.7
        age = np.maximum(0, t-start)
        hz = pitch*rng.uniform(750, 2950)*np.exp(-4*start)
        filt = butter(2, [hz*.53, hz*1.85], fs=rate, btype='bandpass', output='sos')
        flake = sosfilt(filt, rng.standard_normal(len(t)))
        bite += flake * (age > 0) * np.exp(-age*rng.uniform(60, 260)) * np.exp(-8*start)
    # A little gritty, game-like texture.
    bite = np.tanh(bite*1.9)
    bite = np.round(bite*96)/96
    begin = round(rate*offset)
    mix[begin:begin+len(t)] += .62*level*bite*np.minimum(1, (.26-t)*55)


crunch(.01, 1.09, .82)
crunch(.277, .90, .93)
subprocess.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar',str(rate),
                '-ac','1','-i','-','-b:a','128k',str(Path(__file__).with_name('alternate-chomp.mp3'))],
               input=mix.astype('<f4').tobytes(), check=True)
