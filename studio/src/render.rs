use crate::rig::{solve_fk, BoneTransform, EvaluatedPose, RigFile, SpriteAsset};
use image::{Rgba, RgbaImage};
use std::collections::HashMap;
use std::path::Path;

pub struct SpriteCache {
    map: HashMap<String, RgbaImage>,
}

impl SpriteCache {
    pub fn new() -> Self {
        Self {
            map: HashMap::new(),
        }
    }

    pub fn load(&mut self, path: &Path) -> Option<&RgbaImage> {
        let key = path.to_string_lossy().to_string();
        if !self.map.contains_key(&key) {
            let img = image::open(path).ok()?.to_rgba8();
            self.map.insert(key.clone(), img);
        }
        self.map.get(&key)
    }
}

fn composite_over(dst: &mut Rgba<u8>, sr_pm: f32, sg_pm: f32, sb_pm: f32, sa: f32) {
    if sa <= 0.001 {
        return;
    }
    let da = dst[3] as f32 / 255.0;
    let dr_pm = (dst[0] as f32 / 255.0) * da;
    let dg_pm = (dst[1] as f32 / 255.0) * da;
    let db_pm = (dst[2] as f32 / 255.0) * da;

    let inv = 1.0 - sa;
    let oa = sa + da * inv;
    if oa <= 1e-5 {
        return;
    }
    let or_c = ((sr_pm + dr_pm * inv) / oa * 255.0).clamp(0.0, 255.0) as u8;
    let og_c = ((sg_pm + dg_pm * inv) / oa * 255.0).clamp(0.0, 255.0) as u8;
    let ob_c = ((sb_pm + db_pm * inv) / oa * 255.0).clamp(0.0, 255.0) as u8;
    let oa_c = (oa * 255.0).clamp(0.0, 255.0) as u8;
    *dst = Rgba([or_c, og_c, ob_c, oa_c]);
}

pub fn blit_rotated(
    canvas: &mut RgbaImage,
    sprite: &RgbaImage,
    pivot_local: [f64; 2],
    world_pivot: [f64; 2],
    angle_rad: f64,
    scale: [f64; 2],
) {
    let sw = sprite.width() as f64;
    let sh = sprite.height() as f64;
    let (sa, ca) = angle_rad.sin_cos();

    // Forward-map 4 corners to find exact tight destination AABB
    let corners = [
        (-pivot_local[0], -pivot_local[1]),
        (sw - pivot_local[0], -pivot_local[1]),
        (sw - pivot_local[0], sh - pivot_local[1]),
        (-pivot_local[0], sh - pivot_local[1]),
    ];
    let mut min_x = f64::INFINITY;
    let mut max_x = f64::NEG_INFINITY;
    let mut min_y = f64::INFINITY;
    let mut max_y = f64::NEG_INFINITY;
    for (lx, ly) in corners {
        let (lx, ly) = (lx * scale[0], ly * scale[1]);
        let wx = world_pivot[0] + lx * ca + ly * sa;
        let wy = world_pivot[1] - lx * sa + ly * ca;
        min_x = min_x.min(wx);
        max_x = max_x.max(wx);
        min_y = min_y.min(wy);
        max_y = max_y.max(wy);
    }

    let x0 = (min_x.floor() as i32 - 1).max(0);
    let y0 = (min_y.floor() as i32 - 1).max(0);
    let x1 = (max_x.ceil() as i32 + 1).min(canvas.width() as i32 - 1);
    let y1 = (max_y.ceil() as i32 + 1).min(canvas.height() as i32 - 1);

    let sw_i = sprite.width() as i32;
    let sh_i = sprite.height() as i32;

    for y in y0..=y1 {
        let dy = y as f64 - world_pivot[1];
        for x in x0..=x1 {
            let dx = x as f64 - world_pivot[0];
            let u = pivot_local[0] + (dx * ca - dy * sa) / scale[0];
            let v = pivot_local[1] + (dx * sa + dy * ca) / scale[1];
            if u < -0.5 || v < -0.5 || u > sw - 0.5 || v > sh - 0.5 {
                continue;
            }
            let uf = u.floor();
            let vf = v.floor();
            let tx = (u - uf) as f32;
            let ty = (v - vf) as f32;
            let iu = uf as i32;
            let iv = vf as i32;

            let sample_pm = |sx: i32, sy: i32| -> (f32, f32, f32, f32) {
                if sx < 0 || sy < 0 || sx >= sw_i || sy >= sh_i {
                    return (0.0, 0.0, 0.0, 0.0);
                }
                let p = sprite.get_pixel(sx as u32, sy as u32);
                let a = p[3] as f32 / 255.0;
                (
                    (p[0] as f32 / 255.0) * a,
                    (p[1] as f32 / 255.0) * a,
                    (p[2] as f32 / 255.0) * a,
                    a,
                )
            };

            let p00 = sample_pm(iu, iv);
            let p10 = sample_pm(iu + 1, iv);
            let p01 = sample_pm(iu, iv + 1);
            let p11 = sample_pm(iu + 1, iv + 1);

            let w00 = (1.0 - tx) * (1.0 - ty);
            let w10 = tx * (1.0 - ty);
            let w01 = (1.0 - tx) * ty;
            let w11 = tx * ty;

            let sa_val = p00.3 * w00 + p10.3 * w10 + p01.3 * w01 + p11.3 * w11;
            if sa_val > 0.002 {
                let sr = p00.0 * w00 + p10.0 * w10 + p01.0 * w01 + p11.0 * w11;
                let sg = p00.1 * w00 + p10.1 * w10 + p01.1 * w01 + p11.1 * w11;
                let sb = p00.2 * w00 + p10.2 * w10 + p01.2 * w01 + p11.2 * w11;
                let dst = canvas.get_pixel_mut(x as u32, y as u32);
                composite_over(dst, sr, sg, sb, sa_val);
            }
        }
    }
}

fn draw_ground_shadow(canvas: &mut RgbaImage, cx: f64, ground_y: f64, rx: f64, ry: f64) {
    let x0 = ((cx - rx - 2.0).floor() as i32).max(0);
    let x1 = ((cx + rx + 2.0).ceil() as i32).min(canvas.width() as i32 - 1);
    let y0 = ((ground_y - ry - 2.0).floor() as i32).max(0);
    let y1 = ((ground_y + ry + 2.0).ceil() as i32).min(canvas.height() as i32 - 1);
    for y in y0..=y1 {
        for x in x0..=x1 {
            let nx = (x as f64 - cx) / rx;
            let ny = (y as f64 - ground_y) / ry;
            let d2 = nx * nx + ny * ny;
            if d2 < 1.0 {
                let a = ((1.0 - d2) as f32) * 0.28;
                let dst = canvas.get_pixel_mut(x as u32, y as u32);
                composite_over(dst, 0.0, 0.0, 0.0, a);
            }
        }
    }
}

fn draw_circle_outline(canvas: &mut RgbaImage, cx: f64, cy: f64, r: f64, col: [u8; 4]) {
    if r < 1.0 {
        return;
    }
    let steps = (r * 7.0).ceil() as usize;
    for i in 0..steps {
        let ang = std::f64::consts::TAU * (i as f64) / (steps as f64);
        let px = (cx + r * ang.cos()).round() as i32;
        let py = (cy + r * ang.sin()).round() as i32;
        for oy in -1..=1 {
            for ox in -1..=1 {
                let xx = px + ox;
                let yy = py + oy;
                if xx >= 0 && yy >= 0 && xx < canvas.width() as i32 && yy < canvas.height() as i32 {
                    let dst = canvas.get_pixel_mut(xx as u32, yy as u32);
                    let a = col[3] as f32 / 255.0;
                    composite_over(
                        dst,
                        (col[0] as f32 / 255.0) * a,
                        (col[1] as f32 / 255.0) * a,
                        (col[2] as f32 / 255.0) * a,
                        a,
                    );
                }
            }
        }
    }
}

struct DrawItem<'a> {
    weld_group: Option<String>,
    asset: &'a SpriteAsset,
    tf: BoneTransform,
}

pub fn render_character_pose(
    rig: &RigFile,
    view: &str,
    pose: &EvaluatedPose,
    char_dir: &Path,
    cache: &mut SpriteCache,
    welded_mode: bool,
    xray: bool,
) -> RgbaImage {
    render_at(rig,view,pose,char_dir,cache,welded_mode,xray,[0.,0.,1.])
}

pub fn render_at(
    rig:&RigFile, view:&str, pose:&EvaluatedPose, char_dir:&Path, cache:&mut SpriteCache,
    welded_mode:bool, xray:bool, offset:[f64;3],
)->RgbaImage {
    let mut canvas = RgbaImage::new(rig.canvas.width, rig.canvas.height);
    let vr = match rig.views.get(view) {
        Some(v) => v,
        None => return canvas,
    };
    let vdir = char_dir.join(view);
    let mut tfs = solve_fk(rig, vr, pose);
    let [dx,dy,zoom]=offset;
    let cx=rig.canvas.width as f64*0.5;
    let ground=rig.canvas.ground_y;
    if offset!=[0.,0.,1.] {
        for tf in tfs.values_mut() {
            tf.world_pivot[0]=cx+dx+(tf.world_pivot[0]-cx)*zoom;
            tf.world_pivot[1]=ground+dy+(tf.world_pivot[1]-ground)*zoom;
            tf.scale[0]*=zoom;
            tf.scale[1]*=zoom;
        }
    }

    let sh_scale = (1.0 - pose.hop_px / 350.0).clamp(0.50, 1.0);
    draw_ground_shadow(
        &mut canvas,
        cx + dx,
        ground + dy + 4.0 * zoom,
        145.0 * sh_scale * zoom,
        20.0 * sh_scale * zoom,
    );

    // A prepainted silhouette joins the shoulder to the body. Keep the
    // original group order for color, cuffs and overlapping forearms.
    let mut underlays = HashMap::new();
    let mut split = HashMap::new();
    let mut bases = HashMap::new();
    if welded_mode {
        for id in vr.draw_order.iter().filter_map(|s| s.strip_prefix("ink:")) {
            let Some(bone) = vr.bones.get(id) else {
                continue;
            };
            let a = &bone.sprite;
            if let (Some(line), Some(fill)) = (&a.line, &a.fill) {
                let mut ink = a.clone();
                ink.composite = line.clone();
                ink.line = None;
                ink.fill = None;
                let mut base = ink.clone();
                base.composite = fill.clone();
                bases.insert(id, base);
                underlays.insert(id, ink);
                let mut color = a.clone();
                color.composite = fill.clone();
                color.line = a.limb_ink.clone();
                color.fill = a.limb_blend.clone().or_else(|| a.fill.clone());
                split.insert(id, color);
            }
        }
    }
    let mut items: Vec<DrawItem> = Vec::new();
    let mut order: Vec<_> = vr.draw_order.iter().collect();
    let layer = |id: &str| {
        let b = vr.bones.get(id)?;
        if b.is_prop {
            vr.bones.get(b.parent.as_ref()?)?.weld_group.as_ref()
        } else {
            b.weld_group.as_ref()
        }
    };
    if let Some(group) = &pose.rear_arm {
        let mut behind = Vec::new();
        order.retain(|token| {
            if layer(token) == Some(group) {
                behind.push(*token);
                false
            } else {
                true
            }
        });
        let at = order
            .iter()
            .position(|t| matches!(t.as_str(), "hip" | "torso"))
            .unwrap_or(0);
        order.splice(at..at, behind);
    }
    if let Some(group) = &pose.foreground_arm {
        order.sort_by_key(|token| layer(token) == Some(group));
    }
    // Match the browser's sleeve, accessory and fingers depth ordering.
    let carried: Vec<_> = order
        .iter()
        .copied()
        .filter(|k| {
            vr.bones
                .get(*k)
                .is_some_and(|b| b.upright && b.is_prop && b.default_on)
        })
        .collect();
    for key in carried {
        if let Some(group) = layer(key) {
            order.retain(|t| *t != key);
            if let Some(end) = order.iter().rposition(|id| {
                vr.bones.get(*id).and_then(|b| b.weld_group.as_ref()) == Some(group)
            }) {
                order.insert(end + 1, key);
            }
        }
    }
    for token in order {
        if let Some(id) = token.strip_prefix("ink:") {
            if let (Some(asset), Some(tf)) = (underlays.get(id), tfs.get(id)) {
                items.push(DrawItem {
                    weld_group: None,
                    asset,
                    tf: *tf,
                });
            }
        } else if let Some(id) = token.strip_prefix("base:") {
            if let (Some(asset), Some(tf)) = (bases.get(id), tfs.get(id)) {
                items.push(DrawItem {
                    weld_group: None,
                    asset,
                    tf: *tf,
                });
            }
        } else if let Some(sname) = token.strip_prefix("switch:") {
            if let Some(sw) = vr.switches.get(sname) {
                let chosen = match sname {
                    "eye" => &pose.eye,
                    "brow" => &pose.brow,
                    "mouth" => &pose.mouth,
                    _ => &sw.default,
                };
                let asset = sw
                    .variants
                    .get(chosen)
                    .or_else(|| sw.variants.get(&sw.default));
                if let (Some(a), Some(tf)) = (asset, tfs.get(&sw.attach_bone)) {
                    items.push(DrawItem {
                        weld_group: sw.weld_group.clone(),
                        asset: a,
                        tf: *tf,
                    });
                }
            }
        } else if let Some(gname) = token.strip_prefix("gag:") {
            if let Some(g) = vr.gags.get(gname) {
                if !g.default_on {
                    continue;
                }
                let tf = if g.attach == "head_base" {
                    tfs.get("head_base").copied().unwrap_or(BoneTransform {
                        scale: [1.0, 1.0],
                        world_pivot: g.pivot_canvas,
                        world_angle_rad: 0.0,
                    })
                } else {
                    BoneTransform {
                        scale: [1.0, 1.0],
                        world_pivot: g.pivot_canvas,
                        world_angle_rad: 0.0,
                    }
                };
                items.push(DrawItem {
                    weld_group: None,
                    asset: &g.sprite,
                    tf,
                });
            }
        } else if let Some(b) = vr.bones.get(token) {
            if b.is_prop && !b.default_on {
                continue;
            }
            let asset = if token == "hand_l" || token == "hand_r" {
                let near = token == "hand_l";
                let x = tfs[token].world_angle_rad.sin();
                let cross = if near { x } else { -x };
                let threshold = if view == "three_quarter" && near {
                    -0.66
                } else {
                    0.42
                };
                let opposite = if near { "hand_r" } else { "hand_l" };
                let source = if vr.orient_hands && cross > threshold {
                    opposite
                } else {
                    token.as_str()
                };
                let key = if near { &pose.hand_l } else { &pose.hand_r };
                vr.switches
                    .get(source)
                    .and_then(|sw| sw.variants.get(key))
                    .unwrap_or(&b.sprite)
            } else {
                split.get(token.as_str()).unwrap_or(&b.sprite)
            };
            if let Some(tf) = tfs.get(token) {
                items.push(DrawItem {
                    weld_group: b.weld_group.clone(),
                    asset,
                    tf: *tf,
                });
                if b.is_prop && b.upright {
                    if let Some(hand) = b.parent.as_deref() {
                        let palm = tfs[hand];
                        let near = hand == "hand_l";
                        let cross = palm.world_angle_rad.sin() * if near { 1. } else { -1. };
                        let limit = if view == "three_quarter" && near {
                            -0.66
                        } else {
                            0.42
                        };
                        let id = if vr.orient_hands && cross > limit {
                            if near {
                                "hand_r"
                            } else {
                                "hand_l"
                            }
                        } else {
                            hand
                        };
                        if let Some(grip) = vr
                            .switches
                            .get(id)
                            .and_then(|s| s.variants.get("hand_grip"))
                        {
                            items.push(DrawItem {
                                weld_group: None,
                                asset: grip,
                                tf: palm,
                            });
                        }
                    }
                }
            }
        }
    }

    let mut idx = 0;
    while idx < items.len() {
        if welded_mode && items[idx].weld_group.is_some() {
            let wg = items[idx].weld_group.clone();
            let mut end = idx + 1;
            while end < items.len() && items[end].weld_group == wg {
                end += 1;
            }
            // Pass 1: Outer Ink Silhouette for welded chain
            for k in idx..end {
                let it = &items[k];
                let fname = it.asset.line.as_ref().unwrap_or(&it.asset.composite);
                if let Some(sp) = cache.load(&vdir.join(fname)) {
                    blit_rotated(
                        &mut canvas,
                        sp,
                        it.asset.pivot_local,
                        it.tf.world_pivot,
                        it.tf.world_angle_rad,
                        it.tf.scale,
                    );
                }
            }
            // Pass 2: Interior Cel Fill welding internal joint caps seamlessly
            for k in idx..end {
                let it = &items[k];
                let fname = it.asset.fill.as_ref().unwrap_or(&it.asset.composite);
                if let Some(sp) = cache.load(&vdir.join(fname)) {
                    blit_rotated(
                        &mut canvas,
                        sp,
                        it.asset.pivot_local,
                        it.tf.world_pivot,
                        it.tf.world_angle_rad,
                        it.tf.scale,
                    );
                }
            }
            idx = end;
        } else {
            let it = &items[idx];
            if welded_mode && it.asset.line.is_some() && it.asset.fill.is_some() {
                if let Some(sp) = cache.load(&vdir.join(it.asset.line.as_ref().unwrap())) {
                    blit_rotated(
                        &mut canvas,
                        sp,
                        it.asset.pivot_local,
                        it.tf.world_pivot,
                        it.tf.world_angle_rad,
                        it.tf.scale,
                    );
                }
                if let Some(sp) = cache.load(&vdir.join(it.asset.fill.as_ref().unwrap())) {
                    blit_rotated(
                        &mut canvas,
                        sp,
                        it.asset.pivot_local,
                        it.tf.world_pivot,
                        it.tf.world_angle_rad,
                        it.tf.scale,
                    );
                }
            } else if let Some(sp) = cache.load(&vdir.join(&it.asset.composite)) {
                blit_rotated(
                    &mut canvas,
                    sp,
                    it.asset.pivot_local,
                    it.tf.world_pivot,
                    it.tf.world_angle_rad,
                    it.tf.scale,
                );
            }
            idx += 1;
        }
    }

    if xray {
        for (bid, b) in &vr.bones {
            if b.socket_radius > 1.0 {
                if let Some(tf) = tfs.get(bid) {
                    draw_circle_outline(
                        &mut canvas,
                        tf.world_pivot[0],
                        tf.world_pivot[1],
                        b.socket_radius,
                        [0, 240, 190, 230],
                    );
                    draw_circle_outline(
                        &mut canvas,
                        tf.world_pivot[0],
                        tf.world_pivot[1],
                        4.0,
                        [255, 70, 95, 255],
                    );
                }
            }
        }
    }

    canvas
}

pub fn compose_grid(
    tiles: &[RgbaImage],
    cols: u32,
    tile_w: u32,
    tile_h: u32,
    bg: [u8; 4],
) -> RgbaImage {
    let rows = ((tiles.len() as u32) + cols - 1) / cols.max(1);
    let mut sheet = RgbaImage::from_pixel(cols * tile_w, rows.max(1) * tile_h, Rgba(bg));
    // Floor baseline guide per row
    for r in 0..rows {
        let gy = r * tile_h + ((tile_h as f64 * 0.865) as u32);
        if gy < sheet.height() {
            for x in 0..sheet.width() {
                sheet.put_pixel(x, gy, Rgba([72, 82, 102, 255]));
            }
        }
    }
    for (i, tile) in tiles.iter().enumerate() {
        let col = (i as u32) % cols;
        let row = (i as u32) / cols;
        let resized = image::imageops::resize(
            tile,
            tile_w.min(tile_h),
            tile_w.min(tile_h),
            image::imageops::FilterType::CatmullRom,
        );
        let ox = col * tile_w + (tile_w - resized.width()) / 2;
        let oy = row * tile_h + ((tile_h - resized.height()) as f64 * 0.865).round() as u32;
        for y in 0..resized.height() {
            for x in 0..resized.width() {
                let p = resized.get_pixel(x, y);
                if p[3] > 0 {
                    let a = p[3] as f32 / 255.0;
                    let dst = sheet.get_pixel_mut(ox + x, oy + y);
                    composite_over(
                        dst,
                        (p[0] as f32 / 255.0) * a,
                        (p[1] as f32 / 255.0) * a,
                        (p[2] as f32 / 255.0) * a,
                        a,
                    );
                }
            }
        }
    }
    sheet
}
