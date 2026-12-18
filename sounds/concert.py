"""Original stadium guitar sting. Rebuild with NumPy, SciPy and FFmpeg."""
from pathlib import Path
import subprocess
import numpy as np
from scipy.signal import butter, sosfilt

rate = 32000
rng = np.random.default_rng(1701)
t = np.arange(int(rate * 1.07)) / rate

def band(samples, lo, hi):
    return sosfilt(butter(2, (lo, hi), 'bandpass', fs=rate, output='sos'), samples)

def noise():
    return rng.standard_normal(t.size)

# Pick across a doubled E5 chord, then bend the top string into the octave.
guitar = np.zeros_like(t)
for k, freq in enumerate([82.407, 123.47, 164.81, 246.94, 329.63, 659.26]):
    x = np.maximum(t - (.16 if k == 5 else .008*k), 0)
    phase = x - (.0028 if k == 5 else .0005)*(1-np.exp(-x*43))
    for detune in (.997, 1.003):
        wave = sum(np.sin(2*np.pi*freq*detune*n*phase) * np.exp(-n*x*1.6)/n for n in range(1, 8))
        guitar += wave * np.minimum(1,x*350) * (.44 if k==5 else .28)
amp = band(np.tanh(2.7*guitar), 105, 3950) * np.exp(-t*2.7)
# Swell of distant voices, a few rising whoops, applause and a cymbal hit.
crowd = band(noise(), 470, 1780)
for k in range(36):
    x = np.maximum(t-rng.uniform(.03,.32),0)
    f = rng.uniform(425,865)
    crowd += .084*np.sin(2*np.pi*f*(x-.025*(1-np.exp(-x*9))-.1*x*x)) * np.minimum(1,x*18)
for onset in rng.uniform(.15,.8,42):
    x = t-onset
    crowd += .34*band(noise(), 950, 3700)*np.exp(-np.abs(x)*205)
mix = amp + .43*crowd*np.minimum(1,t*4) + .22*band(noise(),4400,9500)*np.exp(-t*8)
for delay, gain in ((.065,.16),(.117,.12),(.181,.09)):
    n = int(delay*rate)
    mix[n:] += gain*mix[:-n]
mix *= np.minimum(1,t*800)*np.minimum(1,(1.07-t)/.61)**2
mix *= .077 / np.sqrt(np.mean(mix**2))
subprocess.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar',str(rate),'-ac','1',
                '-i','pipe:0','-b:a','56k',str(Path(__file__).with_name('17.mp3'))],
               input=mix.astype('<f4').tobytes(),check=True)
