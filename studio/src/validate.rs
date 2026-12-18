use crate::rig::{RigFile, SpriteAsset};
use serde::Serialize;
use std::path::Path;

#[derive(Debug, Clone, Serialize)]
pub struct JointCheckResult {
    pub joint_name: String,
    pub parent_bone: String,
    pub child_bone: String,
    pub pivot_drift_px: f64,
    pub parent_distal_r: f64,
    pub child_proximal_r: f64,
    pub radius_mismatch_px: f64,
    pub two_pass_welded: bool,
    pub overlap_px: usize,
    pub registration_ok: bool,
    pub attachment_only: bool,
    pub passed: bool,
}

#[derive(Debug, Clone, Serialize)]
pub struct ViewValidationReport {
    pub view: String,
    pub bone_count: usize,
    pub switch_variant_count: usize,
    pub missing_files: Vec<String>,
    pub joint_checks: Vec<JointCheckResult>,
    pub max_pivot_drift_px: f64,
    pub max_radius_mismatch_px: f64,
    pub passed: bool,
}

#[derive(Debug, Clone, Serialize)]
pub struct CharacterValidationReport {
    pub slug: String,
    pub ip: String,
    pub name: String,
    pub head_to_body_ratio: f64,
    pub views: Vec<ViewValidationReport>,
    pub passed: bool,
}

#[derive(Debug, Clone, Serialize)]
pub struct GlobalValidationSummary {
    pub total_characters: usize,
    pub total_views: usize,
    pub total_joints_checked: usize,
    pub all_passed: bool,
    pub reports: Vec<CharacterValidationReport>,
}

fn check_sprite_files(view_dir: &Path, asset: &SpriteAsset, missing: &mut Vec<String>) {
    let comp = view_dir.join(&asset.composite);
    if !comp.exists() {
        missing.push(asset.composite.clone());
    }
    if let Some(ref l) = asset.line {
        if !view_dir.join(l).exists() {
            missing.push(l.clone());
        }
    }
    for name in [&asset.limb_ink, &asset.limb_blend].into_iter().flatten() {
        if !view_dir.join(name).exists() {
            missing.push(name.clone());
        }
    }
    if let Some(ref f) = asset.fill {
        if !view_dir.join(f).exists() {
            missing.push(f.clone());
        }
    }
}

// Count actual opaque pixels shared at the joint, in registered canvas space.
// Shoulder and hip roots can sit on a garment edge, so test the intersection
// of the two masks instead of sampling only the center of the parent.
fn overlap(dir: &Path, a: &SpriteAsset, b: &SpriteAsset, center: [f64; 2], radius: f64) -> usize {
    let load = |sp: &SpriteAsset| {
        let img = image::open(dir.join(sp.fill.as_ref()?)).ok()?.into_rgba8();
        (img.dimensions() == (sp.bbox[2] as u32, sp.bbox[3] as u32)).then_some(img)
    };
    let (Some(parent), Some(child)) = (load(a), load(b)) else {
        return 0;
    };
    let opaque = |im: &image::RgbaImage, sp: &SpriteAsset, x: i32, y: i32| {
        im.get_pixel_checked((x - sp.bbox[0]) as u32, (y - sp.bbox[1]) as u32)
            .is_some_and(|p| p[3] >= 230)
    };
    let mut count = 0;
    let r = radius.ceil() as i32;
    for i in -r..=r {
        for j in -r..=r {
            if (i * i + j * j) as f64 > radius * radius {
                continue;
            }
            let (x, y) = (center[0].round() as i32 + i, center[1].round() as i32 + j);
            if opaque(&parent, a, x, y) && opaque(&child, b, x, y) {
                count += 1;
            }
        }
    }
    count
}

fn registered(sp: &SpriteAsset, pivot: [f64; 2]) -> bool {
    (0..2).all(|i| (sp.bbox[i] as f64 + sp.pivot_local[i] - pivot[i]).abs() <= 0.5)
}

pub fn validate_character(rig: &RigFile, char_dir: &Path) -> CharacterValidationReport {
    let mut view_reports = Vec::new();
    let mut concentric_pairs = vec![
        ("Waist Socket", "hip", "torso", false),
        ("Neck Socket", "torso", "head_base", true),
        ("Left Shoulder", "torso", "arm_upper_l", false),
        ("Right Shoulder", "torso", "arm_upper_r", false),
        ("Left Hip", "hip", "leg_upper_l", false),
        ("Right Hip", "hip", "leg_upper_r", false),
        ("Left Elbow", "arm_upper_l", "arm_fore_l", true),
        ("Left Wrist", "arm_fore_l", "hand_l", true),
        ("Right Elbow", "arm_upper_r", "arm_fore_r", true),
        ("Right Wrist", "arm_fore_r", "hand_r", true),
        ("Left Knee", "leg_upper_l", "leg_lower_l", true),
        ("Left Ankle", "leg_lower_l", "foot_l", true),
        ("Right Knee", "leg_upper_r", "leg_lower_r", true),
        ("Right Ankle", "leg_lower_r", "foot_r", true),
    ];

    if matches!(rig.kind.as_str(),"bird"|"quadruped") {
        concentric_pairs.push(("Tail socket","hip","tail",false));
        if rig.slug.contains("_voi_"){concentric_pairs.push(("Trunk socket","head_base","trunk",false))}
    }
    for view_name in ["front", "three_quarter"] {
        if let Some(vr) = rig.views.get(view_name) {
            let vdir = char_dir.join(view_name);
            let mut missing = Vec::new();
            for b in vr.bones.values() {
                check_sprite_files(&vdir, &b.sprite, &mut missing);
            }
            let mut sw_count = 0usize;
            for sw in vr.switches.values() {
                for var in sw.variants.values() {
                    sw_count += 1;
                    check_sprite_files(&vdir, var, &mut missing);
                }
            }
            for g in vr.gags.values() {
                check_sprite_files(&vdir, &g.sprite, &mut missing);
            }

            let mut jchecks = Vec::new();
            let mut max_drift = 0.0f64;
            let mut max_rmis = 0.0f64;

            for &(jlabel, pid, cid, use_parent_tip) in &concentric_pairs {
                if let (Some(pb), Some(cb)) = (vr.bones.get(pid), vr.bones.get(cid)) {
                    let branch = cid.contains("_upper_") || matches!(cid,"trunk"|"tail");
                    let anchor = if branch {
                        [
                            cb.sprite.bbox[0] as f64 + cb.sprite.pivot_local[0],
                            cb.sprite.bbox[1] as f64 + cb.sprite.pivot_local[1],
                        ]
                    } else if use_parent_tip {
                        pb.tip_canvas
                    } else {
                        pb.pivot_canvas
                    };
                    let drift = ((anchor[0] - cb.pivot_canvas[0]).powi(2)
                        + (anchor[1] - cb.pivot_canvas[1]).powi(2))
                    .sqrt();
                    let pr = if branch {
                        cb.socket_radius
                    } else {
                        pb.distal_radius
                    };
                    let cr = cb.socket_radius;
                    let rmis = (pr - cr).abs();
                    if drift > max_drift {
                        max_drift = drift;
                    }
                    if rmis > max_rmis {
                        max_rmis = rmis;
                    }
                    let welded = pb.sprite.line.is_some()
                        && pb.sprite.fill.is_some()
                        && cb.sprite.line.is_some()
                        && cb.sprite.fill.is_some();
                    let attachment_only = branch || pid == "hip" || pid == "torso";
                    let mut registration_ok = cb.parent.as_deref() == Some(pid)
                        && registered(&cb.sprite, cb.pivot_canvas)
                        && registered(&pb.sprite, pb.pivot_canvas)
                        && vr.draw_order.iter().any(|t| t == pid)
                        && vr.draw_order.iter().any(|t| t == cid);
                    if cb.sprite.limb_blend.is_some() || cb.sprite.limb_ink.is_some() {
                        let index = |s: &str| vr.draw_order.iter().position(|t| t == s);
                        let layers = [
                            index(&format!("ink:{pid}")),
                            index(&format!("ink:{cid}")),
                            index(&format!("base:{cid}")),
                        ];
                        registration_ok &= cb.sprite.limb_blend.is_some()
                            && cb.sprite.limb_ink.is_some()
                            && layers.iter().all(Option::is_some)
                            && layers[0] < layers[1]
                            && layers[1] < layers[2]
                            && layers[2] < index(pid)
                            && layers[2] < index(cid);
                    }
                    let mut pixels = overlap(&vdir, &pb.sprite, &cb.sprite, cb.pivot_canvas, cr);
                    if cid.starts_with("hand_") {
                        if let Some(sw) = vr.switches.get(cid) {
                            registration_ok &=
                                sw.attach_bone == cid && sw.variants.contains_key(&sw.default);
                            for key in ["hand_open", "hand_grip", "hand_point", "hand_fist"] {
                                if let Some(sp) = sw.variants.get(key) {
                                    registration_ok &=
                                        registered(sp, cb.pivot_canvas) && sp.line.is_some();
                                    pixels = pixels.min(overlap(
                                        &vdir,
                                        &pb.sprite,
                                        sp,
                                        cb.pivot_canvas,
                                        cr,
                                    ));
                                } else {
                                    registration_ok = false;
                                }
                            }
                        } else {
                            registration_ok = false;
                        }
                    }
                    let group_ok = if attachment_only {
                        true
                    } else {
                        let group = &cb.weld_group;
                        let indices: Vec<_> = vr
                            .draw_order
                            .iter()
                            .enumerate()
                            .filter(|(_, id)| {
                                vr.bones.get(*id).is_some_and(|b| &b.weld_group == group)
                            })
                            .map(|(i, _)| i)
                            .collect();
                        group.is_some()
                            && &pb.weld_group == group
                            && indices.len() == 3
                            && indices[2] - indices[0] == 2
                    };
                    let area = std::f64::consts::PI * cr * cr;
                    let ok = drift <= 0.5
                        && rmis <= 0.5
                        && cr > 0.0
                        && welded
                        && group_ok
                        && registration_ok
                        && pixels as f64 >= area * if attachment_only { 0.05 } else { 0.75 };
                    jchecks.push(JointCheckResult {
                        joint_name: jlabel.to_string(),
                        parent_bone: pid.to_string(),
                        child_bone: cid.to_string(),
                        pivot_drift_px: (drift * 1000.0).round() / 1000.0,
                        parent_distal_r: pr,
                        child_proximal_r: cr,
                        radius_mismatch_px: (rmis * 1000.0).round() / 1000.0,
                        two_pass_welded: welded && group_ok && !attachment_only,
                        overlap_px: pixels,
                        registration_ok,
                        attachment_only,
                        passed: ok,
                    });
                }
            }

            let v_ok = jchecks.len() == concentric_pairs.len()
                && missing.is_empty()
                && jchecks.iter().all(|j| j.passed);
            view_reports.push(ViewValidationReport {
                view: view_name.to_string(),
                bone_count: vr.bones.len(),
                switch_variant_count: sw_count,
                missing_files: missing,
                joint_checks: jchecks,
                max_pivot_drift_px: max_drift,
                max_radius_mismatch_px: max_rmis,
                passed: v_ok,
            });
        }
    }

    let all_ok = view_reports.len() == 2 && view_reports.iter().all(|v| v.passed);
    CharacterValidationReport {
        slug: rig.slug.clone(),
        ip: rig.ip.clone(),
        name: rig.name.clone(),
        head_to_body_ratio: rig.proportion_metrics.head_to_body_ratio,
        views: view_reports,
        passed: all_ok,
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    fn example() -> (RigFile, std::path::PathBuf) {
        let dir = Path::new(env!("CARGO_MANIFEST_DIR")).join("../puppets/01_thuy_tinh");
        let rig = serde_json::from_slice(&std::fs::read(dir.join("rig.json")).unwrap()).unwrap();
        (rig, dir)
    }

    #[test]
    fn rejects_missing_shoulder_underlay() {
        let (mut rig, dir) = example();
        rig.views
            .get_mut("front")
            .unwrap()
            .draw_order
            .retain(|t| t != "base:arm_upper_r");
        assert!(!validate_character(&rig, &dir).passed);
    }

    #[test]
    fn detects_broken_draw_group() {
        let (mut rig, dir) = example();
        assert!(validate_character(&rig, &dir).passed);
        rig.views
            .get_mut("front")
            .unwrap()
            .bones
            .get_mut("hand_l")
            .unwrap()
            .weld_group = None;
        assert!(!validate_character(&rig, &dir).passed);
    }

    #[test]
    fn rejects_wrong_pixels_with_matching_pivots_and_radii() {
        let (mut rig, dir) = example();
        let vr = rig.views.get_mut("front").unwrap();
        let other = vr.bones["head_base"].sprite.fill.clone();
        vr.bones.get_mut("arm_fore_l").unwrap().sprite.fill = other;
        assert!(!validate_character(&rig, &dir).passed);
    }

    #[test]
    fn rejects_missing_view_or_bone() {
        let (mut rig, dir) = example();
        rig.views.remove("three_quarter");
        assert!(!validate_character(&rig, &dir).passed);
        let (mut rig, dir) = example();
        rig.views.get_mut("front").unwrap().bones.remove("foot_r");
        assert!(!validate_character(&rig, &dir).passed);
    }
}
