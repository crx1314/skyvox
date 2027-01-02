# SkyVox — the Opensky fork with Chinese AI models, subscription sign-in and lowest thinking effort

[English](#english) · [中文说明](#中文说明)

<p align="center">
  <img src="screenshots/cn-ai-step.png" width="300" alt="SkyVox setup: Chinese models entry">
  <img src="screenshots/cn-vendors.png" width="300" alt="SkyVox setup: Chinese provider presets">
  <img src="screenshots/cn-model-check.png" width="300" alt="SkyVox setup: model screen check">
  <img src="screenshots/cn-thinking.png" width="300" alt="SkyVox: Thinking effort setting in Your AI">
</p>

## English

### What this is

The upstream project, [Opensky](https://github.com/saadkamal/opensky) — renamed **SkyVox** in this repository — is an MIT-licensed, open-source alternative to OpenAI Skydive: a desktop agent for macOS, Windows and Linux that reads your screen and operates apps by voice or text. It lets you sign in with ChatGPT, paste an API key for a provider, or run a fully local model.

**SkyVox** keeps all of that and adds what users of Chinese models need (plus the rename: window titles, installers `SkyVox-1.0.0-…`, app id `app.skyvox.desktop`, wake word “Hey SkyVox”; internal `opensky*` identifiers stay for compatibility):

1. **20 ready-made Chinese AI provider presets** — one click fills the server address and switches the model picker to that vendor's `/models` list. No more hunting for base URLs.
2. **Sign in with a subscription you already pay for** — Kimi Code membership and Qwen subscription use the vendor's own OAuth device-code flow (the same public client the official CLIs use), and Doubao Agent Plan uses the official Ark CLI's Volcengine SSO browser sign-in. You approve in the browser — done. No API key to copy.
3. **Two ways to connect, per vendor** — every preset accepts a pasted API key; OAuth vendors additionally show a "Sign in" button.
4. **Vision-aware model ordering** — subscription endpoints often list text-only models first (for example `glm-4.5` on Zhipu Coding Plan). The fork ranks models that can see images to the top, so SkyVox's one-click screen test passes on the first attempt.
5. **A real compatibility benchmark, included** — `npm run probe:cn` tests any OpenAI-compatible endpoint for chat, image understanding and desktop tool calling, printing pass/fail and latency. We used it to test DeepSeek, Kimi, Qwen and 12 GLM models; results are in [COMPATIBILITY.md](COMPATIBILITY.md).
6. **A GitHub Actions workflow that builds installers** — [`.github/workflows/cn-release.yml`](../.github/workflows/cn-release.yml) builds the Windows installer/ZIP and Linux AppImage/tar.gz on a `cn-*` tag or a manual run.
7. **Lowest thinking by default, adjustable** — see [Thinking effort](#thinking-effort). GLM‑5.3/5.4 (and Qwen4) think at their highest level unless told otherwise, which is why a desktop step that should take a second can take half a minute. Settings → Your AI now has a **Thinking effort** control (Off / Low / High / Max, default **Low**) that is translated into each vendor's own request field, and models that refuse to stop thinking get their lowest level instead of an error.

### Thinking effort

| Vendor / model                             | Sent when effort is…                         | Notes                                                                                                  |
| ------------------------------------------ | -------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| Zhipu `glm-5.3*`, `glm-5.4` (always think) | `reasoning_effort: "low" \| "high" \| "max"` | Zhipu's default is `max`. `thinking.type: "disabled"` is refused by the API, so **Off** maps to `low`. |
| Zhipu older models (e.g. `glm-4.7`)        | `thinking: { type: "disabled" }` when Off    | Higher levels are not sent (not verified for these models).                                            |
| DeepSeek (`api.deepseek.com`)              | `thinking: { type: "disabled" }` when Off    | Same field upstream already uses for its own DeepSeek connection.                                      |
| Qwen (`dashscope…`, `coding.dashscope…`)   | `enable_thinking: false` when Off            | DashScope's documented switch for hybrid-thinking models.                                              |
| Any other endpoint                         | nothing                                      | An unchecked guess could turn a working request into a 400.                                            |

Measured on `glm-5.3-flash` (Coding Plan endpoint, same task-style prompt, 3 runs): `max` took **5.8–9.0 s** with 343–546 reasoning tokens; `low` took **1.7–2.2 s** with 12–44 reasoning tokens. End-to-end in the app, the same "open Notepad and type a line" task went from **~15 s** (round 2, Zhipu default `max`) to **7.6 s** (this fork, default `low`), with the text written correctly.

### Providers

| Preset                 | Base URL                                                       | Connect with                                                              | Verified                                                                                                       |
| ---------------------- | -------------------------------------------------------------- | ------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| 智谱 GLM               | `https://open.bigmodel.cn/api/paas/v4`                         | API key                                                                   | reachable (401 without key)                                                                                    |
| 智谱 Coding Plan       | `https://open.bigmodel.cn/api/coding/paas/v4`                  | API key (plan key)                                                        | **12 models tested** — see below                                                                               |
| DeepSeek 深度求索      | `https://api.deepseek.com/v1`                                  | API key                                                                   | models tested via relay: `deepseek-v4.1-flash` text + vision OK                                                |
| Kimi 开放平台          | `https://api.moonshot.cn/v1`                                   | API key                                                                   | `kimi-k3.1-pro` text + vision + tool OK                                                                        |
| Kimi Code 会员订阅     | `https://api.kimi.com/coding/v1`                               | **subscription sign-in** or API key                                       | device-code flow verified end-to-end up to approval                                                            |
| 通义千问 阿里云百炼    | `https://dashscope.aliyuncs.com/compatible-mode/v1`            | API key                                                                   | reachable                                                                                                      |
| 阿里云 Coding Plan     | `https://coding.dashscope.aliyuncs.com/v1`                     | API key (plan key)                                                        | `/models` answered: `qwen3.7-plus`, `qwen3.6-plus`, `qwen3.5-plus`, `kimi-k2.5`, `glm-5`, `MiniMax-M2.5`       |
| 通义千问 Qwen 订阅     | `https://portal.qwen.ai/v1` (or `resource_url` from the token) | **subscription sign-in** or API key                                       | device-code endpoint verified (PKCE S256)                                                                      |
| 豆包 · 火山方舟        | `https://ark.cn-beijing.volces.com/api/v3`                     | API key                                                                   | reachable                                                                                                      |
| 豆包订阅（Agent Plan） | `https://ark.cn-beijing.volces.com/api/plan/v3`                | **subscription sign-in** (Volcengine SSO via official Ark CLI) or API key | browser sign-in URL issued and Ark CLI 1.0.115 started; profile/key reading unit-tested with mocked CLI output |
| MiniMax                | `https://api.minimaxi.com/v1`                                  | API key                                                                   | reachable                                                                                                      |
| 硅基流动 SiliconFlow   | `https://api.siliconflow.cn/v1`                                | API key                                                                   | reachable                                                                                                      |
| 阶跃星辰 StepFun       | `https://api.stepfun.com/v1`                                   | API key                                                                   | reachable                                                                                                      |
| 腾讯混元               | `https://api.hunyuan.cloud.tencent.com/v1`                     | API key                                                                   | reachable                                                                                                      |
| 讯飞星火               | `https://spark-api-open.xf-yun.com/v1`                         | API key                                                                   | reachable                                                                                                      |
| 百川智能               | `https://api.baichuan-ai.com/v1`                               | API key                                                                   | reachable                                                                                                      |
| 魔搭 ModelScope        | `https://api-inference.modelscope.cn/v1`                       | API key                                                                   | public `/models` answered                                                                                      |
| 百度千帆               | `https://qianfan.baidubce.com/v2`                              | API key                                                                   | reachable                                                                                                      |
| 天翼星辰 TeleAI        | `https://api-maas.teleai.com.cn/v1`                            | API key                                                                   | `Xing4.1-preview` answered 403 `REQUEST_REJECTED`                                                              |
| Gitee AI 模力方舟      | `https://ai.gitee.com/api/v1`                                  | API key                                                                   | public `/models` answered                                                                                      |

"Reachable" means the endpoint answered with a normal authentication error (it exists and speaks the OpenAI API) when called without a key. Removed: 零一万物 (its API returned HTTP 410 `model_service_closed`).

Any other OpenAI-compatible server (Ollama, LM Studio, vLLM, a relay) still works exactly as in upstream: pick the entry, type the address and key.

### Subscription sign-in

| Vendor                 | Flow                         | Endpoints                                                                                                                                            | Notes                                                                                                                                                                                                                                                                                                                                 |
| ---------------------- | ---------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kimi Code 会员         | RFC 8628 device code         | `auth.kimi.com/api/oauth/device_authorization` → `auth.kimi.com/api/oauth/token`                                                                     | Opens `https://www.kimi.com/code/authorize_device?user_code=…`; poll every 5 s, honour `slow_down`                                                                                                                                                                                                                                    |
| Qwen 订阅              | Device code + PKCE (S256)    | `chat.qwen.ai/api/v1/oauth2/device/code` → `chat.qwen.ai/api/v1/oauth2/token`                                                                        | Scope `openid profile email model.completion`; the token's `resource_url` becomes the API base                                                                                                                                                                                                                                        |
| 豆包订阅（Agent Plan） | Official Ark CLI browser SSO | `https://signin.volcengine.com/authorize/oauth/authorize` (client `trn:signin:::devtools/cross-device`) → `arkcli auth login --method ark-connector` | SkyVox downloads the pinned official `arkcli` 1.0.115 (SHA-256 checked, CDN + GitHub fallback) into its userData dir, runs it with an isolated home, opens the Agent Plan sign-in URL in the browser, then reads `profile apikey get --plain` and `profile show` for the plan key and `https://ark.cn-beijing.volces.com/api/plan/v3` |

How it behaves in the app:

- Kimi Code and Qwen rotate refresh tokens. The main process checks the stored login every 60 s and refreshes when less than 5 minutes remain, then reloads the connection. Doubao's Agent Plan profile yields a long-lived plan API key, so its stored login has an empty refresh token and is not refreshed.
- Tokens and the Doubao plan key are encrypted with Electron `safeStorage` (same as API keys) and stored in the app's `preferences.json` as `cnLogin`. Nothing is written to disk in plain text.
- Doubao sign-in never touches an existing `~/.arkcli` installation: the CLI runs with `HOME` / `USERPROFILE` / `APPDATA` pointed at SkyVox's own `cn-login/arkcli-home` directory. `ARKCLI_SKIP_SKILLS=1`, `ARKCLI_SKIP_POSTINSTALL=1` and `ARKCLI_NO_UPDATE_NOTIFIER=1` keep it from installing skills or checking for updates.
- If you prefer an API key for the same vendor, just paste it — the sign-in button is optional.
- The device-code client IDs are the public clients of the vendors' own command-line tools. No client secret is involved; a fork cannot impersonate the official app.

### How it is built

| File                                               | Change                                                                                                                                                                                                                                                                                                          |
| -------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `app/cn-vendors.js` (new)                          | Vendor presets (`kind`: `key` / `subscription` / `oauth`), OAuth device-code login (`deviceLogin`, `pollLogin`, `refreshLogin`), `seal`/`unseal` with `safeStorage`, lookup helpers. Pure Node — unit-testable without Electron.                                                                                |
| `app/ark-cli-login.js` (new)                       | Doubao Agent Plan sign-in through the official Ark CLI: pinned download + SHA-256 (CDN, GitHub fallback), isolated home, `startLogin` (browser SSO URL + localhost callback), `pollLogin`, and `readAccount` (`profile apikey get --plain` + `profile show`).                                                   |
| `app/cn-thinking.js` (new)                         | `thinkingBody(baseUrl, model, effort)` turns the chosen effort into `reasoning_effort` / `thinking` / `enable_thinking` per vendor; always-thinking models fall back to `low`; `supportsEffort` decides whether Settings shows the control.                                                                     |
| `app/vercel.js`                                    | `CustomGateway.options()` merges those fields into every `/chat/completions` body; defaults to `low` when nobody chose.                                                                                                                                                                                         |
| `app/options.js`, `app/settings.js`, `app/main.js` | `reasoningEffort` preference (`off`/`low`/`high`/`max`), passed to the gateway, copied into the settings payload, and shown as a segmented "Thinking effort" control on the Your AI page.                                                                                                                       |
| `app/main.js`                                      | IPC handlers `cnVendors`, `cnLoginStart`, `cnLoginPoll`, `cnLoginCancel`; sends the OAuth token as the bearer for the matching `customBaseUrl`; refreshes the login on a timer; `readSavedServerKey` understands `cnLogin`; runs `doubao-plan` through `ark-cli-login` and stops pending logins on cancel/quit. |
| `app/setup-preload.js`                             | Whitelists the new IPC channels for the setup window.                                                                                                                                                                                                                                                           |
| `app/setup.js` / `setup.css`                       | Provider chip row in the "own server" step, preset selection, optional sign-in block with device code, "or paste an API key" placeholder.                                                                                                                                                                       |
| `app/connections.js`                               | `likelySighted` + `sightRank(id)` put vision-capable models (GLM-5.3-flash/5.4, Qwen-VL, Qwen 3.7+/4, Kimi K3, DeepSeek V4.1, Doubao Seed 2, MiniMax M3+, StepFun, ERNIE, Xing4…) first when the model list is sorted.                                                                                          |
| `app/i18n.js`                                      | 16 new strings translated for ko / zh-Hans / zh-Hant (11 provider/sign-in + 5 thinking effort).                                                                                                                                                                                                                 |
| `test/cn-vendors.test.js` (new)                    | 8 unit tests with a mocked `fetch`: presets, lookup, device-code start, pending/slow_down/done, expired/denied, refresh, seal/unseal.                                                                                                                                                                           |
| `test/ark-cli-login.test.js` (new)                 | 9 unit tests: platform table + pinned hashes, download/checksum/fallback/cache, browser-flow URL parsing, process failure/expiry, profile/key/base-URL reading (mocked CLI), and the `doubao-plan` OAuth preset.                                                                                                |
| `test/cn-thinking.test.js` (new)                   | 6 unit tests: GLM‑5.3/5.4 levels, always-thinking fallback for Off, opt-out vendors (older GLM, DeepSeek, Qwen), unknown endpoints, defaults and the gateway payload.                                                                                                                                           |
| `scripts/cn-probe.mjs` (new)                       | The benchmark: `npm run probe:cn -- --base <url> --key <key> --models a,b --modes text,image,tool`. Generates its own "HELLO 42" test picture.                                                                                                                                                                  |

Full test suite: **2097 tests, 2083 passed, 0 failed, 14 skipped** (platform-specific skips), plus `prettier --check`. The end-to-end flow was run from source on Windows with Electron 45: setup → pick 智谱 Coding Plan → paste key → model check shows `glm-5.3-flash`, `glm-5.3-flashx`, `glm-5.3-flashx-legal`, `glm-5.4` as "能看到你的屏幕。已通过快速测试。" → continue → bar task "打开记事本，输入 Hello from SkyVox" typed the text into Notepad. Round 2 on the same dev build: Notepad typed a line in ~15 s; Calculator 789 × 456 failed once (unsupported first step) and succeeded on Retry in ~3 min — the retry time that motivated the thinking-effort work. Round 3 with the default `low` effort: the Notepad task finished in 7.6 s and the settings page showed 思考强度 with 低 selected.

### Run from source

```bash
npm ci --ignore-scripts      # Electron is the only runtime download
npm start                    # dev app
npm test                     # unit tests (2097)
npm run probe:cn -- --base https://open.bigmodel.cn/api/coding/paas/v4 \
  --key "$ZHIPU_API_KEY" --models glm-5.3-flash --modes text,image,tool
```

Building installers (`npm run dist`) needs the local whisper/llama servers (`npm run servers`), which upstream compiles from source; the easiest path in this fork is the **CN release** workflow on GitHub (`Actions → CN release → Run workflow`, or push a tag `cn-YYYY.MM.DD`).

### Known limitations

- Sign-in was verified up to the vendor's approval page and the "waiting for you" polling state (device code issued, browser opened, polling answered `authorization_pending`). Finishing it needs a real Kimi Code / Qwen subscription account, which the test machine did not have. For Doubao Agent Plan, the pinned Ark CLI download (SHA-256 matches), the real `arkcli auth login --method ark-connector --no-browser` sign-in URL, the pending process and cancellation were verified; completing the browser approval and reading the real plan key need a Volcengine Agent Plan account, so `readAccount` is covered with mocked CLI output instead.
- Vendor model lists change weekly. Presets only pre-fill suggestions; after connecting, SkyVox reads the endpoint's live `/models` list.
- Vision support varies by model, not by vendor: e.g. on Zhipu Coding Plan only `glm-5.3-flash`, `glm-5.3-flashx` and `glm-5.4` accepted images; `glm-4.5` is text-only and is ranked lower on purpose.
- Thinking effort was verified live against Zhipu `glm-5.3-flash` (`low` / `high` / `max` and the fallback when the API refuses `disabled`). The DeepSeek (`thinking: disabled`) and Qwen (`enable_thinking: false`) fields follow each vendor's public API reference and existing upstream code, but were not exercised live on the test machine (no key). Unknown endpoints receive no extra fields.

### License and credits

MIT, same as upstream. SkyVox is by Saad Kamal and contributors; this fork only adds the Chinese vendor layer, the probe script and the release workflow.

---

## 中文说明

### 这是什么

[Opensky](https://github.com/saadkamal/opensky)（本仓库已改名为 **SkyVox**）是 OpenAI Skydive 的 MIT 开源替代：macOS / Windows / Linux 上的桌面 Agent，通过语音或文字读屏并操作应用。原版支持 ChatGPT 账号登录、自带 API Key（国外厂商）或完全本地模型。

**SkyVox** 是它的分支（改名重打包：窗口标题、安装包 `SkyVox-1.0.0-…`、应用 ID `app.skyvox.desktop`、唤醒词「Hey SkyVox」；`opensky*` 内部标识保留以兼容旧脚本），保留原版全部能力并补上国内用户真正需要的东西：

1. **20 家国产大模型预设**：点一下即可填入服务器地址，连接后自动拉取该厂商的 `/models` 列表，不用再到处找 Base URL。
2. **直接用已有的订阅账号登录**：Kimi Code 会员、通义千问 Qwen 订阅走厂商官方 CLI 同款的 OAuth 设备码流程——应用里显示验证码，浏览器自动打开授权页，确认即可；豆包订阅（Agent Plan）走官方 Ark CLI 的火山 SSO 浏览器授权，登录后自动读取 Agent Plan 专属 API Key，同样不需要手填 Key。
3. **每个厂商都支持 API Key**：粘 Key 即可连接；支持 OAuth 的厂商还会额外显示「登录」按钮，两种方式任选。
4. **按视觉能力排序的模型列表**：订阅端点常把纯文本模型排在前面（如智谱 Coding Plan 的 `glm-4.5`），本分支把能看图的模型排到最前，安装时的快速屏幕体检一次通过。
5. **自带可复现的兼容性测试**：`npm run probe:cn` 对任意 OpenAI 兼容端点测试 文本 / 看图 / 桌面工具调用，输出 PASS/FAIL 与耗时。DeepSeek、Kimi、通义千问和 12 个 GLM 模型的实测见 [COMPATIBILITY.md](COMPATIBILITY.md)。
6. **自带 GitHub Actions 打包**：[`.github/workflows/cn-release.yml`](../.github/workflows/cn-release.yml)，推 `cn-*` tag 或手动运行即可产出 Windows 安装包/ZIP 与 Linux AppImage/tar.gz。
7. **默认最低思考强度，可随时上调**——详见[思考强度](#思考强度)。GLM‑5.3/5.4（以及 Qwen4）不特别指定时会按最高档思考，一个本该一秒完成的桌面步骤可能拖到半分钟。设置 →「你的 AI」新增 **思考强度**（已关闭 / 低 / 高 / 最高，默认 **低**），会翻译成各家自己的请求字段；对不支持关闭思考的模型，「已关闭」会自动落到最低档而不是报错。

### 思考强度

| 厂商 / 模型                                   | 发送的字段                                      | 说明                                                                                 |
| --------------------------------------------- | ----------------------------------------------- | ------------------------------------------------------------------------------------ |
| 智谱 `glm-5.3*`、`glm-5.4`（始终思考）        | `reasoning_effort: "low" \| "high" \| "max"`    | 智谱默认 `max`；该系列拒绝 `thinking.type: "disabled"`，所以「已关闭」映射为 `low`。 |
| 智谱较早模型（如 `glm-4.7`）                  | 「已关闭」时发 `thinking: { type: "disabled" }` | 较高档位不发（这些模型未实测）。                                                     |
| DeepSeek（`api.deepseek.com`）                | 「已关闭」时发 `thinking: { type: "disabled" }` | 与上游现有的 DeepSeek 直连所用字段一致。                                             |
| 通义千问（`dashscope…`、`coding.dashscope…`） | 「已关闭」时发 `enable_thinking: false`         | 百炼文档里混合思考模型的开关。                                                       |
| 其他端点                                      | 不发                                            | 没验证过的字段可能把正常请求变成 400。                                               |

实测（智谱 Coding Plan 端点，`glm-5.3-flash`，同一道任务型提示各跑 3 次）：`max` 耗时 **5.8–9.0 秒**、推理 343–546 token；`low` 耗时 **1.7–2.2 秒**、推理 12–44 token。应用内端到端：「打开记事本并输入一行字」第二轮（智谱默认 `max`）约 **15 秒**，本轮默认 `low` 为 **7.6 秒**，文字完全正确。

### 支持的厂商

| 预设                   | 地址                                                          | 连接方式                                            | 实测状态                                                                                            |
| ---------------------- | ------------------------------------------------------------- | --------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| 智谱 GLM               | `https://open.bigmodel.cn/api/paas/v4`                        | API Key                                             | 可达（无 Key 返回 401）                                                                             |
| 智谱 Coding Plan       | `https://open.bigmodel.cn/api/coding/paas/v4`                 | API Key（套餐 Key）                                 | **12 个模型已实测**，见下表                                                                         |
| DeepSeek 深度求索      | `https://api.deepseek.com/v1`                                 | API Key                                             | 经中转实测 `deepseek-v4.1-flash` 文本 + 看图通过                                                    |
| Kimi 开放平台          | `https://api.moonshot.cn/v1`                                  | API Key                                             | `kimi-k3.1-pro` 文本 + 看图 + 工具调用全通过                                                        |
| Kimi Code 会员订阅     | `https://api.kimi.com/coding/v1`                              | **订阅账号登录** 或 API Key                         | 设备码流程已验证到「等待授权」                                                                      |
| 通义千问 阿里云百炼    | `https://dashscope.aliyuncs.com/compatible-mode/v1`           | API Key                                             | 可达                                                                                                |
| 阿里云 Coding Plan     | `https://coding.dashscope.aliyuncs.com/v1`                    | API Key（套餐 Key）                                 | `/models` 返回 `qwen3.7-plus`、`qwen3.6-plus`、`qwen3.5-plus`、`kimi-k2.5`、`glm-5`、`MiniMax-M2.5` |
| 通义千问 Qwen 订阅     | `https://portal.qwen.ai/v1`（或 token 返回的 `resource_url`） | **订阅账号登录** 或 API Key                         | 设备码端点已验证（PKCE S256）                                                                       |
| 豆包 · 火山方舟        | `https://ark.cn-beijing.volces.com/api/v3`                    | API Key                                             | 可达                                                                                                |
| 豆包订阅（Agent Plan） | `https://ark.cn-beijing.volces.com/api/plan/v3`               | **订阅账号登录**（官方 Ark CLI 火山 SSO）或 API Key | 登录页 URL 已实测；Profile 与 Key 读取用 mock 的单测覆盖                                            |
| MiniMax                | `https://api.minimaxi.com/v1`                                 | API Key                                             | 可达                                                                                                |
| 硅基流动 SiliconFlow   | `https://api.siliconflow.cn/v1`                               | API Key                                             | 可达                                                                                                |
| 阶跃星辰 StepFun       | `https://api.stepfun.com/v1`                                  | API Key                                             | 可达                                                                                                |
| 腾讯混元               | `https://api.hunyuan.cloud.tencent.com/v1`                    | API Key                                             | 可达                                                                                                |
| 讯飞星火               | `https://spark-api-open.xf-yun.com/v1`                        | API Key                                             | 可达                                                                                                |
| 百川智能               | `https://api.baichuan-ai.com/v1`                              | API Key                                             | 可达                                                                                                |
| 魔搭 ModelScope        | `https://api-inference.modelscope.cn/v1`                      | API Key                                             | 公开 `/models` 可访问                                                                               |
| 百度千帆               | `https://qianfan.baidubce.com/v2`                             | API Key                                             | 可达                                                                                                |
| 天翼星辰 TeleAI        | `https://api-maas.teleai.com.cn/v1`                           | API Key                                             | `Xing4.1-preview` 返回 403 `REQUEST_REJECTED`                                                       |
| Gitee AI 模力方舟      | `https://ai.gitee.com/api/v1`                                 | API Key                                             | 公开 `/models` 可访问                                                                               |

「可达」= 不带 Key 请求时返回正常的鉴权错误，说明端点存在且兼容 OpenAI API。已剔除：零一万物（接口返回 HTTP 410 `model_service_closed`）。

其他任意 OpenAI 兼容服务器（Ollama、LM Studio、vLLM、各类中转）用法与原版一致：选入口、填地址和 Key。

### 订阅登录的细节

- **Kimi Code 会员**：RFC 8628 设备码流程；打开 `https://www.kimi.com/code/authorize_device?user_code=…`，每 5 秒轮询，遵守 `slow_down`。
- **Qwen 订阅**：设备码 + PKCE（S256），scope `openid profile email model.completion`；登录成功后用 token 里的 `resource_url` 作为 API 地址。
- **豆包订阅（Agent Plan）**：走火山方舟官方 Ark CLI 的登录流程——SkyVox 首次使用时下载固定版本 `arkcli` 1.0.115 到自己的数据目录（官方 CDN 为主、GitHub Release 兜底，SHA-256 校验），隔离配置目录运行 `arkcli auth login --method ark-connector --no-browser`，把 CLI 打印的 Agent Plan 登录地址交给系统浏览器打开；用户在浏览器完成火山 SSO 后，CLI 经本机回环回调收尾，应用再通过 `arkcli profile apikey get --plain` 与 `arkcli profile show` 读取订阅 Profile 的专属 API Key 和地址 `https://ark.cn-beijing.volces.com/api/plan/v3`。若账号没有 Agent Plan / Coding Plan 订阅 Profile，会明确报错而不是悄悄退回按量计费 Key。
- Kimi Code / Qwen 会轮换 refresh token：主进程每 60 秒检查一次，剩余不足 5 分钟时自动刷新并重载连接；豆包的 Agent Plan Profile 给的是长效套餐 Key，`refreshToken` 为空，不参与定时刷新。
- Token 与豆包订阅 Key 都用 Electron `safeStorage` 加密后写入 `preferences.json` 的 `cnLogin` 字段，与 API Key 同等对待，不落明文。
- 设备码使用的 client_id 是厂商官方命令行工具的公开客户端，不涉及 client secret；豆包登录用的官方 Ark CLI 也是运行时下载、不随安装包分发，用户可自行核对 SHA-256。
- 不想登录也可以：同一个厂商直接粘 API Key 即可。

### 改了哪些代码

| 文件                                               | 改动                                                                                                                                                                                                                                             |
| -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `app/cn-vendors.js`（新增）                        | 厂商预设（`kind`: `key` / `subscription` / `oauth`）、OAuth 设备码登录（`deviceLogin` / `pollLogin` / `refreshLogin`）、`seal`/`unseal`（`safeStorage`）、查找辅助函数。纯 Node，可脱机单测。                                                    |
| `app/ark-cli-login.js`（新增）                     | 豆包订阅（Agent Plan）登录：下载固定版本官方 Ark CLI（SHA-256 校验，CDN + GitHub 兜底）、隔离配置目录、`startLogin`（浏览器火山 SSO 地址 + 本机回调）、`pollLogin`、`readAccount`（`profile apikey get --plain` + `profile show`）。             |
| `app/cn-thinking.js`（新增）                       | `thinkingBody(baseUrl, model, effort)` 把所选档位翻译成各家字段（`reasoning_effort` / `thinking` / `enable_thinking`）；始终思考的模型落到 `low`；`supportsEffort` 决定设置页是否显示该控件。                                                    |
| `app/vercel.js`                                    | `CustomGateway.options()` 把这些字段并入每次 `/chat/completions` 请求体；未选择时默认 `low`。                                                                                                                                                    |
| `app/options.js`、`app/settings.js`、`app/main.js` | 新增 `reasoningEffort` 偏好（`off`/`low`/`high`/`max`），传给网关、写进设置数据，并在「你的 AI」页显示为分段控件「思考强度」。                                                                                                                   |
| `app/main.js`                                      | 新增 IPC：`cnVendors`、`cnLoginStart`、`cnLoginPoll`、`cnLoginCancel`；`customBaseUrl` 命中 OAuth 厂商时用 Token 作 Bearer；定时刷新登录；`readSavedServerKey` 支持 `cnLogin`；`doubao-plan` 走 `ark-cli-login`，取消/退出时结束待完成登录进程。 |
| `app/setup-preload.js`                             | 为新 IPC 通道加白名单。                                                                                                                                                                                                                          |
| `app/setup.js` / `setup.css`                       | 「自建服务器」步骤里的厂商 chips 行、预设选中态、可选的订阅登录块（显示设备码）、占位符改为「或粘贴 API Key」。                                                                                                                                  |
| `app/connections.js`                               | `likelySighted` + `sightRank(id)`：模型列表排序时把能看图的模型（GLM-5.3-flash/5.4、Qwen-VL、Qwen 3.7+/4、Kimi K3、DeepSeek V4.1、豆包 Seed 2、MiniMax M3+、阶跃、ERNIE、Xing4…）排前面。                                                        |
| `app/i18n.js`                                      | 16 条新文案，补 ko / zh-Hans / zh-Hant 翻译（11 条厂商/登录 + 5 条思考强度）。                                                                                                                                                                   |
| `test/cn-vendors.test.js`（新增）                  | 8 个 mock fetch 单测：预设与查找、设备码发起、pending/slow_down/done、expired/denied、刷新、seal/unseal。                                                                                                                                        |
| `test/ark-cli-login.test.js`（新增）               | 9 个单测：平台清单与固定哈希、下载/校验/兜底/缓存、浏览器登录 URL 解析、进程失败与过期、Profile/Key/Base URL 读取（mock CLI 输出）、`doubao-plan` 预设元数据。                                                                                   |
| `test/cn-thinking.test.js`（新增）                 | 6 个单测：GLM‑5.3/5.4 各档位、始终思考模型选「已关闭」落到 low、可关闭思考的厂商（较早 GLM / DeepSeek / 通义）、未知端点不发字段、默认值与网关请求体。                                                                                           |
| `scripts/cn-probe.mjs`（新增）                     | 实测脚本：`npm run probe:cn -- --base <url> --key <key> --models a,b --modes text,image,tool`，自带一张生成的 "HELLO 42" 测试图。                                                                                                                |

全量测试：**2097 项，2083 通过，0 失败，14 跳过**（平台相关跳过），`prettier --check` 通过。端到端在本机 Windows + Electron 45 源码运行验证：安装向导 → 选「智谱 Coding Plan」→ 粘 Key → 模型体检显示 `glm-5.3-flash`、`glm-5.3-flashx`、`glm-5.3-flashx-legal`、`glm-5.4`「能看到你的屏幕。已通过快速测试。」→ 继续 → 输入栏任务「打开记事本，输入 Hello from SkyVox」成功写入记事本。第二轮同一开发版：记事本一轮通过约 15 秒；计算器 789×456 首次失败（模型首步不被支持）、点重试后约 3 分钟成功——这个重试耗时就是本轮思考强度优化的由来。第三轮默认 `low`：记事本任务 **7.6 秒**完成，设置页显示思考强度「低」已选中。

### 从源码运行

```bash
npm ci --ignore-scripts      # 唯一需要下载的运行时是 Electron
npm start                    # 启动开发版
npm test                     # 单元测试（2097 项）
npm run probe:cn -- --base https://open.bigmodel.cn/api/coding/paas/v4 \
  --key "$ZHIPU_API_KEY" --models glm-5.3-flash --modes text,image,tool
```

打安装包（`npm run dist`）依赖上游从源码编译的 whisper / llama 本地服务（`npm run servers`）；在本分支里最省事的方式是用 GitHub 上的 **CN release** 工作流（`Actions → CN release → Run workflow`，或推 `cn-YYYY.MM.DD` tag）。

### 已知限制

- 订阅登录验证到「厂商授权页已打开、应用显示等待你的回应、轮询返回 `authorization_pending`」这一步；完成最后授权需要一个真实的 Kimi Code / Qwen 订阅账号，测试机没有。豆包订阅（Agent Plan）已验证固定版本 Ark CLI 下载（SHA-256 一致）、真实 `arkcli auth login --method ark-connector --no-browser` 输出的登录地址、等待状态与取消；完成浏览器授权并读取真实套餐 Key 需要火山 Agent Plan 账号，因此 `readAccount` 用 mock 的 CLI 输出覆盖。
- 厂商模型列表变化很快，预设只做地址与候选模型预填，连接后仍以端点实时 `/models` 为准。
- 看图能力因模型而异、不因厂商而异：例如智谱 Coding Plan 只有 `glm-5.3-flash`、`glm-5.3-flashx`、`glm-5.4` 接受图片，`glm-4.5` 是纯文本模型，排序时被有意放到后面。
- 思考强度只对智谱 `glm-5.3-flash` 做过线上实测（`low` / `high` / `max`，以及 API 拒绝 `disabled` 时的回退）；DeepSeek（`thinking: disabled`）和通义（`enable_thinking: false`）字段来自各自公开文档与上游现有代码，本机没有对应 Key，未做线上验证。未知端点不会附加任何字段。

### 许可与致谢

MIT，与上游一致。SkyVox 由 Saad Kamal 及贡献者开发；本分支只增加了国产厂商层、实测脚本与发布工作流。
