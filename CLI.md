# Puppet Studio command line

The CLI runs locally without the browser or server. On Windows use `puppet.cmd` or call `studio/target/release/puppet_studio_v2.exe` directly from a subprocess. Use an argument array with the executable for automation. Input and output paths resolve from the caller's working directory. The executable finds the studio data beside its installation.

## Studio 4.2 · PNG sequences

Use `--flatten` with a ZIP output to render one finished PNG for every frame. Omit it to keep separate actor layers and background. Both forms use frame zero at 24 fps. The ZIP contains manifest.json. Viewer Work zoom and pan are local to the editor. Only the scene camera changes the output.

```powershell
.\puppet.cmd scene --file exports/Studio41/StudioTour.json --out tour-frames.zip --flatten
.\puppet.cmd scene --file exports/Studio41/StudioTour.json --out tour-layers.zip
.\puppet.cmd project --file exports/phat_dialogue.json --out solo-frames.zip --flatten
```

## Director and scene rendering in 4.1

From an extracted Windows folder, use new output names each time. No external Node installation is necessary.

```powershell
.\puppet.cmd direct --file exports/Studio41/Beats.txt --out shots.json
.\puppet.cmd scene --file shots.json --out shots.mp4
.\puppet.cmd scene --file shots.json --out shots.zip
```

The first command accepts UTF-8 shot lists or stdin with `--file -`. A row is `Actor | action | frames | camera | optional line`. Use cast names or slugs. Blank lines and lines starting with # are ignored. Durations default to 36 frames. Cameras are wide, close, follow and shake. Use a motion or pose ID or one of walk, run, stop, talk, wave, angry, laugh, shrug, shock, dance, jump, sneak, point, hide, look, idle, cry, stomp and facepalm. Limits are 150 beats, 12 actors and 7,200 frames at 24 fps.

Use `--model gemma3:4b` with a prose file mentioning the cast to request an editable plan from Ollama at 127.0.0.1 port 11434. Install the model separately. Omit that flag for deterministic shot lists. A line produces a note, speech bubble and scratch mouth keys. Add recordings through Studio for spoken audio. Music and synthesized accents are generated from the action list. Remove music from the JSON to silence the score.

### Programmatic direction

See [the worked two-actor project](exports/Studio41/StudioTour.json). The optional stage object and actor direction fields extend scene version 2. Use frame numbers as decimal map keys. Scene time controls the camera, notes and audio. Motion clips convert the scene playhead to source time for root keys, timed cues and animation layers. All screen coordinates are pixels with the origin at the upper left. Use distinct stable actor uid strings for relationships.

```json
{
  "version": 2, "fps": 24, "frames": 72, "backdrop": "paper",
  "stage": {"camera": {"0":{"x":640,"y":360,"z":1},"36":{"x":570,"y":420,"z":1.35,"ease":"smooth"}}},
  "actors": [{
    "uid":"kid", "base":{"character":"mla_01_phat_wang","view":"three_quarter","cycle":"walk_happy","enable":[]},
    "root":{"x":{"0":360,"48":600},"y":{"0":610},"scale":{"0":0.37}},
    "actions":[{"at":48,"cycle":"idle_breathe"}],
    "direction":{
      "layers":[{"at":4,"length":40,"mask":"Right arm","motion":"act_hello_wave","weight":90,"speed":1,"fade":4}],
      "keys":{"smile":{"0":0,"25":70,"49":0}},
      "cues":[{"at":50,"length":3,"name":"Blink"}],
      "effects":[{"at":48,"length":14,"name":"Dust"}],
      "physics":{"weight":65,"stiff":42,"wind":8,"damping":48},
      "ease":"smooth","segments":{"0":{"ease":"bezier","handles":[0.12,0.9]}}
    }
  }]
}
```

- Layer masks are All, Upper body, Arms, Left arm, Right arm, Legs, Head, Torso and Face. Weight is 0–100, speed is 0.1–4 and fade and offset are in frames. Later entries are applied last. Drawing swaps take effect at half weight.
- Use direction.keys maps with values from −100 to 100 for turn, nod, gazeX, gazeY, joy, anger, fear, size, smile, lean, crouch, breath, roundness and clench. Actor-wide ease accepts smooth, linear, hold, in, out, bezier, snap, overshoot, bounce, elastic, anticipate and spring. Segments override the interval starting at a specified numeric key. Drawing switches hold.
- direction.pins maps hand_l, hand_r, foot_l or foot_r to keyed objects such as `{"0":{"target":[520,508],"bend":1},"20":null}`. Bend is 1 or −1. Include follow with a partner uid to interpret the target as offsets from that root. Set direction.look to another uid to track a performer.
- stage.camera keys take x, y, z (0.25–6), roll in degrees, blur in pixels, shake and incoming ease. Optional follow takes a uid, height is the fraction of the actor height above the feet and delay is measured in frames. stage.background and up to 24 planes store embedded PNG data URLs in png. Planes support front, x, y, zoom, depth and opacity. The layer manifest identifies the background still or sequence, followed by actors and any combined foreground.
- music.accents contains score-source frame and sound pairs such as `[[12,"pop"],[35,"boing"]]`. Supported sounds are pop, boing, zip and thump, up to 256 entries. They use the same gain and trim as the score.

Run `python tools/art/test_direct.py` with Playwright Chromium against a running Studio to exercise the browser workflow. Set STUDIO_URL to override the default address.



## Motion FX and PNG layer sequences in Studio 3.5

```powershell
.\puppet.cmd scene --file exports/Studio35/Brake.json --out stop-layers.zip
.\puppet.cmd scene --file exports/Studio35/Brake.json --out stop.mp4
.\puppet.cmd project --file take.json --out solo-layers.zip
```

Choose a fresh output path. A ZIP contains one full-frame, straight-alpha sequence per actor, including its shadow, plus a static background, README and `manifest.json`. Frames start at `frame_00000.png`. The manifest lists folders in back-to-front order. Use 24 fps. The scene renderer samples the same root curves, motion trims, action switches and lip keys for these layers and MP4.

A take or scene accepts one optional top-level `fx` object. The example below enables both effects with their default strengths.

```json
{"fx":{"spring":true,"squash":65,"sway":60,"settle":16,"blur":true,"shutter":180}}
```

Both switches default to false. Use integer percentages 0–150 for squash and sway, 8–28 frames for settle and 30–360 degrees for the shutter. Leave a standing pose or held frames after movement so the spring can settle. A low-level `sequence` clip also accepts `fx` at 24 fps. For scene placement use `scene`. See [the stop example](exports/Studio35/Brake.json).

## Instrumental music in Studio 3.4

```powershell
.\puppet.cmd music --file exports/Studio34/village.json --out new-theme.wav
.\puppet.cmd scene --file exports/Studio34/Parade.json --out village.mp4
```

Use a cue file or pipe the object through `--file -`. The browser sends the same object to `POST /api/music`. The standalone command and endpoint return a 24 kHz, 16-bit stereo WAV at full level. Use an unused output name. The same seed and synthesis settings reproduce the same notes.

```json
{"mood":"mystery","form":"theme","timbre":"bell","seed":649,"bpm":82,"key":2,"swing":5,"frames":281,"gain":38,"fadeIn":6,"fadeOut":16,"duck":55}
```

A version 2 scene accepts one optional top-level `music` object. See [dialogue and music](exports/Studio34/Comedy_scene.json) for mixing or [karaoke](exports/Studio34/Karaoke.json) for a trimmed theme. All number fields are integers. Unrecognized fields are rejected.

| Fields | Valid settings |
| --- | --- |
| mood | happy, sad, mystery, comedy, chase, dream, hero, village, spooky, tender |
| form, timbre | bed or theme. auto, bell, pluck, lead or reed |
| bpm, key, swing, seed | 48–188, 0–11 from C, 0–60, unsigned 32-bit integer |
| melody, harmony, bass, drums, space | 0–100. Defaults are 66, 72, 67, 49, 35 |
| offset, frames | Start and duration at 24 fps. Defaults are 0 and 192. Keep the end within the scene and within 7200 frames |
| source, sourceFrames | Optional first frame and full pre-trim duration. Set both to zero to recompose. The retained section must fit in the source |
| gain, duck, muted | Scene mix only. Volume and maximum dialogue reduction are 0–100. Defaults are 36, 45 and false |
| fadeIn, fadeOut | Scene mix only. Frame counts from 0–7200, default 4 and 12 |

A mood controls harmony, rhythm and automatic instrumentation. In the UI the mood button also picks a tempo, key and swing. The command line defaults to 112 BPM, C, swing 12 and seed 23. Specify those parameters to match a particular preset. Music has no recorded samples or vocals.

## Animals and props

Inspect the chosen view to find editable bones. For example, `56_voi_hai_ba_trung` supports `tail` and `trunk`. The four-legged rigs map the arm chains to the forelegs, and the leg chains to the hind legs. Try `walk_happy`, `walk_strut`, or `run_hero`. The birds flap on walk, run and victory dance. Studio’s Cast selection enables the new signature props by default. In CLI clips and hand-authored projects specify the prop IDs explicitly in `enable`, for example `["prop_neighbors_35"]` on the karaoke uncle.

## Scenes

Use `.\puppet.cmd scene --file exports/conversation.json --out preview.mp4` or pipe JSON through `--file -`. The project command also accepts scenes. In the portable Windows release the runtime folder supplies the dependencies.

Version 2 scenes use fps 24, frames, backdrop and actors in back-to-front order. Select a backdrop file from studio/web/backdrops/index.json or use paper. Each actor follows the dialogue project format below. Add offset in frames for the voice and audioFrames for the playable recording length. Leave speech keys relative to the audio. The performance and correction tracks follow motion source time, which defaults to scene time. Include root with x, y and scale maps keyed by frame. Coordinates are absolute on a 1280 × 720 stage with the origin at top left. The anchor is the center of the feet. Scale 1 draws the original 1200 pixel rig. For a silent example, save this JSON.

```json
{"version":2,"fps":24,"frames":72,"backdrop":"paper","actors":[
  {"base":{"character":"mla_01_phat_wang","view":"three_quarter","cycle":"walk_happy"},"root":{"x":{"0":125,"71":515},"y":{"0":650},"scale":{"0":0.31}}},
  {"base":{"character":"mla_10_mama_wok","view":"three_quarter","flip":true,"cycle":"idle_breathe"},"root":{"x":{"0":960},"y":{"0":650},"scale":{"0":0.50}}}
]}
```

To assemble dialogue, create one take per voice with lipsync, copy each take into actors, set audioFrames to the original take frame count and offset to the desired start. Set the scene length to at least the largest offset plus its corresponding recording length. See [conversation.json](exports/conversation.json).

### Editing scenes in Studio 3.3

Times are zero-based integer frames at 24 fps. Endpoints are exclusive. Existing scene files keep their original behavior. See [the clip editing demo](exports/Clip_editing_demo.json).

- An actor stores its first recording directly. The optional `lines` array holds additional recordings with the same voice fields. A maximum of 64 recordings per actor is supported. `offset` is the scene start. `audioIn` defaults to zero and selects the source start. `audioFrames` is the playable length. `audioTotal` is the untrimmed length, defaulting to `audioFrames`. Speech keys and waveform peaks stay in original recording time.
- `gain` is an integer percentage from 0 through 200, default 100. `fadeIn` and `fadeOut` are frame counts up to the visible length. `silent` suppresses audio without removing mouth keys. With overlapping lines on one actor the latest start controls the mouth, with the later list entry winning ties. Both recordings are mixed. Actor-level `muteSpeech` disables automatic mouth animation.
- A duplicate can store `audioRef` as [actorIndex, lineIndex] instead of `audio`. Both indices start at zero, so line 0 is directly on the actor. A reference must point to an earlier recording in actor and line order. Rebuild references when reordering lines outside Studio. Independent `audio` strings are also accepted.
- Optional `motion` uses `{"start":12,"source":4,"length":48}` to play source frames 4–51 on scene frames 12–59. Outside, hold the nearest endpoint. Manual tracks, performance, actions and root curves all use motion source time. Without a motion window, their clock is the scene frame.
- Optional `actions` contains ordered cuts, for example `[{"at":24,"cycle":"victory_dance","source":0,"speed":1},{"at":72,"pose":"idle_neutral"}]`. Each cut takes over from the base or previous section. `at` must be positive and strictly increasing. `source` is the starting frame of the new cycle. Use one of `pose` or `cycle` per entry. Mix IDs work too. For direct Rust sequence clips, the motion window field is called `window` and speech keys are already in output time.
- The browser bridge accepts at most 64 MiB per request. Use shorter scenes for very large recordings. JSON files embed audio but refer to character folders and background names. Keep those assets with the project.

## Dialogue projects

Run the following from the project directory. Audio analysis uses Python 3, NumPy and FFmpeg. The Rust renderer and FFmpeg write the final movie.

```powershell
.\puppet.cmd lipsync --character mla_01_phat_wang --audio line.wav --cycle idle_breathe --strength 1 --hold 2 --lead 1 --out take.json
.\puppet.cmd project --file take.json --out final.mp4
```

Use `--pose` instead of `--cycle` for a static base. Output directly to .mp4 for a one-step render. The project command also accepts JSON on stdin with `--file -`. A [working example](exports/phat_dialogue.json) contains audio and agent animation. Preserve the user's tracks when revising a project.

A silent, editable project can start with this JSON.

```json
{
  "version": 1, "frames": 72, "fps": 24,
  "base": {"character":"15_an_tiem","view":"front","cycle":"walk_happy","speed":1},
  "speech": {},
  "performance": {
    "head_base":{"0":0,"12":-10,"36":0},
    "gesture_r":{"8":"hand_point","32":null}
  },
  "tracks": {"eye":{"20":"eye_happy","30":null}}
}
```

Frames are zero-based. The base selects one cycle or pose. Optional base fields include flip and enable. Use speed 0.2–2 for cycles. Audio is base64 encoded in audio, with three waveform peaks per frame in peaks. Speech maps frames to mouth IDs. The agent writes performance. Studio records manual overrides in tracks. Both use the same channel format. Joint values are local angle offsets in degrees with smooth interpolation and joint limits. Start and end with zero to isolate a gesture. Use hand_l and hand_r for wrist angles, gesture_l and gesture_r for hand shapes. Eye, brow and mouth channels use lowercase names and exact switch IDs from inspect. A switch holds until the next key and null restores the lower layer. Independent flags muteSpeech, mutePerformance and mute suppress the respective layers. The sequence command accepts speech, performance and tracks per clip for silent animation.

## Quick start

Run these in PowerShell from the project folder. Each output must be new.

```powershell
.\puppet.cmd help
.\puppet.cmd list
.\puppet.cmd inspect --character 15_an_tiem --view three_quarter
.\puppet.cmd render --character 15_an_tiem --pose wave_hello --out wave.png
.\puppet.cmd render --character 11_chan_tinh --view three_quarter --cycle walk_happy --phase 0.25 --eye eye_angry --out step.png
.\puppet.cmd animate --character 07_cam --view three_quarter --cycle walk_sneak --seconds 3 --fps 24 --out sneak.mp4
.\puppet.cmd animate --character 21_trung_trac --cycle walk_strut --out walk_frames
.\puppet.cmd sequence --file vantich_demo.json --out my_cast.mp4
```

The commands above return a single UTF-8 JSON object on stdout. Errors return a nonzero exit code and an error object on stderr. The legacy commands `validate`, `render-showcase` and `serve` write human-readable logs. Validation also writes `exports/rust_validation_report.json`.

For mixed motion, use a cycle ID such as `mix:blend:0:act_chat_with_friends=70,act_quiet_nod=30` or `mix:sequence:20:act_foot_stomp=35,act_jump_for_joy=65`. Supply up to three relative weights from 0 to 100 with a positive total. Fade ranges from 0 to 50 percent. Quote the entire ID on the command line.

Use `list` to get character slugs, views, pose IDs and cycle IDs with durations. Use `inspect` to get bone names, limits in degrees, switches, props and effects for a particular character and view. The render commands return the absolute output path, dimensions, clip count and frame count. The animation commands also return fps and duration.

## Directing a shot

- Choose a character and optionally a view, either `front` (default) or `three_quarter`. Use `--flip` to mirror the finished frame.
- Choose one pose or cycle. Omitting both starts with `idle_neutral`. Use `--phase` between 0 and 1 to start partway through a cycle. Use `--speed 0.5` for half speed.
- Set `--eye`, `--brow`, `--mouth`, `--hand-l` or `--hand-r` to an exact switch ID from inspect. These override the corresponding cycle choices, including blinks and mouth changes.
- Repeat `--enable KEY` to turn on props and effects. Props follow their hand. Use `--hand-l hand_grip` and set wrist angles to suit the pose.
- Repeat `--angle head_base=-8` and `--end-angle head_base=12` with different joints to animate a custom movement. Angles are absolute local rotations in degrees. Positive rotation moves a downward limb toward screen right before flipping. A null limit marks a fixed part. End angles ease in and out. For predictable custom motion, supply both endpoints. When only the end is set, the current pose or cycle blends toward it.
- With no duration, a cycle produces one complete loop with no duplicate final frame. A static pose holds for one second by default. Explicit seconds round to the nearest frame per clip. The default rate is 24 fps, with 1–120 supported. Use up to 256 clips and 36,000 total frames.

## Agent input

`sequence` accepts a UTF-8 JSON file or `--file -` for stdin. Every clip is independent and contains one puppet. Clips use straight cuts. Match the previous end angles to the next start angles for continuous motion. A command-line fps overrides the file setting. See [the full ten-character sequence](vantich_demo.json).

```json
{
  "fps": 24,
  "clips": [
    {
      "character": "18_ong_but",
      "cycle": "talk_vietnamese",
      "seconds": 2,
      "enable": ["prop_whisk", "gag_cloud"],
      "switches": {"hand_l": "hand_grip"},
      "angles": {"arm_upper_l": -65, "arm_fore_l": -42, "hand_l": 88, "head_base": 6},
      "end_angles": {"head_base": -6}
    },
    {
      "character": "24_em_khe",
      "view": "three_quarter",
      "pose": "wave_hello",
      "seconds": 1,
      "flip": true,
      "switches": {"mouth": "mouth_rest"},
      "angles": {"hand_r": -26},
      "end_angles": {"hand_r": 24}
    }
  ]
}
```

## Output

All frames are 1200 × 1200 with the studio's soft ground shadow. PNG stills and sequences keep transparency. Use an extensionless directory name for sequences, numbered from `frame_00000.png`. A silent H.264 MP4 uses a warm cream background and requires `ffmpeg` with libx264 on PATH. PNG output has no FFmpeg dependency. The renderer reads the saved rigs and motion library. Unsaved browser edits are local to that tab. For a scene with multiple characters, export separate transparent sequences for compositing.

## 4.3 music and cuts

Render the included cue with `puppet.cmd music --file exports/Studio43/Woodland.json --out woodland-test.wav`. The full sound identifiers are in `studio/web/music.js` under palette. In addition to timbre, a cue can specify chords, low, kit, groove and changes. All are optional.

The scene stage.sets map associates frame numbers with file values from studio/web/backdrops/index.json. Each set holds until the next cut. Actor direction.visible is a frame-to-boolean map on the scene clock. The existing scene command renders these fields for movie, layer and flattened PNG output. Lunchbox.json is a complete project. Lunchbox.story.json is a review draft for Assistant, with zero-based set and performer indices.
