#!/usr/bin/env python3
"""Record the Ringa voice: every sound pair of the language, spoken once, for site/src/lib/speech.js.

Usage:
  pip install numpy onnx onnxruntime            (and ffmpeg on the PATH)
  python3 tools/build_voice.py --models DIR     DIR holds, or is filled with, the Kokoro files

You only need this when the SOUNDS change (data/phonology.json) or to try another voice.
New words need nothing: the browser joins the recordings into any word. The results,
site/src/lib/voice/ringa.mp3 and ringa.json, are kept in git because the model is 350 MB.

How it works
  Kokoro-82M (an open neural voice, Apache 2.0) speaks short carrier clips from IPA, so the
  sounds are exactly those of ringa/01-phonology.md, not those of English or Japanese. Each clip
  is cut from the middle of one vowel to the middle of the next: ta[aki]ta -> "a-k-i". Joins
  then always fall inside a steady vowel (or a steady nasal), never on a consonant.
    #-c-v  start of a phrase      v-c-v  inside it (c may be empty: two vowels)
    v-#    end on a vowel         v-c-#  end on a bare consonant (section 4a)
    v-N    before a final n, which is n, m or ng by the next sound (N, M, G)
    N-c-v  after it               N-#    end on it
  All clips are spoken at one flat pitch and stored as pitch periods of exactly P samples, so the
  player can join them in step and bend the melody by moving the periods closer or further apart.
"""
import argparse, json, multiprocessing as mp, os, pickle, subprocess, sys, urllib.request

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import ringa_data as rd  # noqa: E402

OUT = os.path.join(rd.ROOT, 'site', 'src', 'lib', 'voice')
RELEASE = 'https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/'
CONFIG = 'https://raw.githubusercontent.com/thewh1teagle/kokoro-onnx/main/src/kokoro_onnx/config.json'
VOICE = {'if_sara': .5, 'af_heart': .5}   # half Italian (pure vowels), half English (sh, j, h, w)

SR, FRAME = 24000, 600     # Kokoro's sample rate, and samples per duration frame (25 ms)
P = 110                    # samples per pitch period: 218 Hz
LEAD = 1200                # Kokoro's sounds come about 50 ms before its own duration map says
HALF = round(.092 * SR / P)      # periods of vowel kept on each side of a cut
KBPS = 48

PHON = rd.load('phonology.json')
VOWELS = [v['letter'] for v in PHON['vowels']]
CONS = {c['letter']: c for c in PHON['consonants']}
NASAL = {'N': 'n', 'M': 'm', 'G': 'ŋ'}
NASAL_BEFORE = {**{c: 'M' for c in ('p', 'b', 'f', 'v', 'm')}, **{c: 'G' for c in ('k', 'g')}}
# frames of 25 ms for each consonant, read off Kokoro's own timing for "taCita"
FRAMES = {'plosive': 3, 'fricative': 4, 'nasal': 3, 'approximant': 3, 'affricate': 5}


def ipa(c):
    """The IPA Kokoro is given. ts and dz are spelled as two symbols: its single ones lose the stop."""
    return CONS[c]['ipa'].replace('g', 'ɡ') if c else ''


def symbols(c):
    """(symbols, frames each) for one consonant."""
    s = ipa(c)
    n = 2 if c == 'r' else 3 if c == 'h' else FRAMES[CONS[c]['manner']]
    return [(x, n / len(s)) for x in s]


def carriers():
    """key -> (list of (symbol, frames), index of the first and last symbol of the middle part)"""
    out = {}
    V = 6                                            # frames for a vowel that will be cut
    end = [('t', 3), ('a', 5), ('.', 18)]
    stop = [('.', 4), (' ', 10)]                     # with a longer full stop, a final vowel glides off to an i
    ta = [('t', 3), ('a', 5), ('t', 3)]

    def clip(key, before, mid, after):
        out[key] = (before + mid + after, len(before), len(before) + len(mid))
    for b in VOWELS:
        for c in CONS:
            if c != 'dz':                            # Kokoro says "edza" for dza: see cut()
                clip(f'#-{c}-{b}', [], symbols(c), [(b, V)] + end)
            for a in VOWELS:
                clip(f'{a}-{c}-{b}', [('t', 3), (a, V)], symbols(c), [(b, V)] + end)
            n = NASAL_BEFORE.get(c, 'N')
            clip(f'{n}-{c}-{b}', [('t', 3), ('a', 4), (NASAL[n], 6)], symbols(c), [(b, V)] + end)
        clip(f'#--{b}', [], [('ˈ', 1)], [(b, V)] + end)
        clip(f'N--{b}', [('t', 3), ('a', 4), ('n', 6)], [('ˈ', 1)], [(b, V)] + end)
        for a in VOWELS:
            clip(f'{a}--{b}', [('t', 3), (a, V)], [('ˈ', 1)], [(b, V)] + end)
        clip(f'{b}-#', ta + [(b, V)], stop, [])
        for n, s in NASAL.items():
            clip(f'{b}-{n}', [('t', 3), (b, V)], [], [(s, 6), ({'N': 't', 'M': 'p', 'G': 'k'}[n], 3), ('a', 5), ('.', 18)])
        for c in CONS:
            if c != 'n':
                clip(f'{b}-{c}-#', ta + [(b, V)], symbols(c) + stop, [])
    clip('N-#', ta + [('a', 4), ('n', 6)], stop, [])
    return out


# ---------------------------------------------------------------- the neural voice

def fetch(folder):
    os.makedirs(folder, exist_ok=True)
    for url in (RELEASE + 'kokoro-v1.0.onnx', RELEASE + 'voices-v1.0.bin', CONFIG):
        path = os.path.join(folder, url.rsplit('/', 1)[1])
        if not os.path.exists(path):
            print('downloading', url, flush=True)
            urllib.request.urlretrieve(url, path + '.part')
            os.replace(path + '.part', path)


def open_controls(folder):
    """Kokoro picks its own durations and pitch. Turn both into inputs of the model."""
    path = os.path.join(folder, 'kokoro-controlled.onnx')
    if os.path.exists(path):
        return path
    import onnx
    from onnx import TensorProto, helper
    model = onnx.load(os.path.join(folder, 'kokoro-v1.0.onnx'))
    for tensor, name in (('/encoder/Round_output_0', 'durations'), ('/encoder/Squeeze_output_0', 'pitch')):
        for node in model.graph.node:
            for i, x in enumerate(node.input):
                if x == tensor:
                    node.input[i] = name
        model.graph.input.append(helper.make_tensor_value_info(name, TensorProto.FLOAT, None))
    # speed only feeds the durations we replaced
    keep = [i for i in model.graph.input if i.name != 'speed']
    speed = helper.make_tensor('speed', TensorProto.FLOAT, [1], [1.0])
    del model.graph.input[:]
    model.graph.input.extend(keep)
    model.graph.initializer.append(speed)
    onnx.save(model, path)
    return path


def _init(folder):
    global SESSION, VOCAB, STYLES
    import onnxruntime as ort
    o = ort.SessionOptions()
    o.intra_op_num_threads, o.log_severity_level = 1, 3
    SESSION = ort.InferenceSession(open_controls(folder), o, providers=['CPUExecutionProvider'])
    VOCAB = json.load(open(os.path.join(folder, 'config.json'), encoding='utf-8'))['vocab']
    voices = np.load(os.path.join(folder, 'voices-v1.0.bin'))
    STYLES = sum(w * voices[name] for name, w in VOICE.items())


def speak(syms):
    """[(symbol, frames)] -> samples, and the start of each symbol in samples"""
    frames = [14] + [f for _, f in syms] + [1]
    ends = np.round(np.cumsum(frames)).astype(int)   # whole frames, without losing thirds and halves
    dur = np.maximum(1, np.diff(np.concatenate([[0], ends])))
    ids = [0] + [VOCAB[s] for s, _ in syms] + [0]
    audio = SESSION.run(None, {
        'tokens': np.array([ids]),
        'style': STYLES[len(syms)].reshape(1, 256).astype(np.float32),
        'durations': dur[None].astype(np.float32),
        'pitch': np.full((1, int(dur.sum()) * 2), SR / P, np.float32)})[0].squeeze()
    starts = np.cumsum(dur) * FRAME - LEAD
    return audio.astype(np.float64), starts          # starts[i] = start of symbol i; last = end


# ---------------------------------------------------------------- pitch periods

def period_at(x, m, lo=100, hi=118):
    """(length, similarity) of the pitch period around sample m"""
    a = x[m - P:m + P]
    best = (P, -1.0)
    for lag in range(lo, hi + 1):
        b = x[m - P + lag:m + P + lag]
        if len(b) < 2 * P:
            break
        r = a @ b / (np.sqrt((a @ a) * (b @ b)) + 1e-9)
        if r > best[1]:
            best = (lag, r)
    return best


def mean_period(x, m):
    """The average shape of five periods around m, as P points starting at m"""
    lag, _ = period_at(x, m)
    grid = np.arange(P) * lag / P
    return np.mean([np.interp(m + k * lag + grid, np.arange(len(x)), x) for k in range(-2, 3)], axis=0)


def align(shapes):
    """Phase of each shape against their common template; phase 0 = the loudest part of the period."""
    S = np.array([s - s.mean() for s in shapes])
    S /= np.linalg.norm(S, axis=1, keepdims=True)
    F = np.fft.rfft(S, axis=1)
    ref, shift = S[0], None
    for _ in range(8):
        corr = np.fft.irfft(F * np.conj(np.fft.rfft(ref)), P, axis=1)
        shift = corr.argmax(1)
        ref = np.mean([np.roll(s, -k) for s, k in zip(S, shift)], axis=0)
        ref /= np.linalg.norm(ref)
    k = np.exp(2j * np.pi * np.arange(P) / P)
    peak = int(round(np.angle(np.sum(ref ** 2 * k)) / (2 * np.pi) * P)) % P
    return (shift + peak) % P, corr.max(1)


def track(x, start, stop):
    """Pitch marks from start towards stop (either direction)"""
    step = 1 if stop > start else -1
    marks, m = [start], start
    while (stop - m) * step > P // 2 and P * 3 < m < len(x) - 3 * P:
        if step > 0:
            lag, r = period_at(x, m)
        else:
            lag, r = max(((l, period_similarity(x, m - l, l)) for l in range(100, 119)), key=lambda t: t[1])
        m += step * (lag if r > .6 else P)
        marks.append(m)
    return marks


def period_similarity(x, m, lag):
    a, b = x[m - P:m + P], x[m - P + lag:m + P + lag]
    if len(a) < 2 * P or len(b) < 2 * P:
        return -1
    return a @ b / (np.sqrt((a @ a) * (b @ b)) + 1e-9)


HANN = .5 - .5 * np.cos(np.pi * np.arange(2 * P) / P)


def regular(x, marks, gain):
    """Re-space the periods at `marks` to exactly P samples. Mark j lands on sample (j + 1) * P."""
    out = np.zeros((len(marks) + 1) * P)
    for j, m in enumerate(marks):
        grain = np.zeros(2 * P)
        a, b = max(0, m - P), min(len(x), m + P)
        if b > a:
            grain[a - m + P:b - m + P] = x[a:b]
        out[j * P:(j + 2) * P] += grain * HANN * gain[j]
    return out


def level(x, m, r=3):
    return np.sqrt(np.mean(x[max(0, m - r * P):m + r * P] ** 2) + 1e-12)


# ---------------------------------------------------------------- cutting

def side(ch):
    """The class a cut belongs to, or None at a pause"""
    return None if ch == '#' else ch


def _speak_job(item):
    key, (syms, i, j) = item
    x, starts = speak(syms)
    return key, x, int(starts[i]), int(starts[j]), int(starts[-2] if len(starts) > 1 else len(x))


def cut(clips):
    """Clips -> {key: {pcm, n, c0, c1, hold}} in pitch periods"""
    ends = {}                                   # (key, 'L'|'R') -> (class, sample near the cut)
    for key, (x, c0, c1, _) in clips.items():
        parts = key.split('-')
        L, R = side(parts[0]), side(parts[-1])
        if L:
            ends[key, 'L'] = (L, c0 - (HALF * P if L in VOWELS else 5 * P * 2))
        if R:
            ends[key, 'R'] = (R, c1 + (HALF * P if R in VOWELS else 5 * P * 2))
    phase, fit = {}, {}
    for cls in sorted({c for c, _ in ends.values()}):
        ks = [k for k, (c, _) in ends.items() if c == cls]
        ph, score = align([mean_period(clips[k[0]][0], ends[k][1]) for k in ks])
        print(f'  {cls}: {len(ks)} cuts, similarity mean {score.mean():.3f}, worst {score.min():.3f} ({ks[score.argmin()][0]})')
        for k, p in zip(ks, ph):
            phase[k] = ends[k][1] + int(p)
    target = {cls: np.median([level(clips[k[0]][0], phase[k]) for k in ends if ends[k][0] == cls]) for cls in {c for c, _ in ends.values()}}

    units = {}
    for key, (x, c0, c1, _) in clips.items():
        parts = key.split('-')
        c = parts[1] if len(parts) == 3 else ''
        a, b = phase.get((key, 'L')), phase.get((key, 'R'))
        loud = np.abs(x).max()
        c0, c1 = edges(x, c, c0, c1, a if parts[0] in VOWELS else None, b)
        if a is not None and b is not None:
            marks = track(x, a, b)
            # the two cuts have their own phase: slide the marks in between to meet it
            slip = b - marks[-1]
            if slip > P // 2:
                marks.append(marks[-1] + P); slip -= P
            m = np.array(marks, float)
            lo, hi = (c0, c1) if c1 - c0 > 4 * P else ((c0 + c1) // 2 - 4 * P, (c0 + c1) // 2 + 4 * P)
            marks = np.round(m + slip * np.clip((m - lo) / (hi - lo), 0, 1)).astype(int).tolist()
        elif b is not None:                      # from a pause
            env = np.sqrt(np.convolve(x ** 2, np.ones(120) / 120, 'same'))
            on = int(np.argmax(env > loud * .012))
            marks = track(x, b, max(on - P, 2 * P))[::-1]
            c0 = on
        else:                                    # into a pause
            stop, fade = ending(x, c, c0, loud)
            marks = track(x, a, stop)
        ga = target[ends[key, 'L'][0]] / level(x, a) if a is not None else None
        gb = target[ends[key, 'R'][0]] / level(x, b) if b is not None else None
        ga, gb = ga or gb, gb or ga
        gain = np.interp(marks, [c0, max(c1, c0 + 1)], [ga, gb])
        if b is None:
            gain = gain * np.clip((stop - np.array(marks)) / fade, 0, 1)
        m = np.array(marks)
        i0, i1 = int(np.abs(m - c0).argmin()), int(np.abs(m - c1).argmin())
        if b is None:
            i1 = len(m) - 1
        elif a is None and not c:
            i0 = i1 = 0
        hold = quietest(x, m, i0, i1) if c else i0
        units[key] = {'pcm': regular(x, marks, gain), 'n': len(marks), 'c0': i0, 'c1': max(i0, i1), 'hold': hold}
    for b in VOWELS:                             # dz- at the start: from the closure of a-dz-
        u = units[f'a-dz-{b}']
        k = max(u['hold'] - 4, u['c0'])
        pcm = u['pcm'][k * P:].copy()
        pcm[:3 * P] *= np.linspace(0, 1, 3 * P)
        units[f'#-dz-{b}'] = {'pcm': pcm, 'n': u['n'] - k, 'c0': 0, 'c1': u['c1'] - k, 'hold': u['hold'] - k}
    return units


def edges(x, c, c0, c1, a, b):
    """Kokoro's duration map is only good to 50 ms or so. Move the consonant's start and end to where
    the vowel beside it really stops and starts, heard in the band that the consonant weakens."""
    mapped = c0, c1
    if not c or CONS[c]['manner'] == 'approximant':
        return mapped
    band = (900, 3500) if CONS[c]['manner'] == 'nasal' else (150, 1200)
    f = np.fft.rfftfreq(len(x), 1 / SR)
    y = np.fft.irfft(np.fft.rfft(x) * ((f > band[0]) & (f < band[1])), len(x))
    env = np.sqrt(np.convolve(y ** 2, np.ones(2 * P) / (2 * P), 'same'))
    if a is not None:
        low = np.nonzero(env[a:c1] < .35 * env[a])[0]
        if len(low) and abs(a + low[0] - c0) < .09 * SR:
            c0 = a + int(low[0])
    if b is not None:
        low = np.nonzero(env[c0:b] < .35 * env[b])[0]
        if len(low) and abs(c0 + low[-1] - c1) < .11 * SR:
            c1 = c0 + int(low[-1])
    return (c0, c1) if c1 - c0 > .04 * SR else mapped    # both edges in one place: the consonant was too weak to hear


def quietest(x, m, i0, i1):
    """Where a consonant can be held: its closure, else its middle"""
    if i1 - i0 < 3:
        return (i0 + i1) // 2
    e = np.array([level(x, k, 1) for k in m[i0:i1 + 1]])
    return i0 + int(e.argmin()) if e.min() < e.max() * .12 else (i0 + i1) // 2


def ending(x, c, c0, loud):
    """(last sample, fade length) of a clip that runs into a pause"""
    ms = SR // 1000
    env = np.sqrt(np.convolve(x ** 2, np.ones(240) / 240, 'same'))
    if not c:                                    # a vowel or final n fades by itself
        tail = np.nonzero(env > loud * .01)[0]
        return min(int(tail[-1]) + P, len(x) - 3 * P), 40 * ms
    k = CONS[c]
    if k['manner'] == 'plosive':                 # unreleased: only the closing is heard
        return c0 + (65 if k['voiced'] else 30) * ms, 25 * ms
    if k['manner'] == 'affricate':               # the closure and a clipped bit of friction
        q = c0 + int(env[c0:c0 + 90 * ms].argmin())
        r = q + int(np.argmax(env[q:q + 120 * ms] > loud * .03))
        return r + 60 * ms, 25 * ms
    return c0 + (110 if k['manner'] == 'nasal' else 95) * ms, 45 * ms


# ---------------------------------------------------------------- writing

def sync_pulse():
    t = np.arange(-60, 61)
    return np.exp(-(t / 14.0) ** 2) * np.cos(2 * np.pi * t / 12)


def write(units):
    """One MP3 with every unit back to back. MP3 decoders add their own delay, different in each
    browser, so the file opens with a click that the player looks for."""
    pulse = sync_pulse()
    head = np.zeros(60 * P)
    head[30 * P - 60:30 * P + 61] = pulse * .8
    chunks, index, at = [head], {}, len(head)
    peak = max(np.abs(u['pcm']).max() for u in units.values())
    for key in sorted(units):
        u = units[key]
        pcm = u['pcm'] * (.8 / peak)
        index[key] = [at // P, u['n'], u['c0'], u['c1'], u['hold']]
        chunks.append(pcm)
        at += len(pcm)
    chunks.append(np.zeros(20 * P))
    audio = np.concatenate(chunks)
    os.makedirs(OUT, exist_ok=True)
    mp3 = os.path.join(OUT, 'ringa.mp3')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-',
                    '-c:a', 'libmp3lame', '-b:a', f'{KBPS}k', '-map_metadata', '-1', '-fflags', '+bitexact', mp3],
                   input=audio.astype('<f4').tobytes(), check=True)
    with open(os.path.join(OUT, 'ringa.json'), 'w', encoding='utf-8') as f:
        json.dump({'about': 'Made by tools/build_voice.py with Kokoro-82M (Apache 2.0). [first period, periods, consonant start, consonant end, hold point], in pitch periods.',
                   'rate': SR, 'period': P, 'sync': 30 * P, 'units': index}, f, ensure_ascii=False, separators=(',', ':'))
        f.write('\n')
    print(f'{len(index)} units, {len(audio) / SR:.0f} s, {os.path.getsize(mp3) / 1e6:.2f} MB')


def main():
    ap = argparse.ArgumentParser(description=__doc__.split('\n')[0])
    ap.add_argument('--models', required=True, help='folder for the Kokoro files (350 MB, downloaded once)')
    ap.add_argument('--jobs', type=int, default=os.cpu_count())
    args = ap.parse_args()
    fetch(args.models)
    open_controls(args.models)
    # spoken clips are kept in DIR, so a change to the cutting does not speak everything again
    cache = os.path.join(args.models, 'clips.pickle')
    spoken = {}
    if os.path.exists(cache):
        with open(cache, 'rb') as f:
            spoken = pickle.load(f)
    recipe = {k: repr((VOICE, P, v)) for k, v in carriers().items()}
    todo = {k: v for k, v in carriers().items() if spoken.get(k, (None,))[0] != recipe[k]}
    print(f'speaking {len(todo)} of {len(recipe)} clips', flush=True)
    if todo:
        with mp.get_context('spawn').Pool(args.jobs, _init, (args.models,)) as pool:
            for k, *rest in pool.imap_unordered(_speak_job, todo.items(), 8):
                spoken[k] = (recipe[k], tuple(rest))
        with open(cache, 'wb') as f:
            pickle.dump(spoken, f)
    clips = {k: spoken[k][1] for k in recipe}
    print('cutting', flush=True)
    write(cut(dict(sorted(clips.items()))))


if __name__ == '__main__':
    main()
