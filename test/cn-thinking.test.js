const test = require("node:test");
const assert = require("node:assert/strict");
const thinking = require("../app/cn-thinking");
const { CustomGateway } = require("../app/vercel");

const zhipuCoding = "https://open.bigmodel.cn/api/coding/paas/v4";
const zhipu = "https://open.bigmodel.cn/api/paas/v4";
const dashscope = "https://dashscope.aliyuncs.com/compatible-mode/v1";
const deepseek = "https://api.deepseek.com/v1";

test("GLM-5.3 and GLM-5.4 are asked for the chosen thinking level", () => {
  for (const model of [
    "glm-5.3-flash",
    "glm-5.3-flashx",
    "glm-5.3",
    "glm-5.4",
    "glm-5.3-flashx-legal",
  ]) {
    for (const base of [zhipu, zhipuCoding]) {
      assert.deepEqual(thinking.thinkingBody(base, model, "low"), {
        reasoning_effort: "low",
      });
      assert.deepEqual(thinking.thinkingBody(base, model, "high"), {
        reasoning_effort: "high",
      });
      assert.deepEqual(thinking.thinkingBody(base, model, "max"), {
        reasoning_effort: "max",
      });
    }
  }
});

test("models that always think use the lowest level instead of an error", () => {
  // Zhipu refuses thinking.type "disabled" for this family; "off" must not
  // reach the API as such.
  assert.deepEqual(thinking.thinkingBody(zhipuCoding, "glm-5.3-flash", "off"), {
    reasoning_effort: "low",
  });
  assert.deepEqual(thinking.thinkingBody(zhipuCoding, "glm-5.4", "off"), {
    reasoning_effort: "low",
  });
});

test("older Zhipu, DeepSeek and Qwen can switch thinking off", () => {
  assert.deepEqual(thinking.thinkingBody(zhipu, "glm-4.7", "off"), {
    thinking: { type: "disabled" },
  });
  assert.deepEqual(
    thinking.thinkingBody(deepseek, "deepseek-v4.1-flash", "off"),
    {
      thinking: { type: "disabled" },
    },
  );
  assert.deepEqual(thinking.thinkingBody(dashscope, "qwen3.8-max", "off"), {
    enable_thinking: false,
  });
  assert.deepEqual(thinking.thinkingBody(dashscope, "qwen3.8-max", "low"), {});
  assert.deepEqual(thinking.thinkingBody(zhipu, "glm-4.7", "low"), {});
});

test("unknown endpoints, vendors and levels get nothing added", () => {
  for (const [base, model, effort] of [
    ["https://gateway.example.com/v1", "glm-5.3-flash", "low"],
    ["https://api.minimaxi.com/v1", "MiniMax-M4", "off"],
    [zhipuCoding, "glm-5.3-flash", ""],
    [zhipuCoding, "glm-5.3-flash", "medium"],
    [undefined, "glm-5.3-flash", "low"],
    ["", "glm-5.3-flash", "low"],
  ])
    assert.deepEqual(thinking.thinkingBody(base, model, effort), {});
});

test("defaults to the lowest level for the vendors the choice applies to", () => {
  assert.equal(thinking.defaultEffort, "low");
  assert.deepEqual(thinking.efforts, ["off", "low", "high", "max"]);
  for (const base of [zhipu, zhipuCoding, dashscope, deepseek])
    assert.equal(thinking.supportsEffort(base), true, base);
  for (const base of [
    "https://api.kimi.com/coding/v1",
    "https://example.com/v1",
    "",
    undefined,
  ])
    assert.equal(thinking.supportsEffort(base), false, String(base));
});

test("the custom gateway sends the lowest effort when nobody chose one", () => {
  const client = new CustomGateway("", {
    baseUrl: zhipuCoding,
    model: "glm-5.3-flash",
  });
  const body = client.payload([{ role: "user", content: "hi" }]);
  assert.equal(body.reasoning_effort, "low");
  assert.equal(body.model, "glm-5.3-flash");
  const raising = new CustomGateway("", {
    baseUrl: zhipuCoding,
    model: "glm-5.3-flash",
    reasoningEffort: "max",
  });
  assert.equal(raising.payload([]).reasoning_effort, "max");
  // An unrelated gateway keeps its request exactly as upstream sent it.
  const other = new CustomGateway("", {
    baseUrl: "https://gateway.example.com/v1",
    model: "glm-5.3-flash",
  });
  assert.equal("reasoning_effort" in other.payload([]), false);
});
