// SkyVox: Chinese AI vendors and subscription sign-in.
//
// Upstream SkyVox only knows a handful of Western services and one generic
// "OpenAI-compatible" server. This module adds:
//   1. ready-made presets for the Chinese model platforms (GLM, DeepSeek,
//      Kimi, Qwen, Doubao/Ark, MiniMax, SiliconFlow, …);
//   2. sign-in with a subscription account through the same OAuth device-code
//      flow the official CLIs use (Kimi Code membership, Qwen subscription),
//      so no API key has to be typed at all;
//   3. small helpers to seal / unseal those tokens with Electron's safeStorage.
//
// It is a plain Node module so it can be unit-tested without Electron.
const crypto = require("node:crypto");

// kind:
//   "key"          – pay-as-you-go platform, paste an API key
//   "subscription" – a coding/plan subscription that also hands out an API key
//   "oauth"        – sign in with the vendor account (device-code flow)
const vendors = [
  {
    id: "zhipu",
    name: "智谱 GLM",
    kind: "key",
    baseUrl: "https://open.bigmodel.cn/api/paas/v4",
    models: ["glm-5.3-flash", "glm-5.4", "glm-5.3-flashx", "glm-4.7"],
  },
  {
    id: "zhipu-coding",
    name: "智谱 Coding Plan",
    kind: "subscription",
    baseUrl: "https://open.bigmodel.cn/api/coding/paas/v4",
    models: ["glm-5.3-flash", "glm-5.4", "glm-5.3-flashx"],
  },
  {
    id: "deepseek",
    name: "DeepSeek 深度求索",
    kind: "key",
    baseUrl: "https://api.deepseek.com/v1",
    models: [
      "deepseek-v4.1-flash",
      "deepseek-v4.1-flash-1214",
      "deepseek-v4-pro",
    ],
  },
  {
    id: "kimi",
    name: "Kimi 开放平台",
    kind: "key",
    baseUrl: "https://api.moonshot.cn/v1",
    models: ["kimi-k3.1-pro", "kimi-k3", "kimi-k2.6"],
  },
  {
    id: "kimi-code",
    name: "Kimi Code 会员订阅",
    kind: "oauth",
    baseUrl: "https://api.kimi.com/coding/v1",
    models: ["kimi-for-coding", "kimi-for-coding-highspeed", "k3"],
  },
  {
    id: "qwen",
    name: "通义千问 阿里云百炼",
    kind: "key",
    baseUrl: "https://dashscope.aliyuncs.com/compatible-mode/v1",
    models: [
      "qwen3-vl-plus",
      "qwen3.8-max",
      "qwen3.8-omni-flash",
      "qwen3.7-plus",
    ],
  },
  {
    id: "qwen-coding",
    name: "阿里云 Coding Plan",
    kind: "subscription",
    baseUrl: "https://coding.dashscope.aliyuncs.com/v1",
    models: ["qwen3.7-plus", "qwen3.6-plus", "qwen3.5-plus"],
  },
  {
    id: "qwen-oauth",
    name: "通义千问 Qwen 订阅",
    kind: "oauth",
    baseUrl: "https://portal.qwen.ai/v1",
    models: [],
  },
  {
    id: "doubao",
    name: "豆包 · 火山方舟",
    kind: "key",
    baseUrl: "https://ark.cn-beijing.volces.com/api/v3",
    models: ["doubao-seed-2-1-pro-260915", "doubao-seed-2-0-pro-260215"],
  },
  {
    id: "doubao-plan",
    name: "豆包订阅（Agent Plan）",
    kind: "oauth",
    baseUrl: "https://ark.cn-beijing.volces.com/api/plan/v3",
    models: [
      "ark-code-latest",
      "minimax-m4",
      "glm-5.4",
      "deepseek-v4.1-flash",
      "kimi-k3.1-pro",
    ],
  },
  {
    id: "minimax",
    name: "MiniMax",
    kind: "key",
    baseUrl: "https://api.minimaxi.com/v1",
    models: ["MiniMax-M4", "MiniMax-M3", "MiniMax-M3.1-Flash"],
  },
  {
    id: "siliconflow",
    name: "硅基流动 SiliconFlow",
    kind: "key",
    baseUrl: "https://api.siliconflow.cn/v1",
    models: [],
  },
  {
    id: "stepfun",
    name: "阶跃星辰 StepFun",
    kind: "key",
    baseUrl: "https://api.stepfun.com/v1",
    models: [],
  },
  {
    id: "hunyuan",
    name: "腾讯混元",
    kind: "key",
    baseUrl: "https://api.hunyuan.cloud.tencent.com/v1",
    models: [],
  },
  {
    id: "spark",
    name: "讯飞星火",
    kind: "key",
    baseUrl: "https://spark-api-open.xf-yun.com/v1",
    models: [],
  },
  {
    id: "baichuan",
    name: "百川智能",
    kind: "key",
    baseUrl: "https://api.baichuan-ai.com/v1",
    models: [],
  },
  {
    id: "modelscope",
    name: "魔搭 ModelScope",
    kind: "key",
    baseUrl: "https://api-inference.modelscope.cn/v1",
    models: [
      "Qwen/Qwen3.8-27B",
      "deepseek-ai/DeepSeek-V4.1-Flash",
      "MiniMax/MiniMax-M3",
    ],
  },
  {
    id: "qianfan",
    name: "百度千帆",
    kind: "key",
    baseUrl: "https://qianfan.baidubce.com/v2",
    models: [],
  },
  {
    id: "teleai",
    name: "天翼星辰 TeleAI",
    kind: "subscription",
    baseUrl: "https://api-maas.teleai.com.cn/v1",
    models: ["Xing4.1-preview"],
  },
  {
    id: "gitee",
    name: "Gitee AI 模力方舟",
    kind: "key",
    baseUrl: "https://ai.gitee.com/api/v1",
    models: [
      "GLM-5.4",
      "qwen3.8-max",
      "kimi-k3.2-flash",
      "DeepSeek-V4.1-Flash-1214",
    ],
  },
];

// Subscription sign-in endpoints. Kimi Code and Qwen use the public OAuth
// device-code flow their official CLIs use; Doubao's Agent Plan goes through
// the official Ark CLI's browser login (see app/ark-cli-login.js) and these
// fields document the Volcengine SSO client it is built on.
// See README “Subscription sign-in” for where these come from.
const signIns = {
  "kimi-code": {
    clientId: "17e5f671-d194-4dfb-9706-5516cb48c098",
    deviceUrl: "https://auth.kimi.com/api/oauth/device_authorization",
    tokenUrl: "https://auth.kimi.com/api/oauth/token",
    userAgent: "kimi-code-cli/0.28.0",
    baseUrl: "https://api.kimi.com/coding/v1",
  },
  "qwen-oauth": {
    clientId: "f0304373b74a44d2b584a3fb70ca9e56",
    deviceUrl: "https://chat.qwen.ai/api/v1/oauth2/device/code",
    tokenUrl: "https://chat.qwen.ai/api/v1/oauth2/token",
    scope: "openid profile email model.completion",
    pkce: true,
    baseUrl: "https://portal.qwen.ai/v1",
  },
  "doubao-plan": {
    flow: "ark-cli",
    authorizeUrl: "https://signin.volcengine.com/authorize/oauth/authorize",
    tokenUrl: "https://signin.volcengine.com/authorize/oauth/token",
    clientId: "trn:signin:::devtools/cross-device",
    scope: "Console:All:All",
    baseUrl: "https://ark.cn-beijing.volces.com/api/plan/v3",
  },
};

const byId = new Map(vendors.map((v) => [v.id, v]));
const vendorById = (id) => byId.get(id) || null;
const signInFor = (id) => (Object.hasOwn(signIns, id) ? signIns[id] : null);

// A base URL someone typed may be missing or have a slash, so compare loosely.
function vendorForBaseUrl(url) {
  const clean = String(url || "")
    .trim()
    .replace(/\/+$/, "")
    .toLowerCase();
  if (!clean) return null;
  return (
    vendors.find((v) => v.baseUrl.toLowerCase() === clean) ||
    vendors.find((v) => clean.startsWith(v.baseUrl.toLowerCase())) ||
    null
  );
}

// The list the setup window receives. No secrets live here.
function publicVendors() {
  return vendors.map(({ id, name, kind, baseUrl, models }) => ({
    id,
    name,
    kind,
    baseUrl,
    models,
    signIn: Boolean(signIns[id]),
  }));
}

function formHeaders(cfg) {
  return {
    "Content-Type": "application/x-www-form-urlencoded",
    Accept: "application/json",
    ...(cfg.userAgent ? { "User-Agent": cfg.userAgent } : {}),
  };
}

function tokenBody(cfg, data, fallback = {}) {
  if (!data || typeof data.access_token !== "string" || !data.access_token)
    return null;
  const expires = Number(data.expires_in);
  const resource =
    typeof data.resource_url === "string" &&
    /^https:\/\//.test(data.resource_url)
      ? data.resource_url.replace(/\/+$/, "")
      : fallback.baseUrl || cfg.baseUrl;
  return {
    accessToken: data.access_token,
    refreshToken: data.refresh_token || fallback.refreshToken || "",
    expiresAt:
      Date.now() +
      (Number.isFinite(expires) && expires > 0 ? expires : 3600) * 1000,
    baseUrl: resource,
  };
}

// Step 1: ask the vendor for a device code and the page the person opens.
async function deviceLogin(id, request = fetch) {
  const cfg = signInFor(id);
  if (!cfg) throw Error(`不支持的登录方式: ${id}`);
  const form = new URLSearchParams({ client_id: cfg.clientId });
  if (cfg.scope) form.set("scope", cfg.scope);
  let verifier = "";
  if (cfg.pkce) {
    verifier = crypto.randomBytes(32).toString("base64url");
    const challenge = crypto
      .createHash("sha256")
      .update(verifier)
      .digest("base64url");
    form.set("code_challenge", challenge);
    form.set("code_challenge_method", "S256");
  }
  const response = await request(cfg.deviceUrl, {
    method: "POST",
    headers: formHeaders(cfg),
    body: form.toString(),
    signal: AbortSignal.timeout(15000),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || !data.device_code)
    throw Error(
      `登录服务没有返回设备码 (${response.status} ${data.error_description || data.detail || data.error || ""})`.trim(),
    );
  const seconds = Number(data.expires_in);
  return {
    provider: id,
    deviceCode: data.device_code,
    userCode: data.user_code,
    verificationUri: data.verification_uri,
    verificationUriComplete:
      data.verification_uri_complete || data.verification_uri,
    interval: Math.max(1, Number(data.interval) || 5),
    expiresAt:
      Date.now() +
      (Number.isFinite(seconds) && seconds > 0 ? seconds : 900) * 1000,
    verifier,
  };
}

// Step 2: called every few seconds until the person finishes in the browser.
async function pollLogin(id, session, request = fetch) {
  const cfg = signInFor(id);
  if (!cfg) throw Error(`不支持的登录方式: ${id}`);
  const form = new URLSearchParams({
    client_id: cfg.clientId,
    device_code: session.deviceCode,
    grant_type: "urn:ietf:params:oauth:grant-type:device_code",
  });
  if (cfg.pkce && session.verifier) form.set("code_verifier", session.verifier);
  const response = await request(cfg.tokenUrl, {
    method: "POST",
    headers: formHeaders(cfg),
    body: form.toString(),
    signal: AbortSignal.timeout(15000),
  });
  const data = await response.json().catch(() => ({}));
  const tokens = tokenBody(cfg, data);
  if (response.ok && tokens) return { done: true, tokens };
  const reason = data.error || "";
  if (reason === "authorization_pending") return { pending: true };
  if (reason === "slow_down") return { pending: true, slow: true };
  if (reason === "expired_token") return { expired: true };
  if (reason === "access_denied") return { denied: true };
  throw Error(
    `登录确认失败 (${response.status} ${data.error_description || reason})`.trim(),
  );
}

// Step 3: keep a subscription login alive. Both vendors rotate refresh tokens.
async function refreshLogin(id, login, request = fetch) {
  const cfg = signInFor(id);
  if (!cfg) throw Error(`不支持的登录方式: ${id}`);
  if (!login?.refreshToken) return null;
  const form = new URLSearchParams({
    client_id: cfg.clientId,
    grant_type: "refresh_token",
    refresh_token: login.refreshToken,
  });
  const response = await request(cfg.tokenUrl, {
    method: "POST",
    headers: formHeaders(cfg),
    body: form.toString(),
    signal: AbortSignal.timeout(15000),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) return null;
  const tokens = tokenBody(cfg, data, login);
  if (!tokens) return null;
  return { ...login, ...tokens, refreshedAt: Date.now() };
}

// Encrypted at rest with Electron's safeStorage, like the API keys.
function seal(storage, login) {
  return storage.encryptString(JSON.stringify(login)).toString("base64");
}
function unseal(storage, blob) {
  if (typeof blob !== "string" || !blob) return null;
  try {
    const value = JSON.parse(
      storage.decryptString(Buffer.from(blob, "base64")),
    );
    return value && typeof value.accessToken === "string" ? value : null;
  } catch {
    return null;
  }
}

module.exports = {
  vendors,
  signIns,
  vendorById,
  vendorForBaseUrl,
  signInFor,
  publicVendors,
  deviceLogin,
  pollLogin,
  refreshLogin,
  seal,
  unseal,
};
