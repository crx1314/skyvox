# Compatibility results — Chinese models on SkyVox

[English](#english) · [中文实测结果](#中文实测结果)

Probed on **2026-12-30** from a Windows machine in mainland China with
[`scripts/cn-probe.mjs`](../scripts/cn-probe.mjs). Each model gets three requests:

1. **Chat** — "Reply with exactly one word: OK" (max_tokens large enough that
   reasoning models finish).
2. **Vision** — send a generated picture that says `HELLO 42` and ask what it says.
   Pass = the answer contains `HELLO 42`.
3. **Tool** — send SkyVox's `desktop` tool definition and the task "Open Notepad on
   my computer." Pass = the reply contains a `desktop` tool call.

SkyVox needs all three for the full experience: vision is used to read the screen,
tool calling to act. A text-only model can still be typed in by name, but it will not
be recommended and screen reading will not work.

Latencies are wall-clock milliseconds on one run and depend on the vendor's queue
(for example `glm-5.3-flash` answered chat in 4.2 s with a long prompt and 1.7 s with
the short probe prompt). Treat them as orders of magnitude, not benchmarks.

## English

### Zhipu Coding Plan — official endpoint, real plan key

`https://open.bigmodel.cn/api/coding/paas/v4` (preset **智谱 Coding Plan**).
13 models, text 13/13 pass, tool 9/9 probed pass, vision only the 5.3/5.4 family.

| Model                  | Chat     | Vision      | Tool call  | Notes                                               |
| ---------------------- | -------- | ----------- | ---------- | --------------------------------------------------- |
| `glm-5.3-flash`        | ✅ 4.2 s | ✅ 1.5 s    | ✅ 5.6 s   | Preset default, recommended — all three pass        |
| `glm-5.3-flashx`       | ✅ 1.7 s | ✅ 2.8 s    | ✅ 5.2 s   | Fastest of the family                               |
| `glm-5.3-flashx-legal` | ✅ 0.9 s | ✅ 1.3 s    | ✅ 3.5 s   | Surprise winner: fastest vision + tool              |
| `glm-5.4`              | ✅ 3.6 s | ✅ 1.9 s    | ✅ 2.5 s   | All three pass                                      |
| `glm-5.3`              | ✅ 3.4 s | ❌ HTTP 400 | ✅ 1.8 s   | `messages.content.type 参数非法，取值范围 ['text']` |
| `glm-5.2`              | ✅ 7.3 s | not probed  | not probed | text only probe                                     |
| `glm-5.1`              | ✅ 9.2 s | not probed  | not probed |                                                     |
| `glm-5`                | ✅ 8.0 s | not probed  | not probed |                                                     |
| `glm-5-turbo`          | ✅ 8.8 s | not probed  | not probed |                                                     |
| `glm-4.7`              | ✅ 9.6 s | ❌ HTTP 400 | ✅ 1.6 s   | text-only on this endpoint                          |
| `glm-4.6`              | ✅ 5.5 s | ❌ HTTP 400 | ✅ 1.7 s   | text-only                                           |
| `glm-4.5-air`          | ✅ 4.0 s | ❌ HTTP 400 | ✅ 1.9 s   | text-only                                           |
| `glm-4.5`              | ✅ 8.5 s | ❌ HTTP 400 | ✅ 1.9 s   | text-only                                           |

Why this matters for SkyVox: the endpoint lists text-only models (`glm-4.5` first)
before the vision-capable ones, so upstream Opensky's one-click "can it see my
screen?" test could pick a text-only model and fail. The fork sorts by `sightRank`
in `app/connections.js`, after which the setup screen check reports `glm-5.3-flash`,
`glm-5.3-flashx`, `glm-5.3-flashx-legal` and `glm-5.4` as "能看到你的屏幕。已通过快速测试。".

### Qwen / Kimi / DeepSeek via an OpenAI-compatible relay

No official DeepSeek or Moonshot API keys were available on the test machine, so these
models were probed through a relay ("openlux", `/v1/chat/completions`), which exercises
the model's real behaviour (vision, tool calling, latency) but **not** the vendor's own
console, billing or rate limits. The official endpoints (`api.deepseek.com/v1`,
`api.moonshot.cn/v1`, `api.kimi.com/coding/v1`,
`dashscope.aliyuncs.com/compatible-mode/v1`) were checked separately: all answered
HTTP 401 without a key, i.e. they are reachable and OpenAI-compatible. The relay ran
out of quota part-way through, which is why some cells say "not probed".

| Model                      | Chat                    | Vision                             | Tool call  | Notes                                                      |
| -------------------------- | ----------------------- | ---------------------------------- | ---------- | ---------------------------------------------------------- |
| `qwen3-vl-plus`            | ✅ 3.8 s                | ✅ 2.9 s                           | ✅ 2.1 s   | All three, fast                                            |
| `qwen3.8-omni-flash`       | ✅ 7.6 s                | ✅ 4.0 s                           | ✅ 7.1 s   | All three                                                  |
| `qwen3.7-plus`             | ✅ 8.8 s                | ✅ 3.1 s                           | ✅ 5.2 s   | All three                                                  |
| `qwen3.8-max`              | ✅ 7.0 s                | ✅ 5.3 s                           | ✅ 6.3 s   | All three                                                  |
| `qwen3.6-plus`             | ✅ 9.1 s                | ✅ 1.8 s                           | ✅ 35.0 s  | Tool call very slow (1 818 reasoning tokens)               |
| `qwen4-max`                | ✅ 4.7 s                | ✅ 6.9 s                           | ✅ 8.7 s   | All three                                                  |
| `qwen-plus`                | ✅ 9.4 s                | ❌ answered "图片中没有文字内容。" | ✅ 5.5 s   | No real vision on this endpoint                            |
| `kimi-k3.1-pro`            | ✅ 9.4 s                | ✅ 3.7 s                           | ✅ 4.7 s   | All three; tool arguments well-formed                      |
| `kimi-k3`                  | ❌ HTTP 403 relay quota | —                                  | —          | not a model failure                                        |
| `deepseek-v4.1-flash`      | ✅ 8.1 s                | ✅ 9.9 s                           | not probed | Vision returned `HELLO 42`; quota hit before the tool test |
| `deepseek-v4.1-flash-1214` | ✅ 4.0 s                | not probed                         | not probed | fastest DeepSeek answer                                    |
| `deepseek-v4-flash-0731`   | ❌ HTTP 403 relay quota | —                                  | —          | not tested                                                 |

### TeleAI

| Model             | Result                                                                                            |
| ----------------- | ------------------------------------------------------------------------------------------------- |
| `Xing4.1-preview` | ❌ HTTP 403 `REQUEST_REJECTED` — the endpoint rejected the request; not a model-capability result |

### Tally

- **26 models probed** (13 GLM + 12 via relay + 1 TeleAI).
- **Fully usable (chat + vision + tool)**: `glm-5.3-flash`, `glm-5.3-flashx`, `glm-5.3-flashx-legal`, `glm-5.4`, `qwen3-vl-plus`, `qwen3.8-omni-flash`, `qwen3.7-plus`, `qwen3.8-max`, `qwen3.6-plus`, `qwen4-max`, `kimi-k3.1-pro` — **11 models**.
- **Chat + tool, no vision**: `glm-5.3`, `glm-4.7`, `glm-4.6`, `glm-4.5-air`, `glm-4.5`, `qwen-plus` — 6 models.
- **Chat pass, vision pass, tool untested**: `deepseek-v4.1-flash` (quota ran out).
- **Chat only probed**: `glm-5.2`, `glm-5.1`, `glm-5`, `glm-5-turbo`, `deepseek-v4.1-flash-1214`.
- **Blocked by quota / entitlement, not by capability**: `kimi-k3`, `deepseek-v4-flash-0731`, `Xing4.1-preview`.

### Thinking effort — measured on `glm-5.3-flash`

Zhipu's Coding Plan endpoint, same endpoint the app uses. Parameter probe (one request each):

| Request field                                  | Answer                                                                        |
| ---------------------------------------------- | ----------------------------------------------------------------------------- |
| `thinking: { type: "disabled" }`               | HTTP 400 `1210` — "该模型始终思考，不支持关闭思考；请使用 low、high 或 max。" |
| `reasoning_effort: "minimal"` / `"none"`       | HTTP 400 `1210`, same message                                                 |
| `reasoning_effort: "low"` / `"high"` / `"max"` | HTTP 200, accepted                                                            |
| (nothing sent — Zhipu's default)               | HTTP 200, behaves like `max`                                                  |

Latency and reasoning tokens on a desktop-step-style prompt, 3 runs each:

| Effort | Wall time | Reasoning tokens |
| ------ | --------- | ---------------- |
| `max`  | 5.8–9.0 s | 343–546          |
| `low`  | 1.7–2.2 s | 12–44            |

That is the difference the app now makes by default: `CustomGateway` sends `reasoning_effort: "low"` unless Settings → Your AI → 思考强度 says otherwise. In-app end-to-end, "open Notepad and type a line" went from ~15 s (default `max`) to 7.6 s (this fork, default `low`).

### OAuth sign-in endpoints

| Vendor    | Endpoint                                                                                                                             | Result                                                                                                                                                                                            |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kimi Code | `POST https://auth.kimi.com/api/oauth/device_authorization` (form `client_id=17e5f671-…`)                                            | HTTP 200 → `device_code`, `user_code`, `verification_uri_complete` = `https://www.kimi.com/code/authorize_device?user_code=…`; in-app test reached "等待你的回应" and the browser opened the page |
| Qwen      | `POST https://chat.qwen.ai/api/v1/oauth2/device/code` (client `f0304373…`, scope `openid profile email model.completion`, PKCE S256) | HTTP 200 → `device_code`, `user_code`, `verification_uri` = `https://chat.qwen.ai/authorize`                                                                                                      |

Completing the sign-in needs a real subscription account; that final step was left to
the user in the app.

### Endpoints that answered without a key (reachability check)

| Endpoint                                                                                                                                                                                        | Answer                     | Meaning                                                                                              |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------- | ---------------------------------------------------------------------------------------------------- |
| `open.bigmodel.cn/api/paas/v4`, `open.bigmodel.cn/api/coding/paas/v4`                                                                                                                           | 401                        | reachable                                                                                            |
| `api.deepseek.com/v1`                                                                                                                                                                           | 401                        | reachable                                                                                            |
| `api.moonshot.cn/v1`, `api.kimi.com/coding/v1`                                                                                                                                                  | 401                        | reachable                                                                                            |
| `dashscope.aliyuncs.com/compatible-mode/v1`                                                                                                                                                     | 401                        | reachable                                                                                            |
| `coding.dashscope.aliyuncs.com/v1`                                                                                                                                                              | 200                        | `/models` lists `kimi-k2.5`, `qwen3.5-plus`, `glm-5`, `MiniMax-M2.5`, `qwen3.6-plus`, `qwen3.7-plus` |
| `ark.cn-beijing.volces.com/api/v3`                                                                                                                                                              | 401                        | reachable                                                                                            |
| `api.minimaxi.com/v1`, `api.siliconflow.cn/v1`, `api.stepfun.com/v1`, `api.hunyuan.cloud.tencent.com/v1`, `spark-api-open.xf-yun.com/v1`, `api.baichuan-ai.com/v1`, `api-maas.teleai.com.cn/v1` | 401                        | reachable                                                                                            |
| `api-inference.modelscope.cn/v1`                                                                                                                                                                | 200                        | public model list                                                                                    |
| `ai.gitee.com/api/v1`                                                                                                                                                                           | 200                        | public model list                                                                                    |
| `qianfan.baidubce.com/v2`                                                                                                                                                                       | 403                        | reachable (needs key)                                                                                |
| `portal.qwen.ai/v1/models`                                                                                                                                                                      | 404                        | only valid with an OAuth token                                                                       |
| `api.lingyiwanwu.com` (零一万物)                                                                                                                                                                | 410 `model_service_closed` | removed from the presets                                                                             |
| 无问芯穹 / InfiniGene and others                                                                                                                                                                | 401                        | reachable, no preset added yet                                                                       |

### Reproduce

```bash
npm run probe:cn -- --base https://open.bigmodel.cn/api/coding/paas/v4 \
  --key "$ZHIPU_API_KEY" --models glm-5.3-flash,glm-5.4 --modes text,image,tool \
  --out probe.jsonl
npm run probe:cn -- --base <url> --key <key> --list      # show the endpoint's model ids
```

Raw output files: [`docs/benchmarks/2026-12-30/`](benchmarks/2026-12-30/).

## 中文实测结果

测试时间 **2026-12-30**，中国大陆 Windows 机器，脚本 [`scripts/cn-probe.mjs`](../scripts/cn-probe.mjs)。每个模型三项请求：对话（「只回一个词 OK」）、看图（给一张写着 `HELLO 42` 的图，答对算过）、工具调用（发 SkyVox 的 `desktop` 工具定义 + 「打开记事本」，返回 `desktop` 调用算过）。

SkyVox 要完整可用三项都需要：看图用于读屏，工具调用用于操作。纯文本模型可以手动填模型名使用，但不会被推荐，读屏不可用。耗时是单次实测的墙钟时间，受厂商排队影响（同一模型长提示 4.2 s、短提示 1.7 s），只代表量级。

### 智谱 Coding Plan（官方端点 + 真实套餐 Key）

`https://open.bigmodel.cn/api/coding/paas/v4`（预设 **智谱 Coding Plan**）。13 个模型：文本 13/13 通过，工具 9/9 测到的全部通过，看图只有 5.3 / 5.4 系列支持。

| 模型                   | 对话     | 看图        | 工具调用 | 说明                                                |
| ---------------------- | -------- | ----------- | -------- | --------------------------------------------------- |
| `glm-5.3-flash`        | ✅ 4.2 s | ✅ 1.5 s    | ✅ 5.6 s | 预设默认，三项全过                                  |
| `glm-5.3-flashx`       | ✅ 1.7 s | ✅ 2.8 s    | ✅ 5.2 s | 该系列最快                                          |
| `glm-5.3-flashx-legal` | ✅ 0.9 s | ✅ 1.3 s    | ✅ 3.5 s | 意外最快：看图 + 工具都最好                         |
| `glm-5.4`              | ✅ 3.6 s | ✅ 1.9 s    | ✅ 2.5 s | 三项全过                                            |
| `glm-5.3`              | ✅ 3.4 s | ❌ HTTP 400 | ✅ 1.8 s | `messages.content.type 参数非法，取值范围 ['text']` |
| `glm-5.2`              | ✅ 7.3 s | 未测        | 未测     | 只测了文本                                          |
| `glm-5.1`              | ✅ 9.2 s | 未测        | 未测     |                                                     |
| `glm-5`                | ✅ 8.0 s | 未测        | 未测     |                                                     |
| `glm-5-turbo`          | ✅ 8.8 s | 未测        | 未测     |                                                     |
| `glm-4.7`              | ✅ 9.6 s | ❌ HTTP 400 | ✅ 1.6 s | 该端点上是纯文本                                    |
| `glm-4.6`              | ✅ 5.5 s | ❌ HTTP 400 | ✅ 1.7 s | 纯文本                                              |
| `glm-4.5-air`          | ✅ 4.0 s | ❌ HTTP 400 | ✅ 1.9 s | 纯文本                                              |
| `glm-4.5`              | ✅ 8.5 s | ❌ HTTP 400 | ✅ 1.9 s | 纯文本                                              |

这正是本分支加 `sightRank` 的原因：该端点把 `glm-4.5` 等纯文本模型排在前面，原版 SkyVox 的「能不能看到我的屏幕」一键体检可能选中纯文本模型而失败；修复后安装向导体检显示 `glm-5.3-flash`、`glm-5.3-flashx`、`glm-5.3-flashx-legal`、`glm-5.4`「能看到你的屏幕。已通过快速测试。」。

### 通义千问 / Kimi / DeepSeek（经 OpenAI 兼容中转）

测试机没有 DeepSeek、Moonshot 官方 Key，这部分模型经由中转（openlux，`/v1/chat/completions`）实测，能测到模型的真实行为（看图、工具调用、耗时），但**不代表**厂商控制台的计费与限流。官方端点（`api.deepseek.com/v1`、`api.moonshot.cn/v1`、`api.kimi.com/coding/v1`、`dashscope.aliyuncs.com/compatible-mode/v1`）另行检查：无 Key 均返回 401，说明可达且兼容 OpenAI。中转额度中途耗尽，所以部分格子写「未测」。

| 模型                       | 对话                 | 看图                          | 工具调用  | 说明                                        |
| -------------------------- | -------------------- | ----------------------------- | --------- | ------------------------------------------- |
| `qwen3-vl-plus`            | ✅ 3.8 s             | ✅ 2.9 s                      | ✅ 2.1 s  | 三项全过，快                                |
| `qwen3.8-omni-flash`       | ✅ 7.6 s             | ✅ 4.0 s                      | ✅ 7.1 s  | 三项全过                                    |
| `qwen3.7-plus`             | ✅ 8.8 s             | ✅ 3.1 s                      | ✅ 5.2 s  | 三项全过                                    |
| `qwen3.8-max`              | ✅ 7.0 s             | ✅ 5.3 s                      | ✅ 6.3 s  | 三项全过                                    |
| `qwen3.6-plus`             | ✅ 9.1 s             | ✅ 1.8 s                      | ✅ 35.0 s | 工具调用很慢（1 818 个推理 token）          |
| `qwen4-max`                | ✅ 4.7 s             | ✅ 6.9 s                      | ✅ 8.7 s  | 三项全过                                    |
| `qwen-plus`                | ✅ 9.4 s             | ❌ 答「图片中没有文字内容。」 | ✅ 5.5 s  | 该端点无真实视觉                            |
| `kimi-k3.1-pro`            | ✅ 9.4 s             | ✅ 3.7 s                      | ✅ 4.7 s  | 三项全过，工具参数规范                      |
| `kimi-k3`                  | ❌ HTTP 403 中转额度 | —                             | —         | 非模型问题                                  |
| `deepseek-v4.1-flash`      | ✅ 8.1 s             | ✅ 9.9 s                      | 未测      | 看图正确返回 `HELLO 42`；工具测试前额度耗尽 |
| `deepseek-v4.1-flash-1214` | ✅ 4.0 s             | 未测                          | 未测      | DeepSeek 最快                               |
| `deepseek-v4-flash-0731`   | ❌ HTTP 403 中转额度 | —                             | —         | 未测到                                      |

### 天翼星辰

| 模型              | 结果                                                             |
| ----------------- | ---------------------------------------------------------------- |
| `Xing4.1-preview` | ❌ HTTP 403 `REQUEST_REJECTED` —— 端点拒绝请求，不是模型能力结论 |

### 汇总

- **实测 26 个模型**（13 个 GLM + 12 个经中转 + 1 个天翼）。
- **三项全过（对话 + 看图 + 工具）**：`glm-5.3-flash`、`glm-5.3-flashx`、`glm-5.3-flashx-legal`、`glm-5.4`、`qwen3-vl-plus`、`qwen3.8-omni-flash`、`qwen3.7-plus`、`qwen3.8-max`、`qwen3.6-plus`、`qwen4-max`、`kimi-k3.1-pro`，共 **11 个**。
- **对话 + 工具通过、无视觉**：`glm-5.3`、`glm-4.7`、`glm-4.6`、`glm-4.5-air`、`glm-4.5`、`qwen-plus`，共 6 个。
- **对话 + 看图通过、工具未测**：`deepseek-v4.1-flash`（额度耗尽）。
- **只测了对话**：`glm-5.2`、`glm-5.1`、`glm-5`、`glm-5-turbo`、`deepseek-v4.1-flash-1214`。
- **被额度 / 权限挡住而非能力不足**：`kimi-k3`、`deepseek-v4-flash-0731`、`Xing4.1-preview`。

### 思考强度实测（`glm-5.3-flash`）

智谱 Coding Plan 端点，与应用使用同一地址。参数探测（各 1 次请求）：

| 请求字段                                       | 返回                                                                          |
| ---------------------------------------------- | ----------------------------------------------------------------------------- |
| `thinking: { type: "disabled" }`               | HTTP 400 `1210` ——「该模型始终思考，不支持关闭思考；请使用 low、high 或 max。」 |
| `reasoning_effort: "minimal"` / `"none"`       | HTTP 400 `1210`，同一条提示                                                   |
| `reasoning_effort: "low"` / `"high"` / `"max"` | HTTP 200，接受                                                                |
| 什么都不传（智谱默认）                         | HTTP 200，表现等同 `max`                                                      |

桌面步骤风格的提示词，各跑 3 次：

| 档位  | 耗时      | 推理 token |
| ----- | --------- | ---------- |
| `max` | 5.8–9.0 s | 343–546    |
| `low` | 1.7–2.2 s | 12–44      |

这就是应用现在默认做的事：`CustomGateway` 不发其他档位时一律带 `reasoning_effort: "low"`（设置 → 你的 AI → 思考强度 可改）。应用内端到端「打开记事本输入一行字」从约 15 秒（默认 `max`）降到 7.6 秒（本分支默认 `low`）。

### OAuth 登录端点

| 厂商      | 端点                                                                                                                                  | 结果                                                                                                                                                                                |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kimi Code | `POST https://auth.kimi.com/api/oauth/device_authorization`（form `client_id=17e5f671-…`）                                            | HTTP 200 → `device_code`、`user_code`、`verification_uri_complete` = `https://www.kimi.com/code/authorize_device?user_code=…`；应用内实测到达「等待你的回应」，浏览器自动打开展示页 |
| Qwen      | `POST https://chat.qwen.ai/api/v1/oauth2/device/code`（client `f0304373…`，scope `openid profile email model.completion`，PKCE S256） | HTTP 200 → `device_code`、`user_code`、`verification_uri` = `https://chat.qwen.ai/authorize`                                                                                        |

完成最后授权需要真实订阅账号，留给用户在应用内完成。

### 无 Key 时的端点可达性

| 端点                                                                                                                                                                                            | 返回                       | 结论                                                                                                |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------- | --------------------------------------------------------------------------------------------------- |
| `open.bigmodel.cn/api/paas/v4`、`open.bigmodel.cn/api/coding/paas/v4`                                                                                                                           | 401                        | 可达                                                                                                |
| `api.deepseek.com/v1`                                                                                                                                                                           | 401                        | 可达                                                                                                |
| `api.moonshot.cn/v1`、`api.kimi.com/coding/v1`                                                                                                                                                  | 401                        | 可达                                                                                                |
| `dashscope.aliyuncs.com/compatible-mode/v1`                                                                                                                                                     | 401                        | 可达                                                                                                |
| `coding.dashscope.aliyuncs.com/v1`                                                                                                                                                              | 200                        | `/models` 列出 `kimi-k2.5`、`qwen3.5-plus`、`glm-5`、`MiniMax-M2.5`、`qwen3.6-plus`、`qwen3.7-plus` |
| `ark.cn-beijing.volces.com/api/v3`                                                                                                                                                              | 401                        | 可达                                                                                                |
| `api.minimaxi.com/v1`、`api.siliconflow.cn/v1`、`api.stepfun.com/v1`、`api.hunyuan.cloud.tencent.com/v1`、`spark-api-open.xf-yun.com/v1`、`api.baichuan-ai.com/v1`、`api-maas.teleai.com.cn/v1` | 401                        | 可达                                                                                                |
| `api-inference.modelscope.cn/v1`                                                                                                                                                                | 200                        | 公开模型列表                                                                                        |
| `ai.gitee.com/api/v1`                                                                                                                                                                           | 200                        | 公开模型列表                                                                                        |
| `qianfan.baidubce.com/v2`                                                                                                                                                                       | 403                        | 可达（需 Key）                                                                                      |
| `portal.qwen.ai/v1/models`                                                                                                                                                                      | 404                        | 仅对 OAuth Token 有效                                                                               |
| 零一万物                                                                                                                                                                                        | 410 `model_service_closed` | 已从预设中剔除                                                                                      |
| 无问芯穹等                                                                                                                                                                                      | 401                        | 可达，暂未加预设                                                                                    |

### 复现

```bash
npm run probe:cn -- --base https://open.bigmodel.cn/api/coding/paas/v4 \
  --key "$ZHIPU_API_KEY" --models glm-5.3-flash,glm-5.4 --modes text,image,tool \
  --out probe.jsonl
npm run probe:cn -- --base <url> --key <key> --list      # 列出该端点的模型
```

原始输出文件：[`docs/benchmarks/2026-12-30/`](benchmarks/2026-12-30/)。
