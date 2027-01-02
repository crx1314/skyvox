const test = require("node:test");
const assert = require("node:assert/strict");
const { EventEmitter } = require("node:events");
const { PassThrough } = require("node:stream");
const crypto = require("node:crypto");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const ark = require("../app/ark-cli-login");

function fakeChild() {
  const child = new EventEmitter();
  child.stdout = new PassThrough();
  child.stderr = new PassThrough();
  child.killed = false;
  child.kill = () => {
    child.killed = true;
  };
  return child;
}

test("platform table covers every desktop target with a pinned SHA-256", () => {
  for (const key of [
    "darwin-x64",
    "darwin-arm64",
    "linux-x64",
    "linux-arm64",
    "win32-x64",
    "win32-arm64",
  ]) {
    const [platform, arch] = key.split("-");
    const info = ark.platformInfo(platform, arch);
    assert.ok(info, key);
    assert.match(info.url, /^https:\/\//);
    assert.match(info.fallback, /^https:\/\//);
    assert.match(info.sha256, /^[0-9a-f]{64}$/);
  }
  assert.equal(ark.platformInfo("freebsd", "x64"), null);
});

test("Ark CLI download verifies the checksum, caches the file and falls back", async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "skyvox-ark-"));
  try {
    const bytes = Buffer.from("#!/bin/sh\necho fake arkcli\n".repeat(80));
    const sha256 = crypto.createHash("sha256").update(bytes).digest("hex");
    const info = {
      file: "arkcli-test",
      url: "https://cdn.test/arkcli",
      fallback: "https://github.test/arkcli",
      sha256,
    };
    const seen = [];
    const fetchImpl = async (url) => {
      seen.push(url);
      return { ok: true, status: 200, arrayBuffer: async () => bytes };
    };
    const first = await ark.ensureArkCli({ dir, info, fetchImpl });
    assert.equal(path.basename(first), "arkcli-test");
    assert.deepEqual(fs.readFileSync(first), bytes);
    const second = await ark.ensureArkCli({ dir, info, fetchImpl });
    assert.equal(second, first);
    assert.deepEqual(seen, ["https://cdn.test/arkcli"]);

    const fallbackSeen = [];
    const fallbackFetch = async (url) => {
      fallbackSeen.push(url);
      if (url === info.url)
        return {
          ok: false,
          status: 503,
          arrayBuffer: async () => Buffer.alloc(0),
        };
      return { ok: true, status: 200, arrayBuffer: async () => bytes };
    };
    const fallback = await ark.ensureArkCli({
      dir: fs.mkdtempSync(path.join(os.tmpdir(), "skyvox-ark-")),
      info,
      fetchImpl: fallbackFetch,
    });
    assert.deepEqual(fs.readFileSync(fallback), bytes);
    assert.deepEqual(fallbackSeen, [info.url, info.fallback]);

    await assert.rejects(
      () =>
        ark.ensureArkCli({
          dir: fs.mkdtempSync(path.join(os.tmpdir(), "skyvox-ark-")),
          info: { ...info, sha256: "0".repeat(64) },
          fetchImpl,
        }),
      /下载官方 Ark CLI 失败/,
    );
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("Ark CLI sign-in opens the Agent Plan browser flow and reads its URL", async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "skyvox-ark-"));
  try {
    const child = fakeChild();
    let spawnArgs;
    const spawnImpl = (bin, args, options) => {
      spawnArgs = { bin, args, options };
      return child;
    };
    const promise = ark.startLogin({
      bin: "/fake/arkcli",
      dir,
      spawnImpl,
    });
    const url =
      "https://ark.volcengine.com/region:cn-beijing/subscription/agent-plan?callbackNonce=abc&callbackPort=4000&client=ark-connector&sessionId=do0abc";
    child.stderr.write(
      `\u001b[2m如果浏览器未自动打开，请手动访问:\u001b[0m\n${url}\n等待浏览器认证完成...\n`,
    );
    const session = await promise;
    assert.equal(session.verificationUri, url);
    assert.equal(spawnArgs.bin, "/fake/arkcli");
    assert.deepEqual(spawnArgs.args, [
      "auth",
      "login",
      "--method",
      "ark-connector",
      "--no-browser",
    ]);
    assert.equal(spawnArgs.options.env.HOME, path.join(dir, "arkcli-home"));
    assert.equal(spawnArgs.options.env.ARKCLI_SKIP_SKILLS, "1");
    assert.deepEqual(ark.pollLogin(session), { pending: true });

    child.exitCode = 0;
    child.emit("close", 0);
    assert.deepEqual(ark.pollLogin(session), { done: true });

    let stopped = false;
    assert.deepEqual(
      ark.pollLogin({
        mode: "ark-cli",
        exit: null,
        expiresAt: Date.now() - 1,
        stop: () => {
          stopped = true;
        },
      }),
      { expired: true },
    );
    assert.equal(stopped, true);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("Ark CLI sign-in reports a process that exits before the URL appears", async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "skyvox-ark-"));
  try {
    for (const close of [true, false]) {
      const child = fakeChild();
      const promise = ark.startLogin({
        bin: "/fake/arkcli",
        dir,
        spawnImpl: () => child,
        urlTimeoutMs: close ? 5000 : 20,
      });
      if (close) {
        child.stderr.write("boom\n");
        child.emit("close", 1);
      }
      await assert.rejects(() => promise, /Ark CLI/);
      if (!close) assert.equal(child.killed, true);
    }
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("a finished Ark CLI login without success is not reported as done", async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "skyvox-ark-"));
  try {
    const child = fakeChild();
    const promise = ark.startLogin({
      bin: "/fake/arkcli",
      dir,
      spawnImpl: () => child,
    });
    child.stderr.write(
      "https://ark.volcengine.com/region:cn-beijing/subscription/agent-plan?sessionId=x\n",
    );
    await promise;
    child.stderr.write('{"ok":false,"error":{"message":"access denied"}}\n');
    child.emit("close", 1);
    const state = ark.pollLogin({
      mode: "ark-cli",
      exit: {
        code: 1,
        stdout: "",
        stderr: '{"ok":false,"error":{"message":"access denied"}}',
        message: "access denied",
      },
      expiresAt: Date.now() + 1000,
      stop() {},
    });
    assert.equal(state.done, false);
    assert.equal(state.failed, true);
    assert.match(state.message, /access denied/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("Ark CLI account reader picks the plan profile and its API key", async () => {
  const calls = [];
  const run = async (bin, args) => {
    calls.push(args);
    if (args[1] === "list")
      return {
        code: 0,
        stderr: "",
        stdout:
          'some notice\n{"default_profile":"platform_cn-beijing","profiles":[{"name":"platform_cn-beijing","type":"platform"},{"name":"agent-plan_cn-beijing_personal","type":"agent-plan"}]}',
      };
    if (args.includes("apikey"))
      return { code: 0, stderr: "", stdout: "plan-key-abc\n" };
    if (args[1] === "show")
      return {
        code: 0,
        stderr: "",
        stdout: JSON.stringify({
          profile: {
            name: "agent-plan_cn-beijing_personal",
            type: "agent-plan",
            base_url: "https://ark.cn-beijing.volces.com/api/plan/v3/",
          },
        }),
      };
    throw Error("unexpected " + args.join(" "));
  };
  const account = await ark.readAccount("/fake/arkcli", "/tmp", { run });
  assert.equal(account.apiKey, "plan-key-abc");
  assert.equal(
    account.baseUrl,
    "https://ark.cn-beijing.volces.com/api/plan/v3",
  );
  assert.equal(account.profile, "agent-plan_cn-beijing_personal");
  assert.equal(account.type, "agent-plan");
  assert.ok(calls.some((args) => args.includes("--profile")));
});

test("Ark CLI account reader falls back to the plan base URL and rejects non-plan accounts", async () => {
  const plan = async (bin, args) => {
    if (args[1] === "list")
      return {
        code: 0,
        stderr: "",
        stdout: JSON.stringify({
          default_profile: "coding-plan_cn-beijing_personal",
          profiles: ["coding-plan_cn-beijing_personal"],
        }),
      };
    if (args.includes("apikey"))
      return { code: 0, stderr: "", stdout: "coding-key\n" };
    return { code: 0, stderr: "", stdout: "{}" };
  };
  const account = await ark.readAccount("/fake/arkcli", "/tmp", { run: plan });
  assert.equal(account.apiKey, "coding-key");
  assert.equal(account.baseUrl, ark.CODING_BASE);

  const platform = async (bin, args) => {
    if (args[1] === "list")
      return {
        code: 0,
        stderr: "",
        stdout: JSON.stringify({
          default_profile: "platform_cn-beijing",
          profiles: [{ name: "platform_cn-beijing", type: "platform" }],
        }),
      };
    throw Error("should not read a key for a non-plan account");
  };
  await assert.rejects(
    () => ark.readAccount("/fake/arkcli", "/tmp", { run: platform }),
    /没有找到豆包的 Agent Plan/,
  );
});

test("Ark CLI JSON helpers tolerate log lines and nested base_url fields", () => {
  assert.deepEqual(ark.parseJson('hello\n{"a":1}\n'), { a: 1 });
  assert.equal(ark.parseJson("not json"), null);
  assert.equal(
    ark.findBaseUrl({
      data: { profile: { base_url: "https://ark.example/v1/" } },
    }),
    "https://ark.example/v1",
  );
  assert.equal(ark.planBaseFor("agent-plan_cn", ""), ark.PLAN_BASE);
  assert.equal(ark.planBaseFor("coding-plan_cn", ""), ark.CODING_BASE);
});

test("Doubao subscription is a complete oauth preset with sign-in metadata", () => {
  const cn = require("../app/cn-vendors");
  const vendor = cn.publicVendors().find((v) => v.id === "doubao-plan");
  assert.ok(vendor);
  assert.equal(vendor.kind, "oauth");
  assert.equal(vendor.signIn, true);
  assert.equal(vendor.baseUrl, ark.PLAN_BASE);
  assert.equal(cn.signInFor("doubao-plan").flow, "ark-cli");
  assert.equal(cn.vendorForBaseUrl(ark.PLAN_BASE).id, "doubao-plan");
});
