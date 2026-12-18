"""Exercise the bundled CLI outside the Studio folder. Requires Python and Pillow."""
from pathlib import Path
import json
import subprocess
import tempfile
from PIL import Image

root = Path(__file__).resolve().parents[2]
exe = root / "studio/target/release/puppet_studio_v2.exe"


def check(exe=exe):
    with tempfile.TemporaryDirectory() as temp:
        def invoke(*args, fail=False, data=None):
            proc = subprocess.run([exe, *args], cwd=temp, capture_output=True,
                                  encoding="utf8", input=data, timeout=60)
            assert (proc.returncode != 0) == fail, (args, proc.stdout, proc.stderr)
            if fail:
                assert json.loads(proc.stderr)["error"]
                return
            return json.loads(proc.stdout)

        # All ten moods must be playable without a sample library.
        audio=set()
        for mood in "happy sad mystery comedy chase dream hero village spooky tender".split():
            spec=json.dumps(dict(frames=48,mood=mood,form='theme',seed=117))
            song=invoke('music','--file','-','--out',mood+'.wav',data=spec)
            data=Path(temp,mood+'.wav').read_bytes()
            assert data[:4]==b'RIFF' and len(data)==192044 and song['channels']==2 and song['sampleRate']==24000
            assert any(data[44:]) and data not in audio
            audio.add(data)
        invoke('music','--file','-','--out','sad.wav',fail=True,data=spec)
        for invalid in [{'bpm':0},{'frames':7201},{'source':5},{'timbre':'bogus'}]:
            invoke('music','--file','-','--out','invalid.wav',fail=True,data=json.dumps(invalid))
        catalog = invoke("list")
        builtins = [c for c in catalog['characters'] if not c['slug'].startswith('custom_')]
        assert [len(builtins), len(catalog['poses']), len(catalog['cycles'])] == [125, 19, 124]
        assert len(set(c["slug"] for c in builtins))==125
        assert {int(c["id"][-2:]) for c in builtins if c["id"].startswith("MLAS")}==set(range(1,51))
        assert len({c['atlas'] for c in json.loads((root/'tools/art/atlas.json').read_text('utf8'))})==42
        for group,count in [('VanTich',60),('MyLittleAsians',65)]:
            assert sum(c['ip']==group for c in builtins)==count
        for char in catalog["characters"]:
            for view in char["views"]:
                info = invoke("inspect", "--character", char["slug"], "--view", view)
                assert info["character"] == char["slug"] and info["view"] == view
        common = ["--character", "15_an_tiem", "--view", "three_quarter"]
        still = invoke("render", *common, "--pose", "wave_hello", "--out", "still.png")
        with Image.open(still["out"]) as im:
            assert im.size == (1200,1200) and im.getchannel("A").getextrema() == (0,255)
        invoke("render", *common, "--out", "still.png", fail=True)
        for args in (["--mouth","typo"],["--view","typo"],["--cycle","absent"],
                     ["--angle","head_base=90"],["--pose","idle_neutral","--cycle","run_hero"],
                     ["--phase","0.25"],["--enable","missing"]):
            invoke("render","--character","11_chan_tinh",*args,"--out","error.png", fail=True)
            assert not (Path(temp)/"error.png").exists()
        seq = dict(fps=8, clips=[dict(character="18_ong_but",seconds=.5,
                   angles={"head_base":-12},end_angles={"head_base":12},
                   enable=["gag_cloud","prop_whisk"],switches={"hand_l":"hand_grip"}),
                   dict(character="07_cam",cycle="walk_happy",seconds=.5,flip=True)])
        job = invoke("sequence","--file","-","--out","frames",data=json.dumps(seq))
        files = sorted(Path(job["out"]).glob("*.png"))
        assert len(files) == job["frames"] == 8 and len(set(f.read_bytes() for f in files)) == 8
        seq["clips"][1]["character"] = "../unknown"
        invoke("sequence","--file","-","--out","invalid",data=json.dumps(seq),fail=True)
        assert not (Path(temp)/"invalid").exists()
        job = invoke("animate",*common,"--cycle","walk_happy","--fps","10","--out","loop")
        assert job["frames"] == 9
        print("CLI discovery, overrides, animation, input validation and output protection passed")


if __name__ == "__main__":
    check()
