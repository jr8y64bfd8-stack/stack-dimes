# run from room-for-trouble/. look at a rendered wav: loudness, balance on a phone speaker, how sudden anything is, and a picture of it over time
import sys, numpy as np, wave
from scipy.signal import stft, butter, sosfilt
from PIL import Image, ImageDraw
n = sys.argv[1]; w = wave.open(f'shots/{n}.wav'); sr = w.getframerate(); a = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).reshape(-1, 2).astype(np.float32) / 32768
m = a.mean(1); hp = butter(4, 260, 'high', fs=sr, output='sos'); ph = sosfilt(hp, m)
db = lambda x: 10 * np.log10(np.mean(x ** 2) + 1e-12)
sec = len(m) // sr; full = np.array([db(m[i * sr:(i + 1) * sr]) for i in range(sec)]); phone = np.array([db(ph[i * sr:(i + 1) * sr]) for i in range(sec)])
print('peak %.2f' % np.abs(a).max(), '| loudness whole %.1f dB' % db(m[10 * sr:]), ' phone speaker %.1f dB' % db(ph[10 * sr:]), '| after the fade in: full %.1f to %.1f' % (full[10:].min(), full[10:].max()), ' phone %.1f to %.1f' % (phone[10:].min(), phone[10:].max()))
# sudden things: how much louder any 50 ms gets than the 200 ms before, in dB, on the phone band
hop = sr // 20; e = np.array([db(ph[i:i + hop]) for i in range(12 * sr, len(ph) - hop, hop)]); s = np.array([e[i] - e[i - 4:i].mean() for i in range(4, len(e))]); print('biggest jump in 50 ms: %.1f dB' % s.max(), ' 99th percentile %.1f' % np.percentile(s, 99))
l, r = a[10 * sr:, 0], a[10 * sr:, 1]; print('left/right likeness %.2f' % np.corrcoef(l, r)[0, 1], ' dc %.4f' % m.mean())
f, t, Z = stft(m, sr, nperseg=8192, noverlap=4096); P = np.abs(Z) ** 2; bands = [(20, 60), (60, 120), (120, 250), (250, 500), (500, 1000), (1000, 2000), (2000, 4000), (4000, 9000)]; tot = P.sum()
print('bands', ' '.join('%d-%d: %.1f dB' % (lo, hi, 10 * np.log10(P[(f >= lo) & (f < hi)].sum() / tot + 1e-12)) for lo, hi in bands))
# beat check: does loudness repeat at any steady gap between 0.3 and 2.5 seconds?
x = e - e.mean(); ac = np.correlate(x, x, 'full')[len(x) - 1:]; ac /= ac[0]; k = np.arange(6, 50); hi = np.convolve(x, np.ones(9) / 9, 'same'); y = x - hi; bc = np.correlate(y, y, 'full')[len(y) - 1:]; bc /= bc[0]; print('strongest steady pulse: %.2f of 1 at %.2f s' % (bc[k].max(), k[bc[k].argmax()] / 20))
# picture: 30 Hz to 6 kHz, log scale
H, W = 420, min(1800, P.shape[1]); fr = np.geomspace(30, 6000, H)[::-1]; idx = np.clip(np.searchsorted(f, fr), 1, len(f) - 1); L = 10 * np.log10(P[idx][:, np.linspace(0, P.shape[1] - 1, W).astype(int)] + 1e-12); hi = np.percentile(L, 99.7); g = np.clip((L - (hi - 62)) / 62, 0, 1)
rgb = np.stack([np.clip(g * 1.6 - .5, 0, 1), np.clip(g * 1.5 - .25, 0, 1) * .85, np.clip(.12 + g * 1.1 - np.maximum(0, g - .7) * 1.6, 0, 1)], -1); im = Image.fromarray((rgb * 255).astype(np.uint8)); d = ImageDraw.Draw(im)
for h in (50, 100, 200, 440, 1000, 2000, 4000): y = int(np.argmin(np.abs(fr - h))); d.line([(0, y), (12, y)], fill='white'); d.text((15, y - 6), str(h), fill='white')
for s_ in range(0, sec, 15): X = int(s_ / sec * W); d.line([(X, H - 8), (X, H)], fill='white'); d.text((X + 2, H - 18), str(s_), fill='white')
im.save(f'shots/{n}.png')
