# SPDX-License-Identifier: GPL-3.0-or-later
"""First-pass lip sync from the sound alone.

There is no speech recognition here: the sound is cut into 10 ms slices and
each slice is described by how loud it is, how hissy it is, and where its two
lowest vocal resonances (formants) sit. That is enough to tell

    silence            -> Rest
    a short gap        -> MBP   (lips closed: the stop in b, p, m)
    loud hiss          -> CDGK  (s, sh, z, t, k: teeth together)
    soft hiss          -> FV
    a voiced sound     -> AI, E, O or U from its formants
    a weak voiced tail -> CDGK

L and W / Q cannot be heard this way and are left for the animator.
"""
import numpy as np

REST, AI, E, O, U, NEUTRAL, CONS, SIB, FRIC, CLOSE = range(10)
CLASS_NAMES = ["Rest", "AI", "E", "O", "U", "neutral", "CDGK", "CDGK", "FV", "MBP"]
VOWELS = (AI, E, O, U, NEUTRAL)

# class -> (chart shape, value at full strength, priority when poses collide)
POSE = {
    REST: (None, 0.0, 0),
    AI: ("AI", 1.0, 3),
    E: ("E", 0.95, 3),
    O: ("O", 0.95, 3),
    U: ("U", 0.95, 3),
    NEUTRAL: ("AI", 0.45, 2),
    CONS: ("CDGK", 0.65, 1),
    SIB: ("CDGK", 0.95, 4),
    FRIC: ("FV", 0.95, 4),
    CLOSE: ("MBP", 1.0, 5),
}

HOP = 0.010          # seconds between slices
WINDOW = 0.025       # length of a slice


def read_mono(path):
    import aud
    snd = aud.Sound(path)
    rate = snd.specs[0]
    data = np.asarray(snd.rechannel(1).data(), dtype=np.float32).reshape(-1)
    return data, float(rate)


def _decimate(x, rate, target=11025.0):
    """Low-pass and thin the signal to roughly `target` Hz."""
    k = int(round(rate / target))
    if k <= 1:
        return x, rate
    n = 16 * k + 1
    t = np.arange(n) - (n - 1) / 2
    taps = np.sinc(t / k * 0.9) * np.hamming(n)
    taps /= taps.sum()
    return np.convolve(x, taps.astype(np.float32), mode="same")[::k], rate / k


def _lpc(r, order):
    """Levinson-Durbin for many slices at once. r: (n, order + 1)."""
    n = r.shape[0]
    a = np.zeros((n, order + 1))
    a[:, 0] = 1.0
    err = r[:, 0] + 1e-9
    for i in range(1, order + 1):
        acc = r[:, i] + np.sum(a[:, 1:i] * r[:, i - 1:0:-1], axis=1)
        k = -acc / err
        prev = a[:, 1:i].copy()
        a[:, 1:i] = prev + k[:, None] * prev[:, ::-1]
        a[:, i] = k
        err = err * (1.0 - k * k) + 1e-12
    return a


def _formants(a, fs):
    """Two lowest resonances per slice from LPC coefficients."""
    n, p1 = a.shape
    p = p1 - 1
    comp = np.zeros((n, p, p))
    comp[:, 0, :] = -a[:, 1:]
    comp[:, np.arange(1, p), np.arange(0, p - 1)] = 1.0
    roots = np.linalg.eigvals(comp)
    freq = np.angle(roots) * fs / (2.0 * np.pi)
    bw = -(fs / np.pi) * np.log(np.abs(roots) + 1e-12)
    ok = (roots.imag > 0.01) & (freq > 180.0) & (freq < fs / 2.0 - 250.0) & (bw < 550.0)
    freq = np.where(ok, freq, np.inf)
    freq.sort(axis=1)
    return freq[:, 0], freq[:, 1]


def slice_features(x, rate):
    """Per 10 ms slice: level in dB, spectral centroid in Hz, F1, F2."""
    x, fs = _decimate(x, rate)
    win = int(WINDOW * fs)
    n = max(0, int((len(x) - win) / (HOP * fs)) + 1)
    db = np.zeros(n)
    cen = np.zeros(n)
    f1 = np.full(n, np.inf)
    f2 = np.full(n, np.inf)
    if n == 0:
        return db, cen, f1, f2
    order = int(2 + fs / 1000.0)
    window = np.hamming(win)
    freqs = np.fft.rfftfreq(win, 1.0 / fs)
    pre = np.append(x[0], x[1:] - 0.97 * x[:-1])
    offsets = np.arange(win)[None, :]
    for c0 in range(0, n, 8192):                      # chunks keep memory flat
        c1 = min(n, c0 + 8192)
        starts = (np.arange(c0, c1) * HOP * fs).astype(np.int64)[:, None]
        raw = x[starts + offsets].astype(np.float64)
        db[c0:c1] = 10.0 * np.log10(np.mean(raw * raw, axis=1) + 1e-12)
        power = np.abs(np.fft.rfft(raw * window, axis=1)) ** 2
        cen[c0:c1] = (power * freqs).sum(axis=1) / (power.sum(axis=1) + 1e-12)
        ppow = np.abs(np.fft.rfft(pre[starts + offsets] * window, axis=1)) ** 2
        r = np.fft.irfft(ppow, axis=1)[:, :order + 1]
        r[:, 0] *= 1.0001
        f1[c0:c1], f2[c0:c1] = _formants(_lpc(r, order), fs)
    return db, cen, f1, f2


def _mode_filter(labels, width, n_classes=10):
    if len(labels) < width:
        return labels
    kernel = np.ones(width)
    counts = np.stack([np.convolve(labels == c, kernel, mode="same") for c in range(n_classes)])
    counts[labels, np.arange(len(labels))] += 0.5       # ties keep the original
    return counts.argmax(axis=0)


def _runs(labels):
    """[(class, first index, last index + 1)]"""
    if len(labels) == 0:
        return []
    cuts = np.flatnonzero(np.diff(labels)) + 1
    starts = np.concatenate(([0], cuts))
    ends = np.concatenate((cuts, [len(labels)]))
    return [(int(labels[s]), int(s), int(e)) for s, e in zip(starts, ends)]


def classify(db, cen, f1, f2):
    """Label every slice. Returns (labels, speech level in dB)."""
    n = len(db)
    if n == 0:
        return np.zeros(0, dtype=np.int64), 0.0
    speech = float(np.percentile(db, 95))
    floor = float(np.percentile(db, 5))
    threshold = speech - 34.0
    if floor > threshold - 4.0:                 # noisy recording or wall-to-wall speech
        threshold = min(floor + 8.0, speech - 14.0)
    silent = (db < threshold) | (db < -62.0)      # -62 dBFS: nothing there at all

    labels = np.full(n, NEUTRAL, dtype=np.int64)
    has_f = np.isfinite(f1) & np.isfinite(f2)
    front = f2 > 1650.0
    open_ = f1 > 620.0
    labels[has_f & front & ~open_] = E
    labels[has_f & open_ & (f1 <= 1050.0)] = AI
    labels[has_f & ~front & ~open_ & (f1 > 430.0)] = O
    labels[has_f & ~front & ~open_ & (f1 <= 430.0)] = U
    # the middle of the vowel space: not clearly any of the four
    labels[has_f & (f1 > 430.0) & (f1 <= 620.0) & (f2 > 1250.0) & (f2 <= 1650.0)] = NEUTRAL

    # weak voiced sound well under the loudest thing nearby: a consonant or a tail
    half = 15
    padded = np.pad(db, half, mode="edge")
    local_peak = np.max(np.lib.stride_tricks.sliding_window_view(padded, 2 * half + 1), axis=1)
    labels[(db < local_peak - 13.0) | (db < speech - 22.0)] = CONS

    noisy = cen > 2300.0
    labels[noisy & (db >= speech - 24.0)] = SIB
    labels[noisy & (db < speech - 24.0)] = FRIC
    labels[silent] = REST

    labels = _mode_filter(labels, 5)

    # A short silence, or a short deep dip, inside speech is a closure: the
    # lips (or tongue) shut for a stop consonant.
    dip = (db < local_peak - 20.0) & (labels != REST) & (labels != SIB) & (labels != FRIC)
    labels[dip] = CLOSE
    runs = _runs(labels)
    for i, (c, s, e) in enumerate(runs):
        inside = 0 < i < len(runs) - 1
        short = 0.03 <= (e - s) * HOP <= 0.13
        if c == REST and inside and short:
            labels[s:e] = CLOSE
        elif c == CLOSE and not (inside and short and runs[i + 1][0] != REST):
            labels[s:e] = CONS          # too long, or trailing off into silence
    # A closure released with a sharp hiss is t / k / ch (teeth), not p / b / m (lips).
    for c, s, e in _runs(labels):
        if c == CLOSE and cen[e:e + 4].max(initial=0.0) > 2300.0:
            labels[s:e] = SIB
    # A neutral vowel gliding into U is the diphthong in "oh".
    runs = _runs(labels)
    for (c, s, e), (c2, _s2, _e2) in zip(runs, runs[1:]):
        if c == NEUTRAL and c2 == U:
            labels[s:e] = O
    return labels, speech


def poses_from_audio(samples, rate, fps, strength=1.0, hold=2, lead=1):
    """[(frame offset from the start of the sound, shape or None, value)],
    one per mouth pose, frames as integers."""
    db, cen, f1, f2 = slice_features(samples, rate)
    labels, speech = classify(db, cen, f1, f2)
    runs = _runs(labels)
    spf = 1.0 / fps
    half_win = WINDOW * 0.5
    cands = []                    # (priority, wanted frame, first, last, shape, value)

    def add(t, t_lo, t_hi, cls, value, bonus=0.0):
        shape, base, prio = POSE[cls]
        want, lo, hi = (int(round(v * fps)) - lead for v in (t, t_lo, t_hi))
        cands.append((prio + bonus, want, min(lo, want), max(hi, want), shape,
                      min(1.0, base * value * strength) if shape else 0.0))

    for cls, s, e in runs:
        t0, t1 = s * HOP + half_win, e * HOP + half_win
        dur = t1 - t0
        if cls == REST:
            relax = min(t1, t0 + 0.06)
            add(relax, t0, min(t1, t0 + 0.25), REST, 0.0, bonus=2.5 if dur > 0.25 else 0.0)
            if dur > 6 * spf:        # stay shut until just before the next sound
                add(t1 - spf, t0 + dur * 0.5, t1 - spf, REST, 0.0, bonus=0.5)
            continue
        if dur < (0.04 if cls in VOWELS else 0.03):
            continue
        loud = float(np.clip((db[s:e].max() - (speech - 20.0)) / 20.0, 0.0, 1.0))
        if cls in VOWELS:
            value = 0.45 + 0.55 * loud
            add(t0, t0, t0 + dur * 0.5, cls, value, bonus=min(dur, 0.3))
            if dur >= 5 * spf:
                add(t1 - 1.5 * spf, t0 + dur * 0.5, t1, cls, value * 0.85, bonus=-1.0)
        elif cls == CLOSE:
            add(t0 + dur * 0.35, t0, t1, CLOSE, 1.0)
        else:
            add(t0, t0, t1, cls, 0.8 + 0.2 * loud, bonus=min(dur, 0.3))

    # One pose per frame and at least `hold` frames apart. The more important
    # pose gets its frame; the other slides to the nearest free frame inside
    # its own sound, or is dropped.
    gap = max(1, hold)
    cands.sort(key=lambda c: -c[0])
    taken = {}
    for _prio, want, lo, hi, shape, value in cands:
        for step in range(0, (hi - lo) * 2 + 1):
            frame = want + (-1 if step % 2 else 1) * ((step + 1) // 2)
            if lo <= frame <= hi and not any(frame + d in taken for d in range(1 - gap, gap)):
                taken[frame] = (shape, value)
                break
    poses = [(f, taken[f][0], taken[f][1]) for f in sorted(taken)]
    # drop poses that repeat the one before (a held rest needs only its ends)
    out = []
    for i, p in enumerate(poses):
        if (0 < i < len(poses) - 1 and p[1] is None and poses[i - 1][1] is None
                and poses[i + 1][1] is None):
            continue
        out.append(p)
    return out
