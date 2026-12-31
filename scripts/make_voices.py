#!/usr/bin/env python3
"""Turn src/audio/lines.json into mp3 clips with eSpeak NG (needs libespeak-ng1 and ffmpeg)."""
import array, ctypes, json, math, pathlib, subprocess

ROOT = pathlib.Path(__file__).resolve().parent.parent
# speaker: (eSpeak voice, words per minute, pitch 0-99, pitch range 0-99)
SPEAKERS = {
    'manager': ('hi+m7', 150, 28, 75), 'you': ('hi+m3', 170, 62, 85), 'client': ('hi+m1', 160, 40, 90),
    'hr': ('hi+f4', 150, 70, 80), 'ceo': ('hi+m5', 135, 35, 95), 'colleague': ('hi+m2', 175, 55, 70),
    'delivery': ('hi+m4', 195, 52, 99),
}

lib = ctypes.CDLL('libespeak-ng.so.1')
rate = lib.espeak_Initialize(1, 0, None, 0)  # 1 = hand samples back to us
chunks = []
CALLBACK = ctypes.CFUNCTYPE(ctypes.c_int, ctypes.POINTER(ctypes.c_short), ctypes.c_int, ctypes.c_void_p)

@CALLBACK
def collect(wav, n, _events):
    if wav and n > 0:
        chunks.append(ctypes.string_at(wav, n * 2))
    return 0

lib.espeak_SetSynthCallback(collect)
out = ROOT / 'src/audio/clips'
for key, (who, text, _caption) in json.loads((ROOT / 'src/audio/lines.json').read_text()).items():
    voice, speed, pitch, spread = SPEAKERS[who]
    assert lib.espeak_SetVoiceByName(voice.encode()) == 0, voice
    for param, value in ((1, speed), (3, pitch), (4, spread)):
        lib.espeak_SetParameter(param, value, 0)
    chunks.clear()
    data = text.encode()
    lib.espeak_Synth(data, len(data) + 1, 0, 1, 0, 1, None, None)
    lib.espeak_Synchronize()
    # even loudness: compress a little, then scale every clip to the same peak
    samples = array.array('h', b''.join(chunks))
    peak = max(1, max(abs(x) for x in samples))
    samples = array.array('h', (int(29000 * math.copysign((abs(x) / peak) ** 0.7, x)) for x in samples))
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-f', 's16le', '-ar', str(rate), '-ac', '1', '-i', '-',
                    '-ar', '22050', '-b:a', '40k', str(out / f'{key}.mp3')],
                   input=samples.tobytes(), check=True)
    print(key, f'{len(b"".join(chunks)) / 2 / rate:.1f}s')
