const test = require("node:test");
const assert = require("node:assert/strict");
const cn = require("../app/cn-vendors");

const json = (status, body) => ({
  ok: status >= 200 && status < 300,
  status,
  json: async () => body,
});

function fakeFetch(responses) {
  const calls = [];
  const fetch = async (url, init) => {
    calls.push({ url, init });
    const next = responses.shift();
    if (!next) throw Error("unexpected request " + url);
    return next;
  };
  return { fetch, calls };
}

test("vendor presets are complete, unique and use plain https roots", () => {
  const ids = new Set();
  for (const v of cn.publicVendors()) {
    assert.ok(v.id && !ids.has(v.id), v.id);
    ids.add(v.id);
    assert.match(v.baseUrl, /^https:\/\/[^/\s]+/);
    assert.ok(!v.baseUrl.endsWith("/"), v.baseUrl);
    assert.ok(["key", "subscription", "oauth"].includes(v.kind), v.id);
    assert.ok(Array.isArray(v.models));
    if (v.kind === "oauth") assert.ok(cn.signInFor(v.id), v.id);
  }
  assert.ok(cn.publicVendors().length >= 15);
});

test("a typed address is matched back to its preset, with or without a slash", () => {
  assert.equal(
    cn.vendorForBaseUrl("https://open.bigmodel.cn/api/paas/v4/").id,
    "zhipu",
  );
  assert.equal(
    cn.vendorForBaseUrl("https://api.kimi.com/coding/v1").id,
    "kimi-code",
  );
  assert.equal(cn.vendorForBaseUrl("https://example.com/v1"), null);
  assert.equal(cn.vendorForBaseUrl(""), null);
});

test("Kimi Code sign-in asks for a device code with the public CLI client", async () => {
  const { fetch, calls } = fakeFetch([
    json(200, {
      device_code: "dev-1",
      user_code: "ABCD-1234",
      verification_uri: "https://www.kimi.com/code/authorize_device",
      verification_uri_complete:
        "https://www.kimi.com/code/authorize_device?user_code=ABCD-1234",
      expires_in: 300,
      interval: 5,
    }),
  ]);
  const session = await cn.deviceLogin("kimi-code", fetch);
  assert.equal(session.userCode, "ABCD-1234");
  assert.equal(session.provider, "kimi-code");
  assert.equal(session.verifier, "");
  assert.ok(session.expiresAt > Date.now() + 200000);
  assert.equal(
    calls[0].url,
    "https://auth.kimi.com/api/oauth/device_authorization",
  );
  const form = new URLSearchParams(calls[0].init.body);
  assert.equal(form.get("client_id"), "17e5f671-d194-4dfb-9706-5516cb48c098");
  assert.equal(form.get("code_challenge"), null);
  assert.match(calls[0].init.headers["User-Agent"], /kimi-code-cli/);
});

test("Qwen sign-in sends a PKCE challenge and keeps its verifier", async () => {
  const { fetch, calls } = fakeFetch([
    json(200, {
      device_code: "dev-q",
      user_code: "QW-1",
      verification_uri: "https://chat.qwen.ai/authorize",
      verification_uri_complete: "https://chat.qwen.ai/authorize?code=QW-1",
      expires_in: 600,
    }),
  ]);
  const session = await cn.deviceLogin("qwen-oauth", fetch);
  const form = new URLSearchParams(calls[0].init.body);
  assert.equal(form.get("client_id"), "f0304373b74a44d2b584a3fb70ca9e56");
  assert.equal(form.get("code_challenge_method"), "S256");
  assert.equal(form.get("code_challenge").length, 43);
  assert.ok(session.verifier.length >= 40);
  assert.equal(session.interval, 5);
});

test("a sign-in that is not finished yet stays pending, then turns into tokens", async () => {
  const { fetch, calls } = fakeFetch([
    json(400, { error: "authorization_pending" }),
    json(400, { error: "slow_down" }),
    json(200, {
      access_token: "at-1",
      refresh_token: "rt-1",
      expires_in: 900,
      resource_url: "https://portal.qwen.ai/v1/",
    }),
  ]);
  const session = { deviceCode: "dev-q", verifier: "ver-1" };
  assert.deepEqual(await cn.pollLogin("qwen-oauth", session, fetch), {
    pending: true,
  });
  assert.deepEqual(await cn.pollLogin("qwen-oauth", session, fetch), {
    pending: true,
    slow: true,
  });
  const done = await cn.pollLogin("qwen-oauth", session, fetch);
  assert.equal(done.done, true);
  assert.equal(done.tokens.accessToken, "at-1");
  assert.equal(done.tokens.refreshToken, "rt-1");
  assert.equal(done.tokens.baseUrl, "https://portal.qwen.ai/v1");
  assert.ok(done.tokens.expiresAt > Date.now() + 800000);
  const form = new URLSearchParams(calls[2].init.body);
  assert.equal(
    form.get("grant_type"),
    "urn:ietf:params:oauth:grant-type:device_code",
  );
  assert.equal(form.get("code_verifier"), "ver-1");
});

test("expired and denied sign-ins are reported without throwing", async () => {
  const expired = fakeFetch([json(400, { error: "expired_token" })]);
  assert.deepEqual(
    await cn.pollLogin("kimi-code", { deviceCode: "x" }, expired.fetch),
    {
      expired: true,
    },
  );
  const denied = fakeFetch([json(400, { error: "access_denied" })]);
  assert.deepEqual(
    await cn.pollLogin("kimi-code", { deviceCode: "x" }, denied.fetch),
    {
      denied: true,
    },
  );
  const broken = fakeFetch([
    json(500, { error: "server_error", error_description: "boom" }),
  ]);
  await assert.rejects(() =>
    cn.pollLogin("kimi-code", { deviceCode: "x" }, broken.fetch),
  );
});

test("refreshing keeps the vendor address and rotates the refresh token", async () => {
  const { fetch, calls } = fakeFetch([
    json(200, { access_token: "at-2", refresh_token: "rt-2", expires_in: 900 }),
  ]);
  const login = {
    provider: "kimi-code",
    accessToken: "at-1",
    refreshToken: "rt-1",
    expiresAt: 1,
    baseUrl: "https://api.kimi.com/coding/v1",
  };
  const next = await cn.refreshLogin("kimi-code", login, fetch);
  assert.equal(next.accessToken, "at-2");
  assert.equal(next.refreshToken, "rt-2");
  assert.equal(next.baseUrl, "https://api.kimi.com/coding/v1");
  assert.ok(next.expiresAt > Date.now() + 800000);
  const form = new URLSearchParams(calls[0].init.body);
  assert.equal(form.get("grant_type"), "refresh_token");
  assert.equal(form.get("refresh_token"), "rt-1");
  assert.equal(
    await cn.refreshLogin("kimi-code", { ...login, refreshToken: "" }, fetch),
    null,
  );
});

test("tokens are sealed with the storage and survive a round trip only when intact", () => {
  const storage = {
    encryptString: (text) => Buffer.from("x" + text, "utf8"),
    decryptString: (buffer) => buffer.toString("utf8").slice(1),
  };
  const login = {
    provider: "kimi-code",
    accessToken: "at-1",
    refreshToken: "rt-1",
    expiresAt: 42,
    baseUrl: "https://api.kimi.com/coding/v1",
  };
  const blob = cn.seal(storage, login);
  assert.deepEqual(cn.unseal(storage, blob), login);
  assert.equal(cn.unseal(storage, "not-base64!!"), null);
  assert.equal(cn.unseal(storage, ""), null);
  assert.equal(cn.unseal({ decryptString: () => "{}" }, blob), null);
});
