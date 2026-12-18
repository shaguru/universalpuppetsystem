use base64::{engine::general_purpose::STANDARD, Engine};
use serde::Deserialize;
use std::{
    io::Write,
    path::Path,
    process::{Command, Stdio},
};
#[derive(Deserialize)]
struct Settings {
    audio: String,
    pitch: f64,
    speed: f64,
    formant: f64,
    metal: f64,
    grit: f64,
    echo: f64,
}
pub fn process(root: &Path, data: &[u8]) -> Result<Vec<u8>, String> {
    let s: Settings = serde_json::from_slice(data).map_err(|e| e.to_string())?;
    if s.pitch.abs() > 12.
        || s.formant.abs() > 8.
        || !(0.6..=1.6).contains(&s.speed)
        || [s.metal, s.grit, s.echo]
            .iter()
            .any(|x| !(0.0..=100.).contains(x))
    {
        return Err("Invalid effect".into());
    }
    let pcm = STANDARD.decode(s.audio).map_err(|e| e.to_string())?;
    if pcm.len() < 4800 || pcm.len() > 14400000 {
        return Err("Record 0.1 to 300 seconds".into());
    }
    let form = 2f64.powf(s.formant / 12.);
    let mut fx = vec![format!(
        "asetrate={},aresample=24000,rubberband=tempo={}:pitch={}:formant=preserved",
        (24000. * form).round(),
        s.speed / form,
        2f64.powf(s.pitch / 12.) / form
    )];
    if s.grit > 0. {
        fx.push(format!("volume={},asoftclip=type=tanh", 1. + s.grit / 15.))
    }
    if s.metal > 0. {
        fx.push(format!("aemphasis=type=50fm:mode=production,tremolo=f=68:d={},flanger=delay=3:depth=2:speed=0.4",s.metal/100.))
    }
    if s.echo > 0. {
        fx.push(format!("aecho=0.85:0.88:83:{}", s.echo / 180.))
    }
    fx.push("alimiter=limit=0.94:level=false:latency=1".to_string());
    let mut child = Command::new(root.join("runtime/ffmpeg.exe"))
        .args([
            "-v",
            "error",
            "-f",
            "s16le",
            "-ar",
            "24000",
            "-ac",
            "1",
            "-i",
            "pipe:0",
            "-af",
            &fx.join(","),
            "-f",
            "wav",
            "pipe:1",
        ])
        .stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .spawn()
        .map_err(|e| e.to_string())?;
    let mut input = child.stdin.take().unwrap();
    let writer = std::thread::spawn(move || input.write_all(&pcm));
    let result = child.wait_with_output().map_err(|e| e.to_string())?;
    if !result.status.success() {
        return Err(String::from_utf8_lossy(&result.stderr).into_owned());
    }
    writer
        .join()
        .map_err(|_| "Recording failed")?
        .map_err(|e| e.to_string())?;
    let mut wav = result.stdout;
    if wav.len() < 44 {
        return Err("No audio".into());
    }
    let n = wav.len() as u32;
    wav[4..8].copy_from_slice(&(n - 8).to_le_bytes());
    if let Some(i) = wav.windows(8).position(|b| b == b"data\xff\xff\xff\xff") {
        wav[i + 4..i + 8].copy_from_slice(&(n - i as u32 - 8).to_le_bytes())
    }
    Ok(wav)
}
