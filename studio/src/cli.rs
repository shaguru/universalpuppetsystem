//! Headless commands use the same rig, pose evaluator and renderer as /api/render.
use super::{
    load_catalog, load_library, load_rig, dynamics, PoseMotionLibrary, RigFile,
    SpriteCache,
};
use crate::rig::{CatalogFile, EvaluatedPose};
use image::{imageops, Rgba, RgbaImage};
use serde::Deserialize;
use serde_json::{json, Value};
use std::{
    collections::BTreeMap,
    fs,
    io::{self, Read, Write},
    path::{Path, PathBuf},
    process::{Command, Stdio},
};

type Result<T> = std::result::Result<T, String>;

#[derive(Deserialize, Default)]
#[serde(deny_unknown_fields)]
struct Clip {
    #[serde(default)]
    fx: dynamics::Settings,
    #[serde(default)]
    path: Vec<[f64; 3]>,
    window: Option<MotionWindow>,
    #[serde(default)]
    actions: Vec<Action>,
    #[serde(default)]
    performance: BTreeMap<String, BTreeMap<u32, Value>>,
    #[serde(default)]
    tracks: BTreeMap<String, BTreeMap<u32, Value>>,
    #[serde(default)]
    speech: BTreeMap<u32, String>,
    character: String,
    view: Option<String>,
    pose: Option<String>,
    cycle: Option<String>,
    phase: Option<f64>,
    seconds: Option<f64>,
    speed: Option<f64>,
    #[serde(default)]
    flip: bool,
    #[serde(default)]
    enable: Vec<String>,
    #[serde(default)]
    switches: BTreeMap<String, String>,
    #[serde(default)]
    angles: BTreeMap<String, f64>,
    #[serde(default)]
    end_angles: BTreeMap<String, f64>,
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
struct Action {
    at: u32,
    #[serde(default)]
    source: u32,
    pose: Option<String>,
    cycle: Option<String>,
    speed: Option<f64>,
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
struct MotionWindow {
    start: u32,
    source: u32,
    length: u32,
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
struct Sequence {
    fps: Option<u32>,
    clips: Vec<Clip>,
}

fn help() -> Value {
    json!({
        "commands":[
          "direct --file script.txt|- [--model gemma3:4b] --out scene.json",
          "music --file cue.json|- --out score.wav",
          "lipsync --character SLUG --audio FILE [--cycle ID] --out take.json|take.mp4","project --file take.json|- --out movie.mp4|layers.zip","scene --file scene.json|- --out movie.mp4|layers.zip","list", "inspect --character SLUG [--view front|three_quarter]",
          "render --character SLUG [--pose ID | --cycle ID --phase 0.25] --out still.png",
          "animate --character SLUG --cycle ID [--seconds 2 --fps 24] --out animation.mp4",
          "sequence --file storyboard.json|- [--fps 24] --out movie.mp4|NEW_FRAME_DIRECTORY",
          "validate", "render-showcase", "serve --port 8796"
        ],
        "clip_options":["--view front|three_quarter","--flip","--enable KEY (repeatable)","--eye eye_open","--brow brow_neutral","--mouth mouth_smile","--hand-l hand_grip","--hand-r hand_point","--angle BONE=DEGREES (repeatable)","--end-angle BONE=DEGREES (repeatable)","--speed 1"],
        "sequence_example":{"fps":24,"clips":[{"character":"15_an_tiem","cycle":"walk_happy","seconds":2},{"character":"15_an_tiem","pose":"wave_hello","seconds":1,"end_angles":{"head_base":12},"switches":{"eye":"eye_happy"}}]},
        "scene_format":"Version 2 JSON, actors in draw order, offset in frames, root.x/y/scale maps. See exports/conversation.json and CLI.md.",
        "output":"New file or new frame directory. PNG preserves alpha. MP4 requires FFmpeg with libx264. See CLI.md."
    })
}

fn character(root: &Path, cat: &CatalogFile, slug: &str) -> Result<(RigFile, PathBuf)> {
    if !cat.characters.iter().any(|c| c.slug == slug) {
        return Err(format!("Unknown character {slug}. Use list."));
    }
    load_rig(root, slug)
}

fn inspect(rig: &RigFile, view: &str) -> Result<Value> {
    let v = rig
        .views
        .get(view)
        .ok_or_else(|| format!("Unknown view {view}"))?;
    let mut switches = BTreeMap::new();
    for (k, s) in &v.switches {
        let mut names = s.variants.keys().collect::<Vec<_>>();
        names.sort();
        switches.insert(k, names);
    }
    let bones = v
        .bones
        .iter()
        .map(|(k, b)| (k, json!({"parent":b.parent,"limits":b.angle_limits_deg})))
        .collect::<BTreeMap<_, _>>();
    Ok(
        json!({"character":rig.slug,"name":rig.name,"view":view,"canvas":rig.canvas,"bones":bones,"switches":switches,"props":rig.props_catalog,"effects":rig.gags_catalog}),
    )
}

struct Shot {
    clip: Clip,
    rig: RigFile,
    dir: PathBuf,
    view: String,
    frames: u32,
    motion: Motion,
    actions: Vec<Motion>,
}
struct Mix {
    parts: Vec<(usize, f64)>,
    fade: f64,
    sequence: bool,
    period: f64,
}
impl Mix {
    fn parse(id: &str, lib: &PoseMotionLibrary) -> Result<Self> {
        let fields: Vec<_> = id.split(':').collect();
        if fields.len() != 4 || !matches!(fields[1], "blend" | "sequence") {
            return Err("Invalid mix".into());
        }
        let fade = fields[2].parse::<f64>().unwrap_or(-1.) / 100.;
        let mut parts = vec![];
        for item in fields[3].split(',') {
            let (key, w) = item.split_once('=').ok_or("Invalid mix")?;
            let i = lib
                .cycles
                .iter()
                .position(|c| c.id == key)
                .ok_or("Unknown mix cycle")?;
            let w = w.parse::<f64>().unwrap_or(-1.);
            if !(0.0..=100.).contains(&w) {
                return Err("Invalid weight".into());
            }
            if w > 0. {
                parts.push((i, w))
            }
        }
        if parts.is_empty() || parts.len() > 3 || !(0.0..=0.5).contains(&fade) {
            return Err("Invalid mix".into());
        }
        let total = parts.iter().map(|p| p.1).sum::<f64>();
        let sequence = fields[1] == "sequence";
        let mut period = 0.;
        for (i, w) in &mut parts {
            *w /= total;
            period += lib.cycles[*i].period_sec * if sequence { 1. } else { *w }
        }
        Ok(Self {
            parts,
            sequence,
            fade,
            period,
        })
    }
    fn sample(&self, lib: &PoseMotionLibrary, rig: &RigFile, view: &str, t: f64) -> EvaluatedPose {
        let eval = |i: usize, p: f64| rig.evaluate_cycle(view, &lib.cycles[i], p);
        let mut samples = vec![];
        let mut start = 0.;
        for (j, &(i, w)) in self.parts.iter().enumerate() {
            if !self.sequence {
                samples.push((eval(i, t), w));
                continue;
            }
            let u = (t - start) / w;
            start += w;
            if t < start || j + 1 == self.parts.len() {
                let x = if self.fade > 0. {
                    ((u - 1. + self.fade) / self.fade).clamp(0., 1.)
                } else {
                    0.
                };
                let f = x * x * (3. - 2. * x);
                samples.push((eval(i, u), 1. - f));
                if f > 0. {
                    samples.push((eval(self.parts[(j + 1) % self.parts.len()].0, 0.), f))
                }
                break;
            }
        }
        let mut p = samples
            .iter()
            .max_by(|a, b| a.1.total_cmp(&b.1))
            .unwrap()
            .0
            .clone();
        p.local_angles_deg.clear();
        p.scales.clear();
        p.hop_px = 0.;
        p.hip_shift_y = 0.;
        for (s, w) in samples {
            p.hop_px += w * s.hop_px;
            p.hip_shift_y += w * s.hip_shift_y;
            for (k, v) in s.local_angles_deg {
                *p.local_angles_deg.entry(k).or_default() += w * v
            }
            for (k, v) in s.scales {
                let z = p.scales.entry(k).or_insert([1., 1.]);
                for j in 0..2 {
                    z[j] += w * (v[j] - 1.)
                }
            }
        }
        p
    }
}
enum Motion {
    Mix(Mix),
    Pose(usize),
    Cycle(usize),
}

impl Shot {
    fn prepare(
        root: &Path,
        cat: &CatalogFile,
        lib: &PoseMotionLibrary,
        clip: Clip,
        fps: u32,
        still: bool,
    ) -> Result<Self> {
        let (mut rig, dir) = character(root, cat, &clip.character)?;
        let view = clip.view.clone().unwrap_or_else(|| "front".into());
        let v = rig
            .views
            .get_mut(&view)
            .ok_or_else(|| format!("Unknown view {view}"))?;
        let resolve = |pose: &Option<String>, cycle: &Option<String>| -> Result<(Motion, f64)> {
            Ok(match (pose, cycle) {
            (Some(_), Some(_)) => return Err("Choose either pose or cycle".into()),
            (_, Some(id)) if id.starts_with("mix:") => {
                let mix = Mix::parse(id, lib)?;
                let period = mix.period;
                (Motion::Mix(mix), period)
            }
            (_, Some(id)) => {
                let i = lib
                    .cycles
                    .iter()
                    .position(|m| &m.id == id)
                    .ok_or_else(|| format!("Unknown cycle {id}"))?;
                (Motion::Cycle(i), lib.cycles[i].period_sec)
            }
            (p, None) => {
                let id = p.as_deref().unwrap_or("idle_neutral");
                (
                    Motion::Pose(
                        lib.poses
                            .iter()
                            .position(|p| p.id == id)
                            .ok_or_else(|| format!("Unknown pose {id}"))?,
                    ),
                    1.,
                )
            }
            })
        };
        if clip.cycle.is_none() && (clip.phase.is_some() || clip.speed.is_some()) {
            return Err("Phase and speed require a cycle".into());
        }
        let (motion, period) = resolve(&clip.pose, &clip.cycle)?;
        let mut actions = Vec::with_capacity(clip.actions.len());
        let mut previous = 0;
        for action in &clip.actions {
            if action.at <= previous || action.at >= 7200 || action.source >= 7200
                || action.cycle.is_some() == action.pose.is_some()
                || !(0.2..=2.).contains(&action.speed.unwrap_or(1.))
            {
                return Err("Invalid action timing or motion".into());
            }
            actions.push(resolve(&action.pose, &action.cycle)?.0);
            previous = action.at;
        }

        if still && (clip.seconds.is_some() || clip.speed.is_some() || !clip.end_angles.is_empty())
        {
            return Err("Use animate for duration, speed or end angles".into());
        }
        let speed = clip.speed.unwrap_or(1.);
        if !(0.01..=100.).contains(&speed) || !(0.0..=1.).contains(&clip.phase.unwrap_or(0.)) {
            return Err("Use speed 0.01..100 and phase 0..1".into());
        }
        let count = (clip.seconds.unwrap_or(period / speed) * fps as f64).round();
        if !still && !(1.0..=36000.0).contains(&count) {
            return Err("Clip must have 1 to 36000 frames".into());
        }
        let frames = if still { 1 } else { count as u32 };
        if !clip.fx.valid() || ((clip.fx.spring || clip.fx.blur) && fps!=24) {
            return Err("Motion FX require valid settings and 24 fps".into());
        }
        if !clip.path.is_empty() && (clip.path.len()!=frames as usize ||
            clip.path.iter().any(|[x,y,z]|x.abs()>5000. || y.abs()>3000. || !(0.1..=2.).contains(z))) {
            return Err("Expected a valid root position and scale per frame".into());
        }
        if !clip.end_angles.is_empty() && frames < 2 {
            return Err("Interpolation needs at least two frames".into());
        }
        for (key, val) in &clip.switches {
            if !matches!(key.as_str(), "eye" | "mouth" | "brow" | "hand_l" | "hand_r")
                || !v
                    .switches
                    .get(key)
                    .is_some_and(|s| s.variants.contains_key(val))
            {
                return Err(format!("Invalid switch {key}={val}. Use inspect."));
            }
        }
        for (key, val) in clip.angles.iter().chain(&clip.end_angles) {
            let limits = v
                .bones
                .get(key)
                .and_then(|b| b.angle_limits_deg)
                .ok_or_else(|| format!("Unknown or fixed joint {key}"))?;
            if !(limits[0]..=limits[1]).contains(val) {
                return Err(format!("{key} must be within {limits:?}"));
            }
        }
        let key_limit = if let Some(w) = &clip.window {
            if w.length == 0 || w.length > frames || w.start > frames - w.length
                || w.length > 7200 || w.source > 7200 - w.length
            {
                return Err("Invalid motion window".into());
            }
            7200
        } else {
            frames
        };
        for (key, keys) in clip.performance.iter().chain(&clip.tracks) {
            let bounds = v.bones.get(key).and_then(|b| b.angle_limits_deg);
            for (&f, value) in keys {
                let valid = if bounds.is_some() {
                    value.as_f64().is_some_and(|x| x.abs() <= 360.)
                } else {
                    v.switches
                        .get(&key.replace("gesture_", "hand_"))
                        .is_some_and(|s| {
                            value.is_null()
                                || value.as_str().is_some_and(|id| s.variants.contains_key(id))
                        })
                };
                if !valid || f >= key_limit {
                    return Err(format!("Invalid key {key} at {f}"));
                }
            }
        }
        for (&f, id) in &clip.speech {
            if f >= frames || !v.switches["mouth"].variants.contains_key(id) {
                return Err(format!("Invalid mouth at {f}"));
            }
        }
        for key in &clip.enable {
            if let Some(b) = v.bones.get_mut(key).filter(|b| b.is_prop) {
                b.default_on = true
            } else if let Some(g) = v.gags.get_mut(key) {
                g.default_on = true
            } else {
                return Err(format!("Unknown prop or effect {key}"));
            }
        }
        Ok(Self {
            clip,
            rig,
            dir,
            view,
            frames,
            motion,
            actions,
        })
    }

    fn evaluate(&self, lib: &PoseMotionLibrary, i: u32, fps: u32) -> EvaluatedPose {
        let clip = &self.clip;
        // A trimmed motion holds its endpoint poses. Dialogue uses the scene clock.
        let scene_frame = i;
        let i = clip.window.as_ref().map_or(i, |w| {
            w.source + i.saturating_sub(w.start).min(w.length - 1)
        });
        let action = clip.actions.partition_point(|a| a.at <= i);
        let (motion, local, speed) = if action == 0 {
            (&self.motion, i, clip.speed.unwrap_or(1.))
        } else {
            let entry = &clip.actions[action - 1];
            (&self.actions[action - 1], i - entry.at + entry.source, entry.speed.unwrap_or(1.))
        };
        let mut state = match motion {
            Motion::Pose(j) => self.rig.evaluate_static_pose(&self.view, &lib.poses[*j]),
            Motion::Mix(mix) => {
                let delta = if clip.seconds.is_none() {
                    local as f64 / self.frames as f64
                } else {
                    local as f64 * speed / (fps as f64 * mix.period)
                };
                mix.sample(
                    lib,
                    &self.rig,
                    &self.view,
                    (clip.phase.unwrap_or(0.) + delta).rem_euclid(1.),
                )
            }
            Motion::Cycle(j) => {
                let c = &lib.cycles[*j];
                let delta = if clip.seconds.is_none() {
                    local as f64 / self.frames as f64
                } else {
                    local as f64 * speed / (fps as f64 * c.period_sec)
                };
                self.rig.evaluate_cycle(
                    &self.view,
                    c,
                    (clip.phase.unwrap_or(0.) + delta).rem_euclid(1.),
                )
            }
        };
        for (key, value) in &clip.switches {
            let target = match key.as_str() {
                "eye" => &mut state.eye,
                "mouth" => &mut state.mouth,
                "brow" => &mut state.brow,
                "hand_l" => &mut state.hand_l,
                "hand_r" => &mut state.hand_r,
                _ => unreachable!(),
            };
            target.clone_from(value);
        }
        state.local_angles_deg.extend(clip.angles.clone());
        for (key, end) in &clip.end_angles {
            let t = i as f64 / (self.frames - 1) as f64;
            let angle = state.local_angles_deg.entry(key.clone()).or_default();
            *angle += (*end - *angle) * t * t * (3. - 2. * t);
        }
        if let Some((_, id)) = clip.speech.range(..=scene_frame).next_back() {
            state.mouth.clone_from(id)
        }
        for (key, keys) in clip.performance.iter().chain(&clip.tracks) {
            let Some((&frame, value)) = keys.range(..=i).next_back() else {
                continue;
            };
            if let Some(mut offset) = value.as_f64() {
                if let Some((&end, next)) = keys.range(i + 1..).next() {
                    let t = (i - frame) as f64 / (end - frame) as f64;
                    offset += (next.as_f64().unwrap() - offset) * t * t * (3. - 2. * t);
                }
                let lim = self.rig.views[&self.view].bones[key]
                    .angle_limits_deg
                    .unwrap();
                let a = state.local_angles_deg.entry(key.clone()).or_default();
                *a = (*a + offset).clamp(lim[0], lim[1]);
            } else if let Some(id) = value.as_str() {
                let target = match key.as_str() {
                    "eye" => &mut state.eye,
                    "mouth" => &mut state.mouth,
                    "brow" => &mut state.brow,
                    "gesture_l" => &mut state.hand_l,
                    "gesture_r" => &mut state.hand_r,
                    _ => continue,
                };
                *target = id.to_owned();
            }
        }
        state
    }
}

fn ioerr(e: io::Error) -> String {
    e.to_string()
}

fn export(
    shots: Vec<Shot>,
    lib: &PoseMotionLibrary,
    fps: u32,
    out: PathBuf,
    still: bool,
) -> Result<Value> {
    let frames: u64 = shots.iter().map(|s| s.frames as u64).sum();
    if frames == 0 || frames > 36000 {
        return Err("Expected 1..36000 total frames".into());
    }
    let extension = out
        .extension()
        .unwrap_or_default()
        .to_string_lossy()
        .to_ascii_lowercase();
    let video = !still && extension == "mp4";
    if (still && extension != "png") || (!still && !video && !extension.is_empty()) {
        return Err(
            "Use .png for render, .mp4 or a new extensionless directory for animation".into(),
        );
    }
    if out.exists() {
        return Err(format!("Output already exists: {}", out.display()));
    }
    if let Some(p) = out.parent() {
        fs::create_dir_all(p).map_err(ioerr)?
    }
    let mut encoder = if video {
        Some(
            Command::new("ffmpeg")
                .args([
                    "-hide_banner",
                    "-loglevel",
                    "error",
                    "-n",
                    "-f",
                    "rawvideo",
                    "-pix_fmt",
                    "rgba",
                    "-s",
                    "1200x1200",
                    "-r",
                    &fps.to_string(),
                    "-i",
                    "pipe:0",
                    "-an",
                    "-c:v",
                    "libx264",
                    "-crf",
                    "16",
                    "-pix_fmt",
                    "yuv420p",
                    "-movflags",
                    "+faststart",
                ])
                .arg(&out)
                .stdin(Stdio::piped())
                .stderr(Stdio::piped())
                .spawn()
                .map_err(|e| {
                    format!("Cannot start ffmpeg ({e}). Install FFmpeg or use a frame directory.")
                })?,
        )
    } else {
        if !still {
            fs::create_dir(&out).map_err(ioerr)?
        }
        None
    };
    let mut index = 0;
    let mut pipe = encoder.as_mut().and_then(|p| p.stdin.take());
    let mut write_error = None;
    'clips: for shot in &shots {
        let mut cache = SpriteCache::new();
        let fx=shot.clip.fx;
        let mut history=Vec::new();
        let mut sums=Vec::new();
        let mut previous=None;
        let mut prior_cut=0;
        let mut old_root=[0.,0.,1.];
        for i in 0..shot.frames {
            let mut state=shot.evaluate(lib,i,fps);
            let root=shot.clip.path.get(i as usize).copied().unwrap_or([0.,0.,1.]);
            let f=shot.clip.window.as_ref().map_or(i, |w|w.source+i.saturating_sub(w.start).min(w.length-1));
            let cut=shot.clip.actions.partition_point(|a| a.at<=f);
            if fx.spring {
                let cycle=if cut==0 {&shot.clip.cycle} else {&shot.clip.actions[cut-1].cycle};
                let moving=shot.clip.window.as_ref().is_none_or(|w|i>=w.start && i<w.start+w.length);
                let walk=moving && cycle.as_deref().is_some_and(|id|id.starts_with("walk_")||id.starts_with("run_"));
                let d=dynamics::Drive::new(&state,root,walk);
                if i==0 {history.push(d);}
                history.push(d);
                dynamics::apply(&mut state,&history,fx,shot.clip.flip,shot.rig.kind=="quadruped");
            }
            let mut render=|p:&EvaluatedPose,offset|crate::render::render_at(
                &shot.rig,&shot.view,p,&shot.dir,&mut cache,true,false,offset);
            let mut image=render(&state,[0.,0.,1.]);
            if fx.blur {
                if let Some(prev)=previous.as_ref().filter(|_|cut==prior_cut) {
                    let [x,y,z]=root;
                    let dx=(old_root[0]-x)/z*if shot.clip.flip{-1.}else{1.};
                    let dy=(old_root[1]-y)/z;
                    let dz=old_root[2]/z-1.;
                    // Skip teleports and cuts. The current drawing owns face switches.
                    if dx.abs().max(dy.abs())<=160. && dz.abs()<=0.2 {
                        let samples=(1..=4).map(|j|{
                            let u=j as f64*fx.shutter as f64/1440.;
                            let sample=dynamics::interpolate(&state,prev,u);
                            render(&sample,[u*dx,u*dy,1.+u*dz])
                        });
                        image=dynamics::expose(image,samples,&mut sums);
                    }
                }
                previous=Some(state);
                prior_cut=cut;
                old_root=root;
            }
            if shot.clip.flip {
                imageops::flip_horizontal_in_place(&mut image)
            }
            if let Some(stdin) = &mut pipe {
                let mut flat = RgbaImage::from_pixel(1200, 1200, Rgba([255, 248, 238, 255]));
                imageops::overlay(&mut flat, &image, 0, 0);
                if let Err(e) = stdin.write_all(flat.as_raw()) {
                    write_error = Some(e);
                    break 'clips;
                }
            } else {
                let name = if still {
                    out.clone()
                } else {
                    out.join(format!("frame_{index:05}.png"))
                };
                let file = fs::File::create_new(name).map_err(ioerr)?;
                image
                    .write_to(&mut io::BufWriter::new(file), image::ImageFormat::Png)
                    .map_err(|e| e.to_string())?;
            }
            index += 1;
        }
    }
    drop(pipe);
    if let Some(child) = encoder {
        let output = child.wait_with_output().map_err(ioerr)?;
        if !output.status.success() {
            return Err(format!(
                "FFmpeg failed: {}",
                String::from_utf8_lossy(&output.stderr)
            ));
        }
        if let Some(e) = write_error {
            return Err(ioerr(e));
        }
    }
    let mut result =
        json!({"out":out,"frames":frames,"clips":shots.len(),"width":1200,"height":1200});
    if !still {
        result["fps"] = json!(fps);
        result["seconds"] = json!(frames as f64 / fps as f64)
    }
    Ok(result)
}

fn number<T: std::str::FromStr>(s: &str, key: &str) -> Result<T> {
    s.parse()
        .map_err(|_| format!("Expected a number for {key}"))
}

pub fn run(root: &Path, args: &[String]) -> Result<Value> {
    let cmd = args[0].as_str();
    if matches!(cmd, "help" | "--help" | "-h") {
        return Ok(help());
    }
    if cmd=="music" {
        if args.len()!=5 || args[1]!="--file" || args[3]!="--out" || !args[4].to_lowercase().ends_with(".wav") {return Err("music --file cue.json|- --out score.wav".into())}
        let mut data=Vec::new();
        if args[2]=="-" {io::stdin().take(65537).read_to_end(&mut data).map_err(|e|e.to_string())?;}
        else {fs::File::open(&args[2]).map_err(|e|e.to_string())?.take(65537).read_to_end(&mut data).map_err(|e|e.to_string())?;}
        if data.len()>65536{return Err("Oversized cue".into())}
        let wav=crate::music::render(&data)?;
        let mut f=fs::OpenOptions::new().write(true).create_new(true).open(&args[4]).map_err(|e|e.to_string())?;
        f.write_all(&wav).map_err(|e|e.to_string())?;
        return Ok(json!({"out":args[4],"frames":(wav.len()-44)/4000,"sampleRate":24000,"channels":2}))
    }
    let cat = load_catalog(root)?;
    let lib = load_library(root)?;
    if cmd == "list" && args.len() == 1 {
        return Ok(
            json!({"characters":cat.characters,"poses":lib.poses.iter().map(|p|json!({"id":p.id,"name":p.name})).collect::<Vec<_>>(),
        "cycles":lib.cycles.iter().map(|c|json!({"id":c.id,"name":c.name,"period_sec":c.period_sec})).collect::<Vec<_>>() }),
        );
    }
    if !matches!(cmd, "inspect" | "render" | "animate" | "sequence") {
        return Err("Unknown command or extra options. Use help.".into());
    }
    let mut clip = Clip::default();
    let (mut fps, mut out, mut file) = (None, None, None);
    let mut opts = args[1..].iter();
    while let Some(flag) = opts.next() {
        let key = flag.as_str();
        if cmd == "inspect" && !matches!(key, "--view" | "--character")
            || cmd == "sequence" && !matches!(key, "--out" | "--file" | "--fps")
        {
            return Err(format!("Unexpected {key} for {cmd}"));
        }
        if key == "--flip" {
            clip.flip = true;
            continue;
        }
        let value = opts
            .next()
            .filter(|v| !v.starts_with("--"))
            .ok_or_else(|| format!("Expected value after {key}"))?;
        match key {
            "--out" => out = Some(PathBuf::from(value)),
            "--file" if cmd == "sequence" => file = Some(value),
            "--fps" if cmd != "render" => fps = Some(number::<u32>(value, key)?),
            "--character" => clip.character = value.clone(),
            "--view" => clip.view = Some(value.clone()),
            "--cycle" => clip.cycle = Some(value.clone()),
            "--pose" => clip.pose = Some(value.clone()),
            "--phase" => clip.phase = Some(number(value, key)?),
            "--speed" => clip.speed = Some(number(value, key)?),
            "--seconds" => clip.seconds = Some(number(value, key)?),
            "--enable" => clip.enable.push(value.clone()),
            "--eye" | "--mouth" | "--brow" | "--hand-l" | "--hand-r" => {
                clip.switches
                    .insert(key[2..].replace('-', "_"), value.clone());
            }
            "--angle" | "--end-angle" => {
                let (joint, n) = value.split_once('=').ok_or("Use BONE=DEGREES")?;
                let map = if key == "--angle" {
                    &mut clip.angles
                } else {
                    &mut clip.end_angles
                };
                map.insert(joint.into(), number(n, key)?);
            }
            _ => return Err(format!("Unknown option {key}. Use help.")),
        }
    }
    if cmd != "sequence" && clip.character.is_empty() {
        return Err("Missing --character".into());
    }
    if cmd == "inspect" {
        return inspect(
            &character(root, &cat, &clip.character)?.0,
            clip.view.as_deref().unwrap_or("front"),
        );
    }
    let path = out
        .filter(|p| !p.as_os_str().is_empty())
        .ok_or("Missing --out")?;
    let out = std::path::absolute(path).map_err(ioerr)?;
    let clips = if cmd == "sequence" {
        let path = file.ok_or("Missing --file")?;
        let mut source = String::new();
        if path == "-" {
            io::stdin().read_to_string(&mut source).map_err(ioerr)?;
        } else {
            source = fs::read_to_string(path).map_err(ioerr)?;
        }
        let seq: Sequence = serde_json::from_str(source.trim_start_matches('\u{feff}'))
            .map_err(|e| format!("Invalid sequence: {e}"))?;
        fps = fps.or(seq.fps);
        seq.clips
    } else {
        vec![clip]
    };
    let fps = fps.unwrap_or(24);
    if !(1..=120).contains(&fps) {
        return Err("Use fps 1..120".into());
    }
    if !(1..=256).contains(&clips.len()) {
        return Err("Expected 1..256 clips".into());
    }
    let still = cmd == "render";
    let shots = clips
        .into_iter()
        .enumerate()
        .map(|(i, c)| {
            Shot::prepare(root, &cat, &lib, c, fps, still)
                .map_err(|e| format!("Clip {}: {e}", i + 1))
        })
        .collect::<Result<Vec<_>>>()?;
    export(shots, &lib, fps, out, still)
}
