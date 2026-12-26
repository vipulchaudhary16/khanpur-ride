"""Cuts the recordings of the ride out of free sound collections -> site/snd/*.mp3.

You need this only to change a clip. The downloads are not in the project; README.md next to this file says where
each one comes from, who recorded it and under which licence.

    python3 sound/make.py FOLDER_WITH_THE_DOWNLOADS

Needs numpy, scipy and ffmpeg.
"""

import glob, os, subprocess, sys
import numpy as np
from scipy.signal import butter, istft, sosfiltfilt, stft

SRC = sys.argv[1]
ONLY = set(sys.argv[2:])
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', 'site', 'snd')
os.makedirs(OUT, exist_ok=True)
SR = 32000


def load(f, a=0.0, b=None):
    f = sorted(glob.glob(os.path.join(SRC, f)))[0]
    x = np.frombuffer(
        subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True).stdout, 'f4'
    ).astype(float)
    return x[int(a * SR) : None if b is None else int(b * SR)]


def band(x, lo=None, hi=None):
    if lo:
        x = sosfiltfilt(butter(3, lo, 'high', fs=SR, output='sos'), x)
    if hi:
        x = sosfiltfilt(butter(3, hi, 'low', fs=SR, output='sos'), x)
    return x


def clean(x, k=2.2, floor=0.06, q=0.2):
    """takes the steady hiss behind a call away"""
    f, t, Z = stft(x, SR, nperseg=1024, noverlap=768)
    M = np.abs(Z)
    N = np.quantile(M, q, axis=1, keepdims=True) * k + 1e-7
    g = np.clip((M - N) / (M + 1e-9) * 1.25, 0, 1)
    ker = np.ones(5) / 5
    g = np.apply_along_axis(lambda r: np.convolve(r, ker, 'same'), 1, g)
    g = np.apply_along_axis(lambda r: np.convolve(r, np.ones(3) / 3, 'same'), 0, g)
    y = istft(Z * (floor + (1 - floor) * g), SR, nperseg=1024, noverlap=768)[1]
    return y[: len(x)]


def fade(x, a=0.01, b=0.08):
    n, m = int(a * SR), int(b * SR)
    x = x.copy()
    x[:n] *= np.linspace(0, 1, n)
    x[-m:] *= np.linspace(1, 0, m) ** 1.5
    return x


def level(x, peak=0.89, rms=None):
    if rms:
        x = x * rms / np.sqrt((x**2).mean() + 1e-12)
        return np.tanh(x / 0.9) * 0.9
    return x * peak / np.abs(x).max()


def save(name, x, kbps=48, sr=SR):
    if ONLY and name not in ONLY:
        return
    f = os.path.join(OUT, name + '.mp3')
    subprocess.run(
        [
            'ffmpeg',
            '-v',
            'error',
            '-y',
            '-f',
            'f32le',
            '-ar',
            str(SR),
            '-ac',
            '1',
            '-i',
            '-',
            '-ar',
            str(sr),
            '-c:a',
            'libmp3lame',
            '-b:a',
            f'{kbps}k',
            '-map_metadata',
            '-1',
            f,
        ],
        input=x.astype('f4').tobytes(),
        check=True,
    )
    print('%-10s %5.1f s %4d KB  loud %.2f  peak %.2f' % (name, len(x) / SR, os.path.getsize(f) // 1024, np.sqrt((x**2).mean()), np.abs(x).max()))


def grid(cuts, cell=0.5):
    """short sounds, one in every half second, so that the page can pick one"""
    y = np.zeros(int(len(cuts) * cell * SR))
    for i, c in enumerate(cuts):
        c = fade(level(c)[: int((cell - 0.05) * SR)], 0.003, 0.05)
        a = int((i * cell + 0.04) * SR)
        y[a : a + len(c)] += c
    return y


def hits(x, n, gap=0.3, before=0.02, long=0.4):
    """the n loudest separate knocks in x"""
    e = np.convolve(np.abs(x), np.ones(400) / 400, 'same')
    P, e = [], e.copy()
    for _ in range(n):
        i = int(e.argmax())
        P.append(i)
        e[max(0, i - int(gap * SR)) : i + int(gap * SR)] = 0
    return [x[max(0, i - int(before * SR) - 200) : i + int(long * SR)] for i in sorted(P)]


def calls(x, L):
    """pieces of a long recording one after the other"""
    return level(np.concatenate([fade(x[int(a * SR) : int(b * SR)], 0.03, 0.1) for a, b in L]))


def murmur(sec=16, voices=26, seed=5):
    """a bazaar full of people talking Gujarati: many readers at once, near and far, no word to be made out"""
    r = np.random.default_rng(seed)
    F = sorted(glob.glob(os.path.join(SRC, 'speech', '*.wav')))
    r.shuffle(F)
    n = sec * SR
    y = np.zeros(n)
    room = r.normal(size=int(0.55 * SR)) * np.exp(-np.arange(int(0.55 * SR)) / (0.11 * SR))
    room /= np.sqrt((room**2).sum())
    for i, f in enumerate(F[:voices]):
        x = load(os.path.join('speech', os.path.basename(f)))
        x = level(band(x, 130, 5200), rms=0.1)
        x = np.interp(np.arange(0, len(x), r.uniform(0.94, 1.08)), np.arange(len(x)), x)
        far = i / voices
        # talk comes in pieces, not as one long reading
        k = np.repeat((r.random(len(x) // (SR // 2) + 1) < 0.7).astype(float), SR // 2)[: len(x)]
        x = x * np.convolve(k, np.hanning(4000) / np.hanning(4000).sum(), 'same')
        wet = np.convolve(x, room)[: len(x)]
        x = band(x * (1 - 0.75 * far) + wet * (0.5 + far), None, 5200 - 2600 * far) * (1.0 - 0.45 * far)
        a = r.integers(n)
        idx = (a + np.arange(min(len(x), n))) % n  # goes round, so the loop has no seam
        y[idx] += x[: len(idx)]
    return level(y, rms=0.14)


esc = lambda i, a=0.0, b=None: load(f'esc/{i}-*.wav', a, b)
if __name__ == '__main__':
    todo = lambda *n: not ONLY or ONLY & set(n)
    # animals
    save('dog1', fade(level(clean(band(esc('4-199261-A', 0, 1.75), 180)))))
    save('dog2', fade(level(clean(band(esc('2-122104-A', 0.1, 4.9), 200), 1.8, 0.15)), 0.05, 0.3))
    save('cow1', fade(level(clean(band(esc('3-163727-A', 0, 2.05), 70))), 0.03, 0.12), 40)
    save('cow2', fade(level(band(esc('5-194899-C', 0.62, 2.55), 70)), 0.03, 0.12), 40)
    save('cow3', fade(level(clean(band(esc('1-202111-A', 0.4, 2.1), 60))), 0.05, 0.2), 40)
    save('goat', fade(level(clean(band(esc('5-200329-A', 0, 3.3), 220))), 0.02, 0.15))
    save('crow', fade(level(clean(band(esc('4-188287-A', 0, 3.75), 400)))))
    # birds, recorded in India
    save('sparrow', grid(hits(clean(band(load('birds/House_Sparrow.ogg'), 1300)), 8, 0.4, 0.05, 0.34), 0.45))
    save('lapwing', calls(clean(band(load('birds/Redwattled_Lapwing.ogg'), 700)), [(0.32, 4.25), (11.3, 14.75)]))
    save('peacock', calls(clean(band(load('birds/Indian_Peafowl.ogg'), 520)), [(1.95, 3.55), (7.15, 8.95), (12.6, 16.3)]))
    # night, fire, water
    save('crickets', level(band(esc('5-210540-A'), 1800), rms=0.12), 56)
    save('fire', level(band(esc('3-145774-A'), 220), rms=0.09), 40)
    save('pour', fade(level(band(esc('4-168868-A'), 150)), 0.05, 0.4))
    save('lap', level(np.concatenate([fade(load(f'steps/env_sounds_water.{i}.ogg'), 0.03, 0.1) for i in (1, 2, 3, 4)]), rms=0.08), 40)
    # steps
    save('sand', grid([load(f'steps/default_sand_footstep.{i}.ogg') for i in (1, 2, 3)] + [load('steps/default_gravel_dig.1.ogg')]))
    save('hard', grid(hits(band(esc('3-94343-A'), 90), 6)))
    save('metal', grid([load(f'steps/default_metal_footstep.{i}.ogg') for i in (1, 2, 3)]))
    # engines, horns, train
    save('bike', level(band(esc('3-119455-A'), 45), rms=0.16), 48)
    save('truck', level(band(esc('3-128160-A'), 40), rms=0.16), 40)
    save('dug', level(band(esc('4-186936-A'), 40), rms=0.15), 40)
    save('horn1', fade(level(clean(band(esc('4-178402-A', 0.05, 1.95), 200)))))
    save('horn2', fade(level(band(esc('2-54086-A', 1.0, 2.55), 200))))
    save('train', level(band(esc('3-136451-A'), 35), rms=0.17), 56)
    if todo('murmur'):
        save('murmur', murmur(), 48, 24000)
