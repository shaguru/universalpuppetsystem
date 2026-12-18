"""Local speech worker. One isolated Python environment per engine."""
import json, sys, os, tempfile, subprocess
from pathlib import Path

# Reserve stdout for WAV bytes, including when native libraries log.
out = os.fdopen(os.dup(1), 'wb')
os.dup2(2, 1)
req = json.load(sys.stdin)
portable = os.environ.get("PUPPET_VOICE_ROOT")
engine, voice, text = req['engine'], req['voice'], req['text'].strip()
options = json.loads((Path(__file__).resolve().parents[1]/'studio/web/voices.json').read_text('utf8'))
speed, pitch = float(req['speed']), float(req['pitch'])
if voice not in options[engine] or not 1 <= len(text) <= 500 or not .65 <= speed <= 1.5 or not -8 <= pitch <= 8:
    raise ValueError("Invalid voice settings or dialogue length")

if portable:
    site = Path(portable) / engine
    if not site.is_dir():
        raise RuntimeError(f"Install the {engine} voice pack in this Studio folder.")
    sys.path.insert(0, str(site))
    sys.dont_write_bytecode = True
with tempfile.TemporaryDirectory(dir='.') as tmp:
    wav = str(Path(tmp).resolve()/'line.wav')
    if engine == 'Paradee':
        from paradee import Paradee, SAMPLE_RATE
        import soundfile as sf
        sf.write(wav, Paradee()(text, voice=voice), SAMPLE_RATE)
    elif engine == 'VieNeu':
        from vieneu import Vieneu
        v = Vieneu()
        v.save(v.infer(text=text, voice=v.get_preset_voice(voice)), wav)
    else:
        from velvet_tts import VelvetVoice
        v = VelvetVoice(bundle='small', device='cpu', load_mode='tts')
        v.gen(text,voice={'Mama Wok':'Mama.wav','Phat Wang':'Phat.wav'}.get(voice,voice),output_path=wav)
    target = str(Path(tmp)/'preview.wav')
    filters = f'rubberband=tempo={speed}:pitch={2**(pitch/12)},alimiter=limit=0.96:level=false'
    subprocess.run(['ffmpeg','-v','error','-i',wav,'-af',filters,'-ar','24000','-ac','1',target],check=True)
    out.write(Path(target).read_bytes())
out.close()
