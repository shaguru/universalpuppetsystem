use super::*;
use base64::{engine::general_purpose::STANDARD, Engine};
use rig::CatalogEntry;
use std::collections::HashMap;
use std::time::{SystemTime, UNIX_EPOCH};

#[derive(Deserialize)]
struct Creation {
    rig: RigFile,
    files: HashMap<String, String>,
    recipe: serde_json::Value,
}

pub fn list(root: &Path, cat: &mut CatalogFile) {
    let Ok(entries) = fs::read_dir(root.join("puppets")) else {
        return;
    };
    let mut saved = Vec::new();
    for item in entries.flatten() {
        let slug = item.file_name().to_string_lossy().to_string();
        if !slug.starts_with("custom_") {
            continue;
        }
        if let Ok(data) = fs::read(item.path().join("character.json")) {
            if let Ok(entry) = serde_json::from_slice::<CatalogEntry>(&data) {
                if entry.slug == slug && !cat.characters.iter().any(|c| c.slug == slug) {
                    saved.push(entry)
                }
            }
        }
    }
    saved.sort_by(|a, b| b.slug.cmp(&a.slug));
    cat.characters.extend(saved);
}

fn safe(name: &str) -> bool {
    name.len() < 100
        && name.ends_with(".png")
        && name
            .trim_end_matches(".png")
            .bytes()
            .all(|b| b.is_ascii_alphanumeric() || b == b'_')
        && name.matches('.').count() == 1
}
pub fn save(root: &Path, body: &[u8]) -> Result<Vec<u8>, String> {
    let creation: Creation = serde_json::from_slice(body).map_err(|e| e.to_string())?;
    let mut r = creation.rig;
    if serde_json::to_string(&r)
        .map_err(|e| e.to_string())?
        .contains(['<', '>', '&'])
    {
        return Err("Markup is not allowed in a rig".into());
    }
    r.name = r.name.trim().to_string();
    if r.name.is_empty()
        || r.name.chars().count() > 50
        || r.name.contains(['<', '>', '"', '&'])
        || r.name.chars().any(char::is_control)
    {
        return Err("Use a name of 1–50 letters without markup".into());
    }
    if !["VanTich", "MyLittleAsians"].contains(&r.ip.as_str())
        || r.views.len() != 2
        || r.canvas.width != 1200
        || r.canvas.height != 1200
        || creation.files.len() > 400
    {
        return Err("Invalid puppet".into());
    }
    for view in ["front", "three_quarter"] {
        let v = r.views.get(view).ok_or("Missing view")?;
        for sp in v
            .bones
            .values()
            .map(|b| &b.sprite)
            .chain(v.switches.values().flat_map(|s| s.variants.values()))
            .chain(v.gags.values().map(|g| &g.sprite))
        {
            for name in [
                Some(&sp.composite),
                sp.fill.as_ref(),
                sp.line.as_ref(),
                sp.limb_ink.as_ref(),
                sp.limb_blend.as_ref(),
            ]
            .into_iter()
            .flatten()
            {
                if !safe(name) || !creation.files.contains_key(&format!("{view}/{name}")) {
                    return Err("Invalid sprite".into());
                }
            }
        }
        for (key, b) in &v.bones {
            if b.id != *key
                || !(0.0..=180.).contains(&b.socket_radius)
                || !b.pivot_canvas.iter().all(|a| a.abs() < 3000.)
                || !(-5000..5000).contains(&b.sprite.bbox[0])
                || !(-5000..5000).contains(&b.sprite.bbox[1])
            {
                return Err("Invalid joint".into());
            }
            let mut node = b;
            for _ in 0..v.bones.len() {
                if let Some(id) = &node.parent {
                    node = v.bones.get(id).ok_or("Unknown joint")?
                } else {
                    break;
                }
            }
            if node.parent.is_some() {
                return Err("Circular attachment".into());
            }
        }
    }
    let slug = format!(
        "custom_{}",
        SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .unwrap()
            .as_nanos()
    );
    r.slug = slug.clone();
    r.id = slug.clone();
    r.subtitle = "Character Creator".into();
    let entry = CatalogEntry {
        id: slug.clone(),
        slug: slug.clone(),
        ip: r.ip.clone(),
        name: r.name.clone(),
        subtitle: r.subtitle.clone(),
        palette: r.palette.clone(),
        views: vec!["front".into(), "three_quarter".into()],
        head_to_body_ratio: r.proportion_metrics.head_to_body_ratio,
    };
    let parent = root.join("puppets");
    let work = parent.join(format!(".{slug}"));
    let io = |e: std::io::Error| e.to_string();
    fs::create_dir(&work).map_err(io)?;
    let result = (|| -> Result<Vec<u8>, String> {
        for v in ["front", "three_quarter"] {
            fs::create_dir(work.join(v)).map_err(io)?
        }
        if !creation.files.contains_key("thumb.png") {
            return Err("Missing thumbnail".into());
        }
        for (key, value) in creation.files {
            if key != "thumb.png"
                && !key
                    .split_once('/')
                    .is_some_and(|(v, f)| matches!(v, "front" | "three_quarter") && safe(f))
            {
                return Err("Invalid file".into());
            }
            let data = STANDARD.decode(value).map_err(|e| e.to_string())?;
            if data.len() < 24
                || !data.starts_with(b"\x89PNG\r\n\x1a\n")
                || [16, 20]
                    .iter()
                    .any(|&i| u32::from_be_bytes(data[i..i + 4].try_into().unwrap()) > 2400)
            {
                return Err("Invalid PNG".into());
            }
            fs::write(work.join(key), data).map_err(io)?;
        }
        let report = validate_character(&r, &work);
        if !report.passed {
            let failures: Vec<_> = report
                .views
                .iter()
                .flat_map(|v| v.joint_checks.iter())
                .filter(|j| !j.passed)
                .map(|j| j.joint_name.as_str())
                .collect();
            return Err(format!(
                "Check part fit at {}. Try a matching body or limb shape.",
                failures.join(", ")
            ));
        }
        fs::write(
            work.join("rig.json"),
            serde_json::to_vec_pretty(&r).unwrap(),
        )
        .map_err(io)?;
        fs::write(
            work.join("recipe.json"),
            serde_json::to_vec_pretty(&creation.recipe).unwrap(),
        )
        .map_err(io)?;
        let json = serde_json::to_vec(&entry).unwrap();
        fs::write(work.join("character.json"), &json).map_err(io)?;
        fs::rename(&work, parent.join(&slug)).map_err(io)?;
        Ok(json)
    })();
    if result.is_err() {
        let _ = fs::remove_dir_all(&work);
    }
    result
}
