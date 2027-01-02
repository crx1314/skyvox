// SkyVox: "Doubao subscription" sign-in.
//
// Volcengine Ark does not publish a plain OAuth device-code endpoint for its
// Agent Plan subscription. Its official Ark CLI logs in through a short-lived
// localhost callback (`arkcli auth login --method ark-connector`) and then
// writes the resulting profile and its Agent Plan API key to disk. This module
// drives that official CLI from SkyVox:
//
//   1. ensureArkCli()  – download the pinned official binary once, verify its
//                        SHA-256, keep it inside SkyVox's userData directory;
//   2. startLogin()    – spawn `arkcli auth login --method ark-connector
//                        --no-browser`, read the sign-in URL it prints, and
//                        leave the process running while the browser finishes;
//   3. pollLogin()     – report pending / exited / expired by watching it;
//   4. readAccount()   – read the plan profile's API key and base URL through
//                        `arkcli profile ...` once login succeeded.
//
// Everything runs in an isolated fake home directory, so an existing Ark CLI
// installation and its login state on the person's computer are untouched.
const { spawn } = require("node:child_process");
const crypto = require("node:crypto");
const fs = require("node:fs");
const fsp = fs.promises;
const path = require("node:path");

const ARK_CLI_VERSION = "1.0.115";
const CDN =
  "https://lf3-static.bytednsdoc.com/obj/eden-cn/psjryh/ljhwZthlaukjlkulzlp/prod";
const GITHUB =
  "https://github.com/volcengine/ark-cli/releases/download/v" + ARK_CLI_VERSION;

// Same values as @volcengine/ark-cli@1.0.115/manifest.json.
const PLATFORMS = {
  "darwin-x64": {
    file: "arkcli-darwin-amd64",
    url: `${CDN}/${ARK_CLI_VERSION}/arkcli-${ARK_CLI_VERSION}-darwin-amd64`,
    fallback: `${GITHUB}/arkcli-${ARK_CLI_VERSION}-darwin-amd64`,
    sha256: "89067e48076e39e7bf3c7ccbfcf4080dc42726a997ed340be0a912234b4880e7",
  },
  "darwin-arm64": {
    file: "arkcli-darwin-arm64",
    url: `${CDN}/${ARK_CLI_VERSION}/arkcli-${ARK_CLI_VERSION}-darwin-arm64`,
    fallback: `${GITHUB}/arkcli-${ARK_CLI_VERSION}-darwin-arm64`,
    sha256: "d5c236fd52f3cdb9c3a9bed6b87cc0cd7e567d407b0e917cdef638b4245dea90",
  },
  "linux-x64": {
    file: "arkcli-linux-amd64",
    url: `${CDN}/${ARK_CLI_VERSION}/arkcli-${ARK_CLI_VERSION}-linux-amd64`,
    fallback: `${GITHUB}/arkcli-${ARK_CLI_VERSION}-linux-amd64`,
    sha256: "b7e56966768e39e5dac2803d6a8f5479caf8252d25f85b977d8ef5d3e9fa1188",
  },
  "linux-arm64": {
    file: "arkcli-linux-arm64",
    url: `${CDN}/${ARK_CLI_VERSION}/arkcli-${ARK_CLI_VERSION}-linux-arm64`,
    fallback: `${GITHUB}/arkcli-${ARK_CLI_VERSION}-linux-arm64`,
    sha256: "91294c42bd2abaf190a190bd20e95607c3ec6fddd0a56e8e07ca6c7ba3d0e4bb",
  },
  "win32-x64": {
    file: "arkcli-windows-amd64.exe",
    url: `${CDN}/${ARK_CLI_VERSION}/arkcli-${ARK_CLI_VERSION}-windows-amd64.exe`,
    fallback: `${GITHUB}/arkcli-${ARK_CLI_VERSION}-windows-amd64.exe`,
    sha256: "37015df33e3f3e38c61f73c58126810f1aad7d88563698f95bbab5bcd1a4ea3e",
  },
  "win32-arm64": {
    file: "arkcli-windows-arm64.exe",
    url: `${CDN}/${ARK_CLI_VERSION}/arkcli-${ARK_CLI_VERSION}-windows-arm64.exe`,
    fallback: `${GITHUB}/arkcli-${ARK_CLI_VERSION}-windows-arm64.exe`,
    sha256: "3e043a8fa23d520f915b3f3cc424c815b74bb5581979e3bb71b3d33afdf74d5c",
  },
};

const PLAN_BASE = "https://ark.cn-beijing.volces.com/api/plan/v3";
const CODING_BASE = "https://ark.cn-beijing.volces.com/api/coding/v3";
const PLATFORM_BASE = "https://ark.cn-beijing.volces.com/api/v3";

function platformInfo(platform = process.platform, arch = process.arch) {
  const key = `${platform}-${arch}`;
  return Object.hasOwn(PLATFORMS, key) ? { key, ...PLATFORMS[key] } : null;
}

function sha256(data) {
  return crypto.createHash("sha256").update(data).digest("hex");
}

function cleanOutput(text) {
  return String(text || "")
    .replace(/\u001b\[[0-9;?]*[ -/]*[@-~]/g, "")
    .replace(/\r/g, "");
}

async function validBinary(file, digest) {
  try {
    const stat = await fsp.stat(file);
    if (!stat.isFile() || stat.size < 1024) return false;
    return sha256(await fsp.readFile(file)) === digest;
  } catch {
    return false;
  }
}

// Download the official Ark CLI once, verify the pinned SHA-256 and cache it
// under `dir`. The fallback is the GitHub release with the same bytes.
async function ensureArkCli(options = {}) {
  const {
    dir,
    platform = process.platform,
    arch = process.arch,
    fetchImpl = fetch,
    timeoutMs = 180000,
    info = platformInfo(platform, arch),
  } = options;
  if (!dir) throw Error("缺少 Ark CLI 的存放目录");
  if (!info) throw Error(`当前平台不支持 Ark CLI 登录: ${platform}-${arch}`);
  const folder = path.join(dir, `arkcli-${ARK_CLI_VERSION}`);
  const target = path.join(folder, info.file);
  if (await validBinary(target, info.sha256)) return target;
  const urls = [info.url, info.fallback].filter(Boolean);
  let reason = "";
  for (const url of urls) {
    try {
      const response = await fetchImpl(url, {
        redirect: "follow",
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (!response.ok) throw Error(`HTTP ${response.status}`);
      const bytes = Buffer.from(await response.arrayBuffer());
      const got = sha256(bytes);
      if (got !== info.sha256)
        throw Error(`SHA-256 不匹配 (${got.slice(0, 12)}…)`);
      await fsp.mkdir(folder, { recursive: true });
      const temp = `${target}.${process.pid}.${Date.now()}.tmp`;
      await fsp.writeFile(temp, bytes, { mode: 0o755 });
      if (platform !== "win32") await fsp.chmod(temp, 0o755);
      await fsp.rename(temp, target);
      return target;
    } catch (error) {
      reason = error?.message || String(error);
    }
  }
  throw Error(`下载官方 Ark CLI 失败（${reason || "网络不可用"}）`);
}

function arkHome(dir) {
  const home = path.join(dir, "arkcli-home");
  fs.mkdirSync(home, { recursive: true });
  return home;
}

// Keep the CLI's config, credential files and logs inside SkyVox's own
// directory. `ARKCLI_*` switches stop it from installing skills or checking
// for its own updates during a sign-in.
function cliEnv(dir, env = process.env, platform = process.platform) {
  const home = arkHome(dir);
  const next = {
    ...env,
    ARKCLI_NO_COLOR: "1",
    ARKCLI_NO_BADGE: "1",
    ARKCLI_NO_UPDATE_NOTIFIER: "1",
    ARKCLI_SKIP_SKILLS: "1",
    ARKCLI_SKIP_POSTINSTALL: "1",
    NO_COLOR: "1",
  };
  next.HOME = home;
  if (platform === "win32") {
    next.USERPROFILE = home;
    next.APPDATA = path.join(home, "AppData", "Roaming");
    next.LOCALAPPDATA = path.join(home, "AppData", "Local");
    fs.mkdirSync(next.APPDATA, { recursive: true });
    fs.mkdirSync(next.LOCALAPPDATA, { recursive: true });
  }
  return next;
}

function spawnOptions(dir, extra = {}) {
  return {
    env: cliEnv(dir),
    windowsHide: true,
    stdio: ["ignore", "pipe", "pipe"],
    ...extra,
  };
}

// Run one Ark CLI command to completion (profile list / apikey get / show).
function runArkCli(bin, args, options = {}) {
  const { dir, spawnImpl = spawn, timeoutMs = 60000 } = options;
  return new Promise((resolve, reject) => {
    let child;
    try {
      child = spawnImpl(bin, args, spawnOptions(dir));
    } catch (error) {
      reject(error);
      return;
    }
    let stdout = "";
    let stderr = "";
    let settled = false;
    const finish = (fn, value) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      fn(value);
    };
    const timer = setTimeout(() => {
      try {
        child.kill();
      } catch {}
      finish(reject, Error(`Ark CLI 超时（${args.slice(0, 3).join(" ")}）`));
    }, timeoutMs);
    child.stdout?.setEncoding?.("utf8");
    child.stderr?.setEncoding?.("utf8");
    child.stdout?.on("data", (chunk) => {
      stdout += chunk;
    });
    child.stderr?.on("data", (chunk) => {
      stderr += chunk;
    });
    child.on("error", (error) => finish(reject, error));
    child.on("close", (code) => {
      finish(resolve, { code: Number(code) || 0, stdout, stderr });
    });
  });
}

function lastLines(text, count = 3) {
  return cleanOutput(text)
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(-count)
    .join(" ");
}

// The CLI prints the sign-in URL on stderr and then waits for the browser to
// hit its localhost callback. Watch both streams until the URL shows up.
function startLogin(options = {}) {
  const {
    bin,
    dir,
    spawnImpl = spawn,
    timeoutMs = 10 * 60 * 1000,
    urlTimeoutMs = 30000,
  } = options;
  return new Promise((resolve, reject) => {
    let child;
    try {
      child = spawnImpl(
        bin,
        ["auth", "login", "--method", "ark-connector", "--no-browser"],
        spawnOptions(dir),
      );
    } catch (error) {
      reject(error);
      return;
    }
    let stdout = "";
    let stderr = "";
    let found = false;
    let exited = false;
    let settled = false;
    let exitCode = null;
    const session = {
      mode: "ark-cli",
      bin,
      dir,
      verificationUri: "",
      verificationUriComplete: "",
      interval: 2,
      expiresAt: Date.now() + timeoutMs,
      exit: null,
      child,
      stop() {
        if (exited) return;
        try {
          child.kill();
        } catch {}
      },
    };
    let urlTimer = setTimeout(() => {
      if (found) return;
      session.stop();
      fail(Error("官方 Ark CLI 没有返回登录地址，请稍后重试。"));
    }, urlTimeoutMs);
    const cleanup = () => {
      clearTimeout(urlTimer);
      if (!found) {
        // The process exited (or failed) before printing a sign-in URL.
        session.stop();
      }
    };
    const fail = (error) => {
      if (settled) return;
      settled = true;
      clearTimeout(urlTimer);
      reject(error);
    };
    const scan = () => {
      if (found) return;
      const text = cleanOutput(stdout + "\n" + stderr);
      const match = text.match(/https:\/\/ark\.volcengine\.com\/[^\s"'<>]+/);
      if (!match) return;
      found = true;
      clearTimeout(urlTimer);
      session.verificationUri = match[0].replace(/[),.;，。；]+$/, "");
      session.verificationUriComplete = session.verificationUri;
      if (settled) {
        // Process exited right after printing the URL: fail through poll().
        return;
      }
      settled = true;
      resolve(session);
    };
    child.stdout?.setEncoding?.("utf8");
    child.stderr?.setEncoding?.("utf8");
    child.stdout?.on("data", (chunk) => {
      stdout = (stdout + chunk).slice(-65536);
      scan();
    });
    child.stderr?.on("data", (chunk) => {
      stderr = (stderr + chunk).slice(-65536);
      scan();
    });
    child.on("error", (error) => {
      cleanup();
      fail(error);
    });
    child.on("close", (code) => {
      exited = true;
      exitCode = Number(code) || 0;
      session.exit = {
        code: exitCode,
        stdout,
        stderr,
        message: lastLines(`${stdout}\n${stderr}`),
      };
      if (!found) {
        cleanup();
        fail(
          Error(
            `官方 Ark CLI 登录未能启动: ${session.exit.message || `退出码 ${exitCode}`}`,
          ),
        );
      }
    });
  });
}

// Check a running sign-in. `pending` keeps the renderer polling; `done` means
// the CLI exited cleanly and the profile is ready to read.
function pollLogin(session) {
  if (!session || session.mode !== "ark-cli") return { pending: true };
  if (session.exit) {
    if (session.exit.code === 0) return { done: true };
    return {
      done: false,
      failed: true,
      message: `豆包订阅登录没有完成: ${session.exit.message || `退出码 ${session.exit.code}`}`,
    };
  }
  if (Date.now() > session.expiresAt) {
    session.stop();
    return { expired: true };
  }
  return { pending: true };
}

// The CLI prints one JSON document, but progress lines can precede it.
function parseJson(text) {
  const clean = cleanOutput(text).trim();
  if (!clean) return null;
  try {
    return JSON.parse(clean);
  } catch {}
  const starts = [clean.indexOf("{"), clean.indexOf("[")].filter((i) => i >= 0);
  if (!starts.length) return null;
  const start = Math.min(...starts);
  const end = Math.max(clean.lastIndexOf("}"), clean.lastIndexOf("]"));
  if (end <= start) return null;
  try {
    return JSON.parse(clean.slice(start, end + 1));
  } catch {
    return null;
  }
}

function profileName(item) {
  if (typeof item === "string") return item;
  return (
    item?.name ||
    item?.profile ||
    item?.profile_name ||
    item?.profileName ||
    item?.id ||
    ""
  );
}

function profileType(item) {
  if (!item || typeof item === "string") return "";
  return String(
    item.type || item.profile_type || item.plan_type || item.plan || "",
  );
}

function isPlanProfile(name, type = "") {
  return /agent[-_ ]?plan|coding[-_ ]?plan/i.test(`${name} ${type}`);
}

function findBaseUrl(value) {
  if (typeof value === "string") return null;
  if (!value || typeof value !== "object") return null;
  for (const [key, child] of Object.entries(value)) {
    if (
      typeof child === "string" &&
      /^base_?url$/i.test(key) &&
      /^https:\/\//.test(child)
    )
      return child.replace(/\/+$/, "");
  }
  for (const child of Object.values(value)) {
    const found = findBaseUrl(child);
    if (found) return found;
  }
  return null;
}

function planBaseFor(name, type = "") {
  const label = `${name} ${type}`;
  if (/coding[-_ ]?plan/i.test(label)) return CODING_BASE;
  if (/agent[-_ ]?plan/i.test(label)) return PLAN_BASE;
  return PLATFORM_BASE;
}

// Read the API key and base URL of the subscription profile from Ark CLI.
async function readAccount(bin, dir, options = {}) {
  const { run = runArkCli, spawnImpl = spawn } = options;
  const call = (args) =>
    run(bin, args, { dir, spawnImpl, timeoutMs: options.timeoutMs || 60000 });
  const listed = await call(["profile", "list"]);
  if (listed.code !== 0)
    throw Error(cliFailure("读取 Ark 账号信息失败", listed));
  const list = parseJson(listed.stdout) || {};
  const rawProfiles = Array.isArray(list)
    ? list
    : list.profiles || list.Profiles || [];
  const profiles = rawProfiles.map((item) => ({
    item,
    name: profileName(item),
    type: profileType(item),
  }));
  const defaultRaw = list.default_profile ?? list.defaultProfile ?? "";
  const defaultName = profileName(defaultRaw);
  const picked =
    profiles.find((p) => p.name && isPlanProfile(p.name, p.type)) ||
    profiles.find((p) => p.name === defaultName) ||
    profiles.find((p) => p.name) ||
    (defaultName ? { name: defaultName, type: "" } : null);
  if (!picked?.name) {
    throw Error("豆包登录成功，但 Ark CLI 没有返回可用的账号 Profile。");
  }
  if (!isPlanProfile(picked.name, picked.type)) {
    // The account logged in, but no Agent Plan / Coding Plan subscription was
    // attached to it. Say so instead of quietly falling back to pay-as-you-go.
    throw Error(
      "没有找到豆包的 Agent Plan / Coding Plan 订阅 Profile，请确认该账号已订阅。",
    );
  }
  const profileArgs = ["--profile", picked.name];
  let keyReply = await call([
    "profile",
    "apikey",
    "get",
    "--plain",
    ...profileArgs,
  ]);
  if (keyReply.code !== 0)
    keyReply = await call(["profile", "apikey", "get", "--plain"]);
  if (keyReply.code !== 0)
    throw Error(cliFailure("读取豆包订阅 API Key 失败", keyReply));
  let apiKey = cleanOutput(keyReply.stdout).trim();
  if (!apiKey) throw Error("豆包登录成功，但 Ark CLI 没有返回订阅 API Key。");
  if (apiKey.startsWith("{")) {
    const parsed = parseJson(apiKey) || {};
    apiKey = String(
      parsed.api_key ||
        parsed.apiKey ||
        parsed.key ||
        parsed.default_api_key ||
        "",
    ).trim();
  }
  if (!apiKey || /\s/.test(apiKey))
    throw Error("豆包登录成功，但 Ark CLI 返回的 API Key 格式无法识别。");
  let baseUrl = "";
  let type = picked.type;
  const shown = await call(["profile", "show", picked.name]);
  if (shown.code === 0) {
    const info = parseJson(shown.stdout);
    baseUrl = findBaseUrl(info) || "";
    const meta = info?.profile || info;
    if (!type && meta && typeof meta === "object")
      type = String(meta.type || meta.plan_type || "");
  }
  if (!baseUrl) baseUrl = planBaseFor(picked.name, type);
  return { apiKey, baseUrl, profile: picked.name, type };
}

function cliFailure(prefix, reply) {
  const parsed = parseJson(reply.stderr) || parseJson(reply.stdout);
  const detail =
    parsed?.error?.message ||
    parsed?.message ||
    lastLines(reply.stderr || reply.stdout || "", 2);
  return `${prefix}: ${detail || `退出码 ${reply.code}`}`;
}

module.exports = {
  ARK_CLI_VERSION,
  PLATFORMS,
  PLAN_BASE,
  CODING_BASE,
  PLATFORM_BASE,
  platformInfo,
  ensureArkCli,
  cliEnv,
  runArkCli,
  startLogin,
  pollLogin,
  readAccount,
  parseJson,
  findBaseUrl,
  planBaseFor,
  isPlanProfile,
};
