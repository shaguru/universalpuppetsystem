mod cli;
mod assistant;
mod dynamics;
mod music;
mod creator;
mod recording;
mod render;
mod rig;
mod validate;

use render::{compose_grid, render_character_pose, SpriteCache};
use rig::{CatalogFile, PoseMotionLibrary, RigFile};
use serde::Deserialize;
use std::fs;
use std::io::{Read, Write};
use std::net::{TcpListener, TcpStream};
use std::path::{Path, PathBuf};
use std::sync::Arc;
use std::thread;
use validate::{validate_character, GlobalValidationSummary};

fn system_root() -> PathBuf {
    if let Ok(exe) = std::env::current_exe() {
        for root in exe.ancestors().skip(1) {
            if root.join("puppets/catalog.json").is_file()
                && root.join("pose_motion_library.json").is_file()
            {
                return root.to_path_buf();
            }
        }
    }
    let cwd = std::env::current_dir().unwrap_or_else(|_| PathBuf::from("."));
    if cwd.join("../puppets/catalog.json").is_file() && !cwd.join("puppets/catalog.json").is_file()
    {
        return cwd.join("..");
    }
    cwd
}

fn load_catalog(root: &Path) -> Result<CatalogFile, String> {
    let s = fs::read_to_string(root.join("puppets").join("catalog.json"))
        .map_err(|e| format!("Failed to read catalog.json: {e}"))?;
    let mut cat:CatalogFile=serde_json::from_str(&s).map_err(|e| format!("Invalid catalog.json: {e}"))?;
    creator::list(root,&mut cat);
    Ok(cat)
}

fn load_library(root: &Path) -> Result<PoseMotionLibrary, String> {
    let s = fs::read_to_string(root.join("pose_motion_library.json"))
        .map_err(|e| format!("Failed to read pose_motion_library.json: {e}"))?;
    serde_json::from_str(&s).map_err(|e| format!("Invalid pose_motion_library.json: {e}"))
}

fn load_rig(root: &Path, slug: &str) -> Result<(RigFile, PathBuf), String> {
    if slug.is_empty() || !slug.bytes().all(|c| c.is_ascii_alphanumeric() || c == b'_' || c == b'-') {
        return Err("Invalid character ID".into());
    }
    let cdir = root.join("puppets").join(slug);
    let s = fs::read_to_string(cdir.join("rig.json"))
        .map_err(|e| format!("Failed to read {slug}/rig.json: {e}"))?;
    let r: RigFile =
        serde_json::from_str(&s).map_err(|e| format!("Invalid {slug}/rig.json: {e}"))?;
    Ok((r, cdir))
}

fn run_validation(root: &Path) -> Result<GlobalValidationSummary, String> {
    let cat = load_catalog(root)?;
    let mut reports = Vec::new();
    let mut total_views = 0usize;
    let mut total_joints = 0usize;
    for entry in &cat.characters {
        let (rig, cdir) = load_rig(root, &entry.slug)?;
        let rep = validate_character(&rig, &cdir);
        for v in &rep.views {
            total_views += 1;
            total_joints += v.joint_checks.len();
        }
        reports.push(rep);
    }
    let all_passed = reports.iter().all(|r| r.passed);
    Ok(GlobalValidationSummary {
        total_characters: reports.len(),
        total_views,
        total_joints_checked: total_joints,
        all_passed,
        reports,
    })
}

fn cmd_validate(root: &Path) -> i32 {
    match run_validation(root) {
        Ok(sum) => {
            println!("=== UNIVERSAL 2D PUPPET RIG VALIDATION REPORT (RUST ENGINE) ===");
            println!(
                "Characters: {} | Views: {} | Joint checks: {}",
                sum.total_characters, sum.total_views, sum.total_joints_checked
            );
            for r in &sum.reports {
                println!(
                    "  [{}] {:<20} ({:<14} | {:.2} heads) -> {}",
                    if r.passed { "PASS" } else { "FAIL" },
                    r.slug,
                    r.ip,
                    r.head_to_body_ratio,
                    r.views
                        .iter()
                        .map(|v| format!(
                            "{}: {} bones, {} switches, drift={:.3}px, r_diff={:.3}px",
                            v.view,
                            v.bone_count,
                            v.switch_variant_count,
                            v.max_pivot_drift_px,
                            v.max_radius_mismatch_px
                        ))
                        .collect::<Vec<_>>()
                        .join(" | ")
                );
                for v in &r.views {
                    if !v.missing_files.is_empty() {
                        println!("      MISSING FILES: {:?}", v.missing_files);
                    }
                    for j in &v.joint_checks {
                        if !j.passed {
                            println!("      FAILED JOINT {}: {:?}", j.joint_name, j);
                        }
                    }
                }
            }
            let out_json = root.join("exports").join("rust_validation_report.json");
            let _ = fs::create_dir_all(root.join("exports"));
            let _ = fs::write(&out_json, serde_json::to_string_pretty(&sum).unwrap());
            println!(
                "Overall Status: {} (Saved JSON report to {})",
                if sum.all_passed {
                    "100% ALL PASSED"
                } else {
                    "FAILED"
                },
                out_json.display()
            );
            if sum.all_passed {
                0
            } else {
                1
            }
        }
        Err(e) => {
            eprintln!("Validation error: {e}");
            1
        }
    }
}

fn cmd_render_showcase(root: &Path) -> Result<(), String> {
    let cat = load_catalog(root)?;
    let lib = load_library(root)?;
    let exp_dir = root.join("exports");
    fs::create_dir_all(&exp_dir).map_err(|e| e.to_string())?;
    let mut cache = SpriteCache::new();

    // 1. Vạn Tích 6 Characters — Signature & Acting Showcase (Front View)
    let vt_poses = [
        "sulk_fa",
        "banh_beo_swoon",
        "cctv_gossip",
        "dragon_roar",
        "ceo_flex",
        "bamboo_ready",
    ];
    let mut front_tiles = Vec::new();
    let vt_chars: Vec<_> = cat
        .characters
        .iter()
        .filter(|c| c.ip == "VanTich")
        .take(6)
        .collect();
    for (i, ch) in vt_chars.iter().enumerate() {
        let (rig, cdir) = load_rig(root, &ch.slug)?;
        let pid = vt_poses[i % vt_poses.len()];
        let preset = lib
            .poses
            .iter()
            .find(|p| p.id == pid)
            .unwrap_or(&lib.poses[0]);
        let ev = rig.evaluate_static_pose("front", preset);
        front_tiles.push(render_character_pose(
            &rig, "front", &ev, &cdir, &mut cache, true, false,
        ));
    }
    // Second row: 90-135 deg extreme joint weld stress test with X-Ray sockets on alternate characters!
    let stress_preset = lib
        .poses
        .iter()
        .find(|p| p.id == "extreme_joint_stress")
        .unwrap_or(&lib.poses[0]);
    for (i, ch) in vt_chars.iter().enumerate() {
        let (rig, cdir) = load_rig(root, &ch.slug)?;
        let ev = rig.evaluate_static_pose("front", stress_preset);
        front_tiles.push(render_character_pose(
            &rig,
            "front",
            &ev,
            &cdir,
            &mut cache,
            true,
            i % 2 == 1,
        ));
    }
    let sheet1 = compose_grid(&front_tiles, 6, 400, 420, [31, 36, 48, 255]);
    let p1 = exp_dir.join("vantich_6chars_front_stress_showcase.png");
    sheet1.save(&p1).map_err(|e| e.to_string())?;
    println!("Saved {}", p1.display());

    // 2. Vạn Tích 6 Characters — 3/4 View Walk & Sprint Cycle Strip
    let walk_cycle = lib
        .cycles
        .iter()
        .find(|c| c.id == "walk_happy")
        .unwrap_or(&lib.cycles[0]);
    let run_cycle = lib
        .cycles
        .iter()
        .find(|c| c.id == "run_hero")
        .unwrap_or(&lib.cycles[0]);
    let mut tq_tiles = Vec::new();
    for (i, ch) in vt_chars.iter().enumerate() {
        let (rig, cdir) = load_rig(root, &ch.slug)?;
        let cyc = if i >= 4 { run_cycle } else { walk_cycle };
        let phase = (i as f64) * 0.165;
        let ev = rig.evaluate_cycle("three_quarter", cyc, phase);
        tq_tiles.push(render_character_pose(
            &rig,
            "three_quarter",
            &ev,
            &cdir,
            &mut cache,
            true,
            false,
        ));
    }
    // Second row: 6-frame walk cycle contact strip of Thánh Gióng (16_giong) in 3/4 view!
    if let Ok((g_rig, g_dir)) = load_rig(root, "16_giong") {
        for f in 0..6 {
            let ev = g_rig.evaluate_cycle("three_quarter", walk_cycle, (f as f64) / 6.0);
            tq_tiles.push(render_character_pose(
                &g_rig,
                "three_quarter",
                &ev,
                &g_dir,
                &mut cache,
                true,
                false,
            ));
        }
    }
    let sheet2 = compose_grid(&tq_tiles, 6, 400, 420, [26, 32, 44, 255]);
    let p2 = exp_dir.join("vantich_6chars_3q_walk_showcase.png");
    sheet2.save(&p2).map_err(|e| e.to_string())?;
    println!("Saved {}", p2.display());

    // 3. Cross-IP Universality Proof (Vạn Tích 2.0-head vs MyLittleAsians 3.0-head vs MLA adult running identical poses!)
    let cross_slugs = [
        "01_thuy_tinh",
        "02_my_nuong",
        "mla_01_phat_wang",
        "mla_10_mama_wok",
    ];
    let mut cross_tiles = Vec::new();
    for slug in cross_slugs {
        let (rig, cdir) = load_rig(root, slug)?;
        let ev1 = rig.evaluate_static_pose("front", stress_preset);
        cross_tiles.push(render_character_pose(
            &rig, "front", &ev1, &cdir, &mut cache, true, false,
        ));
    }
    for slug in cross_slugs {
        let (rig, cdir) = load_rig(root, slug)?;
        let ev2 = rig.evaluate_cycle("three_quarter", run_cycle, 0.12);
        cross_tiles.push(render_character_pose(
            &rig,
            "three_quarter",
            &ev2,
            &cdir,
            &mut cache,
            true,
            true,
        ));
    }
    let sheet3 = compose_grid(&cross_tiles, 4, 420, 440, [34, 39, 52, 255]);
    let p3 = exp_dir.join("cross_ip_2ips_universal_proof.png");
    sheet3.save(&p3).map_err(|e| e.to_string())?;
    println!("Saved {}", p3.display());

    Ok(())
}

#[derive(Deserialize)]
struct RenderApiReq {
    slug: String,
    view: String,
    pose_id: Option<String>,
    cycle_id: Option<String>,
    phase: Option<f64>,
    xray: Option<bool>,
}

fn content_type(path: &Path) -> &'static str {
    match path
        .extension()
        .and_then(|e| e.to_str())
        .unwrap_or("")
        .to_ascii_lowercase()
        .as_str()
    {
        "html" => "text/html; charset=utf-8",
        "css" => "text/css; charset=utf-8",
        "js" => "application/javascript; charset=utf-8",
        "json" => "application/json; charset=utf-8",
        "png" => "image/png",
        "jpg" | "jpeg" => "image/jpeg",
        "webp" => "image/webp",
        "svg" => "image/svg+xml",
        _ => "application/octet-stream",
    }
}

fn send_http(mut stream: TcpStream, status: &str, ctype: &str, body: &[u8]) {
    let header = format!(
        "HTTP/1.1 {status}\r\nContent-Type: {ctype}\r\nContent-Length: {}\r\nX-Content-Type-Options: nosniff\r\nCache-Control: no-cache\r\nConnection: close\r\n\r\n",
        body.len()
    );
    let _ = stream.write_all(header.as_bytes());
    let _ = stream.write_all(body);
}

fn dialogue(root: &Path) -> std::process::Command {
    let packed = root.join("runtime/dialogue/dialogue.exe");
    if packed.is_file() {
        let mut cmd = std::process::Command::new(packed);
        cmd.arg(std::env::current_exe().unwrap());
        return cmd;
    }
    let mut cmd = std::process::Command::new("python");
    cmd.arg(root.join("tools/dialogue.py"))
        .arg(std::env::current_exe().unwrap())
        .env("PYTHONUTF8", "1");
    cmd
}
fn bridge(root: &Path, route:&str, stream: &mut TcpStream, mut data: Vec<u8>) -> Result<Vec<u8>, String> {
    use std::process::Stdio;
    let start = loop {
        if let Some(i) = data.windows(4).position(|s| s == b"\r\n\r\n") {
            break i + 4;
        }
        if data.len() > 16384 {
            return Err("Header too large".into());
        }
        let mut more = [0; 4096];
        let n = stream.read(&mut more).map_err(|e| e.to_string())?;
        if n == 0 {
            return Err("Incomplete request".into());
        }
        data.extend_from_slice(&more[..n]);
    };
    let header = String::from_utf8_lossy(&data[..start]).to_ascii_lowercase();
    let field = |key: &str| {
        header
            .lines()
            .find_map(|l| l.strip_prefix(key))
            .map(str::trim)
    };
    let origin = format!("http://{}", stream.local_addr().map_err(|e| e.to_string())?);
    if field("origin:") != Some(origin.as_str())
        || field("content-type:") != Some("application/json")
    {
        return Err("Open Studio on its local 127.0.0.1 address".into());
    }
    let n = field("content-length:")
        .and_then(|s| s.parse::<usize>().ok())
        .filter(|n| *n <= 64 * 1024 * 1024)
        .ok_or("Request exceeds 64 MB")?;
    if route=="/api/assistant" && n>100000 {return Err("Assistant request too large".into())}
    let received = data.len().min(start + n);
    data.resize(start + n, 0);
    stream
        .read_exact(&mut data[received..])
        .map_err(|e| e.to_string())?;
    if route=="/api/assistant"{return assistant::handle(root,&data[start..])}
    if route=="/api/music"{return music::render(&data[start..])}
    if route=="/api/recording"{return recording::process(root,&data[start..])}
    if route=="/api/creator" {return creator::save(root,&data[start..])}
    let mut command = if route=="/api/voice" {
        let portable=root.join("runtime/voice");
        let bundled=portable.join("python.exe").is_file();
        let lab=if bundled {portable} else {root.parent().unwrap().join("VoiceLab")};
        let request:serde_json::Value=serde_json::from_slice(&data[start..]).map_err(|e|e.to_string())?;
        let env=match request["engine"].as_str(){
            Some("Paradee")=>"paradee-env",
            Some("VelvetVoice")=>"VelvetVoice-env",
            Some("VieNeu")=>".venv",
            _=>return Err("Unknown voice engine".into())
        };
        let exe=if bundled {lab.join("python.exe")} else {lab.join(env).join("Scripts/python.exe")};
        if !exe.is_file(){return Err(format!("Voice runtime missing at {}",exe.display()))}
        let mut cmd=std::process::Command::new(exe);
        cmd.current_dir(&lab).arg(root.join("tools/voice.py")).env("PYTHONUTF8","1").env("HF_HUB_OFFLINE","1");
        if bundled || env=="VelvetVoice-env"{cmd.env("HF_HOME",lab.join("hf"));}
        if bundled {
            cmd.env("HF_HUB_CACHE",lab.join("hf/hub")).env("HF_HUB_DISABLE_TELEMETRY","1");
            cmd.env("PUPPET_VOICE_ROOT",&lab);
        }
        cmd
    }else{
        let mut cmd=dialogue(root);
        cmd.arg("bridge");
        cmd
    };
    let mut child = command
        .stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .spawn()
        .map_err(|e| format!("Python unavailable: {e}"))?;
    let written = child.stdin.take().unwrap().write_all(&data[start..]);
    let out = child.wait_with_output().map_err(|e| e.to_string())?;
    if !out.status.success() {
        return Err(String::from_utf8_lossy(&out.stderr).into_owned());
    }
    written.map_err(|e| e.to_string())?;
    Ok(out.stdout)
}

fn handle_client(mut stream: TcpStream, root: Arc<PathBuf>) {
    let mut buf = vec![0u8; 65536];
    let n = match stream.read(&mut buf) {
        Ok(n) if n > 0 => n,
        _ => return,
    };
    let req_txt = String::from_utf8_lossy(&buf[..n]);
    let mut lines = req_txt.lines();
    let first = match lines.next() {
        Some(l) => l,
        None => return,
    };
    let parts: Vec<&str> = first.split_whitespace().collect();
    if parts.len() < 2 {
        return;
    }
    let host = format!("127.0.0.1:{}",stream.local_addr().unwrap().port());
    if !req_txt.lines().skip(1).take_while(|s| !s.is_empty()).any(|s| s.split_once(':').is_some_and(|(k,v)|k.eq_ignore_ascii_case("host") && v.trim()==host)) {
        send_http(stream,"403 Forbidden","text/plain",b"Open Studio using its 127.0.0.1 address");
        return;
    }
    let method = parts[0];
    let raw_path = parts[1].split('?').next().unwrap_or("/");

    if method == "POST" && matches!(raw_path,"/api/dialogue"|"/api/creator"|"/api/voice"|"/api/recording"|"/api/music"|"/api/assistant") {
        match bridge(&root,raw_path, &mut stream, buf[..n].to_vec()) {
            Ok(bytes) => send_http(
                stream,
                "200 OK",
                if raw_path=="/api/music"||raw_path=="/api/voice"||raw_path=="/api/recording" {"audio/wav"} else if bytes.starts_with(b"{") {
                    "application/json"
                } else {
                    "video/mp4"
                },
                &bytes,
            ),
            Err(e) => send_http(stream, "400 Bad Request", "text/plain", e.as_bytes()),
        }
        return;
    }
    if method == "GET" && raw_path == "/api/catalog" {
        match load_catalog(&root).map(|cat|serde_json::to_vec(&cat).unwrap()) {
            Ok(b) => send_http(stream, "200 OK", "application/json; charset=utf-8", &b),
            Err(e) => send_http(
                stream,
                "500 Internal Server Error",
                "text/plain",
                e.to_string().as_bytes(),
            ),
        }
        return;
    }

    if method == "GET" && raw_path == "/api/library" {
        match fs::read(root.join("pose_motion_library.json")) {
            Ok(b) => send_http(stream, "200 OK", "application/json; charset=utf-8", &b),
            Err(e) => send_http(
                stream,
                "500 Internal Server Error",
                "text/plain",
                e.to_string().as_bytes(),
            ),
        }
        return;
    }

    if method == "GET" && raw_path == "/api/validate" {
        match run_validation(&root) {
            Ok(rep) => {
                let j = serde_json::to_vec(&rep).unwrap_or_default();
                send_http(stream, "200 OK", "application/json; charset=utf-8", &j);
            }
            Err(e) => send_http(
                stream,
                "500 Internal Server Error",
                "text/plain",
                e.to_string().as_bytes(),
            ),
        }
        return;
    }

    if method == "POST" && raw_path == "/api/render" {
        let body_idx = req_txt
            .find("\r\n\r\n")
            .map(|i| i + 4)
            .or_else(|| req_txt.find("\n\n").map(|i| i + 2))
            .unwrap_or(req_txt.len());
        let body_str = &req_txt[body_idx..];
        let parsed: Result<RenderApiReq, _> = serde_json::from_str(body_str);
        match parsed {
            Ok(rreq) => {
                let res = (|| -> Result<String, String> {
                    let lib = load_library(&root)?;
                    let (rig, cdir) = load_rig(&root, &rreq.slug)?;
                    let ev = if let Some(cid) = &rreq.cycle_id {
                        let cyc = lib
                            .cycles
                            .iter()
                            .find(|c| &c.id == cid)
                            .unwrap_or(&lib.cycles[0]);
                        rig.evaluate_cycle(&rreq.view, cyc, rreq.phase.unwrap_or(0.0))
                    } else {
                        let pid = rreq.pose_id.as_deref().unwrap_or("idle_neutral");
                        let p = lib
                            .poses
                            .iter()
                            .find(|p| p.id == pid)
                            .unwrap_or(&lib.poses[0]);
                        rig.evaluate_static_pose(&rreq.view, p)
                    };
                    let mut cache = SpriteCache::new();
                    let img = render_character_pose(
                        &rig,
                        &rreq.view,
                        &ev,
                        &cdir,
                        &mut cache,
                        true,
                        rreq.xray.unwrap_or(false),
                    );
                    let exp_dir = root.join("exports");
                    let _ = fs::create_dir_all(&exp_dir);
                    let fname = format!(
                        "rust_export_{}_{}_{}.png",
                        rreq.slug,
                        rreq.view,
                        rreq.cycle_id
                            .or(rreq.pose_id)
                            .unwrap_or_else(|| "pose".to_string())
                    );
                    let fpath = exp_dir.join(&fname);
                    img.save(&fpath).map_err(|e| e.to_string())?;
                    Ok(serde_json::json!({
                        "ok": true,
                        "file": format!("/exports/{fname}"),
                        "disk_path": fpath.to_string_lossy()
                    })
                    .to_string())
                })();
                match res {
                    Ok(j) => send_http(
                        stream,
                        "200 OK",
                        "application/json; charset=utf-8",
                        j.as_bytes(),
                    ),
                    Err(e) => send_http(
                        stream,
                        "500 Internal Server Error",
                        "application/json",
                        serde_json::json!({"ok": false, "error": e})
                            .to_string()
                            .as_bytes(),
                    ),
                }
            }
            Err(e) => send_http(
                stream,
                "400 Bad Request",
                "application/json",
                serde_json::json!({"ok": false, "error": e.to_string()})
                    .to_string()
                    .as_bytes(),
            ),
        }
        return;
    }

    // Static file serving (/puppets/*, /exports/*, and studio/web/*)
    let clean = raw_path.trim_start_matches('/');
    if clean.contains("..") || clean.contains(['\\',':']) {
        send_http(stream, "403 Forbidden", "text/plain", b"Forbidden");
        return;
    }
    let file_path = if clean.is_empty() {
        root.join("studio").join("web").join("index.html")
    } else if clean.starts_with("puppets/") || clean.starts_with("exports/") {
        root.join(clean)
    } else {
        root.join("studio").join("web").join(clean)
    };

    // Layer archives can be very large. Stream them straight from disk.
    if clean.starts_with("exports/") && clean.ends_with(".zip") {
        if let Ok(mut file) = fs::File::open(&file_path) {
            if let Ok(meta) = file.metadata() {
                if write!(stream,"HTTP/1.1 200 OK\r\nContent-Type: application/zip\r\nContent-Length: {}\r\nContent-Disposition: attachment\r\nConnection: close\r\n\r\n",meta.len()).is_ok(){
                    let _=std::io::copy(&mut file,&mut stream);
                }
                return;
            }
        }
    }
    match fs::read(&file_path) {
        Ok(bytes) => send_http(stream, "200 OK", content_type(&file_path), &bytes),
        Err(_) => send_http(stream, "404 Not Found", "text/plain", b"Not Found"),
    }
}

fn cmd_serve(root: PathBuf, port: u16) -> Result<(), String> {
    let addr = format!("127.0.0.1:{port}");
    let listener = TcpListener::bind(&addr).map_err(|e| format!("Bind {addr} failed: {e}"))?;
    println!("==============================================================");
    println!(" Universal 2D Puppet Studio (Rust Engine) live at:");
    println!("   http://{addr}");
    println!("==============================================================");
    let shared_root = Arc::new(root);
    for stream in listener.incoming().flatten() {
        let r = Arc::clone(&shared_root);
        thread::spawn(move || handle_client(stream, r));
    }
    Ok(())
}

fn main() {
    let args: Vec<String> = std::env::args().collect();
    let cmd = args.get(1).map(|s| s.as_str()).unwrap_or("serve");
    let root = system_root();
    let runtime = root.join("runtime");
    let scratch=runtime.join("temp");
    if fs::create_dir_all(&scratch).is_ok() {
        std::env::set_var("TEMP",&scratch);
        std::env::set_var("TMP",&scratch);
    }
    if runtime.join("ffmpeg.exe").is_file() {
        let existing = std::env::var_os("PATH").unwrap_or_default();
        let paths = std::iter::once(runtime).chain(std::env::split_paths(&existing));
        if let Ok(value) = std::env::join_paths(paths) {
            std::env::set_var("PATH", value);
        }
    }
    match cmd {
        "direct" | "lipsync" | "project" | "scene" => match dialogue(&root).args(&args[1..]).status() {
            Ok(status) => std::process::exit(status.code().unwrap_or(1)),
            Err(e) => {
                eprintln!("{}", serde_json::json!({"error":e.to_string()}));
                std::process::exit(1)
            }
        },
        "validate" => {
            std::process::exit(cmd_validate(&root));
        }
        "render-showcase" => {
            if let Err(e) = cmd_render_showcase(&root) {
                eprintln!("Render error: {e}");
                std::process::exit(1);
            }
        }
        "serve" => {
            let port = args
                .iter()
                .position(|a| a == "--port")
                .and_then(|i| args.get(i + 1))
                .and_then(|p| p.parse::<u16>().ok())
                .unwrap_or(8787);
            if let Err(e) = cmd_serve(root, port) {
                eprintln!("Server error: {e}");
                std::process::exit(1);
            }
        }
        _ => match cli::run(&root, &args[1..]) {
            Ok(value) => println!("{value}"),
            Err(error) => {
                eprintln!("{}", serde_json::json!({"error":error}));
                std::process::exit(1);
            }
        },
    }
}
