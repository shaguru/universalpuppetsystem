//! Motion FX at 24 fps. Keep the finite response in sync with web/dynamics.js.
use crate::rig::EvaluatedPose;
use image::RgbaImage;
use serde::Deserialize;

#[derive(Clone, Copy, Deserialize)]
#[serde(default, deny_unknown_fields)]
pub struct Settings {
    pub spring: bool,
    pub squash: u32,
    pub sway: u32,
    pub settle: u32,
    pub blur: bool,
    pub shutter: u32,
}
impl Default for Settings {
    fn default() -> Self {
        Self {
            spring: false,
            squash: 65,
            sway: 60,
            settle: 16,
            blur: false,
            shutter: 180,
        }
    }
}
impl Settings {
    pub fn valid(self) -> bool {
        self.squash <= 150
            && self.sway <= 150
            && (8..=28).contains(&self.settle)
            && (30..=360).contains(&self.shutter)
    }
}

#[derive(Clone, Copy)]
pub struct Drive {
    root: [f64; 3],
    lift: f64,
    bend: f64,
    tilt: f64,
    walking: f64,
}
impl Drive {
    pub fn new(p: &EvaluatedPose, root: [f64; 3], walking: bool) -> Self {
        let angle = |k: &str| p.local_angles_deg.get(k).copied().unwrap_or_default();
        Self {
            root,
            lift: p.hop_px,
            bend: (angle("leg_lower_l").abs() + angle("leg_lower_r").abs()).min(160.),
            tilt: angle("torso") + angle("hip"),
            walking: if walking { 1. } else { 0. },
        }
    }
    fn velocity(self, prev: Self) -> [f64; 4] {
        let z = self.root[2];
        [
            ((self.root[0] - prev.root[0]) / z).clamp(-90., 90.),
            ((self.root[1] - prev.root[1]) / z - (self.lift - prev.lift)).clamp(-85., 85.),
            (self.bend - prev.bend).clamp(-28., 28.),
            (self.tilt - prev.tilt).clamp(-18., 18.),
        ]
    }
}

// A causal, damped impulse response. Snap to zero at the end of the tail.
// The leg chains start at the hip and remain entirely under the animator's control.
pub fn apply(p: &mut EvaluatedPose, history: &[Drive], fx: Settings, flip: bool, quad: bool) {
    let mut stretch = 0.;
    let mut lean = 0.;
    for (age, w) in history
        .windows(3)
        .rev()
        .take(fx.settle as usize)
        .enumerate()
    {
        let [vx, vy, k, t] = w[2].velocity(w[1]);
        let [px, py, _, pt] = w[1].velocity(w[0]);
        let stop = (w[1].walking - w[2].walking).max(0.);
        let time = age as f64 + 1.;
        let env = (-3.8 * time / fx.settle as f64).exp() * (1. - (time / fx.settle as f64).powi(3));
        let brake = (px.abs() - vx.abs()).max(0.);
        stretch += env
            * (time * 0.84).sin()
            * ((vy - py) * 0.0024 - brake * 0.0016 - k * 0.0013 - stop * 0.105);
        lean += env
            * (time * 0.59).sin()
            * ((vx - px) * if flip { -0.118 } else { 0.118 } - (t - pt) * 0.095 - stop * 2.3);
    }
    let s = (stretch * fx.squash as f64 / 100.).clamp(-0.16, 0.14);
    let l = (lean * fx.sway as f64 / 100.).clamp(-7., 7.);
    if s.abs() + l.abs() < 0.00001 {
        return;
    }
    let bone = if quad { "head_base" } else { "torso" };
    *p.local_angles_deg.entry(bone.into()).or_default() += l;
    if !quad {
        *p.local_angles_deg.entry("head_base".into()).or_default() -= l * 0.28;
    }
    let scale = p.scales.entry(bone.into()).or_insert([1., 1.]);
    let sy = 1. + s * if quad { 0.45 } else { 1. };
    scale[0] /= sy.sqrt();
    scale[1] *= sy;
}

// Interpolate transforms only. A mouth, hand or other discrete replacement
// holds its current drawing throughout the shutter interval.
pub fn interpolate(now: &EvaluatedPose, prev: &EvaluatedPose, u: f64) -> EvaluatedPose {
    let mut p = now.clone();
    for (k, v) in &prev.local_angles_deg {
        let a = p.local_angles_deg.entry(k.clone()).or_default();
        *a += ((v - *a + 180.).rem_euclid(360.) - 180.) * u;
    }
    for (k, a) in &mut p.local_angles_deg {
        if !prev.local_angles_deg.contains_key(k) {
            *a *= 1. - u;
        }
    }
    for k in prev.scales.keys() {
        p.scales.entry(k.clone()).or_insert([1., 1.]);
    }
    for (k, a) in &mut p.scales {
        let b = prev.scales.get(k).unwrap_or(&[1., 1.]);
        for i in 0..2 {
            a[i] += (b[i] - a[i]) * u;
        }
    }
    p.hop_px += (prev.hop_px - now.hop_px) * u;
    p.hip_shift_y += (prev.hip_shift_y - now.hip_shift_y) * u;
    p
}

// Accumulate premultiplied channels to keep edges clean over arbitrary plates.
pub fn expose(
    mut first: RgbaImage,
    samples: impl Iterator<Item = RgbaImage>,
    sums: &mut Vec<[u32; 4]>,
) -> RgbaImage {
    sums.resize((first.width() * first.height()) as usize, [0; 4]);
    for (acc, p) in sums.iter_mut().zip(first.pixels()) {
        let a = p[3] as u32;
        *acc = [p[0] as u32 * a, p[1] as u32 * a, p[2] as u32 * a, a];
    }
    let mut count = 1;
    for frame in samples {
        count += 1;
        for (acc, p) in sums.iter_mut().zip(frame.pixels()) {
            let a = p[3] as u32;
            if a == 0 {
                continue;
            }
            for j in 0..3 {
                acc[j] += p[j] as u32 * a;
            }
            acc[3] += a;
        }
    }
    for (acc, p) in sums.iter().zip(first.pixels_mut()) {
        let a = acc[3];
        if a != 0 {
            for j in 0..3 {
                p[j] = ((acc[j] + a / 2) / a) as u8;
            }
            p[3] = ((a + count / 2) / count) as u8;
        }
    }
    first
}

#[cfg(test)]
mod tests {
    use super::*;
    fn rest() -> EvaluatedPose {
        EvaluatedPose {
            local_angles_deg: Default::default(),
            scales: Default::default(),
            eye: String::new(),
            brow: String::new(),
            mouth: String::new(),
            hand_l: String::new(),
            hand_r: String::new(),
            foreground_arm: None,
            rear_arm: None,
            hop_px: 0.,
            hip_shift_y: 0.,
        }
    }
    #[test]
    fn braking_reverses_then_sleeps() {
        let mut h = Vec::new();
        for x in [0., 40., 80., 120.] {
            h.push(Drive::new(&rest(), [x, 0., 1.], false));
        }
        for i in 0..20 {
            h.push(Drive::new(&rest(), [120., 0., 1.], false));
            let mut p = rest();
            apply(&mut p, &h, Settings::default(), false, false);
            if i == 0 {
                assert!(p.scales["torso"][1] < 1. && p.local_angles_deg["torso"] < 0.);
            }
            if i == 6 {
                assert!(p.local_angles_deg["torso"] > 0.);
            }
            if i > 15 {
                assert!(p.scales.is_empty() && p.local_angles_deg.is_empty());
            }
        }
    }
    #[test]
    fn transparent_exposure() {
        let a = RgbaImage::from_pixel(1, 1, image::Rgba([250, 120, 44, 255]));
        let b = RgbaImage::new(1, 1);
        let result = expose(a, std::iter::once(b), &mut vec![]);
        assert_eq!(result[(0, 0)].0, [250, 120, 44, 128]);
    }
}
