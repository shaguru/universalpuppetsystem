use serde::{Deserialize, Serialize};
use std::collections::HashMap;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CatalogFile {
    pub version: String,
    pub characters: Vec<CatalogEntry>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CatalogEntry {
    pub id: String,
    pub slug: String,
    pub ip: String,
    pub name: String,
    pub subtitle: String,
    pub palette: Vec<String>,
    pub head_to_body_ratio: f64,
    pub views: Vec<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RigFile {
    #[serde(default)]
    pub kind: String,
    pub schema_version: String,
    #[serde(default)]
    pub default_eye: Option<String>,
    pub ip: String,
    pub id: String,
    pub slug: String,
    pub name: String,
    pub subtitle: String,
    pub palette: Vec<String>,
    pub canvas: CanvasSpec,
    pub proportion_metrics: ProportionMetrics,
    #[serde(default)]
    pub props_catalog: Vec<PropCatalogItem>,
    #[serde(default)]
    pub gags_catalog: Vec<GagCatalogItem>,
    pub views: HashMap<String, ViewRig>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CanvasSpec {
    pub width: u32,
    pub height: u32,
    pub ground_y: f64,
    pub outline_px: f64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ProportionMetrics {
    pub head_to_body_ratio: f64,
    pub total_height_px: f64,
    pub leg_chain_px: f64,
    pub arm_chain_px: f64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PropCatalogItem {
    pub key: String,
    pub label: String,
    pub attach_bone: String,
    #[serde(default)]
    pub default_on: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct GagCatalogItem {
    pub key: String,
    pub label: String,
    #[serde(default)]
    pub default_on: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ViewRig {
    pub view: String,
    #[serde(default = "default_facing")]
    pub facing_sign: i32,
    #[serde(default)]
    pub orient_hands: bool,
    pub bones: HashMap<String, BoneSpec>,
    pub switches: HashMap<String, SwitchGroup>,
    #[serde(default)]
    pub gags: HashMap<String, GagSpec>,
    pub draw_order: Vec<String>,
}

fn default_facing() -> i32 {
    1
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BoneSpec {
    pub id: String,
    pub parent: Option<String>,
    pub pivot_canvas: [f64; 2],
    #[serde(default)]
    pub tip_canvas: [f64; 2],
    #[serde(default)]
    pub sole: Vec<[f64; 2]>,
    #[serde(default)]
    pub length: f64,
    #[serde(default)]
    pub rest_angle_deg: f64,
    #[serde(default)]
    pub socket_radius: f64,
    #[serde(default)]
    pub distal_radius: f64,
    pub weld_group: Option<String>,
    #[serde(default)]
    pub is_prop: bool,
    #[serde(default)]
    pub upright: bool,
    #[serde(default = "default_true")]
    pub default_on: bool,
    #[serde(default)]
    pub angle_limits_deg: Option<[f64; 2]>,
    pub sprite: SpriteAsset,
}

fn default_true() -> bool {
    true
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SwitchGroup {
    pub attach_bone: String,
    pub weld_group: Option<String>,
    pub default: String,
    pub variants: HashMap<String, SpriteAsset>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct GagSpec {
    pub key: String,
    pub attach: String,
    pub pivot_canvas: [f64; 2],
    #[serde(default)]
    pub default_on: bool,
    pub sprite: SpriteAsset,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SpriteAsset {
    pub composite: String,
    pub line: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub limb_ink: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub limb_blend: Option<String>,
    pub fill: Option<String>,
    pub bbox: [i32; 4],
    pub pivot_local: [f64; 2],
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PoseMotionLibrary {
    pub version: String,
    pub poses: Vec<PosePreset>,
    pub cycles: Vec<MotionCycle>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PosePreset {
    pub id: String,
    pub name: String,
    pub category: String,
    pub eye: String,
    pub brow: String,
    pub mouth: String,
    pub hand_l: String,
    pub hand_r: String,
    #[serde(default)]
    pub hop_norm: f64,
    #[serde(default)]
    pub crouch_norm: f64,
    #[serde(default)]
    pub foreground_arm: HashMap<String, HashMap<String, String>>,
    #[serde(default)]
    pub overrides: HashMap<String, HashMap<String, HashMap<String, f64>>>,
    pub front: HashMap<String, f64>,
    pub three_quarter: HashMap<String, f64>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct FrontReach {
    pub bend: f64,
    pub reach: f64,
    pub hand: f64,
    pub lift: f64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct MotionCycle {
    #[serde(default)]
    pub samples: Vec<[f64; 12]>,
    pub front_reach: Option<FrontReach>,
    pub hand: Option<String>,
    pub id: String,
    pub name: String,
    pub category: String,
    pub period_sec: f64,
    pub stride_deg: f64,
    pub knee_flex_deg: f64,
    pub arm_swing_deg: f64,
    pub elbow_flex_deg: f64,
    #[serde(default)]
    pub arm_base_deg: f64,
    pub bounce_norm: f64,
    #[serde(default)]
    pub crouch_norm: f64,
    pub torso_lean_deg: f64,
    pub head_bob_deg: f64,
    #[serde(default)]
    pub auto_blink: bool,
    #[serde(default)]
    pub lip_sync_sequence: Vec<String>,
    pub eye: String,
    pub brow: String,
    pub mouth: String,
}

#[derive(Debug, Clone)]
pub struct EvaluatedPose {
    pub local_angles_deg: HashMap<String, f64>,
    pub eye: String,
    pub brow: String,
    pub mouth: String,
    pub hand_l: String,
    pub hand_r: String,
    pub hop_px: f64,
    pub foreground_arm: Option<String>,
    pub rear_arm: Option<String>,
    pub scales: HashMap<String, [f64; 2]>,
    pub hip_shift_y: f64,
}

#[derive(Debug, Clone, Copy)]
pub struct BoneTransform {
    pub scale: [f64; 2],
    pub world_pivot: [f64; 2],
    pub world_angle_rad: f64,
}

pub fn rot_vec(dx: f64, dy: f64, rad: f64) -> [f64; 2] {
    let (s, c) = rad.sin_cos();
    [dx * c + dy * s, -dx * s + dy * c]
}

impl RigFile {
    fn adapt(
        &self,
        view: &str,
        id: &str,
        phase: Option<f64>,
        mut p: EvaluatedPose,
    ) -> EvaluatedPose {
        use std::f64::consts::{PI, TAU};
        let side = view == "three_quarter";
        let t = phase.unwrap_or(0.) * TAU;
        let a = &mut p.local_angles_deg;
        let run = id == "run_hero";
        let step = run || id.starts_with("walk_");
        if let Some(v) = self.views.get(view) {
            let power = if run {
                1.
            } else if step {
                0.70
            } else {
                0.34
            };
            if v.bones.contains_key("tail") {
                let wag = if phase.is_some() {
                    power * (18. * (t - 0.7).sin() + 6. * (2. * t - 1.4).sin())
                } else {
                    0.
                };
                a.insert("tail".into(), wag);
            }
            if v.bones.contains_key("trunk") {
                let swing = if phase.is_some() {
                    power * (23. * (t - 0.47).sin() + 6. * (t * 2. - 1.3).sin())
                } else {
                    0.
                };
                a.insert("trunk".into(), swing);
            }
        }
        if self.kind == "bird" && phase.is_some() && (step || id == "victory_dance") {
            for (k, d) in [("l", -1.), ("r", 1.)] {
                a.insert(format!("arm_upper_{k}"), d * (60. + 43. * (2. * t).sin()));
                a.insert(
                    format!("arm_fore_{k}"),
                    d * (12. + 25. * (2. * t - 0.88).sin()),
                );
                a.insert(format!("hand_{k}"), d * 16. * (2. * t - 1.6).sin());
            }
            p.scales.clear();
            p.foreground_arm = None;
            p.rear_arm = None;
            p.hop_px += 12. * (1. - (2. * t).cos());
        } else if self.kind == "quadruped" {
            let idle = matches!(id, "idle_neutral" | "turnaround" | "idle_breathe");
            let stride = if run {
                32.
            } else if step {
                19.
            } else if idle {
                0.
            } else {
                6.
            };
            let drive = if idle {
                0.
            } else {
                ((a.get("arm_upper_r").unwrap_or(&0.) - a.get("arm_upper_l").unwrap_or(&0.)) / 160.)
                    .clamp(-1., 1.)
            };
            a.insert("hip".into(), 0.);
            a.insert("torso".into(), 0.);
            let nod = if phase.is_some() {
                (2. * t - 0.6).sin() * if step { 5. } else { 2. }
            } else {
                0.
            };
            a.insert(
                "head_base".into(),
                (a.get("head_base").unwrap_or(&0.) * 0.65 + nod).clamp(-23., 23.),
            );
            p.scales.clear();
            p.foreground_arm = None;
            p.rear_arm = None;
            p.hip_shift_y = 0.;
            p.hop_px = if run {
                25. * (t - 0.8).cos().max(0.)
            } else {
                p.hop_px.min(40.)
            };
            for front in [false, true] {
                let (upper, bend, end) = if front {
                    ("arm_upper", "arm_fore", "hand")
                } else {
                    ("leg_upper", "leg_lower", "foot")
                };
                for (k, d) in [("l", -1.), ("r", 1.)] {
                    let phi =
                        t + if !front {
                            0.
                        } else if run {
                            2.5
                        } else if id == "walk_strut" {
                            PI
                        } else {
                            1.76
                        } + if d < 0. {
                            0.
                        } else if run {
                            0.85
                        } else {
                            PI
                        };
                    let lift = if step {
                        phi.cos().max(0.)
                    } else if front {
                        drive.abs() * 0.52
                    } else {
                        0.
                    };
                    let flex = if front { -1. } else { 1. } * lift * if run { 46. } else { 31. };
                    let u = if side {
                        (if phase.is_some() {
                            phi.sin() * stride
                        } else {
                            0.
                        }) - 0.48 * flex
                    } else {
                        d * ((if front { 3. } else { 8. }) + lift * 5.)
                    };
                    let b = if side { flex } else { -d * lift * 8. };
                    a.insert(format!("{upper}_{k}"), u);
                    a.insert(format!("{bend}_{k}"), b);
                    a.insert(format!("{end}_{k}"), -u - b);
                    p.scales.insert(
                        format!("{bend}_{k}"),
                        [1., 1. - lift * if side { 0.15 } else { 0.4 }],
                    );
                }
            }
        }
        p
    }

    pub fn evaluate_static_pose(&self, view: &str, preset: &PosePreset) -> EvaluatedPose {
        let map = if view == "three_quarter" {
            &preset.three_quarter
        } else {
            &preset.front
        };
        let leg_px = self.proportion_metrics.leg_chain_px;
        // Proportion-adaptive damping: ultra-chibi characters (<2.2 heads) gently damp extreme folds by 0.92
        let damp = if self.proportion_metrics.head_to_body_ratio < 2.25 {
            0.92
        } else {
            1.0
        };
        let mut angles = HashMap::new();
        let custom = preset
            .overrides
            .get(&self.ip)
            .and_then(|views| views.get(view));
        for (k, v) in map.iter().chain(custom.into_iter().flatten()) {
            let scale = if k.contains("fore") || k.contains("lower") {
                damp
            } else {
                1.0
            };
            angles.insert(k.clone(), *v * scale);
        }
        self.adapt(
            view,
            &preset.id,
            None,
            EvaluatedPose {
                local_angles_deg: angles,
                scales: HashMap::new(),
                rear_arm: None,
                eye: if matches!(preset.id.as_str(), "idle_neutral" | "turnaround") {
                    self.default_eye
                        .clone()
                        .unwrap_or_else(|| preset.eye.clone())
                } else {
                    preset.eye.clone()
                },
                brow: preset.brow.clone(),
                mouth: preset.mouth.clone(),
                hand_l: preset.hand_l.clone(),
                hand_r: preset.hand_r.clone(),
                hop_px: preset.hop_norm * leg_px,
                foreground_arm: preset
                    .foreground_arm
                    .get(&self.ip)
                    .and_then(|v| v.get(view))
                    .cloned(),
                hip_shift_y: preset.crouch_norm * leg_px,
            },
        )
    }

    pub fn evaluate_cycle(
        &self,
        view: &str,
        cycle: &MotionCycle,
        phase_0_to_1: f64,
    ) -> EvaluatedPose {
        let tau = std::f64::consts::TAU * phase_0_to_1;
        let leg_px = self.proportion_metrics.leg_chain_px;
        // Proportion-adaptive pendulum damping for tall characters vs chibi Vạn Tích
        let ratio = self.proportion_metrics.head_to_body_ratio;
        let swing_scale = (2.6 / ratio).clamp(0.75, 1.08);

        let s = tau.sin();
        let s_opp = (tau + std::f64::consts::PI).sin();
        let grounded = cycle.id.starts_with("walk_")
            || matches!(cycle.id.as_str(), "idle_breathe" | "talk_vietnamese");
        let bounce = if grounded {
            0.0
        } else {
            tau.cos().powi(2) * cycle.bounce_norm * leg_px
        };

        let mut a = HashMap::new();
        a.insert("hip".to_string(), s * 2.5);
        a.insert(
            "torso".to_string(),
            cycle.torso_lean_deg + (tau * 2.0).sin() * 2.2,
        );
        a.insert(
            "head_base".to_string(),
            -cycle.torso_lean_deg * 0.45 + (tau * 2.0 - 0.5).sin() * cycle.head_bob_deg,
        );

        if view == "three_quarter" {
            // True sagittal 3/4 walk/run with backward-only anatomical knee flexion (-deg)!
            let th_l = s * cycle.stride_deg * swing_scale;
            let th_r = s_opp * cycle.stride_deg * swing_scale;
            let lift_l = (tau + 0.6).sin().max(0.0);
            let lift_r = (tau + std::f64::consts::PI + 0.6).sin().max(0.0);
            let kn_l = -(0.22 + 0.78 * lift_l) * cycle.knee_flex_deg;
            let kn_r = -(0.22 + 0.78 * lift_r) * cycle.knee_flex_deg;

            a.insert("leg_upper_l".to_string(), th_l);
            a.insert("leg_lower_l".to_string(), kn_l);
            a.insert("foot_l".to_string(), -th_l * 0.35 - kn_l * 0.35);

            a.insert("leg_upper_r".to_string(), th_r);
            a.insert("leg_lower_r".to_string(), kn_r);
            a.insert("foot_r".to_string(), -th_r * 0.35 - kn_r * 0.35);

            // Counter-swinging arms (opposite to same-side leg!), elbow bends forward (+deg)
            let base = cycle.arm_base_deg;
            let arm_l = base + s_opp * cycle.arm_swing_deg * swing_scale;
            let arm_r = base + s * cycle.arm_swing_deg * swing_scale;
            a.insert("arm_upper_l".to_string(), arm_l);
            a.insert(
                "arm_fore_l".to_string(),
                cycle.elbow_flex_deg * (0.55 + 0.45 * s_opp.max(0.0)),
            );
            a.insert("arm_upper_r".to_string(), arm_r);
            a.insert(
                "arm_fore_r".to_string(),
                cycle.elbow_flex_deg * (0.55 + 0.45 * s.max(0.0)),
            );
        } else {
            // Front-view locomotion: weight shift + alternating knee tuck + outward arm counter-swing
            let lift_l = s.max(0.0);
            let lift_r = s_opp.max(0.0);
            a.insert(
                "leg_upper_l".to_string(),
                -5.0 - lift_l * cycle.stride_deg * 0.35,
            );
            a.insert(
                "leg_lower_l".to_string(),
                lift_l * cycle.knee_flex_deg * 0.45,
            );
            a.insert("foot_l".to_string(), -lift_l * 10.0);

            a.insert(
                "leg_upper_r".to_string(),
                5.0 + lift_r * cycle.stride_deg * 0.35,
            );
            a.insert(
                "leg_lower_r".to_string(),
                -lift_r * cycle.knee_flex_deg * 0.45,
            );
            a.insert("foot_r".to_string(), lift_r * 10.0);

            let base = if cycle.arm_base_deg.abs() > 1.0 {
                cycle.arm_base_deg
            } else {
                20.0
            };
            a.insert(
                "arm_upper_l".to_string(),
                -base - s_opp * cycle.arm_swing_deg * 0.55,
            );
            a.insert("arm_fore_l".to_string(), -cycle.elbow_flex_deg * 0.45);
            a.insert(
                "arm_upper_r".to_string(),
                base + s * cycle.arm_swing_deg * 0.55,
            );
            a.insert("arm_fore_r".to_string(), cycle.elbow_flex_deg * 0.45);
        }

        if grounded || cycle.id == "run_hero" {
            for (side, sign) in [("l", -1.0), ("r", 1.0)] {
                let passing = (-sign * tau.cos()).max(0.0);
                let load = cycle.crouch_norm * 280.0 + cycle.bounce_norm * 145.0 * s * s;
                let flex = load + cycle.knee_flex_deg * passing;
                let front = view == "front";
                let thigh = if front {
                    sign * (5.0 + flex * 0.55)
                } else {
                    -sign * s * cycle.stride_deg * swing_scale + flex * 0.49
                };
                let calf = if front { -sign * flex } else { -flex };
                let foot =
                    -a["hip"] - thigh - calf + passing * if front { sign * 9.0 } else { -14.0 };
                a.insert(format!("leg_upper_{side}"), thigh);
                a.insert(format!("leg_lower_{side}"), calf);
                a.insert(format!("foot_{side}"), foot);
            }
        }
        // Keep this projection in sync with evaluateCycleState in studio/web/app.js.
        let mut scales = HashMap::new();
        let mut rear_arm = None;
        let mut foreground_arm = None;
        if let Some(profile) = cycle.front_reach.as_ref().filter(|_| view == "front") {
            let drive = (tau - 0.50).cos();
            a.insert("torso".into(), -5.0 * drive);
            a.insert("head_base".into(), 3.0 * drive + (2.0 * tau).sin() * 1.5);
            for (side, sign) in [("l", -1.0), ("r", 1.0)] {
                let z = sign * drive;
                let near = z.max(0.0);
                let far = (-z).max(0.0);
                let upper = sign * (38.0 - 23.0 * near - 12.0 * far);
                let fore = -sign
                    * (((profile.bend + profile.reach) * near).min(145.0 - upper.abs())
                        - 7.0 * far);
                a.insert(format!("arm_upper_{side}"), upper);
                a.insert(format!("arm_fore_{side}"), fore - upper);
                a.insert(
                    format!("hand_{side}"),
                    -sign * ((12.0 + profile.hand) * near + 6.0 * far) - fore,
                );
                scales.insert(
                    format!("arm_upper_{side}"),
                    [1.0 + 0.065 * z, 1.0 - 0.22 * near - 0.27 * far],
                );
                scales.insert(
                    format!("arm_fore_{side}"),
                    [1.0 + 0.12 * z, 1.0 - 0.37 * near - 0.28 * far],
                );
                let palm = 1.0 + 0.25 * near - 0.13 * far;
                scales.insert(format!("hand_{side}"), [palm, palm]);
                if z < 0.0 {
                    rear_arm = Some(format!("arm_{side}"));
                }
                let passing = (-sign * tau.cos()).max(0.0);
                let flex = 8.0 + passing * profile.lift;
                let thigh = sign * (7.0 + 0.34 * flex);
                a.insert(format!("leg_upper_{side}"), thigh);
                a.insert(format!("leg_lower_{side}"), -sign * flex);
                a.insert(
                    format!("foot_{side}"),
                    -a["hip"] - thigh + sign * flex + sign * passing * 6.0,
                );
                scales.insert(
                    format!("leg_lower_{side}"),
                    [1.0, 1.0 - passing * profile.lift * 0.008],
                );
            }
        }
        if cycle.id == "victory_dance" {
            if view == "three_quarter" {
                foreground_arm = Some("arm_l".into());
                a.insert("arm_upper_l".into(), 82.0 - 57.0 * s);
                a.insert("arm_fore_l".into(), 34.0 - 6.0 * s);
                a.insert("arm_upper_r".into(), 93.0 + 41.0 * s);
                a.insert("arm_fore_r".into(), 22.0);
            } else {
                foreground_arm = Some(if s < 0.0 { "arm_l" } else { "arm_r" }.into());
                a.insert("arm_upper_l".into(), -86.0 + 46.0 * s);
                a.insert("arm_upper_r".into(), 86.0 + 46.0 * s);
                a.insert("arm_fore_l".into(), -20.0 + 12.0 * s);
                a.insert("arm_fore_r".into(), 20.0 + 12.0 * s);
            }
        }
        let gesture = cycle.hand.as_deref().unwrap_or("hand_open");
        let mut mouth = cycle.mouth.clone();
        if !cycle.lip_sync_sequence.is_empty() {
            let idx = ((phase_0_to_1 * cycle.lip_sync_sequence.len() as f64).floor() as usize)
                % cycle.lip_sync_sequence.len();
            mouth = cycle.lip_sync_sequence[idx].clone();
        }
        let eye = if cycle.auto_blink && phase_0_to_1 > 0.92 {
            "eye_closed".to_string()
        } else {
            if cycle.eye == "eye_open" {
                self.default_eye
                    .clone()
                    .unwrap_or_else(|| cycle.eye.clone())
            } else {
                cycle.eye.clone()
            }
        };

        let mut bounce = bounce;
        if !cycle.samples.is_empty() {
            let n = cycle.samples.len();
            let x = phase_0_to_1.rem_euclid(1.) * n as f64;
            let at = |k: usize| {
                cycle.samples[x as usize % n][k] * (1. - x.fract())
                    + cycle.samples[(x as usize + 1) % n][k] * x.fract()
            };
            for (i, k) in [
                "hip",
                "torso",
                "head_base",
                "arm_upper_l",
                "arm_fore_l",
                "hand_l",
                "arm_upper_r",
                "arm_fore_r",
                "hand_r",
            ]
            .iter()
            .enumerate()
            {
                a.insert(k.to_string(), at(i));
            }
            for (side, sign, k) in [("l", -1., 9), ("r", 1., 10)] {
                let flex = at(k);
                let (thigh, calf) = if view == "front" {
                    (sign * (5. + flex * 0.55), -sign * flex)
                } else {
                    (sign * 5. + flex * 0.49, -flex)
                };
                a.insert(format!("leg_upper_{side}"), thigh);
                a.insert(format!("leg_lower_{side}"), calf);
                a.insert(format!("foot_{side}"), -at(0) - thigh - calf);
            }
            bounce = at(11)
                * leg_px.min(
                    (self.canvas.ground_y - self.proportion_metrics.total_height_px - 12.).max(0.)
                        * 1.75,
                );
        }
        self.adapt(
            view,
            &cycle.id,
            Some(phase_0_to_1),
            EvaluatedPose {
                local_angles_deg: a,
                eye,
                brow: cycle.brow.clone(),
                mouth,
                hand_l: gesture.into(),
                hand_r: gesture.into(),
                hop_px: bounce,
                foreground_arm,
                rear_arm,
                scales,
                hip_shift_y: cycle.crouch_norm * leg_px,
            },
        )
    }
}

pub fn solve_fk(
    rig: &RigFile,
    vr: &ViewRig,
    pose: &EvaluatedPose,
) -> HashMap<String, BoneTransform> {
    let mut solved: HashMap<String, BoneTransform> = HashMap::new();

    fn solve_one(
        id: &str,
        vr: &ViewRig,
        pose: &EvaluatedPose,
        solved: &mut HashMap<String, BoneTransform>,
    ) -> BoneTransform {
        if let Some(t) = solved.get(id) {
            return *t;
        }
        let b = &vr.bones[id];
        let local_rad = pose
            .local_angles_deg
            .get(id)
            .copied()
            .unwrap_or(0.0)
            .to_radians();

        let scale = pose.scales.get(id).copied().unwrap_or([1.0, 1.0]);
        let mut tf = if let Some(ref pid) = b.parent {
            let p_tf = solve_one(pid, vr, pose, solved);
            let p_bone = &vr.bones[pid];
            let dx = b.pivot_canvas[0] - p_bone.pivot_canvas[0];
            let dy = b.pivot_canvas[1] - p_bone.pivot_canvas[1];
            let off = rot_vec(dx * p_tf.scale[0], dy * p_tf.scale[1], p_tf.world_angle_rad);
            BoneTransform {
                scale,
                world_pivot: [p_tf.world_pivot[0] + off[0], p_tf.world_pivot[1] + off[1]],
                world_angle_rad: p_tf.world_angle_rad + local_rad,
            }
        } else {
            BoneTransform {
                scale,
                world_pivot: [
                    b.pivot_canvas[0],
                    b.pivot_canvas[1] + pose.hip_shift_y - pose.hop_px,
                ],
                world_angle_rad: local_rad,
            }
        };
        // Let a held cup or stack of books follow the grip without tipping over.
        if b.is_prop && b.upright {
            let rest = (-32_f64).to_radians();
            tf.world_angle_rad = rest + 0.16 * (tf.world_angle_rad - rest).sin();
        }
        solved.insert(id.to_string(), tf);
        tf
    }

    for id in vr.bones.keys() {
        solve_one(id, vr, pose, &mut solved);
    }

    // Floor-contact lock when not hopping: ensure lowest foot sole touches ground_y!
    let mut max_sole_y = f64::NEG_INFINITY;
    for fid in ["foot_l", "foot_r", "hand_l", "hand_r"] {
        if fid.starts_with("hand") && rig.kind != "quadruped" {
            continue;
        }
        if let (Some(fb), Some(ftf)) = (vr.bones.get(fid), solved.get(fid)) {
            if !fb.sole.is_empty() {
                for [x, y] in &fb.sole {
                    max_sole_y = max_sole_y
                        .max(ftf.world_pivot[1] + rot_vec(*x, *y, ftf.world_angle_rad)[1]);
                }
                continue;
            }
            let dx = fb.tip_canvas[0] - fb.pivot_canvas[0];
            let dy = fb.tip_canvas[1] - fb.pivot_canvas[1];
            let tip_off = rot_vec(dx, dy, ftf.world_angle_rad);
            let sole_y = ftf.world_pivot[1] + tip_off[1];
            if sole_y > max_sole_y {
                max_sole_y = sole_y;
            }
        }
    }
    if max_sole_y.is_finite() {
        let target_sole_y = rig.canvas.ground_y - pose.hop_px;
        let dy_fix = target_sole_y - max_sole_y;
        for tf in solved.values_mut() {
            tf.world_pivot[1] += dy_fix;
        }
    }

    solved
}

#[cfg(test)]
mod motion_tests {
    use super::*;

    #[test]
    fn dance_moves_the_visible_arm_over_the_face() {
        let rig: RigFile =
            serde_json::from_str(include_str!("../../puppets/01_thuy_tinh/rig.json")).unwrap();
        let library: PoseMotionLibrary =
            serde_json::from_str(include_str!("../../pose_motion_library.json")).unwrap();
        let dance = library
            .cycles
            .iter()
            .find(|m| m.id == "victory_dance")
            .unwrap();
        for (view, phase, arm) in [
            ("front", 0.25, "arm_r"),
            ("front", 0.75, "arm_l"),
            ("three_quarter", 0.25, "arm_l"),
            ("three_quarter", 0.75, "arm_l"),
        ] {
            assert_eq!(
                rig.evaluate_cycle(view, dance, phase)
                    .foreground_arm
                    .as_deref(),
                Some(arm)
            );
        }
    }

    #[test]
    fn approaching_hand_grows_and_remains_on_projected_cuff() {
        let rig: RigFile =
            serde_json::from_str(include_str!("../../puppets/mla_11_suk_ho/rig.json")).unwrap();
        let library: PoseMotionLibrary =
            serde_json::from_str(include_str!("../../pose_motion_library.json")).unwrap();
        let vr = &rig.views["front"];
        for cycle in library.cycles.iter().filter(|m| m.front_reach.is_some()) {
            for (phase, side, back) in [(0.0, "r", "arm_l"), (0.5, "l", "arm_r")] {
                let p = rig.evaluate_cycle("front", cycle, phase);
                let t = solve_fk(&rig, vr, &p);
                assert_eq!(p.rear_arm.as_deref(), Some(back));
                let arm = format!("arm_fore_{side}");
                let bone = &vr.bones[&arm];
                let elbow = t[&arm];
                let wrist = t[&format!("hand_{side}")];
                assert!(elbow.scale[1] < 0.8 && wrist.scale[0] > 1.15);
                let tip = rot_vec(
                    0.0,
                    (bone.tip_canvas[1] - bone.pivot_canvas[1]) * elbow.scale[1],
                    elbow.world_angle_rad,
                );
                for i in 0..2 {
                    assert!((wrist.world_pivot[i] - elbow.world_pivot[i] - tip[i]).abs() < 0.001);
                }
            }
            assert!(rig
                .evaluate_cycle("three_quarter", cycle, 0.0)
                .scales
                .is_empty());
        }
    }
}
