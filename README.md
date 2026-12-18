# Universal 2D Puppet Studio

[Download for Windows x64](https://github.com/shaguru/universalpuppetsystem/releases/latest) · [CLI guide](CLI.md) · [Rig specification](UNIVERSAL_PUPPET_STANDARD.md) · [Third-party notices](THIRD_PARTY.md)

Animate a cast, direct a sequence of shots and export a film from a local browser window. This edition includes **65 MyLittleAsians puppets**, **60 Vạn Tích puppets**, 333 sets, 124 motion cycles and 19 poses.

![Puppet Studio with the sample animation on the timeline](docs/studio.png)

## Start here

1. Download **PuppetStudio-4.3.1-Windows-x64.zip** from Releases. GitHub’s automatic source archives omit the prebuilt artwork and runtimes.
2. Extract the entire folder to a short writable path, such as `D:\PuppetStudio`. Keep several GB free for movie renders and more for PNG layers.
3. Double-click **PuppetStudio.exe**. It starts a local server and opens your default browser. Keep the folder together if you move it.
4. Choose **Example scenes → The missing lunch box** and click **Play take**. Press **Home** to rewind. Press **F1** for the artist guide.

Windows x64 and a modern browser are required. The launcher uses Windows .NET Framework. The release includes the Studio server, FFmpeg, the canvas and dialogue runtimes, CPU speech models and their Python runtime. The executable is unsigned. Use the release SHA-256 file to check your download.

The server listens on 127.0.0.1 and stays available when the tab closes. Reopening the launcher reuses the running copy. Save your project before closing the tab. To stop the server, end the corresponding `puppet_studio_v2.exe` in Task Manager.

## Make a scene

- **Cast** selects a puppet. Ctrl-click to add another actor. Use **W** to move, **S** to scale and **Q** to pose. **Work** gives you room outside the frame. **Camera** shows the shot that will render.
- **Animate** blends up to three motions. **Direct** handles performance layers, facial expressions, timing, camera cuts, effects and script notes. Use **Creator** to assemble a new puppet and **Art Studio** to draw your own parts.
- **Voice** previews local speech, adjusts pitch and speed, and places a lip-synced line on the selected actor. **Mic** records a performance. **Music** generates a stereo score from synthesizers. Microphone access depends on browser permissions.
- **Assistant → Storyboard → Open draft** loads `exports/Studio43/Lunchbox.story.json` offline. Review cast, shots and voices. Check **Generate all spoken lines & lip sync** for speech. Approve the final review to create the timeline. Save your current work first.
- **Generate voices** is available for silent storyboard timelines with saved voice profiles. **Play take** previews existing clips. If music fails to load, Studio continues with animation and dialogue.
- **Save** writes project JSON, including recorded speech. Keep custom puppet folders with projects that use them. **Export** offers MP4, flat or layered PNG sequences, stills and music. Use **Panels** for a second monitor.

## Optional online tools

Assistant requires a provider account and an internet connection. Gemini CLI is bundled. Codex users need a separately installed Codex CLI. Sign in using your own account. No provider credentials are shipped. Sending a prompt shares text, scene context and library names with the selected provider. **Send to storyboard** makes another request. Browser dictation may use an online service. Free-text planning in Direct can use a separately installed Ollama model.

## Build from source

The repository contains the editor, Rust engine, launcher source, authoring tools, public catalog, motion data and example projects. Large binary assets live in the release. Use a fresh checkout and a separate extracted copy of the matching release for the binary dependencies.

1. Install the Rust Windows MSVC toolchain and Visual Studio C++ build tools.
2. From PowerShell in the repository run `./build.ps1 -PortableFolder D:\PuppetStudio`. The script copies only the catalog’s puppet directories, backdrops and runtime files, then builds the server and launcher. Keep local project files out of the donor folder.
3. Run `.\puppet.cmd validate` and start `.\PuppetStudio.exe`. To test with Python and Playwright, run `python tools/art/test_assistant.py` with STUDIO_URL set to the running local address.

[Model credits and redistribution notices](THIRD_PARTY.md) accompany the portable build. The characters, artwork and project source remain the property of their respective rights holders. This repository grants no additional license to the original series or artwork.
