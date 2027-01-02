<!-- SkyVox banner — begin -->

<p align="center">
  <a href="https://github.com/saadkamal/opensky"><img src="docs/social.png" width="600" alt="SkyVox — Your computer, by voice. Open source."></a>
</p>

# SkyVox

**Say it, or type it — SkyVox does it on your computer.** SkyVox is an open-source AI desktop agent in the spirit of OpenAI Skydive: it sees your screen, clicks, scrolls, types and opens apps. This repository is a renamed, repackaged community fork of [Opensky](https://github.com/saadkamal/opensky) (MIT, v0.9.21): new name, **20 Chinese AI providers**, **subscription sign-in** (Kimi Code, Qwen, and Doubao Agent Plan), **lowest thinking effort by default** — and every upstream ability kept. **Skydive for people without a ChatGPT account:** bring any model you already use — one of 20 Chinese providers or a local model — and get the same see-screen, click-and-type experience.

**说一句话，或打一行字，SkyVox 直接在你电脑上动手。** SkyVox 是一个开源的 AI 桌面智能体（OpenAI Skydive 的开源替代）：看屏幕、点按钮、滚动、打字、开应用。本仓库是 [Opensky](https://github.com/saadkamal/opensky)（MIT，0.9.21）的改名重打包分支：换了新名字，加上 **20 家国产大模型预设**、**订阅账号登录**（Kimi Code、通义千问 Qwen、豆包 Agent Plan）、**默认最低思考强度**，并保留上游全部能力。 **让没有 GPT 账号的人也可以用 Skydive**：用你手头已有的模型——20 家国产大模型或本地模型——照样看屏、点按钮、打字操控电脑。

> **关于改名 / About the rename** — 新名字 **SkyVox**（读作 “sky-vox”）替代原 `Opensky` 显示名：窗口标题、安装包（`SkyVox-1.0.0-…`）、应用 ID（`app.skyvox.desktop`）、唤醒词（**“Hey SkyVox”**；旧口令 “Hey Opensky” 仍能唤醒）全部更新。底层标识（`OPENSKY_*` 环境变量、`opensky-controls.exe`、`opensky-cli`、`opensky://` 协议）保持不变，旧脚本和旧配置继续可用。

## 底架与致谢 / Built on & Credits

SkyVox 不是从零写的，它站在这些开源项目的肩膀上 —— 下面明确标注本项目的「底架」：

| 用途                           | 项目                                                                                                                                                                | 许可证 / 说明                                                                                                                                                                                           |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **直接底架（上游 fork 来源）** | **[Opensky](https://github.com/saadkamal/opensky)** — Saad Kamal 与 Opensky 贡献者，v0.9.21                                                                         | **MIT**。SkyVox 的全部桌面操控能力（看屏幕、点击、打字、语音、多模型接入、74 种语言界面）都来自 Opensky；本仓库是在其源码之上**改名 + 增加国产模型适配**的分支，原始版权声明保留在 [LICENSE](LICENSE)。 |
| 概念启发（未复用代码）         | [OpenAI Skydive](https://openai.com/index/meet-skydive/)                                                                                                            | 产品概念来源；SkyVox 与 OpenAI 无关联，未使用其任何代码或资源。                                                                                                                                         |
| 桌面应用框架                   | [Electron](https://www.electronjs.org/)、[electron-builder](https://www.electron.build/)、[electron-updater](https://github.com/electron-userland/electron-updater) | MIT。跨平台窗口、安装包与自动更新。                                                                                                                                                                     |
| 本地屏幕文字识别（OCR）        | [Tesseract.js](https://github.com/naptha/tesseract.js)（`tesseract-wasm` + `@tesseract.js-data/eng`）                                                               | Apache-2.0 / MIT。                                                                                                                                                                                      |
| 本地语音转文字                 | [whisper.cpp](https://github.com/ggml-org/whisper.cpp)（Whisper 模型）                                                                                              | MIT。默认离线语音识别，74 种语言。                                                                                                                                                                      |
| 本地看屏模型运行时             | [llama.cpp](https://github.com/ggml-org/llama.cpp)（`llama-server` 运行 **Qwen3-VL 2B**）                                                                           | MIT；Qwen3-VL 模型为 Apache-2.0。首次使用时下载约 1.9 GB。                                                                                                                                              |
| 原生桥接 / 进程通信            | [koffi](https://github.com/Koromix/koffi)（FFI）、[ws](https://github.com/websockets/ws)                                                                            | MIT。                                                                                                                                                                                                   |
| 文档渲染                       | [marked](https://github.com/markedjs/marked)                                                                                                                        | MIT。                                                                                                                                                                                                   |

**English:** SkyVox is a renamed fork of **[Opensky](https://github.com/saadkamal/opensky)** (MIT, v0.9.21) — all original desktop-control capabilities come from Opensky, and its copyright notice is kept in [LICENSE](LICENSE). Other foundations: **Electron** / electron-builder / electron-updater (MIT), **Tesseract.js** (OCR), **whisper.cpp** (local speech), **llama.cpp** running **Qwen3-VL 2B** (local vision), **koffi**, **ws**, **marked**. [OpenAI Skydive](https://openai.com/index/meet-skydive/) inspired the concept only; no OpenAI code is used. AI models and hosted services (Zhipu GLM, DeepSeek, Kimi, Qwen, Doubao, MiniMax, GPT, Gemini, Claude, …) belong to their respective vendors under their own terms — SkyVox ships no model weights and no API keys.

## 可用模型 / Supported models

Every model family SkyVox can drive — **国产（Chinese）+ 国外（global）+ 本地离线（on-device）**. Pick one in setup, or later in **Settings → Your AI**.

### 1) 国产模型：本分支逐项实测（26 个，2026-12-30）

`npm run probe:cn` 对每个模型发三项请求：**对话**、**看图（读屏用）**、**工具调用（操控电脑用）**。三项全过 = 完整体验。原始记录：[docs/COMPATIBILITY.md](docs/COMPATIBILITY.md)

| 模型                                            | 厂商 / 接入                   | 对话 | 看图读屏        | 工具调用 | 备注                                           |
| ----------------------------------------------- | ----------------------------- | ---- | --------------- | -------- | ---------------------------------------------- |
| `glm-5.3-flash`                                 | 智谱 Coding Plan              | ✅   | ✅              | ✅       | **预设默认，推荐**；默认低思考下单步 1.7–2.2 s |
| `glm-5.3-flashx`                                | 智谱 Coding Plan              | ✅   | ✅              | ✅       | 该系列最快                                     |
| `glm-5.3-flashx-legal`                          | 智谱 Coding Plan              | ✅   | ✅              | ✅       | 最快：看图 1.3 s、工具 3.5 s                   |
| `glm-5.4`                                       | 智谱 Coding Plan              | ✅   | ✅              | ✅       | 三项全过                                       |
| `qwen3-vl-plus`                                 | 通义千问                      | ✅   | ✅              | ✅       | 三项全过，快                                   |
| `qwen3.8-omni-flash`                            | 通义千问                      | ✅   | ✅              | ✅       | 三项全过                                       |
| `qwen3.7-plus`                                  | 通义千问 / 阿里云 Coding Plan | ✅   | ✅              | ✅       | 三项全过                                       |
| `qwen3.8-max`                                   | 通义千问                      | ✅   | ✅              | ✅       | 三项全过                                       |
| `qwen3.6-plus`                                  | 通义千问 / 阿里云 Coding Plan | ✅   | ✅              | ✅       | 三项全过；工具调用偏慢（35 s）                 |
| `qwen4-max`                                     | 通义千问                      | ✅   | ✅              | ✅       | 三项全过                                       |
| `kimi-k3.1-pro`                                 | Kimi 开放平台                 | ✅   | ✅              | ✅       | 三项全过；工具参数规范                         |
| `deepseek-v4.1-flash`                           | DeepSeek                      | ✅   | ✅              | 未测\*   | 看图正确返回 `HELLO 42`；工具项额度用尽        |
| `glm-5.3`                                       | 智谱 Coding Plan              | ✅   | ❌ 纯文本       | ✅       | 可打字操控，不能读屏                           |
| `glm-4.7`                                       | 智谱                          | ✅   | ❌ 纯文本       | ✅       | 同上                                           |
| `glm-4.6`                                       | 智谱                          | ✅   | ❌ 纯文本       | ✅       | 同上                                           |
| `glm-4.5-air`                                   | 智谱                          | ✅   | ❌ 纯文本       | ✅       | 同上                                           |
| `glm-4.5`                                       | 智谱                          | ✅   | ❌ 纯文本       | ✅       | 同上                                           |
| `qwen-plus`                                     | 通义千问                      | ✅   | ❌ 该端点无视觉 | ✅       | 同上                                           |
| `glm-5.2` · `glm-5.1` · `glm-5` · `glm-5-turbo` | 智谱 Coding Plan              | ✅   | 未测            | 未测     | 只测了对话                                     |
| `deepseek-v4.1-flash-1214`                      | DeepSeek                      | ✅   | 未测            | 未测     | DeepSeek 最快回答 4.0 s                        |

\* 经中转实测：对话 8.1 s、看图 9.9 s 通过，工具项在额度用尽前未测。另 `kimi-k3`、`deepseek-v4-flash-0731`、天翼 `Xing4.1-preview` 因 403 / 额度被挡，不是能力结论。

### 2) 国产厂商预设：20 家，一键填入（不限于上表模型）

| 预设                   | 接入地址                                            | 登录方式                                                                  |
| ---------------------- | --------------------------------------------------- | ------------------------------------------------------------------------- |
| 智谱 GLM               | `https://open.bigmodel.cn/api/paas/v4`              | API Key                                                                   |
| 智谱 Coding Plan       | `https://open.bigmodel.cn/api/coding/paas/v4`       | API Key（套餐）                                                           |
| DeepSeek 深度求索      | `https://api.deepseek.com/v1`                       | API Key                                                                   |
| Kimi 开放平台          | `https://api.moonshot.cn/v1`                        | API Key                                                                   |
| Kimi Code 会员订阅     | `https://api.kimi.com/coding/v1`                    | **会员账号 OAuth 设备码登录**                                             |
| 通义千问 阿里云百炼    | `https://dashscope.aliyuncs.com/compatible-mode/v1` | API Key                                                                   |
| 阿里云 Coding Plan     | `https://coding.dashscope.aliyuncs.com/v1`          | API Key（套餐）                                                           |
| 通义千问 Qwen 订阅     | `https://portal.qwen.ai/v1`                         | **订阅账号 OAuth 设备码登录**                                             |
| 豆包 · 火山方舟        | `https://ark.cn-beijing.volces.com/api/v3`          | API Key                                                                   |
| 豆包订阅（Agent Plan） | `https://ark.cn-beijing.volces.com/api/plan/v3`     | **豆包订阅账号登录（火山 SSO 浏览器授权，自动读取 Agent Plan 专属 Key）** |
| MiniMax                | `https://api.minimaxi.com/v1`                       | API Key                                                                   |
| 硅基流动 SiliconFlow   | `https://api.siliconflow.cn/v1`                     | API Key                                                                   |
| 阶跃星辰 StepFun       | `https://api.stepfun.com/v1`                        | API Key                                                                   |
| 腾讯混元               | `https://api.hunyuan.cloud.tencent.com/v1`          | API Key                                                                   |
| 讯飞星火               | `https://spark-api-open.xf-yun.com/v1`              | API Key                                                                   |
| 百川智能               | `https://api.baichuan-ai.com/v1`                    | API Key                                                                   |
| 魔搭 ModelScope        | `https://api-inference.modelscope.cn/v1`            | API Key                                                                   |
| 百度千帆               | `https://qianfan.baidubce.com/v2`                   | API Key                                                                   |
| 天翼星辰 TeleAI        | `https://api-maas.teleai.com.cn/v1`                 | API Key                                                                   |
| Gitee AI 模力方舟      | `https://ai.gitee.com/api/v1`                       | API Key                                                                   |

零一万物（服务已下线）未列入预设；其它国产模型只要是 OpenAI 兼容端点，选「自定义 / 你的服务器」填地址和 Key 一样能用。

### 3) 国外模型 / 海外服务

| 服务                       | 怎么连                                                            | 内置可直接选的模型                                                                                                                                                         |
| -------------------------- | ----------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **ChatGPT（OpenAI 账号）** | **ChatGPT 账号登录**（复用 Codex 登录，无需 API Key，用套餐额度） | GPT-6.3 Astra、GPT-6.2 Sol、GPT-6.1 Terra                                                                                                                                  |
| **OpenAI API**             | API Key（`sk-…`）                                                 | `gpt-6.1-terra`、`gpt-6.2-sol`、`gpt-realtime-2.1`（实时语音）                                                                                                             |
| **Google Gemini**          | API Key（`AIza…` / `AQ.…`）                                       | `gemini-4-live`、`gemini-3.8-live`（实时看屏 + 语音）、`gemini-4-neon`                                                                                                     |
| **OpenRouter**             | API Key（`sk-or-…`）                                              | `openai/gpt-6.1-terra`、`anthropic/claude-haiku-5.5`、`google/gemini-4-neon`、`google/gemini-3.8-live`；可浏览整个 OpenRouter 目录（Claude、GPT、Gemini 等）               |
| **Vercel AI Gateway**      | API Key（`vck_…`）                                                | `openai/gpt-6.1-terra`、`anthropic/claude-haiku-5.5`、`google/gemini-4-neon`                                                                                               |
| **TrustedRouter**          | API Key（`sk-tr-v1-…`）                                           | `anthropic/claude-haiku-5.5`（Anthropic Claude）；可浏览目录                                                                                                               |
| **DeepSeek**               | API Key                                                           | `deepseek-flash`（默认关思考）                                                                                                                                             |
| **任意 OpenAI 兼容服务器** | 填地址（+ Key）                                                   | Ollama（`qwen3-vl:2b-instruct`、`qwen3-vl:4b`、`qwen3-vl:8b`、`gemma3:4b` 等）、MonstarX Studio（`Qwen4 35B-A3B` 等）、LM Studio、vLLM、Azure OpenAI（填部署名）、各类中转 |

### 4) 本地离线（不联网也能用）

| 能力          | 模型                                      | 说明                        |
| ------------- | ----------------------------------------- | --------------------------- |
| 看屏幕 + 对话 | **Qwen3-VL 2B**（内置，一次 1.9 GB 下载） | Mac / Windows，全程不出本机 |
| 语音转文字    | **Whisper**（内置）                       | 默认路径，74 种语言         |
| 旧版兼容      | MiniCPM-o 4.5                             | 0.8.0 之前连过的仍可用      |

### 三种连接方式 / Three ways to connect

- **API Key**：一个输入框，粘贴即识别厂商（OpenAI / Google / OpenRouter / Vercel / DeepSeek / TrustedRouter，或 20 家国产预设，或自定义服务器）。
- **厂商订阅账号登录**：Kimi Code 会员、通义千问 Qwen 订阅走官方同名 OAuth 设备码；豆包订阅（Agent Plan）走官方 Ark CLI 的火山 SSO 浏览器授权（自动下载并校验官方 CLI 到应用数据目录，登录后读取 Agent Plan 专属 API Key，无需手填）。Token / Key 用 Electron `safeStorage` 加密保存并自动续期。
- **ChatGPT 账号登录**：一键沿用你的 ChatGPT 套餐；另外支持本地模型（Ollama / LM Studio / vLLM / Azure OpenAI 等）。

### 本分支还优化了什么

|                              |                                                                                                                                                                                                                                      |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **默认最低思考强度**         | 「你的 AI」设置页新增**思考强度**（已关闭 / 低 / 高 / 最高，默认**低**），按厂商翻译为 `reasoning_effort` / `thinking` / `enable_thinking`。实测 `glm-5.3-flash` 单步 6–9 s → 1.7–2.2 s；本机「打开记事本输入一行」约 15 s → 7.6 s。 |
| **模型选择器按视觉能力排序** | 订阅端点常把纯文本模型（如 `glm-4.5`）排在前面，本分支把能看图的排最前（`sightRank`），安装时的屏幕体检一次通过。                                                                                                                    |
| **实测脚本**                 | `npm run probe:cn`：对任意 OpenAI 兼容端点跑 对话 / 看图 / 桌面工具调用 三项测试并打印 PASS/FAIL 与耗时。                                                                                                                            |
| **自带 CI 打包**             | `.github/workflows/cn-release.yml`：推 `cn-*` tag 或手动触发即产出 Windows 安装包 / ZIP 与 Linux AppImage / tar.gz。                                                                                                                 |

<p align="center">
  <img src="docs/screenshots/cn-vendors.png" width="400" alt="SkyVox setup: 20 Chinese provider presets">
  <img src="docs/screenshots/cn-device-code.png" width="400" alt="SkyVox: sign in with a Kimi Code subscription using a device code">
</p>
<p align="center">
  <img src="docs/screenshots/cn-ai-step.png" width="280" alt="SkyVox setup: Chinese models entry">
  <img src="docs/screenshots/cn-model-check.png" width="280" alt="SkyVox setup: model screen check">
  <img src="docs/screenshots/cn-sign-in.png" width="280" alt="SkyVox setup: sign in with an existing subscription">
  <img src="docs/screenshots/cn-thinking.png" width="280" alt="SkyVox: Thinking effort setting in Your AI">
</p>

更完整的说明（架构、登录流程、如何构建、已知限制）见 **[docs/CN_FORK.md](docs/CN_FORK.md)** 与 **[docs/COMPATIBILITY.md](docs/COMPATIBILITY.md)**。

---

<!-- SkyVox banner — end -->

<p align="center">
  <a href="https://saadkamal.github.io/opensky/"><img src="docs/social.png" width="600" alt="SkyVox — Your computer, by voice. Open source. Use your ChatGPT plan, your own key or local AI."></a>
</p>

# The best open-source alternative to OpenAI Skydive

**SkyVox is a free AI desktop agent for macOS, Windows and Linux.** Tell it what to do by voice or text. It can open apps, point to buttons, click, scroll and type across windows. Sign in with ChatGPT, use your own API key, or [keep everything on your computer](docs/local.md). Voice works as soon as you install it.

**[Download SkyVox](#download)** · [33-second demo](https://saadkamal.github.io/opensky/#demo) · [Quick start](#quick-start) · [Compare with Skydive](#skyvox-vs-openai-skydive) · [FAQ](#frequently-asked-questions) · [74 languages](docs/languages/README.md)

**📣 [Thank you, and where I want to take SkyVox](ANNOUNCEMENT.md).** A note from Saad to everyone who’s using SkyVox or helping to build it.

[Community discussions](https://github.com/saadkamal/opensky/discussions) · [Roadmap and where to help](ROADMAP.md) · [Product guide](PRODUCT.md) · [Every screen](design/SCREENS.md) · [Contributing](CONTRIBUTING.md) · [Security and privacy](SECURITY.md) · [How decisions are made](GOVERNANCE.md)

<p align="center">
  <a href="https://saadkamal.github.io/opensky/#demo"><img src="docs/demo/opensky.gif" width="640" alt="Asked to pull up reviews for a pink camera, SkyVox opens the review and spots that it covers the white version."></a>
</p>

**“Can you pull up the reviews?”** I was shopping for a pink camera. SkyVox found the only review and pointed out that it was for the white version. [How I recorded it](#shopping-by-voice).

<p align="center">
  <a href="https://github.com/saadkamal/opensky/actions/workflows/ci.yml"><img alt="Build and test" src="https://github.com/saadkamal/opensky/actions/workflows/ci.yml/badge.svg"></a>
  <a href="https://github.com/saadkamal/opensky/releases"><img alt="GitHub release" src="https://img.shields.io/github/v/release/saadkamal/opensky?color=2768ed&amp;label=download"></a>
  <a href="LICENSE"><img alt="MIT license" src="https://img.shields.io/badge/license-MIT-1767d6"></a>
  <a href="docs/linux.md"><img alt="Omarchy setup" src="https://img.shields.io/badge/Omarchy-Hyprland-165d74"></a>
</p>

## Download

[SkyVox 1.0.0](https://github.com/saadkamal/opensky/releases/tag/v1.0.0) · [SHA-256 checksums](https://github.com/saadkamal/opensky/releases/download/v1.0.0/SHA256SUMS) · [Build from source](#build-from-source)

| Desktop               | Download                                                                                                                                                                                                                     | First launch                                                                                                             |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| macOS · Apple Silicon | [**Mac installer (.dmg)**](https://github.com/saadkamal/opensky/releases/download/v1.0.0/SkyVox-1.0.0-mac-arm64.dmg) · [ZIP](https://github.com/saadkamal/opensky/releases/download/v1.0.0/SkyVox-1.0.0-mac-arm64.zip)       | Open the DMG and drag SkyVox to Applications.                                                                            |
| Windows · x64         | [**Windows installer (.exe)**](https://github.com/saadkamal/opensky/releases/download/v1.0.0/SkyVox-1.0.0-win-x64-Setup.exe) · [ZIP](https://github.com/saadkamal/opensky/releases/download/v1.0.0/SkyVox-1.0.0-win-x64.zip) | Run Setup. For the ZIP, extract the whole folder and open `SkyVox.exe`.                                                  |
| Linux · x64           | [**AppImage**](https://github.com/saadkamal/opensky/releases/download/v1.0.0/SkyVox-1.0.0-linux-x64.AppImage) · [tar.gz](https://github.com/saadkamal/opensky/releases/download/v1.0.0/SkyVox-1.0.0-linux-x64.tar.gz)        | Install the [desktop tools](docs/linux.md) and make the AppImage executable. For tar.gz, extract it and run `./opensky`. |

**The Mac and Windows downloads are signed.** Apple also notarized the Mac app and disk image.

**A Windows PC with an ARM processor?** Use the same Windows download. It includes ARM programs for speech and the private AI, and SkyVox picks them by itself.

**Updating from 0.8.0 or earlier?** Your AI, keys and settings stay. The app looks different and setup is new, so you may want to run **Settings → More → Set up again**. Leave Smart App Control enabled on Windows.

**Try it without an account or API key.** When setup asks you to choose an AI, press **Decide later** and finish. Type `label Hello` in the bar and press Enter. A label appears on your screen. Next, type `open downloads` to open your Downloads folder. Both commands run on your computer.

**Voice is included.** Setup asks for your microphone and tries it with you. By default, speech becomes text on your computer. With a live conversation, your voice goes to the AI you chose. **Settings → Voice** shows who hears you, so check it before you speak. If you said no to the microphone, open **Settings → Access → Microphone**.

**Using Omarchy?** Follow the [Hyprland guide](docs/linux.md) to float the bar and bind shortcuts to show and stop it. Use one active display on Hyprland. X11 uses `xdotool`.

**Using GNOME on Wayland?** [Set up the desktop portal](docs/linux.md#gnome-on-wayland). Approve GNOME’s permission dialog when it opens.

**Using niri or Sway?** Try the [experimental mode](docs/linux.md#niri-and-sway) for `scroll`, `screenshot`, `open` and `label` on one active display. Keyboard commands, voice and model requests are disabled.

### Updates

SkyVox keeps itself up to date. Once a day, it gets new versions from GitHub in the background, about 190 MB each and about 320 MB on a Mac, and installs them when you quit. If you’d rather not wait, press **Restart** when the bar says an update is ready. It never restarts by itself. Before the first check, a message tells you about this and lets you turn it off. You can change it under **Settings → More → Updates**, or choose **Check for updates** there or in the menu bar or tray.

On 0.9.0 or earlier, choose **Check for updates** once to get this. If you’re on Windows 0.6.0, quit SkyVox from the tray and run the latest installer once.

Keep the AppImage in a folder you can write to. The Windows ZIP, the Linux archive and an app that runs from the disk image can’t replace themselves, so SkyVox shows you a link to the new version.

## Quick start

Open SkyVox and follow setup. It tries your microphone, helps you choose an AI, turns on what your computer needs to allow and lets you practice three short requests.

<p align="center">
  <img src="docs/screenshots/setup-ai.png" width="640" alt="Choose your AI: use ChatGPT, keep it on this Mac, use an API key or connect your own server">
</p>

| Choose                                 | What it means                                                                                                                        |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| **Use ChatGPT**                        | Sign in with the account you have. Requests count toward your plan. Best for most people.                                            |
| **Keep it on this Mac** or **this PC** | Private and free after one 1.9 GB download. Nothing you say or show leaves your computer. On Mac and Windows.                        |
| **Use an API key**                     | Paste a key from OpenAI, Google, OpenRouter, Vercel, DeepSeek or TrustedRouter. SkyVox recognizes whose it is. You pay that company. |
| **Connect your own server**            | Enter the address of Ollama, MonstarX Studio, LM Studio, vLLM, Azure OpenAI or anything else that speaks the OpenAI API.             |

[More about each one](#choose-a-connection) · [Costs](#what-does-it-cost) · [Screenshots](#inside-skyvox) · [What each company receives](SECURITY.md#what-leaves-your-computer)

Press <kbd>Ctrl</kbd> + <kbd>Space</kbd> (<kbd>⌃</kbd> <kbd>Space</kbd> on a Mac) or choose **Ask SkyVox** from the menu bar or tray. If SkyVox isn’t listening yet, press the microphone. Typing in the bar stops listening. Drag the bar to move it. Point at it to see the settings button. If another app already uses the shortcut, press a new one under **Settings → Shortcut**.

With several displays, SkyVox works on the one you’re using. To keep it on one, choose **Settings → More → Screen to share until you quit**. You can [keep typing in another app](docs/commands.md#your-mouse-and-opensky) while SkyVox reads the screen or presses a supported button.

To have SkyVox ready when you sign in, turn on **Settings → Open at login**. It starts quietly and waits for the shortcut. Starting at login doesn’t turn on the microphone or screen sharing, and SkyVox doesn’t listen until you open the bar. To close it completely, choose **Quit SkyVox** in the menu bar or tray.

After quitting, open SkyVox from the Windows Start menu or the Mac Applications folder. On Linux, set up a [launcher shortcut](docs/linux.md#4-open-opensky-from-a-launcher). The [Omarchy shortcuts](docs/linux.md#3-set-up-shortcuts-on-omarchy) let you start SkyVox with **Super + Alt + O**.

> [!IMPORTANT]
> Press **Stop** to end what SkyVox is doing. With local speech recognition, you can also say **Stop** on its own. It ends the work first, and listening when you say it again. SkyVox turns speech into text locally by default and starts listening when you open the bar. Hiding it stops listening. When the AI hears you directly, press the microphone to start or turn on **Settings → Voice → Start listening when SkyVox opens**. No hand free? Turn on **Start with “Hey SkyVox”** there. The microphone then stays on, and only your computer listens for those words. **A live conversation shares your mic and the selected screen with your AI provider while listening, even when you’re silent.** Close private windows and watch each action. [What leaves your computer?](SECURITY.md)

Where global shortcuts work, press <kbd>Esc</kbd> during a task to stop. Press it again within a second to hide the bar. On Hyprland, use the [stop shortcut](packaging/omarchy/opensky.lua) or run `opensky --stop`.

**Try “point to the Search button.”** SkyVox checks the active window locally first. When it finds a matching control, it can point without sending a new screenshot to the model. For supported buttons, it can perform a requested click without moving your mouse. [How targeting works](docs/commands.md#how-opensky-checks-a-target)

**When does it ask first?** Before it sends, buys, deletes, moves or records something, SkyVox shows exactly what it’s about to do. Press **Allow** or say it with the number in the question. Prefer to approve every click and keystroke? Choose that under **Settings → Ask before**. [What it asks about](SECURITY.md#when-opensky-asks-first)

**Prefer to choose by number?** On Mac, Windows or X11, type `show numbers` to label the controls in the active window. If the one you want has a 2 beside it, type `click 2` and check the preview before approving. [Choose a control by number](docs/commands.md#choose-a-control-by-number)

**Doing the same thing every day?** [Save a workflow](docs/commands.md#save-and-replay-a-workflow) to repeat a short sequence of local commands. For example, save the steps for searching a page, then tell SkyVox what to find each time.

**Working with a small button?** On supported connections, your AI can ask for a close-up. SkyVox checks the same spot again before clicking. In a saved workflow, try `expect selected Page 1` before `click Next` to keep a second run from skipping a page.

**Want to fill a web form by name?** Type `open browser https://example.org/` to try a [separate browser window](docs/browser.md). You choose the site and approve each click or replacement. These typed commands work without an AI. To see how we test for wrong clicks and missed stops, see the [desktop benchmarks](docs/desktop-benchmarks.md).

**Want to use your mouse while it works?** Go ahead. On Mac and Windows, SkyVox shows its own blue pointer, and moving your mouse doesn’t stop it. Typing does, and so does **Stop**. [How it shares the mouse](docs/commands.md#your-mouse-and-opensky)

### Use your language

<p align="center">
  <a href="docs/languages/es.md">Español</a> ·
  <a href="docs/languages/fr.md">Français</a> ·
  <a href="docs/languages/de.md">Deutsch</a> ·
  <a href="docs/languages/pt-BR.md">Português</a> ·
  <a href="docs/languages/ar.md">العربية</a> ·
  <a href="docs/languages/sw.md">Kiswahili</a> ·
  <a href="docs/languages/hi.md">हिन्दी</a> ·
  <a href="docs/languages/bn.md">বাংলা</a> ·
  <a href="docs/languages/zh.md">简体中文</a> ·
  <a href="docs/languages/ja.md">日本語</a> ·
  <a href="docs/languages/ko.md">한국어</a> ·
  <a href="docs/languages/README.md"><strong>All languages →</strong></a>
</p>

Onboarding, settings, and the main controls follow your operating system’s preferred language, with English as the fallback. The app includes English, Korean, Simplified Chinese and Traditional Chinese.

For Chinese, an explicit script (`zh-Hans` or `zh-Hant`) takes priority. Otherwise Taiwan, Hong Kong, and Macao use Traditional Chinese and other Chinese locales use Simplified Chinese.

**Settings → Voice → Language** controls commands and replies independently. Changing the interface language does not change built-in command syntax or which languages a model understands.

[Read SkyVox’s README in 74 languages](docs/languages/README.md). Each guide covers installation, permissions, choosing a model, local voice control, latency, costs and troubleshooting. I kept the setting names in English so you can find them in the app.

Does a sentence sound awkward in your language? [Suggest a correction in a comment](https://github.com/saadkamal/opensky/discussions/176). You can reply in your own language.

Open **Settings → Voice → Language**. Leave it on **Automatic** to switch languages, or pick one for short voice commands and replies.

Try typing `Desplázate hacia abajo`, `مرر للأسفل`, `Sogeza chini` or `向下滚动` in Automatic mode. All four scroll down locally. More complex requests depend on your model. The speech model in the app understands many languages. [See which commands it recognized and how long they took](docs/benchmarks/whisper.md).

## SkyVox vs. OpenAI Skydive

Both apps let you control your desktop by voice or text. With SkyVox, you choose the model and whether it processes your screen and audio locally or in the cloud.

|                  | SkyVox                                                                                                                | OpenAI Skydive                                        |
| ---------------- | --------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------- |
| Desktop          | [macOS, Windows and Linux downloads](#download)                                                                       | ChatGPT desktop app for macOS 26 or later             |
| Access           | Free under the [MIT license](LICENSE). Built-in commands need no account. Hosted models can cost extra.               | Eligible ChatGPT Pro plans and Business Premium seats |
| Voice and screen | [Speech on your computer](docs/local.md), screenshots on demand, or a live conversation with Gemini or OpenAI         | Live screen video and microphone audio in voice mode  |
| Models           | [ChatGPT, Gemini, OpenAI Realtime, OpenRouter, TrustedRouter, local models and compatible APIs](#choose-a-connection) | OpenAI models in ChatGPT                              |

Skydive availability varies by region. See [OpenAI’s access guide](https://learn.chatgpt.com/docs/features/skydive) and [launch announcement](https://openai.com/index/meet-skydive/) for the December 2026 details.

[Tokenstrom’s comparison of open-source Skydive alternatives](https://tokenstrom.com/posts/skydive-for-free-the-open-source-clones-compared-and-where-local-hits/) recommends SkyVox for Windows and Linux. You can [check the latency measurements](#how-fast-is-it) and [inspect the test setup](https://saadkamal.github.io/opensky/inside-opensky/).

## Shopping by voice

I asked SkyVox to open Chrome, find a pink Instax Mini 13 at JB Hi-Fi and check the review. Then I asked it to add the camera to my cart and show me the result. I stopped before checkout.

[![Watch the 33-second SkyVox demo of shopping by voice on Linux](docs/demo/shopping-preview.jpg)](https://saadkamal.github.io/opensky/#demo)

[**Watch with captions · 33 seconds**](https://saadkamal.github.io/opensky/#demo) · [Download the MP4](https://saadkamal.github.io/opensky/demo/shopping.mp4) · [Latency tests](#how-fast-is-it)

I recorded this on Linux with ChatGPT and GPT-6.3 Astra in Fast mode. The run took 73 seconds. I trimmed the pauses and added a generated voiceover and music.

## From 2048 to a new wallpaper

**“Hey SkyVox, can you open Chrome?”** I play a few moves, hand over the game, then ask SkyVox to put a screenshot of the board beside a poem in LibreOffice. We plan a night of stargazing in Excalidraw and pick a new desktop background from the Webb gallery.

[![Play the 3 minute 40 second SkyVox desktop demo on Linux](docs/demo/stargazing-preview.jpg)](https://saadkamal.github.io/opensky/#stargazing)

[**Watch with captions · 3 min 40 s**](https://saadkamal.github.io/opensky/#stargazing) · [MP4](https://saadkamal.github.io/opensky/demo/stargazing.mp4) · [How I recorded it and image credits](https://saadkamal.github.io/opensky/#recording)

I edited together several real Linux runs, shortened the waits and added a voiceover. For unedited timings, see [the latency tests](#how-fast-is-it).

## Inside SkyVox

<table>
<tr><td width="50%"><img src="docs/screenshots/bar-typing.png" alt="The small bar with a typed question about a budget"></td><td width="50%"><img src="docs/screenshots/bar-reply.png" alt="The bar with a short answer below it"></td></tr>
<tr><td align="center">Type or say what you want</td><td align="center">Read the answer and ask more</td></tr>
<tr><td><img src="docs/screenshots/setup-welcome.png" alt="Setup opens on a night sky over mountains"></td><td><img src="docs/screenshots/setup-access.png" alt="Setup shows what SkyVox is allowed to do"></td></tr>
<tr><td align="center">Set up by voice</td><td align="center">Stay in control of what it can do</td></tr>
<tr><td><img src="docs/screenshots/settings-main.png" alt="Settings inside the bar, with your AI, voice, when to ask, access and the shortcut"></td><td><img src="docs/screenshots/settings-ask.png" alt="Choose when SkyVox asks: only when it matters, every click and keystroke, or never"></td></tr>
<tr><td align="center">Change one thing at a time</td><td align="center">Decide when it asks first</td></tr>
</table>

These screenshots show SkyVox on macOS with sample data. [See every screen](design/SCREENS.md).

## How fast is it?

**“Scroll down” took 266 ms** on my Mac with local Whisper and my ChatGPT subscription connected. I measured from the last voiced audio block to the first changed pixels in an offscreen Electron window. I picked GPT-6.1 Terra for harder requests. The scroll itself used **zero screenshots, zero model calls and no OpenAI API key**. With just Whisper, the median was 267 ms.

All 20 warm scrolls went the right way in **262–271 ms**. I used generated speech on an M3 Max. A real microphone, OS input and physical display add work. Finding a button or finishing a task takes a different test.

**[Get the same setup, see how it works and rerun the test →](docs/fast-voice.md)** · [Raw data](docs/benchmarks/README.md) · [Engineering blog](https://saadkamal.github.io/opensky/inside-opensky/)

### Which setup should I use?

| I want to…                            | I’d start with                                                                                                                                      | What I measured                                                                                                      |
| ------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| Get started with live screen sharing  | A [Google AI Studio key](https://aistudio.google.com/apikey) with **Live conversation** turned on. One connection handles voice and screen updates. | **1.31 s** to request a label after a color change.                                                                  |
| Navigate quickly with my ChatGPT plan | **ChatGPT**, with **Turn speech into text on this computer** on. Select Terra if your account offers it.                                            | **266 ms** to see a scroll in the test window. A request that needs ChatGPT takes longer.                            |
| Keep speech and images on my computer | **Keep it on this Mac** or **this PC**, which uses Qwen3-VL 2B. I timed the same model in [Ollama](docs/local.md#ollama).                           | **1.14 s** for the 2B model to point at a control from a screenshot. Built-in scroll commands skip the vision model. |

Those are three different tasks. [How I timed each one](docs/latency.md)

### What if the screen changes while I talk?

I asked Gemini Live to label the background color on a simulated desktop. Halfway through the voice clip, I switched the screen from blue to red. **All eight runs came back red**, four per model.

| Live model                       | Time to connect | End of speech to first action request |
| -------------------------------- | --------------: | ------------------------------------: |
| Gemini 4 Live · Google AI Studio |          0.83 s |                            **1.31 s** |
| Gemini 3.8 Live · OpenRouter     |          3.47 s |                            **1.16 s** |

These are medians from real API calls with generated speech. Setup happens once per session. The second timer starts at the end of the clip and stops when an action is ready, before any click or keystroke. [See all eight runs and try the test yourself](docs/latency.md).

### How fast are local models?

I asked each model to point at seven controls in the [original screenshots](docs/benchmarks/screenshots/). The clock starts with an image in memory and stops when SkyVox has checked the proposed mark. Every attempt counts, including misses.

| Vision model                                                                    | Median wait | Points inside the control |
| ------------------------------------------------------------------------------- | ----------: | ------------------------: |
| Qwen3-VL 2B · Ollama                                                            |  **1.14 s** |                       7/7 |
| Gemma 3 4B · Ollama                                                             |      1.58 s |                       1/7 |
| Qwen4 35B-A3B · [MonstarX Studio](https://github.com/saadkamal/monstarx-studio) |      1.77 s |                       7/7 |
| Qwen3-VL 4B · Ollama                                                            |      2.33 s |                       7/7 |
| Qwen3-VL 8B · Ollama                                                            |      4.94 s |                       7/7 |

**MiniCPM Live** answered a different question. I changed the color of a circle while speaking. It named the new color in all six warm trials, with a median wait of **1.31 s** for text. Studio’s Memory Saver reduced the server’s sampled peak from **11.47 to 9.89 GiB** in a separate session. MiniCPM can answer questions on its own. For desktop actions, choose a vision model and Whisper.

[Run locally](docs/local.md) · [How I timed each task and corrected a scoring error](docs/latency.md#local-models) · [Raw results](docs/benchmarks/)

### Does it work like [Skydive](https://learn.chatgpt.com/docs/features/skydive)?

[OpenAI’s Skydive](https://openai.com/index/meet-skydive/) streams screen video and voice to the model while it works. SkyVox’s closest option is **Gemini Live**. It streams speech and checks for screen changes about once a second. A change immediately after a frame can take nearly a second to show up.

For “scroll down” I took a shortcut. Whisper starts transcribing while SkyVox waits for the pause at the end of the command. If you keep talking, SkyVox throws away that early transcript. If you stop and the command matches, it can scroll immediately.

![SkyVox starts local transcription during the pause. An exact command scrolls locally. Requests that need vision take a separate route.](docs/voice-paths.svg)

[OpenAI’s speed test](https://openai.com/index/meet-skydive/) starts with new information on screen and ends with a click. My scroll test starts with the end of speech and measures a page moving. The results can’t establish which app is faster.

## Choose a connection

Choose an AI in setup, or change it later under **Settings → Your AI**. The one you have stays until the new one works. [Compare three setups](docs/fast-voice.md)

| In setup                       | How it works                                                                                                                                                                                                                                    | What you need                                                                                                                                           |
| ------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Use ChatGPT                    | Speech becomes text on your computer by default, and exact navigation and screenshot commands stay there. Other requests send the text and a screenshot. If [speech to text is off](#who-hears-my-voice), ChatGPT gets your voice clip instead. | A ChatGPT account. SkyVox gets OpenAI’s sign-in program for you if you don’t have Codex or yours is too old.                                            |
| Keep it on this Mac or this PC | Qwen3-VL 2B and speech recognition both run on your computer.                                                                                                                                                                                   | A 1.9 GB download, once. Mac and Windows.                                                                                                               |
| API key · OpenAI               | Sends text and a screenshot on demand, with storage turned off. Starts with `gpt-6.1-terra`. **Live conversation** uses `gpt-realtime-2.1`.                                                                                                     | [OpenAI API key](https://platform.openai.com/api-keys). Billed separately from ChatGPT.                                                                 |
| API key · Google               | Starts with Gemini 4 Live, which streams your voice and screen while you talk. Turn off **Live conversation** to send text and a screenshot on demand with `gemini-4-neon`.                                                                     | [Google Gemini API key](https://aistudio.google.com/apikey)                                                                                             |
| API key · OpenRouter           | Sends text and a screenshot on demand. Starts with `openai/gpt-6.1-terra`. **Live conversation** uses `google/gemini-3.8-live`.                                                                                                                 | [OpenRouter key](https://openrouter.ai/settings/keys)                                                                                                   |
| API key · Vercel AI Gateway    | Sends text and a screenshot on demand. Starts with `openai/gpt-6.1-terra`.                                                                                                                                                                      | [AI Gateway key](https://vercel.com/d?to=%2F%5Bteam%5D%2F%7E%2Fai-gateway%2Fapi-keys)                                                                   |
| API key · DeepSeek             | Sends text and a screenshot on demand. Starts with `deepseek-flash`, with thinking off.                                                                                                                                                         | [DeepSeek API key](https://platform.deepseek.com/api_keys)                                                                                              |
| API key · TrustedRouter        | Sends text and a screenshot on demand. Starts with `anthropic/claude-haiku-5.5`.                                                                                                                                                                | [TrustedRouter key](https://trustedrouter.com/console/api-keys)                                                                                         |
| Connect your own server        | Sends text and screenshots to your address, and nowhere else.                                                                                                                                                                                   | An address, a model that can see pictures and use tools, and a key if your server needs one. [Ollama and MonstarX Studio](docs/local.md) work this way. |

<details>
<summary>Signing in, changing models and tuning voice speed</summary>

- **ChatGPT.** Press **Use ChatGPT** and sign in. If you already use Codex, SkyVox uses that sign-in. On supported models such as [GPT-6.3 Astra](https://developers.openai.com/api/docs/models/gpt-6.3-astra), **Settings → Your AI → Speed → Fast** shortens the pause before sending a direct voice clip from 1.2 to 0.9 seconds. It uses more of your plan. A failed request never switches you to API billing.
- **Another model.** Open **Settings → Your AI**. SkyVox suggests a few. Choose **More models** to browse the rest. On a local server, SkyVox checks a new model when you select it.
- **Live conversation.** Turn it on under **Settings → Your AI**. Your voice and screen go to that company until you stop, and it costs more. **Stop** ends both. Replies appear as text in the bar.
- **Your own server.** For a server on this computer, use an address like `http://127.0.0.1:8080/v1`. On a trusted network, HTTP also works with a private IP such as `http://192.168.1.20:8080/v1` or a device name such as `http://studio.local:1234/v1`. HTTP is unencrypted. Use HTTPS for public addresses and other hostnames such as `gateway.example.com`, even if they resolve to a private IP. For a server on this computer, a private IP or a `.local` address, **Connect** just lists the models. Choose one and press **Continue** to test it with a tiny picture. For other addresses, SkyVox tests up to four models while building the list. If yours isn’t listed, type its name. [What the server receives and how to set an environment key](SECURITY.md#custom-gateways).
  For Azure OpenAI, enter `https://<resource>.openai.azure.com` and type your deployment name as the model.
- **API keys.** Paste your key in setup, or set `GEMINI_API_KEY`, `OPENROUTER_API_KEY`, `TRUSTEDROUTER_API_KEY`, `AI_GATEWAY_API_KEY`, `DEEPSEEK_API_KEY` or `OPENAI_API_KEY` before you open SkyVox. If you do both, SkyVox uses the key you paste. One OpenRouter key works for both ways of using it.
- **Ollama, MonstarX Studio and MiniCPM from 0.8.0.** If you connected one of these before, it keeps working. New connections to Ollama and Studio go through **Connect your own server**. MiniCPM Live can’t be chosen in the new setup.

</details>

## What does it cost?

SkyVox is free. Built-in commands and [local models](docs/local.md) have no API fees. ChatGPT uses your plan’s allowance.

For paid APIs, I assumed 30 six-second voice commands per hour, one action and a follow-up per command, and a new session every three commands.

| Connection                               | 1 hour | 5 hours | 8 hours |
| ---------------------------------------- | -----: | ------: | ------: |
| OpenAI · GPT-Realtime-2.1 mini           |  $0.22 |   $1.10 |   $1.76 |
| OpenAI · GPT-Realtime-2.1                |  $1.33 |   $6.63 |  $10.61 |
| Vercel AI Gateway · Gemini 4 Neon Fast   |  $0.92 |   $4.58 |   $7.34 |
| DeepSeek · V4.1 Flash, off-peak          |  $0.02 |   $0.12 |   $0.20 |
| OpenRouter · Gemini 4 Neon               |  $0.55 |   $2.76 |   $4.41 |
| Gemini Live · 10 min of sharing per hour |  $1.03 |   $5.14 |   $8.23 |
| Gemini Live · 60 min of sharing per hour |  $5.09 |  $25.45 |  $40.73 |

Both Gemini Live estimates cover the same 30 commands. The difference is how long you leave sharing on between requests. DeepSeek charges double during peak hours (01:00–04:00 and 06:00–10:00 UTC on weekdays, except Chinese public holidays). [See the rates and adjust the estimate for your own use](docs/costs.md). All amounts are in USD.

## Local commands

Type one command at a time to skip the model. If you’re already sharing your screen or mic, press **Stop** first to end that stream.

Try `open downloads`, `next tab`, `zoom in`, `double click` and `bold the selection`. For a follow-up, enter `scroll down a bit`, then `a little more` within 15 seconds. The same shortcuts work by voice whenever speech is turned into text on your computer.

[Browse the local commands and see what stays on your computer →](docs/commands.md)

| Type this                                         | What happens                                                 |
| ------------------------------------------------- | ------------------------------------------------------------ |
| `open calculator` · `open files` · `open browser` | Open an app. The available apps depend on your desktop.      |
| `scroll down` · `scroll up 400`                   | Scroll under the pointer.                                    |
| `click`                                           | Click at the pointer. Submit with Enter.                     |
| `type Hello`                                      | Type `Hello` into the active app.                            |
| `press primary+a`                                 | Send Command+A on Mac or Ctrl+A on Windows and Linux.        |
| `label Look here`                                 | Show a temporary label on the screen.                        |
| `screenshot`                                      | Copy the screen to the clipboard, replacing its contents.    |
| `record 3`                                        | Save a silent WebM in Movies or Videos. Choose 1–15 seconds. |

I ran `label` 20 times on an Apple Silicon Mac with the bar already open. The median was **7.7 ms** and the 95th percentile was **10.1 ms** from submission to the overlay update, before the screen refreshed. Try `npm run smoke` on your machine.

## Frequently asked questions

### Can I use SkyVox without ChatGPT?

Yes. Type [built-in commands](docs/commands.md) with no account, [run a model locally](docs/local.md) or connect another [provider](#choose-a-connection). A ChatGPT subscription is optional.

### Can voice control work offline?

Yes. Choose **Keep it on this Mac** or **this PC** in setup. After one 1.9 GB download, you can disconnect from the internet and ask SkyVox to scroll, find a button or explain what’s on screen. On Linux, or to use your own model, [set up offline voice control](docs/local.md).

### Who hears my voice?

Open **Settings → Voice** before you speak. It shows where your voice goes with the AI you’re using.

- **Your computer.** This is the default on Mac and Windows, and the only way with your own server, DeepSeek, Vercel or TrustedRouter. Your AI gets the text.
- **A live conversation.** Your voice goes to that AI while you talk.
- **ChatGPT.** If **Turn speech into text on this computer** is off, ChatGPT gets a voice clip of each request, provided the model understands speech. If it doesn’t, **Settings → Voice** says so and names a model that does. If it was off in an earlier version, it stays off after an update. On Linux it started off up to 0.9.20. Turn it on to keep the sound on your computer.
- **OpenRouter on Linux, if you connected it in 0.9.20 or earlier.** If the model you picked understands speech, OpenRouter and that model’s provider get a voice clip of each request. Choose the model again to send them the text instead.

If speech recognition on your computer fails, voice stops. SkyVox never sends the sound somewhere else instead.

### Why can’t I hear SkyVox?

It has no voice yet. Answers appear as text in the bar, also in a live conversation such as Gemini Live. So it isn’t your speakers or your sound settings.

### Does my own server hear my voice?

No. SkyVox turns speech into text on your computer, even when your model accepts audio.

If the transcript matches a built-in command like `scroll down`, SkyVox runs it locally. For requests that need the model, SkyVox sends the text and any required screenshots to your server. [What leaves your computer?](SECURITY.md#what-leaves-your-computer)

### Why does my custom gateway show JSON instead of taking an action?

If the bar shows `{"steps": ...}` or `</tool_call>`, the model may have written an action as plain text. SkyVox displays text in `message.content` and only considers actions sent through `message.tool_calls`. In **Settings → Your AI**, choose a model that supports both images and native tool calls. If you run the gateway, check that it forwards tool calls in the Chat Completions response.

### My antivirus program blocks SkyVox. What should I do?

SkyVox reads the buttons on your screen, moves the mouse and types for you. Harmful programs can do that too, so an antivirus program can take it for one, most often right after a new version. Leave your protection on and the files where it put them. It can also stop only the clicks. Then **Windows blocked this step** comes up in every app, not just in one.

1. **Check your download.** On Windows, right-click the installer and choose **Properties → Digital Signatures**. It should say **Monstar Lab Pte Ltd**. You can also compare the [SHA-256 checksum](#download).
2. **Report a false alarm** in your antivirus program. In Avast, for example, that’s **Quarantine → Send for analysis → False positive**. Only its maker can correct it. If it stops only the clicks and your download is genuine, you can add SkyVox to the programs it trusts.
3. **[Tell us](https://github.com/saadkamal/opensky/issues/new?template=bug.yml)** the name of the alert and of the file, and what you were doing.

If the signature or the checksum is different, delete the file and download SkyVox again from [the official page](https://github.com/saadkamal/opensky/releases/latest).

### Can I ask SkyVox to show me where to click?

Try **“Point to the mute button.”** SkyVox can mark the control on screen. It can also press the button for you. If that could cost something, it asks first. [When SkyVox asks](docs/commands.md#reviewing-an-action).

## Build from source

Use Node.js 24 and npm. On Linux, install the [desktop tools](docs/linux.md) first.

```sh
git clone https://github.com/saadkamal/opensky.git
cd opensky
node scripts/check-lockfile.js
npm ci --ignore-scripts
npm start
```

| Command                        | Purpose                                                                                                                                 |
| ------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run check`                | Check formatting and run the offline tests.                                                                                             |
| `npm run audit:deps`           | [Check dependencies](SECURITY.md#dependency-checks) for known vulnerabilities and verify registry signatures. Requires internet access. |
| `npm run test:scroll`          | Time a spoken scroll in an isolated window with [local Whisper](docs/fast-voice.md#run-the-test).                                       |
| `npm run test:gemini`          | Time a [Gemini Live request](docs/latency.md#run-it-yourself) with a simulated desktop. API charges may apply.                          |
| `npm run smoke`                | Launch an isolated graphical test with synthetic screen data.                                                                           |
| `npm run cli -- "request"`     | Run a text request from the [command line](docs/cli.md) without the app window.                                                         |
| `npm run pack`                 | Build and inspect an unpacked app for this OS.                                                                                          |
| `npm run dist`                 | Build installers and archives for your platform.                                                                                        |
| `npm run test:local -- ollama` | [Test a local model](docs/latency.md#local-models) on the sample screenshots.                                                           |

If you try SkyVox on a new desktop, I’d love to hear which shortcuts worked and whether the clicks landed where you expected. [Report a bug](https://github.com/saadkamal/opensky/issues/new?template=bug.yml) or [find your way around the code](CONTRIBUTING.md).

I built SkyVox with **[GPT-6.3 Astra](https://developers.openai.com/api/docs/models/gpt-6.3-astra) in Codex**. Astra wrote the app and tests, helped me cut latency and packaged the builds for all three platforms. [You choose the model](#choose-a-connection) when you run it.

## License

SkyVox is an independent project. You can use, change and fork the app under the [MIT license](LICENSE). The desktop drivers, tests and artwork are here too. You don’t need an SkyVox account or a private backend. Third-party tools, models and hosted services have their own terms. [Benchmark credits](demo/README.md#credits).

Copyright 2026 Saad Kamal and SkyVox contributors.
