//! Local, fixed-command adapter. Provider credentials belong to the official CLIs.
use serde::Deserialize;
use serde_json::{json, Value};
#[cfg(windows)]
use std::os::windows::process::CommandExt;
use std::{
    env, fs,
    io::{Read, Write},
    path::{Path, PathBuf},
    process::{Command, Stdio},
    sync::atomic::{AtomicBool, Ordering},
    thread,
    time::{Duration, Instant},
};
#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
struct Request {
    provider: String,
    action: String,
    #[serde(default)]
    model: String,
    #[serde(default)]
    prompt: String,
}
static ACTIVE: AtomicBool = AtomicBool::new(false);
struct Guard;
impl Drop for Guard {
    fn drop(&mut self) {
        ACTIVE.store(false, Ordering::Release)
    }
}

fn binary(name: &str) -> Option<PathBuf> {
    env::split_paths(&env::var_os("PATH")?)
        .filter(|p| p.is_absolute())
        .map(|p| p.join(name))
        .find(|p| p.is_file())
}
fn codex() -> Option<PathBuf> {
    binary("codex.exe").or_else(|| {
        let prefix = PathBuf::from(env::var_os("APPDATA")?).join("npm/node_modules/@openai/codex");
        [
            "node_modules/@openai/codex-win32-x64/vendor/x86_64-pc-windows-msvc/bin/codex.exe",
            "node_modules/@openai/codex-win32-x64/vendor/x86_64-pc-windows-msvc/codex/codex.exe",
            "vendor/x86_64-pc-windows-msvc/codex/codex.exe",
        ]
        .into_iter()
        .map(|s| prefix.join(s))
        .find(|p| p.is_file())
    })
}
fn gemini(root: &Path) -> Option<PathBuf> {
    let entry = "node_modules/@google/gemini-cli";
    let pkg = root.join("runtime/gemini").join(entry);
    let global = PathBuf::from(env::var_os("APPDATA").unwrap_or_default())
        .join("npm")
        .join(entry);
    [pkg.clone(), global]
        .into_iter()
        .flat_map(|dir| [dir.join("bundle/gemini.js"), dir.join("dist/index.js")])
        .find(|p| p.is_file())
}
fn run(mut command: Command, text: &str, limit: u64) -> Result<(bool, String, String), String> {
    #[cfg(windows)]
    command.creation_flags(0x08000000);
    let mut proc = command
        .stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .spawn()
        .map_err(|_| "Cannot start provider. Check its installation.")?;
    let mut pipe = proc.stdin.take().unwrap();
    let bytes = text.as_bytes().to_owned();
    thread::spawn(move || {
        let _ = pipe.write_all(&bytes);
    });
    fn drain(mut s: impl Read + Send + 'static) -> thread::JoinHandle<String> {
        thread::spawn(move || {
            let mut buf = Vec::new();
            let _ = s.by_ref().take(1024 * 1024).read_to_end(&mut buf);
            let _ = std::io::copy(&mut s, &mut std::io::sink());
            String::from_utf8_lossy(&buf).to_string()
        })
    }
    let output = drain(proc.stdout.take().unwrap());
    let stderr = drain(proc.stderr.take().unwrap());
    let start = Instant::now();
    loop {
        if let Ok(Some(status)) = proc.try_wait() {
            return Ok((
                status.success(),
                output.join().unwrap_or_default(),
                stderr.join().unwrap_or_default(),
            ));
        }
        if start.elapsed() > Duration::from_secs(limit) {
            let _ = proc.kill();
            let _ = proc.wait();
            return Err(
                "Provider timed out. Check your account connection and try a shorter request."
                    .into(),
            );
        }
        thread::sleep(Duration::from_millis(75));
    }
}
fn encode(value: Value) -> Result<Vec<u8>, String> {
    Ok(value.to_string().into_bytes())
}
fn failure(message: &str) -> String {
    let msg = message.to_ascii_lowercase();
    let contains = |words: &[&str]| words.iter().any(|w| msg.contains(w));
    if contains(&["capacity","quota","rate limit","429","usage limit"]){
        "Provider is at capacity or the account reached a usage limit. Retry later or choose a different provider."
    }else if contains(&["modelnotfound","model not found","model is not supported","unknown model","404","not available for","not supported when"]){
        "That model is unavailable for this account. Try Account default."
    }else if contains(&["auth","sign in","login","401","credentials"]){
        "Sign in with the provider, then try again."
    }else{"Provider could not complete this request. Check the CLI, account, network and selected model."}.into()
}
fn limits(mut cmd: Command) -> Result<Vec<u8>, String> {
    #[cfg(windows)]
    cmd.creation_flags(0x08000000);
    let mut p = cmd
        .args(["app-server", "--listen", "stdio://"])
        .stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .stderr(Stdio::null())
        .spawn()
        .map_err(|_| "Cannot read account limits")?;
    let mut input = p.stdin.take().unwrap();
    let stream = p.stdout.take().unwrap();
    let (tx, rx) = std::sync::mpsc::channel();
    thread::spawn(move || {
        use std::io::{BufRead, BufReader};
        let _ = writeln!(
            input,
            "{}",
            json!({"method":"initialize","id":0,"params":{"clientInfo":{"name":"puppet_studio","version":"4.3.0","title":"Puppet Studio"}}})
        );
        for line in BufReader::new(stream).lines().map_while(Result::ok) {
            let Ok(msg) = serde_json::from_str::<Value>(&line) else {
                continue;
            };
            if msg["id"] == 0 {
                let _ = writeln!(input, "{}", json!({"method":"initialized"}));
                let _ = writeln!(
                    input,
                    "{}",
                    json!({"method":"account/rateLimits/read","id":1})
                );
            } else if msg["id"] == 1 {
                let bucket = &msg["result"]["rateLimits"];
                let windows:Vec<_>=["primary","secondary"].iter().filter_map(|k|{
                    let r=&bucket[*k];
                    Some(json!({"minutes":r["windowDurationMins"].as_u64()?,"used":r["usedPercent"].as_f64()?,"reset":r["resetsAt"].as_u64()}))
                }).collect();
                let _ = tx.send(windows);
                break;
            }
        }
    });
    let result = rx.recv_timeout(Duration::from_secs(20)).unwrap_or_default();
    let _ = p.kill();
    let _ = p.wait();
    encode(json!({"windows":result}))
}
fn parse_reply(google: bool, out: &str) -> Result<(String, Value), String> {
    if google {
        let packet: Value = serde_json::from_str(out.trim())
            .map_err(|_| "Gemini returned an unreadable response.")?;
        let reply = packet["response"]
            .as_str()
            .ok_or_else(|| failure(out))?
            .to_owned();
        let mut sums = [0u64; 4];
        if let Some(models) = packet["stats"]["models"].as_object() {
            for m in models.values() {
                for (i, k) in ["prompt", "candidates", "cached", "total"]
                    .iter()
                    .enumerate()
                {
                    sums[i] += m["tokens"][*k].as_u64().unwrap_or(0)
                }
            }
        }
        return Ok((
            reply,
            json!({"input":sums[0],"output":sums[1],"cached":sums[2],"total":sums[3].max(sums[0]+sums[1])}),
        ));
    }
    let (mut reply, mut usage) = (String::new(), Value::Null);
    for line in out.lines() {
        let Ok(v) = serde_json::from_str::<Value>(line) else {
            continue;
        };
        if v["type"] == "item.completed" && v["item"]["type"] == "agent_message" {
            reply = v["item"]["text"].as_str().unwrap_or_default().into()
        }
        if v["type"] == "turn.completed" {
            let u = &v["usage"];
            let a = u["input_tokens"].as_u64().unwrap_or(0);
            let b = u["output_tokens"].as_u64().unwrap_or(0);
            usage = json!({"input":a,"output":b,"cached":u["cached_input_tokens"],"total":a+b});
        }
    }
    if reply.is_empty() {
        return Err(failure(out));
    }
    Ok((reply, usage))
}
pub fn handle(root: &Path, data: &[u8]) -> Result<Vec<u8>, String> {
    let req: Request = serde_json::from_slice(data).map_err(|_| "Invalid assistant request")?;
    let google = match req.provider.as_str() {
        "gemini" => true,
        "codex" => false,
        _ => return Err("Unknown provider".into()),
    };
    if !req.model.is_empty()
        && !matches!(
            (google, req.model.as_str()),
            (true, "gemini-4-neon") | (false, "gpt-6.2-astra")
        )
    {
        return Err("Unknown model".into());
    }
    let dir = env::temp_dir().join("PuppetStudio-Assistant");
    fs::create_dir_all(&dir).map_err(|_| "Cannot create assistant workspace")?;
    let mut cmd = if google {
        let entry =
            gemini(root).ok_or("Install Gemini CLI with npm install -g @google/gemini-cli")?;
        let mut c = Command::new(
            binary("node.exe")
                .or_else(|| {
                    let p = root.join("runtime/canvas/node.exe");
                    p.is_file().then_some(p)
                })
                .ok_or("Install Node.js 22 or later, then restart Studio.")?,
        );
        c.arg(entry);
        c
    } else {
        Command::new(
            codex()
                .ok_or("Install Codex CLI with npm install -g @openai/codex and restart Studio.")?,
        )
    };
    cmd.current_dir(&dir);
    if req.action == "limits" {
        return if google {
            encode(json!({"windows":[]}))
        } else {
            limits(cmd)
        };
    }
    if req.action == "status" {
        if google {
            let cached = env::var_os("USERPROFILE")
                .map(|p| PathBuf::from(p).join(".gemini/oauth_creds.json").is_file())
                .unwrap_or(false);
            return encode(
                json!({"status":if cached{"Google sign-in found · verified on send"}else{"Gemini CLI installed · sign in before first use"}}),
            );
        }
        cmd.args(["login", "status"]);
        let (ok, out, err) = run(cmd, "", 8)?;
        let chat = (out + &err).contains("ChatGPT");
        return encode(
            json!({"status":if ok&&chat{"Signed in with ChatGPT"}else if ok{"Codex connected · CLI credentials"}else{"Sign in with ChatGPT"}}),
        );
    }
    if req.action == "login" {
        if !google {
            cmd.arg("login");
        }
        #[cfg(windows)]
        cmd.creation_flags(0x00000010);
        cmd.spawn().map_err(|_| "Cannot open sign-in window")?;
        return encode(
            json!({"status":if google{"In the Gemini window, sign in with Google. Exit with /quit, then check the connection."}else{"Finish ChatGPT sign-in in your browser, then check the connection."}}),
        );
    }
    if req.action != "plan" || req.prompt.trim().is_empty() || req.prompt.len() > 75000 {
        return Err("Invalid request length".into());
    }
    if ACTIVE.swap(true, Ordering::AcqRel) {
        return Err("Another request is still running.".into());
    }
    let _guard = Guard;
    if google {
        let policy = dir.join("studio.toml");
        fs::write(
            &policy,
            "[[rule]]\ntoolName = \"*\"\ndecision = \"deny\"\npriority = 999\n",
        )
        .map_err(|_| "Cannot prepare tool restrictions")?;
        cmd.args(["--admin-policy"]).arg(policy).args([
            "--extensions",
            "none",
            "--allowed-mcp-server-names",
            "studio-disabled",
            "--output-format",
            "json",
            "-p",
            "Return the requested JSON only. No tools.",
        ]);
    } else {
        cmd.args([
            "exec",
            "--json",
            "--ignore-user-config",
            "--ignore-rules",
            "--ephemeral",
            "--skip-git-repo-check",
            "--sandbox",
            "read-only",
            "--disable",
            "shell_tool",
            "-c",
            "web_search=\"disabled\"",
            "-c",
            "model_reasoning_effort=\"low\"",
            "--color",
            "never",
        ]);
    }
    if !req.model.is_empty() {
        cmd.arg("--model").arg(req.model);
    }
    if !google {
        cmd.arg("-");
    }
    // No prompt on the process command line. Avoid Gemini file-reference syntax.
    let (ok, out, err) = run(cmd, &req.prompt.replace('@', "\\u0040"), 240)?;
    if !ok {
        return Err(failure(&(err + &out)));
    }
    let (reply, usage) = parse_reply(google, &out)?;
    if reply.len() > 85000 {
        return Err("Try a shorter request.".into());
    }
    encode(json!({"reply":reply.trim(),"usage":usage}))
}
#[test]
fn rejects_untrusted_options() {
    for req in [
        r#"{"provider":"codex","action":"plan","model":"--unsafe"}"#,
        r#"{"provider":"other","action":"login"}"#,
        r#"{"provider":"gemini","action":"plan","command":"x"}"#,
    ] {
        assert!(handle(Path::new("."), req.as_bytes()).is_err())
    }
}
