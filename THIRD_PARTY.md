# Third-party software and voice models

The Windows release includes offline inference assets. Upstream licenses apply to each component separately. The weights listed below are packaged for CPU inference without retraining. See each linked model card and the license files distributed alongside the software.

| Component | Author and source | Terms |
| --- | --- | --- |
| Paradee 8M v1.3 | [Sahil Mahendrakar](https://huggingface.co/sahilmahendrakar/Paradee-8M-v1.3) · [source](https://github.com/sahilmahendrakar/paradee) | [Apache 2.0](https://www.apache.org/licenses/LICENSE-2.0) |
| VelvetVoice small | [Yatharth Sharma](https://huggingface.co/YatharthS/VelvetVoice) · [source](https://github.com/ysharma3501/VelvetVoice) | Weights under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), code under Apache 2.0. Mama Wok and Phat Wang are synthetic voice presets. |
| VieNeu TTS v3 Turbo | [Phạm Nguyễn Ngọc Bảo](https://huggingface.co/pnnbao-ump/VieNeu-TTS-v3-Turbo) | Apache 2.0 |
| MOSS Audio Tokenizer Nano ONNX | [OpenMOSS Team](https://huggingface.co/OpenMOSS-Team/MOSS-Audio-Tokenizer-Nano-ONNX) | Apache 2.0 |

FFmpeg is a separate command-line application. The build information, GPL v3 license and source revision are in `runtime/FFmpeg-README.txt` and `runtime/FFmpeg-LICENSE`. [FFmpeg source](https://github.com/FFmpeg/FFmpeg/tree/d21134313f) · [Windows build provider](https://www.gyan.dev/ffmpeg/builds/).

The package also includes Node.js and @napi-rs/canvas, Google Gemini CLI, CPython, PyTorch CPU, ONNX Runtime, NumPy, Pillow and speech dependencies. Runtime licenses and package metadata accompany the portable files, including the Python packages' dist-info directories. The bundled utilities may contain their own notices. No Google or OpenAI account is bundled.
