//! Sample-free score engine shared by the preview, scene exporter and CLI.
//! MIMIC NEON's degree voicings, repeatable motif seeds and staggered layer
//! entrances, reduced to a few oscillators and an offline stereo delay.
use serde::Deserialize;
use std::f32::consts::TAU;
const RATE: usize = 24000;
const SP: f32 = RATE as f32;
#[derive(Deserialize)]
#[serde(default, rename_all = "camelCase", deny_unknown_fields)]
struct Cue {
    accents: Vec<(usize, String)>,
    mood: String,
    form: String,
    timbre: String,
    chords: String,
    low: String,
    kit: String,
    groove: String,
    changes: String,
    bpm: u32,
    key: i32,
    seed: u32,
    swing: u32,
    melody: u32,
    harmony: u32,
    bass: u32,
    drums: u32,
    space: u32,
    frames: usize,
    offset: usize,
    source: usize,
    source_frames: usize,
    gain: u32,
    fade_in: usize,
    fade_out: usize,
    muted: bool,
    duck: u32,
}
impl Default for Cue {
    fn default() -> Self {
        Self {
            mood: "happy".into(),
            accents: vec![],
            form: "bed".into(),
            timbre: "auto".into(),
            chords: "pad".into(),
            low: "bass".into(),
            kit: "studio".into(),
            groove: "auto".into(),
            changes: "auto".into(),
            bpm: 112,
            key: 0,
            seed: 23,
            swing: 12,
            melody: 66,
            harmony: 72,
            bass: 67,
            drums: 49,
            space: 35,
            frames: 192,
            offset: 0,
            source: 0,
            source_frames: 0,
            gain: 36,
            fade_in: 4,
            fade_out: 12,
            muted: false,
            duck: 45,
        }
    }
}
fn hash(mut x: u32) -> u32 {
    x ^= x >> 16;
    x = x.wrapping_mul(0x7feb352d);
    x ^= x >> 15;
    x = x.wrapping_mul(0x846ca68b);
    x ^ (x >> 16)
}
struct Song {
    mix: Vec<[f32; 2]>,
    beat: f32,
}
impl Song {
    fn note(&mut self, start: f32, len: f32, key: i32, v: f32, pan: f32, tone: &str) {
        if v <= 0. {
            return;
        }
        let pos = (start * self.beat * SP).round() as usize;
        if pos >= self.mix.len() {
            return;
        }
        let duration = len * self.beat;
        let (attack, release) = match tone {
            "choir" => (0.17, 0.37),
            "bow" => (0.09, 0.24),
            "flute" | "horn" | "organ" => (0.028, 0.13),
            "sub" | "growl" => (0.013, 0.1),
            "keys" | "harp" | "vibes" => (0.004, 0.3),
            "pad" => (0.14, 0.46),
            "lead" => (0.035, 0.16),
            "bass" => (0.009, 0.065),
            "bell" => (0.003, 0.45),
            _ => (0.003, 0.095),
        };
        let count = (((duration + release) * SP) as usize).min(self.mix.len() - pos);
        let hz = 440. * 2f32.powf((key as f32 - 69.) / 12.);
        let mut noise = hash(pos as u32 + 77);
        let ph = TAU * hz;
        let a = v * (1. - pan).sqrt();
        let b = v * (1. + pan).sqrt();
        for (i, s) in self.mix[pos..pos + count].iter_mut().enumerate() {
            let t = i as f32 / SP;
            let x = t * ph;
            let e = (t / attack).min(1.) * (1. - ((t - duration) / release).clamp(0., 1.)).powi(2);
            let wave = match tone {
                // Pitch, articulation and transient design are independent of the score seed.
                "flute" => {
                    (x + 0.21 * (t * 34.).sin()).sin() * (0.89 + 0.07 * (t * 26.).sin())
                        + 0.13 * (2. * x).sin()
                        + 0.09 * (4.01 * x).sin() * (-21. * t).exp()
                }
                "horn" => {
                    ((x - 0.6 * (1. - (-33. * t).exp())).sin()
                        + 0.48 * (x * 2.).sin()
                        + 0.3 * (x * 3.).sin()
                        + 0.14 * (x * 4.).sin())
                        * (0.9 - 0.17 * t.min(1.))
                }
                "chip" => {
                    ((x.sin()
                        + 0.333 * (3. * x).sin()
                        + 0.2 * (5. * x).sin()
                        + 0.142 * (7. * x).sin())
                        * (1. - 0.24 * (t * 46.).sin().abs()))
                        * 0.88
                }
                "marimba" => {
                    (x.sin()
                        + 0.59 * (4. * x).sin() * (-24. * t).exp()
                        + 0.21 * (8.61 * x).sin() * (-40. * t).exp())
                        * 1.4
                        * (-7. * t).exp()
                }
                "vibes" => {
                    (x.sin() + 0.28 * (4.02 * x).sin() * (-5. * t).exp())
                        * (1. + 0.17 * (t * 37.).sin())
                        * (-1.65 * t).exp()
                }
                "twang" => {
                    ((x + 0.9 * (1. - (-54. * t).exp())).sin()
                        + 0.53 * (2.003 * x).sin()
                        + 0.38 * (3. * x).sin()
                        + 0.26 * (5. * x).sin())
                        * (-5. * t).exp()
                }
                "keys" => (x + 1.35 * (-8. * t).exp() * (x * 2.).sin()).sin() * (-1.48 * t).exp(),
                "ocarina" => {
                    ((x + 0.5 * (t * 27.).sin()).sin() + 0.09 * (2. * x).sin()) * (-0.72 * t).exp()
                }
                "organ" => {
                    (x.sin() + 0.48 * (2. * x).sin() + 0.35 * (3. * x).sin() + 0.3 * (4. * x).sin())
                        * 0.65
                }
                "choir" => {
                    0.5 * ((x * 0.995).sin()
                        + (x * 1.005).sin()
                        + 0.35 * (3. * x + 0.22 * (22. * t).sin()).sin())
                }
                "bow" => {
                    0.57 * (x.sin()
                        + (1.004 * x).sin()
                        + 0.52 * (2. * x).sin()
                        + 0.31 * (3.002 * x).sin()
                        + 0.18 * (5. * x).sin())
                }
                "harp" => {
                    (x.sin() + 0.22 * (2.01 * x).sin() + 0.11 * (3. * x).sin()) * (-2.8 * t).exp()
                }
                "sub" => 1.12 * (x - 1.15 * (-29. * t).exp()).sin() * (-0.56 * t).exp(),
                "growl" => (x + 1.9 * (2. * x).sin() * (-5. * t).exp()).sin() * (-1.4 * t).exp(),
                "upright" => {
                    (x.sin()
                        + 0.62 * (2. * x).sin() * (-6. * t).exp()
                        + 0.37 * (4. * x).sin() * (-19. * t).exp())
                        * 1.28
                        * (-3.7 * t).exp()
                }
                "rubber" => {
                    ((x - 1.8 * (-34. * t).exp()).sin() + 0.55 * (3. * x).sin()) * (-3. * t).exp()
                }
                "tom" => {
                    (TAU * (88. * t + 1.55 * (1. - (-32. * t).exp()))).sin() * (-12. * t).exp()
                }
                "block" => {
                    ((TAU * 660. * t).sin() + 0.52 * (TAU * 1017. * t).sin()) * (-43. * t).exp()
                }
                "clave" => (TAU * 1460. * t).sin() * 0.69 * (-78. * t).exp(),
                "boom" => (TAU * (42. * t + 4.5 * (1. - (-64. * t).exp()))).sin() * (-8. * t).exp(),
                "snap" => {
                    ((TAU * 234. * t).sin() + 0.44 * (TAU * 634. * t).sin()) * (-32. * t).exp()
                }
                "metal" => ((TAU * 4520. * t).sin() * (TAU * 2312. * t).sin()) * (-28. * t).exp(),
                "brush" | "sand" | "crush" => {
                    noise ^= noise << 13;
                    noise ^= noise >> 17;
                    noise ^= noise << 5;
                    let n = noise as i32 as f32 / 2147483648.;
                    if tone == "brush" {
                        n * 0.48 * (t * 80.).min(1.) * (-14. * t).exp()
                    } else if tone == "sand" {
                        n * 0.36 * (-30. * t).exp()
                    } else {
                        (n.signum() * 0.47 + 0.28 * (TAU * 312. * t).sin()) * (-37. * t).exp()
                    }
                }
                "zap" => {
                    (TAU * (74. * t + 3.1 * (1. - (-53. * t).exp())))
                        .sin()
                        .signum()
                        * 0.64
                        * (-22. * t).exp()
                }
                "puff" => (TAU * 68. * t).sin() * 0.83 * (-23. * t).exp(),
                "bass" => {
                    (x.sin() + 0.23 * (2. * x).sin() + 0.08 * (3. * x).sin()) * (-1.8 * t).exp()
                }
                "pad" => {
                    ((x * 1.003).sin() + 0.75 * (0.997 * x).sin() + 0.31 * (2. * x).sin()) * 0.47
                }
                "lead" => {
                    ((x + 0.17 * (t * 31.).sin()).sin() + 0.21 * (3. * x).sin()) * (1. - 0.17 * t)
                }
                "bell" => (x + 1.24 * (-7. * t).exp() * (2.01 * x).sin()).sin() * (-3.1 * t).exp(),
                "kick" => {
                    (TAU * (51. * t + 2.75 * (1. - (-41. * t).exp()))).sin() * (-15. * t).exp()
                }
                "tick" | "clap" => {
                    noise ^= noise << 13;
                    noise ^= noise >> 17;
                    noise ^= noise << 5;
                    let n = noise as i32 as f32 / 2147483648.;
                    if tone == "tick" {
                        (n * 0.3 + (t * TAU * 7340.).sin() * 0.25) * (-70. * t).exp()
                    } else {
                        (n * 0.7 + (t * TAU * 191.).sin() * 0.32) * (-23. * t).exp()
                    }
                }
                "reed" => {
                    (x.sin() + 0.35 * (3. * x).sin() + 0.11 * (5. * x).sin()) * (-2.4 * t).exp()
                }
                _ => {
                    (x.sin() + 0.52 * (2. * x).sin() * (-5. * t).exp() + 0.21 * (3. * x).sin())
                        * (-4.2 * t).exp()
                }
            } * e;
            s[0] += wave * a;
            s[1] += wave * b
        }
    }
}
pub fn render(input: &[u8]) -> Result<Vec<u8>, String> {
    let c: Cue = serde_json::from_slice(input).map_err(|e| e.to_string())?;
    let full = if c.source_frames == 0 {
        c.frames
    } else {
        c.source_frames
    };
    if !(1..=7200).contains(&c.frames)
        || full > 7200
        || full < c.frames
        || c.source > full - c.frames
        || c.offset > 7200 - c.frames
        || !(48..=188).contains(&c.bpm)
        || !(0..12).contains(&c.key)
        || c.swing > 60
        || [
            c.melody, c.harmony, c.bass, c.drums, c.space, c.gain, c.duck,
        ]
        .iter()
        .any(|x| *x > 100)
        || c.fade_in > 7200
        || c.fade_out > 7200
    {
        return Err("Music settings are out of range".into());
    }
    let (minor, prog, voice, rhythm) = match c.mood.as_str() {
        "happy" => (false, [0, 4, 5, 3, 0, 3, 4, 0], "pluck", 1),
        "sad" => (true, [0, 5, 2, 6, 3, 0, 4, 0], "bell", 0),
        "mystery" => (true, [0, 1, 0, 5, 3, 1, 4, 0], "bell", 2),
        "comedy" => (false, [0, 3, 4, 0, 5, 1, 4, 0], "reed", 3),
        "chase" => (true, [0, 0, 5, 6, 0, 3, 4, 0], "pluck", 4),
        "dream" => (false, [3, 4, 2, 5, 3, 4, 0, 0], "bell", 0),
        "hero" => (false, [0, 3, 5, 4, 3, 1, 4, 0], "lead", 4),
        "village" => (false, [0, 5, 3, 0, 1, 3, 4, 0], "pluck", 5),
        "spooky" => (true, [0, 5, 1, 0, 5, 3, 1, 0], "reed", 2),
        "tender" => (false, [0, 2, 3, 5, 1, 3, 4, 0], "lead", 0),
        _ => return Err("Unknown mood".into()),
    };
    let tone = match c.timbre.as_str() {
        "auto" => voice,
        "bell" | "pluck" | "lead" | "reed" | "flute" | "horn" | "chip" | "marimba" | "vibes"
        | "twang" | "keys" | "ocarina" => &c.timbre,
        _ => return Err("Unknown lead instrument".into()),
    };
    let arp = match c.chords.as_str() {
        "pad" => "pluck",
        "organ" => "chip",
        "choir" => "vibes",
        "bow" => "marimba",
        "harp" => "harp",
        "keys" => "keys",
        _ => return Err("Unknown chords".into()),
    };
    if !matches!(
        c.low.as_str(),
        "bass" | "upright" | "sub" | "growl" | "rubber"
    ) {
        return Err("Unknown bass".into());
    }
    let (kick, snare, hat) = match c.kit.as_str() {
        "studio" => ("kick", "clap", "tick"),
        "wood" => ("tom", "block", "clave"),
        "club" => ("boom", "snap", "metal"),
        "brushes" => ("puff", "brush", "sand"),
        "arcade" => ("zap", "crush", "block"),
        _ => return Err("Unknown kit".into()),
    };
    let prog = match c.changes.as_str() {
        "auto" => prog,
        "rise" => [0, 1, 2, 3, 5, 3, 4, 0],
        "circle" => [0, 5, 1, 4, 2, 5, 4, 0],
        "drift" => [0, 3, 2, 5, 0, 3, 1, 0],
        "pendulum" => [0, 4, 0, 4, 5, 2, 4, 0],
        _ => return Err("Unknown progression".into()),
    };
    // Eighth-note masks for melody, bass, chord answers, kick, snare and hat.
    let grid = match c.groove.as_str() {
        "auto" => None,
        "lilt" => Some([0x49, 0x49, 0x92, 0x41, 0x08, 0x92]),
        "break" => Some([0x2d, 0x29, 0x52, 0x29, 0x44, 0xaa]),
        "march" => Some([0x55, 0x55, 0xaa, 0x11, 0x44, 0x88]),
        "skank" => Some([0x93, 0x51, 0x44, 0x10, 0x04, 0xaa]),
        "pulse" => Some([0xb5, 0x99, 0x66, 0x55, 0x44, 0xaa]),
        "hush" => Some([0x11, 0x01, 0x48, 0x01, 0x00, 0x20]),
        _ => return Err("Unknown groove".into()),
    };
    let hit = |i: usize, j: usize, classic: bool| grid.map_or(classic, |g| g[i] & (1 << j) != 0);
    let theme = match c.form.as_str() {
        "theme" => true,
        "bed" => false,
        _ => return Err("Choose bed or theme".into()),
    };
    let scale = if minor {
        [0, 2, 3, 5, 7, 8, 10]
    } else {
        [0, 2, 4, 5, 7, 9, 11]
    };
    let pitch = |i: i32| 48 + c.key + 12 * i.div_euclid(7) + scale[i.rem_euclid(7) as usize];
    let beat = 60. / c.bpm as f32;
    let length = full * 1000;
    let mut song = Song {
        mix: vec![[0.; 2]; length],
        beat,
    };
    let beats = length as f32 / SP / beat;
    let count = (beats / 4.).ceil() as usize;
    let rnd = |i: usize| hash(c.seed ^ hash(i as u32 + 7));
    let swing = c.swing as f32 / 400.;
    let bass = c.bass as f32 * 0.0021;
    let pad = c.harmony as f32 * 0.00083;
    let lead = c.melody as f32 * 0.0024;
    let drum = c.drums as f32 * 0.0022;
    let turnaround = if theme && beats >= 4. {
        (beats - 1.5).floor()
    } else {
        beats
    };
    for bar in 0..count {
        let t = bar as f32 * 4.;
        if t >= turnaround {
            break;
        }
        let root = prog[bar % 8];
        let section = (bar / 4) % 4;
        let gentle = rhythm == 0 || rhythm == 2;
        let pan = if bar % 2 == 0 { 0.27 } else { -0.27 };
        let voicing = if root >= 4 {
            [-3, 0, 2]
        } else if root >= 2 {
            [-5, -3, 0]
        } else {
            [0, 2, 4]
        };
        for (i, d) in voicing.iter().enumerate() {
            song.note(
                t + i as f32 * 0.017,
                (turnaround - t).min(3.67),
                pitch(root + d),
                pad,
                [-0.46, 0.21, 0.47][i],
                &c.chords,
            );
        }
        for j in 0..8 {
            let at = t + 0.5 * j as f32 + if j % 2 == 0 { 0. } else { swing };
            if at >= turnaround {
                break;
            }
            let r = rnd((bar % 2) * 8 + j);
            let lift = if j % 2 == 1 { 0.69 } else { 1. };
            if hit(1, j, j == 0 || j == 4 || (j == 7 && rhythm == 4)) {
                song.note(
                    at,
                    if grid.is_some() {
                        if c.groove == "hush" {
                            2.3
                        } else {
                            0.45
                        }
                    } else if gentle {
                        1.66
                    } else {
                        0.83
                    },
                    pitch(root - 7 + if j == 4 && rhythm == 3 { 4 } else { 0 }),
                    bass,
                    0.,
                    &c.low,
                )
            }
            if hit(2, j, (j % 2 == 1 && (!gentle || j == 3)) || rhythm == 4) {
                let d = [0, 2, 4, 7, 4, 2, 0, 4][(j + rnd(17) as usize % 3) % 8];
                song.note(at, 0.38, pitch(root + d), pad * 1.35, pan * 2., arp)
            }
            let hits = match rhythm {
                0 => 0b01001001,
                1 => 0b01101101,
                2 => 0b10010100,
                3 => 0b10110101,
                4 => 0b11011011,
                _ => 0b01011001,
            };
            let mel = hit(0, j, hits & (1 << j) != 0);
            // Reserve a breath at the end of the four-bar response.
            if grid.is_some() && bar % 4 == 3 && j >= 6 {
                continue;
            }
            if mel && (theme || j == 0 || r % 4 != 0) && (theme || section != 2 || bar % 2 == 0) {
                let mut degree = root + [0, 2, 4, 7, 2, 4][(r % 6) as usize];
                if degree > 9 {
                    degree -= 7
                }
                if degree < 3 {
                    degree += 7
                }
                if rhythm == 5 && matches!(degree % 7, 3 | 6) {
                    degree -= 1
                }
                if j == 0 && bar % 4 == 0 {
                    degree = 7
                }
                let len = if grid.is_some() {
                    match c.groove.as_str() {
                        "hush" => 1.57,
                        "march" => 0.32,
                        "lilt" if j == 0 => 0.89,
                        _ => 0.41,
                    }
                } else if gentle {
                    0.98
                } else if rhythm == 3 {
                    0.22
                } else {
                    0.44
                };
                song.note(
                    at,
                    len,
                    pitch(degree),
                    lead * lift * if theme { 1. } else { 0.7 },
                    pan,
                    tone,
                )
            }
            let level = drum
                * if gentle {
                    0.37
                } else if theme && section == 2 {
                    0.55
                } else {
                    1.
                };
            if hit(3, j, j == 0 || j == 4 || rhythm == 4 && j == 3) {
                song.note(at, 0.26, 0, level * 1.8, 0., kick)
            }
            if hit(4, j, (j == 2 || j == 6) && !gentle) {
                song.note(at, 0.22, 0, level, -0.15, snare)
            }
            if hit(5, j, j % 2 == 1 || rhythm == 4) {
                song.note(at, 0.09, 0, level * lift, 0.43, hat)
            }
        }
    }
    if turnaround < beats {
        song.note(turnaround, 1.32, pitch(-7), bass, 0., &c.low);
        for d in [0, 2, 4, 7] {
            song.note(turnaround, 1.2, pitch(d), pad, 0., &c.chords)
        }
        song.note(turnaround, 1.32, pitch(7), lead, 0., tone)
    }
    // Cartoon punctuation uses score-source frame numbers, so trimming preserves the sync.
    if c.accents.len() > 256 {
        return Err("Too many score accents".into());
    }
    for (frame, kind) in &c.accents {
        if *frame >= 7200 {
            return Err("Accent outside score".into());
        }
        let pos = frame * 1000;
        let (hz, sweep, lifetime) = match kind.as_str() {
            "boing" => (198., 670., 0.42),
            "pop" => (520., -390., 0.11),
            "thump" => (135., -92., 0.21),
            "zip" => (340., 1080., 0.23),
            _ => return Err("Unknown cartoon accent".into()),
        };
        let mut phase = 0.0f32;
        for i in 0..((SP * lifetime) as usize).min(length.saturating_sub(pos)) {
            let t = i as f32 / SP;
            let u = t / lifetime;
            let bend = if kind == "boing" {
                (u * TAU * 2.3).sin().abs() * (1. - u)
            } else {
                u
            };
            phase += TAU * (hz + sweep * bend) / SP;
            let tap = (phase.sin() + 0.16 * (phase * 2.).sin())
                * 0.41
                * (1. - u).powi(2)
                * (t * 230.).min(1.);
            for side in &mut song.mix[pos + i] {
                *side += tap;
            }
        }
    }
    // Keep the arrangement and delay intact across non-destructive trims.
    let start = c.source * 1000;
    let end = start + c.frames * 1000;
    let mut out = Vec::with_capacity(44 + (end - start) * 4);
    let size = ((end - start) * 4) as u32;
    out.extend(b"RIFF");
    out.extend((size + 36).to_le_bytes());
    out.extend(b"WAVEfmt ");
    out.extend(16u32.to_le_bytes());
    out.extend([1, 0, 2, 0]);
    out.extend((RATE as u32).to_le_bytes());
    out.extend((4 * RATE as u32).to_le_bytes());
    out.extend([4, 0, 16, 0]);
    out.extend(b"data");
    out.extend(size.to_le_bytes());
    for i in 0..end {
        let fade = (i.saturating_sub(start).min(end - i - 1) as f32 / 220.).min(1.);
        for ch in 0..2 {
            let lag = (SP * beat * if ch == 0 { 0.75 } else { 0.5 }) as usize;
            if i >= lag {
                song.mix[i][ch] += song.mix[i - lag][1 - ch] * c.space as f32 * 0.0047
            }
            if i < start {
                continue;
            }
            let s = ((song.mix[i][ch] * 1.65).tanh() * fade * 30500.) as i16;
            out.extend(s.to_le_bytes());
        }
    }
    Ok(out)
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn deterministic_stereo() {
        let s = br#"{"frames":24,"mood":"village"}"#;
        let bytes = render(s).unwrap();
        assert_eq!(bytes.len(), 96044);
        assert_eq!(render(s).unwrap(), bytes);
        assert!(bytes[44..].iter().any(|v| *v != 0));
        assert_ne!(render(br#"{"frames":24,"mood":"sad"}"#).unwrap(), bytes);
        assert!(render(br#"{"frames":7201}"#).is_err());
        assert!(render(br#"{"frames":16,"source":10,"sourceFrames":24}"#).is_err());
        let clip =
            render(br#"{"frames":10,"source":10,"sourceFrames":24,"mood":"village"}"#).unwrap();
        assert_eq!(&bytes[44044..76044], &clip[4044..36044]);
    }
}
